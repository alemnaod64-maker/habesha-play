/**
 * Asmara, made smaller: about one third of the real distances, turned so that the avenue runs exactly east to west.
 * REAL: Harnet Avenue from the west to the half stadium in the east; Nakfa Street and Afabet Avenue parallel to it in the north;
 * the market north of the Catholic cathedral; the Great Mosque and, further north-east, Enda Mariam; Fiat Tagliero in the
 * south-west where Sematat Avenue meets Mereb Street; Cinema Impero and the opera house on Harnet Avenue.
 * OURS: distances, side streets, the exact side of the avenue a building stands on, ordinary houses, shops and all people.
 * The government buildings at the west end of the avenue are left out on purpose. Sources: docs/asmara.md.
 *
 * The city lies far east of the village in game coordinates. That distance means nothing; people travel by bus.
 */
import { hash2 } from '../core/math';
import type { Collider } from '../world/colliders';

export const CX = 3072, KERB = 0.14;
export const isCity = (x: number) => x > 1536;
/** Where a player can walk, from the city centre. */
export const EDGE = { x0: -258, x1: 297, z0: -198, z1: 178 } as const;
export interface Street { id: string; at: number; half: number; along: 'x' | 'z'; a: number; b: number; real: boolean }
export const STREETS: readonly Street[] = [
  { id: 'afabet', at: -150, half: 4.5, along: 'x', a: -206, b: 236, real: true }, { id: 'nakfa', at: -78, half: 4.5, along: 'x', a: -206, b: 236, real: true }, { id: 'harnet', at: 0, half: 8, along: 'x', a: -206, b: 236, real: true }, { id: 'south', at: 62, half: 4, along: 'x', a: -206, b: 236, real: false }, { id: 'mereb', at: 130, half: 4.5, along: 'x', a: -262, b: 236, real: true },
  { id: 'sematat', at: -200, half: 6, along: 'z', a: -154.5, b: 184, real: true }, ...[-120, -50, 20, 90, 160, 232].map((at, i): Street => ({ id: `side${i}`, at, half: 4, along: 'z', a: -154.5, b: 134.5, real: false })),
];
const XS = STREETS.filter((s) => s.along === 'z'), ZS = STREETS.filter((s) => s.along === 'x');
/** Local position of the city: metres east and south of the middle of Harnet Avenue. */
export function onRoad(u: number, v: number, pad = 0) { for (const s of STREETS) { const p = s.along === 'x' ? v : u, q = s.along === 'x' ? u : v; if (Math.abs(p - s.at) < s.half + pad && q > s.a - pad && q < s.b + pad) return s; } return null; }

export type Style = 'plain' | 'deco' | 'shop' | 'villa';
export type Room = 'bar' | 'grocer' | 'kitchen' | 'office' | 'pension' | 'home' | 'shop';
/** `rot` turns the front: 0 looks south, π north, π/2 east. `ends` tells which sides also stand on a street. */
export interface Building { x: number; z: number; w: number; d: number; rot: number; h: number; floors: number; style: Style; tint: number; ends: [boolean, boolean]; /** The back also looks onto an open place. */ back?: true; room?: Room; seed: number }
export interface Block { col: number; row: number; x0: number; x1: number; z0: number; z1: number; inside: { x0: number; x1: number; z0: number; z1: number } }
export const BLOCKS: readonly Block[] = Array.from({ length: 6 * 4 }, (_, i) => {
  const col = i % 6, row = Math.floor(i / 6), w = XS[col], e = XS[col + 1], n = ZS[row], s = ZS[row + 1], x0 = CX + w.at + w.half, x1 = CX + e.at - e.half, z0 = n.at + n.half, z1 = s.at - s.half, walk = (t: Street) => (t.id === 'harnet' ? 6 : 3);
  return { col, row, x0, x1, z0, z1, inside: { x0: x0 + walk(w), x1: x1 - walk(e), z0: z0 + walk(n), z1: z1 - walk(s) } };
});
export const DEEP = 12, FLOOR_H = 3.5;

