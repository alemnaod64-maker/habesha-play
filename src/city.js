// A small highland city inspired by Asmara: art-deco corners, palms, jacarandas and a futurist station.
import * as THREE from 'three';
import * as tex from './textures.js';

export const N = 6, P = 76, ROAD = 14, WALK = 4, HALF = (N * P) / 2;
export const line = (i) => (i - N / 2) * P;
const BLOCK = P - ROAD, LOT = BLOCK - WALK * 2;

/** Collects many small shapes into a few big meshes, which is what keeps this fast on a tablet. */
class Mesher {
  p = []; n = []; u = []; c = []; i = [];
  vertex(x, y, z, nx, ny, nz, u, v, col) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(col.r, col.g, col.b);
    return this.p.length / 3 - 1;
  }
  quad(a, b, c, d, col, uv = [0, 0, 1, 1]) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1;
    const k = [n[0] / l, n[1] / l, n[2] / l];
    const s = [[a, uv[0], uv[1]], [b, uv[2], uv[1]], [c, uv[2], uv[3]], [d, uv[0], uv[3]]].map(([q, u, v]) => this.vertex(...q, ...k, u, v, col));
    this.i.push(s[0], s[1], s[2], s[0], s[2], s[3]);
  }
  box(x0, y0, z0, x1, y1, z1, col, s = 1) {
    const q = (a, b, c, d, w, h) => this.quad(a, b, c, d, col, [0, 0, w * s, h * s]);
    const X = x1 - x0, Y = y1 - y0, Z = z1 - z0;
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], X, Y);
    q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], X, Y);
    q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], Z, Y);
    q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], Z, Y);
    q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], X, Z);
    q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], X, Z);
  }
  /** Walls around a footprint. `poly` runs so that the outside is on the right-hand side of each edge. */
  walls(poly, y0, y1, col, uv) {
    const m = poly.length, normals = poly.map((a, i) => {
      const b = poly[(i + 1) % m], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l, l];
    });
    const total = normals.reduce((s, n) => s + n[2], 0), scale = uv.snap ? Math.max(1, Math.round(total / uv.w)) / total : 1 / uv.w;
    let along = uv.u ?? 0;
    const soft = (a, b) => (a[0] * b[0] + a[1] * b[1] > 0.8 ? [a[0] + b[0], a[1] + b[1]] : a);
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % m], n = normals[i], na = soft(n, normals[(i + m - 1) % m]), nb = soft(n, normals[(i + 1) % m]);
      const unit = ([x, z]) => { const l = Math.hypot(x, z); return [x / l, 0, z / l]; };
      const next = along + n[2] * scale, k = uv.k ?? 1;
      const s = [
        this.vertex(a[0], y0, a[1], ...unit(na), along * k, uv.v0, col), this.vertex(b[0], y0, b[1], ...unit(nb), next * k, uv.v0, col),
        this.vertex(b[0], y1, b[1], ...unit(nb), next * k, uv.v1, col), this.vertex(a[0], y1, a[1], ...unit(na), along * k, uv.v1, col),
      ];
      this.i.push(s[0], s[1], s[2], s[0], s[2], s[3]);
      along = next;
    });
  }
  cap(poly, y, col, up = true, s = 0.2) {
    const v = poly.map(([x, z]) => this.vertex(x, y, z, 0, up ? 1 : -1, 0, x * s, z * s, col));
    for (let i = 1; i < v.length - 1; i++) up ? this.i.push(v[0], v[i], v[i + 1]) : this.i.push(v[0], v[i + 1], v[i]);
  }
  prism(poly, y0, y1, col) {
    this.walls(poly, y0, y1, col, { w: 5, v0: 0, v1: (y1 - y0) / 5 });
    this.cap(poly, y1, col);
    this.cap(poly, y0, col, false);
  }
  mesh(material, { cast = true, receive = true } = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, material);
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  }
}

