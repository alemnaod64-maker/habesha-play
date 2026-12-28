/** One town in 3D: houses, landmarks, signs, trees, market and the bus. Our own simple shapes; every town is built from its data (src/towns/defs.ts). */
import { busSigns } from './busSign';
import * as THREE from 'three';
import { hash2, rng } from '../core/math';
import { BASE, HALF, MAIN, offshore, townHeight, type Landmark, type Town, type TownHouse } from '../towns/kit';
import { vehicle } from './city';
import { Builder, mul, pose, release } from './geometry';
import * as tex from './textures';

type M = THREE.Matrix4;
interface Kit { wall: Builder; stone: Builder; paint: Builder; glass: Builder; sign: Builder; lamp: Builder; thatch: Builder; road: Builder }
const TINTS = ['#e6d2a4', '#d9a86c', '#e8dcc2', '#cf8a6a', '#e3bd8f', '#b9c7c0', '#dcc7ae', '#d6b45e', '#c9a08c'], SHUT = ['#5d7a5a', '#7a4a34', '#54707c', '#8a6a42'];
const half = (r: number, d: number, seg = 14) => new THREE.CylinderGeometry(r, r, d, seg, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
function arch(b: Builder, m: M, w: number, h: number, d: number, color: string) { b.box(w, h - w / 2, d, mul(m, pose(0, (h - w / 2) / 2, 0)), color); b.add(half(w / 2, d), mul(m, pose(0, h - w / 2, 0)), color); }
function prism(b: Builder, m: M, w: number, h: number, d: number, color: string) { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]); b.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), m, color); }
const win = (k: Kit, m: M, w: number, h: number, shut: string | null, trim: string) => { k.paint.box(w + 0.2, h + 0.2, 0.08, m, trim); k.glass.box(w, h, 0.1, mul(m, pose(0, 0, 0.012)), '#ffffff'); if (shut) for (const s of [-1, 1]) k.paint.box(w * 0.44, h + 0.06, 0.07, mul(m, pose(s * (w * 0.74 + 0.1), 0, 0.03)), shut); };

// --- Signs: one small picture holds every text of the town. ---
export interface Labels { texture: THREE.CanvasTexture; rows: string[] }
function labels(t: Town): Labels {
  const rows = ['BUS · ኣውቶቡስ', `${t.def.ware.toUpperCase()}`, ...t.def.signs.map((s) => `${s.name[0]} · ${s.name[1]}`)], c = document.createElement('canvas'); c.width = 512; c.height = 64 * rows.length; const g = c.getContext('2d')!; g.textAlign = 'center'; g.textBaseline = 'middle';
  rows.forEach((s, i) => { const bus = i === 0, ink = bus ? ['#c0392b', '#fff1d6'] : i === 1 ? ['#8a5a2e', '#fff1d6'] : ['#e9e2cf', '#2b2522']; g.fillStyle = ink[0]; g.fillRect(0, i * 64, 512, 64); g.fillStyle = ink[1]; g.font = 'bold 30px sans-serif'; let f = 30; while (g.measureText(s).width > 480 && f > 14) { f -= 2; g.font = `bold ${f}px sans-serif`; } g.fillText(s, 256, i * 64 + 34); g.strokeStyle = ink[1]; g.lineWidth = 3; g.strokeRect(5, i * 64 + 5, 502, 54); });
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return { texture: tx, rows };
}
function board(k: Kit, rows: number, row: number, m: M, w: number, h: number) { const g = new THREE.PlaneGeometry(w, h), U = g.attributes.uv, y0 = 1 - (row + 1) / rows, y1 = 1 - row / rows; for (let q = 0; q < 4; q++) U.setY(q, q < 2 ? y1 : y0); k.sign.add(g, m, '#ffffff'); }

