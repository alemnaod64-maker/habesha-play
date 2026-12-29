/** Asmara in 3D. Our own simple models after the real buildings; all shapes are built in code for now. */
import { busSigns } from './busSign';
import * as THREE from 'three';
import { smoothVehicle } from './carShape';
import { hash2, rng } from '../core/math';
import { BACK, type RoomId } from '../city/home';
import { HomeView } from './home';
import { ShopView } from './shop';
import type { ShopLook } from './view';
import { BOARDS } from '../city/spots';
import type { Kind } from '../city/traffic';
import { BLOCKS, BUILDINGS, BUSES, CITY_BENCHES, CITY_COUNTERS, CITY_STOP, COUNTER, CX, DOOR_C, EDGE, FLOOR_H, KERB, LAMPS, LAND, MARKET_STALLS, PALMS, ROOM_H, STEPS, STREETS, TABLES, WALL_C, onRoad, roomOf, type Building } from '../city/plan';
import { height } from '../world/terrain';
import { Builder, mul, pose, release } from './geometry';
import * as tex from './textures';

type M = THREE.Matrix4;
interface Kit { wall: Builder; stone: Builder; paint: Builder; glass: Builder; pave: Builder; road: Builder; sign: Builder; lamp: Builder }
const at = (o: { x: number; z: number; rot?: number }, y = KERB) => pose(o.x, y, o.z, o.rot ?? 0);
const TINTS = ['#e6d2a4', '#d9a86c', '#e8dcc2', '#cf8a6a', '#e3bd8f', '#b9c7c0', '#dcc7ae', '#d6b45e', '#c9a08c'], SHUT = ['#5d7a5a', '#7a4a34', '#54707c', '#8a6a42'];

// --- Signs: one picture holds every text, so all signs are one draw call. ---
const SIGNS = ['ባር ሰላም · BAR SELAM', 'ድኳን ገብረ', 'ቤት መግቢ ራህዋ', 'CINEMA IMPERO', 'ኣውቶቡስ · BUS', 'ፋርማሲ', 'ፎቶ', 'ባኒ', 'ልብሲ', 'መጽሓፍቲ', 'ጸጉሪ', 'ጫማ', 'ጎደና ሓርነት · Harnet', 'ጎደና ናቕፋ · Nakfa', 'ጎደና ሰማእታት · Sematat', 'ጎደና መረብ · Mereb', 'ጎደና ኣፍዓበት · Afabet', 'i', 'ማእከል ስራሕ · JOBS', 'ፐንሲዮን ወይኒ · PENSION', 'ክራይ ክፍልታት · ROOMS', 'ንክራይ · TO LET', 'ድኳን ኣስቤዛ · GROCERY', 'ቤት ቡን · CAFE', 'ክዳን · CLOTHES'] as const;
type Sign = (typeof SIGNS)[number];
const INK: Partial<Record<Sign, [string, string]>> = { 'CINEMA IMPERO': ['#5a1a14', '#ffe9c0'], 'ባር ሰላም · BAR SELAM': ['#7c1f17', '#fff1d6'], 'i': ['#22465c', '#fff1d6'] };
function signTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d')!, h = 1024 / 12; g.textAlign = 'center'; g.textBaseline = 'middle';
  SIGNS.forEach((s, i) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * h, street = s.startsWith('ጎደና'), [bg, ink] = INK[s] ?? (street ? ['#e9e2cf', '#2b2522'] : [['#2f5d57', '#f6ead0'], ['#e9d9b4', '#5a2a1a'], ['#24425c', '#f6ead0']][i % 3]); g.fillStyle = bg; g.fillRect(x, y, 512, h); g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, 498, h - 14); g.fillStyle = ink; let px = 62; do g.font = `800 ${px}px "Noto Sans Ethiopic",system-ui,sans-serif`; while (g.measureText(s).width > 460 && (px -= 3) > 20); g.fillText(s, x + 256, y + h / 2 + 3); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function sign(k: Kit, text: Sign, m: M, w: number, h: number) { const i = SIGNS.indexOf(text), g = new THREE.PlaneGeometry(w, h), U = g.attributes.uv, x = (i % 2) / 2, y = 1 - (Math.floor(i / 2) + 1) / 12; for (let q = 0; q < 4; q++) U.setXY(q, x + U.getX(q) * 0.5, y + U.getY(q) / 12); k.sign.add(g, m); k.paint.box(w + 0.1, h + 0.1, 0.06, mul(m, pose(0, 0, -0.04)), '#3a2a20'); }

