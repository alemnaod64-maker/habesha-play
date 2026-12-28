/** Player movement. No graphics here, so it runs the same in tests, in 3D and in the 2D view. */
import { clamp, damp, turnTo } from '../core/math';
import type { Bench } from '../world/layout';
import { height } from '../world/terrain';
import { surface, type World } from '../world/world';
import { RUN, SPRINT, StateMachine, WALK, type PlayerState } from './states';

export interface Intent { x: number; z: number; run: boolean; sprint: boolean; jump: boolean }
export const NO_INTENT: Intent = { x: 0, z: 0, run: false, sprint: false, jump: false };
export const RADIUS = 0.32, TALL = 1.75, GRAVITY = 19, JUMP = 6.4, SLOPE_MAX = 1.05, SEAT = 0.46;

export class Player {
  x: number; y: number; z: number; h: number;
  vx = 0; vz = 0; vy = 0;
  grounded = true;
  stamina = 1;
  tired = false;
  bench: Bench | null = null;
  /** On a rented bicycle: about twice as fast as running. */
  cycling = false;
  readonly machine = new StateMachine();
  /** Metres travelled on foot, used for footsteps. */
  steps = 0;
  private coyote = 0;
  private wish = 0;
  private fallSpeed = 0;

  constructor(private world: World, at: { x: number; z: number; h: number }) {
    this.x = at.x; this.z = at.z; this.h = at.h; this.y = 0;
    this.place(at.x, at.z, at.h);
  }
  get state(): PlayerState { return this.machine.state; }
  get speed() { return Math.hypot(this.vx, this.vz); }

  /** Puts the player down safely, never inside something solid. */
  place(x: number, z: number, h: number) {
    const p = this.world.resolve(x, z, surface(x, z), TALL, RADIUS);
    this.x = p.x; this.z = p.z; this.h = h; this.vx = this.vz = this.vy = 0; this.bench = null;
    this.y = this.world.ground(p.x, p.z, surface(p.x, p.z)); this.grounded = true;
  }
  sit(b: Bench) {
    if (!this.grounded || this.bench) return false;
    this.bench = b; this.vx = this.vz = this.vy = 0;
    this.x = b.x + Math.sin(b.rot) * 0.1; this.z = b.z + Math.cos(b.rot) * 0.1; this.h = b.rot; this.y = height(b.x, b.z);
    return true;
  }
  stand() {
    const b = this.bench;
    if (!b) return;
    this.place(b.x + Math.sin(b.rot) * 0.75, b.z + Math.cos(b.rot) * 0.75, b.rot);
  }

  step(i: Intent, dt: number) {
    const push = Math.min(1, Math.hypot(i.x, i.z));
    if (this.bench) {
      this.stamina = Math.min(1, this.stamina + dt * 0.35);
      if (push > 0.3 || i.jump) this.stand();
      this.facts(false, false, dt);
      return;
    }
    if (this.stamina <= 0) this.tired = true; else if (this.stamina > 0.3) this.tired = false;
    const sprinting = i.sprint && push > 0.5 && !this.tired;
    const base = push < 0.08 ? 0 : sprinting ? SPRINT : i.run || i.sprint ? RUN : WALK * clamp(push * 1.15, 0.4, 1), target = this.cycling && base ? Math.max(base * 1.9, 5.2 * clamp(push * 1.15, 0.4, 1)) : base;
    this.stamina = clamp(this.stamina + dt * (sprinting && this.speed > RUN ? -0.11 : target === 0 ? 0.2 : 0.1), 0, 1);

    const heading = target ? Math.atan2(i.x, i.z) : this.h;
    if (target) {
      const turn = turnTo(this.h, heading);
      this.h += turn * damp(this.grounded ? 12 : 3.5, dt);
    }
    // Ground gives quick, firm response. In the air there is only a little control.
    const grip = damp(this.grounded ? (target ? 9 : 12) : 1.6, dt);
    const facing = target ? Math.max(0.25, Math.cos(turnTo(this.h, heading))) : 1;
    const wx = target ? Math.sin(this.h) * target * facing : 0, wz = target ? Math.cos(this.h) * target * facing : 0;
    if (this.grounded || target) { this.vx += (wx - this.vx) * grip; this.vz += (wz - this.vz) * grip; }

    // A jump pressed just early, or just after leaving an edge, still counts.
    this.coyote = this.grounded ? 0.1 : this.coyote - dt;
    this.wish = i.jump ? 0.12 : this.wish - dt;
    let jumped = false;
    if (this.wish > 0 && this.coyote > 0) { this.vy = JUMP; this.grounded = false; this.coyote = this.wish = 0; jumped = true; }

    const n = Math.max(1, Math.ceil((this.speed * dt) / 0.12)), d = dt / n;
    for (let k = 0; k < n; k++) this.move(d);

    if (!this.grounded) this.vy -= GRAVITY * dt;
    if (this.vy > 0 && this.y + TALL + 0.05 > this.world.ceiling(this.x, this.z)) this.vy = 0;
    const feet = this.y + this.vy * dt, ground = this.world.ground(this.x, this.z, Math.max(this.y, feet));
    if (this.vy <= 0 && (feet <= ground || (this.grounded && this.y - ground < 0.4))) {
      if (!this.grounded) this.fallSpeed = -this.vy;
      this.y = this.grounded ? this.y + (ground - this.y) * damp(26, dt) : ground;
      if (this.y < ground - 0.3) this.y = ground;
      this.vy = 0; this.grounded = true;
    } else { this.y = Math.max(feet, height(this.x, this.z)); this.grounded = false; }
    if (this.grounded) this.steps += this.speed * dt;
    this.facts(jumped, sprinting, dt);
  }
  private facts(jumped: boolean, sprinting: boolean, dt: number) {
    this.machine.update({ grounded: this.grounded, speed: this.speed, vy: this.vy, jumped, sitting: !!this.bench, sprinting, fallSpeed: this.fallSpeed }, dt);
  }
  private move(dt: number) {
    const ox = this.x, oz = this.z;
    let nx = ox + this.vx * dt, nz = oz + this.vz * dt;
    const l = Math.hypot(nx - ox, nz - oz);
    if (l < 1e-7) return;
    // Slopes too steep to climb act like a wall, but you can slide along them.
    if (this.grounded && this.y < height(ox, oz) + 0.3) {
      const e = 0.3, gx = (height(ox + e, oz) - height(ox - e, oz)) / (2 * e), gz = (height(ox, oz + e) - height(ox, oz - e)) / (2 * e), g = Math.hypot(gx, gz);
      if (g > SLOPE_MAX) {
        const up = ((nx - ox) * gx + (nz - oz) * gz) / g;
        if (up > 0) { nx -= (gx / g) * up; nz -= (gz / g) * up; const v = (this.vx * gx + this.vz * gz) / g; this.vx -= (gx / g) * v; this.vz -= (gz / g) * v; }
      }
    }
    const p = this.world.resolve(nx, nz, this.y, TALL, RADIUS);
    if (p.hit) {
      // Lose only the speed that went into the obstacle.
      const px = p.x - nx, pz = p.z - nz, m = Math.hypot(px, pz);
      if (m > 1e-6) { const v = (this.vx * px + this.vz * pz) / m; if (v < 0) { this.vx -= (px / m) * v; this.vz -= (pz / m) * v; } }
    }
    this.x = p.x; this.z = p.z;
  }
}
