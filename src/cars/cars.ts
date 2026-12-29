/** Cars of Asmara: what can be bought, where cars stand, the driving itself and the police. Prices and rules are on the server (server/migrations/009_cars.sql). */
import { clamp, turnTo } from '../core/math';
import { CX } from '../city/plan';
import { clearWay, route, type Pt } from './route';
import type { Collider } from '../world/colliders';
import type { World } from '../world/world';

export type VehicleId = 'city' | 'family' | 'moto';
export interface Spec { top: number; accel: number; tint: string; price: number; tank: number; metres: number }
/** The price, tank and range are copied from the server for display; a test compares them. */
export const VEHICLES: Record<VehicleId, Spec> = { city: { top: 14, accel: 5.5, tint: '#c9b27a', price: 1600, tank: 35, metres: 400 }, family: { top: 19, accel: 7.5, tint: '#3d6b5a', price: 3200, tank: 50, metres: 300 }, moto: { top: 18, accel: 9, tint: '#1d3f8a', price: 900, tank: 10, metres: 700 } };
/** Food deliveries: the restaurant on Nakfa Street and six places to bring food to. The same as the server (015_moto_food.sql). */
export const FOOD_SPOTS: Record<string, { x: number; z: number }> = { k0: { x: CX + 62, z: -73 }, d1: { x: CX + 255, z: 0 }, d2: { x: CX - 85, z: -92 }, d3: { x: CX + 125, z: 62 }, d4: { x: CX - 160, z: 130 }, d5: { x: CX + 200, z: -78 }, d6: { x: CX - 30, z: 62 } };
export const FOOD_NAME: Record<string, [string, string, string]> = { k0: ['Restaurant, Nakfa Street', 'ቤት መግቢ፣ ጎደና ንቕፋ', 'ምግብ ቤት፣ ንቅፋ ጎዳና'], d1: ['Bahti Meskerem Square', 'ባሕቲ መስከረም', 'ባሕቲ መስከረም አደባባይ'], d2: ['Market, Nakfa Street', 'ዕዳጋ፣ ጎደና ንቕፋ', 'ገበያ፣ ንቅፋ ጎዳና'], d3: ['South Street, east', 'ደቡባዊ ጎደና፣ ምብራቕ', 'ደቡብ ጎዳና፣ ምሥራቅ'], d4: ['Mereb Street, west', 'ጎደና መረብ፣ ምዕራብ', 'መረብ ጎዳና፣ ምዕራብ'], d5: ['Nakfa Street, far east', 'ጎደና ንቕፋ፣ ርሑቕ ምብራቕ', 'ንቅፋ ጎዳና፣ ሩቅ ምሥራቅ'], d6: ['South Street, middle', 'ደቡባዊ ጎደና፣ ማእከል', 'ደቡብ ጎዳና፣ መሃል'] };
/** The food stand on Harnet Avenue, where deliveries are given. */
export const FOOD = { x: CX + 100, z: 10.5 };
/** Places for car jobs, in game metres: the same as the server's checkpoints. */
export const CHECKPOINTS: Record<string, { x: number; z: number }> = { c1: { x: CX - 200, z: 0 }, c2: { x: CX - 120, z: 0 }, c3: { x: CX - 50, z: 0 }, c4: { x: CX + 20, z: 0 }, c5: { x: CX + 90, z: 0 }, c6: { x: CX + 160, z: 0 }, c7: { x: CX - 50, z: -78 }, c8: { x: CX + 160, z: -78 } };
export const CHECKPOINT_NAME: Record<string, [string, string, string]> = { c1: ['Sematat crossing', 'መስቀለኛ ሰማታት', 'ሰማታት መስቀለኛ'], c2: ['Harnet, west crossing', 'ሓርነት፣ ምዕራባዊ መስቀለኛ', 'ሐርነት፣ ምዕራብ መስቀለኛ'], c3: ['Harnet, first crossing', 'ሓርነት፣ ቀዳማይ መስቀለኛ', 'ሐርነት፣ የመጀመሪያ መስቀለኛ'], c4: ['Harnet, middle crossing', 'ሓርነት፣ ማእከላይ መስቀለኛ', 'ሐርነት፣ መካከለኛ መስቀለኛ'], c5: ['Harnet, east crossing', 'ሓርነት፣ ምብራቓዊ መስቀለኛ', 'ሐርነት፣ ምሥራቅ መስቀለኛ'], c6: ['Harnet, far east crossing', 'ሓርነት፣ ርሑቕ ምብራቕ', 'ሐርነት፣ ሩቅ ምሥራቅ'], c7: ['Nakfa Street crossing', 'መስቀለኛ ጎደና ንቅፋ', 'ንቅፋ ጎዳና መስቀለኛ'], c8: ['Nakfa Street, east', 'ጎደና ንቅፋ፣ ምብራቕ', 'ንቅፋ ጎዳና፣ ምሥራቅ'] };
export interface Parked { id: string; vehicle: VehicleId; x: number; z: number; h: number; tint: string }
/** Cars at the kerb of Harnet Avenue, between the side streets. They belong to nobody who plays. */
export const PARKED: readonly Parked[] = [{ id: 'p1', vehicle: 'city', x: CX - 85, z: 7.1, h: Math.PI / 2, tint: '#9c4a3a' }, { id: 'p2', vehicle: 'family', x: CX - 15, z: 7.1, h: -Math.PI / 2, tint: '#4b5f7d' }, { id: 'p3', vehicle: 'city', x: CX + 55, z: 7.1, h: Math.PI / 2, tint: '#efe8d8' }, { id: 'p4', vehicle: 'city', x: CX + 125, z: 7.1, h: -Math.PI / 2, tint: '#7fa7a8' }, { id: 'p5', vehicle: 'family', x: CX - 85, z: -7.1, h: -Math.PI / 2, tint: '#8c6b2c' }, { id: 'p6', vehicle: 'city', x: CX - 15, z: -7.1, h: Math.PI / 2, tint: '#555d66' }];
/** The car dealer's stand, where cars are bought and fuelled and jobs are given. */
export const DEALER = { x: CX - 172, z: 10.5 };
/** The casino, east of the middle on the south side of Harnet Avenue. */
export const CASINO = { x: CX + 182, z: 10.5 };
/** Where the police wait, and where somebody caught is let out. */
export const POLICE_BASE = { x: CX - 120, z: -6 }, RELEASE = { x: CX - 120, z: 11, h: 0 };