/** Fixed places, in world coordinates. */
const P = (u: number, z: number) => ({ x: CX + u, z });
export const LAND = {
  cathedral: { ...P(-15, -38), w: 17, d: 32, rot: 0 }, tower: { ...P(-28.5, -27), w: 6.6 }, mosque: { ...P(125, -130), w: 34, d: 18, rot: 0 }, minaret: { ...P(104.5, -114), r: 1.7 },
  mariam: { ...P(196, -128), w: 27, d: 19, rot: 0 }, gates: [P(181, -107), P(211, -107)], opera: { ...P(-136, -20), w: 20, d: 20, rot: 0 }, cinema: { ...P(55, 20.4), w: 24, d: 13, rot: Math.PI },
  tagliero: { ...P(-226, 104), w: 7, d: 11, rot: Math.PI / 4, wing: 15 }, fountain: { ...P(-85, -101), r: 3.2 }, hall: { ...P(-15, -137.5), w: 44, d: 9, rot: 0 }, station: { ...P(196, 116.5), w: 34, d: 8, rot: Math.PI }, square: { x0: CX + 242, x1: CX + 284, z0: -44, z1: 44 },
} as const;
export const STEPS = { x: CX + 285, z: 0, half: 38, n: 7, deep: 1.25, rise: 0.31 };

const ROOMS: { room: Room; col: number; row: number; side: 'n' | 's' }[] = [{ room: 'bar', col: 1, row: 2, side: 'n' }, { room: 'office', col: 1, row: 1, side: 'n' }, { room: 'shop', col: 3, row: 1, side: 's' }, { room: 'pension', col: 2, row: 2, side: 's' }, { room: 'home', col: 2, row: 3, side: 'n' }, { room: 'grocer', col: 4, row: 2, side: 'n' }, { room: 'kitchen', col: 3, row: 1, side: 'n' }];
export const BUILDINGS: readonly Building[] = (() => {
  const out: Building[] = [];
  const row = (b: Block, side: 'n' | 's' | 'w' | 'e', from: number, to: number, skip?: [number, number], room?: Room) => {
    const across = side === 'n' || side === 's', i = b.inside, len = to - from, n = Math.max(1, Math.round(len / 15.5)), w = len / n, harnet = (side === 's' && b.row === 1) || (side === 'n' && b.row === 2), pick = room ? Math.floor(n / 2) : -1;
    for (let k = 0; k < n; k++) {
      const mid = from + (k + 0.5) * w; if (skip && mid + w / 2 > skip[0] + 0.5 && mid - w / 2 < skip[1] - 0.5) continue; const seed = Math.floor(hash2(b.col * 9 + k, b.row * 7 + side.charCodeAt(0), 61) * 1e6), r = (q: number) => hash2(seed, q, 17), floors = room && k === pick ? 2 : harnet ? 2 + Math.floor(r(1) * 2.4) : 1 + Math.floor(r(1) * 2.5), style: Style = harnet ? (r(2) < 0.6 ? 'deco' : 'shop') : (['plain', 'shop', 'deco', 'villa'] as const)[Math.floor(r(2) * 3.6)];
      const first = k === 0, last = k === n - 1, pos = across ? { x: mid, z: side === 'n' ? i.z0 + DEEP / 2 : i.z1 - DEEP / 2 } : { x: side === 'w' ? i.x0 + DEEP / 2 : i.x1 - DEEP / 2, z: mid };
      out.push({ ...pos, w, d: DEEP, rot: { n: Math.PI, s: 0, w: -Math.PI / 2, e: Math.PI / 2 }[side], h: floors * FLOOR_H + 0.9 + r(3) * 0.7, floors, style: room && k === pick ? 'shop' : style, tint: Math.floor(r(4) * 9), ends: across ? (side === 's' ? [first, last] : [last, first]) : [false, false], ...(k === pick ? { room } : {}), ...(across && ['2,1', '1,0'].includes(`${b.col},${b.row}`) ? { back: true as const } : {}), seed });
    }
  };
  for (const b of BLOCKS) {
    const i = b.inside, id = `${b.col},${b.row}`, room = (side: 'n' | 's') => ROOMS.find((r) => r.col === b.col && r.row === b.row && r.side === side)?.room;
    if (['2,0', '4,0', '5,0', '5,3'].includes(id)) continue; // Market, mosque, Enda Mariam, bus station.
    if (id === '2,1' || id === '1,0') { row(b, 'n', i.x0, i.x1); continue; } // Behind the cathedral and behind the piazza.
    row(b, 'n', i.x0, i.x1, id === '3,2' ? [LAND.cinema.x - LAND.cinema.w / 2, LAND.cinema.x + LAND.cinema.w / 2] : undefined, room('n')); row(b, 's', i.x0, i.x1, id === '0,1' ? [LAND.opera.x - LAND.opera.w / 2 - 1, i.x1] : undefined, room('s'));
    const a = i.z0 + DEEP, z = i.z1 - DEEP; row(b, 'w', a, z); row(b, 'e', a, id === '0,1' ? z - 6 : z);
  }
  return out;
})();

