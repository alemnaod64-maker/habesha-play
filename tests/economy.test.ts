import { describe, expect, it } from 'vitest';
import { E, ITEM, KIND, SEASON, SHOP, TROUBLE } from '../src/i18n/economy';
import { question, reply, type Ask } from '../src/server/door';
import { Economy, growth, showCode, thirsty, tidyCode, type Plot } from '../src/server/economy';
import { COUNTERS, DROPS, FARM, LOST, PLOTS, SACK, PLOT } from '../src/village/farm';
import { markSpot } from '../src/village/marks';
import { Nav } from '../src/village/nav';
import { SPAWN } from '../src/world/layout';
import { inField, roadDistance } from '../src/world/terrain';

const slot = (v: string | null = null) => ({ v, get() { return this.v; }, set(x: string | null) { this.v = x; } }), TOKEN = 'a'.repeat(36);
describe('village economy in the game', () => {
  it('puts the six fields inside the walled field, apart from each other and the road', () => { for (const p of PLOTS) { for (const a of [-1, 1]) for (const b of [-1, 1]) expect(inField(p.x + (a * PLOT) / 2, p.z + (b * PLOT) / 2)).toBe(true); expect(roadDistance(p.x, p.z)).toBeGreaterThan(6); for (const q of PLOTS) if (q !== p) expect(Math.max(Math.abs(p.x - q.x), Math.abs(p.z - q.z))).toBeGreaterThan(PLOT + 1); } });
  it('can walk to every field, stall, lost basket and drop', () => { const nav = new Nav(); for (const [name, s] of [...PLOTS.map((p) => [`plot ${p.n}`, p]), ...COUNTERS.filter((c) => c.x < 1000).map((c) => [c.goods, c]), ...LOST.map((l, i) => [`lost ${i}`, l]), ...Object.entries(DROPS), ['sack', SACK], ['farm', FARM]] as [string, { x: number; z: number }][]) { const end = nav.path(SPAWN.x, SPAWN.z, s.x, s.z)?.at(-1); expect(end && Math.hypot(end[0] - s.x, end[1] - s.z), name).toBeLessThan(1.2); } });
  it('can mark the fields and lost baskets on the map', () => { expect(markSpot('farm')).toBeTruthy(); expect(markSpot('lost-7')).toBeTruthy(); expect(markSpot('lost-8')).toBeNull(); });
  it('has every word in three languages', () => { for (const t of [E, ITEM, KIND, SEASON, SHOP, TROUBLE]) for (const [k, l] of Object.entries(t)) { expect(l, k).toHaveLength(3); for (const w of l) expect(w.length, k).toBeGreaterThan(0); expect(/[\u1200-\u137f]/.test(l[1]) && /[\u1200-\u137f]/.test(l[2]), k).toBe(true); } });
  it('sends requests that cannot be turned into other commands', () => { const a: Ask = { action: 'join', token: null, key: null, body: { name: `'); drop schema play; --` } }, q = question(a); expect(q).not.toContain('drop'); expect(q).toMatch(/decode\('[0-9a-f]+','hex'\)/); const hex = Array.from(new TextEncoder().encode('{"ok":{},"x":"ሰላም"}'), (b) => b.toString(16).padStart(2, '0')).join(''); expect(reply({ payload: { result: `text [{"a":"HP1:${hex}:HP"}] more` } })).toEqual({ ok: {}, x: 'ሰላም' }); expect(() => reply({ payload: 'nothing' })).toThrow(); });
  it('repeats a lost request once with the same key', async () => { const keys: (string | null)[] = []; let n = 0; const e = new Economy(async (a) => { keys.push(a.key); if (!n++) throw new Error('lost'); return { ok: { coins: 5 } }; }, slot(TOKEN), () => {}); expect((await e.do('sell')).ok).toEqual({ coins: 5 }); expect(keys).toHaveLength(2); expect(keys[0]).toBe(keys[1]); });
  it('never opens a second account by itself and never invents coins', async () => { let n = 0; const e = new Economy(async () => { n++; throw new Error('lost'); }, slot(), () => {}); expect((await e.join('A')).error).toBe('offline'); expect(n).toBe(1); expect(e.me).toBeNull(); expect((await e.do('sell')).error).toBe('who'); });
  it('keeps the account on this device and forgets it after deletion', async () => { const s = slot(), e = new Economy(async (a) => (a.action === 'join' ? { ok: {}, token: TOKEN, state: { coins: 100, now: Date.now() + 90000 } } : { ok: {} }), s, () => {}); await e.join('A'); expect(s.v).toBe(TOKEN); expect(e.me!.coins).toBe(100); expect(e.now() - Date.now()).toBeGreaterThan(80000); await e.erase(); expect(s.v).toBeNull(); expect(e.purse.status).toBe('none'); });
  it('reads a code however it is typed', () => { const c = '0123456789abcdef0123456789abcdef0123'; expect(tidyCode(` ${showCode(c).toUpperCase()} `)).toBe(c); });
  it('spreads watering over the growing time', () => { const p: Plot = { n: 1, state: 'growing', crop: 'teff', planted: 0, ripe: 900, need: 2, watered: 0 }; expect(growth(p, 450)).toBe(0.5); expect(thirsty(p, 0)).toBe(true); expect(thirsty({ ...p, watered: 1 }, 200)).toBe(false); expect(thirsty({ ...p, watered: 1 }, 301)).toBe(true); expect(thirsty({ ...p, watered: 2 }, 800)).toBe(false); expect(thirsty(p, 900)).toBe(false); });
});
