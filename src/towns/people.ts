/** People of the towns. One trader stands at the counter of every town; the others stroll and only greet. None of them is another player. */
import { hash2 } from '../core/math';
import type { Nav } from '../village/nav';
import type { Doing, Outfit, Person, Place2 } from '../village/people';
import type { WalkerId } from '../city/people';
import { Villager } from '../village/villager';
import { HALF, MAIN, TOWN_IDS, offshore, town, type TownId } from './kit';

const at = (x: number, z: number, h: number, doing: Doing = 'stand'): Place2 => ({ x, z, h, doing });
const TOPS = ['#e9e2d2', '#54708c', '#b5533c', '#d2a848', '#7a8d6b', '#8a5a76', '#3f5d56', '#c9b79a', '#33506e', '#a07a58'], LEGS = ['#2d2f36', '#4a4038', '#5b6470', '#3a3230'];
/** Traders have the numbers 300 and up; strollers 200 to 299. */
export const traderId = (id: TownId): WalkerId => `walker${300 + TOWN_IDS.indexOf(id)}`;
export const isTrader = (id: string) => /^walker3\d\d$/.test(id);
export const traderTown = (id: string): TownId | null => (isTrader(id) ? (TOWN_IDS[Number(id.slice(6)) - 300] ?? null) : null);
const COUNT = 9;
export class Stroller extends Villager {
  private spot: Place2; private turn = 0; private pause: number; private hour = 12;
  constructor(readonly n: number, private spots: readonly { x: number; z: number }[]) {
    const r = (q: number) => hash2(n, q, 191), woman = r(1) > 0.5, first = at(spots[Math.floor(r(0) * spots.length)].x, spots[Math.floor(r(0) * spots.length)].z, r(8) * 6.28), outfit: Outfit = r(2) < 0.28 ? { top: '#efe8d9', ...(woman && r(3) < 0.6 ? { scarf: '#f1ebdd' } : {}) } : { top: TOPS[Math.floor(r(4) * TOPS.length)], legs: LEGS[Math.floor(r(5) * LEGS.length)], shawl: false, ...(woman && r(6) < 0.3 ? { scarf: TOPS[Math.floor(r(7) * TOPS.length)] } : {}) };
    super({ id: `walker${200 + n}` as WalkerId, presentation: woman ? 'woman' : 'man', skin: 1 + Math.floor(r(9) * 5), trim: Math.floor(r(12) * 5), tall: 0.95 + r(13) * 0.09, outfit, day: [[0, first]] }, 0); this.spot = first; this.pause = r(14) * 8;
  }
  /** Fewer people walk in the evening and at night. */
  override get hidden() { const h = this.hour; return this.n >= (h < 6 || h > 21.5 ? 3 : h > 20 ? 6 : COUNT); }
  override step(dt: number, hour: number, nav: Nav, player: { x: number; z: number; h: number }) {
    this.hour = hour;
    if (!this.walking && !this.talking && (this.pause -= dt) <= 0) { this.turn++; const r = (q: number) => hash2(this.n * 31 + this.turn, q, 7), near = this.spots.filter((s) => { const d = Math.hypot(s.x - this.x, s.z - this.z); return d > 8 && d < 70; }), s = near[Math.floor(r(1) * near.length)] ?? this.spots[0]; this.spot = at(s.x + (r(2) - 0.5) * 2, s.z + (r(3) - 0.5) * 1.2, r(4) * 6.28, r(5) < 0.3 ? 'talk' : 'stand'); this.pause = 3 + r(6) * 12; }
    super.step(dt, hour, nav, player);
  }
  protected override plan() { return this.spot; }
}
/** Places where people stand: both pavements of the main street, the crossings and the market. */
export function strollSpots(id: TownId) {
  const t = town(id), d = t.def, out: { x: number; z: number }[] = [];
  for (let u = -130; u <= 130; u += 14) for (const z of [-(MAIN + 1.6), MAIN + 1.6]) { if (offshore(d, u, z) < -2 && Math.abs(u + 96) > 6) out.push({ x: t.cx + u, z }); }
  for (const c of d.cross) for (const z of [-30, 30, 70]) if (Math.abs(z) < HALF.z - 24) out.push({ x: t.cx + c + 3.2, z });
  out.push({ x: t.counter.x - 4, z: t.counter.z + 3 }, { x: t.counter.x + 5, z: t.counter.z + 3 }, { x: t.stop.x + 5, z: t.stop.z - 1 });
  return out;
}
const OUTFIT: Record<TownId, Outfit> = {} as Record<TownId, Outfit>;
const LOOK = [{ top: '#d8c9a4', legs: '#5a4a38' }, { top: '#2f7f7a', scarf: '#e9c46a' }, { top: '#33506e', legs: '#22303f', cap: '#22303f' }, { top: '#c65b46', scarf: '#f1e6cf' }, { top: '#7a6650', legs: '#4a4038', hair: '#dedad2' }, { top: '#8a4a5e', scarf: '#efe6d2' }, { top: '#3f5d56', legs: '#2a2a2e' }, { top: '#e3b23c', legs: '#36506c' }, { top: '#6d8296', legs: '#33302e', hair: '#8d8983' }, { top: '#a07a58', scarf: '#f1ebdd' }, { top: '#d2a848', legs: '#2d2f36' }];
/** The trader stands behind the counter, facing the street. */
export function traderOf(id: TownId): Person {
  const t = town(id), i = TOWN_IDS.indexOf(id), woman = i % 2 === 0, look = LOOK[i % LOOK.length]; OUTFIT[id] = { ...look, shawl: false };
  return { id: traderId(id), presentation: woman ? 'woman' : 'man', skin: 1 + (i % 4), trim: i % 5, tall: 0.97 + (i % 3) * 0.02, outfit: OUTFIT[id], day: [[0, at(t.counter.x, t.counter.z - 1.15, 0, 'stand')]] };
}
export const makeTownFolk = (id: TownId, hour: number): Villager[] => { const spots = strollSpots(id); return [new Villager(traderOf(id), hour), ...Array.from({ length: COUNT }, (_, i) => new Stroller(i, spots))]; };
