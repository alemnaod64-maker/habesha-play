/**
 * The town kit: every town outside Asmara is a short description in defs.ts, and this file turns it into streets, houses,
 * ground and things to bump into. Nothing of a town exists in memory before somebody goes there.
 * REAL: which landmarks and products belong to a town, and its place on the map of Eritrea. OURS: streets, distances, houses, people.
 */
import { hash2, noise, rng, smooth } from '../core/math';
import type { Chunk, Plant } from '../world/chunks';
import type { Building, Style } from '../city/plan';
import type { Collider } from '../world/colliders';
import { DEFS } from './defs';

export const TOWN_IDS = ['keren', 'massawa', 'mendefera', 'dekemhare', 'adi-keyh', 'tesseney', 'barentu', 'assab', 'akordat', 'geza-awlie', 'hilat-dom'] as const;
export type TownId = (typeof TOWN_IDS)[number];
/** Every place with a bus stop. `village` is Adi Felema. */
export type AreaId = 'village' | 'asmara' | TownId;
export type HouseKind = 'italian' | 'arcade' | 'flat' | 'hut' | 'hidmo';
export type LandmarkKind = 'mosque' | 'church' | 'fort' | 'baobab' | 'station' | 'palace' | 'bank' | 'port' | 'salt' | 'rows' | 'camels' | 'well' | 'shade';
export interface Landmark { kind: LandmarkKind; u: number; z: number; rot?: number; s?: number; /** Half width and half depth kept free of houses. */ keep: [number, number]; color?: string }
export interface Hill { u: number; z: number; /** Flat top, foot, height. */ top: number; foot: number; h: number }
export interface TownDef {
  id: TownId; name: readonly [string, string, string]; real: boolean; geo?: [number, number]; houses: readonly HouseKind[]; tints: readonly number[]; dense: number; cross: readonly number[]; soil: readonly [number, number, number]; road: 'asphalt' | 'earth';
  tree: 'palm' | 'doum' | 'olive' | 'acacia'; wild: readonly ('acacia' | 'olive' | 'qolqual' | 'beles' | 'rock' | 'shrub')[]; hills?: readonly Hill[]; /** Dry land; beyond it is the sea. The main street may lead over a causeway in the west. */ land?: { x0: number; x1: number; z0: number; z1: number };
  marks: readonly Landmark[]; signs: readonly { id: string; u: number; z: number; rot: number; name: readonly [string, string, string]; r: number }[]; market: { u: number; z: number }; ware: string;
}
export const BASE = 0.14, HALF = { u: 150, z: 104 } as const, MAIN = 6, SIDE_ST = 4, LANES = [-56, 0, 56] as const;
export const centerOf = (id: TownId) => -(3072 + 2048 * TOWN_IDS.indexOf(id));
export const isTown = (x: number) => x < -1536;
/** The town a place in the world belongs to. */
export function townAt(x: number): TownId | null { if (!isTown(x)) return null; return TOWN_IDS[Math.max(0, Math.min(TOWN_IDS.length - 1, Math.round((-x - 3072) / 2048)))]; }
export const defOf = (id: TownId) => DEFS[id];
export const STOP = { u: -96, z: 10.5 }, ARRIVE = { u: -96, z: 3.5, h: Math.PI };
export interface TownHouse extends Building { kind: HouseKind }
export interface Town { id: TownId; def: TownDef; cx: number; houses: readonly TownHouse[]; trees: readonly { x: number; z: number; s: number }[]; stalls: readonly { x: number; z: number; rot: number; seed: number }[]; counter: { x: number; z: number; rot: number }; stop: { x: number; z: number }; bus: { x: number; z: number; rot: number }; colliders: readonly Collider[] }

