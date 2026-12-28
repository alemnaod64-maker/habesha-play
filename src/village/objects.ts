/** Furniture, stalls, doors and things to look at. Data only. The views decide how they are drawn. */
import { CITY_THINGS } from '../city/talk';
import { GAMES, type GameId } from '../games/record';
import { PITCH } from '../games/football';
import type { Collider } from '../world/colliders';
import { AWDI, DAERO, DOOR, FIELD, FLOOR, HAY, HOUSES, SHELTER, SPRING, TROUGH, YARD, houseFor, inHouse, type House, type Use } from '../world/layout';
import { height } from '../world/terrain';

export type PropKind = 'hearth' | 'jebena' | 'mesob' | 'stool' | 'medeb' | 'gotera' | 'mthan' | 'kebero' | 'krar' | 'plough' | 'sack' | 'basket' | 'timber' | 'pots' | 'mat' | 'straw';
export interface Prop { kind: PropKind; x: number; y: number; z: number; rot: number; s: number }
const p = (use: Use, kind: PropKind, right: number, front: number, turn = 0, s = 1, lift = 0): Prop => { const h = houseFor(use); return { kind, ...inHouse(h, right, front), y: height(h.x, h.z) + FLOOR + lift, rot: h.rot + turn, s }; };
const out = (kind: PropKind, x: number, z: number, rot = 0, s = 1): Prop => ({ kind, x, y: height(x, z), z, rot, s });
export const PROPS: readonly Prop[] = [
  p('coffee', 'mat', -1.9, -1.2), p('coffee', 'hearth', -2.6, -1.5), p('coffee', 'jebena', -1.75, -1.35, 0.6), p('coffee', 'stool', -3.6, -1.5), p('coffee', 'stool', -2.7, -0.15), p('coffee', 'stool', -1.1, -0.45), p('coffee', 'mesob', 2.7, -1.5), p('coffee', 'stool', 3.7, -1.2), p('coffee', 'stool', 2.5, -0.4), p('coffee', 'medeb', 2.6, -2.85), p('coffee', 'basket', -4.1, 2.6), p('coffee', 'pots', 4.0, 2.4),
  p('home', 'medeb', -2.6, -2.85), p('home', 'gotera', 3.8, -2.6), p('home', 'gotera', 2.5, -2.65, 0, 0.88), p('home', 'mthan', 3.7, 0.7, -0.4), p('home', 'krar', -3.2, -2.75, 0.2, 1, 0.5), p('home', 'mesob', -2.7, -0.6), p('home', 'stool', -3.7, -0.5), p('home', 'stool', -1.7, -0.3), p('home', 'mat', -2.7, -0.6),
  p('store', 'gotera', -4.7, -2.8, 0, 1.15), p('store', 'gotera', -3.2, -2.9), p('store', 'gotera', -1.8, -2.9, 0, 1.1), p('store', 'sack', 0.4, -2.9), p('store', 'sack', 1.2, -2.8, 0.8), p('store', 'sack', 0.8, -2.2, 2), p('store', 'kebero', 3.6, -2.6), p('store', 'kebero', 4.6, -2.2, 0.8, 0.8), p('store', 'basket', 4.8, 1), p('store', 'basket', 4.6, 1.9, 1, 0.85),
  p('workshop', 'plough', 2.8, -1.6, 1.4), p('workshop', 'timber', -3.7, -2.4), p('workshop', 'pots', -3.8, 0.6), p('workshop', 'stool', -1.6, -1.2), p('workshop', 'basket', 4.0, 1.9), p('workshop', 'mat', -1.4, -1.9),
  out('straw', AWDI.x - 4.4, AWDI.z + 3.6, 0, 1.25), out('straw', AWDI.x - 1.6, AWDI.z + 5.6, 0, 0.9), out('sack', AWDI.x + 5, AWDI.z + 4, 0.4), out('sack', AWDI.x + 5.6, AWDI.z + 3.2, 1.6),
];

