/** Donkeys and horses: movement, condition and trust. They have weight, so they turn in curves and need time to stop. No graphics here. */
import { clamp, damp, turnTo } from '../core/math';
import type { Nav } from '../village/nav';
import type { Collider } from '../world/colliders';
import { houseFloor } from '../world/layout';
import { height } from '../world/terrain';
import type { World } from '../world/world';

export type Kind = 'donkey' | 'horse';
export type AnimalId = 'bula' | 'tsaeda' | 'kokeb' | 'demena';
export interface Coat { body: string; dark: string; pale: string; mane: string; star?: boolean; blanket: string }
export interface Breed { walk: number; trot: number; gallop: number; push: number; brake: number; turn: number; jump: number; seat: number; size: number; tire: number }
export const BREEDS: Record<Kind, Breed> = {
  donkey: { walk: 1.6, trot: 3.3, gallop: 5, push: 2.3, brake: 4.6, turn: 2.5, jump: 0, seat: 1.09, size: 0.74, tire: 0.07 },
  horse: { walk: 1.9, trot: 4.3, gallop: 9.2, push: 3.1, brake: 5, turn: 2.2, jump: 7, seat: 1.51, size: 1, tire: 0.055 },
};
export interface Profile { id: AnimalId; kind: Kind; name: readonly [string, string, string]; home: { x: number; z: number; h: number }; coat: Coat; /** For the market, once the server can handle coins. */ price: number; gift: boolean }
/** Names are Tigrinya words: tan, white, star, cloud. */
export const ANIMALS: readonly Profile[] = [
  { id: 'bula', kind: 'donkey', name: ['Bula', 'ቡላ', 'ቡላ'], home: { x: 68, z: 55, h: -1.2 }, price: 600, gift: true, coat: { body: '#a58d76', dark: '#4a3a30', pale: '#e6dccb', mane: '#4a3a30', blanket: '#b3372a' } },
  { id: 'tsaeda', kind: 'donkey', name: ['Tsaeda', 'ጻዕዳ', 'ጻዕዳ'], home: { x: 73, z: 61.5, h: 2.6 }, price: 550, gift: false, coat: { body: '#c9c2b8', dark: '#7d746b', pale: '#f0ece4', mane: '#8a8178', blanket: '#2d6a86' } },
  { id: 'kokeb', kind: 'horse', name: ['Kokeb', 'ኮኸብ', 'ኮከብ'], home: { x: 75, z: 55.5, h: -0.6 }, price: 2400, gift: false, coat: { body: '#7a452a', dark: '#1d1411', pale: '#8f5a3a', mane: '#17100e', star: true, blanket: '#d69a2d' } },
  { id: 'demena', kind: 'horse', name: ['Demena', 'ደመና', 'ደመና'], home: { x: 80, z: 59.5, h: -2.2 }, price: 2600, gift: false, coat: { body: '#b9b6b1', dark: '#5f5c5a', pale: '#dcd9d4', mane: '#6d6a68', blanket: '#3f7350' } },
];
export const profile = (id: AnimalId) => ANIMALS.find((a) => a.id === id)!;

/** What is saved for each animal. Values run from 0 to 1. */
export interface Condition { x: number; z: number; h: number; stamina: number; fed: number; water: number; clean: number; health: number; trust: number; owned: boolean; ridden: number }
export const fresh = (p: Profile): Condition => ({ ...p.home, stamina: 1, fed: 0.6, water: 0.7, clean: 0.55, health: 0.9, trust: 0.1, owned: false, ridden: 0 });
/** Metres on a donkey before the keeper lets you ride a horse. */
export const PRACTICE = 200;
export const GIFT_TRUST = 0.6;
const DAY = 32 * 60;

export type Gait = 'stand' | 'graze' | 'walk' | 'trot' | 'gallop' | 'jump';
export interface Reins { x: number; z: number; fast: boolean; gallop: boolean; jump: boolean }
export const LOOSE: Reins = { x: 0, z: 0, fast: false, gallop: false, jump: false };
const HALF = 0.62, WIDE = 0.4;

