/** One villager: follows the day plan, walks real paths and stops to talk. No graphics and no randomness. */
import { damp, turnTo } from '../core/math';
import type { PlayerState } from '../player/states';
import type { Collider } from '../world/colliders';
import { height } from '../world/terrain';
import { surface } from '../world/world';
import type { Nav } from './nav';
import { PEOPLE, placeAt, type Person, type Place2 } from './people';

export type Pose = PlayerState | 'talk' | 'hoe' | 'ride' | 'gallop' | 'mount' | 'kick';
const PACE = 1.25;
export class Villager {
  x: number; y: number; z: number; h: number; speed = 0; state: Pose = 'idle'; readonly grounded = true; goal: Place2; path: [number, number][] = []; talking = false; private next = 0; private blockedFor = 0; private waitCar = 0;
  constructor(readonly who: Person, hour: number) { this.goal = placeAt(who, hour); this.x = this.goal.x; this.z = this.goal.z; this.h = this.goal.h; this.y = 0; this.settle(); }
  get walking() { return this.next < this.path.length; }
  protected plan(hour: number): Place2 { return placeAt(this.who, hour); }
  /** At home behind a closed door. */
  get hidden() { return this.goal.doing === 'home' && !this.walking; }
  private settle() { const d = this.goal.doing; this.speed = 0; this.y = d === 'sit' ? height(this.x, this.z) : surface(this.x, this.z); this.state = d === 'sit' ? 'sit' : d === 'hoe' ? 'hoe' : d === 'talk' ? 'talk' : 'idle'; }
  step(dt: number, hour: number, nav: Nav, player: { x: number; z: number; h: number }, crowd: readonly { x: number; z: number; r?: number }[] = []) {
    if (this.talking) { this.speed = 0; if (this.goal.doing !== 'sit' || this.walking) { this.h += turnTo(this.h, Math.atan2(player.x - this.x, player.z - this.z)) * damp(6, dt); this.state = 'talk'; } return; }
    const want = this.plan(hour);
    if (want !== this.goal) { this.goal = want; this.path = nav.path(this.x, this.z, want.x, want.z) ?? []; if (this.path.length) this.path.push([want.x, want.z]); else { this.x = want.x; this.z = want.z; } this.next = 0; }
    if (!this.walking) { this.settle(); this.h += turnTo(this.h, this.goal.h) * damp(5, dt); return; }
    const [tx, tz] = this.path[this.next], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
    if (d < 0.12) { this.next++; return; }
    // Wait politely when the player is in the way, then step past.
    const px = player.x - this.x, pz = player.z - this.z, pd = Math.hypot(px, pz), ahead = pd < 0.95 && (px * dx + pz * dz) / (pd * d + 1e-6) > 0.4; this.blockedFor = ahead ? this.blockedFor + dt : Math.max(0, this.blockedFor - dt * 0.5);
    // Others in the way: step to the right of a person, wait for a car (but not for ever).
    let side = 0, car = false; for (const o of crowd) { if (o === (this as unknown)) continue; const ox = o.x - this.x, oz = o.z - this.z, od = Math.hypot(ox, oz), r = (o.r ?? 0.3) + 0.35; if (od > r + 1 || od < 1e-4) continue; if (od < 0.55 && !o.r) { const k = (0.55 - od) / 2; this.x -= (ox / od) * k; this.z -= (oz / od) * k; } if ((ox * dx + oz * dz) / (od * d) < 0.45) continue; if (o.r && o.r > 1) car = true; else side += 1; }
    this.waitCar = car ? this.waitCar + dt : 0;
    const go = (ahead && this.blockedFor < 2.5) || (car && this.waitCar < 6) ? 0 : PACE * (0.92 + (this.who.tall - 0.95));
    this.speed += (go - this.speed) * damp(8, dt); this.h += turnTo(this.h, Math.atan2(dx, dz)) * damp(8, dt);
    const m = Math.min(d, this.speed * dt); this.x += (dx / d) * m + (side ? (dz / d) * -0.7 * this.speed * dt : 0); this.z += (dz / d) * m + (side ? (dx / d) * 0.7 * this.speed * dt : 0); this.y += (surface(this.x, this.z) - this.y) * damp(18, dt); this.state = this.speed > 0.15 ? 'walk' : 'idle';
  }
  collider(): Collider { return { kind: 'circle', x: this.x, z: this.z, r: 0.27, base: this.y - 0.2, top: this.y + 1.7 }; }
}
export const makeVillagers = (hour: number) => PEOPLE.map((p) => new Villager(p, hour));
