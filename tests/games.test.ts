import { describe, expect, it } from 'vitest';
import { rng } from '../src/core/math';
import { count, chooseMove, moves, newDama, play, type Dama } from '../src/games/dama';
import { Football, GOALS, PITCH } from '../src/games/football';
import { chooseHole, holesOf, newGebeta, owner, result, sow, type Gebeta } from '../src/games/gebeta';
import { Handay, stagesFor } from '../src/games/handay';
import { cleanLog, cleanTallies, emptyTallies, record, type Level, type Match } from '../src/games/record';

const total = (s: Gebeta) => s.holes.reduce((a, b) => a + b, 0) + s.store[0] + s.store[1];
const at = (holes: number[], turn: 0 | 1 = 0): Gebeta => ({ holes, store: [0, 0], turn, quiet: 0, over: false });
describe('gebeta', () => {
  it('starts with 48 seeds and never loses one', () => { const r = rng(1); for (let g = 0; g < 150; g++) { let s = newGebeta((g % 2) as 0 | 1), n = 0; expect(total(s)).toBe(48); while (!s.over) { const h = holesOf(s, s.turn); s = sow(s, h[Math.floor(r() * h.length)]).next; expect(total(s)).toBe(48); expect(n++).toBeLessThan(600); } } });
  it('sows anticlockwise and ends in an empty hole', () => { const { next, steps } = sow(at([0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 1]), 3); expect(steps).toEqual([{ kind: 'lift', hole: 3 }, { kind: 'drop', hole: 4 }, { kind: 'drop', hole: 5 }]); expect(next.turn).toBe(1); });
  it('goes on from a filled hole', () => { const { next } = sow(at([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]), 0); expect(next.holes.slice(0, 5)).toEqual([0, 0, 1, 1, 0]); });
  it('gives a four made on the way to the owner of the row', () => { const { next } = sow(at([0, 0, 0, 0, 0, 3, 3, 0, 0, 0, 0, 5]), 5); expect(next.store).toEqual([0, 4]); });
  it('gives a four made with the last seed to the mover, even in the other row', () => { const { next, steps } = sow(at([0, 0, 0, 0, 0, 1, 3, 0, 0, 0, 0, 5]), 5); expect(next.store).toEqual([4, 0]); expect(steps.at(-1)).toEqual({ kind: 'take', hole: 6, by: 0 }); });
  it('gives the rest to the player who can still move', () => { const { next } = sow(at([2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 0); expect(next.over).toBe(true); expect(next.store[0]).toBe(2); });
  it('refuses moves from empty holes and from the other row', () => { expect(() => sow(newGebeta(), 7)).toThrow(); expect(() => sow(at([0, 4, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0]), 0)).toThrow(); expect(owner(6)).toBe(1); });
  it('stronger levels win more', () => { const r = rng(3), duel = (a: Level, b: Level) => { let w = 0; for (let g = 0; g < 40; g++) { let s = newGebeta((g % 2) as 0 | 1); while (!s.over) s = sow(s, chooseHole(s, s.turn ? b : a, r)).next; w += result(s) === 'win' ? 1 : result(s) === 'draw' ? 0.5 : 0; } return w / 40; }; expect(duel(1, 0)).toBeGreaterThan(0.6); expect(duel(2, 1)).toBeGreaterThan(0.6); });
});
const put = (p: Record<number, number>, turn: 1 | -1 = 1): Dama => { const board = new Int8Array(64); for (const k in p) board[+k] = p[k]; return { board, turn, quiet: 0, over: 0 }; };
describe('dama', () => {
  it('starts with twelve pieces each and seven moves', () => { const s = newDama(); expect([count(s, 1), count(s, -1)]).toEqual([12, 12]); expect(moves(s)).toHaveLength(7); });
  it('must capture when it can, and finishes the chain', () => { const s = put({ 42: 1, 33: -1, 19: -1, 62: 1, 5: -1 }); const m = moves(s); expect(m.every((k) => k.taken.length)).toBe(true); expect(Math.max(...m.map((k) => k.taken.length))).toBe(1); const c = put({ 42: 1, 35: -1, 21: -1, 5: -1 }); const n = moves(c); expect(n).toEqual([{ path: [42, 28, 14], taken: [35, 21] }]); expect(count(play(c, n[0]), -1)).toBe(1); });
  it('lets men capture backwards but not move backwards', () => { const s = put({ 28: 1, 37: -1, 1: -1 }); expect(moves(s)).toEqual([{ path: [28, 46], taken: [37] }]); expect(moves(put({ 28: 1, 1: -1 })).every((m) => m.path[1] < 28)).toBe(true); });
  it('crowns on the last row, and kings fly', () => { const s = play(put({ 10: 1, 62: -1, 30: -1 }), { path: [10, 1], taken: [] }); expect(s.board[1]).toBe(2); const k = put({ 56: 2, 7: 0, 28: -1, 5: -1 }); const m = moves(k); expect(m.some((q) => q.path[1] === 21 && q.taken[0] === 28)).toBe(true); });
  it('ends when a side cannot move or after a long quiet time', () => { expect(play(put({ 28: 1, 19: -1 }), moves(put({ 28: 1, 19: -1 }))[0]).over).toBe(1); let s = put({ 56: 2, 1: -2 }); let n = 0; while (!s.over && n++ < 200) { const m = moves(s); s = play(s, m.find((q) => !q.taken.length) ?? m[0]); } expect(s.over).not.toBe(0); });
  it('always finishes with legal boards', () => { const r = rng(5); for (let g = 0; g < 60; g++) { let s = newDama(), n = 0; while (!s.over) { const m = moves(s); s = play(s, m[Math.floor(r() * m.length)]); for (let i = 0; i < 64; i++) if (s.board[i]) expect(((i >> 3) + (i & 7)) % 2).toBe(1); expect(n++).toBeLessThan(500); } } });
  it('stronger levels win more', () => { const r = rng(9), duel = (a: Level, b: Level) => { let w = 0; for (let g = 0; g < 10; g++) { let s = newDama(), n = 0; while (!s.over && n++ < 160) s = play(s, chooseMove(s, s.turn === (g % 2 ? -1 : 1) ? a : b, r, undefined, 40)); const mine = g % 2 ? -1 : 1; const end = s.over as Dama['over']; w += end === mine ? 1 : end === -mine ? 0 : 0.5; } return w / 10; }; expect(duel(1, 0)).toBeGreaterThan(0.6); expect(duel(2, 0)).toBeGreaterThan(0.75); });
});
describe('handay', () => {
  const turn = (g: Handay, good = true) => { expect(g.toss()).toBe(true); const n = g.need; for (let i = 0; i < n; i++) g.pick(g.pebbles.findIndex((p) => !p.taken)); while (g.phase === 'air' && g.progress < 0.85) g.step(0.02); if (good) g.catch(); else while (g.phase === 'air') g.step(0.02); };
  it('uses every pebble but the thrown one in each stage', () => { for (const s of [5, 7] as const) for (const st of stagesFor(s).slice(0, -1)) expect(st.reduce((a, b) => a + b)).toBe(s - 1); });
  it('is won by finishing all stages', () => { const g = new Handay(7, 1, rng(2)); let n = 0; while (g.phase !== 'over' && n++ < 80) { turn(g); while (g.phase === 'pause') g.step(0.05); } expect(g.winner).toBe(0); expect(g.stage[0]).toBe(6); });
  it('passes the turn after a drop, too few or too many, and keeps the stage', () => { for (const how of ['dropped', 'few', 'many'] as const) { const g = new Handay(5, 0, rng(4)); if (how === 'dropped') turn(g, false); else { g.toss(); if (how === 'many') { g.pick(0); g.pick(1); } else { while (!g.canCatch) g.step(0.02); g.catch(); } } expect(g.fault).toBe(how); for (let i = 0; i < 60 && g.turn === 0; i++) g.step(0.05); expect(g.turn).toBe(1); expect(g.stage[0]).toBe(0); } });
  it('has opponents that get better with each level', () => { const faults = ([0, 1, 2] as Level[]).map((l) => { const g = new Handay(7, l, rng(6)); let n = 0; g.turn = 1; while (g.phase !== 'over' && n++ < 60000) { g.step(0.05); if ((g.turn as number) === 0 && g.phase === 'ready') turn(g, false); } expect(g.winner).toBe(1); return g.faults[1]; }); expect(faults[0]).toBeGreaterThanOrEqual(faults[2]); });
});
describe('football', () => {
  /** A simple player: runs to the ball and shoots towards the goal. */
  const match = (level: Level, seed: number, bot: 'good' | 'still') => { const f = new Football(level, rng(seed)); let x = -1.2, z = 0, h = 1.57, t = 0; const dt = 1 / 60; while (f.phase !== 'over' && t < 60 * 400) { const b = f.ball, d = Math.hypot(b.x - x, b.z - z); let speed = 0; if (f.phase === 'ready') { x = f.me.x; z = f.me.z; } else if (bot === 'good') { const near = d < 0.7, tx = near ? PITCH.half : b.x - 0.3, tz = near ? 0 : b.z; h = Math.atan2(tx - x, tz - z); speed = 4.8; x += Math.sin(h) * speed * dt; z += Math.cos(h) * speed * dt; } f.step({ x, z, h, speed, shoot: bot === 'good' && b.x > 6, pass: false }, dt); t++; for (const v of [b.x, b.y, b.z, b.vx, b.vz]) expect(Number.isFinite(v)).toBe(true); expect(Math.abs(b.x)).toBeLessThan(PITCH.half + 4); expect(Math.abs(b.z)).toBeLessThan(PITCH.side + 3); } expect(f.phase).toBe('over'); expect(Math.max(...f.score)).toBeLessThanOrEqual(GOALS); return f; };
  it('always finishes, with goals', () => { let goals = 0; for (let s = 0; s < 12; s++) { const f = match((s % 3) as Level, s + 1, 'good'); goals += f.score[0] + f.score[1]; expect(f.log).toHaveLength(f.score[0] + f.score[1]); } expect(goals).toBeGreaterThan(12); });
  it('is easier to win at low levels', () => { const pts = (l: Level) => { let p = 0; for (let s = 0; s < 14; s++) { const f = match(l, s * 7 + 3, 'good'); p += f.score[0] - f.score[1]; } return p; }; const [easy, hard] = [pts(0), pts(2)]; expect(easy).toBeGreaterThan(hard + 6); });
  it('punishes standing still at the high level', () => { let lost = 0; for (let s = 0; s < 6; s++) if (match(2, s + 40, 'still').outcome === 'loss') lost++; expect(lost).toBeGreaterThanOrEqual(4); });
});
describe('results', () => {
  const m = (o: Match['outcome'], level: Level = 1): Match => ({ game: 'dama', level, outcome: o, score: [5, 0], seed: 1, moves: 'a3b4', seconds: 9, at: 5 });
  it('counts wins, draws and streaks', () => { let t = emptyTallies(), log: Match[] = []; for (const o of ['win', 'win', 'draw', 'win', 'loss'] as const) ({ tallies: t, log } = record(t, log, m(o))); expect(t.dama).toEqual({ played: 5, won: 3, drawn: 1, streak: 0, best: 2, levels: [0, 3, 0] }); expect(log).toHaveLength(5); expect(t.gebeta.played).toBe(0); });
  it('keeps only the latest matches and repairs damaged data', () => { let t = emptyTallies(), log: Match[] = []; for (let i = 0; i < 60; i++) ({ tallies: t, log } = record(t, log, m('win'))); expect(log).toHaveLength(40); expect(cleanTallies({ dama: { played: 2, won: 9, best: 50, levels: 'x' } }).dama).toMatchObject({ played: 2, won: 2, best: 2, levels: [0, 0, 0] }); expect(cleanLog([{ game: 'chess' }, null, m('win')])).toHaveLength(1); });
});