// --- Houses ---
function house(k: Kit, h: TownHouse, dense: boolean) {
  const y = townHeight(h.x, h.z), m = pose(h.x, y, h.z, h.rot), r = (q: number) => hash2(h.seed, q, 33), tint = TINTS[h.tint], trim = r(1) < 0.6 ? '#f3ead6' : '#c9b08c', shut = SHUT[Math.floor(r(2) * 4)], { w, d } = h, front = mul(m, pose(0, 0, d / 2));
  if (h.kind === 'hut') {
    const R = w / 2; k.wall.add(new THREE.CylinderGeometry(R, R + 0.08, 2.3, 14).translate(0, 1.15, 0), m, r(3) < 0.5 ? '#c9a572' : '#b98a5e'); k.thatch.add(new THREE.ConeGeometry(R + 0.55, 1.9, 16).translate(0, 3.2, 0), m, r(4) < 0.5 ? '#c9a14e' : '#b8903f'); k.paint.box(0.9, 1.7, 0.12, mul(m, pose(0, 0.85, R + 0.02)), '#5b3d28'); return;
  }
  if (h.kind === 'hidmo') {
    k.stone.box(w, 2.9, d, mul(m, pose(0, 1.45, 0)), r(3) < 0.5 ? '#9c8068' : '#a8896c', 3); k.stone.box(w + 0.3, 0.3, d + 0.3, mul(m, pose(0, 2.95, 0)), '#8a7058'); k.paint.box(0.9, 1.9, 0.12, mul(front, pose(w * 0.18, 0.95, 0.04)), '#5b3d28'); win(k, mul(front, pose(-w * 0.2, 1.7, 0.03)), 0.55, 0.6, null, '#d8c8a8');
    k.stone.add(new THREE.CylinderGeometry(0.1, 0.12, 0.7, 6).translate(0, 3.45, 0), mul(m, pose(w * 0.28, 0, -d * 0.15)), '#6b4a34'); return;
  }
  const arcade = h.kind === 'arcade', floors = h.floors, H = h.h;
  k.wall.box(w, H, d, mul(m, pose(0, H / 2, 0)), tint, 5); k.paint.box(w + 0.28, 0.26, d + 0.28, mul(m, pose(0, H - 0.4, 0)), trim); k.wall.box(w + 0.02, 0.1, d + 0.02, mul(m, pose(0, H - 0.02, 0)), '#b7a58c', 5); k.stone.box(w + 0.12, 0.6, d + 0.12, mul(m, pose(0, 0.25, 0)), '#8f867c');
  const bays = Math.max(2, Math.round(w / 3.4)), gap = w / bays;
  for (let fl = 0; fl < floors; fl++) { const yy = fl * 3.5 + (fl === 0 ? 1.9 : 2); for (let i = 0; i < bays; i++) { const x = (i + 0.5) * gap - w / 2; if (fl === 0 && (h.style === 'shop' || i === Math.floor(bays / 2))) continue; if (arcade) { if (fl === 1) { arch(k.glass, mul(front, pose(x, yy - 1.1, 0.04)), 0.95, 2.3, 0.1, '#ffffff'); k.paint.box(1.5, 0.12, 0.7, mul(front, pose(x, yy - 1.1, 0.35)), '#7a4a34'); k.paint.box(1.5, 0.7, 0.05, mul(front, pose(x, yy - 0.75, 0.7)), '#8a5a3a'); } continue; } win(k, mul(front, pose(x, yy, 0.02)), 0.95, 1.5, shut, trim); } }
  if (arcade) { for (let i = 0; i < bays; i++) { const x = (i + 0.5) * gap - w / 2; arch(k.paint, mul(front, pose(x, 0, 0.1)), gap * 0.72, 3.1, 0.3, '#f6efe0'); arch(k.glass, mul(front, pose(x, 0, 0.16)), gap * 0.5, 2.7, 0.2, '#ffffff'); } }
  else if (h.style === 'shop') { const n = Math.max(1, Math.round(w / 5)), g2 = w / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * g2 - w / 2, f = mul(front, pose(x, 0, 0)); k.paint.box(g2 * 0.78, 2.7, 0.1, mul(f, pose(0, 1.35, 0.03)), '#4a3a30'); k.glass.box(g2 * 0.66, 1.6, 0.12, mul(f, pose(0, 1.6, 0.05)), '#ffffff'); k.paint.box(g2 * 0.86, 0.5, 1.15, mul(f, pose(0, 3.0, 0.5, 0, 0.45)), ['#b3372a', '#2f6f69', '#d8a23a', '#54708c'][(h.seed + i) % 4]); } }
  else { k.paint.box(1.3, 2.4, 0.12, mul(front, pose(0, 1.2, 0.03)), shut); }
  if (floors > 1 && !arcade) k.paint.box(w + 0.04, 0.12, 0.12, mul(front, pose(0, 3.5, 0.04)), trim);
  if (dense) k.stone.box(0.7, 0.6, 0.7, mul(m, pose(w * 0.3, H + 0.3, -d * 0.2)), '#9a9086');
}

