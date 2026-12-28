/** The rules of the two arcade games, without any drawing. The server only accepts scores that fit these rules. */
export const BALLOONS = 30, BRICKS = 24;
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export interface Flight { x: number; speed: number; phase: number }
export interface Balloon { id: number; x: number; y: number; hue: number; speed: number; phase: number; alive: boolean }
/** Balloon splash: thirty balloons rise, one every 1.4 s. Tap one to pop it. */
export class BalloonSim {
  balloons: Balloon[] = []; time = 0; popped = 0; escaped = 0; private next = 0; private r: () => number;
  /** Successful taps as [step, x, y]: what the server checks. */
  log: number[][] = []; private steps = 0; private last = -3;
  constructor(seed = 1, private flights?: readonly Flight[]) { this.r = rng(seed); }
  get done() { return this.next >= BALLOONS && this.balloons.every((b) => !b.alive); }
  step(dt: number) {
    this.time += dt; this.steps++; while (this.next < BALLOONS && this.time >= 0.5 + this.next * 1.4) { const f = this.flights?.[this.next] ?? { x: (this.r() - 0.5) * 8, speed: 1.7 + this.r() * 0.9, phase: this.r() * 6.28 }; this.balloons.push({ id: this.next, ...f, y: -1, hue: this.r(), alive: true }); this.next++; }
    for (const b of this.balloons) if (b.alive) { b.y += b.speed * dt; if (b.y > 11) { b.alive = false; this.escaped++; } }
  }
  /** Where a balloon is drawn sideways. */
  sway(b: Balloon) { return b.x + Math.sin(this.time * 1.6 + b.phase) * 0.35; }
  /** A tap at a place in the field. Returns the balloon that popped. */
  pop(x: number, y: number) { if (this.steps - this.last < 3) return null; x = Math.round(x * 100) / 100; y = Math.round(y * 100) / 100; let best: Balloon | null = null, bd = 0.8; for (const b of this.balloons) if (b.alive) { const d = Math.hypot(this.sway(b) - x, b.y + 0.5 - y); if (d < bd) { bd = d; best = b; } } if (best) { best.alive = false; this.popped++; this.last = this.steps; this.log.push([this.steps, x, y]); } return best; }
  get score() { return this.popped; }
}

/** Rounded after every paddle bounce, so that the game and the server cannot drift apart. */
const fix = (v: number) => Math.floor(v * 1000000 + 0.5) / 1000000;
export interface Brick { x: number; y: number; row: number; alive: boolean }
/** Brick breaker: a paddle, a ball and twenty-four bricks. Three lives. */
export class BrickSim {
  readonly W = 10; readonly H = 12; paddle = 0; ball = { x: 0, y: 0.95, vx: 0, vy: 0 }; bricks: Brick[] = []; lives = 3; broken = 0; wait = 0.8; time = 0; private speed = 8;
  readonly pw = 2.4;
  constructor() { for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) this.bricks.push({ x: -3.75 + c * 1.5, y: 8 + r * 0.7, row: r, alive: true }); }
  /** A game lasts at most five minutes (18000 steps), as the server expects. */
  get done() { return this.lives <= 0 || this.broken >= BRICKS || this.steps >= 18000; }
  /** The paddle follows the finger 20 times a second, which keeps the log small enough to send. */
  private steps = 0; private held = 0;
  get score() { return this.broken; }
  /** Paddle positions as [x100, steps]: what the server replays. */
  log: number[][] = [];
  /** One step of 1/60 s. */
  step(paddleX: number) {
    if (this.done) return; const dt = 1 / 60; if (this.steps % 3 === 0) this.held = Math.round(paddleX * 100) || 0; const q = this.held, run = this.log[this.log.length - 1]; if (run && run[0] === q) run[1]++; else this.log.push([q, 1]); this.steps++;
    this.time += dt; const lim = this.W / 2 - this.pw / 2; this.paddle = Math.max(-lim, Math.min(lim, q / 100)); const b = this.ball;
    if (this.wait > 0) { b.x = this.paddle; b.y = 0.95; this.wait -= dt; if (this.wait <= 0) { b.vx = this.speed * 0.35; b.vy = this.speed * 0.94; } return; }
    const n = Math.ceil((Math.sqrt(b.vx * b.vx + b.vy * b.vy) * dt) / 0.2); for (let i = 0; i < n; i++) this.move(dt / n);
  }
  private move(dt: number) {
    const b = this.ball; b.x += b.vx * dt; b.y += b.vy * dt; const R = 0.25;
    if (b.x < -this.W / 2 + R) { b.x = -this.W / 2 + R; b.vx = Math.abs(b.vx); } if (b.x > this.W / 2 - R) { b.x = this.W / 2 - R; b.vx = -Math.abs(b.vx); } if (b.y > this.H - R) { b.y = this.H - R; b.vy = -Math.abs(b.vy); }
    if (b.vy < 0 && b.y < 0.75 + R && b.y > 0.4 && Math.abs(b.x - this.paddle) < this.pw / 2 + R) { const o = (b.x - this.paddle) / (this.pw / 2); this.speed = Math.min(12, this.speed + 0.15); const a = o * 1.0; b.vx = fix(Math.sin(a) * this.speed); b.vy = fix(Math.cos(a) * this.speed); b.x = fix(b.x); b.y = 0.75 + R; }
    for (const k of this.bricks) if (k.alive && Math.abs(b.x - k.x) < 0.75 + R && Math.abs(b.y - k.y) < 0.3 + R) { k.alive = false; this.broken++; if (Math.abs(b.x - k.x) / 0.75 > Math.abs(b.y - k.y) / 0.3) b.vx = -b.vx; else b.vy = -b.vy; break; }
    if (b.y < -0.5) { this.lives--; this.wait = 0.8; b.vx = b.vy = 0; }
  }
}
