import { describe, expect, it } from 'vitest';
import sql9 from '../server/migrations/009_cars.sql?raw';
import sql15 from '../server/migrations/015_moto_food.sql?raw';
const sql = sql9 + sql15;
import { CX } from '../src/city/plan';
import { FOOD, FOOD_SPOTS, CASINO, CHECKPOINTS, CHECKPOINT_NAME, DEALER, Drive, PARKED, POLICE_BASE, Police, RELEASE, VEHICLES } from '../src/cars/cars';
import { K, K_KIND, K_TROUBLE } from '../src/i18n/casino';
import { C, C_KIND, C_TROUBLE } from '../src/i18n/cars';
import { CITY_AREA, Nav } from '../src/village/nav';
import { World } from '../src/world/world';
import { Cars, type Ctx } from '../src/cars/session';

const full = (l: readonly string[]) => l.length === 3 && l.every((x) => x.trim().length > 0);
const world = new World(), wide = new Nav(1.1, CITY_AREA);
describe('cars: client and server agree', () => {
  it('uses the prices, tanks and ranges of the server', () => {
    for (const [id, v] of Object.entries(VEHICLES)) expect(sql).toContain(`('${id}', ${v.price}, ${v.tank}, ${v.metres})`);
  });
  it('uses the checkpoints of the server (metres from the middle of Harnet Avenue)', () => {
    for (const [id, c] of Object.entries(CHECKPOINTS)) expect(sql).toContain(`('${id}',${c.x - CX},${c.z})`);
    expect(Object.keys(CHECKPOINT_NAME).sort()).toEqual(Object.keys(CHECKPOINTS).sort());
  });
  it('uses the food places of the server', () => { for (const [id, c] of Object.entries(FOOD_SPOTS)) expect(sql).toContain(`('${id}', ${c.x - CX}, ${c.z})`); });
  it('parks the cars that the server lists', () => {
    for (const k of PARKED) expect(sql).toContain(`('${k.id}','${k.vehicle}')`); expect(PARKED).toHaveLength(6);
  });
  it('has every word in three languages', () => {
    for (const v of [...Object.values(C), ...Object.values(C_TROUBLE), ...Object.values(C_KIND), ...Object.values(K), ...Object.values(K_KIND), ...Object.values(K_TROUBLE), ...Object.values(CHECKPOINT_NAME)]) expect(full(v)).toBe(true);
  });
});
describe('cars: places', () => {
  it('has room for a car at the stand, the kerb places, the police and the checkpoints', () => {
    const at = [['stand', DEALER], ['casino', CASINO], ['police', POLICE_BASE], ['release', RELEASE], ...PARKED.map((k) => [k.id, k] as const), ...Object.entries(CHECKPOINTS), ['food', FOOD], ...Object.entries(FOOD_SPOTS)] as [string, { x: number; z: number }][];
    for (const [n, p] of at) expect(wide.free(p.x, p.z), n).toBe(true);
  });
});
describe('cars: driving', () => {
  const run = (v: keyof typeof VEHICLES, secs: number, steer = 0) => { const d = new Drive(CX - 150, 0, Math.PI / 2, VEHICLES[v], '#fff'); for (let t = 0; t < secs; t += 1 / 60) d.step(1 / 60, 1, steer, false, world, 0); return d; };
  it('reaches a higher top speed with the family car than the city car, and neither beats its limit', () => {
    const a = run('city', 6), b = run('family', 8); expect(a.speed).toBeLessThanOrEqual(VEHICLES.city.top + 1e-6); expect(b.speed).toBeGreaterThan(a.speed); expect(a.speed).toBeGreaterThan(9);
  });
  it('turns to the right when the stick goes right, and does not turn standing still', () => {
    const d = new Drive(CX - 150, 0, Math.PI / 2, VEHICLES.city, '#fff'); for (let t = 0; t < 1; t += 1 / 60) d.step(1 / 60, 0, 1, false, world, 0); expect(d.h).toBeCloseTo(Math.PI / 2, 5);
    const e = run('city', 2, 1); expect(e.h).toBeLessThan(Math.PI / 2);
  });
  it('brakes to a stop and stops at empty tank (no throttle)', () => {
    const d = run('city', 3); for (let t = 0; t < 3; t += 1 / 60) d.step(1 / 60, 0, 0, true, world, 0); expect(d.speed).toBeLessThan(0.1);
    const f = new Drive(CX - 150, 0, Math.PI / 2, VEHICLES.city, '#fff'); for (let t = 0; t < 3; t += 1 / 60) f.step(1 / 60, 1, 0, false, world, 0, false); expect(f.speed).toBeLessThanOrEqual(0);
  });
  it('police are slower than the family car, so getting away is possible', () => {
    const q = new Police(CX - 180, 0, Math.PI / 2); expect(q.spec.top).toBeLessThan(VEHICLES.family.top); expect(q.spec.top).toBeGreaterThan(VEHICLES.city.top - 1);
  });
  it('police catch up with a player who stands still', () => {
    const q = new Police(CX - 190, 0, Math.PI / 2); let d = 999; for (let t = 0; t < 30; t += 1 / 60) d = q.chase(1 / 60, CX - 120, 0, world, 0); expect(d).toBeLessThan(6);
  });
  it('police find a player standing on a side street and one on the far side of the avenue', () => {
    for (const goal of [{ x: CX - 50, z: -45 }, { x: CX + 90, z: 40 }, { x: CX + 30, z: -6 }]) { const q = new Police(CX - 190, -3, Math.PI / 2); let best = 999; for (let t = 0; t < 40; t += 1 / 60) best = Math.min(best, q.chase(1 / 60, goal.x, goal.z, world, 0)); expect(best, `${goal.x},${goal.z}`).toBeLessThan(6); }
  });
  it('police drive round the blocks and do not get stuck between them', () => {
    for (const goal of [{ x: CX - 230, z: 126 }, { x: CX - 207, z: -7 }, { x: CX - 184, z: -83 }, { x: CX - 138, z: 126 }, { x: CX + 160, z: -78 }]) {
      const q = new Police(POLICE_BASE.x, POLICE_BASE.z + 3, Math.PI / 2); let best = 999; for (let t = 0; t < 70 && best > 5.2; t += 1 / 30) best = Math.min(best, q.chase(1 / 30, goal.x, goal.z, world, 0)); expect(best, `${goal.x - CX},${goal.z}`).toBeLessThan(5.2);
    }
  }, 30000);
  it('a police car is not pushed around by its own shape while the player drives, and it catches a car that stops', async () => {
    const w = new World(), p = { x: CX - 15, z: 0, y: 0, speed: 0 }, asked: string[] = [], now = 1e6, me = { cars: { garage: [{ id: 1, vehicle: 'city', fuel: 10, stolen: true }], wanted: now - 30000 } } as never;
    const ctx: Ctx = { world: w, p, place: (x, z) => { p.x = x; p.z = z; }, act: (a) => { asked.push(a); return Promise.resolve({ ok: { fine: 60 } }); }, say: () => {}, thud: () => {}, me, now }; const r = new Cars(); r.drive = new Drive(CX - 15, 0, Math.PI / 2, VEHICLES.city, '#fff'); r.car = { id: 1, vehicle: 'city', stolen: true }; r.fuel = 10;
    let fine = -1, jump = 0; for (let i = 0; i < 60 * 60 && fine < 0; i++) { w.moving = []; const before = r.police.map((q) => [q.x, q.z]); if (r.drive) r.driveStep(1 / 60, 0, 0, false, ctx); expect(w.moving).toHaveLength(0); r.watch(1 / 60, ctx, (f) => { fine = f; }); r.police.forEach((q, k) => { if (before[k]) jump = Math.max(jump, Math.hypot(q.x - before[k][0], q.z - before[k][1])); }); await Promise.resolve(); }
    expect(jump).toBeLessThan(0.6); expect(asked).toContain('arrest'); expect(fine).toBe(60);
  });
});
