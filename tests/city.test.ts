import { describe, expect, it } from 'vitest';
import { CITY_PEOPLE, STROLL, Walker, makeCitizens } from '../src/city/people';
import { BUILDINGS, BUSES, CITY_ARRIVE, CITY_BENCHES, CITY_COLLIDERS, CITY_COUNTERS, CITY_STOP, CX, EDGE, KERB, LAND, MARKET_STALLS, PALMS, cityRoom, counterFront, isCity, onRoad, roomOf, within } from '../src/city/plan';
import { CITY_SPOTS } from '../src/city/spots';
import { SIZE, makeTraffic } from '../src/city/traffic';
import { NO_INTENT, Player } from '../src/player/player';
import { parseSave, newGame } from '../src/save/save';
import { markSpot } from '../src/village/marks';
import { CITY_AREA, Nav } from '../src/village/nav';
import { BUS_ARRIVE, BUS_STOP } from '../src/village/objects';
import { reach } from '../src/world/colliders';
import { PLACES, lineage, locationAt } from '../src/world/registry';
import { height } from '../src/world/terrain';
import { World } from '../src/world/world';

const nav = new Nav(0.3, CITY_AREA), at = (x: number, z: number) => new Player(new World(), { x, z, h: 0 });
const go = (p: Player, x: number, z: number, near = 0.8) => { const way = nav.path(p.x, p.z, x, z); if (!way) return false; for (const [a, b] of way) { let t = 0; while (Math.hypot(a - p.x, b - p.z) > 0.35 && t++ < 1600) p.step({ ...NO_INTENT, x: (a - p.x) / 2, z: (b - p.z) / 2, run: true }, 1 / 60); } return Math.hypot(p.x - x, p.z - z) < near; };
describe('Asmara', () => {
  it('keeps the real order of the landmarks', () => {
    const p = (id: string) => PLACES.find((q) => q.id === id)!.at!; expect(p('citymarket').z).toBeLessThan(p('cathedral').z); expect(p('mosque').x).toBeGreaterThan(p('citymarket').x); expect(p('mariam').x).toBeGreaterThan(p('mosque').x); expect(p('tagliero').x).toBeLessThan(p('opera').x); expect(p('tagliero').z).toBeGreaterThan(60); expect(p('square').x).toBeGreaterThan(p('impero').x); expect(p('impero').x).toBeGreaterThan(p('cathedral').x);
    for (const q of PLACES.filter((k) => k.parent === 'asmara-centre' && k.geo)) for (const o of PLACES.filter((k) => k.parent === 'asmara-centre' && k.geo)) if (Math.abs(q.geo!.lon - o.geo!.lon) > 0.0004) expect(Math.sign(q.at!.x - o.at!.x)).toBe(Math.sign(q.geo!.lon - o.geo!.lon));
    expect(lineage('impero').map((q) => q.kind)).toEqual(['country', 'zoba', 'city', 'district', 'location']); for (const id of ['bar', 'kitchen', 'grocer', 'station', 'jobcentre', 'pension', 'myroom', 'myshop']) expect(PLACES.find((q) => q.id === id)!.reality).toBe('fictional');
  });
  it('has no building on a road or inside another one', () => {
    for (const b of BUILDINGS) { for (const r of [-0.49, 0, 0.49]) for (const f of [-0.49, 0.49]) { const p = within(b, r * b.w, f * b.d); expect(onRoad(p.x - CX, p.z), `${b.x - CX},${b.z}`).toBeNull(); } for (const o of BUILDINGS) if (o !== b && Math.hypot(o.x - b.x, o.z - b.z) < 14) { const turned = Math.abs(Math.sin(o.rot - b.rot)) > 0.5, side = Math.abs(Math.sin(b.rot)) > 0.5, w = (q: typeof b, s: boolean) => (s ? q.d : q.w), gx = (w(b, side) + w(o, side !== turned)) / 2 - Math.abs(o.x - b.x), gz = (w(b, !side) + w(o, side === turned)) / 2 - Math.abs(o.z - b.z); expect(Math.min(gx, gz)).toBeLessThan(0.05); } }
    for (const p of PALMS) expect(onRoad(p.x - CX, p.z)).toBeNull();
  });
  it('can be explored on foot: every shop, room, sign, bench street and stop', () => {
    const p = at(CITY_ARRIVE.x, CITY_ARRIVE.z); expect(p.y).toBeCloseTo(KERB, 1);
    for (const s of CITY_SPOTS) expect(go(p, s.x, s.z, s.r), JSON.stringify(s.use)).toBe(true); for (const c of CITY_COUNTERS) { const f = counterFront(c); expect(go(p, f.x, f.z), c.shop).toBe(true); } expect(go(p, CITY_STOP.x, CITY_STOP.z, 3)).toBe(true);
    for (const r of ['bar', 'grocer', 'kitchen', 'office', 'pension', 'home', 'shop'] as const) { const m = within(roomOf(r), 0, 1); expect(go(p, m.x, m.z), r).toBe(true); expect(cityRoom(p.x, p.z)?.room).toBe(r); expect(go(p, CX + 30, 12)).toBe(true); expect(cityRoom(p.x, p.z)).toBeNull(); }
    for (const q of PLACES.filter((k) => k.parent === 'asmara-centre')) { expect(go(p, q.at!.x, q.at!.z, q.at!.radius), q.id).toBe(true); expect(markSpot(q.id)).not.toBeNull(); }
  });
  it('has streets lower than the pavement, and the player steps up without a jump', () => { expect(height(CX, 0)).toBe(0); expect(height(CX + 30, 12)).toBe(KERB); const p = at(CX + 30, 4); for (let i = 0; i < 200; i++) p.step({ ...NO_INTENT, z: 1 }, 1 / 60); expect(p.z).toBeGreaterThan(9); expect(p.y).toBeCloseTo(KERB, 1); });
  it('keeps the player inside the city and out of walls', () => { for (const [x, z, ix, iz] of [[EDGE.x0 + 2, 0, -1, 0], [EDGE.x1 - 2, 60, 1, 0], [0, EDGE.z0 + 2, 0, -1], [0, EDGE.z1 - 2, 0, 1]]) { const p = at(CX + x, z); for (let i = 0; i < 240; i++) p.step({ ...NO_INTENT, x: ix, z: iz, run: true, sprint: true }, 1 / 60); expect(p.x - CX).toBeGreaterThanOrEqual(EDGE.x0); expect(p.x - CX).toBeLessThanOrEqual(EDGE.x1); expect(p.z).toBeGreaterThanOrEqual(EDGE.z0); expect(p.z).toBeLessThanOrEqual(EDGE.z1); } const c = LAND.cathedral, p = at(c.x, -10); for (let i = 0; i < 400; i++) p.step({ ...NO_INTENT, z: -1, run: true }, 1 / 60); expect(p.z).toBeGreaterThan(c.z + c.d / 2); });
  it('named citizens can walk between all places of their day', () => { for (const c of CITY_PEOPLE) c.day.forEach(([, a], i) => { const b = c.day[(i + 1) % c.day.length][1]; expect(nav.path(a.x, a.z, b.x, b.z), `${c.id} ${i}`).not.toBeNull(); }); for (const s of STROLL) { expect(nav.free(s.x, s.z), `${s.x - CX},${s.z}`).toBe(true); expect(onRoad(s.x - CX, s.z)).toBeNull(); } });
  it('citizens stroll for an hour without walking through walls, more of them in the evening', () => {
    const all = makeCitizens(12), far = { x: CX - 250, z: 150, h: 0 }, solid = CITY_COLLIDERS.filter((c) => c.camera && !c.roof); let moved = 0; expect(new Set(all.map((v) => v.who.id)).size).toBe(all.length);
    for (let t = 0; t < 12000; t++) { for (const v of all) { const x = v.x, z = v.z; v.step(1 / 10, 12 + t / 9000, nav, far); moved += Math.hypot(v.x - x, v.z - z); } if (t % 60 === 0) for (const v of all) if (v.state !== 'sit') for (const c of solid) if (Math.hypot(c.x - v.x, c.z - v.z) < reach(c) + 1) { const w = new World(); const r = w.resolve(v.x, v.z, v.y + 0.02, 1.7, 0.12); expect(Math.hypot(r.x - v.x, r.z - v.z), `${v.who.id} ${(v.x - CX).toFixed(1)},${v.z.toFixed(1)}`).toBeLessThan(0.4); break; } } expect(moved).toBeGreaterThan(3000);
    const count = (h: number) => all.filter((v) => { v.step(1 / 60, h, nav, far); return v instanceof Walker && !v.hidden; }).length; expect(count(18)).toBeGreaterThan(count(12)); expect(count(2)).toBeLessThan(count(12));
  });
  it('traffic stays on the roads, keeps moving and never drives into another vehicle', () => {
    const cars = makeTraffic(), way = cars.map(() => 0); for (let t = 0; t < 60 * 60 * 8; t++) { cars.forEach((c, i) => { const r = c.roll; c.step(1 / 60, cars, []); way[i] += c.roll - r; }); if (t % 15 === 0) for (const c of cars) { expect(onRoad(c.x - CX, c.z), `${c.kind} ${(c.x - CX).toFixed(1)},${c.z.toFixed(1)}`).not.toBeNull(); for (const o of cars) if (o !== c) expect(Math.hypot(o.x - c.x, o.z - c.z)).toBeGreaterThan(1.5); } } for (const w of way) expect(w).toBeGreaterThan(600);
  });
  it('vehicles stop for somebody who walks onto the road', () => { for (let i = 0; i < 7; i++) { const cars = makeTraffic(); for (let t = 0; t < 240; t++) for (const c of cars) c.step(1 / 60, cars, []); const c = cars[i], d = SIZE[c.kind].half + 7, me = { x: c.x + Math.sin(c.h) * d, z: c.z + Math.cos(c.h) * d }; for (let t = 0; t < 600; t++) { for (const k of cars) k.step(1 / 60, cars, [me]); const dx = me.x - c.x, dz = me.z - c.z, f = dx * Math.sin(c.h) + dz * Math.cos(c.h), s = Math.abs(dx * Math.cos(c.h) - dz * Math.sin(c.h)); expect(Math.abs(f) < SIZE[c.kind].half && s < SIZE[c.kind].wide, `${c.kind} ${i}`).toBe(false); } } });
  it('saves and restores a place in the city', () => { const s = { ...newGame(), position: { x: CX + 40, z: 12, h: 1 } }; expect(parseSave(JSON.stringify(s))!.position).toEqual(s.position); expect(parseSave(JSON.stringify({ ...s, position: { x: CX + 400, z: 9999, h: 0 } }))!.position.x).toBe(CX + EDGE.x1); expect(parseSave(JSON.stringify({ ...s, version: 5, position: { x: 4, z: 19, h: 0 } }))!.position.x).toBe(4); });
  it('the bus stops are open ground on both sides', () => { for (const s of [BUS_STOP, BUS_ARRIVE, CITY_STOP, CITY_ARRIVE]) { const p = at(s.x, s.z), r = new World().resolve(s.x, s.z, p.y, 1.7, 0.3); expect(Math.hypot(r.x - s.x, r.z - s.z)).toBeLessThan(0.3); } expect(isCity(BUS_STOP.x)).toBe(false); expect(isCity(CITY_STOP.x)).toBe(true); expect(BUSES).toHaveLength(2); expect(MARKET_STALLS.length).toBeGreaterThan(5); expect(CITY_BENCHES.length).toBe(13); expect(locationAt(CITY_ARRIVE.x, CITY_ARRIVE.z)?.id).toBe('station'); });
});
