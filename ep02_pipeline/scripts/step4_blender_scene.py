#!/usr/bin/env python3
"""
Step 4: Blender Python API (bpy) — Zezen Universe Ep 02: Rumah Tua & Rahasia Foto Lama.

Menjalankan seluruh build dunia 3D voxel sinematik (pendekatan MCprep-style shader,
bayangan lembut, volumetric fog/lighting, partikel hujan & debu bercahaya),
membangun 8 karakter voxel konsisten palet asli (Zezen, Dek Dun, Om Yek, Nek Din,
Tuyul, Pocong, Kuntilanak, Anjing Penjaga) lengkap dengan properti (dompet, sisir,
tongkat kayu, foto lama depan/belakang bertekstur, baki teh hangat), menganimasikan
seluruh Scene 0 sampai Scene 6 dengan kamera sinematik + DoF + lip-sync dari
`lipsync_visemes.json`, lalu merender setiap scene menjadi MP4 terpisah.

Contoh eksekusi via Blender CLI:
  blender --background --python scripts/step4_blender_scene.py -- \
      --timeline timeline_ep02.json \
      --visemes build/lipsync_visemes.json \
      --out-dir build/scenes \
      --mode preview
"""
from __future__ import annotations

import argparse
import json
import math
import os
import random
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

try:
    import bpy  # type: ignore
    from mathutils import Euler, Vector  # type: ignore
except ImportError as exc:
    raise SystemExit(
        "Script ini harus dijalankan di dalam Blender CLI: "
        "`blender --background --python scripts/step4_blender_scene.py -- ...`\n"
        f"Detail: {exc}"
    )


def parse_cli_args() -> argparse.Namespace:
    argv = sys.argv
    argv = argv[argv.index("--") + 1 :] if "--" in argv else []
    p = argparse.ArgumentParser(description="Render 3D voxel Ep 02 Scene 0–6 via Blender bpy.")
    p.add_argument("--timeline", type=Path, required=True)
    p.add_argument("--visemes", type=Path, required=True)
    p.add_argument("--out-dir", type=Path, required=True)
    p.add_argument("--mode", choices=("preview", "final"), default="preview")
    p.add_argument("--engine", choices=("auto", "eevee", "cycles"), default="auto")
    p.add_argument("--scene-filter", default="", help="Opsional: render 1 scene saja, mis. scene_0")
    p.add_argument("--save-blend", type=Path, default=None, help="Simpan project .blend setelah build")
    return p.parse_args(argv)


