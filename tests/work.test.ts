import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { extra, isExtra, isWalker, makeCitizens } from '../src/city/people';
import { CX, isCity } from '../src/city/plan';
import { DINING, DISHES, DOORSTEPS, PICKUPS, PICKUP_PLACE, QUESTS, RANKS, SHELF } from '../src/city/work';
import { CAREER, DISH, J, LOAD, WARE } from '../src/i18n/work';
import { NO_INTENT, Player } from '../src/player/player';
import { TALK } from '../src/village/dialogue';
import { markName, markSpot } from '../src/village/marks';
import { CITY_AREA, Nav } from '../src/village/nav';
import { place } from '../src/world/registry';
import { World } from '../src/world/world';

const sql = readFileSync('server/migrations/004_work.sql', 'utf8'), later = readFileSync('server/migrations/005_home.sql', 'utf8'), nav = new Nav(0.3, CITY_AREA);
const length = (a: { x: number; z: number }, b: { x: number; z: number }) => { const w = nav.path(a.x, a.z, b.x, b.z)!; return w.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - w[i - 1][0], p[1] - w[i - 1][1]) : 0), 0); };
describe('work in the city', () => {
  it('uses the same places as the server', () => { const rows = [...sql.matchAll(/\('(\w+)',(-?[\d.]+),(-?[\d.]+)\)/g)].map((m) => [m[1], +m[2], +m[3]] as const); expect(rows).toHaveLength(17); for (const [id, x, z] of rows) { const p = DOORSTEPS[id] ?? PICKUPS[id]; expect(p, id).toBeDefined(); expect(p.x - CX, id).toBeCloseTo(x, 0); expect(p.z, id).toBeCloseTo(z, 0); } expect(rows.map((r) => r[0]).sort()).toEqual([...Object.keys(DOORSTEPS), ...Object.keys(PICKUPS)].sort()); });
  it('uses the same missions, prices and ranks as the server', () => {
    const rows = [...(sql + later).matchAll(/\('(\w+)', (\d+), (\d+), '(\[.*?\])'(?:, true)?\)/g)].map((m) => ({ id: m[1], coins: +m[2], xp: +m[3], steps: JSON.parse(m[4]) as { max?: number; gives?: string; town?: string }[] })); expect(rows).toHaveLength(QUESTS.length); for (const q of QUESTS) { const r = rows.find((k) => k.id === q.id)!; expect([r.coins, r.xp, r.steps.length]).toEqual([q.coins, q.xp, q.steps.length]); q.steps.forEach((s, i) => { expect(r.steps[i].max).toBe('go' in s ? s.max : undefined); expect(r.steps[i].gives).toBe('talk' in s ? s.gives : undefined); }); }
    expect(JSON.parse(/prices jsonb := '(\{.*?\})'/.exec(sql)![1])).toEqual(SHELF); for (const r of RANKS.slice(1)) expect(sql).toContain(`points >= ${r}`); for (const d of DISHES) expect(sql).toContain(`'${d}'`);
  });
  it('every pick-up point and doorstep can be reached on foot', () => { for (const [id, p] of [...Object.entries(DOORSTEPS), ...Object.entries(PICKUPS)]) { const way = nav.path(CX + 30, 12, p.x, p.z), e = way?.at(-1); expect(e && Math.hypot(e[0] - p.x, e[1] - p.z), id).toBeLessThan(1); expect(markSpot(`drop-${id}`)).not.toBeNull(); expect(markName(`drop-${id}`)[0].length).toBeGreaterThan(1); } for (const id of Object.values(PICKUP_PLACE)) expect(place(id), id).toBeDefined(); });
  it('gives enough time for every possible delivery at an easy run', () => {
    const pace: Record<string, [string[], number, number]> = { food: [['kitchen', 'bar'], 3.2, 4.4], groceries: [['grocer'], 2.6, 4.4], parcel: [['station'], 2.6, 4.4], cloth: [['acloth'], 2.6, 4.4], documents: [['centre'], 3.2, 4.4], fragile: [['acloth'], 2.1, 4.4], grain: [['amarket'], 1.9, 4.4] };
    for (const [kind, [starts, p, run]] of Object.entries(pace)) for (const s of starts) for (const [id, d] of Object.entries(DOORSTEPS)) { const a = PICKUPS[s], metres = Math.abs(a.x - d.x) + Math.abs(a.z - d.z), secs = 25 + Math.ceil(metres / p), need = length(a, d) / run; expect(need, `${kind} ${s} ${id}`).toBeLessThan(secs - 6); expect(need, `${kind} ${s} ${id}`).toBeGreaterThan(Math.hypot(a.x - d.x, a.z - d.z) / 8); }
  });
  it('a player really delivers in time through the streets', () => { for (const [s, id, p] of [['kitchen', 'a1', 3.2], ['station', 'a2', 2.6], ['centre', 'a5', 3.2]] as const) { const a = PICKUPS[s], b = DOORSTEPS[id], me = new Player(new World(), { x: a.x, z: a.z, h: 0 }), way = nav.path(a.x, a.z, b.x, b.z)!; let t = 0; for (const [x, z] of way) while (Math.hypot(x - me.x, z - me.z) > 0.4 && t < 400) { me.step({ ...NO_INTENT, x: x - me.x, z: z - me.z, run: true }, 1 / 60); t += 1 / 60; } expect(Math.hypot(b.x - me.x, b.z - me.z)).toBeLessThan(1.5); expect(t, `${s} ${id}`).toBeLessThan(25 + (Math.abs(a.x - b.x) + Math.abs(a.z - b.z)) / p); } });
  it('the race can be won, but not by walking', () => { const at = (id: string) => place(id)!.at!, one = length(place('station')!.at!, at('square')) - at('square').radius, two = length({ x: at('square').x - at('square').radius, z: at('square').z }, at('cathedral')) - at('cathedral').radius; expect(one / 4.4).toBeLessThan(55); expect(two / 4.4).toBeLessThan(95); expect(two / 1.6).toBeGreaterThan(95); expect(one).toBeGreaterThan(12 * 7); expect(two).toBeGreaterThan(30 * 7); });
  it('missions lead to people, places and signs that exist, in the right town', () => { for (const q of QUESTS) { expect('talk' in q.steps[0]).toBe(true); for (const s of q.steps) { if ('talk' in s) expect(s.talk in TALK).toBe(true); if ('go' in s) expect(isCity(place(s.go)!.at!.x)).toBe(true); } } });
  it('has every word in three languages', () => { const lines = [...Object.values(J), ...Object.values(LOAD), ...Object.values(DISH), ...Object.values(WARE), ...Object.values(CAREER).flatMap((c) => [c.name, c.text, c.need, ...c.ranks]), ...Object.values(DOORSTEPS).map((d) => d.name), ...QUESTS.flatMap((q) => [q.title, q.kind, q.end, ...q.steps.flatMap((s) => ('talk' in s ? [s.say, s.button] : [s.say]))])]; for (const l of lines) { expect(l).toHaveLength(3); expect(l[0]).toMatch(/[a-zA-Z]/); expect(l[1], l[0]).toMatch(/[\u1200-\u137f]/); expect(l[2], l[0]).toMatch(/[\u1200-\u137f]/); } });
  it('customers and guests never share a name tag with strollers', () => { const ids = makeCitizens(12).map((v) => v.who.id as string); for (let i = 0; i < 10; i++) { const e = extra(i, CX, 12, 0, 'stand', true); expect(isWalker(e.who.id)).toBe(true); expect(isExtra(e.who.id)).toBe(true); expect(ids).not.toContain(e.who.id); expect(e.hidden).toBe(false); } expect(ids.some(isExtra)).toBe(false); expect(DINING).toHaveLength(4); });
});
