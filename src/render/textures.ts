/** Surface textures drawn by code at start-up. Temporary until real texture files are made. */
import * as THREE from 'three';
import { clamp, fbm, hash2, noise, smooth } from '../core/math';

type Sample = (u: number, v: number) => { h: number; c: [number, number, number] };
function bake(size: number, sample: Sample, bump: number) {
  const hs = new Float32Array(size * size), color = document.createElement('canvas'), normal = document.createElement('canvas');
  color.width = color.height = normal.width = normal.height = size;
  const cg = color.getContext('2d')!, ng = normal.getContext('2d')!, ci = cg.createImageData(size, size), ni = ng.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const s = sample(x / size, y / size), i = y * size + x;
    hs[i] = s.h; ci.data.set([s.c[0] * 255, s.c[1] * 255, s.c[2] * 255, 255].map((v) => clamp(v, 0, 255)), i * 4);
  }
  const at = (x: number, y: number) => hs[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * bump, dy = (at(x, y + 1) - at(x, y - 1)) * bump, l = Math.hypot(dx, dy, 1);
    ni.data.set([(dx / l) * 127 + 128, (dy / l) * 127 + 128, 127 / l + 128, 255], (y * size + x) * 4);
  }
  cg.putImageData(ci, 0, 0); ng.putImageData(ni, 0, 0);
  const wrap = (c: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: wrap(color, true), normalMap: wrap(normal, false) };
}
/** Noise that repeats without a seam. */
const tile = (u: number, v: number, n: number, seed: number) => {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = (t: number) => t * t * (3 - 2 * t), m = (k: number) => ((k % n) + n) % n;
  const p = hash2(m(i), m(j), seed), q = hash2(m(i + 1), m(j), seed), r = hash2(m(i), m(j + 1), seed), w = hash2(m(i + 1), m(j + 1), seed);
  return (p + (q - p) * s(a)) * (1 - s(b)) + (r + (w - r) * s(a)) * s(b);
};
const grain = (u: number, v: number, n: number, seed: number) => tile(u, v, n, seed) * 0.5 + tile(u, v, n * 2, seed + 1) * 0.3 + tile(u, v, n * 4, seed + 2) * 0.2;

export function stone(size: number) {
  const nx = 6, ny = 9;
  return bake(size, (u, v) => {
    const wu = u + (tile(u, v, 12, 4) - 0.5) * 0.03, wv = v + (tile(u, v, 12, 9) - 0.5) * 0.02, x = wu * nx, y = wv * ny, i = Math.floor(x), j = Math.floor(y);
    let a = 9, b = 9, id = 0;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
      const m = (i + p + nx) % nx, n = (j + q + ny) % ny, px = i + p + 0.5 + (hash2(m, n, 1) - 0.5) * 0.7 + (n % 2) * 0.35, py = j + q + 0.5 + (hash2(m, n, 2) - 0.5) * 0.35;
      const d = Math.hypot((px - x) * 0.85, (py - y) * 1.1);
      if (d < a) { b = a; a = d; id = hash2(m, n, 3); } else if (d < b) b = d;
    }
    const edge = clamp((b - a) * 5.5, 0, 1), g = grain(u, v, 24, 6), tone = 0.55 + id * 0.34 + (g - 0.5) * 0.25, warm = hash2(Math.floor(id * 99), 1, 5) * 0.12;
    const s = [tone * (1.02 + warm), tone * (0.95 + warm * 0.5), tone * 0.85], mud = 0.5 + g * 0.18;
    return { h: Math.sqrt(edge) * 0.8 + g * 0.2, c: [s[0] * edge + mud * 1.05 * (1 - edge), s[1] * edge + mud * 0.78 * (1 - edge), s[2] * edge + mud * 0.56 * (1 - edge)] };
  }, size / 90);
}
export const wood = (size: number) => bake(size, (u, v) => {
  const ring = Math.sin((u * 8 + tile(u, v * 0.25, 8, 3) * 1.6) * Math.PI * 2) * 0.5 + 0.5, g = grain(u, v, 40, 7), t = 0.64 + ring * 0.16 + (g - 0.5) * 0.3;
  return { h: ring * 0.6 + g * 0.4, c: [t, t * 0.86, t * 0.7] };
}, size / 190);
export const thatch = (size: number) => bake(size, (u, v) => {
  const s = tile(u, v * 0.12, 64, 3) * 0.7 + tile(u, v * 0.4, 128, 5) * 0.3, layer = (v * 5) % 1, t = 0.42 + s * 0.42 - (layer < 0.1 ? 0.14 : 0) + layer * 0.05;
  return { h: s * 0.7 + layer * 0.4, c: [t * 1.05, t * 0.86, t * 0.55] };
}, size / 100);
export const earth = (size: number) => bake(size, (u, v) => {
  const g = grain(u, v, 14, 2), p = tile(u, v, 70, 8), t = 0.66 + (g - 0.5) * 0.5 + (p > 0.86 ? 0.1 : 0);
  return { h: g + (p > 0.86 ? 0.35 : 0), c: [t, t * 0.97, t * 0.93] };
}, size / 150);
/** Light and dark detail that multiplies the ground colour. */
export const ground = (size: number) => bake(size, (u, v) => {
  const g = grain(u, v, 16, 12), p = smooth(0.8, 0.95, tile(u, v, 100, 18)), q = smooth(0.76, 0.96, tile(u, v, 60, 22)), t = 0.86 + (g - 0.5) * 0.4 + p * 0.1 - q * 0.1;
  return { h: g * 0.9 + p * 0.22, c: [t, t, t] };
}, size / 170);

