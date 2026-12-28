/** The player's own business on Harnet Avenue. Every price and every sale is decided by the server. */
import type { Collider } from '../world/colliders';
import { CITY_COUNTERS, DOOR_C, KERB, WALL_C, roomOf, within } from './plan';

export type TradeId = 'grocery' | 'cafe' | 'clothes';
export const TRADES: readonly TradeId[] = ['grocery', 'cafe', 'clothes'];
export type Pricing = 'low' | 'fair' | 'high';
export const PRICING: readonly Pricing[] = ['low', 'fair', 'high'];
export interface Wish { item: string; qty: number }
export interface ShopState { trade: TradeId; until: number; cash: number; rep: number; shelves: number; decor: number; pricing: Pricing; hired: number | null; space: number; filled: number; worth: number; stock: Record<string, number>; crate: Record<string, number> | null; porter: boolean; crateAt: number | null; left: number }
export interface Day { day: string; sales: number; goods: number; costs: number; customers: number }
export interface BusinessState { rank: number; points: number; profit: number; owns: ('shop' | 'home')[]; homePrice: number; trades: Record<TradeId, { start: number; rank: number; career: string; can: boolean }>; goods: Record<string, { cost: number; price: number; most: number; own: boolean }>; shop: ShopState | null; books: Day[]; top: { name: string; trade: TradeId | null; profit: number; me: boolean }[] }
/** Fees the server takes. A test compares them. */
export const FEES = { rent: 70, wage: 25, porter: 6, shop: 1200, shelves: [0, 250, 600], decor: [0, 200, 500], worked: 8, cups: 6 } as const;
/** Where goods for each kind of business are bought. */
export const WHOLESALE: Record<TradeId, 'amarket' | 'acloth'> = { grocery: 'amarket', cafe: 'amarket', clothes: 'acloth' };

const b = roomOf('shop'), at = (right: number, front: number) => within(b, right, front), counter = CITY_COUNTERS.find((c) => c.shop === 'ashop')!;
export const SHOP_DOOR = { ...at(0, b.d / 2 - WALL_C / 2), rot: b.rot }, BEHIND = { ...within(counter, 1.05, -1), h: counter.rot };
/** Where customers wait: the first at the counter, the others behind. */
export const QUEUE = [[0.2, 1.45], [-0.5, 2.5], [0.4, 3.5], [-0.3, 4.5], [1.6, 3], [2.4, 4.4], [-2.2, 3.4], [-2.8, 4.6]].map(([r, f]) => ({ ...within(counter, r, f), h: counter.rot + Math.PI }));
/** Racks and tables: right, front, half width, half depth, height, and from which size of shelves they stand there. */
export const RACKS = [[-5.9, 0.6, 0.36, 1.6, 1.7, 2], [5.9, 0.6, 0.36, 1.6, 1.7, 2], [-4.5, 4.6, 1.3, 0.34, 1.05, 3], [4.5, 4.6, 1.3, 0.34, 1.05, 3]] as const;
export const CAFE_TABLES = [[-4.2, 0.9], [4.2, 0.9], [-4.2, 3.7], [4.2, 3.7]] as const;
export const SHOP_LOCKED: Collider = { kind: 'box', x: SHOP_DOOR.x, z: SHOP_DOOR.z, hw: DOOR_C / 2, hd: 0.09, rot: b.rot, base: -1, top: 3, camera: true };
export function furniture(s: { trade: TradeId; shelves: number } | null): Collider[] {
  if (!s) return []; if (s.trade === 'cafe') return CAFE_TABLES.slice(0, s.shelves + 1).map(([r, f]) => ({ kind: 'circle', ...at(r, f), r: 0.46, base: -1, top: KERB + 0.76 }));
  return RACKS.filter((k) => s.shelves >= k[5]).map(([r, f, hw, hd, top]) => ({ kind: 'box', ...at(r, f), hw, hd, rot: b.rot, base: -1, top: KERB + top }));
}
export const isOpen = (s: BusinessState | undefined, now: number) => !!s?.shop && (s.owns.includes('shop') || s.shop.until > now);
export const working = (s: BusinessState | undefined, now: number) => isOpen(s, now) && !!s!.shop!.hired && s!.shop!.hired > now;
/** What the shop earned on a day, after goods, wages and rent. */
export const profit = (d: Day) => d.sales - d.goods - d.costs;