def hex_to_rgba(hex_str: str, alpha: float = 1.0) -> Tuple[float, float, float, float]:
    h = hex_str.lstrip("#")
    r = int(h[0:2], 16) / 255.0
    g = int(h[2:4], 16) / 255.0
    b = int(h[4:6], 16) / 255.0
    # Konversi sRGB -> linear agar warna Blender tidak pucat
    def srgb_lin(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (srgb_lin(r), srgb_lin(g), srgb_lin(b), alpha)


def make_mat(
    name: str,
    hex_color: str,
    roughness: float = 0.80,
    metallic: float = 0.02,
    emission_hex: Optional[str] = None,
    emission_strength: float = 0.0,
    alpha: float = 1.0,
    bump_scale: float = 28.0,
) -> bpy.types.Material:
    """Shader matte MCprep-style dengan micro procedural noise bump agar tidak terlihat plastik."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = hex_to_rgba(hex_color, alpha)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.25
    elif "Specular" in bsdf.inputs:
        bsdf.inputs["Specular"].default_value = 0.25
    if alpha < 1.0 and "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"

    if emission_hex and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = hex_to_rgba(emission_hex)
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = hex_to_rgba(emission_hex)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength

    # Micro voxel tactile bump
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = bump_scale
    noise.inputs["Detail"].default_value = 3.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.06
    bump.inputs["Distance"].default_value = 0.015
    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_photo_texture_mat(name: str, image_path: Path) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.72
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(image_path), check_existing=True)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def generate_old_photo_images(out_dir: Path) -> Tuple[Path, Path]:
    """Menghasilkan tekstur depan (siluet anak mirip Zezen) & belakang (pesan rahasia)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    front_path = out_dir / "foto_lama_depan.png"
    back_path = out_dir / "foto_lama_belakang.png"

    try:
        from PIL import Image, ImageDraw, ImageFont  # type: ignore

        # Depan: potret sepia voxel anak mirip Zezen bertopi
        img = Image.new("RGB", (512, 640), (192, 165, 128))
        dr = ImageDraw.Draw(img)
        dr.rectangle([18, 18, 494, 622], outline=(98, 74, 48), width=12)
        dr.rectangle([42, 42, 470, 598], fill=(154, 126, 92))
        # Bingkai dalam & figur voxel mirip Zezen
        dr.rectangle([176, 150, 336, 300], fill=(214, 184, 144))  # kepala
        dr.rectangle([166, 118, 346, 168], fill=(72, 62, 54))     # topi gelap sepia
        dr.rectangle([166, 158, 366, 178], fill=(58, 48, 42))     # visor topi
        dr.rectangle([206, 206, 232, 232], fill=(42, 34, 28))     # mata kiri
        dr.rectangle([280, 206, 306, 232], fill=(42, 34, 28))     # mata kanan
        dr.rectangle([232, 256, 280, 270], fill=(92, 62, 48))     # senyum
        dr.rectangle([182, 302, 330, 495], fill=(88, 74, 62))     # overall
        dr.rectangle([206, 302, 306, 370], fill=(196, 166, 120))  # kaos dalam
        dr.rectangle([140, 308, 182, 445], fill=(214, 184, 144))  # tangan kiri
        dr.rectangle([330, 308, 372, 445], fill=(214, 184, 144))  # tangan kanan
        dr.rectangle([190, 495, 246, 585], fill=(72, 58, 46))     # kaki kiri
        dr.rectangle([266, 495, 322, 585], fill=(72, 58, 46))     # kaki kanan
        img.save(front_path)

        # Belakang: tulisan tangan tinta cokelat tua
        back = Image.new("RGB", (512, 640), (222, 204, 168))
        bdr = ImageDraw.Draw(back)
        bdr.rectangle([16, 16, 496, 624], outline=(140, 114, 80), width=6)
        try:
            font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Italic.ttf", 30)
            font_small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf", 20)
        except Exception:
            font = ImageFont.load_default()
            font_small = font

        lines = [
            "Untuk keturunanku,",
            "",
            "semoga suatu hari",
            "kita bisa",
            "bertemu kembali.",
        ]
        y = 180
        for ln in lines:
            bdr.text((70, y), ln, fill=(68, 44, 28), font=font)
            y += 52
        bdr.text((70, 520), "— Arsip Rumah Tua", fill=(112, 84, 58), font=font_small)
        back.save(back_path)
    except Exception:
        # Fallback pure-Blender solid sepia image jika Pillow tidak ada
        front_path = out_dir / "foto_lama_depan.png"
        back_path = out_dir / "foto_lama_belakang.png"
        img_f = bpy.data.images.new("foto_depan_fb", width=64, height=80)
        img_f.pixels[:] = [0.68, 0.56, 0.42, 1.0] * (64 * 80)
        img_f.filepath_raw = str(front_path)
        img_f.file_format = "PNG"
        img_f.save()
        img_b = bpy.data.images.new("foto_belakang_fb", width=64, height=80)
        img_b.pixels[:] = [0.82, 0.74, 0.58, 1.0] * (64 * 80)
        img_b.filepath_raw = str(back_path)
        img_b.file_format = "PNG"
        img_b.save()

    return front_path, back_path


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add_collection(name: str) -> bpy.types.Collection:
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def add_box(
    name: str,
    size: Tuple[float, float, float],
    loc: Tuple[float, float, float],
    mat: bpy.types.Material,
    parent: Optional[bpy.types.Object] = None,
    col: Optional[bpy.types.Collection] = None,
    bevel: float = 0.014,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (size[0], size[1], size[2])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0.0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = 2
    obj.data.materials.append(mat)
    if col:
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        col.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def add_empty(
    name: str,
    loc: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    parent: Optional[bpy.types.Object] = None,
    col: Optional[bpy.types.Collection] = None,
) -> bpy.types.Object:
    empty = bpy.data.objects.new(name, None)
    empty.location = loc
    target_col = col or bpy.context.scene.collection
    target_col.objects.link(empty)
    if parent:
        empty.parent = parent
    return empty


def build_humanoid_rig(
    char_id: str,
    pal: Dict[str, Any],
    col: bpy.types.Collection,
) -> Dict[str, bpy.types.Object]:
    """
    Membangun karakter voxel proporsional dengan orientasi menghadap -Y (ke kamera depan).
    Kaki menapak tepat pada Z = 0.0. Setiap sendi adalah Empty agar mudah dianimasikan.
    """
    scale = float(pal.get("scale", 1.0))
    root = add_empty(f"CHAR_{char_id}", (0.0, 0.0, 0.0), col=col)
    root.scale = (scale, scale, scale)

    hips = add_empty(f"{char_id}_hips", (0.0, 0.0, 0.88), parent=root, col=col)
    torso_pivot = add_empty(f"{char_id}_torso", (0.0, 0.0, 0.0), parent=hips, col=col)
    head_pivot = add_empty(f"{char_id}_head", (0.0, 0.0, 0.68), parent=torso_pivot, col=col)
    arm_l = add_empty(f"{char_id}_arm_l", (-0.37, 0.0, 0.54), parent=torso_pivot, col=col)
    arm_r = add_empty(f"{char_id}_arm_r", (0.37, 0.0, 0.54), parent=torso_pivot, col=col)
    leg_l = add_empty(f"{char_id}_leg_l", (-0.15, 0.0, 0.0), parent=hips, col=col)
    leg_r = add_empty(f"{char_id}_leg_r", (0.15, 0.0, 0.0), parent=hips, col=col)

    m_white = make_mat("mat_eye_white", "#f5f4f0", roughness=0.35)
    m_mouth_dark = make_mat("mat_mouth_in", "#3b1f1c", roughness=0.72)

    if char_id == "pocong":
        m_shroud = make_mat("pocong_shroud", pal["shroud"], roughness=0.9)
        m_dirty = make_mat("pocong_dirty", pal["shroud_dirty"], roughness=0.92)
        m_rope = make_mat("pocong_rope", pal["rope"], roughness=0.92)
        m_face = make_mat("pocong_face", pal["face"], roughness=0.78)
        m_eye = make_mat("pocong_eye", pal["eye_socket"], roughness=0.45)

        add_box(f"{char_id}_body", (0.56, 0.36, 0.96), (0.0, 0.0, -0.02), m_shroud, torso_pivot, col, bevel=0.03)
        add_box(f"{char_id}_band_mid", (0.58, 0.38, 0.08), (0.0, 0.0, 0.06), m_rope, torso_pivot, col, bevel=0.01)
        add_box(f"{char_id}_legs_wrap", (0.50, 0.32, 0.42), (0.0, 0.0, -0.66), m_dirty, hips, col, bevel=0.03)
        add_box(f"{char_id}_head_wrap", (0.56, 0.50, 0.56), (0.0, 0.0, 0.28), m_shroud, head_pivot, col, bevel=0.04)
        add_box(f"{char_id}_top_knot", (0.18, 0.18, 0.24), (0.0, 0.0, 0.66), m_shroud, head_pivot, col, bevel=0.03)
        add_box(f"{char_id}_top_rope", (0.20, 0.20, 0.07), (0.0, 0.0, 0.56), m_rope, head_pivot, col, bevel=0.01)
        add_box(f"{char_id}_face_cut", (0.38, 0.06, 0.34), (0.0, -0.24, 0.27), m_face, head_pivot, col, bevel=0.01)
        add_box(f"{char_id}_eye_l", (0.09, 0.05, 0.09), (-0.10, -0.275, 0.32), m_eye, head_pivot, col, bevel=0.005)
        add_box(f"{char_id}_eye_r", (0.09, 0.05, 0.09), (0.10, -0.275, 0.32), m_eye, head_pivot, col, bevel=0.005)
        mouth = add_box(f"{char_id}_mouth", (0.14, 0.04, 0.06), (0.0, -0.278, 0.18), m_mouth_dark, head_pivot, col, bevel=0.004)
        return {"root": root, "hips": hips, "torso": torso_pivot, "head": head_pivot, "arm_l": arm_l, "arm_r": arm_r, "leg_l": leg_l, "leg_r": leg_r, "mouth": mouth}

    if char_id == "kuntilanak":
        m_skin = make_mat("kunti_skin", pal["skin"], roughness=0.72)
        m_hair = make_mat("kunti_hair", pal["hair"], roughness=0.68)
        m_dress = make_mat("kunti_dress", pal["dress"], roughness=0.88)
        m_hem = make_mat("kunti_hem", pal["dress_hem"], roughness=0.92)
        m_eye = make_mat("kunti_eye", pal["eye"], roughness=0.25)

        add_box(f"{char_id}_dress_top", (0.52, 0.32, 0.72), (0.0, 0.0, 0.28), m_dress, torso_pivot, col)
        add_box(f"{char_id}_dress_skirt", (0.62, 0.38, 0.86), (0.0, 0.0, -0.42), m_hem, hips, col, bevel=0.025)
        add_box(f"{char_id}_head_box", (0.50, 0.46, 0.50), (0.0, 0.0, 0.25), m_skin, head_pivot, col, bevel=0.03)
        # Rambut panjang hitam menutupi belakang & samping
        add_box(f"{char_id}_hair_top", (0.56, 0.52, 0.16), (0.0, 0.02, 0.46), m_hair, head_pivot, col, bevel=0.02)
        add_box(f"{char_id}_hair_back", (0.58, 0.14, 1.25), (0.0, 0.22, -0.10), m_hair, head_pivot, col, bevel=0.02)
        add_box(f"{char_id}_hair_side_l", (0.10, 0.44, 0.82), (-0.25, 0.02, 0.04), m_hair, head_pivot, col, bevel=0.015)
        add_box(f"{char_id}_hair_side_r", (0.10, 0.44, 0.82), (0.25, 0.02, 0.04), m_hair, head_pivot, col, bevel=0.015)
        add_box(f"{char_id}_eye_l", (0.09, 0.04, 0.08), (-0.11, -0.235, 0.27), m_eye, head_pivot, col, bevel=0.004)
        add_box(f"{char_id}_eye_r", (0.09, 0.04, 0.08), (0.11, -0.235, 0.27), m_eye, head_pivot, col, bevel=0.004)
        mouth = add_box(f"{char_id}_mouth", (0.15, 0.04, 0.055), (0.0, -0.24, 0.14), m_mouth_dark, head_pivot, col, bevel=0.004)
        add_box(f"{char_id}_arm_l_mesh", (0.18, 0.18, 0.62), (0.0, 0.0, -0.26), m_dress, arm_l, col)
        add_box(f"{char_id}_arm_r_mesh", (0.18, 0.18, 0.62), (0.0, 0.0, -0.26), m_dress, arm_r, col)
        return {"root": root, "hips": hips, "torso": torso_pivot, "head": head_pivot, "arm_l": arm_l, "arm_r": arm_r, "leg_l": leg_l, "leg_r": leg_r, "mouth": mouth}

    # --- Karakter Humanoid Standar (Zezen, Dek Dun, Om Yek, Nek Din, Tuyul) ---
    m_skin = make_mat(f"{char_id}_skin", pal["skin"], roughness=0.62)
    m_eye = make_mat(f"{char_id}_eye", pal.get("eye", "#1b1512"), roughness=0.18)

    if char_id == "zezen":
        m_top = make_mat("zezen_tee", pal["tee"], roughness=0.86)
        m_ov = make_mat("zezen_overall", pal["overall"], roughness=0.76)
        m_cap = make_mat("zezen_cap", pal["cap"], roughness=0.80)
        m_coral = make_mat("zezen_coral", pal["cap_accent"], roughness=0.76)
        m_hair = make_mat("zezen_hair", pal["hair"], roughness=0.68)
        m_shoe = make_mat("zezen_shoe", pal["shoe"], roughness=0.45)

        add_box("zezen_torso", (0.56, 0.34, 0.64), (0.0, 0.0, 0.32), m_top, torso_pivot, col)
        add_box("zezen_bib", (0.44, 0.36, 0.42), (0.0, -0.01, 0.24), m_ov, torso_pivot, col)
        add_box("zezen_strap_l", (0.09, 0.37, 0.34), (-0.16, 0.0, 0.48), m_ov, torso_pivot, col)
        add_box("zezen_strap_r", (0.09, 0.37, 0.34), (0.16, 0.0, 0.48), m_ov, torso_pivot, col)
        add_box("zezen_leg_l", (0.24, 0.26, 0.72), (0.0, 0.0, -0.36), m_ov, leg_l, col)
        add_box("zezen_leg_r", (0.24, 0.26, 0.72), (0.0, 0.0, -0.36), m_ov, leg_r, col)
        add_box("zezen_shoe_l", (0.26, 0.36, 0.16), (0.0, -0.05, -0.80), m_shoe, leg_l, col)
        add_box("zezen_shoe_r", (0.26, 0.36, 0.16), (0.0, -0.05, -0.80), m_shoe, leg_r, col)
        add_box("zezen_arm_l", (0.20, 0.20, 0.56), (0.0, 0.0, -0.24), m_skin, arm_l, col)
        add_box("zezen_arm_r", (0.20, 0.20, 0.56), (0.0, 0.0, -0.24), m_skin, arm_r, col)
        add_box("zezen_sleeve_l", (0.22, 0.22, 0.20), (0.0, 0.0, -0.02), m_top, arm_l, col)
        add_box("zezen_sleeve_r", (0.22, 0.22, 0.20), (0.0, 0.0, -0.02), m_top, arm_r, col)
        add_box("zezen_head", (0.58, 0.52, 0.54), (0.0, 0.0, 0.27), m_skin, head_pivot, col, bevel=0.03)
        add_box("zezen_hair", (0.60, 0.54, 0.16), (0.0, 0.02, 0.44), m_hair, head_pivot, col)
        add_box("zezen_cap_crown", (0.62, 0.56, 0.18), (0.0, 0.01, 0.54), m_cap, head_pivot, col, bevel=0.02)
        add_box("zezen_cap_visor", (0.54, 0.24, 0.05), (0.0, -0.34, 0.46), m_coral, head_pivot, col, bevel=0.01)

    elif char_id == "dekdun":
        m_shirt = make_mat("dekdun_shirt", pal["shirt"], roughness=0.84)
        m_shorts = make_mat("dekdun_shorts", pal["shorts"], roughness=0.78)
        m_hair = make_mat("dekdun_hair", pal["hair"], roughness=0.66)
        m_sandal = make_mat("dekdun_sandal", pal["sandal"], roughness=0.45)

        add_box("dekdun_torso", (0.56, 0.34, 0.68), (0.0, 0.0, 0.34), m_shirt, torso_pivot, col)
        add_box("dekdun_leg_l", (0.23, 0.25, 0.42), (0.0, 0.0, -0.21), m_shorts, leg_l, col)
        add_box("dekdun_leg_r", (0.23, 0.25, 0.42), (0.0, 0.0, -0.21), m_shorts, leg_r, col)
        add_box("dekdun_shin_l", (0.20, 0.20, 0.36), (0.0, 0.0, -0.58), m_skin, leg_l, col)
        add_box("dekdun_shin_r", (0.20, 0.20, 0.36), (0.0, 0.0, -0.58), m_skin, leg_r, col)
        add_box("dekdun_shoe_l", (0.24, 0.34, 0.12), (0.0, -0.05, -0.82), m_sandal, leg_l, col)
        add_box("dekdun_shoe_r", (0.24, 0.34, 0.12), (0.0, -0.05, -0.82), m_sandal, leg_r, col)
        add_box("dekdun_arm_l", (0.20, 0.20, 0.58), (0.0, 0.0, -0.25), m_skin, arm_l, col)
        add_box("dekdun_arm_r", (0.20, 0.20, 0.58), (0.0, 0.0, -0.25), m_skin, arm_r, col)
        add_box("dekdun_sleeve_l", (0.22, 0.22, 0.22), (0.0, 0.0, -0.02), m_shirt, arm_l, col)
        add_box("dekdun_sleeve_r", (0.22, 0.22, 0.22), (0.0, 0.0, -0.02), m_shirt, arm_r, col)
        add_box("dekdun_head", (0.56, 0.50, 0.52), (0.0, 0.0, 0.26), m_skin, head_pivot, col, bevel=0.03)
        add_box("dekdun_hair_top", (0.58, 0.52, 0.18), (0.0, 0.01, 0.52), m_hair, head_pivot, col, bevel=0.02)

    elif char_id == "omyek":
        m_jac = make_mat("omyek_jacket", pal["jacket"], roughness=0.84)
        m_tee = make_mat("omyek_tee", pal["tee"], roughness=0.84)
        m_cargo = make_mat("omyek_cargo", pal["cargo"], roughness=0.80)
        m_hair = make_mat("omyek_hair", pal["hair"], roughness=0.60)
        m_shoe = make_mat("omyek_shoe", pal["shoe"], roughness=0.45)
        m_glass = make_mat("omyek_glass", pal["glasses"], roughness=0.16, metallic=0.35)

        add_box("omyek_torso", (0.64, 0.36, 0.72), (0.0, 0.0, 0.36), m_jac, torso_pivot, col)
        add_box("omyek_tee_in", (0.26, 0.38, 0.68), (0.0, -0.01, 0.35), m_tee, torso_pivot, col)
        add_box("omyek_leg_l", (0.26, 0.28, 0.76), (0.0, 0.0, -0.38), m_cargo, leg_l, col)
        add_box("omyek_leg_r", (0.26, 0.28, 0.76), (0.0, 0.0, -0.38), m_cargo, leg_r, col)
        add_box("omyek_shoe_l", (0.28, 0.38, 0.14), (0.0, -0.05, -0.81), m_shoe, leg_l, col)
        add_box("omyek_shoe_r", (0.28, 0.38, 0.14), (0.0, -0.05, -0.81), m_shoe, leg_r, col)
        add_box("omyek_arm_l", (0.22, 0.22, 0.64), (0.0, 0.0, -0.26), m_jac, arm_l, col)
        add_box("omyek_arm_r", (0.22, 0.22, 0.64), (0.0, 0.0, -0.26), m_jac, arm_r, col)
        add_box("omyek_hand_l", (0.18, 0.18, 0.16), (0.0, 0.0, -0.58), m_skin, arm_l, col)
        add_box("omyek_hand_r", (0.18, 0.18, 0.16), (0.0, 0.0, -0.58), m_skin, arm_r, col)
        add_box("omyek_head", (0.56, 0.50, 0.54), (0.0, 0.0, 0.27), m_skin, head_pivot, col, bevel=0.03)
        add_box("omyek_hair", (0.58, 0.52, 0.16), (0.0, 0.01, 0.54), m_hair, head_pivot, col)
        add_box("omyek_shades", (0.48, 0.06, 0.12), (0.0, -0.27, 0.31), m_glass, head_pivot, col, bevel=0.008)

    elif char_id == "nekdin":
        m_singlet = make_mat("nekdin_singlet", pal["singlet"], roughness=0.90)
        m_sarung = make_mat("nekdin_sarung", pal["sarung_main"], roughness=0.88)
        m_sarung_d = make_mat("nekdin_sarung_d", pal["sarung_dark"], roughness=0.90)
        m_gray = make_mat("nekdin_gray", pal["hair_gray"], roughness=0.76)
        m_sandal = make_mat("nekdin_sandal", pal["sandal"], roughness=0.68)
        m_glass = make_mat("nekdin_glass", pal["glasses"], roughness=0.22, metallic=0.2)
        m_cane = make_mat("nekdin_cane", pal["cane"], roughness=0.72)

        add_box("nekdin_torso", (0.58, 0.36, 0.66), (0.0, 0.0, 0.33), m_singlet, torso_pivot, col)
        add_box("nekdin_waist", (0.60, 0.38, 0.12), (0.0, 0.0, -0.02), m_sarung_d, hips, col)
        add_box("nekdin_sarung", (0.60, 0.38, 0.64), (0.0, 0.0, -0.40), m_sarung, hips, col, bevel=0.02)
        add_box("nekdin_shin_l", (0.20, 0.20, 0.14), (0.0, 0.0, -0.75), m_skin, leg_l, col)
        add_box("nekdin_shin_r", (0.20, 0.20, 0.14), (0.0, 0.0, -0.75), m_skin, leg_r, col)
        add_box("nekdin_sandal_l", (0.24, 0.34, 0.10), (0.0, -0.05, -0.83), m_sandal, leg_l, col)
        add_box("nekdin_sandal_r", (0.24, 0.34, 0.10), (0.0, -0.05, -0.83), m_sandal, leg_r, col)
        add_box("nekdin_arm_l", (0.19, 0.19, 0.56), (0.0, 0.0, -0.24), m_skin, arm_l, col)
        add_box("nekdin_arm_r", (0.19, 0.19, 0.56), (0.0, 0.0, -0.24), m_skin, arm_r, col)
        # Tongkat kayu tua di tangan kanan
        add_box("nekdin_cane", (0.07, 0.07, 1.05), (0.08, -0.08, -0.72), m_cane, arm_r, col, bevel=0.01)
        add_box("nekdin_cane_grip", (0.09, 0.24, 0.08), (0.08, -0.08, -0.22), m_cane, arm_r, col, bevel=0.01)
        # Kepala botak tengah + rambut beruban samping/belakang
        add_box("nekdin_head", (0.56, 0.50, 0.52), (0.0, 0.0, 0.26), m_skin, head_pivot, col, bevel=0.04)
        add_box("nekdin_hair_l", (0.09, 0.42, 0.24), (-0.28, 0.04, 0.36), m_gray, head_pivot, col)
        add_box("nekdin_hair_r", (0.09, 0.42, 0.24), (0.28, 0.04, 0.36), m_gray, head_pivot, col)
        add_box("nekdin_hair_b", (0.58, 0.12, 0.28), (0.0, 0.24, 0.34), m_gray, head_pivot, col)
        add_box("nekdin_mustache", (0.24, 0.05, 0.06), (0.0, -0.265, 0.19), m_gray, head_pivot, col, bevel=0.005)
        add_box("nekdin_glass_l", (0.18, 0.04, 0.15), (-0.13, -0.275, 0.29), m_glass, head_pivot, col, bevel=0.005)
        add_box("nekdin_glass_r", (0.18, 0.04, 0.15), (0.13, -0.275, 0.29), m_glass, head_pivot, col, bevel=0.005)
        add_box("nekdin_glass_br", (0.08, 0.04, 0.03), (0.0, -0.275, 0.31), m_glass, head_pivot, col, bevel=0.002)

    elif char_id == "tuyul":
        m_diaper = make_mat("tuyul_diaper", pal["diaper"], roughness=0.90)
        add_box("tuyul_torso", (0.48, 0.30, 0.50), (0.0, 0.0, 0.24), m_skin, torso_pivot, col)
        add_box("tuyul_diaper", (0.52, 0.34, 0.26), (0.0, 0.0, -0.05), m_diaper, hips, col)
        add_box("tuyul_leg_l", (0.18, 0.18, 0.58), (0.0, 0.0, -0.45), m_skin, leg_l, col)
        add_box("tuyul_leg_r", (0.18, 0.18, 0.58), (0.0, 0.0, -0.45), m_skin, leg_r, col)
        add_box("tuyul_arm_l", (0.16, 0.16, 0.44), (0.0, 0.0, -0.20), m_skin, arm_l, col)
        add_box("tuyul_arm_r", (0.16, 0.16, 0.44), (0.0, 0.0, -0.20), m_skin, arm_r, col)
        add_box("tuyul_head", (0.64, 0.56, 0.58), (0.0, 0.0, 0.29), m_skin, head_pivot, col, bevel=0.05)

    # Mata & mulut standar untuk lip-sync
    face_y = -0.268 if char_id != "tuyul" else -0.292
    add_box(f"{char_id}_eyew_l", (0.12, 0.03, 0.11), (-0.13, face_y, 0.29), m_white, head_pivot, col, bevel=0.004)
    add_box(f"{char_id}_eyew_r", (0.12, 0.03, 0.11), (0.13, face_y, 0.29), m_white, head_pivot, col, bevel=0.004)
    add_box(f"{char_id}_pupil_l", (0.07, 0.04, 0.07), (-0.13, face_y - 0.015, 0.29), m_eye, head_pivot, col, bevel=0.003)
    add_box(f"{char_id}_pupil_r", (0.07, 0.04, 0.07), (0.13, face_y - 0.015, 0.29), m_eye, head_pivot, col, bevel=0.003)
    mouth = add_box(f"{char_id}_mouth", (0.16, 0.035, 0.05), (0.0, face_y - 0.012, 0.14), m_mouth_dark, head_pivot, col, bevel=0.003)

    return {"root": root, "hips": hips, "torso": torso_pivot, "head": head_pivot, "arm_l": arm_l, "arm_r": arm_r, "leg_l": leg_l, "leg_r": leg_r, "mouth": mouth}


def build_dog_rig(pal: Dict[str, Any], col: bpy.types.Collection) -> Dict[str, bpy.types.Object]:
    scale = float(pal.get("scale", 0.72))
    root = add_empty("CHAR_anjing", (0.0, 0.0, 0.0), col=col)
    root.scale = (scale, scale, scale)

    m_fur = make_mat("dog_fur", pal["fur"], roughness=0.88)
    m_dark = make_mat("dog_dark", pal["fur_dark"], roughness=0.90)
    m_collar = make_mat("dog_collar", pal["collar"], roughness=0.65)
    m_nose = make_mat("dog_nose", pal["nose"], roughness=0.25)

    body = add_box("dog_body", (0.50, 0.96, 0.48), (0.0, 0.0, 0.62), m_fur, root, col, bevel=0.03)
    head = add_empty("dog_head", (0.0, -0.52, 0.78), parent=root, col=col)
    add_box("dog_skull", (0.44, 0.46, 0.40), (0.0, -0.10, 0.02), m_fur, head, col, bevel=0.03)
    add_box("dog_snout", (0.24, 0.28, 0.18), (0.0, -0.40, -0.05), m_dark, head, col, bevel=0.02)
    add_box("dog_nose", (0.10, 0.06, 0.08), (0.0, -0.54, -0.01), m_nose, head, col, bevel=0.01)
    add_box("dog_ear_l", (0.10, 0.12, 0.22), (-0.18, -0.04, 0.28), m_dark, head, col)
    add_box("dog_ear_r", (0.10, 0.12, 0.22), (0.18, -0.04, 0.28), m_dark, head, col)
    add_box("dog_collar", (0.48, 0.12, 0.42), (0.0, -0.42, 0.66), m_collar, root, col)
    tail = add_box("dog_tail", (0.12, 0.40, 0.12), (0.0, 0.60, 0.80), m_dark, root, col, bevel=0.02)

    fl = add_box("dog_leg_fl", (0.16, 0.16, 0.48), (-0.16, -0.32, 0.24), m_dark, root, col)
    fr = add_box("dog_leg_fr", (0.16, 0.16, 0.48), (0.16, -0.32, 0.24), m_dark, root, col)
    bl = add_box("dog_leg_bl", (0.16, 0.16, 0.48), (-0.16, 0.34, 0.24), m_dark, root, col)
    br = add_box("dog_leg_br", (0.16, 0.16, 0.48), (0.16, 0.34, 0.24), m_dark, root, col)
    return {"root": root, "body": body, "head": head, "tail": tail, "leg_fl": fl, "leg_fr": fr, "leg_bl": bl, "leg_br": br}


def build_environment(col_ext: bpy.types.Collection, col_int: bpy.types.Collection, tex_dir: Path) -> Dict[str, bpy.types.Object]:
    m_ground = make_mat("env_ground", "#243025", roughness=0.92)
    m_path = make_mat("env_path", "#48423a", roughness=0.90)
    m_wood_old = make_mat("env_wood_old", "#4e392a", roughness=0.88)
    m_wood_dark = make_mat("env_wood_dark", "#2f2219", roughness=0.90)
    m_wall_ext = make_mat("env_wall_ext", "#46413b", roughness=0.92)
    m_wall_int = make_mat("env_wall_int", "#5e4c3a", roughness=0.90)
    m_floor_int = make_mat("env_floor_int", "#4a3323", roughness=0.78)
    m_roof = make_mat("env_roof", "#2c2321", roughness=0.88)
    m_win_glow = make_mat("env_win_glow", "#ffbe59", roughness=0.2, emission_hex="#ffae38", emission_strength=4.5)
    m_lamp_glow = make_mat("env_lamp_glow", "#ffd27a", roughness=0.2, emission_hex="#ffc254", emission_strength=8.0)
    m_tree_leaf = make_mat("env_leaf", "#1e3223", roughness=0.94)
    m_rug = make_mat("env_rug", "#6b2a24", roughness=0.95)
    m_wallet = make_mat("prop_wallet", "#4e2f1e", roughness=0.68)
    m_comb = make_mat("prop_comb", "#c74e78", roughness=0.45)

    front_img, back_img = generate_old_photo_images(tex_dir)
    m_photo_f = make_photo_texture_mat("prop_photo_front", front_img)
    m_photo_b = make_photo_texture_mat("prop_photo_back", back_img)

    # === EKSTERIOR RUMAH TUA (sekitar Y = 0..12) ===
    add_box("ext_ground", (44.0, 44.0, 0.2), (0.0, 0.0, -0.1), m_ground, col=col_ext, bevel=0.0)
    add_box("ext_path", (2.8, 12.0, 0.06), (0.0, -5.8, 0.02), m_path, col=col_ext, bevel=0.01)
    # Fasad rumah tua
    add_box("ext_porch", (9.2, 3.0, 0.36), (0.0, 1.5, 0.18), m_wood_old, col=col_ext)
    add_box("ext_house_main", (9.4, 7.6, 6.2), (0.0, 6.8, 3.1), m_wall_ext, col=col_ext, bevel=0.04)
    add_box("ext_roof_l", (6.0, 8.6, 0.5), (-2.4, 6.8, 6.9), m_roof, col=col_ext)
    bpy.data.objects["ext_roof_l"].rotation_euler = (0.0, -0.45, 0.0)
    add_box("ext_roof_r", (6.0, 8.6, 0.5), (2.4, 6.8, 6.9), m_roof, col=col_ext)
    bpy.data.objects["ext_roof_r"].rotation_euler = (0.0, 0.45, 0.0)
    add_box("ext_door", (1.8, 0.24, 3.0), (0.0, 2.95, 1.85), m_wood_dark, col=col_ext)
    add_box("ext_win_l", (1.4, 0.14, 1.5), (-2.8, 2.95, 2.3), m_win_glow, col=col_ext, bevel=0.01)
    add_box("ext_win_r", (1.4, 0.14, 1.5), (2.8, 2.95, 2.3), m_win_glow, col=col_ext, bevel=0.01)
    add_box("ext_win_up", (1.5, 0.14, 1.4), (0.0, 2.95, 4.9), m_win_glow, col=col_ext, bevel=0.01)
    # Pohon tua halaman
    for idx, (tx, ty) in enumerate(((-6.5, -2.5), (6.2, -1.8), (-7.8, 4.2), (7.6, 4.8))):
        add_box(f"ext_trunk_{idx}", (0.7, 0.7, 4.6), (tx, ty, 2.3), m_wood_dark, col=col_ext)
        add_box(f"ext_canopy_{idx}", (3.2, 3.2, 2.6), (tx, ty, 5.2), m_tree_leaf, col=col_ext, bevel=0.12)

    # === INTERIOR RUANG TAMU (sekitar X = 30.0 agar terpisah bersih dari eksterior) ===
    ix = 30.0
    add_box("int_floor", (14.0, 12.0, 0.2), (ix, 0.0, -0.1), m_floor_int, col=col_int, bevel=0.0)
    add_box("int_rug", (5.2, 4.0, 0.04), (ix, -0.4, 0.02), m_rug, col=col_int, bevel=0.01)
    add_box("int_wall_back", (14.0, 0.4, 7.0), (ix, 5.8, 3.5), m_wall_int, col=col_int, bevel=0.02)
    add_box("int_wall_l", (0.4, 12.0, 7.0), (ix - 6.8, 0.0, 3.5), m_wall_int, col=col_int, bevel=0.02)
    add_box("int_wall_r", (0.4, 12.0, 7.0), (ix + 6.8, 0.0, 3.5), m_wall_int, col=col_int, bevel=0.02)
    add_box("int_ceiling", (14.0, 12.0, 0.3), (ix, 0.0, 7.0), m_wood_dark, col=col_int, bevel=0.0)
    # Lampu gantung kuning hangat
    add_box("int_lamp_cord", (0.06, 0.06, 1.5), (ix, 0.0, 6.2), m_wood_dark, col=col_int, bevel=0.0)
    add_box("int_lamp_bulb", (0.52, 0.52, 0.42), (ix, 0.0, 5.3), m_lamp_glow, col=col_int, bevel=0.05)
    # Tangga ke lantai atas (sisi kanan belakang untuk reveal Kuntilanak)
    for st in range(7):
        add_box(f"int_stair_{st}", (2.4, 0.72, 0.42), (ix + 4.4, 1.8 + st * 0.55, 0.21 + st * 0.42), m_wood_old, col=col_int)
    # Meja kopi lama & sofa
    add_box("int_table", (2.2, 1.2, 0.58), (ix - 0.6, 1.6, 0.29), m_wood_old, col=col_int)
    add_box("int_sofa", (3.6, 1.2, 0.85), (ix - 2.6, 4.4, 0.42), m_wood_dark, col=col_int)
    # Bingkai foto di dinding (dipakai transisi scene 4)
    add_box("int_wall_frame", (1.2, 0.10, 1.4), (ix - 1.2, 5.52, 2.2), m_wood_dark, col=col_int)
    add_box("int_wall_photo_f", (0.96, 0.04, 1.16), (ix - 1.2, 5.45, 2.2), m_photo_f, col=col_int, bevel=0.0)

    # Properti aktif yang bisa berpindah posisi
    prop_wallet = add_box("PROP_wallet", (0.28, 0.18, 0.08), (ix, -1.0, -5.0), m_wallet, col=col_int, bevel=0.01)
    prop_comb = add_box("PROP_comb", (0.34, 0.06, 0.10), (ix, -1.0, -5.0), m_comb, col=col_int, bevel=0.008)
    # Foto lama dua sisi untuk close-up & ending
    photo_root = add_empty("PROP_old_photo", (0.0, -10.0, -5.0), col=col_int)
    add_box("PROP_photo_card", (0.56, 0.03, 0.70), (0.0, 0.0, 0.0), m_photo_f, photo_root, col_int, bevel=0.005)
    add_box("PROP_photo_back", (0.54, 0.02, 0.68), (0.0, 0.02, 0.0), m_photo_b, photo_root, col_int, bevel=0.003)

    return {"wallet": prop_wallet, "comb": prop_comb, "photo": photo_root}


def build_rain_particles(col_ext: bpy.types.Collection, fps: int, end_frame: int) -> List[bpy.types.Object]:
    m_rain = make_mat("mat_rain_streak", "#a9c8e8", roughness=0.1, emission_hex="#9dc4ec", emission_strength=1.2, alpha=0.55)
    rng = random.Random(42)
    drops: List[bpy.types.Object] = []
    for i in range(60):
        x = rng.uniform(-7.0, 7.0)
        y = rng.uniform(-9.0, 2.5)
        z0 = rng.uniform(0.5, 9.0)
        drop = add_box(f"rain_{i}", (0.022, 0.022, 0.65), (x, y, z0), m_rain, col=col_ext, bevel=0.0)
        for f in range(1, min(end_frame, int(27.0 * fps)), 12):
            drop.location = (x, y, (z0 - (f * 0.55) % 9.5) + 0.5)
            drop.keyframe_insert(data_path="location", frame=f)
        drops.append(drop)
    return drops


def setup_world_and_lights(mode: str, fps: int) -> bpy.types.Object:
    scene = bpy.context.scene
    world = bpy.data.worlds.new("World_Ep02")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = hex_to_rgba("#101724")
    bg.inputs["Strength"].default_value = 0.72
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Mist atmosfer ringan & cepat (menggantikan infinite world volume scatter yang berat)
    world.mist_settings.use_mist = True
    world.mist_settings.start = 6.0
    world.mist_settings.depth = 26.0
    world.mist_settings.falloff = "QUADRATIC"

    # Moonlight eksterior
    sun_data = bpy.data.lights.new("Sun_Moonlight", type="SUN")
    sun_data.energy = 1.6
    sun_data.color = (0.64, 0.76, 1.0)
    sun_obj = bpy.data.objects.new("Sun_Moonlight", sun_data)
    sun_obj.rotation_euler = (math.radians(52), 0.0, math.radians(-28))
    scene.collection.objects.link(sun_obj)

    # Kilat petir (keyframed flash di scene 0)
    bolt_data = bpy.data.lights.new("Light_Lightning", type="POINT")
    bolt_data.energy = 0.0
    bolt_data.color = (0.78, 0.88, 1.0)
    bolt_obj = bpy.data.objects.new("Light_Lightning", bolt_data)
    bolt_obj.location = (-4.0, -4.0, 9.0)
    scene.collection.objects.link(bolt_obj)
    for t_bolt in (2.1, 10.6, 22.8):
        f0 = int(t_bolt * fps)
        for off, val in ((-2, 0.0), (0, 2600.0), (3, 400.0), (6, 1800.0), (14, 0.0)):
            bolt_data.energy = val
            bolt_data.keyframe_insert(data_path="energy", frame=max(1, f0 + off))

    # Warm glow di jendela rumah (eksterior)
    porch_data = bpy.data.lights.new("Light_Porch_Warm", type="POINT")
    porch_data.energy = 260.0
    porch_data.color = (1.0, 0.70, 0.36)
    porch_obj = bpy.data.objects.new("Light_Porch_Warm", porch_data)
    porch_obj.location = (0.0, 1.2, 2.7)
    scene.collection.objects.link(porch_obj)

    # Interior key & rim light hangat-misterius (X = 30.0)
    int_key = bpy.data.lights.new("Light_Int_Warm", type="AREA")
    int_key.energy = 680.0
    int_key.size = 3.2
    int_key.color = (1.0, 0.76, 0.44)
    int_key_obj = bpy.data.objects.new("Light_Int_Warm", int_key)
    int_key_obj.location = (30.0, -0.4, 5.0)
    int_key_obj.rotation_euler = (math.radians(8), 0.0, 0.0)
    scene.collection.objects.link(int_key_obj)

    int_rim = bpy.data.lights.new("Light_Int_RimBlue", type="POINT")
    int_rim.energy = 280.0
    int_rim.color = (0.46, 0.66, 1.0)
    int_rim_obj = bpy.data.objects.new("Light_Int_RimBlue", int_rim)
    int_rim_obj.location = (34.2, 3.8, 3.8)
    scene.collection.objects.link(int_rim_obj)

    return bolt_obj


def key_loc_rot(obj: bpy.types.Object, frame: int, loc: Tuple[float, float, float], rot_z_deg: float = 0.0) -> None:
    obj.location = loc
    obj.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))
    obj.keyframe_insert(data_path="location", frame=frame)
    obj.keyframe_insert(data_path="rotation_euler", frame=frame)


