/**
 * Handay: throw a pebble up, pick others from the ground, catch it before it falls.
 * Sources: cp-pc.ca (Eritrea, usually seven pebbles, toss, pick up, catch) and allaboutethio.com ("Kelebosh / Handaie": an odd
 * number such as five or seven, and the winner finishes without dropping any). The final throw to the back of the hand is
 * described for the related Ethiopian game Teter (Link Ethiopia). No written Eritrean list of stages was found,
 * so the order of stages here is Habesha Play's own.
 */
import type { rng } from '../core/math';
import type { Level } from './record';

export type Fault = 'dropped' | 'few' | 'many' | null;
export interface Pebble { x: number; y: number; taken: boolean }
/** Pebbles to pick on each throw of a stage. Zero means all pebbles are thrown and only the catch counts. */
export function stagesFor(stones: 5 | 7): number[][] { return stones === 5 ? [[1, 1, 1, 1], [2, 2], [3, 1], [4], [0, 0]] : [[1, 1, 1, 1, 1, 1], [2, 2, 2], [3, 3], [4, 2], [6], [0, 0]]; }
export const OPEN = 0.7, CLOSE = 1.03;

export class Handay {
  readonly stages: number[][]; stage: [number, number] = [0, 0]; throwNo = 0; turn: 0 | 1 = 0; pebbles: Pebble[] = []; phase: 'ready' | 'air' | 'pause' | 'over' = 'ready'; t = 0; flight = 1.4; picked = 0; fault: Fault = null; winner: 0 | 1 | null = null; faults: [number, number] = [0, 0]; log: string[] = []; private wait = 0; private plan: { at: number[]; caught: number | null } | null = null;
  constructor(readonly stones: 5 | 7, readonly level: Level, private r: ReturnType<typeof rng>) { this.stages = stagesFor(stones); this.scatter(); }
  get need() { return this.stages[this.stage[this.turn]]?.[this.throwNo] ?? 0; }
  get progress() { return this.t / this.flight; }
  get canCatch() { return this.phase === 'air' && this.progress >= OPEN; }
  /** Later stages are thrown closer together, because more pebbles must be reached at once. */
  private scatter() {
    const n = this.stones - 1, wide = [1, 0.85, 0.7, 0.55, 0.42, 0.42][Math.min(5, this.stage[this.turn])]; this.pebbles = []; let tries = 0;
    while (this.pebbles.length < n) { const a = this.r() * 6.283, d = Math.sqrt(this.r()) * wide, p = { x: Math.sin(a) * d, y: Math.cos(a) * d * 0.72, taken: false }; if (this.pebbles.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 0.27) || ++tries > 300) this.pebbles.push(p); }
  }
  toss(): boolean {
    if (this.phase !== 'ready') return false; this.phase = 'air'; this.t = 0; this.picked = 0; this.fault = null; this.flight = (this.need === 0 ? 1.15 : 1.2 + this.need * 0.17) * [1.25, 1.08, 0.94][this.level];
    if (this.turn === 1) { const miss = this.r() < [0.27, 0.15, 0.07][this.level], n = this.need; this.plan = { at: Array.from({ length: n }, (_, i) => 0.14 + (i + 0.6) * (0.52 / Math.max(1, n))), caught: miss ? null : 0.8 + this.r() * 0.16 }; }
    return true;
  }
  pick(i: number): boolean { const p = this.pebbles[i]; if (this.phase !== 'air' || !p || p.taken || this.need === 0) return false; p.taken = true; if (++this.picked > this.need) this.end('many'); return true; }
  catch(): boolean { if (!this.canCatch) return false; if (this.picked < this.need) { this.end('few'); return false; } this.end(null); return true; }
  private end(f: Fault) {
    this.fault = f; this.phase = 'pause'; this.wait = f ? 1.3 : 0.45; this.log.push(`${this.turn}${this.stage[this.turn] + 1}${f ? f[0] : '+'}`);
    if (f) { this.faults[this.turn]++; return; }
    if (++this.throwNo >= this.stages[this.stage[this.turn]].length) { this.throwNo = 0; this.stage[this.turn]++; if (this.stage[this.turn] >= this.stages.length) { this.winner = this.turn; this.phase = 'over'; } else this.scatter(); }
  }
  step(dt: number) {
    if (this.phase === 'air') {
      this.t += dt; const p = this.plan;
      if (this.turn === 1 && p) { while (this.picked < this.need && p.at[this.picked] !== undefined && this.progress >= p.at[this.picked]) this.pick(this.pebbles.findIndex((q) => !q.taken)); if (p.caught !== null && this.progress >= p.caught && this.phase === 'air') this.catch(); }
      if (this.phase === 'air' && this.progress > CLOSE) this.end('dropped');
    } else if (this.phase === 'pause') {
      if ((this.wait -= dt) > 0) return;
      if (this.fault) { this.turn = this.turn ? 0 : 1; this.throwNo = 0; this.scatter(); this.fault = null; } this.phase = 'ready'; this.wait = 0.75;
    } else if (this.phase === 'ready' && this.turn === 1 && (this.wait -= dt) <= 0) this.toss();
  }
}
