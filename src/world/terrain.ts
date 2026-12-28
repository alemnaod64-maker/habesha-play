/** Shape and colour of the ground. Pure functions, shared by collision, 3D, the 2D view and the map. */
import { clamp, fbm, lerp, noise, pathDistance, smooth } from '../core/math';
import { cityColor, cityHeight, isCity, keepInCity } from '../city/plan';
import { isTown, keepInTown, townColor, townHeight } from '../towns/kit';
import { AWDI, FIELD, FIELDS, LOOKOUT, ROADS } from './layout';

export const WORLD_HALF = 512;
export const PLAY_HALF = 440;
/** Nearest place where a player may be. */
export const keepIn = (x: number, z: number) => (isCity(x) ? keepInCity(x, z) : isTown(x) ? keepInTown(x, z) : { x: clamp(x, -PLAY_HALF, PLAY_HALF), z: clamp(z, -PLAY_HALF, PLAY_HALF) });

export const roadDistance = (x: number, z: number) => {
  let d = Infinity;
  for (const r of ROADS) d = Math.min(d, pathDistance(x, z, r));
  return d;
};
export const inField = (x: number, z: number, pad = 0) =>
  FIELDS.some((f) => Math.abs(x - f.x) < f.w / 2 + pad && Math.abs(z - f.z) < f.d / 2 + pad);

export function height(x: number, z: number): number {
  if (isCity(x)) return cityHeight(x, z);
  if (isTown(x)) return townHeight(x, z);
  const r = Math.hypot(x, z);
  const hills = (fbm(x / 120, z / 120, 4, 11) - 0.5) * 34, small = (noise(x / 13, z / 13, 5) - 0.5) * 0.7;
  const calm = smooth(66, 170, r);
  // Fields south of the village step down like real highland terraces.
  const south = smooth(85, 150, z) * (1 - smooth(90, 170, Math.abs(x))) * (1 - smooth(170, 240, z));
  let h = lerp(0, hills, calm * (1 - south * 0.85)) + small * (0.25 + 0.75 * calm);
  const k = 1 - smooth(0, 78, Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z));
  h = lerp(h, 27, k * k * (3 - 2 * k));
  // The football field is levelled by hand.
  const fd = Math.hypot(Math.max(0, Math.abs(x - FIELD.x) - FIELD.hx - 2), Math.max(0, Math.abs(z - FIELD.z) - FIELD.hz - 2)); if (fd < 20) h = lerp(0.2, h, smooth(0, 20, fd));
  // Tablelands (ambas) close the valley in.
  const edge = Math.max(Math.abs(x), Math.abs(z)) + (fbm(x / 90, z / 90, 3, 31) - 0.5) * 120;
  const rise = smooth(330, 520, edge) * 92 + smooth(300, 420, edge) * 12, step = 23, t = rise / step, f = t - Math.floor(t);
  h += (Math.floor(t) + smooth(0.5, 0.95, f)) * step * 0.75 + rise * 0.25;
  return h;
}
export function slope(x: number, z: number, e = 0.6) {
  return Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e);
}

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const SOIL: RGB = [0.60, 0.42, 0.27], GRASS: RGB = [0.55, 0.52, 0.25], GREEN: RGB = [0.36, 0.43, 0.20], ROCK: RGB = [0.50, 0.42, 0.36], RED: RGB = [0.56, 0.33, 0.21];
const PATH: RGB = [0.74, 0.58, 0.41], CROP: RGB = [0.78, 0.63, 0.28], FURROW: RGB = [0.45, 0.29, 0.18], CLAY: RGB = [0.80, 0.66, 0.48];
/** Ground colour, sRGB 0 to 1. */
export function groundColor(x: number, z: number, steep: number): RGB {
  if (isCity(x)) return cityColor(x, z);
  if (isTown(x)) return townColor(x, z);
  let c = mix(SOIL, GRASS, smooth(0.38, 0.62, fbm(x / 34, z / 34, 3, 3)));
  c = mix(c, GREEN, smooth(0.56, 0.75, fbm(x / 58, z / 58, 3, 8)) * 0.8);
  c = mix(c, RED, smooth(0.6, 0.8, noise(x / 24, z / 24, 19)) * 0.5);
  c = mix(c, ROCK, smooth(0.5, 0.95, steep));
  const yard = 1 - smooth(20, 62, Math.hypot(x, z) + (noise(x / 9, z / 9, 23) - 0.5) * 22);
  c = mix(c, PATH, yard * 0.85);
  const pitch = Math.max(Math.abs(x - FIELD.x) - FIELD.hx, Math.abs(z - FIELD.z) - FIELD.hz); if (pitch < 2) c = mix(c, PATH, (1 - smooth(-0.5, 2, pitch + (noise(x / 3, z / 3, 6) - 0.5) * 2)) * 0.8);
  if (inField(x, z)) c = mix(CROP, FURROW, smooth(0.3, 0.8, Math.sin(x * 2.6) * 0.5 + 0.5) * 0.55);
  c = mix(c, PATH, 1 - smooth(1.5, 3.1, roadDistance(x, z) + (noise(x / 2.5, z / 2.5, 2) - 0.5) * 1.2));
  c = mix(c, CLAY, 1 - smooth(AWDI.r - 0.8, AWDI.r + 0.4, Math.hypot(x - AWDI.x, z - AWDI.z)));
  const n = 0.9 + noise(x / 3.1, z / 3.1, 41) * 0.2;
  return [clamp(c[0] * n, 0, 1), clamp(c[1] * n, 0, 1), clamp(c[2] * n, 0, 1)];
}
