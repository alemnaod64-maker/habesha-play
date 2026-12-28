/** Who lives here, how they look and where they are at each hour. Data only. */
import type { Presentation } from '../save/save';
import { BENCHES, houseFor, inHouse, type Use } from '../world/layout';
import type { WalkerId } from '../city/people';
import type { PersonId } from './dialogue';
import { STALLS, atStall, type Goods } from './objects';

export type Doing = 'stand' | 'talk' | 'sit' | 'hoe' | 'home';
export interface Place2 { x: number; z: number; h: number; doing: Doing }
export interface Outfit { top?: string; legs?: string; hair?: string; scarf?: string; cap?: string; long?: boolean; shawl?: boolean }
export interface Person { id: PersonId | WalkerId; presentation: Presentation; skin: number; trim: number; outfit: Outfit; tall: number; /** Hour from which the person is at each place. */ day: readonly (readonly [number, Place2])[] }

const towards = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);
const at = (x: number, z: number, h: number, doing: Doing = 'stand'): Place2 => ({ x, z, h, doing });
const facing = (x: number, z: number, tx: number, tz: number, doing: Doing = 'talk') => at(x, z, towards(x, z, tx, tz), doing);
const room = (use: Use, right: number, front: number, turn: number, doing: Doing = 'stand') => { const h = houseFor(use); return at(...(Object.values(inHouse(h, right, front)) as [number, number]), h.rot + turn, doing); };
const stall = (g: Goods) => { const s = STALLS.find((k) => k.goods === g)!, p = atStall(s, 0, -0.95); return at(p.x, p.z, s.rot, 'stand'); };
const bench = (i: number) => { const b = BENCHES[i]; return at(b.x, b.z, b.rot, 'sit'); };
/** In front of a closed house. The person goes in and is not seen until morning. */
const porch = (i: number, x: number, z: number): Place2 => at(x, z, 0.5 * i, 'home');

export const PEOPLE: readonly Person[] = [
  { id: 'tesfay', presentation: 'man', skin: 3, trim: 1, tall: 0.98, outfit: { hair: '#c9c4bc', top: '#efe8d9' }, day: [[5.6, room('home', 0.4, 1, 0)], [7, bench(1)], [12.2, room('home', -0.7, -1.4, 0.3)], [14, bench(1)], [18.4, room('home', -0.7, -1.4, 0.3)]] },
  { id: 'letebrhan', presentation: 'woman', skin: 2, trim: 0, tall: 0.96, outfit: { scarf: '#f1ebdd' }, day: [[5.4, room('coffee', -2.0, -2.35, 0.1, 'talk')], [10.6, facing(15.4, 18.6, 15.5, 15.6)], [11.6, room('coffee', -2.0, -2.35, 0.1, 'talk')]] },
  { id: 'haile', presentation: 'man', skin: 4, trim: 3, tall: 1.02, outfit: { top: '#c8b48e', legs: '#6e5b45', shawl: false }, day: [[6, at(24, 101, 0.4, 'hoe')], [12, bench(3)], [13.6, at(29, 106, 2.6, 'hoe')], [17.6, facing(17.5, 20.5, 19.4, 21)], [19, porch(1, 26.5, 29.5)]] },
  { id: 'abrehet', presentation: 'woman', skin: 3, trim: 4, tall: 0.97, outfit: { top: '#a5573c', scarf: '#d9a53f', shawl: false }, day: [[6.2, at(-10, 98, 0.2, 'hoe')], [11.6, bench(4)], [13.4, at(-53, 50, 1.2, 'stand')], [16.6, facing(19.4, 21, 17.5, 20.5)], [18.6, porch(2, -38.6, 7.4)]] },
  { id: 'berhane', presentation: 'man', skin: 2, trim: 2, tall: 1.0, outfit: { top: '#e6dcc6', legs: '#4b4a52', shawl: false }, day: [[6.8, stall('grain')], [18.2, porch(3, 28.6, -21.6)]] },
  { id: 'saba', presentation: 'woman', skin: 1, trim: 3, tall: 0.98, outfit: { top: '#f3eee2' }, day: [[7, stall('spice')], [18, porch(4, 24.4, 29.6)]] },
  { id: 'idris', presentation: 'man', skin: 4, trim: 1, tall: 1.03, outfit: { long: true, cap: '#f4f0e6', top: '#e9e6de', shawl: false }, day: [[6.6, stall('cloth')], [12.4, bench(2)], [13.4, stall('cloth')], [18.6, porch(5, 23.9, -55)]] },
  { id: 'mehret', presentation: 'woman', skin: 3, trim: 2, tall: 0.95, outfit: { top: '#87603f', scarf: '#e8dfcb', shawl: false }, day: [[6.9, stall('pottery')], [17.8, room('workshop', -2.7, 0.9, 2.2)], [19.4, porch(6, -17.5, -58.5)]] },
  { id: 'kidane', presentation: 'man', skin: 3, trim: 0, tall: 1.01, outfit: { top: '#5f7488', legs: '#4c4138', hair: '#4a443f', shawl: false }, day: [[6.4, room('workshop', 1.3, -1.6, 1.5, 'hoe')], [12.1, bench(5)], [13.5, room('workshop', 1.3, -1.6, 1.5, 'hoe')], [18, room('coffee', -0.2, 0.3, 3.9, 'talk')], [20.5, room('workshop', 0.6, 0.6, 0)]] },
  { id: 'selam', presentation: 'woman', skin: 1, trim: 1, tall: 0.99, outfit: {}, day: [[6.3, facing(58.6, 32.2, 62, 34, 'stand')], [8.6, facing(3.6, -31, 5.2, -31)], [11, facing(19.6, 23, 20.8, 27)], [14, facing(59, 31.8, 62, 34, 'stand')], [16, facing(-8.4, 6.4, -9.8, 7.4)], [18.8, room('coffee', -1.6, 0.9, 3.4, 'talk')], [21, porch(7, 34, -56.5)]] },
  { id: 'yonas', presentation: 'man', skin: 2, trim: 0, tall: 1.0, outfit: { top: '#c23a2b', legs: '#2d3a4e', shawl: false }, day: [[6.5, stall('produce')], [17.2, at(8, 54, 0.1, 'stand')], [19.2, porch(8, 65.6, -11)]] },
  { id: 'osman', presentation: 'man', skin: 4, trim: 3, tall: 1.02, outfit: { top: '#8c7a5c', legs: '#4a4038', cap: '#ece5d6', shawl: false }, day: [[5.8, facing(66.2, 58.6, 60, 57.4, 'stand')], [12, at(78.8, 53.6, 3.4, 'stand')], [13.4, facing(66.2, 58.6, 60, 57.4, 'stand')], [18.7, porch(10, 52.8, 14.1)]] },
  { id: 'luam', presentation: 'woman', skin: 2, trim: 2, tall: 1.0, outfit: { top: '#dfe5e2' }, day: [[6.6, facing(5.2, -31, 3.6, -31)], [11.4, bench(0)], [13.8, facing(5.2, -31, 3.6, -31, 'stand')], [16, facing(-9.8, 7.4, -8.4, 6.4)], [18.5, porch(9, -68.6, -17)]] },
];
/** Where a person should be at an hour. Before the first entry, the last one of yesterday still counts. */
export function placeAt(p: Person, hour: number): Place2 {
  let now = p.day[p.day.length - 1][1];
  for (const [t, s] of p.day) if (hour >= t) now = s;
  return now;
}