export class Drive {
  speed = 0; roll = 0; blocked = 0;
  constructor(public x: number, public z: number, public h: number, public spec: Spec, public tint: string, public kind: 'car' | 'taxi' | 'moto' = 'car') {}
  /** One step. `throttle` and `steer` are between -1 and 1 (steer 1 is to the right). Returns how hard it hit something. */
  step(dt: number, throttle: number, steer: number, brake: boolean, world: World, feet: number, fuel = true) {
    const s = this.spec, up = fuel ? throttle : Math.min(0, throttle);
    if (brake) this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), 12 * dt);
    else if (up > 0.05) this.speed += (this.speed < 0 ? 12 : s.accel * Math.max(0.15, 1 - this.speed / s.top)) * up * dt;
    else if (up < -0.05) this.speed += (this.speed > 0.5 ? -11 : -3.5) * -up * dt;
    else this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), (1.2 + Math.abs(this.speed) * 0.25) * dt);
    this.speed = clamp(this.speed, -4.5, s.top);
    this.h -= (Math.abs(this.speed) > 0.2 ? (this.speed / 2.6) * Math.tan((steer * 0.62) / (1 + Math.abs(this.speed) * 0.09)) * dt : 0);
    const f = Math.sin(this.h), g = Math.cos(this.h); let nx = this.x + f * this.speed * dt, nz = this.z + g * this.speed * dt, hit = 0;
    for (const o of [1.15, -1.15]) { const r = world.resolve(nx + f * o, nz + g * o, feet, 1.3, 0.85, 0.3), dx = r.x - (nx + f * o), dz = r.z - (nz + g * o); if (r.hit) { nx += dx; nz += dz; hit = Math.max(hit, Math.hypot(dx, dz) * 20); } }
    this.roll += Math.hypot(nx - this.x, nz - this.z); this.x = nx; this.z = nz; if (hit > 0.2) this.speed *= 0.55; return Math.min(hit, 10);
  }
  collider(): Collider { const m = this.kind === 'moto'; return { kind: 'box', x: this.x, z: this.z, hw: m ? 0.4 : 0.8, hd: m ? 1.05 : 1.95, rot: this.h, base: -0.5, top: 1.45, camera: true }; }
}
/** Police cars chase whoever is wanted. They are slower than the family car, so it is possible to get away. */
export class Police extends Drive {
  private stuck = 0; private back = 0; private path: Pt[] = []; private think = 0;
  constructor(x: number, z: number, h: number) { super(x, z, h, { top: 13.5, accel: 6, tint: '#2f4f9c', price: 0, tank: 0, metres: 1 }, '#2f4f9c', 'taxi'); }
  /** The next point to drive at, and how far there is still to go. */
  private aim(dt: number, to: Pt, world: World, feet: number) {
    this.think -= dt;
    if (this.think <= 0) { this.think = 0.5; this.path = clearWay(this, to, world, feet) ? [to] : route(this, to); while (this.path.length > 1 && clearWay(this, this.path[1], world, feet)) this.path.shift(); }
    this.path[this.path.length - 1] = to;
    while (this.path.length > 1 && Math.hypot(this.path[0].x - this.x, this.path[0].z - this.z) < 4) this.path.shift();
    let left = 0, from: Pt = this; for (const q of this.path) { left += Math.hypot(q.x - from.x, q.z - from.z); from = q; }
    return { at: this.path[0], left };
  }
  chase(dt: number, tx: number, tz: number, world: World, feet: number) {
    const real = Math.hypot(tx - this.x, tz - this.z), { at, left } = this.aim(dt, { x: tx, z: tz }, world, feet), dx = at.x - this.x, dz = at.z - this.z, diff = turnTo(this.h, Math.atan2(dx, dz));
    if (this.back > 0) { this.back -= dt; this.step(dt, -1, diff > 0 ? 1 : -1, false, world, feet); return real; }
    const corner = this.path.length > 1 ? 4 + Math.hypot(dx, dz) * 0.6 : this.spec.top, lim = Math.min(this.spec.top, corner, Math.abs(diff) > 0.7 ? 4.5 : this.spec.top, Math.max(0, (left - 3.5) * 0.9 + 1));
    const hit = this.step(dt, this.speed < lim ? 1 : 0, clamp(-diff * 2, -1, 1), this.speed > lim * 1.15 + 1 || left < 2.5, world, feet);
    this.stuck = this.speed < 1 && left > 4 ? this.stuck + dt : 0; if (this.stuck > 1.1) { this.back = 1.1; this.stuck = 0; this.think = 0; } else if (hit > 3) this.think = 0; return real;
  }
}