export class Animal {
  x: number; y: number; z: number; h: number; speed = 0; vy = 0; grounded = true; tired = false; state: Condition; steps = 0; pitch = 0; path: [number, number][] = [];
  private wait = 0; private clock: number;
  constructor(readonly who: Profile, saved?: Condition) { this.state = saved ? { ...saved } : fresh(who); this.x = this.state.x; this.z = this.state.z; this.h = this.state.h; this.y = height(this.x, this.z); this.clock = who.home.x * 1.7; }
  get breed() { return BREEDS[this.who.kind]; }
  get gait(): Gait { const b = this.breed; return !this.grounded ? 'jump' : this.speed < 0.2 ? (this.clock % 19 < 11 && this.state.stamina > 0.3 && !this.mounted ? 'graze' : 'stand') : this.speed < (b.walk + b.trot) / 2 ? 'walk' : this.speed < (b.trot + b.gallop) / 2 ? 'trot' : 'gallop'; }
  mounted = false;
  /** Weak or hungry animals will walk, but they will not run. */
  get willing() { return this.state.health > 0.3 && this.state.fed > 0.12 && this.state.water > 0.12; }
  get coming() { return this.path.length > 0; }

  private live(dt: number, effort: number) {
    const s = this.state, day = dt / DAY; this.clock += dt;
    s.fed = clamp(s.fed - day * (0.7 + effort * 2.2), 0, 1); s.water = clamp(s.water - day * (0.8 + effort * 2.8), 0, 1); s.clean = clamp(s.clean - day * (0.5 + effort * 1.2), 0, 1);
    // Health follows care slowly. Neglect weakens an animal, but it never dies.
    const care = Math.min(1, (s.fed * 0.4 + s.water * 0.35 + s.clean * 0.25) * 1.35); s.health = clamp(s.health + (care - s.health) * day * 1.6, 0.15, 1);
  }
  /** One step under a rider, or with loose reins while standing. */
  step(r: Reins, dt: number, world: World) {
    const b = this.breed, s = this.state, push = Math.min(1, Math.hypot(r.x, r.z)), trust = s.trust;
    if (s.stamina <= 0.01) this.tired = true; else if (s.stamina > 0.35) this.tired = false;
    const run = r.gallop && push > 0.5 && !this.tired && this.willing, fast = (r.fast || r.gallop) && this.willing;
    let target = push < 0.1 ? 0 : run ? b.gallop * (0.9 + s.health * 0.1) : fast ? b.trot : b.walk * clamp(push * 1.15, 0.5, 1);
    if (push >= 0.1) {
      const want = Math.atan2(r.x, r.z), off = turnTo(this.h, want), quick = b.turn * (1 + trust * 0.3) * (1 - 0.62 * clamp(this.speed / b.gallop, 0, 1)) * (this.grounded ? 1 : 0.15);
      this.h += clamp(off, -quick * dt, quick * dt);
      // Slow down for a sharp turn, and turn on the spot when asked to go the other way.
      target *= clamp(1.15 - Math.abs(off) / 2.1, 0.12, 1);
    }
    if (this.grounded) { const rate = this.speed < target ? b.push * (0.85 + trust * 0.3) : b.brake; this.speed += clamp(target - this.speed, -rate * dt, rate * dt); }
    if (r.jump && b.jump && this.grounded && this.speed > 3) { this.vy = b.jump; this.grounded = false; }
    // An animal at rest stays exactly where it is.
    if (this.speed > 0) this.move(dt, world);
    const g = height(this.x, this.z);
    if (this.grounded) this.y += (g - this.y) * damp(20, dt); else { this.vy -= 19 * dt; this.y += this.vy * dt; if (this.y <= g && this.vy < 0) { this.y = g; this.vy = 0; this.grounded = true; } }
    const e = 0.7, front = height(this.x + Math.sin(this.h) * e, this.z + Math.cos(this.h) * e), back = height(this.x - Math.sin(this.h) * e, this.z - Math.cos(this.h) * e); this.pitch += ((this.grounded ? Math.atan2(front - back, e * 2) : clamp(this.vy * 0.05, -0.28, 0.32)) - this.pitch) * damp(8, dt);
    const effort = clamp(this.speed / b.gallop, 0, 1);
    s.stamina = clamp(s.stamina + dt * (this.speed > b.trot * 1.08 ? -b.tire * (1.25 - trust * 0.4) * (1.35 - s.health * 0.35) : this.speed < 0.3 ? 0.075 : this.speed < b.trot * 0.8 ? 0.035 : 0.008), 0, 1);
    this.live(dt, effort); this.steps += this.speed * dt; this.remember();
    if (this.mounted && this.grounded) { s.ridden += this.speed * dt; s.trust = clamp(s.trust + this.speed * dt * 0.00022 * (this.willing ? 1 : 0), 0, 1); }
  }
  private move(dt: number, world: World) {
    const n = Math.max(1, Math.ceil((this.speed * dt) / 0.14)), d = (this.speed * dt) / n;
    for (let k = 0; k < n; k++) {
      const s = Math.sin(this.h), c = Math.cos(this.h), ox = this.x, oz = this.z; let nx = ox + s * d, nz = oz + c * d;
      if (this.grounded) { const g = (height(ox + s * 0.8, oz + c * 0.8) - height(ox, oz)) / 0.8; if (g > 0.75) { this.speed *= 0.5; nx = ox; nz = oz; } else if (g > 0.25) this.speed *= 1 - (g - 0.25) * dt * 1.2; }
      // The body is long, so chest and rump are checked separately.
      let hit = 0; for (const o of [HALF, -HALF]) { const l = o * this.breed.size, px = nx + s * l, pz = nz + c * l, q = world.resolve(px, pz, this.y, 1.9, WIDE * (0.6 + this.breed.size * 0.4), this.grounded ? 0.35 : 0.55); if (q.hit) { nx += q.x - px; nz += q.z - pz; const dx = q.x - px, dz = q.z - pz, m = Math.hypot(dx, dz); if (m > 1e-5) hit = Math.max(hit, -(s * dx + c * dz) / m); } }
      // Animals stay out of houses.
      if (Math.abs(nx) < 100 && Math.abs(nz) < 100 && houseFloor(nx + s * HALF, nz + c * HALF)) { this.speed = 0; return; }
      this.x = nx; this.z = nz; if (hit > 0.3) { this.speed *= 1 - hit * 0.6; if (this.speed < 0.6) { this.speed = 0; return; } }
    }
  }
  private remember() { Object.assign(this.state, { x: this.x, z: this.z, h: this.h }); }

