/**
 * Frame-deterministic choreography for the 79.386s miniature-villa short.
 * Always evaluate from frame / fps so preview and final render stay in sync.
 */
export interface VillaState {
  t: number;
  scene: number;
  sceneProgress: number;
  mood: string;
  camera: string;
  led: number;
  paint: number;
  upperFloor: number;
  grass: number;
  pool: number;
  pullBack: number;
  duckReveal: number;
}

const scenes = [
  { start: 0, end: 9.545, camera: 'macro_low_tracking', mood: 'day_dusty' },
  { start: 9.545, end: 23.307, camera: 'macro_peek_then_low_roof_hero', mood: 'bright_crisp' },
  { start: 23.307, end: 44.234, camera: 'low_angle_hero_whip_pan_paint_matchcut', mood: 'bright_crisp' },
  { start: 44.234, end: 55.158, camera: 'macro_surface_tracking', mood: 'clean_daylight' },
  { start: 55.158, end: 68.398, camera: 'slow_cinematic_orbit', mood: 'cool_blue_to_warm_led' },
  { start: 68.398, end: 79.386, camera: 'pull_back_crane_up_final_reveal', mood: 'warm_twilight' },
] as const;

const clamp = (value: number): number => Math.max(0, Math.min(1, value));
const smooth = (value: number): number => {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
};
const ramp = (time: number, start: number, end: number): number =>
  smooth((time - start) / (end - start));

export function sampleVillaState(frame: number, fps = 30): VillaState {
  const safeFps = Math.max(1, fps);
  const safeFrame = Math.max(0, frame);
  const t = safeFrame / safeFps;
  let sceneIndex = scenes.findIndex((scene, index) =>
    t >= scene.start && (t < scene.end || index === scenes.length - 1),
  );
  if (sceneIndex < 0) sceneIndex = 0;
  const scene = scenes[sceneIndex];

  return {
    t,
    scene: sceneIndex + 1,
    sceneProgress: clamp((t - scene.start) / (scene.end - scene.start)),
    mood: scene.mood,
    camera: scene.camera,
    led: ramp(t, 63.5, 65.2),
    paint: ramp(t, 32, 38),
    upperFloor: ramp(t, 23.307, 31),
    grass: ramp(t, 44.234, 47),
    pool: ramp(t, 49.5, 52.5),
    pullBack: ramp(t, 71.5, 79),
    duckReveal: ramp(t, 76, 78.8),
  };
}