def apply_idle_and_lipsync(
    rigs: Dict[str, Dict[str, bpy.types.Object]],
    visemes_data: Dict[str, Any],
    fps: int,
    total_sec: float,
) -> None:
    """Animasi napas halus + ayunan tangan + lip-sync eksklusif karakter yang sedang bicara."""
    tracks = visemes_data.get("tracks", {})
    for cid, rig in rigs.items():
        if cid == "anjing":
            continue
        mouth = rig["mouth"]
        head = rig["head"]
        torso = rig["torso"]
        cues = tracks.get(cid, [])

        # Lip-sync dari JSON visemes (Rhubarb / RMS fallback)
        base_scale = mouth.scale.copy()
        mouth.scale = (base_scale.x, base_scale.y, base_scale.z * 0.25)
        mouth.keyframe_insert(data_path="scale", frame=1)
        for cue in cues:
            f_start = max(1, int(round(cue["start"] * fps)))
            open_v = max(0.18, float(cue["open"]) * 2.8)
            mouth.scale = (base_scale.x * (0.9 + 0.15 * cue["open"]), base_scale.y, base_scale.z * open_v)
            mouth.keyframe_insert(data_path="scale", frame=f_start)
            f_end = max(f_start + 1, int(round(cue["end"] * fps)))
            mouth.scale = (base_scale.x, base_scale.y, base_scale.z * 0.22)
            mouth.keyframe_insert(data_path="scale", frame=f_end)

        # Napas mikro & gerak kepala alami sepanjang episode
        step_f = max(12, int(fps * 1.2))
        for f in range(1, int(total_sec * fps) + 1, step_f):
            phase = (f / fps) * 2.2 + hash(cid) % 5
            torso.location.z = 0.016 * math.sin(phase)
            torso.keyframe_insert(data_path="location", frame=f)
            head.rotation_euler = (math.radians(2.2 * math.sin(phase * 0.8)), 0.0, math.radians(3.0 * math.cos(phase * 0.5)))
            head.keyframe_insert(data_path="rotation_euler", frame=f)


