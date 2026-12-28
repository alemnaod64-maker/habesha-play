/**
 * The player's body: one skinned mesh on a humanoid skeleton, built in code.
 * It is a placeholder. Bone and clip names follow the old project's asset standard,
 * so a real GLB character can replace it without touching the game.
 */
import * as THREE from 'three';
import { clamp, damp, fbm, noise, smooth } from '../core/math';
import { RUN, SPRINT, WALK } from '../player/states';
import type { Outfit } from '../village/people';
import type { Pose as PoseName } from '../village/villager';
import type { Look } from '../save/save';
import { Builder, pose } from './geometry';
import { SKIN_COLORS, TRIM_COLORS } from './palette';


type V3 = [number, number, number];
const BONES: Record<string, [string | null, V3]> = {
  Hips: [null, [0, 0.94, 0]], Spine: ['Hips', [0, 1.06, 0]], Chest: ['Spine', [0, 1.23, 0]], Neck: ['Chest', [0, 1.475, -0.012]], Head: ['Neck', [0, 1.56, 0]],
};
for (const [s, k] of [['Left', 1], ['Right', -1]] as const) Object.assign(BONES, {
  [`${s}UpperArm`]: ['Chest', [k * 0.182, 1.415, 0]], [`${s}LowerArm`]: [`${s}UpperArm`, [k * 0.2, 1.145, 0]], [`${s}Hand`]: [`${s}LowerArm`, [k * 0.206, 0.895, 0.01]],
  [`${s}UpperLeg`]: ['Hips', [k * 0.092, 0.905, 0]], [`${s}LowerLeg`]: [`${s}UpperLeg`, [k * 0.095, 0.49, 0.004]], [`${s}Foot`]: [`${s}LowerLeg`, [k * 0.097, 0.085, -0.012]],
});
const NAMES = Object.keys(BONES), index = (n: string) => NAMES.indexOf(n);
export type Weights = [string, number][];
type Vert = { p: V3; w: Weights; c: THREE.Color };

export class Body {
  /** `d` is the level of detail. Villagers use fewer points than the player. */
  constructor(private d = 1, private bone: (name: string) => number = index) {}
  private p: number[] = []; private c: number[] = []; private si: number[] = []; private sw: number[] = []; private i: number[] = [];
  vert(v: Vert) {
    const w = v.w.filter((x) => x[1] > 0.001).sort((a, b) => b[1] - a[1]).slice(0, 4), t = w.reduce((a, x) => a + x[1], 0);
    this.p.push(...v.p); this.c.push(v.c.r, v.c.g, v.c.b);
    for (let k = 0; k < 4; k++) { this.si.push(w[k] ? this.bone(w[k][0]) : 0); this.sw.push(w[k] ? w[k][1] / t : 0); }
    return this.p.length / 3 - 1;
  }
  face(...n: number[]) { this.i.push(...n); }
  /** A closed tube through rings of points. */
  loft(full: number, round: number, f: (row: number, a: number) => Vert, cap = true) {
    const id: number[][] = [], rows = full > 12 ? Math.max(9, Math.round(full * this.d)) : full, around = Math.max(8, Math.round(round * this.d));
    for (let r = 0; r < rows; r++) id.push(Array.from({ length: around }, (_, k) => this.vert(f((r / (rows - 1)) * (full - 1), (k / around) * Math.PI * 2))));
    for (let r = 1; r < rows; r++) for (let k = 0; k < around; k++) { const n = (k + 1) % around; this.face(id[r - 1][k], id[r][k], id[r - 1][n], id[r - 1][n], id[r][k], id[r][n]); }
    if (cap) for (const r of [0, rows - 1]) for (let k = 1; k < around - 1; k++) r ? this.face(id[r][0], id[r][k + 1], id[r][k]) : this.face(id[r][0], id[r][k], id[r][k + 1]);
  }
  ball(at: V3, s: V3, w: Weights, c: THREE.Color, n = 10, shape?: (x: number, y: number, z: number) => { p?: V3; c?: THREE.Color; hide?: boolean }) {
    n = Math.max(4, Math.round(n * this.d)); const id: number[][] = [], hide = new Set<number>();
    for (let r = 0; r <= n; r++) { const row: number[] = []; for (let k = 0; k <= n * 1.3; k++) {
      const v = (r / n) * Math.PI, a = (k / Math.floor(n * 1.3)) * Math.PI * 2, x = Math.sin(v) * Math.sin(a), y = Math.cos(v), z = -Math.sin(v) * Math.cos(a), o = shape?.(x, y, z), q = o?.p ?? [x, y, z];
      const m = this.vert({ p: [at[0] + q[0] * s[0], at[1] + q[1] * s[1], at[2] + q[2] * s[2]], w, c: o?.c ?? c }); if (o?.hide) hide.add(m); row.push(m);
    } id.push(row); }
    for (let r = 1; r <= n; r++) for (let k = 1; k < id[0].length; k++) { const q = [id[r - 1][k - 1], id[r][k - 1], id[r - 1][k], id[r][k]]; if (q.every((m) => hide.has(m))) continue; this.face(q[0], q[2], q[1], q[2], q[3], q[1]); }
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4)); g.setIndex(this.i); g.computeVertexNormals();
    return g;
  }
}
/** Reads a value from a list of [height, value...] rows with smooth steps between them. */
function along(rows: number[][], y: number, k: number) {
  if (y >= rows[0][0]) return rows[0][k];
  for (let i = 1; i < rows.length; i++) if (y >= rows[i][0]) { const t = (y - rows[i][0]) / (rows[i - 1][0] - rows[i][0]), s = t * t * (3 - 2 * t); return rows[i][k] + (rows[i - 1][k] - rows[i][k]) * (s * 0.5 + t * 0.5); }
  return rows[rows.length - 1][k];
}
export const between = (a: string, b: string, t: number): Weights => [[a, 1 - t], [b, t]];
const spine = (y: number): Weights => (y > 1.4 ? between('Chest', 'Neck', smooth(1.44, 1.53, y)) : y > 1.15 ? between('Spine', 'Chest', smooth(1.12, 1.26, y)) : between('Hips', 'Spine', smooth(0.96, 1.1, y)));