// --- Ordinary houses ---
const half = (r: number, d: number, seg = 14) => new THREE.CylinderGeometry(r, r, d, seg, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
function arch(b: Builder, m: M, w: number, h: number, d: number, color: string) { b.box(w, h - w / 2, d, mul(m, pose(0, (h - w / 2) / 2, 0)), color); b.add(half(w / 2, d), mul(m, pose(0, h - w / 2, 0)), color); }
function windowAt(k: Kit, m: M, w: number, h: number, shut: string | null, trim: string) {
  k.paint.box(w + 0.22, h + 0.22, 0.08, mul(m, pose(0, 0, 0)), trim); k.glass.box(w, h, 0.1, mul(m, pose(0, 0, 0.012)), '#ffffff'); k.paint.box(0.06, h, 0.12, mul(m, pose(0, 0, 0.014)), trim); k.paint.box(w + 0.36, 0.1, 0.26, mul(m, pose(0, -h / 2 - 0.12, 0.08)), trim);
  if (shut) for (const s of [-1, 1]) k.paint.box(w * 0.46, h + 0.08, 0.07, mul(m, pose(s * (w * 0.75 + 0.12), 0, 0.03)), shut);
}
/** A darker tone of a wall colour, for pilasters. */
const shade = (c: string) => '#' + new THREE.Color(c).multiplyScalar(0.86).getHexString();
function house(k: Kit, b: Building) {
  const m = at(b), r = (q: number) => hash2(b.seed, q, 33), tint = TINTS[b.tint], trim = r(1) < 0.6 ? '#f3ead6' : '#c9b08c', shut = SHUT[Math.floor(r(2) * 4)], { w, d, h } = b, low = b.room ? ROOM_H : 0, deco = b.style === 'deco' && !b.room;
  k.wall.box(w, h - low, d, mul(m, pose(0, low + (h - low) / 2 - KERB / 2, 0)), tint, 5); k.paint.box(w + 0.3, 0.28, d + 0.3, mul(m, pose(0, h - 0.55, 0)), trim); k.wall.box(w + 0.02, 0.1, d + 0.02, mul(m, pose(0, h - 0.02, 0)), '#b7a58c', 5);
  if (!b.room) k.stone.box(w + 0.14, 0.75, d + 0.14, mul(m, pose(0, 0.3, 0)), '#8f867c');
  const face = (f: M, width: number, main: boolean) => {
    const bays = Math.max(2, Math.round(width / 3.3)), gap = width / bays;
    for (let fl = 0; fl < b.floors; fl++) {
      const y = fl * FLOOR_H + 1.95; if (fl === 0 && main) continue; const wide = deco ? gap * 0.62 : 1.05, tall = deco ? 1.25 : 1.65;
      for (let i = 0; i < bays; i++) { if (deco && main && bays > 2 && i > 0 && i < bays - 1 && fl > 0) continue; windowAt(k, mul(f, pose((i + 0.5) * gap - width / 2, y, 0.02)), wide, tall, deco ? null : shut, trim); }
      if (deco && fl > 0) k.paint.box(width + 0.04, 0.12, 0.12, mul(f, pose(0, y - 0.95, 0.03)), trim);
      // Small balconies with railings on some upper windows of plain houses.
      if (main && !deco && fl > 0) for (let i = 0; i < bays; i++) if (r(50 + fl * 7 + i) < 0.3) { const bx = (i + 0.5) * gap - width / 2, q = mul(f, pose(bx, y - 0.98, 0.38)); k.stone.box(1.6, 0.12, 0.76, q, '#cfc4b2'); k.paint.box(1.62, 0.05, 0.05, mul(q, pose(0, 0.95, 0.36)), '#2f2f2f'); for (let j = 0; j < 7; j++) k.paint.box(0.03, 0.9, 0.03, mul(q, pose(-0.75 + j * 0.25, 0.5, 0.36)), '#2f2f2f'); for (const s of [-1, 1]) k.paint.box(0.05, 0.05, 0.72, mul(q, pose(s * 0.79, 0.95, 0)), '#2f2f2f'); }
    }
    // Corner pilasters frame the front and the visible sides.
    for (const s of [-1, 1]) k.paint.box(0.34, h - 1.2, 0.14, mul(f, pose(s * (width / 2 - 0.17), (h - 1.2) / 2 + 0.5, 0.05)), deco ? trim : shade(tint));
  };
  const front = mul(m, pose(0, 0, d / 2)); face(front, w, true); b.ends.forEach((e, i) => { if (e) face(mul(m, pose((i ? 1 : -1) * w / 2, 0, 0, (i ? 1 : -1) * Math.PI / 2)), d, false); });
  if (b.back) face(mul(m, pose(0, 0, -d / 2, Math.PI)), w, false);
  // A rain pipe down one front corner, and on some flat roofs a water tank.
  { const x = (r(60) < 0.5 ? -1 : 1) * (w / 2 - 0.45); k.paint.tube(0.06, 0.06, h - 0.6, mul(front, pose(x, 0.3, 0.12)), '#6d6a64', 6); }
  if (!deco && r(61) < 0.45) { const q = mul(m, pose((r(62) - 0.5) * (w - 3), h, (r(63) - 0.5) * (d - 3))); k.paint.tube(0.55, 0.55, 1.1, q, r(64) < 0.5 ? '#2f3a44' : '#d9d2c3', 12); k.paint.box(1.3, 0.12, 1.3, mul(q, pose(0, -0.04, 0)), '#6d6a64'); }
  if (deco && b.floors > 1) {
    // A bay with round corners, as on many Asmara apartment houses.
    const bw = w * 0.42, y0 = FLOOR_H - 0.1, bh = (b.floors - 1) * FLOOR_H + 0.1, out = 1.25; k.wall.box(bw - out * 2, bh, out, mul(front, pose(0, y0 + bh / 2, out / 2)), tint, 5); for (const s of [-1, 1]) k.wall.add(new THREE.CylinderGeometry(out, out, bh, 16, 1, false, s > 0 ? 0 : -Math.PI / 2, Math.PI / 2), mul(front, pose(s * (bw / 2 - out), y0 + bh / 2, 0)), tint);
    for (let fl = 1; fl < b.floors; fl++) { const y = fl * FLOOR_H + 1.95; k.glass.box(bw - out * 2 + 0.2, 1.3, 0.1, mul(front, pose(0, y, out)), '#ffffff'); for (const s of [-1, 1]) k.glass.add(new THREE.CylinderGeometry(out + 0.03, out + 0.03, 1.3, 12, 1, true, s > 0 ? 0.12 : -Math.PI / 2 + 0.1, Math.PI / 2 - 0.22), mul(front, pose(s * (bw / 2 - out), y, 0)), '#ffffff'); k.paint.box(bw - out * 2, 0.14, 0.2, mul(front, pose(0, y - 0.78, out)), trim); }
    if (r(4) < 0.6) for (const x of [-0.5, 0, 0.5]) k.paint.box(0.22, 2.2, 0.5, mul(front, pose(x, h + 0.45, 0.1)), trim);
  }
  if (b.room) return room(k, b, m, tint, trim);
  // Ground floor: shops with awnings, or a door between two windows.
  const shop = b.style === 'shop' || deco;
  if (shop) { const n = Math.max(1, Math.round(w / 5.2)), gap = w / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * gap - w / 2, f = mul(front, pose(x, 0, 0)), door = i === Math.floor(n / 2); k.paint.box(gap * 0.8, 2.75, 0.1, mul(f, pose(0, 1.4, 0.01)), trim); k.glass.box(gap * 0.7, 2.2, 0.12, mul(f, pose(0, 1.45, 0.02)), '#ffffff'); for (let q = 1; q < 4; q++) k.paint.box(0.05, 2.2, 0.16, mul(f, pose((q / 4 - 0.5) * gap * 0.7, 1.45, 0.025)), trim); k.paint.box(gap * 0.7, 0.05, 0.16, mul(f, pose(0, 2.1, 0.025)), trim); k.paint.box(gap * 0.72, 0.5, 0.18, mul(f, pose(0, 0.6, 0.025)), shut); for (let q = 0; q < 6; q++) k.paint.box(0.3, 0.24 + r(30 + q + i) * 0.4, 0.15, mul(f, pose((q - 2.5) * gap * 0.11, 0.98 + r(30 + q + i) * 0.2, 0.012)), TINTS[Math.floor(r(40 + q + i * 7) * 9)]); if (door) k.paint.box(1.1, 2.4, 0.2, mul(f, pose(0, 1.2, 0.03)), shut); const c = ['#b23a2a', '#2f6f69', '#d29a2e', '#4a6a8a'][Math.floor(r(10 + i) * 4)], strips = 6, aw = gap * 0.82; if (r(20 + i) < 0.72) for (let s = 0; s < strips; s++) k.paint.box(aw / strips, 0.05, 1.35, mul(f, pose((s + 0.5) * (aw / strips) - aw / 2, 2.78, 0.62, 0, 0.32)), s % 2 ? '#f1e6cf' : c); } if (r(5) < 0.75) sign(k, SIGNS[5 + Math.floor(r(6) * 7)], mul(front, pose(0, 3.28, deco && b.floors > 1 ? 0.12 : 0.1)), 2.7, 0.6); }
  else { const g = b.style === 'villa' ? 1.5 : 1.2; k.paint.box(g + 0.3, 2.65, 0.1, mul(front, pose(0, 1.3, 0.02)), trim); k.paint.box(g, 2.45, 0.14, mul(front, pose(0, 1.22, 0.03)), shut); const n = Math.max(1, Math.round((w / 2 - 1.6) / 3)); for (const s of [-1, 1]) for (let i = 0; i < n; i++) windowAt(k, mul(front, pose(s * (1.6 + (i + 0.5) * ((w / 2 - 1.6) / n)), 1.95, 0.02)), 1, 1.6, shut, trim); }
}
/** The rooms people can enter. */
function room(k: Kit, b: Building, m: M, tint: string, trim: string) {
  const { w, d } = b, T = WALL_C, side = (w - DOOR_C) / 2, f = d / 2, W = (x: number, y0: number, y1: number, z: number, bw: number, bd: number) => k.wall.box(bw, y1 - y0, bd, mul(m, pose(x, (y0 + y1) / 2 - KERB / 2, z)), tint, 5);
  W(0, 0, ROOM_H, -f + T / 2, w, T); for (const s of [-1, 1]) { const mid = s * (DOOR_C / 2 + side / 2), ww = side * 0.66; W(s * (w / 2 - T / 2), 0, ROOM_H, 0, T, d); W(mid, 0, 0.8, f - T / 2, side, T); W(mid, 2.55, ROOM_H, f - T / 2, side, T); for (const q of [-1, 1]) W(mid + q * (side / 2 - (side - ww) / 4), 0.8, 2.55, f - T / 2, (side - ww) / 2, T); for (const y of [0.8, 2.55]) k.paint.box(ww + 0.15, 0.1, T + 0.1, mul(m, pose(mid, y, f - T / 2)), trim); for (let i = 1; i < 3; i++) k.paint.box(0.05, 1.75, 0.06, mul(m, pose(mid - ww / 2 + (i * ww) / 3, 1.67, f - T / 2)), trim); k.paint.box(0.1, 2.6, T + 0.1, mul(m, pose(s * DOOR_C / 2, 1.3, f - T / 2)), '#6b4630'); }
  W(0, 2.55, ROOM_H, f - T / 2, DOOR_C, T); k.paint.box(w - T, 0.06, d - T, mul(m, pose(0, ROOM_H - 0.05, 0)), '#efe6d2');
  if (b.room === 'home') { homeShell(k, m, w, d, tint); return; }
  const n = 13, s = (w - T * 2) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 11; j++) k.paint.add(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), mul(m, pose((i + 0.5) * s - w / 2 + T, 0.02, (j + 0.5) * s - d / 2 + T)), (i + j) % 2 ? '#e6dcc8' : b.room === 'grocer' ? '#8a7a66' : b.room === 'office' ? '#4a6a72' : b.room === 'pension' ? '#7a6a4a' : b.room === 'shop' ? '#5f7a72' : '#7a3b2c');
  const c = mul(m, pose(0, 0, -2.6)); k.paint.box(3.2, COUNTER, 0.8, mul(c, pose(0, COUNTER / 2, 0)), b.room === 'bar' ? '#6b2f22' : '#8a5f3a'); k.paint.box(3.4, 0.07, 1, mul(c, pose(0, COUNTER, 0)), '#e9e2d4'); if (b.room !== 'office' && b.room !== 'pension' && b.room !== 'shop') k.glass.box(1.1, 0.4, 0.5, mul(c, pose(-0.9, COUNTER + 0.24, 0)), '#ffffff');
  if (b.room === 'pension') {
    k.paint.box(3.4, 1.5, 0.06, mul(m, pose(0, 1.85, -f + T + 0.05)), '#6b4630'); k.paint.box(3.2, 1.3, 0.07, mul(m, pose(0, 1.85, -f + T + 0.06)), '#8f5d32'); for (let i = 0; i < 24; i++) { const x = -1.4 + (i % 8) * 0.4, y = 2.32 - Math.floor(i / 8) * 0.42; k.paint.box(0.05, 0.05, 0.08, mul(m, pose(x, y, -f + T + 0.13)), '#d8a23a'); if ((i * 7) % 5) { k.paint.box(0.03, 0.17, 0.02, mul(m, pose(x, y - 0.12, -f + T + 0.15)), '#d9d4c4'); k.paint.box(0.09, 0.1, 0.025, mul(m, pose(x, y - 0.24, -f + T + 0.15)), i % 3 ? '#a4342a' : '#2f6f69'); } }
    k.paint.box(0.44, 0.05, 0.32, mul(c, pose(-0.7, COUNTER + 0.06, 0.05, 0.12)), '#f6f1e4'); k.paint.tube(0.08, 0.06, 0.18, mul(c, pose(1.1, COUNTER + 0.12, 0)), '#a4552f', 10); for (let i = 0; i < 5; i++) k.paint.add(new THREE.SphereGeometry(0.06, 7, 5), mul(c, pose(1.1 + Math.sin(i * 1.3) * 0.08, COUNTER + 0.27 + (i % 2) * 0.05, Math.cos(i * 1.3) * 0.08)), ['#c23b2c', '#e2a02f', '#f1e6cf'][i % 3]);
    k.paint.box(4.6, 0.02, 2.4, mul(m, pose(0, 0.035, 2.2)), '#7a2f3e'); for (let i = 0; i < 8; i++) k.paint.box(0.1, 0.022, 2.4, mul(m, pose(-2.1 + i * 0.6, 0.036, 2.2)), i % 2 ? '#d8a23a' : '#efe6d2');
    for (const s of [-1, 1]) { k.paint.box(0.6, 0.12, 2.4, mul(m, pose(s * (w / 2 - 0.8), 0.45, 1.6)), '#3f5d56'); k.paint.box(0.14, 0.6, 2.4, mul(m, pose(s * (w / 2 - 0.48), 0.72, 1.6)), '#37524c'); for (const z of [0.6, 2.6]) k.paint.box(0.5, 0.4, 0.1, mul(m, pose(s * (w / 2 - 0.8), 0.2, z)), '#5a3b26'); for (const z of [0.4, 2.8]) { const q = mul(m, pose(s * (w / 2 - T - 0.04), 1.9, z, (-s * Math.PI) / 2)); k.paint.box(1, 0.75, 0.05, q, '#5a3b26'); k.paint.box(0.88, 0.63, 0.06, q, z > 1 ? '#c9dbe0' : '#ecd2a4'); k.paint.box(0.88, 0.2, 0.065, mul(q, pose(0, -0.215, 0)), z > 1 ? '#7a8d4a' : '#a4693f'); } }
  }
  if (b.room === 'office') {
    k.paint.box(0.5, 0.36, 0.05, mul(c, pose(0.9, COUNTER + 0.3, 0.05, 0.25)), '#26282b'); k.paint.box(0.3, 0.06, 0.22, mul(c, pose(-1, COUNTER + 0.07, 0.1, 0.3)), '#f6f1e4'); k.paint.box(0.3, 0.04, 0.22, mul(c, pose(-0.6, COUNTER + 0.06, 0.05, -0.2)), '#e9d9b4'); k.paint.box(0.6, 0.02, 0.4, mul(c, pose(0, COUNTER + 0.045, 0.2)), '#3f5d56');
    for (const s of [-1, 1]) { const wall = mul(m, pose(s * (w / 2 - T - 0.05), 1.75, 0.4, (-s * Math.PI) / 2)); k.paint.box(3.6, 1.5, 0.06, wall, '#6b4630'); k.paint.box(3.4, 1.3, 0.07, wall, '#b98d5a'); const q = rng(b.seed + 7 + s); for (let i = 0; i < 15; i++) k.paint.box(0.36 + q() * 0.12, 0.3 + q() * 0.06, 0.09, mul(wall, pose(-1.36 + (i % 5) * 0.68, 0.42 - Math.floor(i / 5) * 0.42, 0)), ['#fffaf0', '#f3e3b0', '#d6e4e8', '#f0cfc0'][Math.floor(q() * 4)]); k.paint.box(3.2, 0.09, 0.5, mul(m, pose(s * (w / 2 - 0.62), 0.48, 0.4, Math.PI / 2)), '#8a5f3a'); for (const z of [-1, 1.8]) k.paint.box(0.4, 0.46, 0.08, mul(m, pose(s * (w / 2 - 0.62), 0.23, z)), '#5a3b26'); }
  }
  const r = rng(b.seed), office = b.room === 'office', shelf = office ? ['#d9cba8', '#c9b68c', '#4a6a72', '#7a8d6b', '#d9cba8', '#8a4a3a'] : ['#b23a2a', '#d29a2e', '#2f6f69', '#e9d9b4', '#7a8d6b', '#54708c']; if (b.room !== 'pension' && b.room !== 'shop') for (let y = 0; y < 3; y++) { k.paint.box(w - 2.4, 0.06, 0.36, mul(m, pose(0, 1.2 + y * 0.6, -f + T + 0.2)), '#6b4630'); for (let i = 0; i < 24; i++) { const x = (i + 0.5) * ((w - 2.8) / 24) - (w - 2.8) / 2, t = office ? 0.4 : 0.2 + r() * 0.24, col = shelf[Math.floor(r() * 6)]; if (b.room === 'bar') { k.paint.add(new THREE.CylinderGeometry(0.05, 0.06, t, 6), mul(m, pose(x, 1.24 + y * 0.6 + t / 2, -f + T + 0.2)), col); k.paint.add(new THREE.CylinderGeometry(0.02, 0.025, 0.12, 5), mul(m, pose(x, 1.28 + y * 0.6 + t, -f + T + 0.2)), col); } else k.paint.box(0.2 + r() * 0.1, t, 0.22, mul(m, pose(x, 1.24 + y * 0.6 + t / 2, -f + T + 0.2)), col); } }
  if (b.room === 'bar') { k.paint.box(1.05, 0.55, 0.5, mul(c, pose(0.7, COUNTER + 0.33, 0)), '#b9bcc0'); k.paint.add(new THREE.SphereGeometry(0.16, 10, 6, 0, 7, 0, 1.6), mul(c, pose(0.7, COUNTER + 0.6, 0)), '#d8a23a'); for (const x of [0.4, 0.7, 1]) k.paint.tube(0.03, 0.03, 0.2, mul(c, pose(x, COUNTER + 0.15, 0.3)), '#2b2522'); }
  if (b.room === 'grocer') for (let i = 0; i < 6; i++) k.paint.add(new THREE.SphereGeometry(0.34, 9, 7).scale(1, 1.15, 0.85), mul(m, pose((i % 2 ? 1 : -1) * (w / 2 - 1), 0.3, -1 + Math.floor(i / 2) * 1.6, i)), ['#c9ab7b', '#b9925c', '#d6c092'][i % 3]);
  for (const x of [-3.2, 3.2]) k.lamp.add(new THREE.SphereGeometry(0.16, 10, 7), mul(m, pose(x, ROOM_H - 0.4, 0.8)), '#ffffff');
  if (b.room !== 'shop') { const text: Sign = b.room === 'bar' ? 'ባር ሰላም · BAR SELAM' : b.room === 'grocer' ? 'ድኳን ገብረ' : b.room === 'office' ? 'ማእከል ስራሕ · JOBS' : b.room === 'pension' ? 'ፐንሲዮን ወይኒ · PENSION' : 'ቤት መግቢ ራህዋ'; sign(k, text, mul(m, pose(0, 3.02, f + 0.12)), 4.6, 0.82); } for (let i = 0; i < 10; i++) k.paint.box((w - 1) / 10, 0.05, 1.5, mul(m, pose((i + 0.5) * ((w - 1) / 10) - (w - 1) / 2, 2.48, f + 0.72, 0, 0.3)), i % 2 ? '#f1e6cf' : '#a4342a');
}

