/**
 * Donkeys and horses: one skinned mesh each on a four-legged skeleton, built in code. Placeholders for real models.
 * Legs move from the distance covered, so hooves do not slide, and every gait has its own order of footfalls.
 */
import * as THREE from 'three';
import type { Animal, Gait, Profile } from '../animals/animal';
import { clamp, damp, lerp, noise, smooth } from '../core/math';
import { Body, between, type Weights } from './character';

type V3 = [number, number, number];
const BONES: Record<string, [string | null, V3]> = { Body: [null, [0, 1.2, 0]], Neck: ['Body', [0, 1.36, 0.58]], Head: ['Neck', [0, 2.0, 1.16]], Tail: ['Body', [0, 1.4, -0.86]], Tail2: ['Tail', [0, 1.08, -1.0]] };
for (const [s, k] of [['L', 1], ['R', -1]] as const) Object.assign(BONES, {
  [`Ear${s}`]: ['Head', [k * 0.055, 2.12, 1.14]],
  [`F${s}1`]: ['Body', [k * 0.155, 1.16, 0.5]], [`F${s}2`]: [`F${s}1`, [k * 0.15, 0.64, 0.53]], [`F${s}3`]: [`F${s}2`, [k * 0.15, 0.17, 0.52]],
  [`H${s}1`]: ['Body', [k * 0.165, 1.2, -0.6]], [`H${s}2`]: [`H${s}1`, [k * 0.155, 0.64, -0.8]], [`H${s}3`]: [`H${s}2`, [k * 0.15, 0.17, -0.7]],
});
const NAMES = Object.keys(BONES), at = (n: string) => NAMES.indexOf(n);
/** Smooth value between rows, where t runs from 0 to the last row. */
const pick = (rows: number[][], t: number, k: number) => { const n = rows.length - 1, i = Math.min(n - 1, Math.floor(t)), f = t - i, p0 = rows[Math.max(0, i - 1)][k], p1 = rows[i][k], p2 = rows[i + 1][k], p3 = rows[Math.min(n, i + 2)][k]; return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); };
/** Tube along a curved line in the middle plane, or beside it. Rows are [y, z, half width, half height]. */
function pipe(b: Body, rows: number[][], steps: number, around: number, x: (t: number) => number, w: (t: number, p: V3) => Weights, c: (t: number, a: number, p: V3) => THREE.Color, wob = 0) {
  const n = rows.length - 1;
  b.loft(steps, around, (r, a) => {
    const t = (r / (steps - 1)) * n, e = 0.04, t0 = Math.max(0, t - e), t1 = Math.min(n, t + e), dy = pick(rows, t1, 0) - pick(rows, t0, 0), dz = pick(rows, t1, 1) - pick(rows, t0, 1), f = Math.atan2(-dz, -dy), s = Math.sin(a), k = Math.cos(a), q = 1 + (wob ? (noise(a * 4, t * 7, 3) - 0.5) * wob : 0), h = pick(rows, t, 3) * k * q;
    const p: V3 = [x(t) + s * pick(rows, t, 2) * q, pick(rows, t, 0) - Math.sin(f) * h, pick(rows, t, 1) + Math.cos(f) * h]; return { p, w: w(t, p), c: c(t, a, p) };
  });
}

