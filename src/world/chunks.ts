/** Splits the world into squares, so only nearby content exists in memory. */
import { HOME_COLLIDERS } from '../city/home';
import { hash2, rng } from '../core/math';
import { isTown, town, townAt, townChunk, townChunkExists } from '../towns/kit';
import { reach, type Collider } from './colliders';
import { CITY_COLLIDERS, CX, EDGE, TREES, isCity } from '../city/plan';
import { FURNITURE } from '../village/objects';
import { AWDI, BENCHES, DAERO, DOOR, FIELD, HOUSES, LOOKOUT, MARKET, POTS, SPRING, WALL, WALLS, YARD, inHouse } from './layout';
import { WORLD_HALF, height, inField, roadDistance, slope } from './terrain';

export const CHUNK = 64;
export type Species = 'acacia' | 'olive' | 'qolqual' | 'beles' | 'rock' | 'shrub';
export interface Plant { kind: Species; x: number; y: number; z: number; rot: number; s: number }
export interface Chunk { cx: number; cz: number; plants: Plant[]; colliders: Collider[] }

export const chunkKey = (cx: number, cz: number) => `${cx},${cz}`;
export const chunkOf = (v: number) => Math.floor(v / CHUNK);
const LAST = WORLD_HALF / CHUNK;
const CITY = CX / CHUNK;
export const chunkExists = (cx: number, cz: number) => (cx < -24 ? townChunkExists(cx, cz) : Math.abs(cx + 0.5) < LAST || Math.abs(cx + 0.5 - CITY) < LAST) && cz >= -LAST && cz < LAST;

/** Colliders of everything placed by hand in the settlement. */
export const SETTLEMENT_COLLIDERS: readonly Collider[] = (() => {
  const out: Collider[] = [{ kind: 'circle', x: DAERO.x, z: DAERO.z, r: DAERO.trunk, base: -1, top: 9 }];
  for (const h of HOUSES) {
    const y = height(h.x, h.z);
    if (h.kind === 'agdo') { out.push({ kind: 'circle', x: h.x, z: h.z, r: h.w / 2 + 0.12, base: y - 2, top: y + 4.2, camera: true }); continue; }
    if (!h.use) out.push({ kind: 'box', x: h.x, z: h.z, hw: h.w / 2, hd: h.d / 2, rot: h.rot, base: y - 2, top: y + 3.35, camera: true });
    else {
      // Open houses: four walls with a doorway, and a roof that stops only the camera and high jumps.
      const side = (h.w - DOOR) / 2, wall = (right: number, front: number, hw: number, hd: number) => out.push({ kind: 'box', ...inHouse(h, right, front), hw, hd, rot: h.rot, base: y - 2, top: y + 3.35, camera: true });
      wall(0, -h.d / 2 + WALL / 2, h.w / 2, WALL / 2); for (const k of [-1, 1]) { wall(k * (h.w / 2 - WALL / 2), 0, WALL / 2, h.d / 2); wall(k * (DOOR / 2 + side / 2), h.d / 2 - WALL / 2, side / 2, WALL / 2); }
    }
    out.push({ kind: 'box', ...inHouse(h, 0, 1.2), hw: h.w / 2 + 0.35, hd: h.d / 2 + 1.45, rot: h.rot, base: y + 2.88, top: y + 3.42, camera: true, roof: true });
    const s = Math.sin(h.rot), c = Math.cos(h.rot);
    for (const k of [-1, -0.34, 0.34, 1]) {
      const lx = k * (h.w / 2 - 0.25), lz = h.d / 2 + 2.05;
      out.push({ kind: 'circle', x: h.x + c * lx + s * lz, z: h.z - s * lx + c * lz, r: 0.13, base: y - 1, top: y + 2.7 });
    }
  }
  for (const w of WALLS) {
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], l = Math.hypot(dx, dz), n = Math.ceil(l / 4);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = w.a[0] + dx * t, z = w.a[1] + dz * t, y = height(x, z);
      out.push({ kind: 'box', x, z, hw: l / n / 2 + 0.05, hd: 0.27, rot: Math.atan2(-dz, dx), base: y - 1, top: y + w.h });
    }
  }
  for (const b of BENCHES) { const y = height(b.x, b.z); out.push({ kind: 'box', x: b.x, z: b.z, hw: 0.85, hd: 0.27, rot: b.rot, base: y - 0.5, top: y + 0.46 }); }
  for (const p of POTS) { const y = height(p.x, p.z); out.push({ kind: 'circle', x: p.x, z: p.z, r: 0.24 * p.s, base: y - 0.5, top: y + 0.62 * p.s }); }
  const y = height(SPRING.x, SPRING.z);
  out.push({ kind: 'circle', x: SPRING.x, z: SPRING.z, r: SPRING.r, base: y - 1, top: y + 0.75 });
  out.push({ kind: 'circle', x: LOOKOUT.x + 4, z: LOOKOUT.z - 3, r: 1.05, base: 20, top: height(LOOKOUT.x + 4, LOOKOUT.z - 3) + 1.9 });
  out.push(...FURNITURE);
  return out;
})();

function clearOf(x: number, z: number, pad: number) {
  if (Math.hypot(x, z) < 24 || Math.hypot(x - MARKET.x, z - MARKET.z) < MARKET.r + 2 || inField(x, z, 1.5) || (Math.abs(x - FIELD.x) < FIELD.hx + 3 && Math.abs(z - FIELD.z) < FIELD.hz + 3) || (x > YARD.x0 - 3 && x < YARD.x1 + 3 && z > YARD.z0 - 3 && z < YARD.z1 + 3) || Math.hypot(x - AWDI.x, z - AWDI.z) < AWDI.r + 2 || Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) < 9) return false;
  if (roadDistance(x, z) < 2.6 + pad) return false;
  return !SETTLEMENT_COLLIDERS.some((c) => Math.hypot(c.x - x, c.z - z) < reach(c) + 1.2 + pad);
}