function makeBody(look: Look, wear: Outfit, detail: number) {
  const woman = look.presentation === 'woman', long = woman || !!wear.long, cloth = new Body(detail), skin = new Body(detail), C = (h: string) => new THREE.Color(h);
  const tone = C(SKIN_COLORS[look.skin]), trim = C(TRIM_COLORS[look.trim]), white = C(wear.top ?? '#efe8d9'), shade = white.clone().multiplyScalar(0.78), legs = C(wear.legs ?? wear.top ?? '#efe8d9'), sole = C('#4b3020'), hair = C(wear.hair ?? '#17110e'), cover = wear.scarf ?? wear.cap, gold = C('#d6a73a');
  const pick = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, clamp(t, 0, 1));

  // Tunic or long dress. The skirt follows both legs, blended across the middle.
  const top = woman ? [[1.49, 0.062, 0.058, 0], [1.462, 0.105, 0.076, 0], [1.42, 0.16, 0.09, 0], [1.37, 0.17, 0.104, 0.004], [1.29, 0.158, 0.122, 0.014], [1.12, 0.128, 0.098, 0], [0.98, 0.162, 0.122, -0.008], [0.7, 0.205, 0.17, 0], [0.4, 0.25, 0.215, 0], [0.13, 0.292, 0.255, 0]]
    : long ? [[1.49, 0.064, 0.06, 0], [1.465, 0.115, 0.08, 0], [1.425, 0.178, 0.094, 0], [1.38, 0.192, 0.108, 0], [1.1, 0.172, 0.122, 0], [0.9, 0.18, 0.138, 0], [0.5, 0.2, 0.17, 0], [0.14, 0.222, 0.196, 0]] : [[1.49, 0.064, 0.06, 0], [1.465, 0.115, 0.08, 0], [1.425, 0.178, 0.094, 0], [1.38, 0.192, 0.108, 0], [1.29, 0.176, 0.12, 0.004], [1.1, 0.158, 0.106, 0], [0.95, 0.168, 0.118, 0], [0.7, 0.186, 0.142, 0], [0.56, 0.198, 0.156, 0]];
  const last = top[top.length - 1][0], rows = long ? 58 : 46;
  cloth.loft(rows, 52, (r, a) => {
    const y = 1.49 - (r / (rows - 1)) * (1.49 - last), low = smooth(1.0, last, y), fold = 1 + low * (woman ? 0.065 : 0.05) * Math.sin(a * (woman ? 11 : 8) + y * 2) + (noise(a * 3, y * 9, 4) - 0.5) * 0.025;
    const x = Math.sin(a) * along(top, y, 1) * fold, z = Math.cos(a) * along(top, y, 2) * fold + along(top, y, 3);
    let w = spine(y);
    if (y < 1.0) {
      const t = smooth(1.0, 0.74, y) * 0.92, left = smooth(-0.09, 0.09, x), knee = long ? smooth(0.62, 0.34, y) * 0.62 : 0;
      w = [['Hips', 1 - t], ['LeftUpperLeg', t * left * (1 - knee)], ['RightUpperLeg', t * (1 - left) * (1 - knee)], ['LeftLowerLeg', t * left * knee], ['RightLowerLeg', t * (1 - left) * knee]];
    }
    // Woven border at the hem and an embroidered line down the front.
    const hem = woman ? 0.075 : wear.top && !wear.long ? 0 : 0.04, edge = y - last, band = edge < hem ? (Math.sin(a * 26) > 0 && edge > hem * 0.3 && edge < hem * 0.75 ? gold : trim) : null;
    const front = z > 0 && Math.abs(Math.sin(a)) < (woman ? 0.13 : 0.07) && y > (woman ? last : 1.18), cross = woman && z > 0 && Math.abs(y - 0.62) < 0.05 && Math.abs(x) < 0.055;
    const c = band ?? (front || cross ? (Math.sin(y * 150) > 0.2 ? trim : gold) : pick(white, shade, Math.max(0, -Math.sin(a * (woman ? 11 : 8) + y * 2)) * low * 0.7));
    return { p: [x, y, z], w, c };
  }, false);
  // Belt
  if (woman) cloth.loft(5, 40, (r, a) => { const y = 1.15 - r * 0.014; return { p: [Math.sin(a) * (0.134 + (r % 4 ? 0.006 : 0)), y, Math.cos(a) * (0.105 + (r % 4 ? 0.006 : 0))], w: spine(y), c: r % 2 ? gold : trim }; });
  // Netsela: a light shawl over the left shoulder, crossing to the right hip.
  if (wear.shawl !== false) cloth.loft(17, 80, (r, a) => {
    const t = r / 16 - 0.5, s = Math.sin(a), k = Math.cos(a), y = 1.24 + s * 0.205 + t * 0.15 * (1 - s * 0.35), grow = 1.0 + 0.02 * Math.sin(a * 9 + r * 0.5), over = smooth(0.7, 1, s);
    const x = s * (0.186 + (woman ? -0.012 : 0.008)) * grow + over * -0.04 * (0.5 - t), z = k * (0.138 + (1 - Math.abs(s)) * 0.004) * grow;
    return { p: [x, Math.min(y, 1.485 + t * 0.03), z], w: spine(Math.min(y, 1.38)), c: Math.abs(t) > 0.42 ? trim : Math.abs(t) > 0.3 && Math.abs(t) < 0.36 ? gold : pick(white, shade, Math.sin(a * 9 + r * 0.5) * 0.5) };
  }, false);

  for (const [s, k] of [['Left', 1], ['Right', -1]] as const) {
    const U = `${s}UpperArm`, L = `${s}LowerArm`, H = `${s}Hand`, T = `${s}UpperLeg`, S = `${s}LowerLeg`, F = `${s}Foot`;
    const arm = [[1.458, 0.02, 0.025], [1.435, 0.046, 0.05], [1.39, 0.061, 0.066], [1.28, 0.056, 0.06], [1.14, 0.05, 0.052], [0.98, 0.047, 0.05], [0.93, 0.046, 0.05]], cx = (y: number) => k * (0.176 + (1.455 - y) * 0.06 - smooth(1.36, 1.46, y) * 0.045);
    cloth.loft(24, 16, (r, a) => { const y = 1.455 - (r / 23) * 0.525, f = 1 + 0.04 * Math.sin(y * 70 + a) * smooth(1.3, 1.0, y); return { p: [cx(y) + Math.sin(a) * along(arm, y, 1) * f, y, Math.cos(a) * along(arm, y, 2) * f], w: y > 1.36 ? between(U, 'Chest', smooth(1.38, 1.47, y - Math.sin(a) * k * 0.03) * 0.7) : between(L, U, smooth(1.1, 1.19, y)), c: y < 0.965 ? trim : pick(white, shade, Math.sin(y * 70 + a) * 0.35) }; });
    skin.loft(8, 14, (r, a) => { const y = 0.96 - r * 0.0125; return { p: [cx(y) + Math.sin(a) * (0.03 - r * 0.0007), y, 0.004 + Math.cos(a) * 0.027], w: between(H, L, smooth(0.87, 0.92, y)), c: tone }; });
    // Hand: palm, curled fingers, thumb.
    skin.ball([k * 0.209, 0.836, 0.012], [0.019, 0.05, 0.038], [[H, 1]], tone, 9);
    for (let f = 0; f < 4; f++) for (let q = 0; q < 3; q++) skin.ball([k * (0.21 - q * q * 0.004), 0.795 - q * 0.023 + Math.abs(f - 1.3) * 0.004, 0.04 - f * 0.018 + 0.002], [0.0095 - q * 0.0008, 0.017, 0.0092 - q * 0.0008], [[H, 1]], tone, 5);
    skin.ball([k * 0.2, 0.835, 0.052], [0.0105, 0.027, 0.0115], [[H, 1]], tone, 6); skin.ball([k * 0.197, 0.808, 0.058], [0.009, 0.02, 0.0095], [[H, 1]], tone, 5);
    // Legs: narrow white trousers, or bare shins under the dress.
    const leg = [[0.93, 0.07, 0.08, 0], [0.8, 0.076, 0.084, 0], [0.62, 0.069, 0.074, 0.002], [0.5, 0.058, 0.063, 0.006], [0.38, 0.052, 0.062, -0.01], [0.2, 0.042, 0.047, -0.01], [0.11, 0.04, 0.045, -0.01]];
    const lc = (y: number) => k * (0.092 + (0.93 - y) * 0.006);
    (woman ? skin : cloth).loft(30, 18, (r, a) => { const y = 0.93 - (r / 29) * 0.82, thin = woman ? 0.86 : 1 + 0.035 * Math.sin(y * 60 + a * 2) * smooth(0.6, 0.2, y); return { p: [lc(y) + Math.sin(a) * along(leg, y, 1) * thin, y, along(leg, y, 3) + Math.cos(a) * along(leg, y, 2) * thin], w: between(S, T, smooth(0.44, 0.54, y)), c: woman ? tone : pick(legs, legs.clone().multiplyScalar(0.78), 0.35 + Math.sin(y * 60 + a * 2) * 0.35) }; });
    const fx = k * 0.098;
    skin.ball([fx, 0.085, -0.012], [0.034, 0.048, 0.042], [[F, 0.7], [S, 0.3]], tone, 9); skin.ball([fx, 0.048, 0.06], [0.04, 0.033, 0.108], [[F, 1]], tone, 10);
    for (let q = 0; q < 5; q++) skin.ball([fx + k * (q * 0.0155 - 0.027), 0.031, 0.158 - q * q * 0.0028], [0.0095, 0.012, 0.018], [[F, 1]], tone, 5);
    cloth.loft(4, 26, (r, a) => { const z = Math.cos(a); return { p: [fx + Math.sin(a) * (0.043 + z * 0.006) * (r === 0 || r === 3 ? 0.94 : 1), 0.026 - r * 0.009, 0.05 + z * 0.13], w: [[F, 1]], c: sole }; });
    for (const [z, lift, w] of [[0.095, 0.061, 0.016], [0.0, 0.1, 0.012]] as const) cloth.loft(3, 18, (r, a) => ({ p: [fx + Math.sin(a) * 0.0455, 0.02 + (Math.cos(a) * 0.5 + 0.5) * lift * (1 + r * 0.02), z + (r - 1) * w], w: [[F, 1]], c: sole }), false);
  }

  // Neck and head
  skin.loft(8, 20, (r, a) => { const y = 1.56 - r * 0.0165; return { p: [Math.sin(a) * (0.053 + smooth(1.51, 1.45, y) * 0.03), y, -0.014 + Math.cos(a) * (0.056 + smooth(1.51, 1.45, y) * 0.014)], w: between('Neck', 'Head', smooth(1.52, 1.57, y)), c: tone.clone().multiplyScalar(0.94) }; });
  const HEAD: V3 = [0, 1.62, 0.008], bump = (x: number, y: number, px: number, py: number, sx: number, sy: number) => Math.exp(-(((x - px) / sx) ** 2) - ((y - py) / sy) ** 2);
  const skull = (x: number, y: number, z: number): V3 => {
    const f = smooth(0.1, 0.8, z), jaw = smooth(0.05, -0.95, y); let X = x * (0.076 - jaw * (woman ? 0.026 : 0.02)), Y = y * 0.112, Z = z * (0.094 - jaw * 0.012 * (z < 0 ? 2.4 : 0));
    X *= 1 + bump(Math.abs(x), y, 0.75, -0.15, 0.35, 0.22) * 0.05 * f;
    Z += f * (bump(x, y, 0, -0.17, 0.15, 0.11) * 0.0215 + bump(x, y, 0, 0.02, 0.085, 0.2) * 0.0115 - bump(Math.abs(x), y, 0.42, 0.06, 0.2, 0.13) * 0.0125 + bump(Math.abs(x), y, 0.4, 0.27, 0.32, 0.09) * 0.0045 + bump(x, y, 0, -0.45, 0.27, 0.055) * 0.0075 + bump(x, y, 0, -0.555, 0.22, 0.05) * 0.0075 - bump(x, y, 0, -0.503, 0.26, 0.018) * 0.0055 + bump(x, y, 0, -0.84, 0.3, 0.14) * 0.009);
    X += Math.sign(x) * bump(Math.abs(x), y, 0.15, -0.21, 0.07, 0.06) * 0.0045 * f; return [X, Y, Z];
  };
  const line = (x: number, z: number) => (z > 0 ? 0.5 + z * 0.12 + Math.abs(x) * -0.28 : 0.5 - smooth(0, -0.7, z) * (woman ? 1.25 : 1.05));
  const lip = tone.clone().lerp(C('#7a2f2b'), 0.42), rosy = tone.clone().lerp(C('#b5573a'), 0.22), brow = hair.clone();
  skin.ball(HEAD, [1, 1, 1], [['Head', 1]], tone, 54, (x, y, z) => {
    let c = tone; if (z > 0.3) { c = pick(c, rosy, bump(Math.abs(x), y, 0.5, -0.22, 0.22, 0.16)); c = pick(c, lip, (bump(x, y, 0, -0.45, 0.25, 0.05) + bump(x, y, 0, -0.555, 0.2, 0.05)) * 1.15); c = pick(c, brow, smooth(0.35, 0.75, bump(Math.abs(x), y - Math.abs(x) * 0.06, 0.42, 0.27, 0.24, woman ? 0.035 : 0.048))); c = pick(c, tone.clone().multiplyScalar(0.6), bump(Math.abs(x), y, 0.42, 0.06, 0.2, 0.1) * 0.65); }
    c = pick(c, hair, smooth(-0.05, 0.02, y - line(x, z)));
    if (!woman && z > -0.2) c = pick(c, hair, smooth(-0.35, -0.8, y) * 0.32 * (1 - bump(x, y, 0, -0.5, 0.25, 0.1)));
    return { p: skull(x, y, z), c };
  });
  for (const k of [-1, 1]) {
    const e: V3 = [k * 0.0305, 1.627, 0.0805];
    skin.ball(e, [0.0138, 0.0074, 0.0095], [['Head', 1]], C('#efe9e2'), 12); skin.ball([e[0], e[1], e[2] + 0.0062], [0.0064, 0.0064, 0.0042], [['Head', 1]], C('#1a0e09'), 8); skin.ball([e[0] + 0.0022, e[1] + 0.0025, e[2] + 0.0098], [0.0012, 0.0012, 0.0008], [['Head', 1]], C('#ffffff'), 4);
    cloth.loft(3, 10, (r, a) => ({ p: [e[0] + Math.sin(a) * 0.0165, e[1] + 0.0068 + Math.cos(a) * 0.0018 - Math.abs(Math.sin(a)) * 0.004, e[2] + 0.004 + r * 0.0028], w: [['Head', 1]], c: hair }));
    skin.ball([k * 0.0755, 1.612, -0.004], [0.008, 0.027, 0.017], [['Head', 1]], tone.clone().multiplyScalar(0.92), 9);
    if (woman) cloth.ball([k * 0.082, 1.578, 0], [0.006, 0.011, 0.006], [['Head', 1]], gold, 6);
  }
  cloth.ball(HEAD, [1, 1, 1], [['Head', 1]], hair, 60, (x, y, z) => {
    const q = skull(x, y, z), over = y - line(x, z), row = woman ? Math.abs(Math.sin(Math.atan2(x, y + 0.25) * 11)) : 0.6 + (fbm(x * 14, y * 14 + z * 9, 2, 3) - 0.5) * 1.2, g = 1 + smooth(-0.04, 0.12, over) * (woman ? 0.055 + row * 0.06 : 0.09 + row * 0.055) - smooth(-0.03, -0.12, over) * 0.05;
    return { p: [q[0] * g, q[1] * g, q[2] * g], hide: over < -0.16, c: cover ? pick(C(cover), C(cover).multiplyScalar(0.75), row * 0.6) : hair.clone().multiplyScalar(0.7 + row * 1.1) };
  });
  // Shuruba: tight braids on the crown that open out at the neck.
  if (wear.scarf) cloth.loft(20, 40, (r, a) => { const t = r / 19, y = 1.655 - t * 0.215, open = Math.max(0, Math.cos(a)), w = 0.082 + t * 0.04 + Math.sin(a * 7 + t * 5) * 0.005; return { p: [Math.sin(a) * w, y, -0.03 + Math.cos(a) * (0.07 + t * 0.035) - (t < 0.55 ? open * 0.06 : 0) - t * 0.004], w: between('Head', 'Chest', smooth(1.56, 1.45, y) * 0.75), c: t > 0.93 ? trim : pick(C(wear.scarf!), C(wear.scarf!).multiplyScalar(0.78), Math.sin(a * 7 + t * 5) * 0.5 + 0.3) }; }, false);
  else if (woman) cloth.loft(20, 44, (r, a) => { const t = r / 19, y = 1.665 - t * 0.225, w = 0.066 + Math.sin(t * 2.7) * 0.05, f = 1 + 0.075 * Math.sin(a * 15) + (noise(a * 6, y * 40, 6) - 0.5) * 0.12; return { p: [Math.sin(a) * w * f, y, -0.052 + Math.cos(a) * (0.036 + Math.sin(t * 2.7) * 0.022) * f - t * 0.012], w: between('Head', 'Neck', smooth(1.56, 1.45, y) * 0.5), c: hair.clone().multiplyScalar(0.75 + Math.max(0, Math.sin(a * 15)) * 1.1) }; });
  return { cloth: cloth.build(), skin: skin.build() };
}