/** Walls, floor and sign of the player's room. The furniture is in home.ts, because it changes. */
function homeShell(k: Kit, m: M, w: number, d: number, tint: string) {
  const f = d / 2, n = 26, s = (w - WALL_C * 2) / n; for (let i = 0; i < n; i++) k.paint.box(s - 0.02, 0.04, d - WALL_C * 2, mul(m, pose((i + 0.5) * s - w / 2 + WALL_C, 0.005, 0)), ['#a87b4f', '#9d7046', '#b08558', '#a2754a'][Math.floor(hash2(i, 5, 9) * 4)]);
  k.wall.box(w - WALL_C, ROOM_H, 0.2, mul(m, pose(0, ROOM_H / 2, BACK)), tint, 5); k.paint.box(w - WALL_C, 0.14, 0.24, mul(m, pose(0, 0.09, BACK)), '#6b4630'); for (const x of [-3.4, 4.4]) k.lamp.add(new THREE.SphereGeometry(0.16, 10, 7), mul(m, pose(x, ROOM_H - 0.4, 2)), '#ffffff');
  sign(k, 'ክራይ ክፍልታት · ROOMS', mul(m, pose(0, 3.02, f + 0.12)), 4.6, 0.82);
}
// --- Landmarks ---
function prism(b: Builder, m: M, w: number, h: number, d: number, color: string) { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]); b.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), m, color); }
function cathedral(k: Kit) {
  const L = LAND.cathedral, m = at(L), brick = '#a8765c', dark = '#8a5a44', cream = '#ead9b8', { w, d } = L, f = d / 2;
  k.wall.box(w, 9, d, mul(m, pose(0, 4.5, 0)), brick, 3); k.wall.box(w * 0.52, 14, d, mul(m, pose(0, 7, 0)), brick, 3); prism(k.wall, mul(m, pose(0, 14, 0)), w * 0.56, 3, d + 0.5, '#8a6350'); for (const y of [3, 6, 8.9]) k.paint.box(w + 0.12, 0.2, d + 0.12, mul(m, pose(0, y, 0)), cream); for (const y of [11.4, 13.9]) k.paint.box(w * 0.52 + 0.12, 0.2, d + 0.12, mul(m, pose(0, y, 0)), cream);
  const front = mul(m, pose(0, 0, f)); arch(k.paint, mul(front, pose(0, 0, 0.1)), 3.6, 6, 0.4, cream); arch(k.paint, mul(front, pose(0, 0, 0.18)), 2.7, 5.2, 0.44, dark); arch(k.paint, mul(front, pose(0, 0, 0.24)), 2, 4.4, 0.44, '#4a2a1a'); for (const x of [-6, 6]) { arch(k.paint, mul(front, pose(x, 0, 0.06)), 2, 3.9, 0.3, cream); arch(k.paint, mul(front, pose(x, 0, 0.12)), 1.4, 3.3, 0.32, '#4a2a1a'); }
  k.paint.add(new THREE.CylinderGeometry(1.7, 1.7, 0.3, 28).rotateX(Math.PI / 2), mul(front, pose(0, 9.3, 0.02)), cream); k.glass.add(new THREE.CylinderGeometry(1.35, 1.35, 0.36, 28).rotateX(Math.PI / 2), mul(front, pose(0, 9.3, 0.03)), '#ffffff'); for (let i = 0; i < 6; i++) k.paint.box(0.1, 2.7, 0.42, mul(front, pose(0, 9.3, 0.02, 0, 0, (i * Math.PI) / 6)), cream);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const q = mul(m, pose(s * w / 2, 0, -f + 3 + i * 5.1, s * Math.PI / 2)); arch(k.paint, mul(q, pose(0, 3.4, 0)), 1.2, 3, 0.2, cream); arch(k.glass, mul(q, pose(0, 3.5, 0.04)), 0.8, 2.6, 0.22, '#ffffff'); }
  k.stone.box(w + 5, 0.5, 5, mul(front, pose(0, 0.02, 2)), '#b9ab98'); k.paint.box(0.14, 1.5, 0.14, mul(front, pose(0, 17.6, -0.3)), '#d8a23a'); k.paint.box(0.8, 0.14, 0.14, mul(front, pose(0, 17.9, -0.3)), '#d8a23a');
  const t = at(LAND.tower), W = LAND.tower.w; k.wall.box(W, 33, W, mul(t, pose(0, 16.5, 0)), brick, 3); for (const y of [6, 12, 18, 24, 30, 32.9]) k.paint.box(W + 0.25, 0.3, W + 0.25, mul(t, pose(0, y, 0)), cream); for (let q = 0; q < 4; q++) { const s = mul(t, pose(0, 0, 0, (q * Math.PI) / 2)); for (const y of [13, 19]) arch(k.paint, mul(s, pose(0, y, W / 2)), 1, 3, 0.12, '#4a2a1a'); for (const x of [-1.5, 0, 1.5]) arch(k.paint, mul(s, pose(x, 25, W / 2)), 1, 4, 0.14, '#3a2218'); }
  k.wall.add(new THREE.CylinderGeometry(2.3, 2.6, 4.4, 8), mul(t, pose(0, 35.1, 0)), brick); for (let i = 0; i < 8; i++) arch(k.paint, mul(t, mul(pose(0, 33.6, 0, (i * Math.PI) / 4 + Math.PI / 8), pose(0, 0, 2.3))), 0.8, 2.6, 0.2, '#3a2218'); k.wall.add(new THREE.ConeGeometry(2.7, 5.2, 8), mul(t, pose(0, 39.9, 0)), '#8e4a34'); k.paint.box(0.12, 1.6, 0.12, mul(t, pose(0, 43, 0)), '#d8a23a'); k.paint.box(0.7, 0.12, 0.12, mul(t, pose(0, 43.3, 0)), '#d8a23a');
}
function mosque(k: Kit) {
  const L = LAND.mosque, m = at(L), white = '#efe6d3', edge = '#d8c49c', stone = '#a07a60', { w, d } = L, f = mul(m, pose(0, 0, d / 2));
  k.wall.box(w, 8, d, mul(m, pose(0, 4, 0)), white, 5); k.wall.box(12, 10.6, d + 0.6, mul(m, pose(0, 5.3, 0)), white, 5); k.paint.box(w + 0.3, 0.4, d + 0.3, mul(m, pose(0, 8, 0)), edge); k.paint.box(12.3, 0.4, d + 0.9, mul(m, pose(0, 10.6, 0)), edge); k.stone.box(w + 0.5, 1.1, d + 0.5, mul(m, pose(0, 0.5, 0)), stone);
  for (let i = 0; i < 9; i++) { if (i > 2 && i < 6) continue; const x = (i - 4) * 3.7; arch(k.paint, mul(f, pose(x, 0.9, 0.04)), 2.6, 5.4, 0.3, edge); arch(k.paint, mul(f, pose(x, 0.9, 0.1)), 2, 4.8, 0.32, '#6b5a48'); } for (const x of [-3.7, 0, 3.7]) { arch(k.paint, mul(f, pose(x, 0.4, 0.34)), 3, 7.4, 0.3, edge); arch(k.paint, mul(f, pose(x, 0.4, 0.4)), 2.3, 6.6, 0.32, '#4d3c30'); k.stone.tube(0.24, 0.2, 5.6, mul(f, pose(x + 1.85, 0.4, 0.9)), '#d9cbb4', 10); }
  k.wall.add(new THREE.CylinderGeometry(4.6, 4.6, 2, 24), mul(m, pose(0, 11.5, 0)), white); k.paint.add(new THREE.SphereGeometry(4.7, 26, 12, 0, 7, 0, Math.PI / 2), mul(m, pose(0, 12.4, 0)), '#dfe3dc'); for (const x of [-12.5, 12.5]) { k.wall.add(new THREE.CylinderGeometry(2.3, 2.3, 1.2, 18), mul(m, pose(x, 8.6, 0)), white); k.paint.add(new THREE.SphereGeometry(2.4, 18, 9, 0, 7, 0, Math.PI / 2), mul(m, pose(x, 9.1, 0)), '#dfe3dc'); } k.paint.tube(0.08, 0.04, 1.8, mul(m, pose(0, 17, 0)), '#d8a23a');
  const t = at(LAND.minaret), R = LAND.minaret.r; k.stone.box(4.4, 3, 4.4, mul(t, pose(0, 1.5, 0)), '#c9b08c'); const col = new THREE.CylinderGeometry(R * 0.82, R, 21, 28, 1).translate(0, 13.4, 0), P = col.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getX(i), P.getZ(i)), q = 1 + Math.cos(a * 14) * 0.05; P.setX(i, P.getX(i) * q); P.setZ(i, P.getZ(i) * q); } col.computeVertexNormals(); k.wall.add(col, t, white);
  k.paint.add(new THREE.CylinderGeometry(2.5, 1.5, 1.1, 20), mul(t, pose(0, 24.2, 0)), edge); k.paint.add(new THREE.CylinderGeometry(2.5, 2.5, 0.9, 20, 1, true), mul(t, pose(0, 25.1, 0)), white); k.wall.add(new THREE.CylinderGeometry(1.05, 1.15, 4, 16), mul(t, pose(0, 26.6, 0)), white); k.paint.add(new THREE.CylinderGeometry(1.7, 1.2, 0.5, 18), mul(t, pose(0, 28.7, 0)), edge); k.paint.add(new THREE.SphereGeometry(1.2, 16, 9, 0, 7, 0, Math.PI / 2).scale(1, 1.4, 1), mul(t, pose(0, 28.9, 0)), '#dfe3dc'); k.paint.tube(0.05, 0.03, 1.4, mul(t, pose(0, 30.5, 0)), '#d8a23a');
}
function mariam(k: Kit) {
  const L = LAND.mariam, m = at(L), stone = '#a88a72', warm = '#c79a6a', { w, d } = L, f = mul(m, pose(0, 0, d / 2));
  k.stone.box(w, 12, d, mul(m, pose(0, 6, 0)), stone); k.wall.box(10, 13.4, 1.2, mul(f, pose(0, 6.7, 0.2)), warm, 4); for (const y of [2.6, 5, 7.4, 9.8]) { k.paint.box(w + 0.1, 0.16, d + 0.1, mul(m, pose(0, y, 0)), '#7c5a42'); for (let i = 0; i < 20; i++) { const x = (i - 9.5) * (w / 20); if (Math.abs(x) > 5.3) k.paint.add(new THREE.CylinderGeometry(0.13, 0.13, 0.4, 7).rotateX(Math.PI / 2), mul(f, pose(x, y + 0.3, 0.1)), '#6b4a34'); } }
  arch(k.paint, mul(f, pose(0, 0, 0.75)), 4.6, 9.6, 0.3, '#e3c890'); arch(k.paint, mul(f, pose(0, 0, 0.8)), 3.6, 8.6, 0.32, '#5a3a2a'); k.paint.box(2.4, 4, 0.4, mul(f, pose(0, 2, 0.84)), '#7a2f22');
  // A mosaic band of saints in the real church; here only its colours.
  for (let i = 0; i < 9; i++) k.paint.box(0.9, 1.5, 0.1, mul(f, pose((i - 4) * 1.06, 11.3, 0.84)), ['#2f6f8a', '#d8a23a', '#a4342a', '#3f7a58', '#e9d9b4'][i % 5]); prism(k.wall, mul(m, pose(0, 13.4, d / 2 + 0.2)), 10.4, 2, 1.2, warm); k.paint.box(0.18, 2.2, 0.18, mul(f, pose(0, 16.3, 0.2)), '#d8a23a'); k.paint.box(1.2, 0.18, 0.18, mul(f, pose(0, 16.7, 0.2)), '#d8a23a');
  for (const x of [-9.4, 9.4]) for (const y of [1, 6]) { arch(k.paint, mul(f, pose(x, y, 0.05)), 1.5, 3, 0.16, '#e3c890'); arch(k.glass, mul(f, pose(x, y + 0.1, 0.09)), 1.1, 2.6, 0.18, '#ffffff'); } k.stone.box(12, 0.5, 6, mul(f, pose(0, 0.02, 3)), '#b9ab98');
  for (const g of LAND.gates) { const t = at(g); k.stone.box(5, 13, 5, mul(t, pose(0, 6.5, 0)), stone); for (const y of [3, 6, 9, 12]) { k.paint.box(5.14, 0.16, 5.14, mul(t, pose(0, y, 0)), '#7c5a42'); for (let q = 0; q < 4; q++) for (let i = 0; i < 5; i++) k.paint.add(new THREE.CylinderGeometry(0.12, 0.12, 0.36, 7).rotateX(Math.PI / 2), mul(t, mul(pose(0, y + 0.3, 0, (q * Math.PI) / 2), pose((i - 2) * 0.95, 0, 2.55))), '#6b4a34'); } for (let q = 0; q < 4; q++) arch(k.paint, mul(t, mul(pose(0, 9.4, 0, (q * Math.PI) / 2), pose(0, 0, 2.52))), 1.5, 2.4, 0.1, '#3a2a20');
    k.stone.add(new THREE.CylinderGeometry(2.1, 2.1, 1.6, 18), mul(t, pose(0, 13.8, 0)), stone); k.paint.add(new THREE.ConeGeometry(3, 2.8, 20), mul(t, pose(0, 16, 0)), '#b98a4e'); k.paint.tube(0.06, 0.04, 1, mul(t, pose(0, 17.3, 0)), '#d8a23a'); }
}
function opera(k: Kit) {
  const L = LAND.opera, m = at(L), c = '#e4c58e', trim = '#f4ead2', { w, d } = L, f = mul(m, pose(0, 0, d / 2)); k.wall.box(w, 11, d, mul(m, pose(0, 5.5, 0)), c, 5); k.stone.box(w + 0.3, 1, d + 0.3, mul(m, pose(0, 0.4, 0)), '#9a8c7c'); for (const y of [6.2, 10.9]) k.paint.box(w + 0.5, 0.4, d + 0.5, mul(m, pose(0, y, 0)), trim);
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 3.7; arch(k.paint, mul(f, pose(x, 0.6, 0.06)), 2.7, 5.2, 0.3, trim); arch(k.paint, mul(f, pose(x, 0.6, 0.12)), 2.1, 4.6, 0.32, '#5a4030'); arch(k.glass, mul(f, pose(x, 6.9, 0.08)), 1.5, 3, 0.3, '#ffffff'); if (i < 4) { k.stone.tube(0.32, 0.27, 5.3, mul(f, pose(x + 1.85, 0.5, 0.95)), '#efe3c9', 12); k.paint.box(0.8, 0.3, 0.8, mul(f, pose(x + 1.85, 5.9, 0.95)), trim); } } k.paint.box(w - 3, 0.35, 1.7, mul(f, pose(0, 6.15, 0.75)), trim);
  prism(k.wall, mul(f, pose(0, 11.1, -0.6)), w * 0.55, 2.2, 1.2, c); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) windowAt(k, mul(m, pose(s * w / 2, 3 + (i % 2) * 5, -6 + Math.floor(i / 2) * 9, s * Math.PI / 2)), 1.2, 2, null, trim); for (let i = 0; i < 4; i++) k.stone.box(9 - i * 0.6, 0.16, 3.2 - i * 0.6, mul(f, pose(0, 0.08 + i * 0.13, 1.2)), '#cbbfa8');
}
/** Cinema Impero: the block is built here; its front is a real photo (see photoFronts and public/photos/CREDITS.txt). */
export const CINEMA_FRONT = { w: 24, h: 24 * 828 / 1024 };
function cinema(k: Kit) {
  const L = LAND.cinema, m = at(L), c = '#a8412c', { w, d } = L, h = CINEMA_FRONT.h; k.wall.box(w, h, d, mul(m, pose(0, h / 2, 0)), c, 5); k.paint.box(w + 0.2, 0.3, d + 0.2, mul(m, pose(0, h, 0)), '#e9d5b0');
  // The canopy over the doors stands out from the photo, so it throws a real shadow.
  k.paint.box(w, 0.35, 2.2, mul(m, pose(0, h * (1 - 600 / 828), d / 2 + 1.1)), '#e3ddd0');
}
function tagliero(k: Kit) {
  const L = LAND.tagliero, m = at(L), c = '#e9dfc8', trim = '#b5503a', { w, d, wing } = L; k.wall.box(w, 6, d - w / 2, mul(m, pose(0, 3, -w / 4)), c, 5); k.wall.add(new THREE.CylinderGeometry(w / 2, w / 2, 6, 22, 1, false, -Math.PI / 2, Math.PI), mul(m, pose(0, 3, d / 2 - w / 2)), c); k.wall.box(w * 0.72, 4.4, d * 0.6, mul(m, pose(0, 8.2, -0.6)), c, 5); k.wall.add(new THREE.CylinderGeometry(w * 0.36, w * 0.36, 4.4, 18, 1, false, -Math.PI / 2, Math.PI), mul(m, pose(0, 8.2, d * 0.3 - 0.6)), c);
  k.glass.add(new THREE.CylinderGeometry(w / 2 + 0.04, w / 2 + 0.04, 2.1, 22, 1, true, -Math.PI / 2 + 0.15, Math.PI - 0.3), mul(m, pose(0, 2, d / 2 - w / 2)), '#ffffff'); k.glass.add(new THREE.CylinderGeometry(w * 0.36 + 0.04, w * 0.36 + 0.04, 1.6, 18, 1, true, -Math.PI / 2 + 0.1, Math.PI - 0.2), mul(m, pose(0, 8.6, d * 0.3 - 0.6)), '#ffffff'); k.paint.box(w * 0.8, 0.3, d * 0.75, mul(m, pose(0, 10.5, -0.3)), trim); k.paint.box(0.3, 2.4, 2.6, mul(m, pose(0, 11.8, -1.4)), trim);
  for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(wing, 0.55, 5.8, 6, 1, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const t = P.getX(i) / wing + 0.5, q = s > 0 ? t : 1 - t; P.setZ(i, P.getZ(i) * (1 - q * 0.34)); P.setY(i, P.getY(i) * (1.4 - q * 0.9) + q * 0.7); } g.computeVertexNormals(); k.wall.add(g, mul(m, pose(s * (w / 2 + wing / 2 - 0.1), 4.8, 0.5)), c); k.paint.box(wing - 0.5, 0.1, 0.12, mul(m, pose(s * (w / 2 + wing / 2), 5.15, 3, 0, 0, s * 0.045)), trim); }
  for (const s of [-1, 1]) { k.paint.box(0.7, 1.5, 0.5, mul(m, pose(s * 6.5, 0.75, 1)), '#c94a34'); k.paint.box(0.5, 0.4, 0.54, mul(m, pose(s * 6.5, 1.15, 1)), '#f3ead6'); k.stone.box(1.8, 0.2, 1.2, mul(m, pose(s * 6.5, 0.02, 1)), '#a49a8c'); }
}
function publicPlaces(k: Kit) {
  // Fountain, market hall, bus station, seats of the half stadium.
  const p = at(LAND.fountain), R = LAND.fountain.r; k.stone.add(new THREE.CylinderGeometry(R, R + 0.2, 0.7, 28, 1), mul(p, pose(0, 0.3, 0)), '#c9bba4'); k.glass.add(new THREE.CylinderGeometry(R - 0.35, R - 0.35, 0.06, 28), mul(p, pose(0, 0.64, 0)), '#7fb0b4'); k.stone.tube(0.3, 0.2, 1.7, mul(p, pose(0, 0.4, 0)), '#d6cab4', 10); k.stone.add(new THREE.CylinderGeometry(1.1, 0.3, 0.4, 18), mul(p, pose(0, 2.1, 0)), '#d6cab4'); for (let i = 0; i < 10; i++) k.paint.tube(0.03, 0.02, 1.35, mul(p, mul(pose(0, 0, 0, i * 0.628), pose(0, 0.7, 1.08))), '#dff0f2', 4);
  const H = LAND.hall, m = at(H), f = mul(m, pose(0, 0, H.d / 2)); k.wall.box(H.w, 6.2, H.d, mul(m, pose(0, 3.1, 0)), '#dcb27a', 5); k.paint.box(H.w + 0.4, 0.4, H.d + 0.4, mul(m, pose(0, 6.2, 0)), '#f3ead6'); for (let i = 0; i < 12; i++) { const x = (i - 5.5) * 3.6; arch(k.paint, mul(f, pose(x, 0, 0.04)), 2.9, 4.9, 0.2, '#f3ead6'); arch(k.paint, mul(f, pose(x, 0, 0.09)), 2.4, 4.4, 0.22, '#6a4a34'); k.paint.box(1.8, 0.9, 0.5, mul(f, pose(x, 0.45, 0.2)), ['#b23a2a', '#d29a2e', '#5f7d3f', '#8a5f3a'][i % 4]); }
  const S = LAND.station, q = at(S), g = mul(q, pose(0, 0, S.d / 2)); k.wall.box(S.w, 4.2, S.d, mul(q, pose(0, 2.1, 0)), '#cfd6c8', 5); k.paint.box(S.w + 1, 0.3, S.d + 5, mul(q, pose(0, 4.2, 2.2)), '#e9dfc8'); for (let i = 0; i < 8; i++) k.paint.tube(0.1, 0.1, 4.1, mul(g, pose((i - 3.5) * 4.6, 0, 4)), '#54707c', 8); for (let i = 0; i < 6; i++) windowAt(k, mul(g, pose((i - 2.5) * 5, 1.9, 0.03)), 2.4, 1.6, null, '#54707c'); sign(k, 'ኣውቶቡስ · BUS', mul(g, pose(0, 4.75, 4.6)), 4.4, 0.8);
  const base = STEPS.x + STEPS.n * STEPS.deep + 2; for (let i = 0; i < STEPS.n; i++) { const a = STEPS.x + i * STEPS.deep; k.stone.box(base - a, STEPS.rise, STEPS.half * 2, pose((a + base) / 2, KERB + (i + 0.5) * STEPS.rise, STEPS.z), i % 2 ? '#d8c9ae' : '#cdbb9d'); }
  sign(k, 'ኣውቶቡስ · BUS', pose(CITY_STOP.x, 2.5, CITY_STOP.z - 0.1, Math.PI), 1.5, 0.5); sign(k, 'ኣውቶቡስ · BUS', pose(CITY_STOP.x, 2.5, CITY_STOP.z + 0.1, 0), 1.5, 0.5); k.paint.tube(0.05, 0.05, 2.4, pose(CITY_STOP.x, KERB, CITY_STOP.z), '#3a3a3a', 7);
}
/** Plain houses on the plain around the centre. Nobody can walk there; they show that the city goes on. */
function suburbs(k: Kit, many: number) {
  const r = rng(44); for (let i = 0; i < many; i++) {
    const u = EDGE.x0 - 95 + r() * (EDGE.x1 - EDGE.x0 + 190), z = EDGE.z0 - 95 + r() * (EDGE.z1 - EDGE.z0 + 190), out = Math.max(EDGE.x0 - u, u - EDGE.x1, EDGE.z0 - z, z - EDGE.z1); if (out < 13) continue;
    const w = 7 + r() * 8, d = 6 + r() * 5, h = 3 + r() * 1.6 + (r() < 0.25 ? 3.2 : 0), m = pose(CX + u, height(CX + u, z), z, Math.round(r() * 4) * (Math.PI / 2) + (r() - 0.5) * 0.12), tint = TINTS[Math.floor(r() * 9)]; k.wall.box(w, h + 2, d, mul(m, pose(0, h / 2 - 1, 0)), tint, 5); k.paint.box(w + 0.3, 0.2, d + 0.3, mul(m, pose(0, h, 0)), r() < 0.5 ? '#b98a62' : '#d8cbb2'); for (let q = 0; q < 2; q++) { const f = mul(m, pose(0, 0, 0, q * Math.PI)); for (const x of [-0.3, 0.3]) k.paint.box(1.1, 1.2, 0.08, mul(f, pose(x * w, 1.8, d / 2)), '#3a4348'); k.paint.box(1.1, 2.1, 0.08, mul(f, pose(0, 1.05, d / 2)), SHUT[Math.floor(r() * 4)]); }
  }
}
function streets(k: Kit) {
  // The town is cut into rectangles along every kerb; each is road or pavement.
  const cut = (axis: 'x' | 'z', lo: number, hi: number) => [...new Set([lo, hi, ...STREETS.flatMap((s) => (s.along === axis ? [s.a, s.b] : [s.at - s.half, s.at + s.half]))])].filter((v) => v >= lo && v <= hi).sort((a, b) => a - b), U = cut('x', EDGE.x0 - 4, EDGE.x1 + 3), Z = cut('z', EDGE.z0 - 6, EDGE.z1 + 6);
  for (let i = 1; i < U.length; i++) for (let j = 1; j < Z.length; j++) {
    const u = (U[i] + U[i - 1]) / 2, z = (Z[j] + Z[j - 1]) / 2, w = U[i] - U[i - 1], d = Z[j] - Z[j - 1], road = !!onRoad(u, z), b = BLOCKS.find((q) => CX + u > q.x0 && CX + u < q.x1 && z > q.z0 && z < q.z1), id = b ? `${b.col},${b.row}` : '', out = !b && !road && !(u > 236 && z > -60 && z < 60) && !(u < -206 && z > 70 && z < 126), g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), P = g.attributes.position, V = g.attributes.uv; for (let q = 0; q < 4; q++) V.setXY(q, (P.getX(q) + u) / 4, (P.getZ(q) + z) / 4);
    if (road) k.road.add(g, pose(CX + u, 0, z), '#8c8883'); else { k.pave.add(g, pose(CX + u, KERB, z), out ? '#b08a62' : id === '2,0' ? '#c4a27c' : id === '4,0' || id === '5,0' || id === '1,0' ? '#e6d3b4' : '#d5c9b6'); const kerb = (x: number, zz: number, kw: number, kd: number) => k.paint.box(kw, KERB + 0.02, kd, pose(CX + x, KERB / 2, zz), '#c9c0b0'); if (onRoad(u, Z[j] + 0.1)) kerb(u, Z[j] - 0.09, w, 0.18); if (onRoad(u, Z[j - 1] - 0.1)) kerb(u, Z[j - 1] + 0.09, w, 0.18); if (onRoad(U[i] + 0.1, z)) kerb(U[i] - 0.09, z, 0.18, d); if (onRoad(U[i - 1] - 0.1, z)) kerb(U[i - 1] + 0.09, z, 0.18, d); }
  }
  const mark = (x: number, z: number, w: number, d: number) => k.paint.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), pose(CX + x, 0.015, z), '#e6e0d0');
  const sides = STREETS.filter((s) => s.along === 'z'), mains = STREETS.filter((s) => s.along === 'x'); for (let u = -190; u < 228; u += 5) if (!sides.some((s) => Math.abs(u - s.at) < s.half + 4)) mark(u, 0, 2.4, 0.16);
  for (const s of sides) for (const m of mains) for (const q of [-1, 1]) { if (m.id === 'harnet' || m.id === 'nakfa') for (let i = 0; i < Math.floor(m.half); i++) mark(s.at + q * (s.half + 1.6), m.at - m.half + 1 + i * 2, 2, 0.8); }
  for (const [id, text] of [['harnet', 'ጎደና ሓርነት · Harnet'], ['nakfa', 'ጎደና ናቕፋ · Nakfa'], ['afabet', 'ጎደና ኣፍዓበት · Afabet']] as const) { const m = mains.find((q) => q.id === id)!; for (const s of sides) if (s.at > -190 && s.at < 200) plate(k, s.at + s.half + 0.7, m.at + m.half + 0.7, text, 0); } plate(k, -192.6, 70, 'ጎደና ሰማእታት · Sematat', Math.PI / 2); plate(k, -188, 136, 'ጎደና መረብ · Mereb', 0);
}
function plate(k: Kit, u: number, z: number, text: Sign, rot: number) { k.paint.tube(0.04, 0.04, 2.9, pose(CX + u, KERB, z), '#3a3a3a', 6); for (const r of [0, Math.PI]) sign(k, text, mul(pose(CX + u, 2.8, z, rot + r), pose(0, 0, 0.06)), 1.7, 0.42); }
function smallThings(k: Kit) {
  const r = rng(8); for (const l of LAMPS) { const m = at(l); k.paint.tube(0.09, 0.05, 4.7, m, '#2f3a38', 7); k.paint.box(0.5, 0.06, 0.06, mul(m, pose(0, 4.5, 0)), '#2f3a38'); for (const s of [-1, 1]) k.lamp.add(new THREE.SphereGeometry(0.17, 9, 7), mul(m, pose(s * 0.26, 4.72, 0)), '#ffffff'); }
  for (const b of CITY_BENCHES) { const m = at(b); for (let i = 0; i < 4; i++) k.paint.box(1.7, 0.05, 0.1, mul(m, pose(0, 0.45, -0.18 + i * 0.13)), '#7a4f30'); for (let i = 0; i < 3; i++) k.paint.box(1.7, 0.1, 0.04, mul(m, pose(0, 0.62 + i * 0.14, -0.25)), '#7a4f30'); for (const s of [-0.7, 0.7]) k.paint.box(0.06, 0.9, 0.5, mul(m, pose(s, 0.42, -0.03)), '#2f3a38'); }
  for (const t of TABLES) { const m = at(t); k.paint.add(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 16), mul(m, pose(0, 0.74, 0)), '#efe7d6'); k.paint.tube(0.05, 0.05, 0.74, m, '#2f3a38', 6); for (const a of [0.6, 2.7, 4.6]) { const c = mul(m, mul(pose(0, 0, 0, a), pose(0, 0, 0.75))); k.paint.box(0.4, 0.05, 0.4, mul(c, pose(0, 0.45, 0)), '#a4342a'); k.paint.box(0.4, 0.45, 0.05, mul(c, pose(0, 0.7, 0.19)), '#a4342a'); for (const x of [-0.16, 0.16]) for (const z of [-0.16, 0.16]) k.paint.box(0.03, 0.45, 0.03, mul(c, pose(x, 0.22, z)), '#2f3a38'); } }
  const goods = [['#c23b2c', '#d8652f', '#e2a02f'], ['#6f8d3a', '#87a84a', '#c9d28a'], ['#d9b45f', '#c79a4a', '#efe0b0'], ['#8a5a76', '#b5533c', '#2f6f8a']], stall = (o: { x: number; z: number; rot: number }, kind: number, big: boolean) => { const m = at(o), W = big ? 3.4 : 3; k.paint.box(W, 0.1, big ? 0.9 : 1.2, mul(m, pose(0, big ? COUNTER : 0.86, 0)), '#8a6340'); for (const x of [-1, 1]) for (const z of [-1, 1]) k.paint.tube(0.05, 0.04, 2.5, mul(m, pose(x * (W / 2 + 0.05), 0, z * 1.05)), '#6b4a30', 6); for (let i = 0; i < 8; i++) k.paint.box((W + 0.5) / 8, 0.05, 2.7, mul(m, pose((i + 0.5) * ((W + 0.5) / 8) - (W + 0.5) / 2, 2.52, 0, 0, 0.09)), i % 2 ? '#efe4cc' : ['#b3372a', '#2d6a86', '#d69a2d', '#4f7a3c'][kind % 4]); k.paint.box(W - 0.1, big ? COUNTER : 0.8, 0.06, mul(m, pose(0, 0.42, 0.44)), '#b08a5a'); const c = goods[kind % 4], y = big ? COUNTER + 0.05 : 0.92; for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.6; if (kind % 4 === 3) for (let q = 0; q < 4; q++) k.paint.box(0.46, 0.09, 0.5, mul(m, pose(x, y + 0.05 + q * 0.09, 0)), c[(i + q) % 3]); else for (let q = 0; q < 9; q++) k.paint.add(new THREE.IcosahedronGeometry(0.085, 0), mul(m, pose(x + (q % 3 - 1) * 0.13, y + (q > 5 ? 0.17 : 0.06), (Math.floor(q / 3) % 2 - 0.4) * 0.24 + r() * 0.05, q)), c[(i + q) % 3]); } };
  for (const s of MARKET_STALLS) stall(s, s.seed, false); CITY_COUNTERS.slice(0, 2).forEach((c, i) => { stall(c, i ? 3 : 2, true); k.paint.box(3.2, COUNTER, 0.75, mul(at(c), pose(0, COUNTER / 2, 0)), '#9a6e44'); });
  for (const b of Object.values(BOARDS)) { const m = at(b); k.paint.tube(0.05, 0.05, 1.3, mul(m, pose(-0.4, 0, 0)), '#3a3a3a', 6); k.paint.tube(0.05, 0.05, 1.3, mul(m, pose(0.4, 0, 0)), '#3a3a3a', 6); sign(k, 'i', mul(m, pose(0, 1.35, 0.05, 0, -0.3)), 1.1, 0.7); sign(k, 'i', mul(m, pose(0, 1.35, -0.05, Math.PI, -0.3)), 1.1, 0.7); }
}