/** A rectangle whose corners may be rounded. Corner order: -x-z, -x+z, +x+z, +x-z. */
function footprint(x0, z0, x1, z1, radius = [0, 0, 0, 0]) {
  const out = [];
  const corner = (cx, cz, sx, sz, r, from) => {
    if (!r) return out.push([cx, cz]);
    for (let k = 0; k <= 8; k++) {
      const a = from + (k / 8) * (Math.PI / 2);
      out.push([cx + sx * r + Math.sin(a) * r, cz + sz * r + Math.cos(a) * r]);
    }
  };
  corner(x0, z0, 1, 1, radius[0], Math.PI);
  corner(x0, z1, 1, -1, radius[1], -Math.PI / 2);
  corner(x1, z1, -1, -1, radius[2], 0);
  corner(x1, z0, -1, 1, radius[3], Math.PI / 2);
  return out;
}
const grow = (poly, d) => {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  return poly.map(([x, z]) => [x + Math.sign(x - cx) * Math.min(d, Math.abs(x - cx)), z + Math.sign(z - cz) * Math.min(d, Math.abs(z - cz))]);
};
const circle = (x, z, r, n = 20) => Array.from({ length: n }, (_, i) => [x + Math.sin((i / n) * 6.2832) * r, z + Math.cos((i / n) * 6.2832) * r]);

const paints = ['#e8c98f', '#f0dcb8', '#dba987', '#c9d3c4', '#e9b9a0', '#f2ead8', '#d9b36c', '#b9c9d0', '#cf8f6e', '#efe0c0'].map((c) => new THREE.Color(c));
const white = new THREE.Color('#f4ede0'), roofs = ['#8d6f58', '#9b8b7c', '#7c6a5c'].map((c) => new THREE.Color(c));
const C = (c) => new THREE.Color(c);

