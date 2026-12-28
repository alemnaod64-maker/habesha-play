import { describe, expect, it } from 'vitest';
import { ANIMALS, Animal, BREEDS, LOOSE, makeAnimals, practice, profile, type Reins } from '../src/animals/animal';
import { rng } from '../src/core/math';
import { cleanBindings, DEFAULT_KEYS } from '../src/input/bindings';
import { Nav } from '../src/village/nav';
import { FENCE } from '../src/village/objects';
import { pushOut } from '../src/world/colliders';
import { HOUSES, YARD, houseFloor } from '../src/world/layout';
import { height } from '../src/world/terrain';
import { World } from '../src/world/world';

const DT = 1 / 60, w = () => new World();
const make = (id: 'bula' | 'kokeb', x: number, z: number, h: number) => { const a = new Animal(profile(id)); a.x = x; a.z = z; a.h = h; a.y = height(x, z); a.mounted = true; return a; };
const ride = (a: Animal, r: Partial<Reins>, s: number, world = w(), each?: () => void) => { for (let t = 0; t < s; t += DT) { a.step({ ...LOOSE, ...r }, DT, world); each?.(); } };
describe('riding', () => {
  it('donkey and horse walk, trot and gallop at their own pace', () => {
    for (const id of ['bula', 'kokeb'] as const) { const b = BREEDS[profile(id).kind]; for (const [r, v, g] of [[{}, b.walk, 'walk'], [{ fast: true }, b.trot, 'trot'], [{ gallop: true }, b.gallop, 'gallop']] as const) { const a = make(id, 6, 58, 0); ride(a, { z: 1, ...r }, 4.4); expect(a.speed / v).toBeGreaterThan(0.85); expect(a.gait).toBe(g); } }
  });
  it('does not behave like a car or a person: it needs time to start, stop and turn', () => {
    const a = make('kokeb', 6, 58, 0); ride(a, { z: 1, gallop: true }, 0.5); expect(a.speed).toBeLessThan(2); ride(a, { z: 1, gallop: true }, 4); const z = a.z, v = a.speed; ride(a, {}, 0.3); expect(a.speed).toBeGreaterThan(v * 0.6); ride(a, {}, 3); expect(a.speed).toBe(0); expect(a.z - z).toBeGreaterThan(4);
    const t = make('kokeb', 6, 58, 0); ride(t, { z: 1, gallop: true }, 3.5); ride(t, { x: 1, gallop: true }, 0.3); expect(Math.abs(t.h)).toBeLessThan(0.7);
  });
  it('never moves sideways', () => { const a = make('bula', 6, 60, 0); let px = a.x, pz = a.z; ride(a, { x: 1, z: 0.3, fast: true }, 3, w(), () => { const dx = a.x - px, dz = a.z - pz, l = Math.hypot(dx, dz); if (l > 0.005) expect((dx * Math.sin(a.h) + dz * Math.cos(a.h)) / l).toBeGreaterThan(0.95); px = a.x; pz = a.z; }); });
  it('horses jump the yard fence at speed, donkeys do not jump', () => {
    const cross = (id: 'bula' | 'kokeb') => { const a = make(id, YARD.x1 + 14, 60, -Math.PI / 2), world = w(); for (let t = 0; t < 5; t += DT) a.step({ ...LOOSE, x: -1, gallop: true, jump: a.x < YARD.x1 + 2.6 && a.x > YARD.x1 + 1.4 }, DT, world); return a.x; };
    expect(cross('kokeb')).toBeLessThan(YARD.x1 - 1); expect(cross('bula')).toBeGreaterThan(YARD.x1);
  });
  it('gets tired from galloping and recovers at rest', () => { const a = make('bula', 6, 58, 0); let worst = 1; ride(a, { z: 1, gallop: true }, 18, w(), () => { worst = Math.min(worst, a.state.stamina); }); expect(worst).toBeLessThan(0.1); expect(a.tired || a.state.stamina < 0.4).toBe(true); a.speed = 0; ride(a, {}, 8); expect(a.state.stamina).toBeGreaterThan(0.45); });
  it('stays out of houses and solid things during 10 minutes of random riding', () => {
    const r = rng(8); for (const id of ['bula', 'kokeb'] as const) { const a = make(id, 6, 24, 0), world = w(); let i: Reins = LOOSE, worst = 0, stuck = 0;
      for (let t = 0; t < 300 * 60; t++) { if (t % 60 === 0) { const k = r() * 7; i = { x: Math.sin(k), z: Math.cos(k), fast: r() > 0.4, gallop: r() > 0.7, jump: r() > 0.8 }; } a.step(i, DT, world); if (t % 12 === 0 && a.grounded) { let deep = 0; for (const c of world.collidersNear(a.x, a.z)) if (!c.roof && a.y < c.top - 0.35) { const o = pushOut(c, a.x, a.z, 0.2); if (o) deep = Math.max(deep, Math.hypot(...o)); } stuck = deep > 0.15 ? stuck + 0.2 : 0; worst = Math.max(worst, stuck); expect(houseFloor(a.x, a.z)).toBeNull(); } expect(Number.isFinite(a.x + a.y + a.z + a.h)).toBe(true); }
      expect(worst, 'seconds inside something after a landing').toBeLessThan(1); }
  });
  it('can leave the yard through the gate and always finds a place to get off', () => {
    const world = w(), a = make('bula', 70, 57.5, -Math.PI / 2); ride(a, { x: -1 }, 12, world); expect(a.x).toBeLessThan(YARD.x0 - 1);
    for (const k of ANIMALS) { const q = new Animal(k), p = q.beside(world), z = world.resolve(p.x, p.z, height(p.x, p.z), 1.75, 0.32); expect(z.hit).toBe(false); }
  });
});
describe('care and trust', () => {
  it('feeding, water and brushing help only when they are needed', () => { const a = new Animal(profile('bula')), t = a.state.trust; expect(a.feed()).toBe(true); expect(a.drink()).toBe(true); expect(a.brush()).toBe(true); expect(a.state.trust).toBeGreaterThan(t); expect(a.brush()).toBe(false); expect(a.drink()).toBe(false); a.feed(); expect(a.feed()).toBe(false); const u = a.state.trust; for (let i = 0; i < 50; i++) { a.feed(); a.brush(); a.drink(); } expect(a.state.trust).toBe(u); });
  it('neglect weakens an animal but never kills it, and care brings it back', () => { const a = new Animal(profile('kokeb')), world = w(); for (let i = 0; i < 32 * 60 * 5; i++) a.idle(1, world, { x: 0, z: 0 }); expect(a.willing).toBe(false); expect(a.state.health).toBeGreaterThanOrEqual(0.15); a.mounted = true; a.x = 6; a.z = 58; a.h = 0; ride(a, { z: 1, gallop: true }, 4); expect(a.speed).toBeLessThan(BREEDS.horse.trot * 0.6); for (let i = 0; i < 40; i++) { a.feed(); a.drink(); a.brush(); for (let k = 0; k < 60; k++) a.idle(1, world, { x: 0, z: 0 }); } expect(a.willing).toBe(true); expect(a.state.health).toBeGreaterThan(0.7); });
  it('more trust means better control', () => { const go = (t: number) => { const a = make('kokeb', 6, 58, 0); a.state.trust = t; for (let k = 0; k < 22; k++) { a.state.trust = t; a.step({ ...LOOSE, x: 1, fast: true }, DT, w()); } return a.h; }; expect(go(1)).toBeGreaterThan(go(0) * 1.15); });
  it('resting animals stay where they are, even when others are close', () => { const all = makeAnimals(), world = w(); world.moving = all.flatMap((a) => a.colliders()); for (let t = 0; t < 1200; t++) for (const a of all) a.idle(DT, world, { x: 0, z: 0 }); for (const a of all) expect(Math.hypot(a.x - a.who.home.x, a.z - a.who.home.z)).toBe(0); });
  it('counts practice on donkeys only', () => { const all = makeAnimals(); all[0].state.ridden = 120; all[2].state.ridden = 900; expect(practice(all)).toBe(120); });
  it('comes when called', () => { const nav = new Nav(0.6), world = w(), a = new Animal(profile('bula')), at = { x: 40, z: 44 }; expect(a.call(nav, at)).toBe(true); for (let t = 0; t < 60 * 60 && a.coming; t++) a.idle(DT, world, at); expect(Math.hypot(a.x - at.x, a.z - at.z)).toBeLessThan(3.2); });
  it('the yard is closed except for the gate', () => { const open = FENCE.reduce((l, f) => l + Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), 0); expect(2 * (YARD.x1 - YARD.x0 + YARD.z1 - YARD.z0) - open).toBeCloseTo(3.8, 1); expect(HOUSES.every((h) => h.x < YARD.x0 - 5 || h.z < YARD.z0 - 5)).toBe(true); });
  it('old key settings keep working with the new care key', () => { const old = { ...DEFAULT_KEYS, jump: 'KeyC' } as Record<string, string>; delete old.care; const k = cleanBindings(old); expect(k.jump).toBe('KeyC'); expect(k.care).toBe('KeyF'); });
});