function build(who: Profile) {
  const ass = who.kind === 'donkey', b = new Body(1, at), C = (h: string) => new THREE.Color(h), body = C(who.coat.body), dark = C(who.coat.dark), pale = C(who.coat.pale), mane = C(who.coat.mane), mix = (p: THREE.Color, q: THREE.Color, t: number) => p.clone().lerp(q, clamp(t, 0, 1)), fur = (p: V3) => 0.93 + noise(p[1] * 16 + p[0] * 9, p[2] * 16, 5) * 0.14;
  // Trunk, chest and neck in one skin, from the poll down the neck to the tail.
  const thick = ass ? 1.08 : 1, trunk = [[2.05, 1.14, 0.075, 0.12], [1.86, 1.0, 0.085, 0.165], [1.64, 0.83, 0.115, 0.23], [1.4, 0.62, 0.18, 0.31], [1.27, 0.38, 0.25, 0.345], [1.2, 0.05, 0.295 * thick, 0.35 * thick], [1.21, -0.32, 0.29 * thick, 0.33 * thick], [1.27, -0.64, 0.27, 0.3], [1.29, -0.86, 0.19, 0.22], [1.3, -0.99, 0.06, 0.08]];
  pipe(b, trunk, 46, 30, () => 0, (t) => (t < 0.5 ? between('Head', 'Neck', smooth(-0.3, 0.5, t)) : between('Neck', 'Body', smooth(1.7, 3.7, t))), (t, a, p) => {
    const belly = Math.max(0, Math.cos(a)); let c = mix(body, pale, t > 3.4 ? smooth(0.5, 0.95, belly) * (ass ? 0.85 : 0.25) : 0);
    if (ass) { const top = Math.abs(p[0]); if (t > 2.6 && Math.cos(a) < -0.8) c = mix(c, dark, smooth(0.045, 0.02, top) * 0.9); if (p[1] > 1.18 && Math.cos(a) < 0.35) c = mix(c, dark, smooth(0.055, 0.02, Math.abs(p[2] - 0.42)) * 0.85); }
    return c.multiplyScalar(fur(p));
  }, 0.03);
  for (const k of [-1, 1]) { b.ball([k * 0.095, 1.2, 0.68], [0.115, 0.19, 0.13], [['Body', 1]], body, 9); b.ball([k * 0.15, 1.18, 0.46], [0.12, 0.25, 0.17], [['Body', 0.6], [`F${k > 0 ? 'L' : 'R'}1`, 0.4]], body, 10); }
  // Head
  const long = ass ? 1.12 : 1, H = (y: number, z: number): [number, number] => [2.05 + (y - 2.05) * long, 1.14 + (z - 1.14) * long];
  const head = [[...H(2.13, 1.1), 0.05, 0.05], [...H(2.07, 1.19), 0.093, 0.125], [...H(1.96, 1.32), 0.1, 0.15], [...H(1.83, 1.45), 0.078, 0.112], [...H(1.72, 1.55), 0.063, 0.085], [...H(1.64, 1.63), 0.066, 0.078], [...H(1.58, 1.68), 0.04, 0.045]];
  pipe(b, head, 26, 22, () => 0, () => [['Head', 1]], (t, a, p) => { let c = mix(body, ass ? pale : dark, smooth(ass ? 3.6 : 4.1, ass ? 4.3 : 5.4, t) * (ass ? 0.95 : 0.6)); if (ass) c = mix(c, dark, smooth(5.2, 5.9, t) * 0.7); if (who.coat.star && Math.cos(a) < -0.55 && t > 1.2 && t < 2.5) c = mix(c, C('#f3efe8'), smooth(0.05, 0.03, Math.hypot(p[0], (t - 1.85) * 0.07))); return c.multiplyScalar(fur(p)); });
  for (const k of [-1, 1]) {
    const [ey, ez] = H(2.0, 1.31); if (ass) b.ball([k * 0.086, ey, ez], [0.02, 0.034, 0.038], [['Head', 1]], mix(body, pale, 0.6), 8); b.ball([k * 0.095, ey, ez], [0.017, 0.022, 0.026], [['Head', 1]], C('#120b08'), 8); b.ball([k * 0.108, ey + 0.008, ez + 0.008], [0.004, 0.004, 0.004], [['Head', 1]], C('#ffffff'), 4);
    const [ny, nz] = H(1.655, 1.655); b.ball([k * 0.054, ny + 0.012, nz], [0.013, 0.021, 0.017], [['Head', 1]], C('#1a100c'), 6);
    // Long ears are what makes a donkey a donkey.
    const E = `Ear${k > 0 ? 'L' : 'R'}`, l = ass ? 0.17 : 0.085, w = ass ? 0.042 : 0.034; b.ball([k * (0.06 + l * 0.22), 2.13 + l * 0.85, 1.125], [w, l, 0.02], [[E, 1]], mix(body, dark, ass ? 0.25 : 0.1), 9, (x, y, z) => ({ p: [x * (1 - Math.max(0, y) * 0.55), y, z - (1 - x * x) * 0.4 + 0.3], c: z > 0.1 && Math.abs(x) < 0.7 ? mix(pale, dark, 0.15) : y > 0.75 ? dark : undefined }));
  }
  // Mane, forelock and tail
  const locks = ass ? 20 : 26; for (let i = 0; i < locks; i++) { const t = (i / (locks - 1)) * 3.1, y = pick(trunk, t, 0), z = pick(trunk, t, 1), r = pick(trunk, t, 3), dy = pick(trunk, Math.min(9, t + 0.05), 0) - y, dz = pick(trunk, Math.min(9, t + 0.05), 1) - z, f = Math.atan2(-dz, -dy), side = ass ? 0 : 0.05 + (i % 3) * 0.012, up = ass ? 0.035 : -0.03; b.ball([side, y + Math.sin(f) * (r + up), z - Math.cos(f) * (r + up)], ass ? [0.016, 0.055, 0.045] : [0.03, 0.15 + (i % 4) * 0.018, 0.055], between('Neck', 'Body', smooth(1.7, 3.7, t)), mane.clone().multiplyScalar(0.85 + (i % 3) * 0.12), 6); }
  if (!ass) for (let i = -1; i <= 1; i++) b.ball([i * 0.022, 2.1, 1.235], [0.02, 0.09, 0.02], [['Head', 1]], mane, 6);
  const tail = ass ? [[1.38, -0.93, 0.03, 0.03], [1.2, -1.02, 0.022, 0.022], [1.0, -1.05, 0.02, 0.02], [0.86, -1.05, 0.05, 0.05], [0.66, -1.04, 0.045, 0.045], [0.55, -1.03, 0.01, 0.01]] : [[1.42, -0.92, 0.04, 0.04], [1.3, -1.05, 0.065, 0.06], [1.05, -1.1, 0.085, 0.075], [0.78, -1.1, 0.085, 0.075], [0.55, -1.08, 0.055, 0.05], [0.4, -1.06, 0.012, 0.012]];
  pipe(b, tail, 16, 12, () => 0, (t) => between('Tail', 'Tail2', smooth(1.2, 2.8, t)), (t, a) => (ass && t < 2.4 ? body : mane.clone().multiplyScalar(0.85 + Math.max(0, Math.sin(a * 5)) * 0.4)), ass ? 0 : 0.25);
  // Legs
  const leg = (F: 'F' | 'H', rows: number[][]) => { for (const [s, k] of [['L', 1], ['R', -1]] as const) { const A = `${F}${s}`, top = BONES[`${A}1`][1][0]; pipe(b, rows, 26, 14, (t) => top * (1 - Math.min(1, t / 3) * 0.07) - (F === 'H' ? k * 0.01 : 0), (_t, p) => (p[1] > 0.45 ? between(`${A}2`, p[1] > 1.12 ? 'Body' : `${A}1`, smooth(0.57, 0.71, p[1])) : between(`${A}3`, `${A}2`, smooth(0.12, 0.22, p[1]))), (_t, _a, p) => (p[1] < 0.085 ? C('#2a2019') : mix(body, ass ? pale : dark, smooth(0.95, 0.35, p[1]) * (ass ? 0.6 : 0.85)).multiplyScalar(fur(p)))); } };
  leg('F', [[1.3, 0.45, 0.09, 0.13], [1.1, 0.5, 0.095, 0.125], [0.88, 0.53, 0.068, 0.082], [0.66, 0.535, 0.053, 0.056], [0.6, 0.535, 0.05, 0.054], [0.42, 0.525, 0.034, 0.038], [0.24, 0.52, 0.037, 0.042], [0.17, 0.525, 0.042, 0.047], [0.1, 0.56, 0.044, 0.05], [0.075, 0.57, 0.056, 0.066], [0, 0.585, 0.066, 0.08]]);
  leg('H', [[1.42, -0.6, 0.1, 0.17], [1.18, -0.58, 0.13, 0.22], [0.95, -0.62, 0.092, 0.135], [0.78, -0.72, 0.056, 0.072], [0.65, -0.79, 0.048, 0.062], [0.54, -0.775, 0.041, 0.048], [0.36, -0.735, 0.036, 0.041], [0.2, -0.7, 0.041, 0.046], [0.11, -0.67, 0.044, 0.05], [0.075, -0.66, 0.056, 0.066], [0, -0.645, 0.066, 0.08]]);
  // Blanket, bridle and reins
  const cloth = C(who.coat.blanket), cream = C('#eadfc8'), gold = C('#d9ab3f'), cols = 25, rowsN = 13, id: number[][] = [];
  for (let r = 0; r < rowsN; r++) { const z = 0.34 - (r / (rowsN - 1)) * 0.72, t = 4.1 + (r / (rowsN - 1)) * 2.05; id.push([]); for (let k = 0; k < cols; k++) { const u = k / (cols - 1), a = Math.PI * (0.47 + u * 1.06), g = 1.055 + 0.01 * Math.sin(k * 1.9), edge = Math.min(u, 1 - u), c = edge < 0.05 || r === 0 || r === rowsN - 1 ? gold : edge < 0.12 ? cream : (k + r) % 6 === 0 ? cream : cloth; id[r].push(b.vert({ p: [Math.sin(a) * pick(trunk, t, 2) * g, pick(trunk, t, 0) - Math.cos(a) * pick(trunk, t, 3) * g, z], w: [['Body', 1]], c })); } }
  for (let r = 1; r < rowsN; r++) for (let k = 1; k < cols; k++) b.face(id[r - 1][k - 1], id[r][k - 1], id[r - 1][k], id[r - 1][k], id[r][k - 1], id[r][k]);
  pipe(b, [[1.62, 0.2, 0.05, 0.06], [1.62, 0.02, 0.13, 0.05], [1.61, -0.18, 0.14, 0.05], [1.64, -0.3, 0.1, 0.05]].map(([y, z, w, h]) => [ass ? y - 0.02 + 0.03 : y - 0.045, z, w, h]), 9, 14, () => 0, () => [['Body', 1]], () => C('#6b4128'));
  const strap = C('#3b2418'), band = (t: number) => { const e = 0.09, q = [t - e, t, t + e].map((k) => [pick(head, k, 0), pick(head, k, 1), pick(head, k, 2) * 1.09, pick(head, k, 3) * 1.07]); pipe(b, q, 4, 20, () => 0, () => [['Head', 1]], () => strap); }; band(3.7); band(1.05);
  const [by, bz] = H(1.7, 1.55); for (const k of [-1, 1]) pipe(b, [[by, bz, 0.007, 0.007], [1.68, 1.0, 0.007, 0.007], [1.7, 0.42, 0.007, 0.007]], 13, 5, (t) => k * (0.075 + Math.sin(t * 1.57) * 0.1 - t * 0.01), (t) => between('Head', 'Body', smooth(0.05, 1.9, t)), () => strap);
  return b.build();
}