export function createCity(scene) {
  const random = tex.rng(1938);
  const pick = (list) => list[(random() * list.length) | 0];
  const walls = [], posts = new Map();
  const post = (x, z, r) => { const k = `${Math.floor(x / 20)},${Math.floor(z / 20)}`; posts.has(k) || posts.set(k, []); posts.get(k).push([x, z, r]); };

  const materials = {
    facade: new THREE.MeshStandardMaterial({ ...tex.facade(), vertexColors: true, emissive: '#fff', emissiveIntensity: 0, metalness: 0 }),
    shop: new THREE.MeshStandardMaterial({ ...tex.shops(), vertexColors: true, emissive: '#fff', emissiveIntensity: 0.1 }),
    trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
    paving: new THREE.MeshStandardMaterial({ ...tex.paving(), vertexColors: true, roughness: 0.78 }),
    lamp: new THREE.MeshBasicMaterial({ color: '#fff' }),
  };
  materials.facade.normalScale.set(1.1, 1.1);

  // Ground and roads
  const road = new THREE.MeshStandardMaterial({ ...tex.asphalt(), roughness: 1 });
  const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(N * P + ROAD, N * P + ROAD).rotateX(-Math.PI / 2), road);
  for (const map of [road.map, road.roughnessMap, road.normalMap]) map.repeat.set(34, 34);
  asphalt.receiveShadow = true;
  scene.add(asphalt);
  const dirt = tex.soil();
  dirt.repeat.set(90, 90);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: dirt, roughness: 1 }));
  field.position.y = -0.06;
  field.receiveShadow = true;
  scene.add(field);

  // Painted lines and crossings
  const paint = new Mesher(), chalk = C('#e9e4d8'), yellow = C('#e5ac3a');
  const flat = (x0, z0, x1, z1, col) => paint.quad([x0, 0.015, z1], [x1, 0.015, z1], [x1, 0.015, z0], [x0, 0.015, z0], col);
  for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) {
    const a = line(i), from = line(j) + ROAD / 2 + 5, to = line(j + 1) - ROAD / 2 - 5;
    for (let s = from; s < to; s += 6) {
      const e = Math.min(s + 3.2, to);
      flat(a - 0.09, s, a + 0.09, e, yellow); flat(s, a - 0.09, e, a + 0.09, yellow);
    }
    for (const side of [-1, 1]) {
      flat(a + side * 6.5 - 0.06, from, a + side * 6.5 + 0.06, to, chalk); flat(from, a + side * 6.5 - 0.06, to, a + side * 6.5 + 0.06, chalk);
    }
    for (let k = -5.6; k <= 5.6; k += 1.4) for (const s of [from - 4, to + 1]) {
      flat(a + k - 0.35, s, a + k + 0.35, s + 3, chalk); flat(s, a + k - 0.35, s + 3, a + k + 0.35, chalk);
    }
  }
  const lines = paint.mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), { cast: false });
  scene.add(lines);

  const palms = [], trees = [], lamps = [];
  const chunks = new Map();
  const chunk = (bi, bj) => {
    const k = `${bi >> 1},${bj >> 1}`;
    if (!chunks.has(k)) chunks.set(k, { facade: new Mesher(), shop: new Mesher(), trim: new Mesher(), paving: new Mesher() });
    return chunks.get(k);
  };

  function building(m, x0, z0, x1, z1, round, tall, street) {
    const floors = tall ?? 1 + ((random() * 3) | 0), H = 4.3, F = 3.5, top = H + floors * F, col = pick(paints).clone().offsetHSL(0, 0, (random() - 0.5) * 0.05);
    const poly = footprint(x0, z0, x1, z1, round);
    m.shop.walls(poly, 0.15, H, col, { w: 5.2, snap: true, k: 1 / 8, u: (random() * 8) | 0, v0: 0, v1: 1 });
    const start = (random() * 4) | 0, row = (random() * 4) | 0;
    m.facade.walls(poly, H, top, col, { w: 3.7, snap: true, k: 1 / 4, u: start, v0: row / 4, v1: (row + floors) / 4 });
    m.trim.prism(grow(poly, 0.32), H - 0.12, H + 0.22, white);
    m.trim.prism(grow(poly, 0.42), top - 0.1, top + 0.3, white);
    m.trim.walls(poly, top + 0.3, top + 1.15, col, { w: 5, v0: 0, v1: 0.2 });
    m.trim.cap(poly, top + 0.35, pick(roofs));
    // Curved balcony bands and a taller stair tower give the art-deco outline.
    if (round.some(Boolean) && floors > 1) for (let f = 1; f < floors; f++) m.trim.prism(grow(poly, 0.7), H + f * F - 0.1, H + f * F + 0.12, white);
    if (random() > 0.55) {
      const cx = (x0 + x1) / 2 + (random() - 0.5) * 4, cz = (z0 + z1) / 2;
      m.trim.box(cx - 2, top + 0.3, cz - 2, cx + 2, top + 2.8, cz + 2, col); m.trim.box(cx - 2.3, top + 2.8, cz - 2.3, cx + 2.3, top + 3.05, cz + 2.3, white);
    }
    if (random() > 0.5) m.trim.prism(circle(x0 + 3 + random() * 3, z0 + 3 + random() * 3, 0.9, 12), top + 0.3, top + 2, C('#2c3236'));
    // Striped awnings on the street side.
    const stripe = pick(['#b23a24', '#1d6a62', '#d18f27', '#35507d']);
    for (const [sx, sz] of street) {
      const wide = sx ? z1 - z0 : x1 - x0, base = sx ? z0 : x0, count = Math.max(1, Math.floor(wide / 5.2));
      for (let k = 0; k < count; k++) {
        if (random() > 0.62) continue;
        const a = base + (wide / count) * k + 0.9, b = a + wide / count - 1.8, strips = 8;
        for (let s = 0; s < strips; s++) {
          const u0 = a + ((b - a) * s) / strips, u1 = a + ((b - a) * (s + 1)) / strips, tone = s % 2 ? white : C(stripe);
          const face = sx ? (sx > 0 ? x1 : x0) : sz > 0 ? z1 : z0, out = face + (sx || sz) * 1.5;
          const at = (u, d, y) => (sx ? [d, y, u] : [u, y, d]);
          const flip = sx > 0 || sz < 0, l = flip ? u1 : u0, r = flip ? u0 : u1;
          m.trim.quad(at(l, out, 2.75), at(r, out, 2.75), at(r, face, 3.45), at(l, face, 3.45), tone);
          m.trim.quad(at(r, out, 2.72), at(l, out, 2.72), at(l, face, 3.4), at(r, face, 3.4), tone);
          m.trim.quad(at(l, out, 2.5), at(r, out, 2.5), at(r, out, 2.75), at(l, out, 2.75), tone);
        }
      }
    }
    walls.push([x0, z0, x1, z1]);
  }

  const landmarks = { tower: null, station: null, park: null };
  for (let bi = 0; bi < N; bi++) for (let bj = 0; bj < N; bj++) {
    const m = chunk(bi, bj), cx = line(bi) + P / 2, cz = line(bj) + P / 2, b = BLOCK / 2, l = LOT / 2;
    const kerb = footprint(cx - b, cz - b, cx + b, cz + b, [4, 4, 4, 4]);
    m.paving.walls(kerb, -0.05, 0.16, C('#c9c0b2'), { w: 2, v0: 0, v1: 0.1 });
    m.paving.cap(kerb, 0.16, C('#ffffff'), true, 0.42);

    if (bi === 2 && bj === 2) {
      // A square with a tall brick clock tower.
      landmarks.tower = [cx, cz];
      const brick = C('#9c6148'), stone = C('#e3d3b4');
      m.trim.box(cx - 13, 0.16, cz - 13, cx + 13, 0.6, cz + 13, stone); m.trim.box(cx - 11, 0.6, cz - 11, cx + 11, 1.0, cz + 11, stone);
      m.trim.box(cx - 3.6, 1, cz - 3.6, cx + 3.6, 31, cz + 3.6, brick);
      for (const y of [6, 12, 18, 24, 30.6]) m.trim.box(cx - 3.95, y, cz - 3.95, cx + 3.95, y + 0.5, cz + 3.95, stone);
      for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const y of [7.4, 13.4, 19.4]) for (const k of [-1.3, 1.3]) {
        const x = cx + sx * 3.62 + sz * k, z = cz + sz * 3.62 + sx * k, w = 0.5;
        m.trim.box(x - (sx ? 0.06 : w), y, z - (sz ? 0.06 : w), x + (sx ? 0.06 : w), y + 3, z + (sz ? 0.06 : w), C('#2b1a14'));
      }
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.trim.box(cx + sx * 2.9 - 0.7, 31, cz + sz * 2.9 - 0.7, cx + sx * 2.9 + 0.7, 36, cz + sz * 2.9 + 0.7, brick);
      m.trim.box(cx - 3.9, 36, cz - 3.9, cx + 3.9, 36.5, cz + 3.9, stone);
      for (const [a, q] of [[[-3.7, 3.7], [3.7, 3.7]], [[3.7, 3.7], [3.7, -3.7]], [[3.7, -3.7], [-3.7, -3.7]], [[-3.7, -3.7], [-3.7, 3.7]]])
        m.trim.quad([cx + a[0], 36.5, cz + a[1]], [cx + q[0], 36.5, cz + q[1]], [cx, 46, cz], [cx, 46, cz], C('#5d7a6e'));
      walls.push([cx - 3.7, cz - 3.7, cx + 3.7, cz + 3.7]);
      for (const [x, z] of [[-20, -20], [20, -20], [-20, 20], [20, 20], [0, -21], [0, 21], [-21, 0], [21, 0]]) trees.push([cx + x, cz + z, 1 + random() * 0.3]);
      continue;
    }
    if (bi === 4 && bj === 3) {
      // A futurist service station with two long wings and no pillars under them.
      landmarks.station = [cx, cz];
      const cream = C('#efe3c8'), rust = C('#c2492c'), z = cz - 6;
      m.trim.prism(footprint(cx - 5, z - 9, cx + 5, z + 9, [0, 4.8, 4.8, 0]), 0.16, 4.6, cream);
      m.trim.prism(footprint(cx - 4.4, z - 6, cx + 4.4, z + 8.4, [0, 4.2, 4.2, 0]), 5.3, 8.4, cream);
      m.shop.walls(footprint(cx - 4.3, z - 6, cx + 4.3, z + 8.3, [0, 4.2, 4.2, 0]), 5.6, 7.6, white, { w: 5, v0: 0.12, v1: 0.6, k: 1 / 8 });
      m.trim.prism(footprint(cx - 4.9, z - 6.5, cx + 4.9, z + 9, [0, 4.7, 4.7, 0]), 8.4, 8.7, rust);
      m.trim.box(cx - 1.1, 8.7, z - 3, cx + 1.1, 13.5, z + 1, cream); m.trim.box(cx - 1.4, 13.5, z - 3.3, cx + 1.4, 13.8, z + 1.3, rust);
      for (const s of [-1, 1]) {
        const x0 = cx + s * 4, x1 = cx + s * 22, a = Math.min(x0, x1), e = Math.max(x0, x1);
        m.trim.box(a, 4.6, z - 3.2, e, 5.0, z + 5.6, cream); m.trim.box(a, 5.0, z - 3.35, e, 5.3, z + 5.75, rust);
      }
      for (const s of [-13, 13]) for (const k of [-0.6, 3]) { m.trim.box(cx + s - 0.45, 0.16, z + k - 0.3, cx + s + 0.45, 1.8, z + k + 0.3, rust); post(cx + s, z + k, 0.7); }
      walls.push([cx - 5, z - 9, cx + 5, z + 9]);
      for (const x of [-24, -12, 0, 12, 24]) trees.push([cx + x, cz - 24, 1 + random() * 0.2]);
      continue;
    }
    if (bi === 3 && bj === 3) {
      // A garden with a round fountain and flowering jacarandas.
      landmarks.park = [cx, cz];
      const grass = C('#7d8a45'), stone = C('#e6d9bf');
      m.trim.prism(footprint(cx - 25, cz - 25, cx + 25, cz + 25, [6, 6, 6, 6]), 0.1, 0.22, grass);
      m.trim.box(cx - 25, 0.2, cz - 2.2, cx + 25, 0.25, cz + 2.2, stone); m.trim.box(cx - 2.2, 0.2, cz - 25, cx + 2.2, 0.251, cz + 25, stone);
      m.trim.prism(circle(cx, cz, 8.5, 32), 0.2, 0.28, stone); m.trim.prism(circle(cx, cz, 5, 32), 0.28, 0.95, stone); m.trim.prism(circle(cx, cz, 0.7, 16), 0.9, 2.6, stone); m.trim.prism(circle(cx, cz, 1.7, 20), 2.6, 2.85, stone);
      const water = new THREE.Mesh(new THREE.CircleGeometry(4.6, 32).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#2c6c74', roughness: 0.04, metalness: 0.1 }));
      water.position.set(cx, 0.97, cz); scene.add(water);
      walls.push([cx - 4.2, cz - 4.2, cx + 4.2, cz + 4.2]);
      for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283, r = 14 + (k % 2) * 7; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) > 3.5 && Math.abs(z) > 3.5) trees.push([cx + x, cz + z, 1 + random() * 0.35]); }
      continue;
    }
    const w = [LOT * (0.3 + random() * 0.06), 0]; w[1] = LOT - w[0] - LOT * (0.3 + random() * 0.06);
    const D = 16, xs = [cx - l, cx - l + w[0], cx - l + w[0] + w[1], cx + l], big = bj === 2 || bj === 3 ? 1 : 0, f = () => 1 + big + ((random() * 3) | 0), R = 5;
    building(m, xs[0], cz - l, xs[1], cz - l + D, [R, 0, 0, 0], f(), [[-1, 0], [0, -1]]);
    building(m, xs[1], cz - l, xs[2], cz - l + D - 1, [0, 0, 0, 0], f(), [[0, -1]]);
    building(m, xs[2], cz - l, xs[3], cz - l + D, [0, 0, 0, R], f(), [[1, 0], [0, -1]]);
    building(m, xs[0], cz + l - D, xs[1], cz + l, [0, R, 0, 0], f(), [[-1, 0], [0, 1]]);
    building(m, xs[1], cz + l - D + 1, xs[2], cz + l, [0, 0, 0, 0], f(), [[0, 1]]);
    building(m, xs[2], cz + l - D, xs[3], cz + l, [0, 0, R, 0], f(), [[1, 0], [0, 1]]);
    building(m, xs[0], cz - l + D, xs[0] + 14, cz + l - D, [0, 0, 0, 0], 1 + ((random() * 2) | 0), [[-1, 0]]);
    building(m, xs[3] - 14, cz - l + D, xs[3], cz + l - D, [0, 0, 0, 0], 1 + ((random() * 2) | 0), [[1, 0]]);
    trees.push([cx, cz, 1.2]);
  }
  for (const m of chunks.values()) for (const key of ['facade', 'shop', 'trim', 'paving']) scene.add(m[key].mesh(materials[key], { cast: key !== 'paving' }));

  // Palms on the main avenue, jacarandas on the other streets, lamps everywhere.
  for (let j = 0; j <= N; j++) for (let b = 0; b < N; b++) for (let k = 0; k < 5; k++) {
    const s = line(b) + ROAD / 2 + 7 + k * 12, a = line(j);
    for (const side of [-1, 1]) {
      const off = a + side * (ROAD / 2 + 1.1), inside = Math.abs(off) < HALF + ROAD / 2;
      if (!inside) continue;
      if (j === N / 2) palms.push([s, off]);
      else if (k % 2 === 1) trees.push([s, off, 0.72 + random() * 0.2]);
      if (k === 0 || k === 3) lamps.push([s + 5, off, side > 0 ? Math.PI : 0]);
      if (k === 1 || k === 4) lamps.push([off, s + 3, side > 0 ? -Math.PI / 2 : Math.PI / 2]);
      if (k === 3) trees.push([off, s + 4, 0.72 + random() * 0.2]);
    }
  }
  for (let k = 0; k < 170; k++) {
    const a = random() * 6.283, r = HALF * 1.25 + random() * 260;
    trees.push([Math.cos(a) * r, Math.sin(a) * r, 0.9 + random() * 0.7, true]);
  }

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const place = (geometry, material, list, set, cast = true) => {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((item, i) => { set(item, i); M.compose(V, Q, S); mesh.setMatrixAt(i, M); });
    mesh.castShadow = cast; mesh.receiveShadow = true; mesh.computeBoundingSphere();
    scene.add(mesh);
    return mesh;
  };
  const trunk = (h, r0, r1, bend) => {
    const g = new THREE.CylinderGeometry(r1, r0, h, 7, 5).translate(0, h / 2, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + bend * (p.getY(i) / h) ** 2);
    g.computeVertexNormals();
    return g;
  };
  const bark = new THREE.MeshStandardMaterial({ color: '#8a7156', roughness: 1 });
  const palmSet = ([x, z], i) => { V.set(x, 0.1, z); Q.setFromAxisAngle(Y, i * 2.4); S.setScalar(0.88 + ((i * 7) % 10) / 34); };
  palms.forEach(([x, z]) => post(x, z, 0.45));
  place(trunk(9, 0.3, 0.17, 0.5), bark, palms, palmSet);
  const fronds = new Mesher(), one = C('#fff');
  for (let k = 0; k < 20; k++) {
    const a = k * 2.399, droop = 0.25 + (k % 5) * 0.3, L = 3.9, side = [Math.cos(a), -Math.sin(a)], w = 0.85;
    let px = 0.5, py = 9, pz = 0, lift = 1.15 - droop * 0.75;
    for (let s = 0; s < 6; s++) {
      const len = L / 6, nx = px + Math.sin(a) * Math.cos(lift) * len, nz = pz + Math.cos(a) * Math.cos(lift) * len, ny = py + Math.sin(lift) * len;
      const e = (x, y, z, q, dip) => [x + side[0] * q, y - dip, z + side[1] * q];
      for (const q of [-w, w]) fronds.quad(e(px, py, pz, 0, 0), e(nx, ny, nz, 0, 0), e(nx, ny, nz, q, 0.3), e(px, py, pz, q, 0.3), one, [s / 6, 0.5, (s + 1) / 6, q < 0 ? 0 : 1]);
      [px, py, pz] = [nx, ny, nz]; lift -= 0.24 + droop * 0.1;
    }
  }
  const leafy = (map, tint = '#fff') => new THREE.MeshStandardMaterial({ map, color: tint, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 });
  const crown = fronds.mesh(leafy(tex.frond()));
  place(crown.geometry, crown.material, palms, palmSet);

  const bush = new Mesher(), r2 = tex.rng(77);
  for (let k = 0; k < 38; k++) {
    const a = r2() * 6.283, e = r2() * 1.9 - 0.45, R = 1.5 + r2() * 0.75, c = [Math.cos(a) * Math.cos(e) * R * 1.35, 4.9 + Math.sin(e) * R * 0.85, Math.sin(a) * Math.cos(e) * R * 1.35];
    const t = r2() * 3.14, tilt = (r2() - 0.5) * 1.6, z = 1.1 + r2() * 0.5, u = [Math.cos(t) * z, Math.sin(tilt) * z * 0.5, Math.sin(t) * z], v = [-Math.sin(t) * Math.sin(tilt) * z, Math.cos(tilt) * z, Math.cos(t) * Math.sin(tilt) * z];
    const at = (p, q) => c.map((o, i) => o + u[i] * p + v[i] * q), i0 = bush.n.length;
    bush.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), one);
    // Leaves are lit as one round crown.
    for (let q = 0; q < 4; q++) { const n = [c[0], c[1] - 4, c[2]], l = Math.hypot(...n); for (let o = 0; o < 3; o++) bush.n[i0 + q * 3 + o] = n[o] / l; }
  }
  const crownGeometry = bush.mesh(bark).geometry;
  const treeSet = ([x, z, s], i) => { V.set(x, 0, z); Q.setFromAxisAngle(Y, i * 1.7); S.set(s, s * (0.92 + (i % 5) * 0.05), s); };
  trees.forEach(([x, z, s, wild]) => wild || post(x, z, 0.35 * s));
  place(trunk(4.6, 0.24, 0.13, 0.25), bark, trees, treeSet);
  const kinds = [[], []];
  trees.forEach((t, i) => kinds[!t[3] && i % 3 !== 0 ? 0 : 1].push([...t.slice(0, 3), i]));
  const crownSet = (t) => treeSet(t, t[3]);
  place(crownGeometry, leafy(tex.leaves([268, 277, 286, 292])), kinds[0], crownSet);
  place(crownGeometry, leafy(tex.leaves([70, 82, 95, 60])), kinds[1], crownSet);

  const pole = new Mesher(), iron = C('#2d3a36');
  pole.prism(circle(0, 0, 0.09, 8), 0, 6.4, iron); pole.prism(circle(0, 0, 0.2, 8), 0, 0.9, iron); pole.box(-0.05, 6.2, 0, 0.05, 6.32, 1.9, iron); pole.box(-0.2, 6.05, 1.4, 0.2, 6.2, 2.1, iron);
  const lampSet = ([x, z, a]) => { V.set(x, 0.1, z); Q.setFromAxisAngle(Y, a); S.setScalar(1); };
  lamps.forEach(([x, z]) => post(x, z, 0.25));
  place(pole.mesh(materials.trim).geometry, materials.trim, lamps, lampSet);
  const bulbs = place(new THREE.BoxGeometry(0.34, 0.06, 0.6).translate(0, 6.03, 1.75), materials.lamp, lamps, lampSet, false);
  const glowMap = tex.glow();
  const pools = new THREE.MeshBasicMaterial({ map: glowMap, color: '#ffb765', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const pool = place(new THREE.PlaneGeometry(24, 24).rotateX(-Math.PI / 2).translate(0, 0.1, 3), pools, lamps, lampSet, false);

  // The highland escarpment around the city.
  const ring = new THREE.PlaneGeometry(1, 1, 140, 9), rp = ring.attributes.position, wave = (a, f, o) => Math.sin(a * f + o);
  for (let i = 0; i < rp.count; i++) {
    const a = (rp.getX(i) + 0.5) * 6.2832, t = rp.getY(i) + 0.5, R = 480 + t * 420;
    const peak = 60 + 34 * wave(a, 3, 1) + 22 * wave(a, 7, 2.2) + 14 * wave(a, 17, 0.4) + 8 * wave(a, 41, 1);
    rp.setXYZ(i, Math.cos(a) * R, Math.max(-2, Math.sin(Math.min(t * 1.5, 1) * 1.57) ** 1.6 * peak + 5 * wave(a, 29, t * 9) * t - 2), -Math.sin(a) * R);
  }
  ring.computeVertexNormals();
  scene.add(new THREE.Mesh(ring, new THREE.MeshStandardMaterial({ color: '#7d6a50', roughness: 1, side: THREE.DoubleSide, flatShading: true })));

  const grid = new Map();
  for (const w of walls) {
    const k = `${Math.floor((w[0] + w[2]) / 2 / P + N / 2)},${Math.floor((w[1] + w[3]) / 2 / P + N / 2)}`;
    grid.has(k) || grid.set(k, []); grid.get(k).push(w);
  }
  const near = (x, z) => grid.get(`${Math.floor(x / P + N / 2)},${Math.floor(z / P + N / 2)}`) ?? [];

  return {
    walls, landmarks, glowMap,
    ground(x, z) {
      if (Math.abs(x) > HALF + ROAD / 2 || Math.abs(z) > HALF + ROAD / 2) return -0.05;
      const f = (v) => Math.abs((((v + HALF) % P) + P) % P - P / 2);
      return f(x) < BLOCK / 2 && f(z) < BLOCK / 2 ? 0.16 : 0;
    },
    /** Pushes a circle out of walls, trees and lamps. Returns the direction of the push, or null. */
    push(at, r) {
      let hit = null;
      for (const [x0, z0, x1, z1] of near(at.x, at.z)) {
        const qx = Math.max(x0, Math.min(at.x, x1)), qz = Math.max(z0, Math.min(at.z, z1)), dx = at.x - qx, dz = at.z - qz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d > 1e-4) { at.x = qx + (dx / d) * r; at.z = qz + (dz / d) * r; hit = [dx / d, dz / d]; }
        else {
          const o = [at.x - x0, x1 - at.x, at.z - z0, z1 - at.z], k = o.indexOf(Math.min(...o));
          hit = [[-1, 0], [1, 0], [0, -1], [0, 1]][k];
          if (k === 0) at.x = x0 - r; else if (k === 1) at.x = x1 + r; else if (k === 2) at.z = z0 - r; else at.z = z1 + r;
        }
      }
      const ci = Math.floor(at.x / 20), cj = Math.floor(at.z / 20);
      for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const [x, z, pr] of posts.get(`${i},${j}`) ?? []) {
        const dx = at.x - x, dz = at.z - z, d = Math.hypot(dx, dz), R = r + pr;
        if (d < R && d > 1e-4) { at.x = x + (dx / d) * R; at.z = z + (dz / d) * R; hit = [dx / d, dz / d]; }
      }
      return hit;
    },
    inside: (x, z, m = 0.4) => near(x, z).some(([x0, z0, x1, z1]) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m),
    setNight(n) {
      materials.facade.emissiveIntensity = n * 1.1;
      materials.shop.emissiveIntensity = 0.12 + n * 1.3;
      materials.lamp.color.setRGB(0.5 + n * 2.4, 0.48 + n * 1.6, 0.42 + n * 0.8);
      pools.opacity = n * 0.4;
      pool.visible = n > 0.05;
      bulbs.visible = true;
    },
  };
}
export { Mesher, circle, footprint };
