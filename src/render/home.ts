/** The player's room in Asmara: three ways of furnishing it, and a door that opens. Shapes are built in code for now. */
import * as THREE from 'three';
import { BACK, MORE, PIECES, SIDE, type RoomId } from '../city/home';
import { DOOR_C, KERB, ROOM_H, roomOf } from '../city/plan';
import { Builder, mul, pose, release } from './geometry';

const WOOD = '#8a5f3a', DARK = '#5a3b26', PALE = '#efe6d2', RED = '#a4342a', GOLD = '#d8a23a';
type Put = (r: number, y: number, f: number, turn?: number) => THREE.Matrix4;
function basics(b: Builder, at: Put, rich: number) {
  const [br, bf, hw, hd] = PIECES.bed; b.box(hw * 2, 0.3, hd * 2, at(br, 0.25, bf), DARK); b.box(hw * 2 - 0.08, 0.2, hd * 2 - 0.08, at(br, 0.48, bf), '#f4efe4'); b.box(0.08, 0.85, hd * 2, at(br - hw, 0.5, bf), WOOD); b.box(0.42, 0.13, hd * 1.5, at(br - hw + 0.33, 0.62, bf), '#ffffff');
  b.box(hw * 1.35, 0.06, hd * 2 + 0.03, at(br + 0.33, 0.58, bf), rich > 1 ? '#7a2f3e' : rich ? '#3f6a7a' : '#8f7f68'); if (rich) for (let i = 0; i < 4; i++) b.box(0.07, 0.065, hd * 2 + 0.04, at(br + 0.05 + i * 0.27, 0.583, bf), i % 2 ? PALE : GOLD);
  const [cr, cf, cw, cd, ch] = PIECES.chest; b.box(cw * 2, ch, cd * 2, at(cr, ch / 2, cf), WOOD); for (let i = 0; i < 3; i++) { b.box(cw * 2 - 0.12, ch / 3 - 0.06, 0.03, at(cr, ch / 6 + (i * ch) / 3, cf + cd), '#a07448'); b.box(0.12, 0.03, 0.05, at(cr, ch / 6 + (i * ch) / 3, cf + cd + 0.02), GOLD); }
  const [tr, tf, tw, td, th] = PIECES.table; b.box(tw * 2, 0.05, td * 2, at(tr, th - 0.03, tf), WOOD); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.06, th - 0.05, 0.06, at(tr + x * (tw - 0.08), (th - 0.05) / 2, tf + z * (td - 0.08)), DARK); chair(b, at, tr, tf - 0.72, 0); b.tube(0.05, 0.04, 0.12, at(tr + 0.3, th + 0.06, tf), '#2f6f69', 10);
}
function chair(b: Builder, at: Put, r: number, f: number, turn: number) { const m = at(r, 0, f, turn), p = (x: number, y: number, z: number) => mul(m, pose(x, y, z)); b.box(0.42, 0.05, 0.42, p(0, 0.45, 0), WOOD); b.box(0.42, 0.5, 0.05, p(0, 0.72, -0.19), WOOD); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(0.05, 0.45, 0.05, p(x * 0.17, 0.22, z * 0.17), DARK); }
const picture = (b: Builder, m: THREE.Matrix4, w: number, h: number, sky: string, hill: string, land: string) => { b.box(w + 0.1, h + 0.1, 0.05, m, DARK); b.box(w, h, 0.06, m, sky); b.box(w, h * 0.3, 0.065, mul(m, pose(0, -h * 0.35, 0)), land); b.add(new THREE.CylinderGeometry(0.001, w * 0.34, h * 0.45, 4, 1).scale(1, 1, 0.02), mul(m, pose(w * 0.12, 0, 0.034)), hill); };
function kitchen(b: Builder, at: Put) {
  const [r, f, hw, hd, h] = MORE.stove; b.box(hw * 2, h - 0.05, hd * 2, at(r, (h - 0.05) / 2, f), '#c9b68c'); b.box(hw * 2 + 0.06, 0.06, hd * 2 + 0.06, at(r, h - 0.02, f), PALE); for (let i = 0; i < 4; i++) b.box(0.56, 0.6, 0.03, at(r - 0.96 + i * 0.64, 0.42, f + hd), '#a5946a'); for (const x of [-0.8, -0.42]) b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 16), at(r + x, h + 0.02, f), '#26282b'); b.tube(0.13, 0.11, 0.16, at(r - 0.8, h + 0.11, f), '#b9bcc0', 14); b.box(0.5, 0.02, 0.36, at(r + 0.6, h + 0.015, f), '#9aa0a4');
  b.box(2.2, 0.05, 0.24, at(r, 1.65, BACK + 0.24), WOOD); for (let i = 0; i < 6; i++) b.tube(0.06, 0.055, 0.16, at(r - 0.9 + i * 0.36, 1.76, BACK + 0.24), ['#a4552f', '#e9d9b4', '#2f6f69'][i % 3], 10);
  const [dr, df, dw, , dh] = MORE.dining; b.add(new THREE.CylinderGeometry(dw, dw, 0.05, 24), at(dr, dh - 0.03, df), WOOD); b.tube(0.06, 0.1, dh, at(dr, dh / 2, df), DARK, 10); chair(b, at, dr, df + 0.95, Math.PI); chair(b, at, dr - 0.95, df, Math.PI / 2);
}
function simpleSeat(b: Builder, at: Put) { const [r, f, hw, hd] = MORE.seat; b.box(hw * 1.5, 0.08, hd * 2, at(r, 0.46, f), WOOD); for (const z of [-0.75, 0.75]) b.box(hw * 1.3, 0.42, 0.08, at(r, 0.21, f + z), DARK); }
function fine(b: Builder, at: Put) {
  const [r, f, hw, hd] = MORE.seat; b.box(hw * 2, 0.34, hd * 2, at(r, 0.25, f), '#3f5d56'); b.box(0.22, 0.6, hd * 2, at(r + hw - 0.1, 0.62, f), '#37524c'); for (const z of [-1, 1]) b.box(hw * 2, 0.3, 0.18, at(r, 0.52, f + z * (hd - 0.09)), '#37524c'); for (const z of [-0.45, 0.45]) b.box(0.18, 0.34, 0.36, at(r + 0.12, 0.6, f + z), z > 0 ? GOLD : RED);
  // Carpet with stripes, radio on the chest, plants, pictures and curtains.
  b.box(4.4, 0.02, 2.5, at(-1.6, 0.035, 2.4), '#7a2f3e'); for (let i = 0; i < 7; i++) b.box(0.12, 0.022, 2.5, at(-3.5 + i * 0.63, 0.036, 2.4), i % 2 ? GOLD : PALE); const [cr, cf, , , ch] = PIECES.chest; b.box(0.62, 0.36, 0.24, at(cr, ch + 0.18, cf), '#7a4a2a'); b.box(0.32, 0.24, 0.02, at(cr - 0.12, ch + 0.18, cf + 0.125), '#d8c9a4'); for (const y of [0.1, 0.24]) b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10).rotateX(Math.PI / 2), at(cr + 0.2, ch + y, cf + 0.13), GOLD);
  for (const [x, z] of [[-6.4, 5.1], [2.9, -1.2], [6.3, 5]]) { b.tube(0.2, 0.15, 0.36, at(x, 0.2, z), '#a4552f', 12); for (let i = 0; i < 9; i++) b.add(new THREE.SphereGeometry(0.1, 6, 5).scale(0.5, 2.6, 0.22), mul(at(x, 0.62, z, i * 0.7), pose(0, 0, 0.12, 0, 0.5)), i % 2 ? '#5d7f3d' : '#6f9448'); }
  for (const s of [-1, 1]) for (const q of [-1, 1]) for (let i = 0; i < 3; i++) b.box(0.13, 1.9, 0.07, at(s * 4 + q * (1.95 - i * 0.13), 1.68, 5.55 + (i % 2) * 0.05), i % 2 ? '#e2c98f' : '#d8b872');
}
export class HomeView {
  private group = new THREE.Group(); private sets: Record<RoomId, THREE.Mesh>; private hinge = new THREE.Group(); private mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  constructor(scene: THREE.Object3D, shadows: boolean) {
    const o = roomOf('home'), at: Put = (r, y, f, turn = 0) => pose(r, y, f, turn), mesh = (b: Builder) => { const m = new THREE.Mesh(b.build(), this.mat); m.castShadow = shadows; m.receiveShadow = true; this.group.add(m); return m; }; this.group.position.set(o.x, KERB, o.z); this.group.rotation.y = o.rot; this.group.updateMatrixWorld(true);
    const make = (id: RoomId) => { const b = new Builder(), rich = id === 'small' ? 0 : id === 'large' ? 1 : 2; basics(b, at, rich); if (rich) kitchen(b, at); else { b.box(0.2, ROOM_H, 7.4, at(SIDE, ROOM_H / 2, 2), '#dcc7a4'); } if (rich === 1) simpleSeat(b, at); if (rich === 2) fine(b, at);
      picture(b, at(-4.6, 1.75, BACK + 0.13), 1.1, 0.72, '#e9c9a0', '#8a6350', '#7a8d4a'); if (rich === 2) { picture(b, at(0.4, 1.8, BACK + 0.13), 1.4, 0.9, '#b9d3dc', '#6b7d52', '#c39d5a'); picture(b, at(2, 1.8, BACK + 0.13), 0.7, 0.9, '#f0d9a8', RED, WOOD); } return mesh(b); };
    this.sets = { small: make('small'), large: make('large'), flat: make('flat') };
    const d = new Builder(); d.box(DOOR_C - 0.08, 2.5, 0.08, pose((DOOR_C - 0.08) / 2, 1.27, 0), '#2f5d57'); for (const y of [0.7, 1.75]) for (const x of [0.5, 1.32]) d.box(0.62, 0.8, 0.11, pose(x, y, 0), '#3b7068'); d.add(new THREE.SphereGeometry(0.05, 10, 8).scale(1, 1, 2.2), pose(DOOR_C - 0.24, 1.2, 0), GOLD);
    const m = new THREE.Mesh(d.build(), this.mat); m.castShadow = shadows; this.hinge.add(m); this.hinge.position.set(-DOOR_C / 2 + 0.04, 0, o.d / 2 - 0.17); this.group.add(this.hinge); scene.add(this.group);
  }
  update(room: RoomId, open: number) { for (const [id, m] of Object.entries(this.sets)) m.visible = id === room; this.hinge.rotation.y = open * 1.7; }
  dispose() { release(this.group); this.mat.dispose(); this.group.removeFromParent(); }
}