/** A spray of leaves on a clear background. */
export function leaves(kind: 'fine' | 'broad') {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d')!; let k = 1;
  const r = () => hash2(k++, kind === 'fine' ? 3 : 8, 4);
  const count = kind === 'fine' ? 520 : 170;
  for (let i = 0; i < count; i++) {
    const a = r() * 7, d = Math.sqrt(r()) * 112, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, l = 46 + r() * 26, big = kind === 'fine' ? 6 : 13;
    g.save(); g.translate(x, y); g.rotate(r() * 7); g.fillStyle = `hsl(${72 + r() * 24} ${24 + r() * 18}% ${l}%)`;
    g.beginPath(); g.ellipse(0, 0, big * (0.7 + r() * 0.6), big * 0.42, 0, 0, 7); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export const wobble = (x: number, y: number, z: number, f = 1) => fbm(x * f + z * 0.7 * f, y * f + z * 0.9 * f, 3, 9) - 0.5 + (noise(z * f, x * f, 2) - 0.5) * 0.4;
/** City surfaces: painted plaster, square paving stones and worn asphalt. */
export const plaster = (size: number) => bake(size, (u, v) => { const g = grain(u, v, 20, 12), s = tile(u, v * 0.3, 9, 15), t = 0.92 + (g - 0.5) * 0.07 - Math.max(0, s - 0.66) * 0.13; return { h: g, c: [t, t * 0.985, t * 0.965] }; }, size / 420);
export const paving = (size: number) => bake(size, (u, v) => { const n = 6, x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, e = Math.min(a, b, 1 - a, 1 - b), k = smooth(0.01, 0.05, e), g = grain(u, v, 30, 4), t = (0.74 + hash2(i, j, 6) * 0.2 + (g - 0.5) * 0.16) * (0.72 + k * 0.28); return { h: k * 0.7 + g * 0.3, c: [t, t * 0.96, t * 0.9] }; }, size / 200);
export const asphalt = (size: number) => bake(size, (u, v) => { const g = grain(u, v, 60, 21), p = tile(u, v, 5, 23), t = 0.62 + (g - 0.5) * 0.34 + (p - 0.5) * 0.16; return { h: g, c: [t, t * 0.985, t * 0.96] }; }, size / 220);