def animate_story_blocking(
    rigs: Dict[str, Dict[str, bpy.types.Object]],
    props: Dict[str, bpy.types.Object],
    fps: int,
) -> None:
    """Blocking posisi & aksi seluruh 8 karakter untuk Scene 0 sampai Scene 6."""
    ix = 30.0
    fr = lambda s: max(1, int(round(s * fps)))

    # --- SCENE 0 (0.0 – 26.18s): Eksterior hujan malam menuju pintu rumah ---
    key_loc_rot(rigs["zezen"]["root"], fr(0.0), (-1.2, -7.8, 0.0), 175)
    key_loc_rot(rigs["dekdun"]["root"], fr(0.0), (0.0, -8.3, 0.0), 180)
    key_loc_rot(rigs["omyek"]["root"], fr(0.0), (1.3, -8.1, 0.0), 188)

    key_loc_rot(rigs["zezen"]["root"], fr(14.0), (-1.0, -2.5, 0.0), 170)
    key_loc_rot(rigs["dekdun"]["root"], fr(14.0), (0.1, -2.9, 0.0), 178)
    key_loc_rot(rigs["omyek"]["root"], fr(14.0), (1.2, -2.6, 0.0), 192)

    key_loc_rot(rigs["zezen"]["root"], fr(25.8), (-0.6, 1.8, 0.0), 180)
    key_loc_rot(rigs["dekdun"]["root"], fr(25.8), (0.0, 1.5, 0.0), 180)
    key_loc_rot(rigs["omyek"]["root"], fr(25.8), (0.7, 1.9, 0.0), 180)

    # --- SCENE 1 (26.18 – 46.10s): Interior, Tuyul curi dompet, reveal Pocong ---
    for cid, pos, rot in (
        ("zezen", (ix - 1.5, -1.6, 0.0), -18),
        ("dekdun", (ix - 0.5, -2.1, 0.0), 0),
        ("omyek", (ix + 1.0, -1.4, 0.0), 22),
        ("tuyul", (ix + 1.8, -1.1, 0.0), -35),
        ("pocong", (ix + 2.6, 3.2, 0.0), 20),
        ("kuntilanak", (ix + 4.4, 5.2, 2.95), 25),
        ("nekdin", (ix - 3.6, 3.8, 0.0), -25),
        ("anjing", (ix - 4.8, 2.6, 0.0), -15),
    ):
        key_loc_rot(rigs[cid]["root"], fr(26.2), pos, rot)

    key_loc_rot(props["wallet"], fr(26.5), (ix + 1.6, -1.2, 0.55), 10)
    key_loc_rot(rigs["tuyul"]["root"], fr(31.8), (ix - 1.8, 1.2, 0.0), 45)
    key_loc_rot(props["wallet"], fr(31.8), (ix - 1.6, 1.1, 0.52), 45)
    key_loc_rot(rigs["omyek"]["root"], fr(32.0), (ix + 0.2, 1.0, 0.0), 55)
    key_loc_rot(rigs["omyek"]["root"], fr(37.6), (ix + 0.8, -0.8, 0.0), -30)
    key_loc_rot(rigs["pocong"]["root"], fr(35.0), (ix + 2.0, 2.2, 0.22), 18)
    key_loc_rot(rigs["pocong"]["root"], fr(36.2), (ix + 2.0, 2.2, 0.0), 18)

    # --- SCENE 2 (46.10 – 63.78s): Kuntilanak turun tangga, ribut soal sisir ---
    key_loc_rot(rigs["kuntilanak"]["root"], fr(46.2), (ix + 3.8, 3.6, 2.4), 30)
    key_loc_rot(rigs["kuntilanak"]["root"], fr(50.5), (ix + 2.6, 2.5, 0.55), 25)
    key_loc_rot(rigs["tuyul"]["root"], fr(55.2), (ix + 0.4, 0.8, 0.0), 0)
    key_loc_rot(props["comb"], fr(55.2), (ix + 0.55, 0.65, 0.68), 18)

    # --- SCENE 3 (63.78 – 92.72s): Nek Din muncul dengan tongkat, hangat ---
    key_loc_rot(rigs["nekdin"]["root"], fr(63.9), (ix - 2.8, 2.6, 0.0), -18)
    key_loc_rot(rigs["nekdin"]["root"], fr(71.0), (ix - 0.8, 1.2, 0.0), -8)
    key_loc_rot(rigs["tuyul"]["root"], fr(71.6), (ix + 0.3, 0.4, 0.0), -25)
    key_loc_rot(props["wallet"], fr(72.6), (ix + 0.9, -0.6, 0.85), 0)
    key_loc_rot(rigs["omyek"]["root"], fr(74.0), (ix + 1.0, -0.8, 0.0), 18)

    # --- SCENE 4 (92.72 – 119.66s): Foto rahasia lama ---
    key_loc_rot(rigs["zezen"]["root"], fr(93.0), (ix - 1.2, 2.6, 0.0), -160)
    key_loc_rot(rigs["dekdun"]["root"], fr(97.0), (ix - 0.4, 2.4, 0.0), 160)
    key_loc_rot(props["photo"], fr(96.8), (ix - 0.9, 2.2, 1.2), 180)
    key_loc_rot(props["photo"], fr(100.5), (ix - 0.9, 2.2, 1.2), 0)  # Dibalik agar tulisan terlihat
    key_loc_rot(rigs["nekdin"]["root"], fr(106.2), (ix - 0.8, 1.5, 0.0), -15)

    # --- SCENE 5 (119.66 – 146.95s): Anjing penjaga kejar Om Yek, dijinakkan Zezen ---
    key_loc_rot(rigs["anjing"]["root"], fr(119.7), (ix - 2.6, 0.8, 0.0), -75)
    key_loc_rot(rigs["omyek"]["root"], fr(120.0), (ix + 1.3, -0.6, 0.0), 25)
    key_loc_rot(rigs["omyek"]["root"], fr(127.8), (ix - 1.6, -2.2, 0.0), 125)
    key_loc_rot(rigs["anjing"]["root"], fr(128.0), (ix - 0.5, -1.6, 0.0), 120)
    key_loc_rot(rigs["omyek"]["root"], fr(131.5), (ix + 2.4, -1.5, 0.0), -65)
    key_loc_rot(rigs["anjing"]["root"], fr(131.7), (ix + 1.2, -1.1, 0.0), -70)
    key_loc_rot(rigs["zezen"]["root"], fr(139.2), (ix - 0.6, -0.2, 0.0), -15)
    key_loc_rot(rigs["anjing"]["root"], fr(140.4), (ix - 0.1, -0.7, 0.0), 25)

    # --- SCENE 6 (146.95 – 169.72s): Hujan reda, pamit di teras eksterior, ending foto ---
    key_loc_rot(rigs["nekdin"]["root"], fr(147.0), (0.0, 2.0, 0.0), 0)
    key_loc_rot(rigs["dekdun"]["root"], fr(147.0), (1.1, -0.6, 0.0), 155)
    key_loc_rot(rigs["zezen"]["root"], fr(147.0), (-0.7, -0.5, 0.0), -160)
    key_loc_rot(rigs["omyek"]["root"], fr(147.0), (2.2, -1.4, 0.0), 170)
    key_loc_rot(rigs["anjing"]["root"], fr(147.0), (-2.0, 1.4, 0.0), -25)
    key_loc_rot(props["photo"], fr(152.5), (-0.4, 0.4, 1.05), 180)
    key_loc_rot(rigs["omyek"]["root"], fr(159.2), (3.8, -6.5, 0.0), 180)
    key_loc_rot(rigs["anjing"]["root"], fr(159.4), (2.9, -4.6, 0.0), 180)
    key_loc_rot(props["photo"], fr(162.0), (-0.65, -2.5, 1.15), 0)  # Close-up tulisan belakang