// --- Vehicles: our own rounded shapes, no real make. ---
export function vehicle(kind: Kind, tint: string): THREE.BufferGeometry {
  const b = new Builder(), wheel = (x: number, z: number, r: number) => { b.add(new THREE.CylinderGeometry(r, r, 0.22, 14).rotateZ(Math.PI / 2), pose(x, r, z), '#1f1c1b'); b.add(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.24, 10).rotateZ(Math.PI / 2), pose(x, r, z), '#b9b6ae'); };
  if (kind === 'moto') { wheel(0, 0.72, 0.33); wheel(0, -0.72, 0.33); b.box(0.16, 0.18, 1.3, pose(0, 0.55, 0), '#2a2a2a'); b.box(0.36, 0.26, 0.55, pose(0, 0.86, 0.25), tint); b.box(0.3, 0.12, 0.6, pose(0, 0.86, -0.3), '#1b1b1b'); b.box(0.66, 0.05, 0.05, pose(0, 1.12, 0.55), '#333'); b.box(0.06, 0.4, 0.06, pose(0, 0.9, 0.62), '#333'); b.box(0.14, 0.12, 0.06, pose(0, 0.96, 0.68), '#fff6d0'); b.box(0.4, 0.55, 0.26, pose(0, 1.3, -0.18, 0, 0.25), '#2b3442'); b.add(new THREE.SphereGeometry(0.15, 12, 9), pose(0, 1.72, -0.06), '#f2f2f2'); for (const s of [-1, 1]) { b.box(0.11, 0.42, 0.11, pose(s * 0.17, 1.05, 0.02, 0.9), '#22262e'); b.box(0.09, 0.4, 0.09, pose(s * 0.22, 1.3, 0.18, 1.1), '#2b3442'); } return b.build(); }
  return smoothVehicle(kind, tint);
}
/** A flowering jacaranda: it stands where every third palm was, so nothing new blocks the pavement. */
function jacaranda() {
  const wood = new Builder(), leaf = new Builder(), r = rng(31);
  for (let i = 0; i < 6; i++) wood.tube(0.22 - i * 0.015, 0.2 - i * 0.015, 0.62, pose(Math.sin(i * 0.5) * 0.08, i * 0.58, 0, i), '#7a5f48', 8);
  for (const a of [0.3, 2.4, 4.5]) wood.tube(0.1, 0.05, 2, pose(0, 3.1, 0, a, 0, 0.62), '#7a5f48', 6);
  const tones = ['#8f6fc4', '#a585d6', '#7b5cb0', '#b79be0', '#6f9150'];
  for (let i = 0; i < 420; i++) {
    const a = r() * Math.PI * 2, e = r() * 2 - 0.6, R = 1.3 + r() * 0.8, x = Math.cos(a) * Math.cos(e) * R * 1.25, y = 4.7 + Math.sin(e) * R * 0.75, z = Math.sin(a) * Math.cos(e) * R * 1.25;
    leaf.add(new THREE.CircleGeometry(0.2 + r() * 0.14, 5), pose(x, y, z, r() * 6, r() * 3 - 1.5, r() * 3), new THREE.Color(tones[Math.floor(r() * tones.length)]));
  }
  return { wood: wood.build(), leaf: leaf.build() };
}
function palm() {
  const wood = new Builder(), leaf = new Builder(), r = rng(12), H = 7.6; for (let i = 0; i < 9; i++) wood.tube(0.25 - i * 0.008, 0.225 - i * 0.008, H / 9 + 0.05, pose(Math.sin(i * 0.3) * 0.05, (i * H) / 9, 0, i), i % 2 ? '#8f7a62' : '#7d6a54', 8); wood.add(new THREE.SphereGeometry(0.36, 9, 7).scale(1, 1.4, 1), pose(0.05, H - 0.2, 0), '#8a6a44');
  for (let i = 0; i < 26; i++) { const up = i / 26, a = i * 2.4, len = 2.5 + r() * 0.7, g = new THREE.PlaneGeometry(0.75, len, 2, 7).translate(0, len / 2, 0), P = g.attributes.position; for (let q = 0; q < P.count; q++) { const t = P.getY(q) / len, w = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)), x = P.getX(q) * w, droop = (0.35 + (1 - up) * 1.5) * t * t; P.setXYZ(q, x, len * (t * (up * 1.05 - 0.05) - droop * 0.5) - Math.abs(x) * 0.6, len * t * (1 - up * 0.45)); } g.computeVertexNormals(); leaf.add(g, pose(0.05, H, 0, a), new THREE.Color(up > 0.25 ? '#7f9c48' : '#a89a58').multiplyScalar(0.8 + r() * 0.4)); }
  return { wood: wood.build(), leaf: leaf.build() };
}

