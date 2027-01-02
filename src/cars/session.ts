/** Everything about cars that happens while playing: parked and owned cars, driving, the police and car jobs. The server decides money, fines and what counts as caught. */
import { clamp } from '../core/math';
import type { Account } from '../server/economy';
import type { Collider } from '../world/colliders';
import type { World } from '../world/world';
import { C } from '../i18n/cars';
import { CHECKPOINTS, DEALER, Drive, PARKED, POLICE_BASE, Police, RELEASE, VEHICLES, type VehicleId } from './cars';
import type { Line } from '../village/dialogue';

export interface Extra { kind: 'car' | 'taxi' | 'moto'; tint: string; x: number; z: number; h: number; roll: number }
type Answer = { ok?: Record<string, unknown>; error?: string };
export interface Ctx { world: World; p: { x: number; z: number; y: number; speed: number }; place(x: number, z: number, h: number): void; act(a: string, b?: object): Promise<Answer>; say(l: Line): void; thud(power: number): void; me: Account | null; now: number }
export interface Job { n: number; stage: 'pickup' | 'deliver'; from: string; to: string }
const FAR = ['c6', 'c1', 'c2'] as const;
export class Cars {
  drive: Drive | null = null; car: { id: number; vehicle: VehicleId; stolen: boolean } | null = null; police: Police[] = []; fuel = 0; job: Job | null = null; busted: { fine: number } | null = null; taken = new Set<string>();
  readonly own = new Map<number, Drive>(); private arrest = 0; private away = 0; private chase = 0; private busy = false; private rep = { m: 0, s: 0 }; private warned = false;
  get driving() { return !!this.drive; }
  get wanted() { return this.police.length > 0; }
  /** Parked cars, own cars, the one being driven and the police: what is drawn. */
  extras(): Extra[] {
    const out: Extra[] = []; for (const k of PARKED) if (!this.taken.has(k.id)) out.push({ kind: 'car', tint: k.tint, x: k.x, z: k.z, h: k.h, roll: 0 });
    for (const d of this.own.values()) out.push(d); if (this.drive) out.push(this.drive); for (const q of this.police) out.push(q); return out;
  }
  /** Boxes that block walking and driving. A car does not block itself. */
  colliders(except?: Drive | null): Collider[] {
    const out: Collider[] = []; for (const k of PARKED) if (!this.taken.has(k.id)) out.push({ kind: 'box', x: k.x, z: k.z, hw: 0.8, hd: 1.95, rot: k.h, base: -0.5, top: 1.45, camera: true });
    for (const d of [...this.own.values(), ...(this.drive ? [this.drive] : []), ...this.police]) if (d !== except) out.push(d.collider()); return out;
  }
  /** Cars bought or taken stand near the car stand until somebody drives them. */
  sync(me: Account | null) {
    const g = me?.cars?.garage ?? []; let slot = 0;
    for (const e of g) { if (this.car?.id === e.id) continue; const spec = VEHICLES[e.vehicle as VehicleId], d = this.own.get(e.id); if (!spec) continue; if (!d) { this.own.set(e.id, new Drive(DEALER.x + 3 + 4.6 * slot, 7.1, Math.PI / 2, spec, e.stolen ? '#3b3b3b' : spec.tint, e.vehicle === 'moto' ? 'moto' : 'car')); } else d.tint = e.stolen ? '#3b3b3b' : spec.tint; slot++; }
    for (const id of [...this.own.keys()]) if (!g.some((e) => e.id === id)) this.own.delete(id);
    if (this.car && !g.some((e) => e.id === this.car!.id)) { this.drive = null; this.car = null; }
    const w = me?.cars?.wanted; if (!w) { if (this.police.length) this.police = []; this.arrest = this.away = 0; } this.warned &&= !!w;
  }
  nearOwn(x: number, z: number, r = 3.2) { let best: { id: number; d: Drive } | null = null, bd = r; for (const [id, d] of this.own) { const k = Math.hypot(d.x - x, d.z - z); if (k < bd) { bd = k; best = { id, d }; } } return best; }
  nearParked(x: number, z: number, r = 3) { let best: (typeof PARKED)[number] | null = null, bd = r; for (const k of PARKED) if (!this.taken.has(k.id)) { const d = Math.hypot(k.x - x, k.z - z); if (d < bd) { bd = d; best = k; } } return best; }
  enter(id: number, me: Account | null) {
    const d = this.own.get(id), e = me?.cars?.garage.find((g) => g.id === id); if (!d || !e) return false; this.own.delete(id); this.drive = d; this.car = { id, vehicle: e.vehicle as VehicleId, stolen: e.stolen }; this.fuel = e.fuel; this.rep = { m: 0, s: 0 }; return true;
  }
  /** Takes a parked car after the server has agreed. */
  take(spot: (typeof PARKED)[number], id: number) { this.taken.add(spot.id); this.drive = new Drive(spot.x, spot.z, spot.h, VEHICLES[spot.vehicle], '#3b3b3b'); this.car = { id, vehicle: spot.vehicle, stolen: true }; this.fuel = 10; this.rep = { m: 0, s: 0 }; this.chase = 20; }
  /** Takes a car stopped in the traffic after the server has agreed. */
  takeAt(x: number, z: number, h: number, vehicle: VehicleId, tint: string, id: number) { this.drive = new Drive(x, z, h, VEHICLES[vehicle], tint); this.car = { id, vehicle, stolen: true }; this.fuel = 12; this.rep = { m: 0, s: 0 }; this.chase = 20; }
  exit() {
    const d = this.drive; if (!d || !this.car) return; const s = Math.sin(d.h), c = Math.cos(d.h); this.own.set(this.car.id, d); this.drive = null; d.speed = 0; this.car = null; return { x: d.x - c * 2.1, z: d.z + s * 2.1 };
  }
  clear() { this.drive = null; this.car = null; this.police = []; this.own.clear(); this.taken.clear(); this.job = null; this.arrest = this.away = 0; }
  /** The player's own car, one step. */
  driveStep(dt: number, throttle: number, steer: number, brake: boolean, ctx: Ctx) {
    const d = this.drive!, spec = d.spec, out = this.fuel <= 0, base = ctx.world.moving; ctx.world.moving = [...base, ...this.colliders(d)];
    const x0 = d.x, z0 = d.z, hit = d.step(dt, throttle, steer, brake, ctx.world, ctx.p.y, !out); ctx.world.moving = base; if (hit > 1.2) ctx.thud(hit);
    const m = Math.hypot(d.x - x0, d.z - z0); this.fuel = Math.max(0, this.fuel - m / spec.metres); this.rep.m += m; this.rep.s += dt; ctx.place(d.x, d.z, d.h);
    if (out && throttle > 0.3 && !this.warned) { this.warned = true; ctx.say(C.noFuel); } if (!out) this.warned = false;
    if (this.rep.s >= 12) void this.report(ctx);
    this.jobs(ctx);
  }
  /** Tells the server how far the car has gone since the last time. */
  private async report(ctx: Ctx) {
    if (!this.car) return; const r = { car: this.car.id, metres: Math.round(this.rep.m), secs: Math.round(this.rep.s) }; if (r.secs < 1) return; this.rep = { m: 0, s: 0 }; await ctx.act('drive', r);
  }
  /** Reaching a place with a job: the first starts the clock, the second pays. */
  private jobs(ctx: Ctx) {
    const j = this.job, d = this.drive; if (!j || !d || this.busy) return; const t = CHECKPOINTS[j.stage === 'pickup' ? j.from : j.to];
    if (Math.hypot(d.x - t.x, d.z - t.z) > 6) return; this.busy = true;
    if (j.stage === 'pickup') void this.report(ctx).then(() => ctx.act('carStart', { n: j.n, car: this.car?.id })).then((a) => { this.busy = false; if (a.ok) { j.stage = 'deliver'; ctx.say(C.deliver); } else this.job = null; });
    else void this.report(ctx).then(() => ctx.act('carFinish', { n: j.n })).then((a) => { this.busy = false; this.job = null; if (a.ok) { this.fuel = Math.min(this.fuel, Number(a.ok.fuel ?? this.fuel)); ctx.say(C.jobDone); } });
  }
  /** The police: they start when the server says somebody is wanted, chase, and catch or lose the player. */
  watch(dt: number, ctx: Ctx, onBusted: (fine: number) => void) {
    const me = ctx.me, w = me?.cars?.wanted; this.chase -= dt;
    if (this.drive && this.car?.stolen && !w && this.chase <= 0 && !this.busy && this.drive.speed > 2) { this.busy = true; this.chase = 20; void ctx.act('chase').then(() => { this.busy = false; }); }
    if (!w) return; const px = ctx.p.x, pz = ctx.p.z;
    if (!this.police.length) { const at = FAR.map((k) => CHECKPOINTS[k]).concat([POLICE_BASE]).sort((a, b) => Math.hypot(b.x - px, b.z - pz) - Math.hypot(a.x - px, a.z - pz)).find((k) => Math.hypot(k.x - px, k.z - pz) > 45) ?? POLICE_BASE; const n = Math.min(3, Math.max(1, me?.cars?.stars ?? 2)); this.police = [new Police(at.x, at.z + 3, Math.PI / 2), new Police(at.x - 7, at.z - 3, Math.PI / 2), new Police(at.x + 7, at.z - 3, Math.PI / 2)].slice(0, n); ctx.say(C.police); }
    let near = 999; const base = ctx.world.moving;
    for (const q of this.police) { ctx.world.moving = [...base, ...this.colliders(q), ...(this.drive ? [] : [])]; near = Math.min(near, q.chase(dt, px, pz, ctx.world, ctx.p.y)); } ctx.world.moving = base;
    const slow = (this.drive ? Math.abs(this.drive.speed) : ctx.p.speed) < 5.5; this.arrest = near < 5.2 && slow ? this.arrest + dt : Math.max(0, this.arrest - dt);
    if (this.arrest > 1 && ctx.now - w > 6500 && !this.busy) { this.busy = true; void ctx.act('arrest').then((a) => { this.busy = false; if (a.ok) { this.drive = null; this.car = null; this.taken.clear(); this.police = []; if (this.job) this.job.stage = 'pickup'; this.arrest = 0; onBusted(Number(a.ok.fine ?? 0)); } else this.arrest = 0.4; }); }
    this.away = near > 55 ? this.away + dt : 0; if (this.away > 7 && ctx.now - w > 46000 && !this.busy) { this.busy = true; void ctx.act('escape').then((a) => { this.busy = false; if (a.ok) { this.police = []; this.away = 0; ctx.say(C.gone); } }); }
  }
  release(ctx: Ctx) { ctx.place(RELEASE.x, RELEASE.z, RELEASE.h); }
}
export const steerOf = (x: number) => clamp(x, -1, 1);
