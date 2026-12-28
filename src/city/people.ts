/** People of the city. Eight have a name and a story. The others stroll and only greet; they are not other players. */
import { hash2 } from '../core/math';
import type { Nav } from '../village/nav';
import type { Doing, Outfit, Person, Place2 } from '../village/people';
import { Villager } from '../village/villager';
import { CITY_BENCHES, CITY_COUNTERS, CX, LAND, MARKET_STALLS, roomOf, within, type CityShop } from './plan';

const at = (x: number, z: number, h: number, doing: Doing = 'stand'): Place2 => ({ x, z, h, doing }), behind = (s: CityShop): Place2 => { const c = CITY_COUNTERS.find((k) => k.shop === s)!, p = within(c, 0, -0.95); return at(p.x, p.z, c.rot, 'stand'); }, bench = (i: number) => { const b = CITY_BENCHES[i]; return at(b.x, b.z, b.rot, 'sit'); }, away = (u: number, z: number) => at(CX + u, z, 0, 'home');
const inside = (r: 'bar' | 'kitchen', right: number, front: number, turn: number) => { const b = roomOf(r), p = within(b, right, front); return at(p.x, p.z, b.rot + turn, 'talk'); };
/** Robel looks for work in front of the shop. When the player has hired him, he stands behind the counter. */
const ROBEL: Record<'waits' | 'works', Person['day']> = { waits: [[7, at(CX + 53, -11.6, 0.3, 'stand')], [20.8, away(90, -14)]], works: [[6.5, behind('ashop')], [20.8, away(90, -14)]] };
export const CITY_PEOPLE: readonly Person[] = [
  { id: 'akberet', presentation: 'woman', skin: 2, trim: 1, tall: 0.97, outfit: { top: '#f4efe6', legs: '#2d2a2a', shawl: false }, day: [[6, behind('abar')], [22, away(-90, 67.4)]] },
  { id: 'gebre', presentation: 'man', skin: 3, trim: 2, tall: 1.0, outfit: { top: '#6d8296', legs: '#33302e', shawl: false, hair: '#8d8983' }, day: [[6.5, behind('agrocer')], [20.5, away(120, 67.4)]] },
  { id: 'rahwa', presentation: 'woman', skin: 2, trim: 0, tall: 0.96, outfit: { top: '#c65b46', scarf: '#f1e6cf', shawl: false }, day: [[7, behind('akitchen')], [21.5, away(56, -72)]] },
  { id: 'tekle', presentation: 'man', skin: 4, trim: 3, tall: 1.02, outfit: { top: '#d8c9a4', legs: '#5a4a38', shawl: false }, day: [[6, behind('amarket')], [18.6, away(-20, -100)]] },
  { id: 'fatuma', presentation: 'woman', skin: 3, trim: 4, tall: 0.98, outfit: { top: '#2f7f7a', scarf: '#e9c46a', shawl: false }, day: [[6.6, behind('acloth')], [18.4, away(-10, -100)]] },
  { id: 'robel', presentation: 'man', skin: 2, trim: 3, tall: 1.01, outfit: { top: '#d2a848', legs: '#2d2f36', shawl: false }, day: ROBEL.waits },
  { id: 'weyni', presentation: 'woman', skin: 3, trim: 3, tall: 0.95, outfit: { top: '#8a4a5e', scarf: '#efe6d2', shawl: false }, day: [[6.2, behind('apension')], [21.8, away(-26, 57)]] },
  { id: 'semhar', presentation: 'woman', skin: 2, trim: 2, tall: 1.0, outfit: { top: '#3f5d56', legs: '#2a2a2e', shawl: false }, day: [[6.8, behind('ajobs')], [20.4, away(-92, -84)]] },
  { id: 'mussie', presentation: 'man', skin: 3, trim: 2, tall: 1.03, outfit: { top: '#33506e', legs: '#22303f', cap: '#22303f', shawl: false }, day: [[5, at(CX + 209.4, 99.4, -2.2, 'stand')], [21.5, away(204, 108)]] },
  { id: 'amanuel', presentation: 'man', skin: 2, trim: 1, tall: 0.98, outfit: { top: '#7a6650', legs: '#4a4038', hair: '#dedad2', shawl: false }, day: [[7, bench(3)], [12.4, inside('bar', -2.6, 1.4, 2.6)], [14.5, bench(3)], [18, bench(4)], [20.5, away(36, 67.4)]] },
  { id: 'helen', presentation: 'woman', skin: 1, trim: 3, tall: 0.99, outfit: { top: '#e3b23c', legs: '#36506c', shawl: false }, day: [[7.5, at(LAND.cinema.x - 7, 11.2, 0.6, 'stand')], [13, inside('kitchen', 2.6, 1.6, 3.6)], [15, at(LAND.fountain.x + 5, LAND.fountain.z + 6, 3.6, 'stand')], [17.6, at(LAND.cinema.x + 6, 11.2, 0.2, 'talk')], [21, away(62, 67.4)]] },
];
/** Places strollers walk to. Most stand on the pavements of Harnet Avenue. */
const S = (u: number, z: number) => ({ x: CX + u, z });
export const STROLL = [S(-180, 12), S(-146, 12.4), S(-100, 12), S(-60, 12.4), S(-30, 12), S(30, 12.4), S(80, 12), S(110, 12.4), S(150, 12), S(200, 12.4), S(-170, -12), S(-100, -12.4), S(-66, -12), S(-6, -12.4), S(34, -12), S(100, -12.4), S(140, -12), S(190, -12.4), S(250, -20), S(262, 16), S(-15, -106), S(-30, -92), S(10, -92), S(-85, -93), S(125, -100), S(196, -96), S(110, -92), S(-44.6, -60), S(24.8, -40), S(94.5, 40)] as const;
const TOPS = ['#e9e2d2', '#54708c', '#b5533c', '#d2a848', '#7a8d6b', '#8a5a76', '#3f5d56', '#c9b79a', '#33506e', '#a07a58'], LEGS = ['#2d2f36', '#4a4038', '#5b6470', '#3a3230'];
export type WalkerId = `walker${number}`;
export class Walker extends Villager {
  private spot: Place2; private turn = 0; private pause: number;
  constructor(readonly n: number) {
    const r = (q: number) => hash2(n, q, 91), woman = r(1) > 0.5, outfit: Outfit = r(2) < 0.28 ? { top: '#efe8d9', ...(woman && r(3) < 0.6 ? { scarf: '#f1ebdd' } : {}) } : { top: TOPS[Math.floor(r(4) * TOPS.length)], legs: LEGS[Math.floor(r(5) * LEGS.length)], shawl: false, ...(woman && r(6) < 0.3 ? { scarf: TOPS[Math.floor(r(7) * TOPS.length)] } : {}), ...(!woman && r(8) < 0.2 ? { cap: '#d8d0c0' } : {}) }, s = STROLL[(n * 7) % STROLL.length], first = at(s.x + r(10) - 0.5, s.z, r(11) * 6);
    super({ id: `walker${n}` as WalkerId, presentation: woman ? 'woman' : 'man', skin: 1 + Math.floor(r(9) * 5), trim: Math.floor(r(12) * 5), tall: 0.95 + r(13) * 0.09, outfit, day: [[0, first]] }, 0); this.spot = first; this.pause = r(14) * 9;
  }
  private hour = 12;
  /** The evening walk fills the avenue. At night the streets are quiet. */
  override get hidden() { const h = this.hour; return this.n >= (h < 6 || h > 21.5 ? 4 : h > 16.8 && h < 20 ? 22 : 13); }
  override step(dt: number, hour: number, nav: Nav, player: { x: number; z: number; h: number }) { this.hour = hour; if (!this.walking && !this.talking && (this.pause -= dt) <= 0) { this.turn++; const r = (q: number) => hash2(this.n * 31 + this.turn, q, 7), near = STROLL.filter((s) => { const d = Math.hypot(s.x - this.x, s.z - this.z); return d > 8 && d < 75; }), s = near[Math.floor(r(1) * near.length)] ?? STROLL[0]; this.spot = at(s.x + (r(2) - 0.5) * 2, s.z + (r(3) - 0.5) * 1.2, r(4) * 6.28, r(5) < 0.3 ? 'talk' : 'stand'); this.pause = 3 + r(6) * 12; } super.step(dt, hour, nav, player); }
  protected override plan() { return this.spot; }
}
export const makeCitizens = (hour: number, hired = false): Villager[] => [...CITY_PEOPLE.map((p) => new Villager(p.id === 'robel' && hired ? { ...p, day: ROBEL.works } : p, hour)), ...Array.from({ length: 22 }, (_, i) => new Walker(i))];
/** People who appear only while the player works: a customer at a door, or guests at the tables. */
export const extra = (n: number, x: number, z: number, h: number, doing: Doing, woman: boolean): Villager => { const w = new Walker(n + 40).who; return new Villager({ ...w, id: `walker${80 + n}` as WalkerId, presentation: woman ? 'woman' : 'man', outfit: { top: TOPS[(n * 3 + 1) % TOPS.length], legs: LEGS[n % LEGS.length], shawl: false }, day: [[0, at(x, z, h, doing)]] }, 0); };
export const isExtra = (id: string) => /^walker[89]\d$/.test(id);
export const isWalker = (id: string): id is WalkerId => id.startsWith('walker');
export const KEEP_CLEAR = MARKET_STALLS;