// --- Landmarks ---
const dome = (b: Builder, m: M, r: number, color: string) => b.add(new THREE.SphereGeometry(r, 22, 10, 0, 7, 0, Math.PI / 2), m, color);
function mosque(k: Kit, m: M, s: number, white: string) {
  const edge = '#d8c49c', M2 = (x: number, y: number, z: number, ry = 0) => mul(m, pose(x * s, y * s, z * s, ry));
  k.wall.box(16 * s, 7 * s, 12 * s, M2(0, 3.5, 0), white, 5); k.paint.box(16.4 * s, 0.4 * s, 12.4 * s, M2(0, 7, 0), edge); for (const x of [-4, 0, 4]) { arch(k.paint, M2(x, 0.4, 6.05), 2.6 * s, 5 * s, 0.3 * s, edge); arch(k.glass, M2(x, 0.4, 6.1), 1.9 * s, 4.4 * s, 0.2 * s, '#ffffff'); }
  k.wall.add(new THREE.CylinderGeometry(4.2 * s, 4.2 * s, 1.8 * s, 24).translate(0, 7.9 * s, 0), m, white); dome(k.paint, M2(0, 8.7, 0), 4.3 * s, '#dfe3dc'); k.paint.tube(0.06 * s, 0.04 * s, 1.4 * s, M2(0, 12.9, 0), '#d8a23a', 6);
  const t = M2(9.5, 0, -3); k.stone.box(2.6 * s, 2 * s, 2.6 * s, mul(t, pose(0, s, 0)), '#c9b08c'); k.wall.add(new THREE.CylinderGeometry(0.85 * s, 1.1 * s, 15 * s, 18).translate(0, 9.5 * s, 0), t, white); k.paint.add(new THREE.CylinderGeometry(1.7 * s, 1.2 * s, 0.8 * s, 16).translate(0, 17 * s, 0), t, edge); k.wall.add(new THREE.CylinderGeometry(0.9 * s, 0.9 * s, 1.6 * s, 16).translate(0, 18.2 * s, 0), t, white); dome(k.paint, mul(t, pose(0, 19 * s, 0)), 1 * s, '#dfe3dc');
}
function church(k: Kit, m: M, s: number, tone: string) {
  const L = (x: number, y: number, z: number) => mul(m, pose(x * s, y * s, z * s)); k.stone.box(9 * s, 5.4 * s, 14 * s, L(0, 2.7, 0), tone); prism(k.paint, L(0, 5.4, 0), 9.6 * s, 2.6 * s, 14.6 * s, '#9a6a48'); arch(k.paint, L(0, 0, 7.05), 2.4 * s, 3.8 * s, 0.3 * s, '#5a3a2a'); for (const z of [-3.5, 3.5]) for (const x of [-4.55, 4.55]) arch(k.glass, mul(L(x, 1.6, z), pose(0, 0, 0, Math.PI / 2)), 0.9 * s, 2.2 * s, 0.2 * s, '#ffffff');
  k.stone.box(2.6 * s, 7.4 * s, 2.6 * s, L(3.6, 3.7, 8.6), tone); prism(k.paint, L(3.6, 7.4, 8.6), 3 * s, 1.8 * s, 3 * s, '#9a6a48'); k.paint.box(0.16 * s, 1.5 * s, 0.16 * s, L(3.6, 9.4, 8.6), '#d8a23a'); k.paint.box(0.8 * s, 0.14 * s, 0.14 * s, L(3.6, 9.8, 8.6), '#d8a23a'); k.paint.box(0.16 * s, 1.3 * s, 0.16 * s, L(0, 8.6, 0), '#d8a23a');
}
function fort(k: Kit, m: M, s: number) {
  const stone = '#a8886a', L = (x: number, y: number, z: number, ry = 0) => mul(m, pose(x * s, y * s, z * s, ry)); k.stone.box(14 * s, 5 * s, 14 * s, L(0, 2.5, 0), stone); for (let i = 0; i < 7; i++) for (const [x, z] of [[-6.5 + i * 2.17, -7], [-6.5 + i * 2.17, 7], [-7, -6.5 + i * 2.17], [7, -6.5 + i * 2.17]]) k.stone.box(1.1 * s, 1 * s, 1.1 * s, L(x, 5.5, z), stone);
  for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) { k.stone.add(new THREE.CylinderGeometry(2 * s, 2.2 * s, 7 * s, 12).translate(0, 3.5 * s, 0), L(x, 0, z), stone); k.stone.add(new THREE.CylinderGeometry(2.3 * s, 2 * s, 0.7 * s, 12).translate(0, 7.3 * s, 0), L(x, 0, z), '#8f7358'); }
  arch(k.paint, L(0, 0, 7.05), 3 * s, 4 * s, 0.4 * s, '#3a2a20'); k.stone.box(5 * s, 2.5 * s, 5 * s, L(0, 6.2, 0), '#b49878'); k.paint.tube(0.05 * s, 0.04 * s, 3 * s, L(0, 7.4, 0), '#4a3a30', 6); k.paint.box(1.5 * s, 0.9 * s, 0.05 * s, L(0.8 * s, 10.1, 0), '#2f6f8a');
}
function baobab(k: Kit, m: M, s: number) {
  const bark = '#8f7e6c', L = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => mul(m, pose(x * s, y * s, z * s, ry, rx, rz)); k.stone.add(new THREE.CylinderGeometry(1.9 * s, 2.5 * s, 7.5 * s, 14).translate(0, 3.75 * s, 0), m, bark); k.stone.add(new THREE.CylinderGeometry(1.5 * s, 1.9 * s, 2 * s, 14).translate(0, 8.4 * s, 0), m, '#8a7a68');
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4, lean = 0.7 + (i % 2) * 0.25; k.stone.add(new THREE.CylinderGeometry(0.28 * s, 0.5 * s, 4.4 * s, 7).translate(0, 2.2 * s, 0), L(Math.sin(a) * 0.9, 9, Math.cos(a) * 0.9, 0, a, lean), bark); for (let q = 0; q < 3; q++) k.paint.add(new THREE.SphereGeometry((1.05 + q * 0.12) * s, 8, 6).scale(1.3, 0.55, 1.3), L(Math.sin(a) * (2.5 + q) * 0.9, 11.4 + Math.cos(lean) * 0.5, Math.cos(a) * (2.5 + q) * 0.9), '#6f8a3c'); }
  // The shrine: a small door in the trunk and a few candles' glow.
  arch(k.paint, L(0, 0, 2.2), 1.2 * s, 2.5 * s, 0.35 * s, '#3a2a20'); k.paint.box(0.15 * s, 0.9 * s, 0.1 * s, L(0, 1.6, 2.45), '#e3c890'); k.paint.add(new THREE.SphereGeometry(0.1 * s, 6, 5), L(0.35, 0.6, 2.42), '#d8a23a');
}
function station(k: Kit, m: M, s: number) {
  const L = (x: number, y: number, z: number) => mul(m, pose(x * s, y * s, z * s)); k.wall.box(24 * s, 4.6 * s, 7 * s, L(0, 2.3, 0), '#e0c590', 5); k.paint.box(24.6 * s, 0.4 * s, 7.6 * s, L(0, 4.6, 0), '#f3ead6'); prism(k.paint, L(0, 4.8, 0), 8 * s, 1.8 * s, 7.4 * s, '#a4552f');
  for (let i = 0; i < 6; i++) { arch(k.paint, L(-9 + i * 3.6, 0, 3.55), 2.2 * s, 3.5 * s, 0.3 * s, '#f6efe0'); arch(k.glass, L(-9 + i * 3.6, 0, 3.6), 1.6 * s, 3 * s, 0.2 * s, '#ffffff'); } k.paint.box(25 * s, 0.25 * s, 5 * s, L(0, 4.1, 6), '#a4552f'); for (let i = 0; i < 6; i++) k.paint.box(0.3 * s, 4 * s, 0.3 * s, L(-11 + i * 4.4, 2, 8.3), '#3f3a36'); k.stone.box(26 * s, 0.35 * s, 5 * s, L(0, 0.17, 6), '#b9ab98');
}
function palace(k: Kit, m: M, s: number) {
  const L = (x: number, y: number, z: number) => mul(m, pose(x * s, y * s, z * s)), tone = '#ebdfc4'; k.wall.box(26 * s, 8 * s, 15 * s, L(0, 4, 0), tone, 5); k.paint.box(26.4 * s, 0.4 * s, 15.4 * s, L(0, 8, 0), '#f6efe0'); k.paint.box(26 * s, 0.5 * s, 15 * s, L(0, 4, 0), '#d8c49c');
  for (let i = 0; i < 7; i++) { const x = -9 + i * 3; arch(k.paint, L(x, 0.3, 7.6), 2.2 * s, 3.4 * s, 0.3 * s, '#f6efe0'); arch(k.glass, L(x, 0.3, 7.66), 1.7 * s, 3 * s, 0.2 * s, '#ffffff'); arch(k.paint, L(x, 4.5, 7.6), 1.6 * s, 3 * s, 0.25 * s, '#f6efe0'); arch(k.glass, L(x, 4.6, 7.66), 1.2 * s, 2.6 * s, 0.2 * s, '#ffffff'); }
  // Broken parapet and a missing corner: the palace was damaged in the war.
  for (let i = 0; i < 12; i++) if (hash2(i, 3, 5) < 0.55) k.wall.box(1.6 * s, 0.9 * s, 0.5 * s, L(-12 + i * 2.2, 8.5, 7.3), tone); k.stone.box(5 * s, 3 * s, 5 * s, L(11, 8.5, -5), '#a89684');
}
function bank(k: Kit, m: M, s: number) {
  const L = (x: number, y: number, z: number) => mul(m, pose(x * s, y * s, z * s)); k.stone.box(20 * s, 3 * s, 14 * s, L(0, 1.5, 0), '#9c9286'); for (let i = 0; i < 5; i++) { k.stone.box(2.4 * s, 8.5 * s, 2 * s, L(-8 + i * 4, 6, 7.5 - (i % 2) * 0.1), '#a89e90'); k.stone.box(2.4 * s, 1.2 * s, 2 * s, L(-8 + i * 4, 10.9, 7.5), '#a89e90'); }
  for (let i = 0; i < 4; i++) arch(k.stone, L(-6 + i * 4, 3, 7.5), 3 * s, 6 * s, 1.6 * s, '#8b8176'); k.stone.box(20 * s, 4 * s, 1 * s, L(0, 5, -7), '#a39a8c'); k.stone.box(1 * s, 6 * s, 14 * s, L(-10, 6, 0), '#a39a8c');
}
function port(k: Kit, m: M) {
  k.stone.box(30, 0.9, 80, mul(m, pose(0, 0.2, 0)), '#aaa296'); for (const z of [-24, 14]) { const c = mul(m, pose(-2, 0, z)); for (const x of [-1.6, 1.6]) k.paint.box(0.3, 13, 0.3, mul(c, pose(x, 6.5, 0)), '#c0392b'); k.paint.box(4, 0.4, 0.4, mul(c, pose(0, 13, 0)), '#c0392b'); k.paint.box(0.3, 0.3, 14, mul(c, pose(0, 12.6, 6)), '#d85b35'); k.paint.box(0.3, 2, 0.3, mul(c, pose(0, 11.4, 12.6)), '#3f3a36'); }
  for (let i = 0; i < 6; i++) k.paint.box(2.4, 2.4, 6, mul(m, pose(-8 + (i % 3) * 3, 1.65, -34 + Math.floor(i / 3) * 7)), ['#2f6f8a', '#b3372a', '#d8a23a'][i % 3]);
  const boat = mul(m, pose(18, -0.1, -2)); k.paint.box(3.6, 1.1, 12, mul(boat, pose(0, 0.2, 0)), '#f1ead8'); k.paint.box(3.8, 0.3, 12.2, mul(boat, pose(0, 0.8, 0)), '#2f6f8a'); k.paint.box(2.4, 1.6, 3.5, mul(boat, pose(0, 1.6, -2)), '#e9dfc8'); prism(k.paint, mul(boat, pose(0, 1.2, 3.5)), 0.12, 6, 4, '#f3ead6');
}
function salt(k: Kit, m: M, s: Landmark) { const r = rng(7); for (let i = 0; i < 8; i++) { const x = ((i % 4) - 1.5) * 15.5, z = (Math.floor(i / 4) - 0.5) * 11; k.paint.box(13, 0.12, 9, mul(m, pose(x, 0.1, z)), '#f2efe6'); k.paint.box(13.4, 0.2, 0.3, mul(m, pose(x, 0.15, z - 4.6)), '#8f867c'); } for (let i = 0; i < 6; i++) k.paint.add(new THREE.ConeGeometry(1.8 + r() * 1.4, 2.4 + r() * 1.2, 9).translate(0, 1.4, 0), mul(m, pose(-22 + i * 9, 0, 12 + r() * 2)), '#f6f3ea'); void s; }
function rows(k: Kit, m: M, s: Landmark) { const [hw, hd] = s.keep, color = s.color ?? '#5f7f3a', n = Math.floor((hd * 2) / 2.2); for (let i = 0; i < n; i++) k.paint.box(hw * 2 - 4, 0.45, 0.8, mul(m, pose(0, 0.22, -hd + 1.5 + i * 2.2)), i % 2 ? color : '#4f6e32'); if (color === '#7d8f4e' || color === '#5c8a3c') for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) k.paint.add(new THREE.SphereGeometry(0.22, 5, 4), mul(m, pose(-hw + 4 + j * ((hw * 2 - 8) / 7), 0.6, -hd + 1.5 + i * 2.2)), color === '#7d8f4e' ? '#f4f1e8' : '#e3c34a'); }
function camels(k: Kit, m: M) {
  for (let i = 0; i < 4; i++) { const c = mul(m, pose(-6 + i * 4.2, 0, ((i % 2) - 0.5) * 6, i * 1.9)); const coat = ['#b99569', '#a98458', '#c6a578', '#9d7a52'][i]; k.paint.box(0.8, 0.95, 2.1, mul(c, pose(0, 1.6, 0)), coat); k.paint.add(new THREE.SphereGeometry(0.45, 7, 5), mul(c, pose(0, 2.25, -0.1)), coat); k.paint.box(0.28, 1.5, 0.3, mul(c, pose(0, 2.2, 1.1, 0, 0.35)), coat); k.paint.box(0.3, 0.3, 0.7, mul(c, pose(0, 2.95, 1.55)), coat); for (const x of [-0.28, 0.28]) for (const z of [-0.8, 0.8]) k.paint.box(0.16, 1.2, 0.16, mul(c, pose(x, 0.6, z)), coat); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; k.paint.box(0.1, 1, 3, mul(m, pose(Math.sin(a) * 11, 0.5, Math.cos(a) * 8, a)), '#7a5a3a'); }
}
const shade = (k: Kit, m: M) => { k.stone.add(new THREE.CylinderGeometry(0.35, 0.6, 5, 7).translate(0, 2.5, 0), m, '#7a6652'); for (let i = 0; i < 4; i++) k.paint.add(new THREE.SphereGeometry(2.8, 9, 6).scale(1.6, 0.4, 1.6), mul(m, pose(Math.sin(i * 1.6) * 2.4, 6 + (i % 2) * 0.3, Math.cos(i * 1.6) * 2.4)), '#7f8f49'); k.stone.box(2.4, 0.4, 0.7, mul(m, pose(0, 0.5, 1.6)), '#7a4f30'); };
const well = (k: Kit, m: M) => { k.stone.add(new THREE.CylinderGeometry(1.2, 1.3, 0.95, 12, 1, true).translate(0, 0.47, 0), m, '#a8967e'); k.glass.add(new THREE.CylinderGeometry(1.0, 1.0, 0.04, 12).translate(0, 0.55, 0), m, '#ffffff'); for (const x of [-1, 1]) k.paint.box(0.12, 2.1, 0.12, mul(m, pose(x * 1.15, 1.05, 0)), '#6b4630'); k.paint.box(2.5, 0.12, 0.12, mul(m, pose(0, 2.1, 0)), '#6b4630'); };
function landmark(k: Kit, mk: Landmark, cx: number) {
  const x = cx + mk.u, y = townHeight(x, mk.z), m = pose(x, y, mk.z, mk.rot ?? 0), s = mk.s ?? 1;
  switch (mk.kind) { case 'mosque': mosque(k, m, s, mk.color ?? '#efe6d3'); break; case 'church': church(k, m, s, mk.color ?? '#a8886a'); break; case 'fort': fort(k, m, s); break; case 'baobab': baobab(k, m, s); break; case 'station': station(k, m, s); break; case 'palace': palace(k, m, s); break; case 'bank': bank(k, m, s); break; case 'port': port(k, m); break; case 'salt': salt(k, m, mk); break; case 'rows': rows(k, m, mk); break; case 'camels': camels(k, m); break; case 'well': well(k, m); break; case 'shade': shade(k, m); break; }
}

