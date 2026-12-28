/** The player's fields with their crops, the sack on the donkey and a lost basket. All shapes are built in code for now. */
import * as THREE from 'three';
import { clamp, hash2, lerp } from '../core/math';
import { CROPS, type Crop } from '../server/economy';
import { PLOT, PLOTS } from '../village/farm';
import { height } from '../world/terrain';
import { Builder, pose, release } from './geometry';
import type { FarmFrame } from './view';

const SIDE = 8, ROOM = PLOTS.length * SIDE * SIDE;
function blade(b: Builder, a: number, lean: number, h: number, w: number, color: string, from = 0) { const g = new THREE.PlaneGeometry(w, h, 1, 2).translate(0, h / 2, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const t = P.getY(i) / h; P.setXYZ(i, P.getX(i) * (1 - t * 0.75), P.getY(i) * (1 - lean * t * 0.35), t * t * lean * h); } g.computeVertexNormals(); b.add(g, pose(Math.sin(a) * 0.03, from, Math.cos(a) * 0.03, a), color); }
/** One tuft of a ripe crop, one metre of growth. White parts take the colour of the season. */
function plant(c: Crop): THREE.BufferGeometry {
  const b = new Builder();
  if (c === 'barley') for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.05, x = Math.sin(a) * r, z = Math.cos(a) * r; b.add(new THREE.PlaneGeometry(0.022, 0.62).translate(0, 0.31, 0), pose(x, 0, z, a, 0.12), '#e8e8c8'); b.add(new THREE.ConeGeometry(0.03, 0.2, 4).translate(0, 0.7, 0), pose(x, 0, z, a, 0.14), '#fff6cf'); for (const k of [-1, 1]) b.add(new THREE.PlaneGeometry(0.008, 0.2).translate(k * 0.02, 0.86, 0), pose(x, 0, z, a, 0.14, k * -0.06), '#fff3c0'); }
  else if (c === 'teff') for (let i = 0; i < 11; i++) { const a = i * 2.4; blade(b, a, 0.55 + (i % 3) * 0.2, 0.5 + (i % 4) * 0.05, 0.018, '#e4e6c4'); b.add(new THREE.PlaneGeometry(0.075, 0.2).translate(0, 0.1, 0), pose(Math.sin(a) * 0.16, 0.42 + (i % 3) * 0.05, Math.cos(a) * 0.16, a, 0.5), i % 2 ? '#e9c9b4' : '#f5e3bd'); }
  else if (c === 'sorghum') { b.tube(0.022, 0.014, 1.45, pose(0, 0, 0), '#d9e0b4', 5); for (let i = 0; i < 7; i++) blade(b, i * 2.5, 1.05, 0.62, 0.07, '#dfe8bd', 0.18 + i * 0.16); for (let i = 0; i < 17; i++) { const a = i * 2.4, t = i / 16, r = 0.052 * Math.sin(0.35 + t * 2.6); b.add(new THREE.IcosahedronGeometry(0.026 + (i % 3) * 0.004, 0).scale(1, 1.35, 1), pose(Math.sin(a) * r, 1.44 + t * 0.25, Math.cos(a) * r, a), i % 2 ? '#d08a5c' : '#b86a44'); } }
  else { b.tube(0.03, 0.015, 0.8, pose(0, 0, 0), '#8a7358', 5); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 0.22 + (i / 26) * 0.72, r = 0.36 * (1.15 - y * 0.75); b.add(new THREE.PlaneGeometry(0.14, 0.27).translate(0, 0.12, 0), pose(Math.sin(a) * r * 0.55, y, Math.cos(a) * r * 0.55, a, 1.05), i % 3 ? '#c9e2b2' : '#aecf98'); } for (let i = 0; i < 12; i++) { const a = i * 2.1; b.add(new THREE.IcosahedronGeometry(0.03, 0), pose(Math.sin(a) * 0.22, 0.32 + (i % 5) * 0.11, Math.cos(a) * 0.22), '#ff4a36'); } }
  return b.build();
}
const TALL: Record<Crop, number> = { barley: 1.05, teff: 1.1, sorghum: 1.08, coffee: 1.35 }, YOUNG: Record<Crop, string> = { barley: '#6f9a3c', teff: '#7da04a', sorghum: '#6d9a3e', coffee: '#4f7f3a' }, RIPE: Record<Crop, string> = { barley: '#e0b44c', teff: '#d9b160', sorghum: '#a9a44e', coffee: '#4a7636' };

