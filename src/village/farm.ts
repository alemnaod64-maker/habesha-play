/** Where the village economy happens: the player's six fields, the traders, the sack and lost things. */
import { AWDI, HOUSES, STEP_OUT, inHouse } from '../world/layout';
import { CITY_COUNTERS, counterFront, type CityShop } from '../city/plan';
import { STALLS, atStall, type Goods } from './objects';
import type { PersonId } from './dialogue';

export const PLOT = 6.2;
/** Six fields in two rows, inside the walled field south-east of the road. */
export const PLOTS = Array.from({ length: 6 }, (_, i) => ({ n: i + 1, x: 27.5 + (i % 3) * 7.6, z: 106 + Math.floor(i / 3) * 7.8 }));
export const FARM = { x: 24.2, z: 101.6 };
export const inPlot = (x: number, z: number, pad = 0) => PLOTS.some((p) => Math.abs(x - p.x) < PLOT / 2 + pad && Math.abs(z - p.z) < PLOT / 2 + pad);
export type Shop = Goods | CityShop;
export const SELLER: Record<Shop, PersonId> = { ashop: 'robel', apension: 'weyni', ajobs: 'semhar', amarket: 'tekle', acloth: 'fatuma', abar: 'akberet', agrocer: 'gebre', akitchen: 'rahwa', grain: 'berhane', spice: 'saba', cloth: 'idris', pottery: 'mehret', produce: 'yonas' };
export const GOODS: Record<Shop, readonly string[]> = { ashop: [], apension: [], ajobs: [], amarket: [], acloth: ['shawl-gold', 'shawl-night'], abar: ['macchiato', 'himbasha'], agrocer: ['barley-seed', 'sorghum-seed', 'teff-seed', 'coffee-seed', 'fodder', 'big-jar', 'sickle'], akitchen: ['shiro', 'pasta'], grain: ['barley-seed', 'sorghum-seed', 'teff-seed', 'coffee-seed'], spice: ['himbasha', 'ful'], cloth: ['shawl-gold', 'shawl-night'], pottery: ['big-jar', 'sickle'], produce: ['fodder'] };
export const COUNTERS: { goods: Shop; x: number; z: number }[] = [...STALLS.map((s) => ({ goods: s.goods, ...atStall(s, 0, 1.5) })), ...CITY_COUNTERS.map((c) => ({ goods: c.shop, ...counterFront(c) }))];
const store = HOUSES.find((h) => h.use === 'store')!;
export const SACK = inHouse(store, 2.4, store.d / 2 + STEP_OUT);
export const DROPS: Record<string, { x: number; z: number }> = { yard: { x: 58, z: 57.4 }, awdi: { x: AWDI.x + 6, z: AWDI.z - 7 }, spring: { x: 57.6, z: 31.4 } };
/** Eight places where a lost basket can lie. The server picks one each day. */
export const LOST = [{ x: -20, z: -13 }, { x: 24, z: -16 }, { x: 59, z: 38 }, { x: -49, z: 44 }, { x: -13, z: -37 }, { x: 58.5, z: 50 }, { x: 9.5, z: 54 }, { x: -37, z: 16 }] as const;
/** Where to look for someone who waits for a delivery. */
export const HOME: Record<string, string> = { letebrhan: 'coffee', mehret: 'market', saba: 'market', berhane: 'market' };