// --- Trees ---
function treeGeometry(kind: string) {
  const wood = new Builder(), leaf = new Builder(), r = rng(5);
  if (kind === 'palm' || kind === 'doum') {
    const H = kind === 'palm' ? 7.4 : 5.4, crown = (x: number, y: number, z: number, n: number) => { for (let i = 0; i < n; i++) { const a = i * 2.4, len = 2.2 + r() * 0.7, g = new THREE.PlaneGeometry(0.7, len, 1, 5).translate(0, len / 2, 0), P = g.attributes.position; for (let q = 0; q < P.count; q++) { const t = P.getY(q) / len; P.setZ(q, -t * t * 1.15); } leaf.add(g, pose(x, y, z, a, -0.4 - (i % 3) * 0.28), i % 2 ? '#6f8f3e' : '#5f8035'); } };
    if (kind === 'palm') { for (let i = 0; i < 8; i++) wood.tube(0.24 - i * 0.012, 0.22 - i * 0.012, H / 8 + 0.05, pose(Math.sin(i * 0.3) * 0.05, (i * H) / 8, 0, i), i % 2 ? '#8f7a62' : '#7d6a54', 7); crown(0, H, 0, 20); }
    else { wood.tube(0.22, 0.17, 3.2, pose(0, 0, 0), '#7d6a54', 7); for (const s of [-1, 1]) { wood.tube(0.15, 0.12, 2.6, pose(s * 0.1, 3.1, 0, 0, 0, -s * 0.38), '#7d6a54', 6); crown(s * 1.0, 5.4, 0, 11); } }
  } else if (kind === 'olive') { wood.tube(0.2, 0.14, 2.4, pose(0, 0, 0), '#7a6a58', 7); for (let i = 0; i < 6; i++) leaf.add(new THREE.SphereGeometry(1.15, 8, 6).scale(1, 0.75, 1), pose(Math.sin(i * 1.1) * 1.1, 3.1 + (i % 2) * 0.4, Math.cos(i * 1.1) * 1.1), ['#6b7f4a', '#7a8f55', '#5f7442'][i % 3]); }
  else { wood.tube(0.3, 0.18, 3.6, pose(0, 0, 0), '#6b5a48', 7); for (let i = 0; i < 4; i++) leaf.add(new THREE.SphereGeometry(2.2, 9, 6).scale(1.5, 0.34, 1.5), pose(Math.sin(i * 1.6) * 1.7, 4.2 + (i % 2) * 0.35, Math.cos(i * 1.6) * 1.7), '#778a46'); }
  return { wood: wood.build(), leaf: leaf.build() };
}