/** Rooms people can walk into: 'right' and 'front' work as in the village houses. */
export const WALL_C = 0.35, DOOR_C = 1.9, ROOM_H = 3.3;
export const roomOf = (r: Room) => BUILDINGS.find((b) => b.room === r)!;
export const within = (b: { x: number; z: number; rot: number }, right: number, front: number) => { const s = Math.sin(b.rot), c = Math.cos(b.rot); return { x: b.x + c * right + s * front, z: b.z - s * right + c * front }; };
export const toLocal = (b: { x: number; z: number; rot: number }, x: number, z: number) => { const s = Math.sin(b.rot), c = Math.cos(b.rot), dx = x - b.x, dz = z - b.z; return { right: dx * c - dz * s, front: dx * s + dz * c }; };
const ROOMED = BUILDINGS.filter((b) => b.room);
export function cityRoom(x: number, z: number): Building | null { if (!isCity(x)) return null; for (const b of ROOMED) { const p = toLocal(b, x, z); if (Math.abs(p.right) < b.w / 2 && Math.abs(p.front) < b.d / 2) return b; } return null; }

export type CityShop = 'amarket' | 'acloth' | 'abar' | 'agrocer' | 'akitchen' | 'ajobs' | 'apension' | 'ashop';
/** Counters with a trader. Other stalls are only there to look at and show no button. */
export const COUNTER = 1.05;
export const CITY_COUNTERS: readonly { shop: CityShop; x: number; z: number; rot: number }[] = [
  { shop: 'amarket', ...P(-26, -112), rot: 0 }, { shop: 'acloth', ...P(-4, -112), rot: 0 },
  ...(['bar', 'grocer', 'kitchen', 'office', 'pension', 'shop'] as const).map((r) => { const b = roomOf(r); return { shop: ({ bar: 'abar', grocer: 'agrocer', kitchen: 'akitchen', office: 'ajobs', pension: 'apension', shop: 'ashop' } as const)[r], ...within(b, 0, -2.6), rot: b.rot }; }),
];
export const counterFront = (c: { x: number; z: number; rot: number }, d = 1.5) => within(c, 0, d);
export const MARKET_STALLS = Array.from({ length: 12 }, (_, i) => ({ ...P(-37 + (i % 4) * 14.6, -121 + Math.floor(i / 4) * 12), rot: 0, seed: i })).filter((s) => CITY_COUNTERS.slice(0, 2).every((c) => Math.hypot(c.x - s.x, c.z - s.z) > 7));
export const TABLES = [...[-4.6, 4.6].flatMap((r) => [0.4, 3.4].map((f) => ({ ...within(roomOf('bar'), r, f), out: false }))), ...[-4.6, 4.6].flatMap((r) => [0.4, 3.4].map((f) => ({ ...within(roomOf('kitchen'), r, f), out: false }))), ...[-4.7, 4.7].map((r) => ({ ...within(roomOf('bar'), r, DEEP / 2 + 2.1), out: true }))];
/** Benches: `rot` is the way a sitting person looks. */
export const CITY_BENCHES = [...[-170, -98, -64, 36, 72, 106, 142, 178, 214].flatMap((u, i) => (i % 2 ? [{ ...P(u, -11.6), rot: 0 }] : [{ ...P(u, 11.6), rot: Math.PI }])), ...[0, 1, 2, 3].map((k) => { const a = (k * Math.PI) / 2 + 0.785; return { x: LAND.fountain.x + Math.sin(a) * 7.5, z: LAND.fountain.z + Math.cos(a) * 7.5, rot: a + Math.PI }; })];
export const PALMS = [...Array.from({ length: 30 }, (_, i) => -196 + i * 14.4).flatMap((u) => (Math.min(...XS.map((s) => Math.abs(u - s.at) - s.half)) < 1.6 ? [] : [P(u, -9.6), P(u, 9.6)])), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => ({ x: LAND.fountain.x + a * 13, z: LAND.fountain.z + b * 9 }))), ...[-30, -10, 10, 30].map((v) => P(244, v))];
export const LAMPS = [...[-184, -148, -84, -20, 50, 125, 196].flatMap((u) => [P(u, -9.4), P(u, 9.4)]), P(-85, -86), P(-32, -84.8), P(3, -84.8), P(125, -86), P(196, -86), P(250, -46), P(250, 46), P(178, 68), P(214, 68), P(-208, 92), P(-214, 122)];
export const BUSES = [{ ...P(181, 96), rot: 0 }, { ...P(196, 96), rot: 0 }];
export const CITY_STOP = P(211, 98), CITY_ARRIVE = { ...P(208, 88), h: Math.PI };
export const TREES = [P(-40, -14), P(10, -14), P(-40, -48), P(10, -48), P(171, -92), P(221, -92), P(171, -140), P(221, -140), P(100, -90), P(150, -90), P(-112, -88), P(-58, -88), P(-244, 60), P(-240, 20), P(-244, -20), P(-238, -64), P(-244, -110), P(-246, 160), P(-210, 162), P(256, 76), P(276, 100), P(262, 134), P(262, -84), P(282, -112), P(256, -140), P(-150, 158), P(-90, 164), P(-30, 156), P(40, 162), P(110, 158), P(180, 164), P(-140, -178), P(-60, -172), P(30, -180), P(110, -174), P(190, -178)];

