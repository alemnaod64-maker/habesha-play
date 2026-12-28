/** Village football, three against three with a ball of tied cotton. Short match: first to three goals, or most goals when time ends. */
import { clamp, damp, turnTo, type rng } from '../core/math';
import type { Level } from './record';

export const PITCH = { half: 17, side: 10.5, goal: 2.35, bar: 2.05 }, MATCH = 150, GOALS = 3;
export interface Man { x: number; z: number; h: number; speed: number; team: 0 | 1; keeper: boolean; me: boolean; kick: number; hold: number }
export interface Feet { x: number; z: number; h: number; speed: number; shoot: boolean; pass: boolean }
export type Whistle = 'goal' | 'kick' | 'save' | 'out' | 'end' | null;
/** Team 0 is the player's and attacks towards +x. */
export class Football {
  ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, spin: 0 }; score: [number, number] = [0, 0]; time = MATCH; men: Man[]; phase: 'ready' | 'play' | 'goal' | 'over' = 'ready'; wait = 2.2; event: Whistle = null; last: 0 | 1 = 0; log: string[] = []; private free: { team: 0 | 1; left: number } | null = null; private kickoff: 0 | 1 = 0; private stuck = 0;
  constructor(readonly level: Level, private r: ReturnType<typeof rng>) { this.men = [0, 1].flatMap((t) => [0, 1, 2].map((i): Man => ({ x: 0, z: 0, h: 0, speed: 0, team: t as 0 | 1, keeper: i === 2, me: t === 0 && i === 0, kick: 0, hold: 0 }))); this.line(); }
  get me() { return this.men[0]; }
  private line() { const own = this.kickoff; this.men.forEach((m, i) => { const s = m.team ? 1 : -1, k = i % 3; m.x = m.keeper ? s * (PITCH.half - 0.7) : s * (m.team === own && k === 0 ? 1.2 : 6); m.z = m.keeper ? 0 : k === 0 ? 0 : m.team ? -4 : 4; if (!m.keeper && k === 0 && m.team !== own) m.z = 0.5; m.h = m.team ? -Math.PI / 2 : Math.PI / 2; m.speed = 0; m.hold = 0; }); Object.assign(this.ball, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }); }
  private hit(m: Man, dx: number, dz: number, power: number, up: number) { const l = Math.hypot(dx, dz) || 1, b = this.ball; b.vx = (dx / l) * power; b.vz = (dz / l) * power; b.vy = up; b.y = Math.max(b.y, 0.02); m.kick = 0.32; m.hold = 0; this.last = m.team; this.event = 'kick'; this.free = null; m.h = Math.atan2(dx, dz); }
  private shoot(m: Man, sure: number) { const g = m.team ? -PITCH.half : PITCH.half, b = this.ball, aim = (this.r() < 0.5 ? -1 : 1) * PITCH.goal * (0.5 + this.r() * 0.36), d = Math.abs(g - b.x), miss = (this.r() - 0.5) * (1 - sure) * (1.5 + d * 0.42); this.hit(m, g - b.x, aim + miss - b.z, 14 + Math.min(4, d * 0.3), 0.6 + this.r() * 2.4); }
  private pass(m: Man) { const mate = this.men.find((o) => o.team === m.team && o !== m && !o.keeper)!, b = this.ball, lead = 0.45, tx = mate.x + Math.sin(mate.h) * mate.speed * lead, tz = mate.z + Math.cos(mate.h) * mate.speed * lead, d = Math.hypot(tx - b.x, tz - b.z); this.hit(m, tx - b.x, tz - b.z, clamp(4.5 + d * 0.75, 6, 13), 0.4); }
  private run(m: Man, tx: number, tz: number, top: number, dt: number) { const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz), want = d < 0.15 ? 0 : Math.min(top, d * 3.2); if (d > 0.15) m.h += clamp(turnTo(m.h, Math.atan2(dx, dz)), -7 * dt, 7 * dt); m.speed += (want - m.speed) * damp(7, dt); if (d > 0.02) { const k = Math.min(d, m.speed * dt) / d; m.x += dx * k; m.z += dz * k; } }
  /** Keeps the ball just ahead of whoever runs with it. */
  private dribble(m: Man, dt: number) { const b = this.ball, ax = m.x + Math.sin(m.h) * 0.52, az = m.z + Math.cos(m.h) * 0.52, k = damp(9, dt); b.vx += (Math.sin(m.h) * m.speed * 1.03 + (ax - b.x) * 4.5 - b.vx) * k; b.vz += (Math.cos(m.h) * m.speed * 1.03 + (az - b.z) * 4.5 - b.vz) * k; this.last = m.team; this.free = null; }

  step(feet: Feet, dt: number) {
    this.event = null; const me = this.me; Object.assign(me, { x: clamp(feet.x, -PITCH.half - 3, PITCH.half + 3), z: clamp(feet.z, -PITCH.side - 3, PITCH.side + 3), h: feet.h, speed: feet.speed }); for (const m of this.men) m.kick = Math.max(0, m.kick - dt);
    if (this.phase === 'over') return; if (this.phase === 'ready' || this.phase === 'goal') { this.wait -= dt; if (this.phase === 'goal') { this.roll(dt); const b = this.ball, deep = PITCH.half + 1.1; if (Math.abs(b.x) > deep) { b.x = Math.sign(b.x) * deep; b.vx = b.vz = 0; } } if (this.wait <= 0) { if (this.phase === 'goal') { this.line(); this.phase = 'ready'; this.wait = 1.4; } else this.phase = 'play'; } return; }
    this.time = Math.max(0, this.time - dt); if (this.free && (this.free.left -= dt) < -3) this.free = null;
    const b = this.ball, dist = (m: Man) => Math.hypot(m.x - b.x, m.z - b.z), may = (m: Man) => !this.free || this.free.team === m.team || this.free.left < 0;
    const reach = b.y < 0.7 ? 1.15 : 0; if (dist(me) < reach && may(me) && me.kick === 0) {
      if (feet.shoot) { const g = PITCH.half - b.x, want = Math.atan2(g, clamp(b.z + (g * Math.cos(feet.h)) / Math.max(0.15, Math.sin(feet.h)), -PITCH.goal * 0.78, PITCH.goal * 0.78) - b.z), off = turnTo(feet.h, want), help = Math.abs(off) < 0.75 && g > 0 ? [0.92, 0.75, 0.5][this.level] : 0, h = feet.h + off * help; this.hit(me, Math.sin(h), Math.cos(h), 16, 1.7); } else if (feet.pass) this.pass(me); else if (feet.speed > 0.4 && dist(me) < 0.85) this.dribble(me, dt);
    }
    const pace = [3.7, 4.5, 5.3][this.level], sure = [0.25, 0.55, 0.85][this.level];
    for (const t of [0, 1] as const) {
      const field = this.men.filter((m) => m.team === t && !m.keeper && !m.me), nearest = [...this.men.filter((m) => m.team === t && !m.keeper)].sort((p, q) => dist(p) - dist(q))[0], goal = t ? -PITCH.half : PITCH.half, top = t ? pace : 4.7, skill = t ? sure : 0.55;
      for (const m of field) {
        if (m === nearest && may(m)) {
          const d = dist(m), foe = Math.min(...this.men.filter((o) => o.team !== t).map((o) => Math.hypot(o.x - m.x, o.z - m.z))), out = Math.abs(goal - m.x);
          if (d < 0.85 && b.y < 0.7 && m.kick === 0) { if (out < 7.5 + skill * 4 && this.r() < dt * (1.6 + skill * 3.4)) this.shoot(m, skill); else if (foe < 1.6 && this.r() < dt * (0.8 + skill * 1.6)) this.pass(m); else { this.run(m, goal * 0.97, m.z * 0.6 + (foe < 2.4 ? Math.sin(this.time * 2 + t) * 4 : 0), top * 0.86, dt); this.dribble(m, dt); } }
          else { const ahead = clamp(d / 7, 0, 0.8); this.run(m, b.x + b.vx * ahead, b.z + b.vz * ahead, top, dt); }
        } else { const attack = this.last === t; this.run(m, clamp(b.x + (attack ? 1 : -1) * Math.sign(goal) * 5, -PITCH.half + 3, PITCH.half - 3), clamp((b.z > 0 ? -1 : 1) * 4.2 + b.z * 0.25, -PITCH.side + 1, PITCH.side - 1), top * 0.85, dt); }
      }
      const k = this.men.find((m) => m.team === t && m.keeper)!, line = -Math.sign(goal) * (PITCH.half - 0.7), away = Math.hypot(b.x - line, b.z);
      if (k.hold > 0) { k.hold -= dt; Object.assign(b, { x: k.x + Math.sin(k.h) * 0.4, y: 0.9, z: k.z + Math.cos(k.h) * 0.4, vx: 0, vy: 0, vz: 0 }); if (k.hold <= 0) { const mate = this.men.filter((o) => o.team === t && !o.keeper).sort((p, q) => Math.abs(q.z - b.z) - Math.abs(p.z - b.z))[0]; this.hit(k, mate.x - b.x, mate.z - b.z, 10.5, 2.6); } continue; }
      const slow = Math.hypot(b.vx, b.vz) < 5, come = away < 4 && slow && may(k), quick = t ? [1.3, 1.9, 2.6][this.level] : 2;
      if (come) this.run(k, b.x, b.z, 4.4, dt); else { const ty = clamp(b.z + b.vz * 0.12, -PITCH.goal, PITCH.goal) * 0.72, dz = ty - k.z; k.z += clamp(dz, -quick * dt, quick * dt); k.x += clamp(line - k.x, -3 * dt, 3 * dt); k.speed = Math.min(Math.abs(dz) * 4, quick) * 0.6; k.h += turnTo(k.h, Math.atan2(b.x - k.x, b.z - k.z)) * damp(9, dt); }
      if (Math.hypot(b.x - k.x, b.z - k.z) < 0.6 && b.y < 1.95 && k.kick === 0) { if (this.last !== t && Math.hypot(b.vx, b.vz) > 5) this.event = 'save'; k.hold = 0.85; this.last = t; this.free = null; }
    }
    // Bodies do not overlap.
    for (const m of this.men) for (const o of this.men) if (m !== o && !m.me) { const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz); if (d < 0.6 && d > 1e-4) { m.x += (dx / d) * (0.6 - d) * 0.5; m.z += (dz / d) * (0.6 - d) * 0.5; } }
    this.roll(dt); this.edges(dt); if (this.time <= 0 && this.phase === 'play') this.finish();
  }
  private roll(dt: number) { const b = this.ball, v = Math.hypot(b.vx, b.vz), ground = b.y <= 0.001; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; b.vy -= 9.8 * dt; if (b.y <= 0) { b.y = 0; b.vy = b.vy < -1.4 ? -b.vy * 0.42 : 0; } if (v > 0) { const s = Math.max(0, v - (ground ? 2.1 + v * 0.28 : v * 0.05) * dt) / v; b.vx *= s; b.vz *= s; } b.spin += v * dt; }
  private edges(dt: number) {
    const b = this.ball, side = Math.sign(b.x); if (Math.abs(b.x) > PITCH.half) {
      if (Math.abs(b.z) < PITCH.goal && b.y < PITCH.bar) { const t = side > 0 ? 0 : 1; this.score[t]++; this.log.push(`${t}@${Math.round(MATCH - this.time)}`); this.event = 'goal'; this.kickoff = t ? 0 : 1; this.phase = 'goal'; this.wait = 2.4; b.vx *= 0.25; b.vz *= 0.25; if (this.score[t] >= GOALS) this.finish(); return; }
      const t = side > 0 ? 1 : 0, k = this.men.find((m) => m.team === t && m.keeper)!; Object.assign(k, { x: side * (PITCH.half - 0.7), z: 0, hold: 0.9 }); this.last = t; this.event = 'out'; return;
    }
    if (Math.abs(b.z) > PITCH.side) { const t = this.last ? 0 : 1; Object.assign(b, { z: Math.sign(b.z) * (PITCH.side - 0.3), y: 0, vx: 0, vy: 0, vz: 0, x: clamp(b.x, -PITCH.half + 1.5, PITCH.half - 1.5) }); this.free = { team: t, left: 1.3 }; this.event = 'out'; }
    // A ball nobody can free goes back to the middle.
    this.stuck = Math.hypot(b.vx, b.vz) < 0.15 ? this.stuck + dt : 0; if (this.stuck > 6) { Object.assign(b, { x: 0, y: 1.5, z: 0 }); this.stuck = 0; }
  }
  private finish() { this.phase = 'over'; this.event = 'end'; }
  get outcome() { return this.score[0] > this.score[1] ? 'win' : this.score[0] < this.score[1] ? 'loss' : 'draw'; }
}