export class FarmView {
  private group = new THREE.Group(); private soil: THREE.Mesh[] = []; private crops = new Map<Crop, THREE.InstancedMesh>(); private sack: THREE.Mesh; private basket: THREE.Mesh; private mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.6 }); private leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); private shown = ''; private loads = new Map<string, THREE.Mesh>(); private goods = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  constructor(scene: THREE.Object3D, shadows: boolean) {
    for (const p of PLOTS) { const g = new THREE.PlaneGeometry(PLOT, PLOT, 40, 14).rotateX(-Math.PI / 2); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); const m = new THREE.Mesh(g, this.mat); m.position.set(p.x, 0, p.z); m.receiveShadow = true; this.soil.push(m); this.group.add(m); }
    // Field stones mark the corners.
    const edge = new Builder(); for (const p of PLOTS) for (let i = 0; i < 20; i++) { const s = Math.floor(i / 5), t = (i % 5) / 5 - 0.5, h = PLOT / 2 + 0.2, [x, z] = [[t * PLOT, -h], [h, t * PLOT], [-t * PLOT, h], [-h, -t * PLOT]][s], k = 0.1 + hash2(i, p.n, 5) * (i % 5 ? 0.06 : 0.16); edge.add(new THREE.IcosahedronGeometry(k, 0).scale(1.2, 0.75, 1), pose(p.x + x, height(p.x + x, p.z + z) + 0.02, p.z + z, i), i % 2 ? '#a48f7a' : '#8f7b68'); }
    const stones = new THREE.Mesh(edge.build(), this.mat); stones.receiveShadow = true; this.group.add(stones);
    for (const c of CROPS) { const m = new THREE.InstancedMesh(plant(c), this.leaf, ROOM); m.count = 0; m.frustumCulled = false; m.castShadow = shadows; m.receiveShadow = true; this.crops.set(c, m); this.group.add(m); }
    const s = new Builder(); for (const k of [-1, 1]) s.add(new THREE.SphereGeometry(0.23, 10, 8).scale(0.72, 1.15, 1.25), pose(k * 0.34, -0.08, 0, 0, 0, k * 0.24), '#c4a270', (_x, y) => 0.8 + y * 0.7); s.box(0.72, 0.05, 0.12, pose(0, 0.16, 0.14), '#7a5230'); s.box(0.72, 0.05, 0.12, pose(0, 0.16, -0.14), '#7a5230');
    const w = new Builder(); w.add(new THREE.CylinderGeometry(0.24, 0.17, 0.2, 14, 1, true).translate(0, 0.1, 0), null, '#d8ab58'); w.add(new THREE.CircleGeometry(0.17, 14).rotateX(-Math.PI / 2).translate(0, 0.02, 0), null, '#8a5c26'); for (const y of [0.05, 0.13]) w.add(new THREE.TorusGeometry(0.18 + y * 0.32, 0.014, 5, 18).rotateX(Math.PI / 2).translate(0, y, 0), null, y > 0.1 ? '#b3261e' : '#2d6a86'); w.add(new THREE.TorusGeometry(0.2, 0.014, 5, 14, Math.PI).translate(0, 0.19, 0), null, '#a87632');
    const loads: [NonNullable<FarmFrame['load']>, (b: Builder) => void][] = [
      ['food', (b) => { b.box(0.42, 0.4, 0.34, pose(0, 0, 0), '#b8291f'); b.box(0.43, 0.06, 0.35, pose(0, 0.12, 0), '#f1e6cf'); }], ['parcel', (b) => { b.box(0.46, 0.36, 0.3, pose(0, 0, 0), '#b98d5a'); b.box(0.07, 0.37, 0.31, pose(0, 0, 0), '#e6d3a8'); }], ['documents', (b) => { b.box(0.4, 0.3, 0.1, pose(0, 0, 0.05), '#6b4428'); b.box(0.41, 0.14, 0.12, pose(0, 0.08, 0.05), '#83583a'); }],
      ['groceries', (b) => { b.box(0.36, 0.4, 0.26, pose(0, -0.02, 0), '#c9a878'); for (let i = 0; i < 6; i++) b.add(new THREE.IcosahedronGeometry(0.07, 0), pose(-0.12 + (i % 3) * 0.12, 0.2, i > 2 ? 0.06 : -0.06), ['#c23b2c', '#6f8d3a', '#e2a02f'][i % 3]); }], ['cloth', (b) => { for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.09, 0.09, 0.56, 10).rotateZ(Math.PI / 2), pose(0, -0.1 + (i > 1 ? 0.17 : 0), (i % 2) * 0.17 - 0.08), ['#2f6f8a', '#e9d9b4', '#a4342a', '#d8a23a'][i]); }],
      ['fragile', (b) => { b.box(0.5, 0.08, 0.34, pose(0, -0.2, 0), '#8a6340'); for (const x of [-0.13, 0.13]) { b.add(new THREE.SphereGeometry(0.13, 10, 8), pose(x, -0.03, 0), '#a4552f'); b.tube(0.05, 0.07, 0.12, pose(x, 0.08, 0), '#a4552f', 10); } }], ['grain', (b) => { b.add(new THREE.LatheGeometry([[0, -0.36], [0.2, -0.35], [0.27, -0.27], [0.28, 0], [0.25, 0.2], [0.14, 0.3], [0.06, 0.34], [0.12, 0.42], [0, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 14).scale(1, 1, 0.7), pose(0, 0.02, 0.05), '#c9ab7b'); b.tube(0.075, 0.075, 0.04, pose(0, 0.36, 0.05), '#6b4630', 10); }],
      ['dish', (b) => { b.add(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 20), pose(0, 0, 0), '#b9bcc0'); b.add(new THREE.CylinderGeometry(0.19, 0.15, 0.05, 18), pose(0, 0.04, 0), '#f3ead6'); b.add(new THREE.SphereGeometry(0.12, 10, 6).scale(1, 0.5, 1), pose(0, 0.07, 0), '#b5533c'); }],
    ]; for (const [n, make] of loads) { const b = new Builder(); make(b); const m = new THREE.Mesh(b.build(), this.goods); m.castShadow = shadows; m.visible = false; this.loads.set(n, m); scene.add(m); }
    const dbl = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }); this.sack = new THREE.Mesh(s.build(), dbl); this.basket = new THREE.Mesh(w.build(), dbl); this.sack.castShadow = this.basket.castShadow = shadows; this.sack.visible = this.basket.visible = false; scene.add(this.group, this.sack, this.basket);
  }
  update(f: FarmFrame, at: { x: number; y: number; z: number; h: number }, time: number, animal: { x: number; y: number; z: number; h: number; seat: number; lift: number } | null) {
    this.sack.visible = !!animal; if (animal) { this.sack.position.set(animal.x - Math.sin(animal.h) * 0.34, animal.y + animal.seat + animal.lift - 0.02, animal.z - Math.cos(animal.h) * 0.34); this.sack.rotation.y = animal.h; }
    const s = Math.sin(at.h), c = Math.cos(at.h), tray = f.load === 'dish'; for (const [n, m] of this.loads) { m.visible = n === f.load; if (m.visible) { m.position.set(at.x + (tray ? -c * 0.36 + s * 0.24 : -s * 0.33), at.y + (tray ? 0.92 : 1.22) + Math.sin(time * 9) * 0.004, at.z + (tray ? s * 0.36 + c * 0.24 : -c * 0.33)); m.rotation.y = at.h; } }
    this.basket.visible = !!f.lost; if (f.lost) { this.basket.position.set(f.lost.x, height(f.lost.x, f.lost.z) + 0.03, f.lost.z); this.basket.scale.setScalar(1.25 + Math.sin(time * 3) * 0.05); }
    this.group.visible = Math.hypot(at.x - 35, at.z - 110) < 95; if (!this.group.visible) return;
    const key = f.plots.map((p) => `${p.state}${p.crop}${Math.round(p.grow * 60)}${p.wet}`).join(); if (key === this.shown) return; this.shown = key; this.till(f); this.sow(f);
  }
  private till(f: FarmFrame) {
    f.plots.forEach((p, i) => {
      const m = this.soil[i], o = PLOTS[i], P = m.geometry.attributes.position, C = m.geometry.attributes.color, c = new THREE.Color(), worked = p.state === 'ready' || p.state === 'growing';
      for (let k = 0; k < P.count; k++) { const x = P.getX(k), z = P.getZ(k), n = hash2(Math.round(x * 9), Math.round(z * 5), i), rim = Math.max(Math.abs(x), Math.abs(z)) > PLOT / 2 - 0.05, row = Math.sin(((x + PLOT / 2) / PLOT) * SIDE * Math.PI * 2 - Math.PI / 2); P.setY(k, height(o.x + x, o.z + z) + (rim ? -0.05 : 0.05 + (worked ? 0.06 + row * 0.055 : n * 0.03))); c.set(worked ? (p.wet ? '#4a2f1e' : '#6e4a30') : p.state === 'none' ? '#8d7a52' : '#94714f').multiplyScalar(0.82 + n * 0.25 + (worked ? row * 0.14 : 0)); C.setXYZ(k, c.r, c.g, c.b); }
      P.needsUpdate = C.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
    });
  }
  private sow(f: FarmFrame) {
    const n: Record<string, number> = {}, c = new THREE.Color(), ripe = new THREE.Color();
    f.plots.forEach((p, i) => {
      if (p.state !== 'growing' || !p.crop) return; const o = PLOTS[i], m = this.crops.get(p.crop)!, bush = p.crop === 'coffee', side = bush ? 4 : SIDE, gap = PLOT / side, g = p.grow;
      for (let a = 0; a < side; a++) for (let b = 0; b < side; b++) { const r = hash2(a, b, i + 7), q = hash2(b, a, i + 40), x = o.x + (a + 0.5 - side / 2) * gap + (r - 0.5) * 0.12, z = o.z + (b + 0.5 - side / 2) * gap + (q - 0.5) * gap * 0.5, k = TALL[p.crop] * (0.12 + 0.88 * Math.sqrt(g)) * (0.85 + r * 0.3), w = bush ? 1.15 * k : lerp(0.6, 1.35, g) * (0.9 + q * 0.3); m.setMatrixAt(n[p.crop] ?? 0, pose(x, height(x, z) + 0.12, z, r * 40, 0, 0, [w, k, w])); c.set(YOUNG[p.crop]).lerp(ripe.set(RIPE[p.crop]), clamp((g - 0.6) / 0.35, 0, 1)).multiplyScalar(0.95 + q * 0.35); m.setColorAt(n[p.crop] ?? 0, c); n[p.crop] = (n[p.crop] ?? 0) + 1; }
    });
    for (const [k, m] of this.crops) { m.count = n[k] ?? 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  dispose() { for (const m of this.loads.values()) release(m); this.goods.dispose(); (this.sack.material as THREE.Material).dispose(); this.mat.dispose(); this.leaf.dispose(); release(this.group); release(this.sack); release(this.basket); }
}