// --- Animation clips -----------------------------------------------------------------
type Pose = { hips: V3; r: Record<string, V3> };
const both = (n: string, l: V3, r: V3) => ({ [`Left${n}`]: l, [`Right${n}`]: r });
/** Two-beat gait shared by walk, run and sprint. `t` runs from 0 to 1. */
function gait(t: number, o: { swing: number; knee: number; rest: number; arm: number; elbow: number; lean: number; bob: number; twist: number; toe: number; drop: number }): Pose {
  const f = t * Math.PI * 2, leg = (p: number): [V3, V3, V3] => { const s = Math.sin(p), hip = -o.swing * (s * 0.95 + 0.12), knee = o.rest + o.knee * Math.pow(Math.max(0, Math.cos(p + 0.55)), 1.4) + 0.1 * Math.max(0, s), push = Math.pow(Math.max(0, -Math.sin(p + 0.35)), 3); return [[hip - o.lean * 0.25, 0, 0], [knee, 0, 0], [-hip * 0.35 - knee * 0.42 + push * o.toe - Math.max(0, s) * 0.12, 0, 0]]; };
  const l = leg(f), r = leg(f + Math.PI), s = Math.sin(f);
  return { hips: [Math.cos(f) * 0.012, Math.cos(f * 2 + 0.5) * o.bob - o.drop, 0], r: {
    Hips: [o.lean * 0.4, -s * o.twist * 0.7, Math.cos(f) * 0.035], Spine: [o.lean * 0.35, s * o.twist * 0.6, -Math.cos(f) * 0.03], Chest: [o.lean * 0.25, s * o.twist, 0], Neck: [-o.lean * 0.4, -s * o.twist * 0.5, 0], Head: [-o.lean * 0.35, -s * o.twist * 0.4, 0],
    ...both('UpperLeg', l[0], r[0]), ...both('LowerLeg', l[1], r[1]), ...both('Foot', l[2], r[2]),
    ...both('UpperArm', [s * o.arm + o.arm * 0.12, 0, 0.09 + o.elbow * 0.05], [-s * o.arm + o.arm * 0.12, 0, -0.09 - o.elbow * 0.05]), ...both('LowerArm', [-o.elbow - Math.max(0, -s) * o.arm * 0.5, 0, 0], [-o.elbow - Math.max(0, s) * o.arm * 0.5, 0, 0]),
  } };
}
const still = (o: Partial<Record<string, V3>>, y = 0, z = 0): Pose => ({ hips: [0, y, z], r: o as Record<string, V3> });
const CLIPS: Record<PoseName, { seconds: number; loop: boolean; at(t: number): Pose }> = {
  idle: { seconds: 4.2, loop: true, at: (t) => { const b = Math.sin(t * 6.283), s = Math.sin(t * 6.283 + 1); return still({ Hips: [0, 0, s * 0.012], Spine: [0.02 + b * 0.012, 0, -s * 0.012], Chest: [b * 0.018, 0.02 * s, 0], Neck: [-b * 0.015, 0.05 * s, 0], Head: [-0.02, 0.1 * Math.sin(t * 6.283 + 0.4), 0], ...both('UpperArm', [0.05 + b * 0.012, 0, 0.07], [0.02 - b * 0.012, 0, -0.07]), ...both('LowerArm', [-0.24, 0, 0], [-0.2, 0, 0]), ...both('UpperLeg', [-0.05, 0.08, 0.02 - s * 0.012], [0.02, -0.1, -0.03 - s * 0.012]), ...both('LowerLeg', [0.07, 0, 0], [0.03, 0, 0]), ...both('Foot', [-0.02, 0, 0], [-0.05, 0, 0]) }, -0.003 + b * 0.002); } },
  walk: { seconds: 0.92, loop: true, at: (t) => gait(t, { swing: 0.5, knee: 0.95, rest: 0.08, arm: 0.42, elbow: 0.28, lean: 0.06, bob: 0.017, twist: 0.1, toe: 0.4, drop: 0.018 }) },
  run: { seconds: 0.66, loop: true, at: (t) => gait(t, { swing: 0.8, knee: 1.55, rest: 0.26, arm: 0.72, elbow: 1.25, lean: 0.2, bob: 0.036, twist: 0.17, toe: 0.6, drop: 0.035 }) },
  sprint: { seconds: 0.54, loop: true, at: (t) => gait(t, { swing: 1.02, knee: 1.85, rest: 0.3, arm: 1.02, elbow: 1.45, lean: 0.33, bob: 0.042, twist: 0.2, toe: 0.7, drop: 0.045 }) },
  jump: { seconds: 0.4, loop: false, at: (t) => still({ Spine: [0.05, 0, 0], Chest: [-0.05, 0, 0], ...both('UpperArm', [-1.0 * t - 0.3, 0, 0.45], [-0.8 * t - 0.2, 0, -0.45]), ...both('LowerArm', [-0.7, 0, 0], [-0.8, 0, 0]), ...both('UpperLeg', [-0.95 * t - 0.1, 0, 0], [0.15 * t, 0, 0]), ...both('LowerLeg', [1.15 * t + 0.1, 0, 0], [0.55 * t, 0, 0]), ...both('Foot', [0.35, 0, 0], [0.55, 0, 0]) }) },
  fall: { seconds: 0.8, loop: true, at: (t) => { const s = Math.sin(t * 6.283) * 0.07; return still({ Spine: [0.1, 0, 0], ...both('UpperArm', [-0.45 + s, 0, 0.85 + s], [-0.4 - s, 0, -0.85 - s]), ...both('LowerArm', [-0.5, 0, 0], [-0.55, 0, 0]), ...both('UpperLeg', [-0.5 + s, 0, 0.05], [-0.22 - s, 0, -0.05]), ...both('LowerLeg', [0.65, 0, 0], [0.45, 0, 0]), ...both('Foot', [0.25, 0, 0], [0.25, 0, 0]) }); } },
  land: { seconds: 0.34, loop: false, at: (t) => { const k = Math.sin(Math.min(1, 0.25 + t) * Math.PI) * 0.62; return still({ Spine: [k * 0.5, 0, 0], Head: [-k * 0.3, 0, 0], ...both('UpperArm', [k * 0.5, 0, 0.35 * k + 0.07], [k * 0.5, 0, -0.35 * k - 0.07]), ...both('LowerArm', [-0.3 - k * 0.6, 0, 0], [-0.3 - k * 0.6, 0, 0]), ...both('UpperLeg', [-k * 1.25, 0, 0.05], [-k * 1.25, 0, -0.05]), ...both('LowerLeg', [k * 2.1, 0, 0], [k * 2.1, 0, 0]), ...both('Foot', [-k * 0.85, 0, 0], [-k * 0.85, 0, 0]) }, -0.42 * k * k - 0.05 * k); } },
  talk: { seconds: 5.2, loop: true, at: (t) => { const a = t * 6.283, l = Math.max(0, Math.sin(a)) ** 0.7, r = Math.max(0, Math.sin(a * 2 + 2.4)) ** 0.8; return still({ Hips: [0, 0.03 * Math.sin(a), 0.012 * Math.sin(a)], Spine: [0.03, 0.05 * Math.sin(a), 0], Chest: [0.02, 0.05 * Math.sin(a + 0.5), 0], Neck: [0.03 * Math.sin(a * 3), 0, 0], Head: [0.05 * Math.sin(a * 3 + 1), 0.08 * Math.sin(a), 0.04 * Math.sin(a * 2)], ...both('UpperArm', [-0.1 - l * 0.45, 0, 0.1 + l * 0.12], [-0.06 - r * 0.4, 0, -0.1 - r * 0.1]), ...both('LowerArm', [-0.35 - l * 1.05, -0.3 * l, 0], [-0.3 - r * 0.95, 0.3 * r, 0]), ...both('Hand', [0, 0, 0.3 * l], [0, 0, -0.3 * r]), ...both('UpperLeg', [-0.05, 0.08, 0.02], [0.02, -0.1, -0.03]), ...both('LowerLeg', [0.07, 0, 0], [0.03, 0, 0]), ...both('Foot', [-0.02, 0, 0], [-0.05, 0, 0]) }, -0.003); } },
  hoe: { seconds: 1.9, loop: true, at: (t) => { const k = t < 0.55 ? smooth(0, 0.55, t) : 1 - smooth(0.55, 0.78, t), d = 1 - k; return still({ Hips: [0.1 + d * 0.22, 0, 0], Spine: [0.1 + d * 0.26, 0.08, 0], Chest: [0.06 + d * 0.16, 0.08, 0], Neck: [-0.05 - d * 0.1, 0, 0], ...both('UpperArm', [-0.75 - k * 1.25, 0, -0.12], [-0.6 - k * 1.15, 0, 0.1]), ...both('LowerArm', [-0.55 - k * 0.35, 0, 0], [-0.75 - k * 0.45, 0, 0]), ...both('UpperLeg', [-0.42 - d * 0.18, 0.1, 0.04], [0.12 - d * 0.2, -0.1, -0.05]), ...both('LowerLeg', [0.42 + d * 0.1, 0, 0], [0.24 + d * 0.12, 0, 0]), ...both('Foot', [-0.05, 0, 0], [-0.35, 0, 0]) }, -0.05 - d * 0.05); } },
  kick: { seconds: 0.34, loop: false, at: (t) => { const k = Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.95), s = -0.75 + t * 2.1; return still({ Hips: [-0.08 + t * 0.12, 0.2 - t * 0.4, 0], Spine: [0.1 - k * 0.16, -0.2 + t * 0.4, 0], ...both('UpperArm', [-0.7 * k, 0, 0.75], [0.5 * k, 0, -0.7]), ...both('LowerArm', [-0.5, 0, 0], [-0.5, 0, 0]), ...both('UpperLeg', [0.12, 0, 0.04], [-s, 0, -0.08]), ...both('LowerLeg', [0.22, 0, 0], [Math.max(0.05, 1.25 - t * 1.9), 0, 0]), ...both('Foot', [-0.1, 0, 0], [0.35, 0, 0]) }, -0.02); } },
  mount: { seconds: 0.8, loop: false, at: (t) => { const s = Math.sin(t * Math.PI); return still({ Hips: [0.35 * s, 0, 0], Spine: [0.35 * s, 0, 0], ...both('UpperArm', [-1.1, 0, 0.1], [-1.1, 0, -0.1]), ...both('LowerArm', [-0.5, 0, 0], [-0.5, 0, 0]), ...both('UpperLeg', [-0.9 * t, 0, 0.35 * t], [-0.9 * t + s * 0.9, 0, -0.35 * t - s * 0.95]), ...both('LowerLeg', [1.1 * t, 0, 0], [1.1 * t - s * 0.6, 0, 0]) }); } },
  ride: { seconds: 2.4, loop: true, at: (t) => { const b = Math.sin(t * 6.283); return still({ Hips: [-0.04, 0, 0], Spine: [0.06 + b * 0.02, 0, 0], Chest: [0.05, 0, 0], Neck: [-0.04, 0, 0], Head: [0, 0.05 * b, 0], ...both('UpperArm', [-0.5 + b * 0.02, 0, 0.13], [-0.5 + b * 0.02, 0, -0.13]), ...both('LowerArm', [-0.95, -0.28, 0], [-0.95, 0.28, 0]), ...both('UpperLeg', [-0.92, 0.42, 0.42], [-0.92, -0.42, -0.42]), ...both('LowerLeg', [1.12, 0, -0.26], [1.12, 0, 0.26]), ...both('Foot', [-0.22, 0, 0], [-0.22, 0, 0]) }); } },
  gallop: { seconds: 0.56, loop: true, at: (t) => { const b = Math.sin(t * 6.283); return still({ Hips: [0.28 + b * 0.07, 0, 0], Spine: [0.26 - b * 0.05, 0, 0], Chest: [0.14, 0, 0], Neck: [-0.22, 0, 0], Head: [-0.2 - b * 0.03, 0, 0], ...both('UpperArm', [-0.82 + b * 0.13, 0, 0.17], [-0.82 + b * 0.13, 0, -0.17]), ...both('LowerArm', [-0.85 - b * 0.12, -0.25, 0], [-0.85 - b * 0.12, 0.25, 0]), ...both('UpperLeg', [-1.22, 0.4, 0.42], [-1.22, -0.4, -0.42]), ...both('LowerLeg', [1.42 + b * 0.06, 0, -0.26], [1.42 + b * 0.06, 0, 0.26]), ...both('Foot', [-0.2, 0, 0], [-0.2, 0, 0]) }, 0.03 + b * 0.02); } },
  sit: { seconds: 4.6, loop: true, at: (t) => { const b = Math.sin(t * 6.283); return still({ Hips: [-0.06, 0, 0], Spine: [0.1 + b * 0.012, 0, 0], Chest: [0.06, 0, 0], Head: [0.0, Math.sin(t * 6.283 + 1) * 0.16, 0], ...both('UpperArm', [-0.42, 0, 0.09], [-0.42, 0, -0.09]), ...both('LowerArm', [-0.72, -0.12, 0], [-0.72, 0.12, 0]), ...both('UpperLeg', [-1.46, 0.14, 0], [-1.46, -0.14, 0]), ...both('LowerLeg', [1.5, 0, 0], [1.42, 0, 0]), ...both('Foot', [0.02, 0, 0], [0.1, 0, 0]) }, -0.4); } },
};
const NOMINAL: Partial<Record<PoseName, number>> = { walk: WALK, run: RUN, sprint: SPRINT };
function clip(name: PoseName) {
  const { seconds, loop, at } = CLIPS[name], n = 24, times = Array.from({ length: n + 1 }, (_, i) => (i / n) * seconds), poses = times.map((_, i) => at(loop && i === n ? 0 : i / n)), q = new THREE.Quaternion(), e = new THREE.Euler();
  const tracks: THREE.KeyframeTrack[] = NAMES.map((b) => new THREE.QuaternionKeyframeTrack(`${b}.quaternion`, times, poses.flatMap((p) => q.setFromEuler(e.set(...(p.r[b] ?? [0, 0, 0]), 'YXZ')).toArray())));
  tracks.push(new THREE.VectorKeyframeTrack('Hips.position', times, poses.flatMap((p) => [p.hips[0], BONES.Hips[1][1] + p.hips[1], p.hips[2]])));
  return new THREE.AnimationClip(name, seconds, tracks);
}