export class CityView {
  readonly group = new THREE.Group(); private mats: Record<keyof Kit, THREE.Material>; private leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); private cars: THREE.Mesh[] = []; private gloss = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.3 }); private textures: THREE.Texture[] = []; private home: HomeView; private shop: ShopView;
  constructor(scene: THREE.Object3D, private q: { textures: number; shadows: boolean }, stone: ReturnType<typeof tex.stone>) {
    const k: Kit = { wall: new Builder(), stone: new Builder(), paint: new Builder(), glass: new Builder(), pave: new Builder(), road: new Builder(), sign: new Builder(), lamp: new Builder() };
    streets(k); suburbs(k, q.textures > 256 ? 420 : 230); for (const b of BUILDINGS) house(k, b); cathedral(k); mosque(k); mariam(k); opera(k); cinema(k); tagliero(k); publicPlaces(k); smallThings(k);
    const T = { wall: tex.plaster(q.textures), pave: tex.paving(q.textures), road: tex.asphalt(q.textures) }, std = (o: object, rough: number) => new THREE.MeshStandardMaterial({ ...o, vertexColors: true, roughness: rough }), signs = signTexture(); this.textures = [...Object.values(T).flatMap((t) => [t.map, t.normalMap]), signs];
    this.mats = { wall: std(T.wall, 0.92), stone: std(stone, 0.95), paint: std({}, 0.72), glass: std({ emissive: '#ffb45c', emissiveIntensity: 0, color: '#33434a', metalness: 0.25, envMapIntensity: 1.3 }, 0.16), pave: std(T.pave, 0.95), road: std(T.road, 0.97), sign: new THREE.MeshStandardMaterial({ map: signs, roughness: 0.7 }), lamp: std({ emissive: '#ffd89a', emissiveIntensity: 0.25 }, 0.4) };
    for (const n of Object.keys(k) as (keyof Kit)[]) { const m = new THREE.Mesh(k[n].build(), this.mats[n]); m.castShadow = q.shadows && !['pave', 'road', 'glass', 'lamp', 'sign'].includes(n); m.receiveShadow = true; this.group.add(m); }
    const p = palm(), j = jacaranda(), trees: [THREE.BufferGeometry, THREE.Material, typeof PALMS][] = [];
    const palms = PALMS.filter((_, n) => n % 3 !== 2), flowering = PALMS.filter((_, n) => n % 3 === 2);
    trees.push([p.wood, this.mats.paint, palms], [p.leaf, this.leaf, palms], [j.wood, this.mats.paint, flowering], [j.leaf, this.leaf, flowering]);
    for (const [g, m, list] of trees) { const i = new THREE.InstancedMesh(g, m, list.length); list.forEach((o, n) => i.setMatrixAt(n, pose(o.x, KERB, o.z, n * 1.7, 0, 0, 0.88 + hash2(n, 3, 4) * 0.28))); i.castShadow = q.shadows; i.frustumCulled = false; this.group.add(i); }
    const bus = vehicle('bus', '#c0392b'); BUSES.forEach((o, i) => { const m = new THREE.Mesh(bus, this.gloss); m.position.set(o.x, KERB, o.z); m.rotation.y = o.rot + (i ? 0 : 0.03); m.castShadow = q.shadows; m.add(i ? busSigns(['Keren · Massawa', 'ከረን · ባጽዕ'], '2') : busSigns(['Adi Felema', 'ዓዲ ፈለማ'], '1')); this.group.add(m); }); this.stands(); scene.add(this.group); this.home = new HomeView(scene, q.shadows);
    this.photoFronts();
    const front = roomOf('shop').d / 2 + 0.12, board = (t: Sign) => { const s: Kit = { ...k, sign: new Builder(), paint: new Builder() }; sign(s, t, pose(0, 3.02, front), 4.6, 0.82); const g = new THREE.Mesh(s.sign.build(), this.mats.sign), e = new THREE.Mesh(s.paint.build(), this.mats.paint); g.add(e); return g; }; this.shop = new ShopView(scene, q.shadows, { none: board('ንክራይ · TO LET'), grocery: board('ድኳን ኣስቤዛ · GROCERY'), cafe: board('ቤት ቡን · CAFE'), clothes: board('ክዳን · CLOTHES') });
  }
  /** The car stand and the casino: a canopy on the south pavement of Harnet Avenue, each with a coloured sign. */
  /** Real photos on the fronts of landmarks. Loaded after the city appears; until then the plain wall shows. */
  private photoFronts() {
    const L = LAND.cinema, mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }), m = new THREE.Mesh(new THREE.PlaneGeometry(CINEMA_FRONT.w, CINEMA_FRONT.h), mat);
    m.applyMatrix4(mul(at(L), pose(0, CINEMA_FRONT.h / 2, L.d / 2 + 0.04))); m.receiveShadow = true; this.group.add(m);
    new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}photos/cinema-impero.jpg`, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.textures.push(t); mat.map = t; mat.needsUpdate = true; });
  }
  private stands() {
    const std = (c: string, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: e ? c : '#000', emissiveIntensity: e });
    const stand = (x: number, z: number, roof: string, glow: string, table: string, text: string) => {
      const g = new THREE.Group(); g.position.set(x, KERB, z);
      for (const [px, pz] of [[-2.4, -1.6], [2.4, -1.6], [-2.4, 1.6], [2.4, 1.6]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 8), std('#3a3a3a')); p.position.set(px, 1.6, pz); g.add(p); }
      const r = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.25, 4), std(roof)); r.position.y = 3.3; r.castShadow = this.q.shadows; g.add(r);
      const c = document.createElement('canvas'); c.width = 512; c.height = 96; const d = c.getContext('2d')!; d.fillStyle = roof; d.fillRect(0, 0, 512, 96); d.strokeStyle = d.fillStyle = glow; d.lineWidth = 6; d.strokeRect(6, 6, 500, 84); d.font = "800 50px 'Noto Sans Ethiopic', sans-serif"; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillText(text, 256, 51, 470);
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; this.textures.push(map); const b = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.86), new THREE.MeshStandardMaterial({ map, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.35, roughness: 0.7, side: THREE.DoubleSide })); b.position.set(0, 3.9, -1.9); b.rotation.y = Math.PI; g.add(b);
      const t = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.1), std(table)); t.position.set(0, 0.45, 0); t.castShadow = this.q.shadows; g.add(t); this.group.add(g);
    };
    stand(CX - 172, 10.5, '#3d6b5a', '#f3d36b', '#7a5c3a', 'CARS · መኪና'); stand(CX + 182, 10.5, '#8b1e2d', '#ffd24a', '#1f6b3a', 'CASINO · ካዚኖ'); stand(CX + 100, 10.5, '#0b2a66', '#ffffff', '#8a5f3a', 'FOOD · መግቢ');
  }
  update(cars: readonly { kind: Kind; tint: string; x: number; z: number; h: number; roll: number }[], hour: number, room: RoomId, door: number, shop: ShopLook | null, shopDoor: number) {
    this.home.update(room, door); this.shop.update(shop, shopDoor);
    const night = hour < 6 || hour > 18.2 ? 1 : hour > 17.2 ? (hour - 17.2) : hour < 6.8 ? 6.8 - hour : 0; (this.mats.glass as THREE.MeshStandardMaterial).emissiveIntensity = night * 0.85; (this.mats.lamp as THREE.MeshStandardMaterial).emissiveIntensity = 0.25 + night * 3.2;
    cars.forEach((c, i) => { let m = this.cars[i]; const key = `${c.kind}${c.tint}`; if (!m) { m = this.cars[i] = new THREE.Mesh(vehicle(c.kind, c.tint), this.gloss); m.userData.key = key; m.castShadow = this.q.shadows; m.receiveShadow = true; this.group.add(m); } else if (m.userData.key !== key) { m.geometry.dispose(); m.geometry = vehicle(c.kind, c.tint); m.userData.key = key; } m.visible = true; m.position.set(c.x, 0.01 + Math.sin(c.roll * 3) * 0.008, c.z); m.rotation.y = c.h; });
    for (let i = cars.length; i < this.cars.length; i++) this.cars[i].visible = false;
  }
  dispose() { this.home.dispose(); this.shop.dispose(); release(this.group); for (const m of Object.values(this.mats)) m.dispose(); this.leaf.dispose(); this.gloss.dispose(); for (const t of this.textures) t.dispose(); }
}