def setup_camera_shots(timeline: Dict[str, Any], fps: int) -> bpy.types.Object:
    cam_data = bpy.data.cameras.new("Cam_Main")
    cam_data.lens = 34.0
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 36.0
    cam_obj = bpy.data.objects.new("Cam_Main", cam_data)
    bpy.context.scene.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj

    ix = 30.0
    shot_poses: Dict[str, Tuple[Tuple[float, float, float], Tuple[float, float, float], float]] = {
        # Exterior (Scene 0 & 6)
        "establishing_crane_down": ((0.0, -14.5, 6.2), (0.0, 4.0, 2.2), 28.0),
        "tracking_low_side": ((-4.2, -8.5, 1.5), (0.0, -3.5, 1.1), 35.0),
        "medium_zezen_excited": ((-2.4, -5.2, 1.5), (-0.9, -2.4, 1.1), 42.0),
        "ots_dekdun_concern": ((1.4, -5.4, 1.7), (0.0, -2.6, 1.3), 42.0),
        "medium_omyek_push_door": ((2.2, -1.8, 1.8), (0.4, 2.0, 1.5), 35.0),
        "medium_dekdun_porch": ((2.2, -3.8, 1.6), (0.6, -0.2, 1.2), 40.0),
        "ots_photo_handover": ((-1.8, -2.8, 1.5), (-0.3, 0.8, 1.1), 45.0),
        "medium_zezen_warm": ((-2.1, -3.2, 1.35), (-0.7, -0.5, 1.0), 46.0),
        "wide_porch_exit_chase": ((0.0, -11.5, 3.2), (1.0, -2.0, 1.2), 28.0),
        "ecu_photo_pullback_slowmo": ((-0.65, -3.9, 1.15), (-0.65, -2.5, 1.15), 55.0),
        # Interior (Scene 1–5)
        "closeup_tuyul_sneak": ((ix + 1.2, -3.2, 0.9), (ix + 1.7, -1.1, 0.7), 45.0),
        "tracking_whip_chase": ((ix - 0.8, -4.4, 1.8), (ix - 0.5, 1.0, 1.0), 30.0),
        "dolly_in_pocong": ((ix + 1.0, -0.8, 1.7), (ix + 2.1, 2.2, 1.4), 40.0),
        "closeup_omyek_panic": ((ix + 0.6, -3.2, 1.7), (ix + 0.8, -0.8, 1.55), 50.0),
        "medium_zezen_laugh": ((ix - 2.6, -3.8, 1.3), (ix - 1.4, -1.5, 1.05), 42.0),
        "low_angle_stairs_pan": ((ix + 0.4, -2.6, 1.2), (ix + 3.2, 3.0, 2.2), 30.0),
        "two_shot_ghost_argue": ((ix - 0.2, -3.4, 1.7), (ix + 2.2, 2.4, 1.4), 32.0),
        "closeup_tuyul_comb": ((ix + 0.1, -1.6, 0.85), (ix + 0.45, 0.8, 0.68), 46.0),
        "medium_dekdun_thinking": ((ix - 1.8, -4.2, 1.5), (ix - 0.5, -2.0, 1.25), 42.0),
        "low_cane_tilt_up_nekdin": ((ix - 1.0, -0.6, 0.8), (ix - 2.4, 2.4, 1.15), 38.0),
        "medium_tuyul_reluctant": ((ix + 1.8, -2.0, 0.9), (ix + 0.3, 0.4, 0.65), 42.0),
        "warm_wide_living_room": ((ix, -5.6, 2.4), (ix, 1.2, 1.3), 26.0),
        "ots_omyek_whisper": ((ix + 2.2, -3.0, 1.6), (ix + 0.6, -0.4, 1.35), 42.0),
        "medium_nekdin_smile": ((ix - 1.6, -2.2, 1.5), (ix - 0.8, 1.2, 1.3), 44.0),
        "pan_zezen_to_wall_photo": ((ix - 1.2, -1.8, 1.5), (ix - 1.2, 4.5, 1.8), 32.0),
        "ots_photo_front_ecu": ((ix - 0.9, 0.6, 1.25), (ix - 0.9, 2.2, 1.2), 54.0),
        "ecu_photo_back_slowmo": ((ix - 0.9, 0.95, 1.2), (ix - 0.9, 2.2, 1.2), 58.0),
        "dolly_in_nekdin_shock": ((ix - 1.6, -1.4, 1.5), (ix - 0.8, 1.5, 1.35), 48.0),
        "medium_dekdun_curious": ((ix + 1.2, -0.8, 1.45), (ix - 0.4, 2.4, 1.25), 42.0),
        "closeup_nekdin_sad": ((ix - 1.3, -0.9, 1.5), (ix - 0.8, 1.5, 1.4), 52.0),
        "whip_pan_dog_entry": ((ix - 0.2, -3.8, 1.4), (ix - 2.2, 0.6, 0.8), 32.0),
        "medium_nekdin_laugh": ((ix - 2.2, -2.0, 1.5), (ix - 0.8, 1.4, 1.3), 40.0),
        "tracking_fast_dog_chase": ((ix, -5.8, 2.2), (ix, -1.4, 0.9), 28.0),
        "two_shot_ghost_react": ((ix - 0.4, -2.6, 1.8), (ix + 2.4, 2.5, 1.5), 32.0),
        "low_warm_zezen_pet_dog": ((ix - 1.8, -2.4, 0.95), (ix - 0.3, -0.4, 0.65), 42.0),
        "medium_nekdin_impressed": ((ix - 1.8, -1.8, 1.5), (ix - 0.8, 1.4, 1.35), 42.0),
    }

    for sc in timeline["scenes"]:
        for shot in sc["shots"]:
            cam_pos, target, lens = shot_poses.get(shot["camera"], ((0.0, -9.0, 2.2), (0.0, 1.0, 1.3), 35.0))
            f0 = max(1, int(round(shot["start"] * fps)))
            cam_obj.location = Vector(cam_pos)
            direction = Vector(target) - Vector(cam_pos)
            cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
            cam_data.lens = lens
            cam_data.dof.use_dof = bool(shot.get("dof", False))
            cam_data.dof.focus_distance = direction.length
            cam_data.dof.aperture_fstop = 2.8 if shot.get("dof", False) else 8.0

            cam_obj.keyframe_insert(data_path="location", frame=f0)
            cam_obj.keyframe_insert(data_path="rotation_euler", frame=f0)
            cam_data.keyframe_insert(data_path="lens", frame=f0)
            cam_data.dof.keyframe_insert(data_path="focus_distance", frame=f0)

            # Set interpolation CONSTANT hanya pada frame cut? Biar halus kita pakai linear micro drift
            f1 = max(f0 + 1, int(round((shot["end"] - 0.04) * fps)))
            cam_obj.location = Vector(cam_pos) + Vector((0.12, 0.25, -0.04))
            cam_obj.keyframe_insert(data_path="location", frame=f1)

    return cam_obj


