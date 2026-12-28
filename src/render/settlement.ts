/** Builds the village: hidmo and agdo houses, dry stone walls, benches, pots and the water point. Placeholder models. */
import * as THREE from 'three';
import { hash2, rng } from '../core/math';
import { BENCHES, DAERO, DOOR, HOUSES, LOOKOUT, POTS, SPRING, WALLS, type House } from '../world/layout';
import { height } from '../world/terrain';
import { Builder, mul, pose, release } from './geometry';
import { daero, type PlantMaterials } from './plants';
import { furniture, games, stalls, yard, type Kit } from './props';
import { DOORS } from '../village/objects';
import * as tex from './textures';

type Set = Kit;
function hidmo(s: Set, h: House, seed: number) {
  const y = height(h.x, h.z), at = pose(h.x, y, h.z, h.rot), put = (x: number, yy: number, z: number, ry = 0, rx = 0, rz = 0) => mul(at, pose(x, yy, z, ry, rx, rz)), H = 2.95, { w, d } = h, f = d / 2;
  const tint = ['#d8c6ae', '#cdb79c', '#dccfb9', '#c9b097'][seed % 4];
  s.stone.box(w + 0.5, 1.2, d + 0.5, put(0, -0.42, 0), '#a8947e');            // Footing
  s.stone.box(w + 0.3, 0.9, 2.6, put(0, -0.29, f + 1.25), '#b8a48c');          // Porch floor
  if (h.use) {
    // Real walls with a doorway and window openings, so light and people come in.
    const T = 0.45, side = (w - DOOR) / 2, mid = DOOR / 2 + side / 2, win = w * 0.3, ww = 0.8, lo = 1.25, hi = 1.95, block = (x: number, y0: number, y1: number, z: number, bw: number, bd: number) => s.stone.box(bw, y1 - y0, bd, put(x, (y0 + y1) / 2, z), tint);
    block(0, 0, H, -f + T / 2, w, T); for (const k of [-1, 1]) {
      block(k * (w / 2 - T / 2), 0, H, 0, T, d - T * 2); const a = win - ww / 2, b = win + ww / 2;
      block(k * mid, 0, lo, f - T / 2, side, T); block(k * mid, hi, H, f - T / 2, side, T); block(k * (DOOR / 2 + a) / 2, lo, hi, f - T / 2, a - DOOR / 2, T); block(k * (b + w / 2) / 2, lo, hi, f - T / 2, w / 2 - b, T);
      for (const y0 of [0.95, 2.04]) { s.wood.box(0.06, 0.13, d + 0.05, put(k * w / 2, y0, 0), '#b08c68'); s.wood.box(side, 0.13, 0.06, put(k * mid, y0, f), '#b08c68'); }
      s.wood.box(ww + 0.2, 0.09, T + 0.06, put(k * win, lo, f - T / 2), '#8a6446'); s.wood.box(ww + 0.2, 0.09, T + 0.06, put(k * win, hi, f - T / 2), '#8a6446'); s.wood.box(0.05, hi - lo, 0.05, put(k * win, (lo + hi) / 2, f - T / 2), '#8a6446');
      s.wood.box(0.12, 2.2, T + 0.08, put(k * (DOOR / 2 + 0.02), 1.1, f - T / 2), '#8a6446'); s.wood.tube(0.12, 0.1, H, put(k * 1.9, 0, 0.2), '#a88058', 8);
    }
    for (const y0 of [0.95, 2.04]) s.wood.box(w + 0.05, 0.13, 0.06, put(0, y0, -f), '#b08c68');
    block(0, 2.2, H, f - T / 2, DOOR, T); s.wood.box(DOOR + 0.3, 0.14, T + 0.08, put(0, 2.24, f - T / 2), '#8a6446'); s.wood.box(w - 0.6, 0.18, 0.2, put(0, H - 0.14, 0.2), '#8a6446');
    s.earth.box(w - T, 0.04, d - T, put(0, 0.17, 0), '#b8926a');
  } else { s.stone.box(w, H, d, put(0, H / 2, 0), tint); for (const b of [0.95, 2.0]) s.wood.box(w + 0.05, 0.13, d + 0.05, put(0, b, 0), '#b08c68'); }   // Timber courses
  // Flat roof of earth over beams, reaching out over the porch.
  s.earth.box(w + 0.75, 0.34, d + 2.95, put(0, H + 0.23, 1.2), '#a98660'); s.earth.box(w + 0.35, 0.16, d + 2.55, put(0, H + 0.44, 1.2), '#b8956c');
  for (let i = 0, n = Math.round(w / 0.62); i <= n; i++) s.wood.tube(0.075, 0.07, d + 3.5, put(-w / 2 + (i / n) * w, H - 0.02, -f - 0.5, 0, Math.PI / 2), '#7a5b40', 6);
  s.wood.box(w + 0.3, 0.2, 0.22, put(0, H - 0.18, f + 2.05), '#6f5239');
  for (const k of [-1, -0.34, 0.34, 1]) {
    const x = k * (w / 2 - 0.25); s.wood.tube(0.125, 0.1, H - 0.3, put(x, 0, f + 2.05), '#7c5d42', 7);
    s.wood.box(0.62, 0.14, 0.2, put(x, H - 0.34, f + 2.05), '#6f5239');
  }
  if (h.use) return;
  s.stone.box(w * 0.3, 0.42, 0.44, put(-w * 0.33, 0.33, f + 0.27), '#bfa98f'); // Porch seat
  s.wood.box(1.42, 2.22, 0.16, put(0, 1.11, f + 0.02), '#4d3625'); s.wood.box(1.12, 2.0, 0.2, put(0, 1.02, f + 0.05), ['#3f6f73', '#7d3b2a', '#5a7a4b', '#80613f'][seed % 4]);
  for (const k of [-1, 1]) { s.wood.box(0.86, 0.8, 0.14, put(k * w * 0.3, 1.6, f + 0.02), '#5a4030'); s.wood.box(0.6, 0.56, 0.18, put(k * w * 0.3, 1.6, f + 0.03), '#231812'); s.wood.box(0.06, 0.56, 0.2, put(k * w * 0.3, 1.6, f + 0.04), '#5a4030'); }
}
function agdo(s: Set, h: House) {
  const y = height(h.x, h.z), r = h.w / 2, at = pose(h.x, y, h.z, h.rot), H = 1.95;
  const wall = new THREE.CylinderGeometry(r, r + 0.08, H + 0.8, 26, 1, true).translate(0, (H - 0.8) / 2, 0), U = wall.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * Math.round(r * 3), U.getY(i) * 1.35);
  s.stone.add(wall, at, '#d2bfa4');
  const points = [[r + 0.62, H - 0.42], [r + 0.66, H - 0.3], [r * 0.72, H + 0.75], [r * 0.34, H + 1.72], [0.1, H + 2.5], [0, H + 2.52]].map(([a, b]) => new THREE.Vector2(a, b)).reverse();
  const roof = new THREE.LatheGeometry(points, 30), P = roof.attributes.position, R = roof.attributes.uv; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getX(i), P.getZ(i)), k = 1 + Math.sin(a * 13) * 0.012; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); R.setXY(i, R.getX(i) * 6, R.getY(i) * 2); }
  roof.computeVertexNormals(); s.thatch.add(roof, at, '#d9bd85', (_x, yy) => 0.72 + (yy - H) * 0.12);
  s.wood.tube(0.07, 0.03, 0.55, mul(at, pose(0, H + 2.35, 0)), '#6b4e37');
  s.wood.box(1.05, 1.75, 0.3, mul(at, pose(0, 0.87, r - 0.02)), '#5d432f'); s.wood.box(0.78, 1.58, 0.34, mul(at, pose(0, 0.79, r)), '#2a1c14');
}
function dryWalls(s: Set) {
  for (const w of WALLS) {
    const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], l = Math.hypot(dx, dz), n = Math.ceil(l / 2), ry = Math.atan2(-dz, dx);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = w.a[0] + dx * t, z = w.a[1] + dz * t, k = hash2(i, Math.round(w.a[0]), 3), h = w.h * (0.92 + k * 0.14);
      s.stone.box(l / n + 0.12, h + 0.7, 0.56, mul(pose(x, height(x, z), z, ry + (k - 0.5) * 0.05), pose(0, h / 2 - 0.35, 0)), ['#c3ae95', '#b5a088', '#cbb89f'][i % 3]);
      for (let j = 0; j < 3; j++) { const q = hash2(i, j, 9); s.stone.add(new THREE.IcosahedronGeometry(0.2 + q * 0.1, 1).scale(1.4, 0.55, 1), mul(pose(x, height(x, z), z, ry), pose((j - 1) * 0.6 + q * 0.2, h + 0.02, 0, q * 3)), '#b9a690'); }
    }
  }
}
const pot = (size: number) => new THREE.LatheGeometry([[0, 0], [0.13, 0.01], [0.25, 0.17], [0.26, 0.3], [0.17, 0.46], [0.09, 0.53], [0.1, 0.61], [0.135, 0.64], [0.1, 0.63], [0.06, 0.55]].map(([a, b]) => new THREE.Vector2(a * size, b * size)), 16);

