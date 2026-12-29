"""Campur VO (100%), BGM (10%) dan SFX sintetis (10-15%). Juga tulis envelope VO untuk lip-sync.
Pakai: python3 mix_audio.py vo.mp3 bgm.mp3"""
import json, subprocess, sys, wave, pathlib
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
T = json.loads((HERE / "timeline.json").read_text())
SR, DUR = 44100, T["duration"]
N = int(SR * DUR)
rng = np.random.default_rng(7)

def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)

def fit(a):
    out = np.zeros((N, 2)); n = min(N, len(a)); out[:n] = a[:n]; return out

def tt(d): return np.arange(int(SR * d)) / SR
def env(d, a=0.01, r=0.1):
    x = tt(d); return np.minimum(1, x / a) * np.minimum(1, (d - x) / r).clip(0)
def noise(d, lo, hi):
    n = int(SR * d); f = np.fft.rfft(rng.standard_normal(n)); q = np.fft.rfftfreq(n, 1 / SR)
    f[(q < lo) | (q > hi)] = 0; y = np.fft.irfft(f, n); return y / (np.abs(y).max() + 1e-9)
def sweep(d, f0, f1):
    f = np.linspace(f0, f1, int(SR * d)); return np.sin(2 * np.pi * np.cumsum(f) / SR)

def quack():
    d = 0.16; x = tt(d); s = sum(np.sin(2*np.pi*520*k*x - 3*np.sin(2*np.pi*31*x)) / k for k in (1, 2, 3, 5))
    return s / 2 * env(d, .01, .07)
def splash(): return noise(.45, 200, 3500) * np.exp(-tt(.45) * 9)
def pump():   return noise(.35, 500, 2500) * env(.35, .08, .15)
def ding():
    x = tt(.7); return (np.sin(2*np.pi*1320*x) + .6*np.sin(2*np.pi*1980*x)) / 1.6 * np.exp(-x*6)
def chaching():
    a = ding(); y = np.zeros(int(SR*.85)); y[:len(a)] += a; y[int(SR*.12):int(SR*.12)+len(a)] += a
    return y / 2 + np.pad(noise(.1, 3000, 9000), (0, len(y) - int(SR*.1))) * .3
def crunch(): return noise(.09, 1500, 8000) * env(.09, .003, .06)
def swish():  return noise(.22, 1200, 6000) * env(.22, .08, .12)
def engine(d, f):
    x = tt(d); s = sum(np.sin(2*np.pi*f*k*x) / k for k in range(1, 7))
    s = s / 2.2 * (.7 + .3*np.sin(2*np.pi*f/4*x)) + .25*noise(d, 80, 900)
    return s * env(d, .5, .5)
def buzz(d):
    x = tt(d); s = sum(np.sin(2*np.pi*f*x + 2*np.sin(2*np.pi*6*x)) for f in (182, 189, 364, 551))
    return s / 4 * env(d, .7, .7)

sfx = np.zeros(N)
def put(t, s, g):
    i = int(t * SR); n = min(len(s), N - i)
    if n > 0: sfx[i:i+n] += s[:n] * g

S = {s["id"]: s["start"] for s in T["scenes"]}
for t in (1.3, 4.6, 7.4, 24.0, 27.8, 62.3, 63.1, 64.4, 65.9): put(t, quack(), .10); put(t + .24, quack(), .08)
for t in T["hoeHits"]: put(t, splash(), .15)
put(T["slip"], splash(), .15)
for i in range(8): put(S["semprot"] + .5 + i * 1.1, pump(), .10)
put(S["traktor"], engine(S["semprot"] - S["traktor"], 48), .12)
put(S["drone"] + 3.5, buzz(S["sabit"] - S["drone"] - 3.5), .12)
t = T["sickle"]["from"]
while t < T["sickle"]["to"]: put(t + .25, swish(), .13); t += T["sickle"]["every"]
put(S["harvester"], engine(S["iot"] - S["harvester"], 38), .14)
put(T["sackPat"], chaching(), .13)
for t in T["swipes"]: put(t, ding(), .11)
for t in (68.6, 69.3, 72.4, 73.1, 75.2, 75.9, 76.5): put(t, crunch(), .14)

vo = fit(load(sys.argv[1]))
bgm = fit(load(sys.argv[2])) * 0.10
x = np.arange(N) / SR
f0, f1 = T["bgmFade"]
bgm *= (np.clip(x / 0.6, 0, 1) * np.clip((f1 - x) / (f1 - f0), 0, 1))[:, None]
mix = vo + bgm + sfx[:, None]
peak = np.abs(mix).max()
if peak > 0.99: mix *= 0.99 / peak

(HERE / "audio").mkdir(exist_ok=True)
with wave.open(str(HERE / "audio" / "mix_final.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())

hop = SR // T["fps"]; mono = vo.mean(1)
rms = np.array([np.sqrt(np.mean(mono[i*hop:(i+1)*hop]**2) if i*hop < N else 0) for i in range(int(np.ceil(DUR*T["fps"])))])
rms = np.clip(np.nan_to_num(rms) / np.percentile(rms, 95), 0, 1)
(HERE / "audio" / "mouth.json").write_text(json.dumps([round(float(v), 3) for v in rms]))
print("OK peak", round(float(peak), 3), "frames", len(rms))
