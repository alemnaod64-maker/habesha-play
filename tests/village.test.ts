import { describe, expect, it } from 'vitest';
import { NO_INTENT, Player } from '../src/player/player';
import { THING_TEXT, TALK } from '../src/village/dialogue';
import { Nav } from '../src/village/nav';
import { DOORS, SPOTS, STALLS, THINGS, atStall, doorCollider } from '../src/village/objects';
import { PEOPLE, placeAt } from '../src/village/people';
import { makeVillagers } from '../src/village/villager';
import { HOUSES, SPAWN, houseFloor, inHouse } from '../src/world/layout';
import { markSpot } from '../src/village/marks';
import { CITY_PEOPLE } from '../src/city/people';
import { World } from '../src/world/world';

const nav = new Nav(), DT = 1 / 60;
const follow = (p: Player, x: number, z: number, near = 0.7) => { const way = nav.path(p.x, p.z, x, z); if (!way) return false; for (const [a, b] of way) { let t = 0; while (Math.hypot(a - p.x, b - p.z) > 0.3 && t++ < 1500) p.step({ ...NO_INTENT, x: (a - p.x) * 2, z: (b - p.z) * 2, run: Math.hypot(a - p.x, b - p.z) > 2 }, DT); } return Math.hypot(x - p.x, z - p.z) < near; };
describe('villagers', () => {
  it('all have words in three languages and a full day', () => {
    expect([...PEOPLE, ...CITY_PEOPLE].map((p) => p.id).sort()).toEqual(Object.keys(TALK).sort());
    const lines = [...Object.values(TALK).flatMap((t) => [t.name, t.role, t.first, t.again, ...t.topics.flatMap((o) => [o.ask, o.answer])]), ...THINGS.flatMap((t) => [THING_TEXT[t].name, THING_TEXT[t].text])];
    for (const l of lines) { expect(l).toHaveLength(3); expect(l[0]).toMatch(/[a-z]/); expect(l[1], l[0]).toMatch(/[\u1200-\u137f]/); expect(l[2], l[0]).toMatch(/[\u1200-\u137f]/); }
    for (const p of PEOPLE) for (let i = 1; i < p.day.length; i++) expect(p.day[i][0]).toBeGreaterThan(p.day[i - 1][0]);
  });
  it('point only to places that exist', () => { for (const t of Object.values(TALK)) for (const o of t.topics as readonly { mark?: string }[]) if (o.mark) expect(markSpot(o.mark), o.mark).not.toBeNull(); });
  it('can walk between every two places of their day', () => { for (const p of PEOPLE) p.day.forEach(([, a], i) => { const b = p.day[(i + 1) % p.day.length][1]; expect(nav.path(a.x, a.z, b.x, b.z), `${p.id} ${i}`).not.toBeNull(); }); });
  it('keep their routine for a whole day without passing through walls', () => {
    const all = makeVillagers(7), away = { x: 300, z: 300, h: 0 }, w = new World(); let walked = 0;
    for (let t = 0; t < 32 * 60 * 20; t++) {
      const hour = (7 + (t / 20) * (24 / (32 * 60))) % 24;
      for (const v of all) { v.step(1 / 20, hour, nav, away); if (v.walking) { walked++; if (t % 10 === 0) { const r = w.resolve(v.x, v.z, v.y + 0.02, 1.7, 0.15); expect(Math.hypot(r.x - v.x, r.z - v.z), `${v.who.id} at ${v.x.toFixed(1)}, ${v.z.toFixed(1)}`).toBeLessThan(0.75); } } }
    }
    for (let t = 0; t < 3600; t++) for (const v of all) v.step(1 / 20, 8.4, nav, away);
    expect(walked).toBeGreaterThan(1000); for (const v of all) { const g = placeAt(v.who, 8.4); expect(Math.hypot(v.x - g.x, v.z - g.z)).toBeLessThan(0.2); }
  });
  it('wait for a player in the way, then continue', () => {
    const v = makeVillagers(6.5).find((q) => q.who.id === 'selam')!; for (let i = 0; i < 60; i++) v.step(DT, 8.7, nav, { x: 300, z: 0, h: 0 });
    const p = { x: v.x + Math.sin(v.h) * 0.7, z: v.z + Math.cos(v.h) * 0.7, h: 0 }, x = v.x, z = v.z; for (let i = 0; i < 60; i++) v.step(DT, 8.7, nav, p); expect(Math.hypot(v.x - x, v.z - z)).toBeLessThan(0.5); for (let i = 0; i < 400; i++) v.step(DT, 8.7, nav, p); expect(Math.hypot(v.x - x, v.z - z)).toBeGreaterThan(1.5);
  });
});
describe('houses and objects', () => {
  it('open houses can be entered on foot and left again', () => {
    for (const h of HOUSES.filter((k) => k.use)) { const p = new Player(new World(), SPAWN), mid = inHouse(h, 0, 0.6); expect(follow(p, mid.x, mid.z), h.use).toBe(true); expect(houseFloor(p.x, p.z)?.indoors).toBe(true); expect(follow(p, SPAWN.x, SPAWN.z)).toBe(true); }
  });
  it('closed doors stop the player', () => {
    const w = new World(), d = DOORS[0]; w.moving = [doorCollider(d)]; const from = inHouse(d.house, 0, d.house.d / 2 + 1.5), p = new Player(w, { ...from, h: 0 });
    for (let i = 0; i < 120; i++) p.step({ ...NO_INTENT, x: d.x - p.x, z: d.z - p.z, run: true }, DT); expect(houseFloor(p.x, p.z)?.indoors).toBe(false);
  });
  it('jumping indoors stays under the roof and on the floor', () => { const h = HOUSES.find((k) => k.use === 'store')!, m = inHouse(h, 0.5, 0.5), p = new Player(new World(), { ...m, h: 0 }), y = p.y; for (let i = 0; i < 300; i++) p.step({ ...NO_INTENT, jump: i % 50 === 0 }, DT); expect(Math.abs(p.y - y)).toBeLessThan(0.05); expect(Math.hypot(p.x - m.x, p.z - m.z)).toBeLessThan(0.05); });
  it('every object, villager and stall can be reached', () => {
    const p = new Player(new World(), SPAWN); for (const s of SPOTS) expect(follow(p, s.x, s.z, s.r), JSON.stringify(s.use)).toBe(true);
    for (const s of STALLS) { const f = atStall(s, 0, 1.2); expect(follow(p, f.x, f.z), s.goods).toBe(true); }
  });
  it('finds paths quickly enough for a phone', () => { const t = performance.now(); for (let i = 0; i < 20; i++) nav.path(24, 101, -68, -17); expect((performance.now() - t) / 20).toBeLessThan(60); });
});
