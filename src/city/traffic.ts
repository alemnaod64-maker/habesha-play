/** Cars and a bus that drive round the blocks on the right-hand side. They stop for people and for each other. */
import { clamp, damp, turnTo } from '../core/math';
import type { Collider } from '../world/colliders';
import { CX, STREETS } from './plan';

export type Kind = 'car' | 'taxi' | 'bus' | 'moto';
const X = STREETS.filter((s) => s.along === 'z'), Z = STREETS.filter((s) => s.along === 'x');
/** Middle and size of every crossing. */
const CROSSINGS = X.flatMap((a) => Z.map((b) => [CX + a.at, b.at, Math.max(a.half, b.half)] as const));
/** A drive is a round of crossings, given as [side street, main street]. Corners become short curves. */
function lane(round: readonly (readonly [number, number])[]): [number, number][] {
  const out: [number, number][] = [], n = round.length, half = (s: { half: number }) => (s.half > 7 ? 5.2 : s.half * 0.5);
  round.forEach(([i, j], k) => {
    const [pi, pj] = round[(k + n - 1) % n], [qi, qj] = round[(k + 1) % n], din = [Math.sign(X[i].at - X[pi].at), Math.sign(Z[j].at - Z[pj].at)], dut = [Math.sign(X[qi].at - X[i].at), Math.sign(Z[qj].at - Z[j].at)];
    const off = (d: number[]) => { const o = half(d[0] ? Z[j] : X[i]); return [-d[1] * o, d[0] * o]; }, a = off(din), b = off(dut), turn = din[0] !== dut[0], px = CX + X[i].at + (turn ? a[0] + b[0] : a[0]), pz = Z[j].at + (turn ? a[1] + b[1] : a[1]); if (!turn) { out.push([px, pz]); return; }
    const R = 5; for (let t = 0; t <= 6; t++) { const s = t / 6, u = 1 - s; out.push([u * u * (px - din[0] * R) + 2 * u * s * px + s * s * (px + dut[0] * R), u * u * (pz - din[1] * R) + 2 * u * s * pz + s * s * (pz + dut[1] * R)]); }
  });
  return out;
}
const DRIVES: { kind: Kind; tint: string; round: readonly (readonly [number, number])[]; from: number }[] = [
  { kind: 'taxi', tint: '#e8b21e', round: [[1, 2], [5, 2], [5, 1], [1, 1]], from: 0 }, { kind: 'car', tint: '#7fa7a8', round: [[1, 2], [5, 2], [5, 1], [1, 1]], from: 0.5 }, { kind: 'car', tint: '#efe8d8', round: [[6, 2], [2, 2], [2, 3], [6, 3]], from: 0.1 }, { kind: 'bus', tint: '#c0392b', round: [[0, 2], [6, 2], [6, 4], [0, 4]], from: 0.35 },
  { kind: 'taxi', tint: '#e8b21e', round: [[6, 2], [2, 2], [2, 3], [6, 3]], from: 0.62 }, { kind: 'car', tint: '#9c4a3a', round: [[0, 0], [3, 0], [3, 2], [0, 2]], from: 0.2 }, { kind: 'car', tint: '#4b5f7d', round: [[4, 3], [0, 3], [0, 4], [4, 4]], from: 0.7 },
];
export const SIZE: Record<Kind, { half: number; wide: number; tall: number }> = { moto: { half: 1.05, wide: 0.4, tall: 1.5 }, car: { half: 1.95, wide: 0.8, tall: 1.45 }, taxi: { half: 1.95, wide: 0.8, tall: 1.6 }, bus: { half: 4.5, wide: 1.25, tall: 2.9 } };
export class Car {
  /** The crossing this vehicle may use now. Everybody else waits before it. */
  hold = -1; x = 0; z = 0; h = 0; speed = 0; roll = 0; waiting = 0; private i = 0; private way: [number, number][];
  constructor(readonly kind: Kind, readonly tint: string, round: readonly (readonly [number, number])[], from: number) {
    this.way = lane(round); const len = this.way.map((p, k) => { const q = this.way[(k + 1) % this.way.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }); let left = from * len.reduce((a, b) => a + b, 0), k = 0; while (left > len[k]) left -= len[k++];
    const p = this.way[k], q = this.way[(k + 1) % this.way.length], t = left / len[k]; this.x = p[0] + (q[0] - p[0]) * t; this.z = p[1] + (q[1] - p[1]) * t; this.i = (k + 1) % this.way.length; this.h = Math.atan2(q[0] - p[0], q[1] - p[1]);
  }
  /** Metres of free road ahead of the bumper, up to 16. */
  private room(others: readonly Car[], people: readonly { x: number; z: number }[]) {
    const s = Math.sin(this.h), c = Math.cos(this.h), me = SIZE[this.kind]; let free = 16;
    const see = (x: number, z: number, half: number, wide: number) => { const dx = x - this.x, dz = z - this.z, f = dx * s + dz * c - me.half - half, r = Math.abs(dx * c - dz * s); if (f > -me.half - half + 0.3 && f < free && r < me.wide + wide) free = Math.max(0, f); };
    for (const p of people) see(p.x, p.z, 0.4, 0.75); for (const o of others) if (o !== this && Math.cos(o.h - this.h) > -0.4) see(o.x, o.z, SIZE[o.kind].half, SIZE[o.kind].wide * 0.6); return free;
  }
  /** Metres to the stop line of a crossing that somebody else is using, or 99. */
  private crossing(others: readonly Car[]) {
    const s = Math.sin(this.h), c = Math.cos(this.h), me = SIZE[this.kind].half; let line = 99; if (this.hold >= 0) { const [x, z, r] = CROSSINGS[this.hold]; if (Math.hypot(x - this.x, z - this.z) > r + me + 2.5 && (x - this.x) * s + (z - this.z) * c < 0) this.hold = -1; }
    CROSSINGS.forEach(([x, z, r], i) => { if (i === this.hold) return; const dx = x - this.x, dz = z - this.z, f = dx * s + dz * c, side = Math.abs(dx * c - dz * s); if (f < 0 || side > 7 || f > r + me + 13) return; const stop = f - r - me - 1; if (stop < 9 && this.hold < 0 && !others.some((o) => o !== this && (o.hold === i || (Math.hypot(o.x - x, o.z - z) < r + 1 && Math.cos(o.h - this.h) < 0.7)))) { this.hold = i; return; } line = Math.min(line, Math.max(0, stop)); }); return line;
  }
  step(dt: number, others: readonly Car[], people: readonly { x: number; z: number }[]) {
    const p = this.way[this.i], dx = p[0] - this.x, dz = p[1] - this.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz), bend = Math.abs(turnTo(this.h, want)), next = this.way[(this.i + 1) % this.way.length], ahead = Math.abs(turnTo(want, Math.atan2(next[0] - p[0], next[1] - p[1]))), free = Math.min(this.room(others, people), this.crossing(others) + 1.4);
    const top = Math.min(this.kind === 'bus' ? 7 : 8.5, bend > 0.12 || (ahead > 0.1 && d < 13) ? 3.6 : 99, free < 1.6 ? 0 : (free - 1.4) * 1.1); this.speed += clamp(top - this.speed, -9 * dt, 2.6 * dt); if (this.speed < 0.02) this.speed = 0; this.waiting = this.speed < 0.1 ? this.waiting + dt : 0;
    const m = Math.min(d, this.speed * dt); if (d > 1e-6) { this.x += (dx / d) * m; this.z += (dz / d) * m; } this.roll += m; if (this.speed > 0.05) this.h += turnTo(this.h, want) * damp(7, dt); if (d - m < 0.25) this.i = (this.i + 1) % this.way.length;
  }
  collider(): Collider { const s = SIZE[this.kind]; return { kind: 'box', x: this.x, z: this.z, hw: s.wide, hd: s.half, rot: this.h, base: -0.5, top: s.tall, camera: true }; }
}
export const makeTraffic = () => DRIVES.map((d) => new Car(d.kind, d.tint, d.round, d.from));