/** Everything shared between towns: materials and textures. Built once, so a bus ride is not slowed down by baking pictures again. */
export class TownShared {
  readonly mats: Record<keyof Kit, THREE.Material>; readonly leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); private textures: THREE.Texture[] = [];
  constructor(q: { textures: number }, stone: ReturnType<typeof tex.stone>) {
    const T = { wall: tex.plaster(q.textures), road: tex.asphalt(q.textures) }, std = (o: object, rough: number) => new THREE.MeshStandardMaterial({ ...o, vertexColors: true, roughness: rough }); this.textures = Object.values(T).flatMap((t) => [t.map, t.normalMap]);
    this.mats = { wall: std(T.wall, 0.92), stone: std(stone, 0.95), paint: std({}, 0.72), glass: std({ emissive: '#ffb45c', emissiveIntensity: 0, color: '#33434a', metalness: 0.25, envMapIntensity: 1.3 }, 0.16), sign: new THREE.MeshBasicMaterial({ vertexColors: true }), lamp: new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ffd9a0', emissiveIntensity: 0, roughness: 0.4 }), thatch: std({}, 1), road: std(T.road, 0.95) };
  }
  dispose() { for (const m of Object.values(this.mats)) m.dispose(); this.leaf.dispose(); for (const t of this.textures) t.dispose(); }
}