def _enable_cycles_gpu(scene: bpy.types.Scene) -> bool:
    """Aktifkan CUDA/OPTIX GPU di Cycles jika tersedia (jauh lebih cepat dari CPU)."""
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        for dev_type in ("OPTIX", "CUDA", "HIP", "METAL"):
            try:
                prefs.compute_device_type = dev_type
                prefs.get_devices()
                gpu_devs = [d for d in prefs.devices if d.type != "CPU"]
                if gpu_devs:
                    for d in prefs.devices:
                        d.use = (d.type != "CPU")
                    scene.cycles.device = "GPU"
                    print(f"[STEP4] Cycles GPU aktif: {dev_type} ({gpu_devs[0].name})")
                    return True
            except Exception:
                continue
    except Exception:
        pass
    scene.cycles.device = "CPU"
    return False


def configure_render(mode: str, engine_pref: str, fps: int) -> None:
    scene = bpy.context.scene
    if mode == "preview":
        scene.render.resolution_x = 540
        scene.render.resolution_y = 960
        scene.render.fps = 15
        eevee_samples = 4
        cycles_samples = 6
    else:
        scene.render.resolution_x = 1080
        scene.render.resolution_y = 1920
        scene.render.fps = fps
        eevee_samples = 16
        cycles_samples = 20

    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "FFMPEG"
    scene.render.ffmpeg.format = "MPEG4"
    scene.render.ffmpeg.codec = "H264"
    scene.render.ffmpeg.constant_rate_factor = "MEDIUM" if mode == "preview" else "HIGH"
    scene.render.ffmpeg.ffmpeg_preset = "REALTIME" if mode == "preview" else "GOOD"
    scene.render.ffmpeg.audio_codec = "NONE"

    available_engines = {item.identifier for item in scene.render.bl_rna.properties["engine"].enum_items}
    use_cycles = engine_pref == "cycles" or (
        engine_pref == "auto" and "CYCLES" in available_engines and os.environ.get("USE_CYCLES") == "1"
    )
    if use_cycles and "CYCLES" in available_engines:
        scene.render.engine = "CYCLES"
        _enable_cycles_gpu(scene)
        scene.cycles.samples = cycles_samples
        scene.cycles.use_adaptive_sampling = True
        scene.cycles.adaptive_threshold = 0.05 if mode == "preview" else 0.02
        scene.cycles.use_denoising = True
        scene.cycles.use_persistent_data = True
        scene.cycles.max_bounces = 3
        scene.cycles.diffuse_bounces = 2
        scene.cycles.glossy_bounces = 2
    elif "BLENDER_EEVEE_NEXT" in available_engines:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
        if hasattr(scene.eevee, "taa_render_samples"):
            scene.eevee.taa_render_samples = eevee_samples
    else:
        scene.render.engine = "BLENDER_EEVEE"
        if hasattr(scene.eevee, "taa_render_samples"):
            scene.eevee.taa_render_samples = eevee_samples


