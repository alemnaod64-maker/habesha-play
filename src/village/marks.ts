import { K } from '../i18n/casino';
import { C } from '../i18n/cars';
import { CASINO, CHECKPOINTS, CHECKPOINT_NAME, DEALER , FOOD, FOOD_NAME, FOOD_SPOTS } from '../cars/cars';
/** Finds the spot on the map for a place or an open house. */
import { HOUSES, inHouse } from '../world/layout';
import { GAMES } from '../games/record';
import { GAME_TEXT } from '../games/text';
import { place } from '../world/registry';
import { E } from '../i18n/economy';
import { DOORSTEPS, PICKUP_PLACE, workPlace } from '../city/work';
import { FARM, LOST } from './farm';
import { PLAY } from './objects';
import { HOUSE_NAMES, type Line } from './dialogue';

export function markSpot(id: string): { x: number; z: number; near: number } | null {
  const g = GAMES.find((k) => id === `play-${k}`); if (g) return { x: PLAY[g].x, z: PLAY[g].z, near: 2.2 };
  if (id === 'casino') return { ...CASINO, near: 3 }; if (id === 'dealer') return { ...DEALER, near: 3 };
  if (id.startsWith('cp-')) { const c = CHECKPOINTS[id.slice(3)]; return c ? { ...c, near: -1 } : null; }
  if (id.startsWith('fd-')) { const c = FOOD_SPOTS[id.slice(3)]; return c ? { ...c, near: -1 } : null; } if (id === 'food') return { ...FOOD, near: 3 };
  if (id.startsWith('drop-')) { const w = workPlace(id.slice(5)); return w ? { x: w.x, z: w.z, near: -1 } : null; }
  if (id === 'farm') return { ...FARM, near: 4 }; if (/^lost-[0-7]$/.test(id)) return { ...LOST[+id[5]], near: 2 };
  const h = HOUSES.find((k) => k.use === id); if (h) return { ...inHouse(h, 0, h.d / 2 + 1.4), near: 3 };
  const at = place(id)?.at; return at ? { x: at.x, z: at.z, near: Math.min(at.radius, 9) } : null;
}
export function markName(id: string): Line { if (id === 'food') return C.food; if (id.startsWith('fd-')) return FOOD_NAME[id.slice(3)] ?? ['', '', '']; if (id === 'casino') return K.casino; if (id === 'dealer') return C.dealer; if (id.startsWith('cp-')) return CHECKPOINT_NAME[id.slice(3)] ?? ['', '', '']; if (id.startsWith('drop-')) return DOORSTEPS[id.slice(5)]?.name ?? markName(PICKUP_PLACE[id.slice(5)] ?? ''); if (id === 'farm') return E.farm; if (id.startsWith('lost-')) return E.lost; const g = GAMES.find((k) => id === `play-${k}`); if (g) return GAME_TEXT[g].name; const p = place(id); return id in HOUSE_NAMES ? HOUSE_NAMES[id as keyof typeof HOUSE_NAMES] : p ? [p.name.en, p.name.ti, p.name.am] : ['', '', '']; }