export class TownView {
  readonly group = new THREE.Group(); private labels: Labels; private glass: THREE.MeshStandardMaterial; private lamp: THREE.MeshStandardMaterial; private signMat: THREE.MeshBasicMaterial; private sea: THREE.Mesh | null = null;
  constructor(scene: THREE.Object3D, shared: TownShared, q: { textures: number; shadows: boolean }, readonly town: Town) {
    const k: Kit = { wall: new Builder(), stone: new Builder(), paint: new Builder(), glass: new Builder(), sign: new Builder(), lamp: new Builder(), thatch: new Builder(), road: new Builder() }, t = town, d = t.def, cx = t.cx; this.labels = labels(t);
    t.houses.forEach((h, i) => house(k, h, i % 5 === 0)); for (const mk of d.marks) landmark(k, mk, cx);
    // Centre line of the main street, and lamps along it.
    if (d.road === 'asphalt') for (let u = -140; u < 140; u += 6) if (offshore(d, u, 0) < -2) k.paint.add(new THREE.PlaneGeometry(2.4, 0.16).rotateX(-Math.PI / 2), pose(cx + u, BASE + 0.02, 0), '#e6e0d0');
    for (let u = -126; u <= 126; u += 28) for (const z of [-(MAIN + 0.9), MAIN + 0.9]) { if (offshore(d, u, z) > -4 || Math.abs(u + 96) < 8) continue; const m = pose(cx + u, townHeight(cx + u, z), z, z > 0 ? Math.PI : 0); k.paint.tube(0.07, 0.05, 4.3, m, '#2f3a38', 7); k.paint.box(0.08, 0.08, 0.7, mul(m, pose(0, 4.3, 0.3)), '#2f3a38'); k.lamp.add(new THREE.SphereGeometry(0.14, 8, 6), mul(m, pose(0, 4.2, 0.6)), '#ffffff'); }
    // The market: stalls round the trader's counter.
    const goods = [['#c23b2c', '#d8652f', '#e2a02f'], ['#6f8d3a', '#87a84a', '#c9d28a'], ['#d9b45f', '#c79a4a', '#efe0b0'], ['#8a5a76', '#b5533c', '#2f6f8a']], stall = (o: { x: number; z: number; rot: number }, kind: number, big: boolean) => { const m = pose(o.x, townHeight(o.x, o.z), o.z, o.rot), w = big ? 3.4 : 3; for (const x of [-1, 1]) for (const z of [-0.6, 0.6]) k.paint.tube(0.05, 0.05, big ? 2.5 : 2.2, mul(m, pose(x * (w / 2 - 0.1), 0, z)), '#6b4630', 6); for (let i = 0; i < 7; i++) k.paint.box(w / 7, 0.05, 1.8, mul(m, pose((i - 3) * (w / 7), big ? 2.5 : 2.2, 0, 0, 0.18)), i % 2 ? '#efe4cc' : ['#b3372a', '#2f6f69', '#d8a23a', '#54708c'][kind % 4]); k.paint.box(w - 0.3, 0.9, 0.9, mul(m, pose(0, 0.45, 0)), '#8a5f3a'); for (let i = 0; i < 6; i++) k.paint.add(new THREE.SphereGeometry(0.2, 7, 5).scale(1, 0.8, 1), mul(m, pose(-1.1 + i * 0.44, 1.0, 0.1)), goods[kind % 4][i % 3]); };
    for (const s of t.stalls) stall(s, s.seed, false); stall({ ...t.counter }, 2, true); k.paint.box(3.2, 1.05, 0.75, mul(pose(t.counter.x, townHeight(t.counter.x, t.counter.z), t.counter.z, 0), pose(0, 0.52, 0)), '#9a6e44');
    board(k, this.labels.rows.length, 1, pose(t.counter.x, townHeight(t.counter.x, t.counter.z) + 3.05, t.counter.z + 0.95), 2.8, 0.44);
    // The bus stop.
    const sx = t.stop.x, sz = t.stop.z, sy = townHeight(sx, sz); k.paint.tube(0.05, 0.05, 2.8, pose(sx, sy, sz), '#3a3a3a', 6); for (const r of [0, Math.PI]) board(k, this.labels.rows.length, 0, mul(pose(sx, sy + 2.55, sz, r), pose(0, 0, 0.07)), 1.5, 0.4); k.paint.box(1.8, 0.05, 0.4, pose(sx + 1.6, sy + 0.45, sz - 0.3), '#7a4f30'); k.paint.box(1.8, 0.5, 0.05, pose(sx + 1.6, sy + 0.75, sz - 0.5), '#7a4f30');
    // Signs that can be read.
    d.signs.forEach((s, i) => { const x = cx + s.u, y = townHeight(x, s.z), m = pose(x, y, s.z, s.rot); k.paint.tube(0.05, 0.05, 1.5, mul(m, pose(-0.5, 0, 0)), '#3a3a3a', 6); k.paint.tube(0.05, 0.05, 1.5, mul(m, pose(0.5, 0, 0)), '#3a3a3a', 6); board(k, this.labels.rows.length, 2 + i, mul(m, pose(0, 1.6, 0.07)), 1.7, 0.42); k.paint.box(1.8, 0.55, 0.05, mul(m, pose(0, 1.6, 0.02)), '#2b2522'); });
    for (const n of Object.keys(k) as (keyof Kit)[]) { if (k[n].empty) continue; const mat = n === 'sign' ? (this.signMat = new THREE.MeshBasicMaterial({ map: this.labels.texture, vertexColors: true, side: THREE.DoubleSide })) : shared.mats[n], m = new THREE.Mesh(k[n].build(), mat); m.castShadow = q.shadows && !['road', 'glass', 'lamp', 'sign'].includes(n); m.receiveShadow = true; this.group.add(m); }
    this.glass = shared.mats.glass as THREE.MeshStandardMaterial; this.lamp = shared.mats.lamp as THREE.MeshStandardMaterial; this.signMat ??= new THREE.MeshBasicMaterial();
    const g = treeGeometry(d.tree); for (const [geo, mat] of [[g.wood, shared.mats.paint], [g.leaf, shared.leaf]] as const) { const inst = new THREE.InstancedMesh(geo, mat, t.trees.length); t.trees.forEach((o, n) => inst.setMatrixAt(n, pose(o.x, townHeight(o.x, o.z), o.z, n * 1.7, 0, 0, o.s * (d.tree === 'palm' ? 0.92 : 1)))); inst.castShadow = q.shadows; inst.receiveShadow = true; inst.frustumCulled = false; this.group.add(inst); }
    const bus = new THREE.Mesh(vehicle('bus', '#c0392b'), shared.mats.paint); bus.position.set(t.bus.x, townHeight(t.bus.x, t.bus.z) + 0.02, t.bus.z); bus.rotation.y = t.bus.rot; bus.castShadow = q.shadows; bus.add(busSigns(['Asmara', 'ኣስመራ'], '2')); this.group.add(bus);
    if (d.land) { this.sea = new THREE.Mesh(new THREE.PlaneGeometry(HALF.u * 4, HALF.z * 4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f8a92', transparent: true, opacity: 0.8, roughness: 0.18, metalness: 0.1, envMapIntensity: 1.2 })); this.sea.position.set(cx, BASE - 0.45, 0); this.sea.frustumCulled = false; this.group.add(this.sea); }
    scene.add(this.group);
  }
  update(hour: number, time: number) {
    const night = hour < 6 || hour > 18.2 ? 1 : hour > 17.2 ? hour - 17.2 : hour < 6.8 ? 6.8 - hour : 0; this.glass.emissiveIntensity = night * 0.85; this.lamp.emissiveIntensity = night * 1.4; if (this.sea) this.sea.position.y = BASE - 0.45 + Math.sin(time * 0.6) * 0.04;
  }
  dispose() { release(this.group); this.labels.texture.dispose(); this.signMat?.dispose(); (this.sea?.material as THREE.Material | undefined)?.dispose(); }
}
