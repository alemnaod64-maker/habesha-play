/** Where things stand in the first settlement. Fictional village, highland building types. */
import { rng } from '../core/math';

export type Point = readonly [number, number];
/** What an open house holds. Houses without a use stay closed. */
export type Use = 'coffee' | 'store' | 'home' | 'workshop';
export interface House { kind: 'hidmo' | 'agdo'; x: number; z: number; rot: number; w: number; d: number; use?: Use }
export interface Wall { a: Point; b: Point; h: number }
export interface Bench { x: number; z: number; rot: number }

export const DAERO = { x: 0, z: 0, trunk: 1.35 };
const facing = (x: number, z: number) => Math.atan2(-x, -z);
const hidmo = (x: number, z: number, turn = 0, w = 10, d = 7.5, use?: Use): House => ({ kind: 'hidmo', x, z, rot: facing(x, z) + turn, w, d, use });
const agdo = (x: number, z: number, r = 2.7): House => ({ kind: 'agdo', x, z, rot: facing(x, z), w: r * 2, d: r * 2 });

export const HOUSES: readonly House[] = [
  hidmo(-31, -24, 0.1, 10, 7.5, 'coffee'), hidmo(3, -41, -0.06, 11.5, 8, 'store'), hidmo(34, -27, -0.1), hidmo(45, 6, 0.08, 10, 7.5, 'home'),
  hidmo(-45, 8, 0.1, 9.5, 7), hidmo(-34, 34, -0.12, 10, 7.5, 'workshop'), hidmo(29, 35, 0.14, 9, 7), hidmo(-22, -66, 0.2),
  hidmo(31, -65, -0.2, 11, 8), hidmo(73, -14, 0.12), hidmo(-76, -18, -0.1, 9.5, 7.5),
  agdo(-43, -35), agdo(17, -48), agdo(47, -35), agdo(56, 15, 2.5), agdo(-56, 14), agdo(-44, 27, 2.4), agdo(-36, -73, 3), agdo(84, -21), agdo(-86, -9, 2.5),
];
export const ROADS: readonly (readonly Point[])[] = [
  [[0, 16], [8, 60], [2, 96], [14, 150], [-10, 230], [2, 285]],
  [[14, -8], [22, -44], [58, -88], [116, -118], [158, -140], [172, -148]],
  [[16, 6], [30, 14], [52, 27], [60, 32]],
  [[-16, 6], [-30, 20], [-46, 42], [-56, 50]],
  [[-86, -26], [-97, -12], [-103, -3]],
  [[56, 32], [55.5, 46], [59, 56], [63, 57.5]],
  [[-15, -8], [-54, -8], [-96, -34], [-170, -40], [-255, -78]],
];
export const FIELDS = [
  { x: -16.5, z: 112, w: 24, d: 40 }, { x: 38, z: 116, w: 34, d: 46 }, { x: -50, z: 108, w: 34, d: 34 }, { x: 78, z: 92, w: 30, d: 34 },
] as const;
export const AWDI = { x: -58, z: 52, r: 9 };
export const SPRING = { x: 62, z: 34, r: 1.9 };
export const MARKET = { x: 20, z: 21, r: 10 };
/** Animal yard: a fenced field with a gate on the west side. */
export const YARD = { x0: 62, z0: 50, x1: 85, z1: 66, gate: [55.6, 59.4] } as const;
export const TROUGH = { x: 65.2, z: 64.3 }, HAY = { x: 82.6, z: 63.6 }, SHELTER = { x: 80.6, z: 52.6 };
/** Football field: centre and half sizes, long side east to west. */
export const FIELD = { x: -122, z: 8, hx: 17, hz: 10.5 } as const;
export const STEP_OUT = 2.9;
export const FLOOR = 0.17, WALL = 0.45, DOOR = 1.5;
export const LOOKOUT = { x: 176, z: -150, r: 13 };
export const BENCHES: readonly Bench[] = [
  ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + 0.5; return { x: Math.sin(a) * 6.4, z: Math.cos(a) * 6.4, rot: a }; }),
  { x: 176, z: -145.5, rot: -0.55 },
];
export const SPAWN = { x: 4, z: 19, h: Math.PI + 0.12 };

function loop(points: readonly Point[], h: number): Wall[] { return points.slice(1).map((b, i) => ({ a: points[i], b, h })); }
export const WALLS: readonly Wall[] = [
  ...loop([[-25, -38], [-49, -46], [-55, -26], [-40, -13]], 1.05),
  ...loop([[24, -40], [54, -44], [58, -26], [45, -13]], 1.05),
  ...loop([[40, 20], [63, 20], [63, 6]], 0.95),
  ...loop([[-53, 32], [-58, 6], [-54, -3]], 1),
  ...FIELDS.flatMap((f) => loop([[f.x - f.w / 2, f.z - f.d / 2], [f.x + f.w / 2, f.z - f.d / 2], [f.x + f.w / 2, f.z + f.d / 2 - 6]], 0.6)),
];

/** Clay pots by the doors and at the water point. */
export const POTS = (() => {
  const r = rng(77), out: { x: number; z: number; s: number }[] = [];
  for (const h of HOUSES) if (h.kind === 'hidmo') for (let i = 0; i < 2; i++) {
    const side = (h.w / 2 - 0.9 - i * 0.62) * (r() > 0.5 ? 1 : -1), f = h.d / 2 + 0.55, s = Math.sin(h.rot), c = Math.cos(h.rot);
    out.push({ x: h.x + c * side + s * f, z: h.z - s * side + c * f, s: 0.8 + r() * 0.35 });
  }
  for (let i = 0; i < 4; i++) out.push({ x: SPRING.x - 2.7 + i * 0.6, z: SPRING.z - 2.2 - (i % 2) * 0.4, s: 0.9 + r() * 0.3 });
  return out;
})();

/** Turns a place inside a house (right, towards the door) into world coordinates. */
export const inHouse = (h: House, right: number, front: number) => {
  const s = Math.sin(h.rot), c = Math.cos(h.rot);
  return { x: h.x + c * right + s * front, z: h.z - s * right + c * front };
};
export const toHouse = (h: House, x: number, z: number) => {
  const s = Math.sin(h.rot), c = Math.cos(h.rot), dx = x - h.x, dz = z - h.z;
  return { right: dx * c - dz * s, front: dx * s + dz * c };
};
/** The house whose floor or porch is under a point. */
export function houseFloor(x: number, z: number): { house: House; indoors: boolean } | null {
  for (const h of HOUSES) {
    if (h.kind !== 'hidmo' || Math.abs(h.x - x) > 9 || Math.abs(h.z - z) > 9) continue;
    const p = toHouse(h, x, z);
    if (Math.abs(p.right) < h.w / 2 + 0.15 && p.front > -h.d / 2 - 0.2 && p.front < h.d / 2 + 2.55) return { house: h, indoors: p.front < h.d / 2 - 0.1 };
  }
  return null;
}
export const houseFor = (use: Use) => HOUSES.find((h) => h.use === use)!;
