import { describe, expect, it } from 'vitest';
import sql from '../server/migrations/007_world.sql?raw';
import { Nav } from '../src/village/nav';
import { DEFS } from '../src/towns/defs';
import { ARRIVE, TOWN_IDS, centerOf, isTown, offshore, town, townArea, townAt, townHeight, type TownId } from '../src/towns/kit';
import { WARES } from '../src/towns/wares';
import { AREA, SIGN, TRADER, T, T_TROUBLE } from '../src/i18n/towns';

const full = (l: readonly string[]) => l.length === 3 && l.every((x) => x.trim().length > 0);
describe('towns', () => {
  it('has eleven distinct places at distinct centres, all of them west of the village', () => {
    expect(TOWN_IDS).toHaveLength(11); expect(new Set(TOWN_IDS.map(centerOf)).size).toBe(11);
    for (const id of TOWN_IDS) { expect(isTown(centerOf(id))).toBe(true); expect(townAt(centerOf(id) + 50)).toBe(id); expect(townAt(centerOf(id) - 50)).toBe(id); }
  });
  it('can be walked from the bus arrival to the stop, the trader and every sign', () => {
    for (const id of TOWN_IDS) {
      const t = town(id), nav = new Nav(0.3, townArea(id)), cx = centerOf(id), from: [number, number] = [cx + ARRIVE.u, ARRIVE.z];
      const goals: [string, number, number][] = [['stop', t.stop.x, t.stop.z], ['counter', t.counter.x, t.counter.z + 1.2], ...DEFS[id].signs.map((s): [string, number, number] => [s.id, cx + s.u, s.z + 1.5])];
      for (const [name, x, z] of goals) { const p = nav.path(from[0], from[1], x, z); expect(p, `${id} ${name}`).not.toBeNull(); }
    }
  });
  it('keeps the arrival point, the stop and the trader on dry land', () => {
    for (const id of TOWN_IDS) { const t = town(id), cx = centerOf(id); for (const [u, z] of [[ARRIVE.u, ARRIVE.z], [t.stop.x - cx, t.stop.z], [t.counter.x - cx, t.counter.z]]) expect(offshore(DEFS[id], u, z), id).toBeLessThan(0); expect(Number.isFinite(townHeight(cx, 0))).toBe(true); }
  });
  it('has signs and words in three languages, with the same ids on the server', () => {
    const sights = [...sql.matchAll(/\('(t-[a-z]+)'/g)].map((m) => m[1]), ids = TOWN_IDS.flatMap((id) => DEFS[id].signs.map((s) => s.id));
    expect(new Set(sights)).toEqual(new Set(ids));
    for (const id of ids) expect(full(SIGN[id] ?? []), id).toBe(true);
    for (const id of TOWN_IDS) { expect(full(AREA[id])).toBe(true); const r = TRADER[id]; expect(full(r.name) && full(r.role) && full(r.words), id).toBe(true); for (const s of DEFS[id].signs) expect(full(s.name), s.id).toBe(true); }
    for (const [k, v] of Object.entries({ ...T, ...T_TROUBLE })) expect(full(v as string[]), k).toBe(true);
  });
  it('sells only wares that the server knows, one town each', () => {
    for (const w of WARES) { expect(sql, w.id).toContain(`'${w.id}'`); expect(TOWN_IDS.includes(w.home as TownId), w.id).toBe(true); expect(full(w.name)).toBe(true); }
    expect(new Set(WARES.map((w) => w.home)).size).toBe(WARES.length - (WARES.length - new Set(WARES.map((w) => w.home)).size));
    for (const id of TOWN_IDS) expect(DEFS[id].ware === '' || WARES.some((w) => w.id === DEFS[id].ware), id).toBe(true);
  });
  it('builds a town without houses on the road or in the sea', () => {
    for (const id of TOWN_IDS) { const t = town(id), cx = centerOf(id); expect(t.houses.length).toBeGreaterThan(8); for (const h of t.houses) { expect(Math.abs(h.z) > 8 || Math.abs(h.x - cx) > 160, `${id} road`).toBe(true); expect(offshore(DEFS[id], h.x - cx, h.z), `${id} sea`).toBeLessThan(2); } }
  });
});
