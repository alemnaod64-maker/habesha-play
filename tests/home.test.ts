import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { makeCitizens } from '../src/city/people';
import { HOME_COLLIDERS, LOCKED, MORE, MY_BED, MY_DOOR, NEED, PIECES, POST, ROOM_IDS, SMALL_WALL, TRAY, TRAYS, WAKE, daysLeft, housed, steps, type HomeState } from '../src/city/home';
import { CITY_COUNTERS, CX, cityRoom, counterFront, roomOf, toLocal } from '../src/city/plan';
import { H, ROOM, STEP } from '../src/i18n/home';
import { TROUBLE } from '../src/i18n/economy';
import { NO_INTENT, Player } from '../src/player/player';
import type { Account } from '../src/server/economy';
import { TALK } from '../src/village/dialogue';
import { CITY_AREA, Nav } from '../src/village/nav';
import { place } from '../src/world/registry';
import { World } from '../src/world/world';

const sql = readFileSync('server/migrations/005_home.sql', 'utf8'), DAY = 86400000;
const state = (h: Partial<HomeState> = {}, level = 1) => ({ level, home: { lives: 'village', letter: false, given: 0, worked: 0, rested: false, moved: false, room: null, until: null, rooms: {}, residents: 0, ...h } }) as unknown as Account;
const walk = (me: Player, to: { x: number; z: number }, max = 12) => { for (let t = 0; t < max && Math.hypot(to.x - me.x, to.z - me.z) > 0.35; t += 1 / 60) me.step({ ...NO_INTENT, x: to.x - me.x, z: to.z - me.z }, 1 / 60); return Math.hypot(to.x - me.x, to.z - me.z); };
describe('a home in the city', () => {
  it('uses the same conditions, rooms and post as the server', () => { expect(sql).toContain(`play.given(who) < ${NEED.given}`); expect(sql).toContain(`play.level(p.xp) < ${NEED.level}`); expect(sql).toContain(`play.worked(who) < ${NEED.worked}`); for (const r of ROOM_IDS) expect(sql).toMatch(new RegExp(`\\('${r}',\\d+,\\d+\\)`)); expect(JSON.parse(/select '(\{"impero.*?\})'/.exec(sql)![1])).toEqual(POST); for (const t of Object.values(POST)) expect(TRAYS).toContain(t); });
  it('every letter has a name the player can learn in the game', () => { for (const k of Object.keys(POST)) expect(k in TALK || !!place(k), k).toBe(true); });
  it('every refusal of the server has words', () => { for (const [, code] of sql.matchAll(/stop\('(\w+)'\)/g)) if (code !== 'bad') expect(TROUBLE[code], code).toBeDefined(); });
  it('leads step by step', () => {
    const now = Date.now(), next = (a: Account) => steps(a, now).find((s) => !s.done)?.id; expect(next(state())).toBe('help'); expect(next(state({ given: 40 }))).toBe('level'); expect(next(state({ given: 40 }, 2))).toBe('letter'); expect(next(state({ letter: true }))).toBe('work'); expect(next(state({ letter: true, worked: 3 }))).toBe('rent'); expect(next(state({ letter: true, worked: 5, room: 'small', until: now - 5 }))).toBe('rent'); expect(next(state({ letter: true, worked: 5, room: 'small', until: now + DAY }))).toBe('move'); expect(next(state({ lives: 'asmara', letter: true, worked: 5, room: 'small', until: now + DAY }))).toBeUndefined();
    for (const s of steps(state(), now)) expect(place(s.mark), s.mark).toBeDefined(); expect(housed(state({ room: 'flat', until: now + 1 }).home, now)).toBe(true); expect(housed(undefined, now)).toBe(false); expect(daysLeft(state({ until: now - DAY }).home, now)).toBe(0);
  });
  it('pension and rooms face each other and can be reached on foot', () => { const nav = new Nav(0.3, CITY_AREA), a = roomOf('pension'), c = roomOf('home'); expect(Math.abs(a.x - c.x)).toBeLessThan(2); expect(Math.abs(a.z - c.z)).toBeLessThan(32); for (const p of [counterFront(CITY_COUNTERS.find((k) => k.shop === 'apension')!), place('myroom')!.at!, MY_BED, WAKE]) { const e = nav.path(CX + 30, 12, p.x, p.z)?.at(-1); expect(e && Math.hypot(e[0] - p.x, e[1] - p.z)).toBeLessThan(1); } });
  it('a locked door keeps people out, an open one lets them in and out', () => {
    const w = new World(), out = place('myroom')!.at!, me = new Player(w, { x: out.x, z: out.z, h: 0 }); w.moving = [LOCKED, SMALL_WALL]; expect(walk(me, WAKE, 6)).toBeGreaterThan(3); expect(cityRoom(me.x, me.z)?.room === 'home' && Math.hypot(me.x - MY_DOOR.x, me.z - MY_DOOR.z) > 1).toBe(false);
    w.moving = [SMALL_WALL]; const b = new Player(w, { x: out.x, z: out.z, h: 0 }); walk(b, { x: MY_DOOR.x, z: MY_DOOR.z }); walk(b, { x: MY_DOOR.x, z: MY_DOOR.z + (roomOf('home').z - MY_DOOR.z) * 0.35 }); expect(walk(b, WAKE)).toBeLessThan(0.5); expect(cityRoom(b.x, b.z)?.room).toBe('home'); walk(b, { x: MY_DOOR.x, z: MY_DOOR.z + (roomOf('home').z - MY_DOOR.z) * 0.35 }); walk(b, MY_DOOR); expect(walk(b, out)).toBeLessThan(0.5);
  });
  it('furniture stands inside, apart from each other, and leaves the player room', () => {
    const o = roomOf('home'), all = [...Object.values(PIECES), ...Object.values(MORE)]; for (const [r, f, hw, hd] of all) { expect(Math.abs(r) + hw).toBeLessThan(o.w / 2 - 0.2); expect(f + hd).toBeLessThan(o.d / 2 - 0.3); } for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { const [a, b, c, d] = all[i], [e, f, g, h] = all[j]; expect(Math.abs(a - e) > c + g || Math.abs(b - f) > d + h, `${i} ${j}`).toBe(true); }
    const l = toLocal(o, WAKE.x, WAKE.z); for (const [r, f, hw, hd] of all) expect(Math.abs(l.right - r) > hw + 0.35 || Math.abs(l.front - f) > hd + 0.35).toBe(true); expect(HOME_COLLIDERS.length).toBeGreaterThan(all.length); const me = new Player(new World(), WAKE); for (let i = 0; i < 60; i++) me.step(NO_INTENT, 1 / 60); expect(Math.hypot(me.x - WAKE.x, me.z - WAKE.z)).toBeLessThan(0.05);
  });
  it('Weyni stands at her desk during the day', () => { const v = makeCitizens(11).find((k) => k.who.id === 'weyni')!, c = CITY_COUNTERS.find((k) => k.shop === 'apension')!; expect(v.hidden).toBe(false); expect(Math.hypot(v.x - c.x, v.z - c.z)).toBeLessThan(1.5); });
  it('has every word in three languages', () => { for (const l of [...Object.values(H), ...Object.values(ROOM).flatMap((r) => [r.name, r.text]), ...Object.values(STEP), ...Object.values(TRAY)]) { expect(l).toHaveLength(3); expect(l[0]).toMatch(/[a-zA-Z]/); expect(l[1], l[0]).toMatch(/[\u1200-\u137f]/); expect(l[2], l[0]).toMatch(/[\u1200-\u137f]/); } });
});
