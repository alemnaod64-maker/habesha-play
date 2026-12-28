/**
 * Saved games. Local for now, behind an interface that a server can implement later.
 * There are no coins or XP here on purpose: only the server may award those.
 */
import { ANIMALS, fresh, type AnimalId, type Condition } from '../animals/animal';
import { cleanLog, cleanTallies, emptyTallies, type Match, type Tallies } from '../games/record';
import { clamp } from '../core/math';
import { TALK, THING_TEXT } from '../village/dialogue';
import { markSpot } from '../village/marks';
import { place } from '../world/registry';
import { CX } from '../city/plan';
import { SPAWN } from '../world/layout';
import { PLAY_HALF, keepIn } from '../world/terrain';

export const SAVE_VERSION = 6;
export type Presentation = 'man' | 'woman';
export interface Look { name: string; presentation: Presentation; skin: number; trim: number }
export interface SaveGame {
  version: number;
  savedAt: number;
  look: Look;
  origin: string;
  scene: string;
  position: { x: number; z: number; h: number };
  stamina: number;
  hour: number;
  discovered: string[];
  playSeconds: number;
  /** Villagers met and things learned, by id. */
  met: string[];
  learned: string[];
  /** Place marked on the map. */
  marker: string | null;
  animals: Partial<Record<AnimalId, Condition>>;
  /** Armfuls of hay carried. */
  hay: number;
  riding: AnimalId | null;
  games: Tallies;
  /** Latest matches with their moves, for the server to check later. */
  matches: Match[];
}
export interface SaveStore { read(slot: string): string | null; write(slot: string, text: string): void }

export const SKINS = 6, TRIMS = 7;
export const newGame = (look: Partial<Look> = {}): SaveGame => ({
  version: SAVE_VERSION, savedAt: 0, look: cleanLook(look), origin: 'adi-felema', scene: 'adi-felema',
  position: { ...SPAWN }, stamina: 1, hour: 8.4, discovered: [], playSeconds: 0, met: [], learned: [], marker: null, animals: {}, hay: 0, riding: null, games: emptyTallies(), matches: [],
});
const num = (v: unknown, fallback: number, a: number, b: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : fallback);
export function cleanLook(v: unknown): Look {
  const o = (v ?? {}) as Partial<Look>;
  return {
    name: (typeof o.name === 'string' ? o.name : '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20),
    presentation: o.presentation === 'woman' ? 'woman' : 'man',
    skin: Math.round(num(o.skin, 2, 0, SKINS - 1)), trim: Math.round(num(o.trim, 0, 0, TRIMS - 1)),
  };
}
export const HAY_MAX = 3;
function cleanAnimals(v: unknown) {
  const out: SaveGame['animals'] = {}, o = (v ?? {}) as Record<string, Partial<Condition> | undefined>;
  for (const p of ANIMALS) { const s = o[p.id], d = fresh(p); if (!s || typeof s !== 'object') continue; const lim = PLAY_HALF; out[p.id] = { x: num(s.x, d.x, -lim, lim), z: num(s.z, d.z, -lim, lim), h: num(s.h, d.h, -1e4, 1e4), stamina: num(s.stamina, 1, 0, 1), fed: num(s.fed, d.fed, 0, 1), water: num(s.water, d.water, 0, 1), clean: num(s.clean, d.clean, 0, 1), health: num(s.health, d.health, 0, 1), trust: num(s.trust, d.trust, 0, 1), owned: s.owned === true && p.gift, ridden: num(s.ridden, 0, 0, 1e9) }; }
  return out;
}
/** Checks everything read from disk. Damaged saves return null instead of breaking the game. */
export function parseSave(text: string | null): SaveGame | null {
  if (!text) return null;
  let o: Record<string, unknown>;
  try { o = JSON.parse(text); } catch { return null; }
  if (!o || typeof o !== 'object' || typeof o.version !== 'number' || o.version > SAVE_VERSION || o.version < 1) return null;
  // Version 1 had no time of day or play time. Version 2 had no villagers, things or marker. New fields simply take their defaults.
  const p = o.position as { x?: unknown; z?: unknown; h?: unknown } | undefined;
  if (!p || typeof p.x !== 'number' || typeof p.z !== 'number' || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
  const base = newGame(), ids = (v: unknown, known: (id: string) => boolean) => (Array.isArray(v) ? [...new Set(v.filter((d): d is string => typeof d === 'string' && known(d)))] : []);
  return {
    ...base, version: SAVE_VERSION, savedAt: num(o.savedAt, 0, 0, 1e15), look: cleanLook(o.look),
    position: { ...(Math.abs(p.x - CX) < 512 ? keepIn(p.x, p.z) : { x: clamp(p.x, -PLAY_HALF, PLAY_HALF), z: clamp(p.z, -PLAY_HALF, PLAY_HALF) }), h: num(p.h, 0, -1e4, 1e4) },
    stamina: num(o.stamina, 1, 0, 1), hour: num(o.hour, base.hour, 0, 24), playSeconds: num(o.playSeconds, 0, 0, 1e9),
    discovered: ids(o.discovered, (d) => !!place(d)), met: ids(o.met, (d) => d in TALK), learned: ids(o.learned, (d) => d in THING_TEXT), marker: typeof o.marker === 'string' && markSpot(o.marker) ? o.marker : null,
    animals: cleanAnimals(o.animals), hay: Math.round(num(o.hay, 0, 0, HAY_MAX)), riding: ANIMALS.some((a) => a.id === o.riding) ? (o.riding as AnimalId) : null, games: cleanTallies(o.games), matches: cleanLog(o.matches),
  };
}
const MAIN = 'habesha-play.save', BACKUP = 'habesha-play.save.backup';
export class SaveService {
  /** False after a failed write, so the interface can say so honestly. */
  ok = true;
  constructor(private store: SaveStore) {}
  load(): SaveGame | null {
    for (const slot of [MAIN, BACKUP]) {
      try { const s = parseSave(this.store.read(slot)); if (s) return s; } catch { /* Storage is blocked. Try the next one. */ }
    }
    return null;
  }
  save(g: SaveGame): boolean {
    try {
      const old = this.store.read(MAIN);
      // Keep the last good save before writing a new one.
      if (parseSave(old)) this.store.write(BACKUP, old!);
      this.store.write(MAIN, JSON.stringify(g));
      this.ok = true;
    } catch { this.ok = false; }
    return this.ok;
  }
}
export const browserStore: SaveStore = {
  read: (k) => localStorage.getItem(k),
  write: (k, v) => localStorage.setItem(k, v),
};