def main() -> int:
    args = parse_cli_args()
    timeline = json.loads(args.timeline.read_text(encoding="utf-8"))
    visemes = json.loads(args.visemes.read_text(encoding="utf-8"))
    args.out_dir.mkdir(parents=True, exist_ok=True)

    render_fps = 15 if args.mode == "preview" else int(timeline.get("fps", 30))
    total_sec = float(timeline["duration_sec"])

    clear_scene()
    col_ext = add_collection("Exterior")
    col_int = add_collection("Interior")
    col_chars = add_collection("Characters")

    tex_dir = args.out_dir / "textures"
    props = build_environment(col_ext, col_int, tex_dir)
    build_rain_particles(col_ext, render_fps, int(total_sec * render_fps))
    setup_world_and_lights(args.mode, render_fps)

    rigs: Dict[str, Dict[str, bpy.types.Object]] = {}
    for cid, pal in timeline["character_palettes"].items():
        if cid == "anjing":
            rigs[cid] = build_dog_rig(pal, col_chars)
        else:
            rigs[cid] = build_humanoid_rig(cid, pal, col_chars)

    animate_story_blocking(rigs, props, render_fps)
    apply_idle_and_lipsync(rigs, visemes, render_fps, total_sec)
    setup_camera_shots(timeline, render_fps)
    configure_render(args.mode, args.engine, render_fps)

    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = int(round(total_sec * render_fps))

    if args.save_blend:
        args.save_blend.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(args.save_blend))
        print(f"[STEP4] File .blend tersimpan: {args.save_blend}")

    for sc in timeline["scenes"]:
        sid = sc["id"]
        if args.scene_filter and sid != args.scene_filter:
            continue
        f_start = max(1, int(round(float(sc["start"]) * render_fps)))
        f_end = max(f_start + 1, int(round(float(sc["end"]) * render_fps)))
        scene.frame_start = f_start
        scene.frame_end = f_end
        out_mp4 = args.out_dir / f"{sid}.mp4"
        scene.render.filepath = str(out_mp4)
        print(f"[STEP4] Render {sid} ({args.mode}) frames {f_start}..{f_end} -> {out_mp4}")
        bpy.ops.render.render(animation=True)

    print("[STEP4] Seluruh scene selesai dirender.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