export class Character {
  readonly group = new THREE.Group();
  private mixer!: THREE.AnimationMixer; private actions = new Map<PoseName, THREE.AnimationAction>(); private now: PoseName = 'idle'; private lean = 0; private lastH = 0;
  private cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }); private skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, envMapIntensity: 0.8 });
  private meshes: THREE.SkinnedMesh[] = [];
  private tool: THREE.Mesh | null = null;
  constructor(look: Look, private shadows: boolean, private wear: Outfit = {}, private detail = 1, private hoe = false) { this.setLook(look); }
  set castShadow(on: boolean) { for (const m of this.meshes) m.castShadow = on && this.shadows; }
  setLook(look: Look) {
    this.clear();
    const bones = NAMES.map((n) => { const b = new THREE.Bone(); b.name = n; return b; });
    NAMES.forEach((n, i) => { const [parent, p] = BONES[n], o = parent ? BONES[parent][1] : [0, 0, 0]; bones[i].position.set(p[0] - o[0], p[1] - o[1], p[2] - o[2]); if (parent) bones[index(parent)].add(bones[i]); });
    const root = new THREE.Bone(); root.name = 'Root'; root.add(bones[0]); this.group.add(root); this.group.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton(bones, bones.map((_, i) => { const p = BONES[NAMES[i]][1]; return new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]); })), g = makeBody(look, this.wear, this.detail);
    for (const [geometry, m] of [[g.cloth, this.cloth], [g.skin, this.skin]] as const) { const s = new THREE.SkinnedMesh(geometry, m); s.bind(skeleton, new THREE.Matrix4()); s.castShadow = this.shadows; s.receiveShadow = true; s.frustumCulled = false; this.group.add(s); this.meshes.push(s); }
    if (this.hoe) {
      const b = new Builder(); b.tube(0.017, 0.015, 1.35, pose(0, -0.45, 0), '#8a6340', 6); b.box(0.13, 0.03, 0.24, pose(0, 0.88, 0.1, 0, 0.35), '#55565a');
      this.tool = new THREE.Mesh(b.build(), this.cloth); this.tool.position.set(0.0, -0.07, 0.03); this.tool.rotation.set(1.75, 0, 0); this.tool.castShadow = this.shadows; bones[index('RightHand')].add(this.tool);
    }
    this.mixer = new THREE.AnimationMixer(this.group); this.actions.clear();
    for (const s of Object.keys(CLIPS) as PoseName[]) { const a = this.mixer.clipAction(clip(s)); if (!CLIPS[s].loop) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } this.actions.set(s, a); }
    this.now = 'idle'; this.actions.get('idle')!.play();
  }
  /** Names of clips with any influence, for tests. */
  active() { return [...this.actions].filter(([, a]) => a.isRunning() && a.getEffectiveWeight() > 0.01).map(([s]) => s); }
  update(p: { state: PoseName; speed: number; grounded: boolean }, at: { x: number; y: number; z: number; h: number }, dt: number) {
    if (p.state !== this.now) {
      const from = this.actions.get(this.now)!, to = this.actions.get(p.state)!, gaitA = NOMINAL[this.now], gaitB = NOMINAL[p.state], fade = p.state === 'jump' || p.state === 'land' ? 0.09 : p.state === 'mount' ? 0.12 : p.state === 'kick' ? 0.06 : ['sit', 'talk', 'hoe', 'ride', 'gallop'].includes(p.state) || ['sit', 'talk', 'hoe', 'ride', 'gallop'].includes(this.now) ? 0.35 : 0.2;
      to.reset().setEffectiveWeight(1).play();
      // Keep the same foot forward when the pace changes.
      if (gaitA && gaitB) to.time = (from.time / CLIPS[this.now].seconds) * CLIPS[p.state].seconds;
      from.crossFadeTo(to, fade, false); this.now = p.state;
    }
    if (this.tool) this.tool.visible = this.now === 'hoe';
    const n = NOMINAL[this.now]; if (n) this.actions.get(this.now)!.setEffectiveTimeScale(clamp(p.speed / n, 0.45, 1.5));
    this.mixer.update(dt);
    const turn = dt > 0 ? Math.atan2(Math.sin(at.h - this.lastH), Math.cos(at.h - this.lastH)) / dt : 0; this.lastH = at.h;
    this.lean += (clamp(-turn * p.speed * 0.012, -0.2, 0.2) - this.lean) * damp(7, dt);
    this.group.position.set(at.x, at.y, at.z); this.group.rotation.set(0, at.h, p.grounded ? this.lean : 0);
  }
  private clear() { this.mixer?.stopAllAction(); for (const m of this.meshes) { m.geometry.dispose(); m.skeleton.dispose(); } this.tool?.geometry.dispose(); this.tool = null; this.meshes = []; this.group.clear(); }
  dispose() { this.clear(); this.cloth.dispose(); this.skin.dispose(); this.group.removeFromParent(); }
}