export function cityHeight(x: number, z: number) {
  const u = x - CX; if (onRoad(u, z)) return 0; const out = Math.max(EDGE.x0 - 4 - u, u - EDGE.x1 - 3, EDGE.z0 - 6 - z, z - EDGE.z1 - 6); if (out <= 0) return KERB;
  // Asmara lies on a high plain. Low hills begin outside the streets.
  const t = Math.min(1, out / 190), k = t * t * (3 - 2 * t); return KERB + k * (7 + Math.sin(x * 0.013 + 1) * 5 + Math.sin(z * 0.017) * 4.5 + Math.sin((x + z) * 0.031) * 2.4);
}
type RGB = [number, number, number];
export function cityColor(x: number, z: number): RGB {
  const u = x - CX, n = 0.93 + hash2(Math.round(x * 2), Math.round(z * 2), 3) * 0.12, tone = (c: RGB): RGB => [c[0] * n, c[1] * n, c[2] * n];
  if (onRoad(u, z)) return tone([0.36, 0.345, 0.33]); const b = BLOCKS.find((k) => x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1); if (b) return tone(['4,0', '5,0', '1,0'].includes(`${b.col},${b.row}`) ? [0.78, 0.7, 0.58] : b.col === 2 && b.row === 0 ? [0.68, 0.55, 0.42] : [0.72, 0.66, 0.58]);
  const s = LAND.square; if (x > s.x0 - 4 && z > s.z0 - 4 && z < s.z1 + 4 && u < EDGE.x1) return tone([0.77, 0.69, 0.58]); if (Math.abs(u + 226) < 30 && Math.abs(z - 98) < 27) return tone([0.7, 0.66, 0.6]); return tone([0.62, 0.48, 0.33]);
}
export const keepInCity = (x: number, z: number) => ({ x: Math.max(CX + EDGE.x0, Math.min(CX + EDGE.x1, x)), z: Math.max(EDGE.z0, Math.min(EDGE.z1, z)) });