const cache = new Map<TownId, Town>();
/** Builds a town when it is first needed and keeps the last three. */
export function town(id: TownId): Town { let t = cache.get(id); if (!t) { t = build(DEFS[id]); if (cache.size > 2) cache.delete(cache.keys().next().value!); cache.set(id, t); } return t; }
export const loaded = () => [...cache.keys()];
const hillAt = (d: TownDef, u: number, z: number) => { let h = 0; for (const k of d.hills ?? []) { const r = Math.hypot(u - k.u, z - k.z); h = Math.max(h, k.h * (1 - smooth(k.top, k.foot, r + (noise(u / 7, z / 7, 9) - 0.5) * 3 * smooth(k.top, k.top + 4, r)))); } return h; };
/** Metres outside the dry land; below zero on land. The causeway counts as land. */
export function offshore(d: TownDef, u: number, z: number) { const l = d.land; if (!l) return -99; if (Math.abs(z) < MAIN + 3 && u < l.x0 + 4) return Math.abs(z) - MAIN - 3; return Math.max(l.x0 - u, u - l.x1, l.z0 - z, z - l.z1); }
export function townHeight(x: number, z: number) {
  const id = townAt(x)!, d = DEFS[id], u = x - centerOf(id), sea = offshore(d, u, z); if (sea > 0) return BASE - smooth(0, 6, sea) * 2.4; const out = Math.max(Math.abs(u) - HALF.u - 4, Math.abs(z) - HALF.z - 4), h = BASE + hillAt(d, u, z); if (out <= 0 || d.land) return h;
  const t = Math.min(1, out / 200), k = t * t * (3 - 2 * t); return h + k * (9 + Math.sin(u * 0.014 + z * 0.01) * 6 + Math.sin(z * 0.019) * 5 + noise(u / 40, z / 40, 4) * 9);
}
export const onLane = (d: TownDef, u: number, z: number, pad = 0) => Math.abs(u) < HALF.u && (Math.abs(z) < MAIN + pad || Math.abs(z - LANES[0]) < SIDE_ST + pad || Math.abs(z - LANES[2]) < SIDE_ST + pad) || (Math.abs(z) < HALF.z - 20 && d.cross.some((c) => Math.abs(u - c) < SIDE_ST + pad));
export function townColor(x: number, z: number): [number, number, number] {
  const id = townAt(x)!, d = DEFS[id], u = x - centerOf(id), n = 0.9 + noise(x / 3, z / 3, 41) * 0.2, sea = offshore(d, u, z), h = hillAt(d, u, z), mix = noise(x / 26, z / 26, 5); let c = d.soil.map((v, i) => v * (0.94 + mix * 0.12) * (i === 2 && h > 1 ? 0.92 : 1)); if (sea > -5) c = [0.86, 0.78, 0.6]; if (sea > 2) c = [0.32, 0.5, 0.48]; if (sea < 0 && h < 0.3 && onLane(d, u, z, 0.3)) c = d.road === 'earth' ? [0.76, 0.62, 0.45] : [0.36, 0.35, 0.34]; return c.map((v) => Math.max(0, Math.min(1, v * n))) as [number, number, number];
}
export function keepInTown(x: number, z: number) {
  const id = townAt(x)!, d = DEFS[id], c = centerOf(id), l = d.land; let u = Math.max(-HALF.u + 2, Math.min(HALF.u - 2, x - c)); z = Math.max(-HALF.z + 2, Math.min(HALF.z - 2, z)); if (l && offshore(d, u, z) > -0.8) { if (u < l.x0 + 4 && Math.abs(z) < MAIN + 6) z = Math.max(-MAIN - 2.2, Math.min(MAIN + 2.2, z)); else { u = Math.max(l.x0 + 0.8, Math.min(l.x1 - 0.8, u)); z = Math.max(l.z0 + 0.8, Math.min(l.z1 - 0.8, z)); } } return { x: c + u, z };
}
export const areaOfTown = (id: TownId) => townArea(id);
export const townArea = (id: TownId) => ({ X0: centerOf(id) - HALF.u, Z0: -HALF.z, W: HALF.u * 4, H: HALF.z * 4, open: [centerOf(id) - 90, 0] as const });

