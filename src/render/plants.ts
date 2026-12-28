/** Highland plants: acacia, wild olive, qolqual (candelabra euphorbia), beles (prickly pear). Built in code for now. */
import * as THREE from 'three';
import { rng } from '../core/math';
import type { Chunk, Plant, Species } from '../world/chunks';
import { Builder, pose } from './geometry';
import { leaves, wobble, wood } from './textures';

type Card = { x: number; y: number; z: number; s: number };
/** Leaf cards whose light comes from the shape of the whole crown, which makes foliage look soft. */
export function crown(cards: Card[], mid: [number, number, number], squash: number, seed: number, color: string) {
  const b = new Builder(), r = rng(seed), top = Math.max(...cards.map((c) => c.y)), low = Math.min(...cards.map((c) => c.y));
  for (const c of cards) {
    const g = new THREE.PlaneGeometry(c.s, c.s), t = (c.y - low) / Math.max(0.01, top - low);
    g.applyMatrix4(pose(c.x, c.y, c.z, r() * 7, -0.9 + r() * 1.5, r() * 7));
    const N = g.attributes.normal, P = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < 4; i++) { v.set(P.getX(i) - mid[0], (P.getY(i) - mid[1]) * squash + 0.25, P.getZ(i) - mid[2]).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
    b.add(g, null, new THREE.Color(color).multiplyScalar(0.5 + t * 0.5 + r() * 0.14));
  }
  return b.build();
}
export interface PlantMaterials { bark: THREE.Material; plain: THREE.Material; rock: THREE.Material; fine: THREE.MeshLambertMaterial; broad: THREE.MeshLambertMaterial }
export function plantMaterials(stone: { map: THREE.Texture; normalMap: THREE.Texture }): PlantMaterials {
  const leaf = (kind: 'fine' | 'broad') => new THREE.MeshLambertMaterial({ map: leaves(kind), alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true });
  const fine = leaf('fine'), broad = leaf('broad');
  // Both sides of a leaf use the crown's direction, so the back is not black.
  for (const m of [fine, broad]) m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( vNormal );'); };
  return { fine, broad, bark: new THREE.MeshStandardMaterial({ ...wood(256), vertexColors: true, roughness: 0.95 }), plain: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), rock: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, normalMap: stone.normalMap, normalScale: new THREE.Vector2(0.5, 0.5) }) };
}

function branch(b: Builder, from: THREE.Vector3, to: THREE.Vector3, r0: number, r1: number, color: string, sides = 6) {
  const d = to.clone().sub(from), l = d.length(), k = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  b.tube(r0, r1, l, new THREE.Matrix4().compose(from, k, new THREE.Vector3(1, 1, 1)), color, sides);
}
export function daero(amount: number) {
  const w = new Builder(), r = rng(4), cards: Card[] = [], V = THREE.Vector3;
  const trunk = new THREE.CylinderGeometry(0.95, 1.5, 3.4, 18, 8).translate(0, 1.6, 0), P = trunk.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 6 + y * 0.5) * 0.11 * (1.5 - y * 0.25) + Math.max(0, 0.7 - y) * 0.45; P.setXYZ(i, x * k, y, z * k); }
  trunk.computeVertexNormals(); const TU = trunk.attributes.uv; for (let i = 0; i < TU.count; i++) TU.setXY(i, TU.getX(i) * 4, TU.getY(i) * 1.6); w.add(trunk, null, '#b59d82');
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + r() * 0.4, l = 4.6 + r() * 2.6, mid = new V(Math.sin(a) * l * 0.5, 4.3 + r() * 0.9, Math.cos(a) * l * 0.5), end = new V(Math.sin(a) * l, 5.6 + r() * 2.2, Math.cos(a) * l);
    branch(w, new V(Math.sin(a) * 0.45, 2.5, Math.cos(a) * 0.45), mid, 0.5, 0.28, '#b59d82', 8); branch(w, mid, end, 0.28, 0.1, '#a68f75');
  }
  const n = Math.round(620 * amount);
  for (let i = 0; i < n; i++) { const a = r() * 6.283, up = r(), R = 8.4 * Math.sqrt(1 - Math.pow(up, 2.4)) * Math.sqrt(0.35 + r() * 0.65) * (0.88 + 0.16 * Math.sin(a * 5)); cards.push({ x: Math.sin(a) * R, y: 4.7 + up * 5.4 + (1 - R / 8.4) * 0.6, z: Math.cos(a) * R, s: 1.9 + r() * 1.1 }); }
  return { wood: w.build(), leaf: crown(cards, [0, 6, 0], 1.3, 8, '#a3c25c') };
}