export const CITY_COLLIDERS: readonly Collider[] = (() => {
  const out: Collider[] = [], box = (o: { x: number; z: number; rot?: number }, hw: number, hd: number, top: number, more: object = {}) => out.push({ kind: 'box', x: o.x, z: o.z, hw, hd, rot: o.rot ?? 0, base: -1, top, camera: true, ...more } as Collider), post = (o: { x: number; z: number }, r: number, top: number, camera = false) => out.push({ kind: 'circle', x: o.x, z: o.z, r, base: -1, top, ...(camera ? { camera } : {}) });
  for (const b of BUILDINGS) {
    if (!b.room) { box(b, b.w / 2, b.d / 2, b.h); continue; }
    const T = WALL_C, side = (b.w - DOOR_C) / 2; box({ ...within(b, 0, -b.d / 2 + T / 2), rot: b.rot }, b.w / 2, T / 2, b.h); for (const k of [-1, 1]) { box({ ...within(b, k * (b.w / 2 - T / 2), 0), rot: b.rot }, T / 2, b.d / 2, b.h); box({ ...within(b, k * (DOOR_C / 2 + side / 2), b.d / 2 - T / 2), rot: b.rot }, side / 2, T / 2, b.h); }
    box(b, b.w / 2, b.d / 2, b.h, { base: ROOM_H, roof: true });
  }
  const L = LAND; box(L.cathedral, L.cathedral.w / 2, L.cathedral.d / 2, 17); box(L.tower, L.tower.w / 2, L.tower.w / 2, 42); box(L.mosque, L.mosque.w / 2, L.mosque.d / 2, 11); post(L.minaret, L.minaret.r, 30, true); box(L.mariam, L.mariam.w / 2, L.mariam.d / 2, 13); for (const g of L.gates) box(g, 2.6, 2.6, 17);
  box(L.opera, L.opera.w / 2, L.opera.d / 2, 12.5); box(L.cinema, L.cinema.w / 2, L.cinema.d / 2, 15); box(L.tagliero, L.tagliero.w / 2, L.tagliero.d / 2, 10.5); box({ ...within(L.tagliero, 0, 0.5), rot: L.tagliero.rot }, L.tagliero.w / 2 + L.tagliero.wing, 3, 5.6, { base: 4.3, roof: true });
  post(L.fountain, L.fountain.r, 0.8); box(L.hall, L.hall.w / 2, L.hall.d / 2, 6.5); box(L.station, L.station.w / 2, L.station.d / 2, 4.6);
  for (let k = 0; k < STEPS.n; k++) { const a = STEPS.x + k * STEPS.deep, b = STEPS.x + STEPS.n * STEPS.deep + 2; box({ x: (a + b) / 2, z: STEPS.z }, (b - a) / 2, STEPS.half, KERB + (k + 1) * STEPS.rise, { camera: false }); }
  for (const c of CITY_COUNTERS) box(c, 1.6, 0.4, KERB + COUNTER, { camera: false }); for (const s of MARKET_STALLS) box(s, 1.5, 0.6, KERB + 0.9, { camera: false });
  for (const t of TABLES) post(t, 0.42, KERB + 0.75); for (const b of CITY_BENCHES) box(b, 0.85, 0.25, KERB + 0.45, { camera: false }); for (const p of PALMS) post(p, 0.24, 9); for (const p of LAMPS) post(p, 0.1, 5); for (const t of TREES) post(t, 0.28, 4); for (const b of BUSES) box(b, 1.25, 4.5, 2.9);
  return out;
})();