/** Size of the solid part of each landmark: half width, half depth, height. */
export const SOLID: Record<LandmarkKind, [number, number, number][]> = { mosque: [[8, 6, 8]], church: [[5, 9, 9]], fort: [[7, 7, 5]], baobab: [[2.1, 2.1, 9]], station: [[12, 4, 5]], palace: [[13, 8, 9]], bank: [[10, 7, 11]], port: [], salt: [], rows: [], camels: [], well: [[1.2, 1.2, 0.9]], shade: [[0.8, 0.8, 8]] };
function build(def: TownDef): Town {
  const cx = centerOf(def.id), houses: TownHouse[] = [], stop = { x: cx + STOP.u, z: STOP.z }, seedOf = (a: number, b: number) => Math.floor(hash2(a, b, def.id.length * 7 + def.id.charCodeAt(0)) * 1e6), counter = { x: cx + def.market.u, z: def.market.z, rot: 0 };
  const blocked = (u: number, z: number, hw: number, hd: number) => def.marks.some((m) => Math.abs(m.u - u) < m.keep[0] + hw && Math.abs(m.z - z) < m.keep[1] + hd) || (Math.abs(def.market.u - u) < 17 + hw && Math.abs(def.market.z + 2 - z) < 12 + hd) || (Math.abs(STOP.u - 1 - u) < 9 + hw && Math.abs(STOP.z + 3 - z) < 9 + hd) || (def.hills ?? []).some((h) => Math.hypot(h.u - u, h.z - z) < h.foot + Math.max(hw, hd)) || def.cross.some((c) => Math.abs(c - u) < SIDE_ST + 2 + hw) || offshore(def, u - hw, z - hd) > -3 || offshore(def, u + hw, z + hd) > -3 || def.signs.some((s) => Math.abs(s.u - u) < hw + 2.4 && Math.abs(s.z - z) < hd + 2.4);
  const rows: [number, number][] = [[-MAIN - 9, 0], [MAIN + 9, Math.PI], [LANES[0] + SIDE_ST + 8, Math.PI], [LANES[0] - SIDE_ST - 8, 0], [LANES[2] - SIDE_ST - 8, 0], [LANES[2] + SIDE_ST + 8, Math.PI]];
  rows.forEach(([z, rot], r) => { let u = -HALF.u + 14; let k = 0; while (u < HALF.u - 14) {
    const seed = seedOf(k * 7 + 3, r * 13 + 5), q = (n: number) => hash2(seed, n, 17), main = r < 2, kind = def.houses[Math.floor(q(1) * def.houses.length * 0.999)], round = kind === 'hut', w = round ? 6 + q(2) * 1.6 : kind === 'arcade' ? 13 + q(2) * 3 : 9.5 + q(2) * 4, d = round ? w : 9 + q(7), mid = u + w / 2, floors = kind === 'arcade' ? 2 : kind === 'italian' ? (main && q(3) < 0.45 ? 2 : 1) : 1, style: Style = kind === 'italian' && main ? (q(4) < 0.45 ? 'deco' : 'shop') : q(4) < 0.35 ? 'shop' : 'plain', off = (round || !main ? (q(6) - 0.5) * 3 : 0);
    if (q(5) < def.dense && !blocked(mid, z + off, w / 2, d / 2)) houses.push({ kind, x: cx + mid, z: z + off, w, d, rot, h: floors * 3.5 + 0.9 + q(8) * 0.6, floors, style, tint: def.tints[Math.floor(q(9) * def.tints.length)], ends: [true, true], seed }); u += w + (main && kind !== 'hut' && kind !== 'hidmo' ? 0.9 + q(10) * 2 : 3 + q(10) * 6); k++;
  } });
  const stalls = Array.from({ length: 8 }, (_, i) => ({ x: counter.x - 11 + (i % 4) * 7.4, z: counter.z - 6 + Math.floor(i / 4) * 12.5, rot: i < 4 ? 0 : Math.PI, seed: i })).filter((s) => Math.hypot(s.x - counter.x, s.z - counter.z) > 5), trees: { x: number; z: number; s: number }[] = [];
  const free = (x: number, z: number, r: number) => !onLane(def, x - cx, z, r) && offshore(def, x - cx, z) < -2 && !houses.some((h) => Math.abs(h.x - x) < h.w / 2 + r + 0.6 && Math.abs(h.z - z) < h.d / 2 + r + 0.6) && !def.marks.some((m) => Math.abs(m.u + cx - x) < m.keep[0] + r && Math.abs(m.z - z) < m.keep[1] + r) && !stalls.some((s) => Math.hypot(s.x - x, s.z - z) < 3.4) && Math.hypot(counter.x - x, counter.z - z) > 5 && Math.hypot(stop.x - x, stop.z - z) > 8 && !def.signs.some((s) => Math.hypot(s.u + cx - x, s.z - z) < 4) && !(def.hills ?? []).some((h) => Math.hypot(h.u + cx - x, h.z - z) < h.foot);
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) { const x = cx - 142 + i * 11.4, z = s * (MAIN + 1.7); if (hash2(i, s + 2, def.ware.length) < 0.62 && free(x, z, 0.4)) trees.push({ x, z, s: 0.85 + hash2(i, s, 3) * 0.35 }); } for (let i = 0; i < 60; i++) { const x = cx + (hash2(i, 1, 77) - 0.5) * 290, z = (hash2(i, 2, 77) - 0.5) * 200; if (free(x, z, 1.4)) trees.push({ x, z, s: 0.8 + hash2(i, 3, 77) * 0.5 }); }
  const bus = { x: stop.x - 3, z: stop.z + 3.4, rot: Math.PI / 2 }, out: Collider[] = [], box = (o: { x: number; z: number; rot?: number }, hw: number, hd: number, top: number, more: object = {}) => { const y = townHeight(o.x, o.z); out.push({ kind: 'box', x: o.x, z: o.z, hw, hd, rot: o.rot ?? 0, base: y - 2, top: y + top, camera: true, ...more } as Collider); }, post = (o: { x: number; z: number }, r: number, top: number) => { const y = townHeight(o.x, o.z); out.push({ kind: 'circle', x: o.x, z: o.z, r, base: y - 1, top: y + top }); };
  for (const h of houses) if (h.kind === 'hut') { const y = townHeight(h.x, h.z); out.push({ kind: 'circle', x: h.x, z: h.z, r: h.w / 2 + 0.1, base: y - 2, top: y + 4, camera: true }); } else box(h, h.w / 2, h.d / 2, h.h);
  for (const m of def.marks) for (const [hw, hd, top] of SOLID[m.kind]) { const s = m.s ?? 1; if (m.kind === 'baobab' || m.kind === 'well' || m.kind === 'shade') post({ x: cx + m.u, z: m.z }, hw * s, top * s); else box({ x: cx + m.u, z: m.z, rot: m.rot }, hw * s, hd * s, top * s); }
  for (const s of stalls) box(s, 1.5, 0.6, 0.9, { camera: false }); box(counter, 1.6, 0.4, 1.05, { camera: false }); for (const t of trees) post(t, 0.24, 4); box(bus, 1.25, 4.5, 2.9); return { id: def.id, def, cx, houses, trees, stalls, counter, stop, bus, colliders: out };
}
/** Where a player finds the trader's counter from the front. */
export const counterOf = (t: Town) => ({ x: t.counter.x, z: t.counter.z + 1.5 });