interface Step { swing: number; bend: number; bob: number; rock: number; nod: number; stride: number; feet: [number, number, number, number] }
/** Footfalls for left hind, left front, right hind, right front, as parts of one stride. */
const GAITS: Record<Gait, Step> = {
  stand: { swing: 0, bend: 0, bob: 0, rock: 0, nod: 0, stride: 1.7, feet: [0, 0.25, 0.5, 0.75] }, graze: { swing: 0, bend: 0, bob: 0, rock: 0, nod: 0, stride: 1.7, feet: [0, 0.25, 0.5, 0.75] },
  walk: { swing: 0.36, bend: 0.62, bob: 0.012, rock: 0.012, nod: 0.06, stride: 1.75, feet: [0, 0.25, 0.5, 0.75] }, trot: { swing: 0.46, bend: 1.05, bob: 0.04, rock: 0.008, nod: 0.02, stride: 2.6, feet: [0, 0.5, 0.5, 0] },
  gallop: { swing: 0.74, bend: 1.35, bob: 0.06, rock: 0.085, nod: 0.1, stride: 5.2, feet: [0, 0.42, 0.12, 0.56] }, jump: { swing: 0.1, bend: 0.4, bob: 0, rock: 0, nod: 0, stride: 5.2, feet: [0, 0.5, 0.05, 0.55] },
};
export class Beast {
  readonly group = new THREE.Group(); readonly who: Profile; private inner = new THREE.Group(); private bones: Record<string, THREE.Bone> = {}; private mesh: THREE.SkinnedMesh; private s: Step = { ...GAITS.stand, feet: [...GAITS.stand.feet] }; private phase = 0; private down = 0; private air = 0; private time: number;
  /** Rise of the back right now, for the rider. */
  lift = 0; rock = 0;
  constructor(a: Animal, material: THREE.Material, shadows: boolean) {
    this.who = a.who; this.time = a.who.home.x; const list = NAMES.map((n) => { const b = new THREE.Bone(); b.name = n; this.bones[n] = b; return b; });
    NAMES.forEach((n, i) => { const [p, v] = BONES[n], o = p ? BONES[p][1] : [0, 0, 0]; list[i].position.set(v[0] - o[0], v[1] - o[1], v[2] - o[2]); if (p) this.bones[p].add(list[i]); });
    const g = build(a.who); this.mesh = new THREE.SkinnedMesh(g, material); this.mesh.castShadow = shadows; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.inner.add(list[0]); this.inner.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(list, NAMES.map((n) => new THREE.Matrix4().makeTranslation(-BONES[n][1][0], -BONES[n][1][1], -BONES[n][1][2]))), new THREE.Matrix4()); this.inner.add(this.mesh); this.inner.scale.setScalar(a.breed.size); this.group.add(this.inner); this.group.rotation.order = 'YXZ';
  }
  set shadow(on: boolean) { this.mesh.castShadow = on; }
  update(a: Animal, at: { x: number; y: number; z: number; h: number }, dt: number) {
    const { s, bones } = this, k = damp(6, dt), t = GAITS[a.gait], size = a.breed.size; this.time += dt;
    for (const n of ['swing', 'bend', 'bob', 'rock', 'nod', 'stride'] as const) s[n] = lerp(s[n], t[n], k); for (let i = 0; i < 4; i++) s.feet[i] = lerp(s.feet[i], t.feet[i], k);
    // Standing still, the legs settle. Turning on the spot still takes small steps.
    this.phase = (this.phase + (Math.max(a.speed, 0) * dt) / (s.stride * size)) % 1; const go = clamp(a.speed / 0.5, 0, 1), jump = (this.air = lerp(this.air, a.grounded ? 0 : 1, damp(12, dt))), f = this.phase * Math.PI * 2;
    ['HL', 'FL', 'HR', 'FR'].forEach((n, i) => {
      const p = f - s.feet[i] * Math.PI * 2, front = n[0] === 'F', swing = -Math.sin(p) * s.swing * go, lift = Math.pow(Math.max(0, Math.cos(p + 0.35)), 1.3) * s.bend * go;
      bones[`${n}1`].rotation.x = lerp(swing - (front ? lift * 0.32 : lift * 0.3), front ? -0.95 : 0.75, jump); bones[`${n}2`].rotation.x = lerp(front ? lift * 1.15 : lift * 0.75, front ? 1.5 : 0.35, jump); bones[`${n}3`].rotation.x = lerp(lift * 0.75 + Math.max(0, -Math.sin(p)) * 0.1 * go, 0.6, jump);
    });
    this.lift = (Math.cos(f * (a.gait === 'trot' ? 2 : a.gait === 'gallop' ? 1 : 2) + 0.6) * s.bob * go) * size; this.rock = Math.sin(f + 0.5) * s.rock * go;
    const breath = Math.sin(this.time * 1.6) * 0.006, graze = (this.down = lerp(this.down, a.gait === 'graze' ? 1 : 0, damp(1.8, dt))), chew = Math.sin(this.time * 5) * 0.03 * graze, reach = clamp((a.speed / a.breed.gallop - 0.45) * 0.55, 0, 0.32);
    bones.Body.position.y = 1.2 + this.lift / size + breath; bones.Body.rotation.x = -this.rock; bones.Body.rotation.z = Math.sin(f) * 0.012 * go;
    bones.Neck.rotation.x = graze * 1.52 + reach + Math.sin(f * 2 + 1) * s.nod * go + this.rock * 0.8 + Math.sin(this.time * 0.7) * 0.03 * (1 - go) - jump * 0.1; bones.Neck.rotation.y = Math.sin(this.time * 0.37) * 0.14 * (1 - go) * (1 - graze * 0.6);
    bones.Head.rotation.x = -graze * 0.42 - reach * 0.7 + chew - Math.sin(f * 2 + 1) * s.nod * 0.5 * go; for (const [n, q] of [['EarL', 1], ['EarR', -1]] as const) { bones[n].rotation.z = -q * (0.1 + 0.18 * Math.max(0, Math.sin(this.time * 0.9 + q * 2)) ** 6); bones[n].rotation.x = -reach * 1.8 + 0.25 * Math.max(0, Math.sin(this.time * 1.3 + q)) ** 10; }
    const flick = Math.max(0, Math.sin(this.time * 0.8)) ** 4; bones.Tail.rotation.set(0.1 + a.speed * 0.055, 0, Math.sin(this.time * 4.6) * 0.32 * flick + Math.sin(f) * 0.08 * go); bones.Tail2.rotation.set(a.speed * 0.03, 0, Math.sin(this.time * 4.6 - 0.8) * 0.4 * flick);
    this.group.position.set(at.x, at.y, at.z); this.group.rotation.set(-a.pitch, at.h, 0);
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.skeleton.dispose(); this.group.removeFromParent(); }
}
