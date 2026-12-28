/** What a player can do at places in the city. */
import type { Spot } from '../village/objects';
import { CITY_THINGS } from './talk';
import { CX } from './plan';
const S = (u: number, z: number) => ({ x: CX + u, z });
/** Information boards at the landmarks. */
export const BOARDS: Record<(typeof CITY_THINGS)[number], { x: number; z: number; rot: number }> = { 's-harnet': { ...S(-113, 10.2), rot: 0 }, 's-cathedral': { ...S(-15, -10.6), rot: 0 }, 's-opera': { ...S(-123, -10.4), rot: 0 }, 's-impero': { ...S(41, 10.4), rot: Math.PI }, 's-tagliero': { ...S(-211, 110), rot: Math.PI / 4 }, 's-mosque': { ...S(112, -86), rot: 0 }, 's-mariam': { ...S(188, -86), rot: 0 }, 's-square': { ...S(241, -13), rot: -Math.PI / 2 } };
export const CITY_SPOTS: readonly Spot[] = CITY_THINGS.map((thing) => ({ ...BOARDS[thing], r: 2.2, use: { kind: 'look', thing } }));
