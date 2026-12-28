import { describe, expect, it } from 'vitest';
import { NO_INTENT, Player, RADIUS, type Intent } from '../src/player/player';
import { ALLOWED, RUN, SPRINT, StateMachine, WALK, type PlayerState } from '../src/player/states';
import { BENCHES, DAERO, HOUSES, SPAWN, WALLS } from '../src/world/layout';
import { PLAY_HALF, height, slope } from '../src/world/terrain';
import { World } from '../src/world/world';
import { SETTLEMENT_COLLIDERS } from '../src/world/chunks';
import { pushOut } from '../src/world/colliders';
import { rng } from '../src/core/math';

const DT = 1 / 60;
const at = (x: number, z: number, h = 0) => new Player(new World(), { x, z, h });
const run = (p: Player, i: Partial<Intent>, seconds: number, each?: () => void) => {
  for (let t = 0; t < seconds; t += DT) { p.step({ ...NO_INTENT, ...i }, DT); each?.(); }
};
/** Overlap with anything solid at the player's height. */
const overlap = (p: Player) => {
  let worst = 0;
  for (const c of new World().collidersNear(p.x, p.z)) {
    if (c.roof || p.y >= c.top - 0.35) continue;
    const o = pushOut(c, p.x, p.z, RADIUS); if (o) worst = Math.max(worst, Math.hypot(...o));
  }
  return worst;
};

describe('movement', () => {
  it('walks, runs and sprints at the set speeds and in the asked direction', () => {
    for (const [i, v] of [[{}, WALK], [{ run: true }, RUN], [{ run: true, sprint: true }, SPRINT]] as const) {
      const p = at(0, 20); run(p, { x: 1, ...i }, 1.2);
      expect(p.speed).toBeCloseTo(v, 0); expect(p.x).toBeGreaterThan(1); expect(Math.abs(p.z - 20)).toBeLessThan(0.6);
    }
  });
  it('stops soon after the stick is released', () => { const p = at(0, 20); run(p, { x: 1, run: true }, 1); run(p, {}, 0.6); expect(p.speed).toBeLessThan(0.05); });
  it('covers the same ground at 30 and 120 updates per second', () => {
    const go = (dt: number) => { const p = at(0, 20); for (let t = 0; t < 2 - 1e-9; t += dt) p.step({ ...NO_INTENT, x: 1, run: true }, dt); return p.x; };
    expect(Math.abs(go(1 / 30) - go(1 / 120))).toBeLessThan(0.35);
  });
  it('jumps about one metre and lands', () => {
    const p = at(0, 20), y = p.y; let top = 0;
    p.step({ ...NO_INTENT, jump: true }, DT); run(p, {}, 1.5, () => (top = Math.max(top, p.y - y)));
    expect(top).toBeGreaterThan(0.85); expect(top).toBeLessThan(1.3); expect(p.grounded).toBe(true); expect(p.state).toBe('idle');
  });
  it('cannot jump twice in the air', () => { const p = at(0, 20), y = p.y; let top = 0; run(p, { jump: true }, 0.6, () => (top = Math.max(top, p.y - y))); expect(top).toBeLessThan(1.3); });
  it('uses stamina when sprinting and gets it back when resting', () => {
    const p = at(-10, 330); run(p, { x: 0.2, z: -1, run: true, sprint: true }, 5); const low = p.stamina;
    expect(low).toBeLessThan(0.7); run(p, {}, 3); expect(p.stamina).toBeGreaterThan(low);
  });
  it('follows the ground without sinking or floating', () => {
    const p = at(10, 60); let worst = 0;
    run(p, { x: 0.05, z: 1, run: true }, 25, () => { if (p.grounded) worst = Math.max(worst, height(p.x, p.z) - p.y); });
    expect(p.z).toBeGreaterThan(130); expect(worst).toBeLessThan(0.3);
  });
});