  /** Without a rider: rest, or come when called. */
  idle(dt: number, world: World, player: { x: number; z: number }) {
    if (!this.path.length) { this.step(LOOSE, dt, world); return; }
    const far = Math.hypot(player.x - this.x, player.z - this.z), [tx, tz] = this.path[0], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
    if (d < 0.9) { this.path.shift(); return; } if (far < 2.6 || (this.wait += dt) > 60) { this.path = []; this.wait = 0; return; }
    this.step({ x: dx / d, z: dz / d, fast: far > 9, gallop: false, jump: false }, dt, world);
  }
  /** Walks to the player when it can find a way. */
  call(nav: Nav, at: { x: number; z: number }): boolean {
    const way = nav.path(this.x, this.z, at.x, at.z); this.wait = 0;
    if (!way) return false; this.path = [...way, [at.x, at.z]]; return true;
  }
  goHome() { const o = this.who.home; this.x = o.x; this.z = o.z; this.h = o.h; this.y = height(o.x, o.z); this.speed = 0; this.path = []; this.remember(); }

  feed(): boolean { const s = this.state; if (s.fed > 0.95) return false; s.trust = clamp(s.trust + (1 - s.fed) * 0.13, 0, 1); s.fed = clamp(s.fed + 0.4, 0, 1); return true; }
  drink(): boolean { const s = this.state; if (s.water > 0.95) return false; s.trust = clamp(s.trust + (1 - s.water) * 0.06, 0, 1); s.water = 1; return true; }
  brush(): boolean { const s = this.state; if (s.clean > 0.9) return false; s.trust = clamp(s.trust + (1 - s.clean) * 0.14, 0, 1); s.clean = clamp(s.clean + 0.5, 0, 1); return true; }

  colliders(): Collider[] { const s = Math.sin(this.h), c = Math.cos(this.h), k = this.breed.size; return [0.62, 0, -0.62].map((o) => ({ kind: 'circle', x: this.x + s * o * k, z: this.z + c * o * k, r: 0.32 * k + 0.05, base: this.y - 0.3, top: this.y + 1.5 * k + 0.4 })); }
  /** A free place to stand beside the animal, on the left first, as riders do. */
  beside(world: World): { x: number; z: number } {
    const s = Math.sin(this.h), c = Math.cos(this.h), w = 0.95;
    for (const [side, along] of [[1, 0], [-1, 0], [1, -0.9], [-1, -0.9], [0, -1.9], [0, 1.9]]) { const x = this.x + c * side * w + s * along, z = this.z - s * side * w + c * along, q = world.resolve(x, z, height(x, z), 1.75, 0.32); if (Math.hypot(q.x - x, q.z - z) < 0.12) return { x, z }; }
    return { x: this.x + c * w, z: this.z - s * w };
  }
}
export const makeAnimals = (saved: Partial<Record<AnimalId, Condition>> = {}) => ANIMALS.map((p) => new Animal(p, saved[p.id]));
export const practice = (all: readonly Animal[]) => all.filter((a) => a.who.kind === 'donkey').reduce((m, a) => m + a.state.ridden, 0);
