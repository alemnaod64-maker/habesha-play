/** Smooth car and bus bodies, lofted from cross-sections (brought over from the "City test" build). Our own shapes, no real make. */
import * as THREE from 'three';
import { Builder, pose } from './geometry';

type Section = readonly [z: number, halfWidth: number, bottom: number, top: number];
/** A smooth shape through the sections. A high `box` makes squarer sides. */
function loft(sections: readonly Section[], box: number, steps = 20, round = 16) {
  const p: number[] = [], uv: number[] = [], index: number[] = [], n = sections.length;
  const at = (t: number) => {
    const f = t * (n - 1), i = Math.min(n - 2, f | 0), k = f - i, S = (j: number) => sections[Math.max(0, Math.min(n - 1, j))];
    return [0, 1, 2, 3].map((c) => { const a = S(i - 1)[c], b = S(i)[c], d = S(i + 1)[c], e = S(i + 2)[c]; return 0.5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k ** 3); });
  };
  for (let s = 0; s <= steps; s++) {
    const [z, w, y0, y1] = at(s / steps);
    for (let r = 0; r < round; r++) {
      const a = (r / round) * Math.PI * 2, f = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / box);
      p.push(f(Math.cos(a)) * w, (y0 + y1) / 2 + (f(Math.sin(a)) * (y1 - y0)) / 2, z); uv.push(r / round, s / steps);
    }
  }
  for (let s = 0; s < steps; s++) for (let r = 0; r < round; r++) {
    const a = s * round + r, b = s * round + ((r + 1) % round), c = a + round, d = b + round;
    index.push(a, b, c, b, d, c);
  }
  for (const [s, flip] of [[0, true], [steps, false]] as const) {
    const o = p.length / 3, [z, , y0, y1] = at(s / steps);
    p.push(0, (y0 + y1) / 2, z); uv.push(0, 0);
    for (let r = 0; r < round; r++) { const a = s * round + r, b = s * round + ((r + 1) % round); if (flip) index.push(o, b, a); else index.push(o, a, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

interface Model { body: readonly Section[]; glass: readonly Section[]; roof: readonly Section[]; wheels: readonly [front: number, rear: number, x: number, r: number, width: number]; box: number; light: readonly [number, number, number]; tail: readonly [number, number, number]; stretch: number }
const MODELS: Record<'car' | 'bus', Model> = {
  car: {
    body: [[-1.78, 0.5, 0.36, 0.72], [-1.66, 0.67, 0.3, 0.86], [-1.2, 0.76, 0.25, 0.98], [-0.5, 0.77, 0.22, 0.96], [0.4, 0.77, 0.22, 0.93], [1.1, 0.75, 0.24, 0.88], [1.56, 0.68, 0.28, 0.76], [1.72, 0.5, 0.36, 0.64]],
    glass: [[-1.28, 0.5, 0.86, 0.96], [-0.86, 0.63, 0.85, 1.32], [-0.3, 0.66, 0.85, 1.42], [0.3, 0.65, 0.85, 1.39], [0.86, 0.58, 0.82, 0.9]],
    roof: [[-0.95, 0.5, 1.28, 1.34], [-0.6, 0.57, 1.34, 1.42], [-0.15, 0.59, 1.37, 1.452], [0.25, 0.57, 1.35, 1.43], [0.45, 0.5, 1.3, 1.36]],
    wheels: [1.08, -1.06, 0.7, 0.31, 0.2], box: 3.2, light: [0.5, 0.68, 1.6], tail: [0.55, 0.66, -1.68], stretch: 1.12,
  },
  bus: {
    body: [[-4.3, 1.0, 0.5, 2.6], [-4.2, 1.18, 0.42, 2.82], [-3, 1.22, 0.4, 2.9], [0, 1.22, 0.4, 2.92], [3, 1.22, 0.4, 2.9], [4.1, 1.18, 0.42, 2.8], [4.28, 1.02, 0.5, 2.5]],
    glass: [[-4.0, 1.21, 1.62, 2.4], [-3.4, 1.24, 1.5, 2.46], [0, 1.245, 1.5, 2.46], [3.6, 1.24, 1.5, 2.46], [4.3, 1.04, 1.36, 2.42]],
    roof: [[-3.9, 0.9, 2.84, 2.93], [0, 1.0, 2.88, 2.97], [3.9, 0.9, 2.84, 2.93]],
    wheels: [2.7, -2.6, 1.1, 0.46, 0.3], box: 9, light: [0.86, 0.8, 4.18], tail: [0.95, 0.9, -4.24], stretch: 1.047,
  },
};

export function smoothVehicle(kind: 'car' | 'taxi' | 'bus', tint: string): THREE.BufferGeometry {
  const m = MODELS[kind === 'bus' ? 'bus' : 'car'], b = new Builder(), k = pose(0, 0, 0, 0, 0, 0, 1);
  const s = new THREE.Matrix4().makeScale(1, 1, m.stretch), put = (g: THREE.BufferGeometry, color: string, at = k) => b.add(g, s.clone().multiply(at), color);
  put(loft(m.body, m.box), tint); put(loft(m.roof, 5, 12), tint); put(loft(m.glass, m.box + 0.6, 18), '#1c2b36');
  const [front, rear, x, r, w] = m.wheels;
  for (const z of [front, rear]) for (const side of [-1, 1]) {
    put(new THREE.CylinderGeometry(r * 1.13, r * 1.13, w, 20).rotateZ(Math.PI / 2), '#0b0b0c', pose(side * (x - w / 2 + 0.05), r + 0.012, z));
    put(new THREE.CylinderGeometry(r, r, w, 20).rotateZ(Math.PI / 2), '#17181a', pose(side * (x + 0.02), r, z));
    put(new THREE.CylinderGeometry(r * 0.64, r * 0.64, w + 0.03, 16).rotateZ(Math.PI / 2), '#d8dadc', pose(side * (x + 0.02), r, z));
    put(new THREE.CylinderGeometry(r * 0.18, r * 0.2, w + 0.08, 10).rotateZ(Math.PI / 2), '#6d7378', pose(side * (x + 0.02), r, z));
  }
  const [lx, ly, lz] = m.light, [tx, ty, tz] = m.tail;
  for (const side of [-1, 1]) {
    put(new THREE.SphereGeometry(0.12, 10, 8).scale(1, 1, 0.6), '#fff3d8', pose(side * lx, ly, lz + 0.05));
    put(new THREE.SphereGeometry(0.09, 8, 6).scale(0.8, 1, 0.6), '#c4231a', pose(side * tx, ty, tz));
    put(new THREE.SphereGeometry(0.08, 8, 6), '#1a1c1e', pose(side * (kind === 'bus' ? 1.32 : 0.8), kind === 'bus' ? 2.05 : 0.98, kind === 'bus' ? 4.05 : 0.6));
  }
  const len = m.body[m.body.length - 1][0];
  put(new THREE.BoxGeometry(lx * 2.2, 0.08, 0.12), '#c4c8cc', pose(0, ly - 0.3, len - 0.08));
  put(new THREE.BoxGeometry(tx * 2.1, 0.08, 0.12), '#c4c8cc', pose(0, ty - 0.27, m.body[0][0] + 0.06));
  if (kind === 'taxi') put(new THREE.BoxGeometry(0.5, 0.16, 0.24), '#fff3cf', pose(0, 1.53, -0.15));
  return b.build();
}