/** Where each game is played. */
const damaAt = inHouse(houseFor('coffee'), 3.3, 1.25);
export const PLAY: Record<GameId, { x: number; z: number; rot: number }> = { gebeta: { x: -6.5, z: 11.2, rot: 0.5 }, handay: { x: 9.6, z: 8.8, rot: 0.8 }, dama: { ...damaAt, rot: houseFor('coffee').rot }, football: { x: FIELD.x + FIELD.hx + 2.2, z: FIELD.z - 8, rot: 0 } };
export type Goods = 'grain' | 'spice' | 'cloth' | 'pottery' | 'produce';
export interface Stall { x: number; z: number; rot: number; goods: Goods; awning: string }
export const STALLS: readonly Stall[] = [
  { x: 15.5, z: 15.6, rot: 0, goods: 'grain', awning: '#b3372a' }, { x: 21.5, z: 15, rot: 0, goods: 'spice', awning: '#d69a2d' },
  { x: 15, z: 26.4, rot: Math.PI, goods: 'cloth', awning: '#2d6a86' }, { x: 20.8, z: 27, rot: Math.PI, goods: 'pottery', awning: '#8a4b2a' }, { x: 27, z: 20.5, rot: -Math.PI / 2, goods: 'produce', awning: '#4f7a3c' },
];
/** A point beside a stall: `front` is towards the customers. */
export const atStall = (s: Stall, right: number, front: number) => ({ x: s.x + Math.cos(s.rot) * right + Math.sin(s.rot) * front, z: s.z - Math.sin(s.rot) * right + Math.cos(s.rot) * front });

/** Fence rails around the animal yard, with the gate left open. */
export const FENCE: readonly { a: readonly [number, number]; b: readonly [number, number] }[] = [
  { a: [YARD.x0, YARD.z0], b: [YARD.x1, YARD.z0] }, { a: [YARD.x1, YARD.z0], b: [YARD.x1, YARD.z1] }, { a: [YARD.x1, YARD.z1], b: [YARD.x0, YARD.z1] }, { a: [YARD.x0, YARD.z1], b: [YARD.x0, YARD.gate[1]] }, { a: [YARD.x0, YARD.gate[0]], b: [YARD.x0, YARD.z0] },
];
export interface Door { id: string; house: House; x: number; z: number }
export const DOORS: readonly Door[] = HOUSES.filter((h) => h.use).map((h) => ({ id: `door-${h.use}`, house: h, ...inHouse(h, 0, h.d / 2 - 0.12) }));
export function doorCollider(d: Door): Collider { const y = height(d.house.x, d.house.z); return { kind: 'box', x: d.x, z: d.z, hw: DOOR / 2, hd: 0.08, rot: d.house.rot, base: y - 1, top: y + 2.4, camera: true }; }

