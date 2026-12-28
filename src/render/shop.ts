/** The player's shop on Harnet Avenue: empty, grocery, cafe or clothes shop, in three sizes, with as many goods as there really are. */
import * as THREE from 'three';
import { rng } from '../core/math';
import { CAFE_TABLES, RACKS } from '../city/shop';
import { COUNTER, DOOR_C, KERB, ROOM_H, WALL_C, roomOf } from '../city/plan';
import { Builder, mul, pose, release } from './geometry';
import type { ShopLook } from './view';

const WOOD = '#8a5f3a', DARK = '#5a3b26', PALE = '#efe6d2', RED = '#a4342a', GOLD = '#d8a23a', TEAL = '#2f6f69', BRIGHT = ['#b23a2a', '#d29a2e', '#2f6f69', '#e9d9b4', '#7a8d6b', '#54708c', '#c65b46'], CLOTH = ['#b5533c', '#54708c', '#d2a848', '#7a8d6b', '#8a5a76', '#f1e6cf', '#3f5d56'];
/** A board with things on it. `share` says how much of it is filled. */
function shelf(b: Builder, m: THREE.Matrix4, wide: number, share: number, trade: string, r: () => number) {
  b.box(wide, 0.05, 0.4, m, WOOD); const n = Math.floor(wide / 0.34), on = Math.round(n * share); for (let i = 0; i < on; i++) { const x = (i + 0.5) * (wide / n) - wide / 2, c = Math.floor(r() * 7), h = 0.2 + r() * 0.16;
    if (trade === 'clothes') for (let k = 0; k < 3; k++) b.box(0.27, 0.07, 0.32, mul(m, pose(x, 0.06 + k * 0.075, 0)), CLOTH[(c + k) % 7]); else if (trade === 'cafe') { if (i % 3) { b.tube(0.055, 0.045, 0.09, mul(m, pose(x, 0.07, 0.06)), PALE, 10); b.tube(0.055, 0.045, 0.09, mul(m, pose(x, 0.16, 0.06)), PALE, 10); } else b.tube(0.08, 0.08, h, mul(m, pose(x, h / 2 + 0.03, 0)), BRIGHT[c], 12); }
    else if (i % 3 === 1) b.tube(0.07, 0.08, h, mul(m, pose(x, h / 2 + 0.03, 0)), BRIGHT[c], 10); else b.box(0.24, h, 0.26, mul(m, pose(x, h / 2 + 0.03, 0)), BRIGHT[c]); }
}
export class ShopView {
  private group = new THREE.Group(); private hinge = new THREE.Group(); private mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }); private inside: THREE.Mesh | null = null; private key = '-';
  constructor(scene: THREE.Object3D, private shadows: boolean, private signs: Record<string, THREE.Mesh>) {
    const o = roomOf('shop'); this.group.position.set(o.x, KERB, o.z); this.group.rotation.y = o.rot; const d = new Builder(); d.box(DOOR_C - 0.08, 0.7, 0.07, pose((DOOR_C - 0.08) / 2, 0.38, 0), '#7a2f26'); for (const x of [0.07, DOOR_C - 0.15]) d.box(0.13, 2.5, 0.08, pose(x, 1.27, 0), '#7a2f26'); d.box(DOOR_C - 0.08, 0.13, 0.08, pose((DOOR_C - 0.08) / 2, 2.45, 0), '#7a2f26'); d.box(DOOR_C - 0.3, 1.65, 0.02, pose((DOOR_C - 0.08) / 2, 1.55, 0), '#9fb9bd'); d.add(new THREE.SphereGeometry(0.05, 10, 8).scale(1, 1, 2.2), pose(DOOR_C - 0.17, 1.15, 0), GOLD);
    const m = new THREE.Mesh(d.build(), this.mat); m.castShadow = shadows; this.hinge.add(m); this.hinge.position.set(-DOOR_C / 2 + 0.04, 0, o.d / 2 - 0.17); this.group.add(this.hinge); for (const q of Object.values(signs)) this.group.add(q); scene.add(this.group);
  }
  update(s: ShopLook | null, open: number) {
    this.hinge.rotation.y = open * 1.7; const key = s ? `${s.trade}${s.shelves}${s.decor}${s.full}` : ''; if (key === this.key) return; this.key = key; for (const [k, m] of Object.entries(this.signs)) m.visible = k === (s?.trade ?? 'none');
    if (this.inside) { this.group.remove(this.inside); this.inside.geometry.dispose(); } this.inside = new THREE.Mesh(this.build(s), this.mat); this.inside.castShadow = this.shadows; this.inside.receiveShadow = true; this.group.add(this.inside);
  }
  private build(s: ShopLook | null) {
    const o = roomOf('shop'), b = new Builder(), r = rng(77), f = o.d / 2, back = -f + WALL_C + 0.24, share = s ? s.full / 4 : 0; if (!s) { b.box(0.8, 0.6, 0.6, pose(-3.6, 0.3, 1, 0.4), '#b98d5a'); b.box(0.6, 0.45, 0.5, pose(-3.5, 0.82, 1.05, 0.7), '#a87b4f'); b.tube(0.02, 0.02, 1.5, pose(3.4, 0.75, -1, 0, 0.14), WOOD, 6); b.box(0.34, 0.24, 0.1, pose(3.4, 0.1, -1.1), GOLD); return b.build(); }
    const wide = [5, 8.4, o.w - 1.8][s.shelves - 1]; for (let y = 0; y < 3; y++) shelf(b, pose(0, 1.15 + y * 0.58, back), wide, y < share * 3.01 ? Math.min(1, share * 3 - y) : 0, s.trade, r); for (const x of [-1, 1]) b.box(0.06, 2, 0.4, pose((x * wide) / 2, 1.5, back), DARK);
    if (s.trade === 'cafe') {
      b.box(0.95, 0.5, 0.5, pose(-0.9, COUNTER + 0.31, -2.6), '#b9bcc0'); b.box(0.97, 0.06, 0.52, pose(-0.9, COUNTER + 0.58, -2.6), RED); for (const x of [-0.2, 0, 0.2]) b.tube(0.025, 0.025, 0.16, pose(-0.9 + x, COUNTER + 0.16, -2.32), '#2b2522', 8); if (share) for (let i = 0; i < 4; i++) { b.tube(0.13, 0.13, 0.09, pose(0.1 + i * 0.3, COUNTER + 0.09, -2.5), ['#f1e6cf', '#6b3a24', '#e8b8a8', '#d8a23a'][i], 14); b.add(new THREE.SphereGeometry(0.03, 8, 6), pose(0.1 + i * 0.3, COUNTER + 0.15, -2.5), RED); }
      for (const [x, z] of CAFE_TABLES.slice(0, s.shelves + 1)) { b.add(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 22), pose(x, 0.74, z), PALE); b.tube(0.05, 0.05, 0.72, pose(x, 0.37, z), '#26282b', 8); b.add(new THREE.CylinderGeometry(0.26, 0.28, 0.03, 16), pose(x, 0.03, z), '#26282b'); for (const k of [-1, 1]) { b.box(0.4, 0.05, 0.4, pose(x + k * 0.82, 0.45, z), RED); b.box(0.05, 0.48, 0.4, pose(x + k * 1.01, 0.72, z), RED); for (const p of [-1, 1]) for (const q of [-1, 1]) b.box(0.04, 0.44, 0.04, pose(x + k * 0.82 + p * 0.16, 0.22, z + q * 0.16), '#26282b'); } b.tube(0.04, 0.03, 0.07, pose(x + 0.14, 0.8, z), '#ffffff', 10); }
    } else {
      b.box(0.5, 0.3, 0.4, pose(-0.95, COUNTER + 0.2, -2.6), '#3a3230'); b.box(0.42, 0.16, 0.06, pose(-0.95, COUNTER + 0.42, -2.68, 0, -0.3), '#9fb9a4'); if (s.trade === 'grocery') { b.box(0.5, 0.05, 0.34, pose(0.6, COUNTER + 0.13, -2.6), '#b9bcc0'); b.tube(0.03, 0.05, 0.12, pose(0.6, COUNTER + 0.07, -2.6), DARK, 8); }
      for (const [x, z, hw, hd, top, from] of RACKS) { if (s.shelves < from) continue; const side = hw < hd, m = pose(x, 0, z, side ? (x < 0 ? Math.PI / 2 : -Math.PI / 2) : Math.PI), len = Math.max(hw, hd) * 2, rows = top > 1.2 ? 3 : 2; for (const e of [-1, 1]) b.box(0.05, top, 0.44, mul(m, pose((e * len) / 2, top / 2, 0)), DARK); for (let y = 0; y < rows; y++) shelf(b, mul(m, pose(0, 0.32 + y * 0.52, 0)), len, share, s.trade, r); }
      if (s.trade === 'clothes') for (const x of s.shelves > 1 ? [-3.2, 3.2] : [-3.2]) { b.tube(0.02, 0.02, 1.9, pose(x, 1.55, -0.4, 0, 0, Math.PI / 2), '#b9bcc0', 8); for (const e of [-1, 1]) b.tube(0.02, 0.02, 1.55, pose(x + e * 0.93, 0.78, -0.4), '#b9bcc0', 8); for (let i = 0; i < Math.round(9 * share); i++) { const c = CLOTH[(i * 3) % 7], q = pose(x - 0.8 + i * 0.2, 1.12, -0.4, 0.25); b.box(0.05, 0.75, 0.42, q, c); b.box(0.05, 0.14, 0.62, mul(q, pose(0, 0.29, 0)), c); } }
      if (s.trade === 'grocery' && share) for (let i = 0; i < 4; i++) b.add(new THREE.LatheGeometry([[0, 0], [0.24, 0.01], [0.29, 0.1], [0.27, 0.42], [0.22, 0.56], [0.25, 0.62], [0.2, 0.6], [0, 0.55]].map(([x, y]) => new THREE.Vector2(x, y)), 14), pose((i % 2 ? 1 : -1) * 2.7, 0.02, -2.3 - Math.floor(i / 2) * 0.75, i), ['#c9ab7b', '#b9925c', '#d6c092'][i % 3]);
    }
    if (s.decor > 1) { b.box(3.4, 0.02, 2.2, pose(0, 0.035, 1.9), '#7a2f3e'); for (let i = 0; i < 6; i++) b.box(0.1, 0.022, 2.2, pose(-1.5 + i * 0.6, 0.036, 1.9), i % 2 ? GOLD : PALE); for (const [x, z] of [[-1.7, 5.1], [1.7, 5.1]]) { b.tube(0.2, 0.15, 0.36, pose(x, 0.2, z), '#a4552f', 12); for (let i = 0; i < 9; i++) b.add(new THREE.SphereGeometry(0.1, 6, 5).scale(0.5, 2.6, 0.22), mul(pose(x, 0.62, z, i * 0.7), pose(0, 0, 0.12, 0, 0.5)), i % 2 ? '#5d7f3d' : '#6f9448'); } }
    if (s.decor > 2) { for (const x of [-3.4, -1.7, 0, 1.7, 3.4]) { b.tube(0.01, 0.01, 0.6, pose(x, ROOM_H - 0.36, 1.4), '#26282b', 5); b.add(new THREE.CylinderGeometry(0.06, 0.2, 0.18, 14), pose(x, ROOM_H - 0.72, 1.4), TEAL); } for (const e of [-1, 1]) { const m = pose(e * (o.w / 2 - WALL_C - 0.04), 2.35, 2.9, (-e * Math.PI) / 2); b.box(1.7, 0.9, 0.05, m, DARK); b.box(1.58, 0.78, 0.06, m, '#ecd2a4'); b.box(1.58, 0.24, 0.065, mul(m, pose(0, -0.27, 0)), '#a4693f'); for (let i = 0; i < 4; i++) b.box(0.05, 0.4, 0.07, mul(m, pose(-0.6 + i * 0.4, 0, 0)), '#6b7d52'); b.box(0.05, 0.16, o.d - 1, pose(e * (o.w / 2 - WALL_C - 0.02), 1.1, 0), GOLD); } }
    return b.build();
  }
  dispose() { release(this.group); this.mat.dispose(); this.group.removeFromParent(); }
}