type Part = { geometry: THREE.BufferGeometry; material: keyof PlantMaterials };
function species(amount: number, lite: boolean): Record<Species, Part[]> {
  const V = THREE.Vector3, r = rng(21); if (lite) amount *= 0.3;
  const tree = (color: string, bark: string, tall: number, wide: number, thick: number, flat: boolean, count: number, mat: 'fine' | 'broad', size: number): Part[] => {
    if (lite) size *= 1.75;
    const w = new Builder(), cards: Card[] = [], fork = new V(0.15, tall * (flat ? 0.5 : 0.36), 0);
    branch(w, new V(0, -0.3, 0), fork, 0.24, 0.17, bark, 7);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + r() * 0.5, e = new V(Math.sin(a) * wide * 0.62, tall * (flat ? 0.93 : 0.7 + r() * 0.15), Math.cos(a) * wide * 0.62); branch(w, fork, e, 0.13, 0.04, bark, 5); }
    for (let i = 0; i < count * amount; i++) {
      const a = r() * 6.283, k = Math.sqrt(r()), up = r();
      if (flat) cards.push({ x: Math.sin(a) * k * wide, y: tall + (1 - k * k) * thick * up, z: Math.cos(a) * k * wide, s: size * (0.8 + r() * 0.5) });
      else { const R = wide * Math.sqrt(1 - Math.pow(up * 2 - 1, 2)) * (0.55 + k * 0.45); cards.push({ x: Math.sin(a) * R, y: tall * 0.72 + (up - 0.35) * thick, z: Math.cos(a) * R, s: size * (0.8 + r() * 0.5) }); }
    }
    return [{ geometry: w.build(), material: 'bark' }, { geometry: crown(cards, [0, flat ? tall - 1 : tall * 0.7, 0], flat ? 1.8 : 1, 5, color), material: mat }];
  };
  const q = new Builder(); // Qolqual: a short trunk and many upright, ribbed arms.
  branch(q, new V(0, -0.3, 0), new V(0, 1.5, 0), 0.24, 0.2, '#7d6a50', 8);
  const arms = lite ? 8 : 15;
  for (let i = 0; i < arms; i++) {
    const a = i * 2.4, k = 0.25 + (i / arms) * 1.25, base = new V(Math.sin(a) * k * 0.35, 1.2 + (i % 3) * 0.22, Math.cos(a) * k * 0.35), elbow = new V(Math.sin(a) * k, 1.9 + (i % 4) * 0.2, Math.cos(a) * k), top = elbow.clone().add(new V(Math.sin(a) * 0.18, 2.6 - k * 0.9 + r() * 0.7, Math.cos(a) * 0.18));
    if (!lite) branch(q, base, elbow, 0.1, 0.12, '#5c7044', 4); branch(q, lite ? base : elbow, top, lite ? 0.17 : 0.13, 0.085, i % 2 ? '#6d8850' : '#61794a', 4);
    if (!lite) q.add(new THREE.SphereGeometry(0.1, 5, 3), pose(top.x, top.y, top.z), '#a9a05a');
  }
  const p = new Builder(); // Beles: flat pads growing from pads, with fruit.
  const pad = (x: number, y: number, z: number, ry: number, rx: number, s: number, left: number) => {
    const at = pose(x, y, z, ry, rx); p.add(new THREE.SphereGeometry(0.3 * s, lite ? 5 : 8, lite ? 3 : 5).scale(0.78, 1.15, 0.2).translate(0, 0.3 * s, 0), at, left % 2 ? '#7c9457' : '#6c874d');
    if (left <= 0) { if (lite) return; for (let i = -1; i <= 1; i++) if (r() > 0.35) p.add(new THREE.SphereGeometry(0.045, 4, 3).scale(1, 1.5, 1).translate(i * 0.11 * s, 0.63 * s, 0), at, r() > 0.4 ? '#cf5a2c' : '#d9a03c'); return; }
    for (const side of [-1, 1]) { const o = new V(side * 0.13 * s, 0.52 * s, 0).applyMatrix4(at); pad(o.x, o.y, o.z, ry + side * (0.5 + r()), rx + (r() - 0.5) * 0.9, s * 0.92, left - 1); }
  };
  for (let i = 0; i < 4; i++) pad(Math.sin(i * 1.7) * 0.4, -0.05, Math.cos(i * 1.7) * 0.4, i * 1.4, (r() - 0.5) * 0.5, lite ? 1.4 : 1.15, lite ? 1 : 2);
  const s = new Builder(), stone = new THREE.IcosahedronGeometry(1, lite ? 1 : 4), S = stone.attributes.position;
  for (let i = 0; i < S.count; i++) { const x = S.getX(i), y = S.getY(i), z = S.getZ(i), k = 1 + wobble(x, y, z, 1.4) * 0.62; S.setXYZ(i, x * k, Math.min(0.8, y * k) * 0.9, z * k * 0.85); }
  stone.computeVertexNormals(); s.add(stone, null, '#a08c7a', (_x, y) => 0.72 + y * 0.3);
  const bush: Card[] = Array.from({ length: Math.max(4, Math.round(18 * amount)) }, () => { const a = r() * 7, k = r() * 0.55; return { x: Math.sin(a) * k, y: 0.18 + r() * 0.5, z: Math.cos(a) * k, s: 0.75 }; });
  return {
    acacia: tree('#b3c268', '#8f7860', 4.3, 3.1, 0.85, true, 105, 'fine', 1.5),
    olive: tree('#a3ab88', '#9c8870', 4, 1.85, 2.9, false, 95, 'fine', 1.35),
    qolqual: [{ geometry: q.build(), material: 'plain' }], beles: [{ geometry: p.build(), material: 'plain' }], rock: [{ geometry: s.build(), material: 'rock' }],
    shrub: [{ geometry: crown(bush, [0, 0, 0], 1, 6, '#b9b466'), material: 'fine' }],
  };
}