export interface Village { group: THREE.Group; doors: Map<string, THREE.Group>; glow: THREE.MeshBasicMaterial; dispose(): void }
export function buildVillage(quality: { textures: number; leaves: number; shadows: boolean }, plants: PlantMaterials, stone: ReturnType<typeof tex.stone>): Village {
  const s: Set = { stone: new Builder(), earth: new Builder(), wood: new Builder(), thatch: new Builder(), paint: new Builder(), glow: new Builder() }, clay = s.paint, group = new THREE.Group(), r = rng(3);
  HOUSES.forEach((h, i) => (h.kind === 'hidmo' ? hidmo(s, h, i) : agdo(s, h)));
  dryWalls(s); furniture(s); stalls(s); yard(s); games(s);
  for (const b of BENCHES) { const at = pose(b.x, height(b.x, b.z), b.z, b.rot); s.stone.box(1.7, 0.16, 0.56, mul(at, pose(0, 0.38, 0)), '#d6c5ac'); for (const k of [-0.6, 0.6]) s.stone.box(0.3, 0.6, 0.44, mul(at, pose(k, 0.02, 0)), '#ad9a83'); }
  for (const p of POTS) clay.add(pot(p.s), pose(p.x, height(p.x, p.z), p.z, r() * 7), r() > 0.35 ? '#a4552f' : '#3a2a22');
  // Water point: a round stone basin.
  const y = height(SPRING.x, SPRING.z);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; s.stone.box(0.72, 0.95, 0.42, mul(pose(SPRING.x, y, SPRING.z, a), pose(0, 0.27, SPRING.r - 0.2)), i % 2 ? '#cbb89f' : '#b9a58c'); }
  const water = new THREE.Mesh(new THREE.CircleGeometry(SPRING.r - 0.3, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2b5a5c', roughness: 0.06, metalness: 0.1 })); water.position.set(SPRING.x, y + 0.56, SPRING.z);
  // Stone cairn on the lookout.
  const cx = LOOKOUT.x + 4, cz = LOOKOUT.z - 3, cy = height(cx, cz);
  for (let i = 0; i < 38; i++) { const t = i / 38, a = i * 2.4, k = (1 - t) * 0.85; s.stone.add(new THREE.IcosahedronGeometry(0.34 - t * 0.12, 1).scale(1.3, 0.75, 1), pose(cx + Math.sin(a) * k, cy + 0.1 + t * 1.75, cz + Math.cos(a) * k, a), i % 3 ? '#a89582' : '#8f7d6d'); }

  const T = { wood: tex.wood(quality.textures), thatch: tex.thatch(quality.textures), earth: tex.earth(quality.textures) };
  const mats: Record<'stone' | 'wood' | 'earth' | 'thatch', THREE.MeshStandardMaterial> = {
    stone: new THREE.MeshStandardMaterial({ ...stone, vertexColors: true, roughness: 0.95 }), wood: new THREE.MeshStandardMaterial({ ...T.wood, vertexColors: true, roughness: 0.85 }),
    earth: new THREE.MeshStandardMaterial({ ...T.earth, vertexColors: true, roughness: 1 }), thatch: new THREE.MeshStandardMaterial({ ...T.thatch, vertexColors: true, roughness: 1 }),
  };
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.Mesh(g, m); x.castShadow = quality.shadows; x.receiveShadow = true; group.add(x); return x; };
  for (const k of ['stone', 'wood', 'earth', 'thatch'] as const) add(s[k].build(), mats[k]);
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true }); group.add(new THREE.Mesh(s.glow.build(), glow));
  const doors = new Map<string, THREE.Group>();
  DOORS.forEach((d, i) => {
    // The leaf hangs from its left edge.
    const b = new Builder(), hinge = new THREE.Group(), hw = DOOR / 2 - 0.03; b.box(hw * 2, 2.0, 0.07, pose(hw, 1.18, 0), ['#6f9a9c', '#a4604c', '#7f9c6c', '#a88a66'][i]); for (const y0 of [0.5, 1.2, 1.9]) b.box(hw * 2 - 0.06, 0.1, 0.1, pose(hw, y0, 0), '#7c5b40'); b.box(0.05, 0.16, 0.16, pose(hw * 2 - 0.16, 1.15, 0), '#3b2a1e');
    const m = new THREE.Mesh(b.build(), mats.wood); m.castShadow = quality.shadows; m.receiveShadow = true; hinge.add(m); const c = Math.cos(d.house.rot), n = Math.sin(d.house.rot); hinge.position.set(d.x - c * hw, height(d.house.x, d.house.z), d.z + n * hw); hinge.rotation.y = d.house.rot; hinge.userData.closed = d.house.rot; group.add(hinge); doors.set(d.id, hinge);
  });
  const clayMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }); add(clay.build(), clayMat); group.add(water);
  const tree = daero(quality.leaves), trunk = add(tree.wood, plants.bark), leaf = add(tree.leaf, plants.broad);
  for (const m of [trunk, leaf]) m.position.set(DAERO.x, height(DAERO.x, DAERO.z), DAERO.z);
  return { group, doors, glow, dispose() { release(group); for (const m of Object.values(mats)) m.dispose(); clayMat.dispose(); glow.dispose(); (water.material as THREE.Material).dispose(); for (const t of Object.values(T)) { t.map.dispose(); t.normalMap.dispose(); } } };
}