const CITY_SOLID: readonly Collider[] = [...CITY_COLLIDERS, ...HOME_COLLIDERS];
/** Everything solid that was placed by hand in the village or in the city. */
export const placedNear = (x: number) => (isCity(x) ? CITY_SOLID : isTown(x) ? town(townAt(x)!).colliders : SETTLEMENT_COLLIDERS);

export function buildChunk(cx: number, cz: number): Chunk {
  if (cx * CHUNK > 1536) return outskirts(cx, cz);
  if (cx < -24) return townChunk(cx, cz);
  const r = rng(Math.floor(hash2(cx, cz, 99) * 4294967296)), plants: Plant[] = [], colliders: Collider[] = [];
  const put = (kind: Species, n: number, pad: number, steepest: number) => {
    for (let i = 0; i < n; i++) {
      const x = (cx + r()) * CHUNK, z = (cz + r()) * CHUNK, s = 0.75 + r() * 0.55, rot = r() * Math.PI * 2;
      if (slope(x, z) > steepest || !clearOf(x, z, pad) || plants.some((p) => Math.hypot(p.x - x, p.z - z) < pad * 1.6)) continue;
      const y = height(x, z);
      plants.push({ kind, x, y, z, rot, s });
      if (kind === 'shrub') continue;
      const [cr, ch] = { acacia: [0.24, 4], olive: [0.27, 3.5], qolqual: [0.42, 5], beles: [0.72, 1.7], rock: [0.82, 0.86] }[kind];
      colliders.push({ kind: 'circle', x, z, r: cr * s, base: y - 1, top: y + ch * s });
    }
  };
  const dry = hash2(cx, cz, 7);
  put('acacia', 3 + Math.floor(dry * 4), 3, 0.6);
  put('olive', 2 + Math.floor((1 - dry) * 5), 2.5, 0.75);
  put('qolqual', 2 + Math.floor(r() * 4), 1.8, 0.9);
  put('beles', 2 + Math.floor(r() * 4), 1.2, 0.8);
  put('rock', 4 + Math.floor(r() * 6), 0.8, 1.6);
  put('shrub', 14, 0.4, 0.9);
  return { cx, cz, plants, colliders };
}

/** Trees and bushes on the plain around the city. The streets themselves come from src/city/plan.ts. */
function outskirts(cx: number, cz: number): Chunk {
  const r = rng(Math.floor(hash2(cx, cz, 98) * 4294967296)), plants: Plant[] = [];
  for (let i = 0; i < 26; i++) { const x = (cx + r()) * CHUNK, z = (cz + r()) * CHUNK, u = x - CX, s = 0.8 + r() * 0.5, rot = r() * 6.28, kind: Species = (['olive', 'shrub', 'shrub', 'olive', 'rock', 'acacia'] as const)[Math.floor(r() * 6)]; if (u > EDGE.x0 - 8 && u < EDGE.x1 + 8 && z > EDGE.z0 - 8 && z < EDGE.z1 + 8) continue; plants.push({ kind, x, y: height(x, z), z, rot, s }); }
  for (const t of TREES) if (chunkOf(t.x) === cx && chunkOf(t.z) === cz) plants.push({ kind: 'olive', x: t.x, y: height(t.x, t.z), z: t.z, rot: t.x, s: 1.1 + hash2(Math.round(t.x), Math.round(t.z), 2) * 0.4 });
  return { cx, cz, plants, colliders: [] };
}

/** Chunks wanted around a point, nearest first. */
export function wantedChunks(x: number, z: number, radius: number) {
  const cx = chunkOf(x), cz = chunkOf(z), out: { cx: number; cz: number; d: number }[] = [];
  for (let i = -radius; i <= radius; i++) for (let j = -radius; j <= radius; j++) {
    const d = Math.hypot(i, j);
    if (d <= radius + 0.5 && chunkExists(cx + i, cz + j)) out.push({ cx: cx + i, cz: cz + j, d });
  }
  return out.sort((a, b) => a.d - b.d);
}

export interface StreamEvents { load(c: Chunk): void; unload(c: Chunk): void }
/** Loads the nearest missing chunks, a few per call, and frees far ones. */
export class ChunkStream {
  readonly loaded = new Map<string, Chunk>();
  constructor(private events: StreamEvents, public radius = 3) {}
  update(x: number, z: number, budget = 1): boolean {
    const cx = chunkOf(x), cz = chunkOf(z);
    let changed = false;
    // One extra square before unloading, so walking along a border does not reload.
    for (const [k, c] of this.loaded) if (Math.hypot(c.cx - cx, c.cz - cz) > this.radius + 1.6) { this.loaded.delete(k); this.events.unload(c); changed = true; }
    for (const w of wantedChunks(x, z, this.radius)) {
      if (budget <= 0) break;
      const k = chunkKey(w.cx, w.cz);
      if (this.loaded.has(k)) continue;
      const c = buildChunk(w.cx, w.cz);
      this.loaded.set(k, c); this.events.load(c); budget--; changed = true;
    }
    return changed;
  }
  ready(x: number, z: number) { return wantedChunks(x, z, this.radius).every((w) => this.loaded.has(chunkKey(w.cx, w.cz))); }
  clear() { for (const c of this.loaded.values()) this.events.unload(c); this.loaded.clear(); }
}