const NEAR = 48;
/** One instanced mesh for each part of each species, refilled when squares load or unload. */
export class PlantField {
  private meshes: { kind: Species; lite: boolean; mesh: THREE.InstancedMesh }[] = [];
  constructor(private scene: THREE.Object3D, private mats: PlantMaterials, amount: number, private shadows: boolean) {
    // Full detail near the player, a light version further away.
    for (const lite of [false, true]) { const all = species(amount, lite); for (const kind of Object.keys(all) as Species[]) for (const p of all[kind]) this.meshes.push({ kind, lite, mesh: this.make(p.geometry, mats[p.material], 128, !lite) }); }
  }
  private make(g: THREE.BufferGeometry, m: THREE.Material, room: number, near: boolean) {
    const mesh = new THREE.InstancedMesh(g, m, room); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = this.shadows && near; mesh.receiveShadow = true; this.scene.add(mesh); return mesh;
  }
  fill(chunks: Iterable<Chunk>, x: number, z: number) {
    const by = new Map<string, Plant[]>();
    for (const c of chunks) for (const p of c.plants) { const far = Math.hypot(p.x - x, p.z - z), lite = far > NEAR; if (p.kind === 'shrub' && far > 110) continue; const k = p.kind + lite; let l = by.get(k); if (!l) by.set(k, (l = [])); l.push(p); }
    const c = new THREE.Color();
    for (const slot of this.meshes) {
      const list = by.get(slot.kind + slot.lite) ?? [];
      if (list.length > slot.mesh.instanceMatrix.count) { const { geometry, material } = slot.mesh; slot.mesh.dispose(); slot.mesh.removeFromParent(); slot.mesh = this.make(geometry, material as THREE.Material, list.length + 64, !slot.lite); }
      list.forEach((p, i) => { slot.mesh.setMatrixAt(i, pose(p.x, p.y - 0.05, p.z, p.rot, 0, 0, p.s)); const t = 0.86 + ((p.rot * 7) % 1) * 0.28; slot.mesh.setColorAt(i, c.setRGB(t * 1.02, t, t * 0.96)); });
      slot.mesh.count = list.length; slot.mesh.instanceMatrix.needsUpdate = true; if (slot.mesh.instanceColor) slot.mesh.instanceColor.needsUpdate = true;
    }
  }
  dispose() { for (const s of this.meshes) { s.mesh.geometry.dispose(); s.mesh.dispose(); s.mesh.removeFromParent(); } for (const m of Object.values(this.mats)) { (m as THREE.MeshStandardMaterial).map?.dispose(); if (m === this.mats.bark) (m as THREE.MeshStandardMaterial).normalMap?.dispose(); (m as THREE.Material).dispose(); } }
}