/** Squares of ground that exist around a town: its streets and a margin of hills or sea. */
export function townChunkExists(cx: number, cz: number) { const x = (cx + 0.5) * 64, id = townAt(x); if (!id) return false; return Math.abs(x - centerOf(id)) < HALF.u + 96 && Math.abs((cz + 0.5) * 64) < HALF.z + 96; }
/** Trees and bushes of one square. The kinds belong to the region of the town. */
export function townChunk(cx: number, cz: number): Chunk {
  const id = townAt((cx + 0.5) * 64)!, t = town(id), d = t.def, r = rng(Math.floor(hash2(cx, cz, 97) * 4294967296)), plants: Plant[] = [], colliders: Collider[] = [], c0 = t.cx, dims: Record<string, [number, number]> = { acacia: [0.24, 4], olive: [0.27, 3.5], qolqual: [0.42, 5], beles: [0.72, 1.7], rock: [0.82, 0.86] };
  const kinds = d.wild; for (let i = 0; i < 34; i++) {
    const x = (cx + r()) * 64, z = (cz + r()) * 64, s = 0.75 + r() * 0.55, rot = r() * 6.28, kind = kinds[Math.floor(r() * kinds.length)], u = x - c0, pad = kind === 'shrub' ? 0.5 : kind === 'rock' ? 1 : 2;
    const inside = Math.abs(u) < HALF.u + 4 && Math.abs(z) < HALF.z + 4;
    // Inside the streets only a few trees stand in the gaps between houses; outside the town the land is wild.
    if (inside && (r() < 0.8 || kind === 'rock')) continue; if (offshore(d, u, z) > -3 || onLane(d, u, z, 2.5) || d.cross.some((k) => Math.abs(u - k) < SIDE_ST + 2) || d.marks.some((m) => Math.abs(m.u - u) < m.keep[0] + pad && Math.abs(m.z - z) < m.keep[1] + pad) || t.houses.some((h) => Math.abs(h.x - x) < h.w / 2 + pad + 1 && Math.abs(h.z - z) < h.d / 2 + pad + 1) || (d.hills ?? []).some((h) => Math.hypot(h.u - u, h.z - z) < h.top + 2 && kind !== 'rock' && false) || Math.hypot(t.counter.x - x, t.counter.z - z) < 14 || Math.hypot(t.stop.x - x, t.stop.z - z) < 12 || d.signs.some((q) => Math.hypot(q.u - u, q.z - z) < 4) || plants.some((p) => Math.hypot(p.x - x, p.z - z) < pad * 1.6)) continue;
    const y = townHeight(x, z); plants.push({ kind, x, y, z, rot, s }); if (kind === 'shrub') continue; const [cr, ch] = dims[kind]; colliders.push({ kind: 'circle', x, z, r: cr * s, base: y - 1, top: y + ch * s });
  }
  return { cx, cz, plants, colliders };
}

export type AreaName = AreaId;
/** The place a point belongs to: the village, Asmara or one of the towns. */
export const areaOf = (x: number): AreaId => (x > 1536 ? 'asmara' : isTown(x) ? townAt(x)! : 'village');