describe('collision', () => {
  it('does not walk or sprint through any house, from any side', () => {
    for (const h of HOUSES) for (let a = 0; a < 6; a++) {
      const k = (a / 6) * Math.PI * 2, d = 13, p = at(h.x + Math.sin(k) * d, h.z + Math.cos(k) * d);
      run(p, { x: -Math.sin(k), z: -Math.cos(k), run: true, sprint: true }, 2.5, () => {
        for (const o of SETTLEMENT_COLLIDERS) if (!o.roof && o.camera && Math.hypot(o.x - h.x, o.z - h.z) < 7) expect(pushOut(o, p.x, p.z, RADIUS - 0.05)).toBeNull();
      });
    }
  });
  it('stops at the great tree', () => { const p = at(0, 5); run(p, { z: -1, run: true }, 3); expect(Math.hypot(p.x, p.z)).toBeGreaterThan(DAERO.trunk + RADIUS - 0.02); });
  it('blocks low walls on foot but lets you jump onto them', () => {
    const w = WALLS[0], mx = (w.a[0] + w.b[0]) / 2, mz = (w.a[1] + w.b[1]) / 2, l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
    const nx = (w.b[1] - w.a[1]) / l, nz = -(w.b[0] - w.a[0]) / l, side = (p: Player) => (p.x - mx) * nx + (p.z - mz) * nz;
    const p = at(mx + nx * 3, mz + nz * 3); run(p, { x: -nx, z: -nz, run: true }, 2); expect(side(p)).toBeGreaterThan(0.4);
    const bench = BENCHES[0], q = at(bench.x + Math.sin(bench.rot) * 2, bench.z + Math.cos(bench.rot) * 2);
    run(q, { x: -Math.sin(bench.rot), z: -Math.cos(bench.rot) }, 0.35); let on = false;
    for (let t = 0; t < 1.2; t += DT) { q.step({ ...NO_INTENT, x: -Math.sin(bench.rot), z: -Math.cos(bench.rot), run: true, jump: t < 0.02 }, DT); if (q.grounded && q.y > height(q.x, q.z) + 0.3) on = true; }
    expect(on).toBe(true);
  });
  it('never ends up inside something during 12 minutes of random play', () => {
    const r = rng(5);
    for (let k = 0; k < 6; k++) {
      const p = at(SPAWN.x, SPAWN.z); let i: Intent = NO_INTENT, worst = 0;
      for (let t = 0; t < 120 * 60; t++) {
        if (t % 45 === 0) { const a = r() * 7; i = { x: Math.sin(a), z: Math.cos(a), run: r() > 0.4, sprint: r() > 0.7, jump: r() > 0.7 }; }
        p.step(i, DT); if (t % 10 === 0) worst = Math.max(worst, overlap(p));
        expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
      }
      expect(worst).toBeLessThan(0.12);
    }
  });
  it('keeps the player inside the world', () => { const p = at(PLAY_HALF - 3, 0); run(p, { x: 1, run: true, sprint: true }, 5); expect(p.x).toBeLessThanOrEqual(PLAY_HALF); });
  it('does not climb cliffs', () => {
    let tested = 0;
    for (let z = -400; z < 400; z += 7) for (const x of [-425, 425]) if (slope(x, z) > 1.8) {
      const e = 0.5, gx = height(x + e, z) - height(x - e, z), gz = height(x, z + e) - height(x, z - e), l = Math.hypot(gx, gz), p = at(x, z), y = p.y;
      p.step({ ...NO_INTENT, x: gx / l, z: gz / l, run: true }, DT); run(p, { x: gx / l, z: gz / l, run: true }, 0.4); expect(p.y - y).toBeLessThan(0.8); tested++;
    }
    expect(tested).toBeGreaterThan(3);
  });
  it('spawns in the open, and every bench can be left', () => {
    expect(overlap(at(SPAWN.x, SPAWN.z))).toBe(0);
    for (const b of BENCHES) { const p = at(b.x + Math.sin(b.rot), b.z + Math.cos(b.rot)); expect(p.sit(b)).toBe(true); run(p, {}, 1); expect(p.state).toBe('sit'); run(p, { x: Math.sin(b.rot), z: Math.cos(b.rot) }, 1); expect(p.bench).toBeNull(); expect(overlap(p)).toBeLessThan(0.02); }
  });
  it('lets you walk every road and reach every place', async () => {
    const { ROADS } = await import('../src/world/layout');
    for (const road of ROADS) {
      const p = at(road[0][0], road[0][1]);
      for (const [x, z] of road.slice(1)) {
        let t = 0; while (Math.hypot(x - p.x, z - p.z) > 1.5 && t++ < 60 * 60) p.step({ ...NO_INTENT, x: (x - p.x) / 5, z: (z - p.z) / 5, run: true }, DT);
        expect(Math.hypot(x - p.x, z - p.z), `road point ${x},${z}`).toBeLessThan(3);
      }
    }
  });
});

describe('state machine', () => {
  it('only makes allowed changes during random play', () => {
    const r = rng(9), p = at(0, 18); let last: PlayerState = p.state, i: Intent = NO_INTENT; const seen = new Set<string>();
    for (let t = 0; t < 60 * 90; t++) {
      if (t % 30 === 0) { const a = r() * 7, m = r() > 0.25 ? 1 : 0; i = { x: Math.sin(a) * m, z: Math.cos(a) * m, run: r() > 0.4, sprint: r() > 0.5, jump: r() > 0.7 }; }
      if (t % 500 === 499) p.sit(BENCHES[0]);
      p.step(i, DT); seen.add(p.state);
      if (p.state !== last) { expect(ALLOWED[last], `${last} to ${p.state}`).toContain(p.state); last = p.state; }
    }
    expect([...seen].sort()).toEqual(['fall', 'idle', 'jump', 'land', 'run', 'sit', 'sprint', 'walk']);
  });
  it('goes jump, fall, land, idle', () => {
    const p = at(0, 20), order: string[] = []; p.step({ ...NO_INTENT, jump: true }, DT);
    run(p, {}, 1.5, () => { if (order.at(-1) !== p.state) order.push(p.state); }); expect(order).toEqual(['jump', 'fall', 'land', 'idle']);
  });
  it('starts idle', () => expect(new StateMachine().state).toBe('idle'));
});