const SOLID: Partial<Record<PropKind, [number, number]>> = { hearth: [0.42, 0.28], mesob: [0.33, 0.72], stool: [0.2, 0.36], gotera: [0.56, 1.75], kebero: [0.3, 0.75], sack: [0.32, 0.6], basket: [0.34, 0.42], pots: [0.42, 0.5], straw: [1.55, 1.7] };
/** The bus to Asmara waits beside the road to the fields. */
export const BUS_STOP = { x: -3.4, z: 38 }, VILLAGE_BUS = { x: -5.8, z: 43.5, rot: 0.12 }, BUS_ARRIVE = { x: -1.4, z: 38.6, h: 3.0 };
export const FURNITURE: readonly Collider[] = [
  { kind: 'box', x: VILLAGE_BUS.x, z: VILLAGE_BUS.z, hw: 1.25, hd: 4.5, rot: VILLAGE_BUS.rot, base: -9, top: height(VILLAGE_BUS.x, VILLAGE_BUS.z) + 2.9, camera: true },
  ...PROPS.flatMap((o): Collider[] => {
    const c = SOLID[o.kind]; if (c) return [{ kind: 'circle', x: o.x, z: o.z, r: c[0] * o.s, base: o.y - 0.5, top: o.y + c[1] * o.s }];
    const b = ({ medeb: [1.35, 0.5, 0.5], mthan: [0.36, 0.5, 0.62], plough: [0.3, 1.3, 0.5], timber: [0.5, 1, 0.6] } as Partial<Record<PropKind, [number, number, number]>>)[o.kind];
    return b ? [{ kind: 'box', x: o.x, z: o.z, hw: b[0], hd: b[1], rot: o.rot, base: o.y - 0.5, top: o.y + b[2] }] : [];
  }),
  ...FENCE.flatMap(({ a, b }): Collider[] => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), n = Math.ceil(l / 3); return Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, x = a[0] + dx * t, z = a[1] + dz * t, y = height(x, z); return { kind: 'box', x, z, hw: l / n / 2 + 0.05, hd: 0.09, rot: Math.atan2(-dz, dx), base: y - 1, top: y + 1.2 }; }); }),
  { kind: 'box', x: TROUGH.x, z: TROUGH.z, hw: 1.05, hd: 0.42, rot: 0, base: 0 - 9, top: height(TROUGH.x, TROUGH.z) + 0.55 }, { kind: 'circle', x: HAY.x, z: HAY.z, r: 1.35, base: -9, top: height(HAY.x, HAY.z) + 1.5 },
  ...[[-2.6, -1.4], [2.6, -1.4], [-2.6, 1.5], [2.6, 1.5]].map(([a, b]): Collider => ({ kind: 'circle', x: SHELTER.x + a, z: SHELTER.z + b, r: 0.11, base: -9, top: height(SHELTER.x, SHELTER.z) + 2.5 })),
  { kind: 'circle', x: PLAY.gebeta.x, z: PLAY.gebeta.z, r: 0.62, base: -9, top: height(PLAY.gebeta.x, PLAY.gebeta.z) + 0.5 }, { kind: 'circle', x: PLAY.dama.x, z: PLAY.dama.z, r: 0.42, base: -9, top: height(houseFor('coffee').x, houseFor('coffee').z) + FLOOR + 0.62 },
  ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]): Collider => ({ kind: 'circle', x: FIELD.x + a * FIELD.hx, z: FIELD.z + b * PITCH.goal, r: 0.08, base: -9, top: height(FIELD.x, FIELD.z) + 2.2 })),
  ...STALLS.flatMap((s): Collider[] => { const y = height(s.x, s.z); return [{ kind: 'box', x: s.x, z: s.z, hw: 1.35, hd: 0.5, rot: s.rot, base: y - 1, top: y + 0.8 }, ...[[-1.5, -1.2], [1.5, -1.2], [-1.5, 0.85], [1.5, 0.85]].map(([a, b]): Collider => ({ kind: 'circle', ...atStall(s, a, b), r: 0.07, base: y - 1, top: y + 2.4 }))]; }),
];

/** Things a player can learn about. The words are in dialogue.ts. */
export const THINGS = ['daero', 'awdi', 'jebena', 'mesob', 'gotera', 'mthan', 'krar', 'kebero', 'mahresha', ...CITY_THINGS] as const;
export type Thing = (typeof THINGS)[number];
export type Use2 = { kind: 'look'; thing: Thing } | { kind: 'drink' } | { kind: 'hay' } | { kind: 'play'; game: GameId } | { kind: 'door'; id: string };
export interface Spot { x: number; z: number; r: number; use: Use2 }
const near = (use: Use, kind: PropKind) => PROPS.find((o) => o.kind === kind && Math.hypot(o.x - houseFor(use).x, o.z - houseFor(use).z) < 7)!;
const look = (thing: Thing, o: { x: number; z: number }, r: number): Spot => ({ x: o.x, z: o.z, r, use: { kind: 'look', thing } });
export const SPOTS: readonly Spot[] = [
  look('daero', DAERO, 3.1), look('awdi', AWDI, 2.4), look('jebena', near('coffee', 'jebena'), 1.3), look('mesob', near('coffee', 'mesob'), 1.4), look('gotera', near('home', 'gotera'), 1.5), look('mthan', near('home', 'mthan'), 1.4), look('krar', near('home', 'krar'), 1.9), look('kebero', near('store', 'kebero'), 1.5), look('mahresha', near('workshop', 'plough'), 1.9),
  { x: SPRING.x, z: SPRING.z, r: SPRING.r + 1.2, use: { kind: 'drink' } }, { x: HAY.x, z: HAY.z, r: 2.4, use: { kind: 'hay' } }, { x: AWDI.x - 4.4, z: AWDI.z + 3.6, r: 3, use: { kind: 'hay' } }, ...GAMES.map((game): Spot => ({ x: PLAY[game].x, z: PLAY[game].z, r: game === 'football' ? 3 : 1.7, use: { kind: 'play', game } })), ...DOORS.map((d): Spot => ({ x: d.x, z: d.z, r: 1.7, use: { kind: 'door', id: d.id } })),
];
