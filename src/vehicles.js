// Cars are lofted from cross-sections, so the bodies are smooth and catch the sky.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Smooth shape through sections of [z, half width, bottom, top]. A high `box` makes squarer sides. */
function loft(sections, box = 4, steps = 30, round = 18) {
  const p = [], uv = [], index = [], n = sections.length;
  const at = (t) => {
    const f = t * (n - 1), i = Math.min(n - 2, f | 0), k = f - i, S = (j) => sections[Math.max(0, Math.min(n - 1, j))];
    return [0, 1, 2, 3].map((c) => {
      const [a, b, d, e] = [S(i - 1)[c], S(i)[c], S(i + 1)[c], S(i + 2)[c]];
      return 0.5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k ** 3);
    });
  };
  for (let s = 0; s <= steps; s++) {
    const [z, w, y0, y1] = at(s / steps);
    for (let r = 0; r < round; r++) {
      const a = (r / round) * 6.2832, c = Math.cos(a), q = Math.sin(a), f = (v) => Math.sign(v) * Math.abs(v) ** (2 / box);
      p.push(f(c) * w, (y0 + y1) / 2 + (f(q) * (y1 - y0)) / 2, z); uv.push(r / round, s / steps);
    }
  }
  for (let s = 0; s < steps; s++) for (let r = 0; r < round; r++) {
    const a = s * round + r, b = s * round + ((r + 1) % round), c = a + round, d = b + round;
    index.push(a, b, c, b, d, c);
  }
  for (const [s, flip] of [[0, 1], [steps, 0]]) {
    const o = p.length / 3, [z, , y0, y1] = at(s / steps);
    p.push(0, (y0 + y1) / 2, z); uv.push(0, 0);
    for (let r = 0; r < round; r++) { const a = s * round + r, b = s * round + ((r + 1) % round); flip ? index.push(o, b, a) : index.push(o, a, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const tint = (g, color) => {
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const block = (w, h, d, x, y, z, color) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
const ball = (rx, ry, rz, x, y, z, color) => tint(new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz).translate(x, y, z), color);

function wheel(r, w, color, spokes) {
  const parts = [tint(new THREE.TorusGeometry(r - w * 0.42, w * 0.46, 7, 20).rotateY(Math.PI / 2).scale(1.15, 1, 1), '#17181a')];
  parts.push(tint(new THREE.CylinderGeometry(r * 0.66, r * 0.66, w * 0.7, 24, 1, true).rotateZ(Math.PI / 2), '#8d9296'));
  parts.push(tint(new THREE.CylinderGeometry(r * 0.64, r * 0.64, w * (spokes ? 0.8 : 0.9), 20).rotateZ(Math.PI / 2), spokes ? '#3a3d41' : color));
  for (const s of [-1, 1]) {
    parts.push(tint(new THREE.CylinderGeometry(r * 0.17, r * 0.2, 0.05, 14).rotateZ(Math.PI / 2).translate(s * w * 0.5, 0, 0), color));
    for (let k = 0; k < spokes; k++) parts.push(tint(new THREE.BoxGeometry(0.035, r * 0.62, r * 0.17).translate(s * w * 0.46, r * 0.33, 0).rotateX((k / spokes) * 6.2832), color));
  }
  return mergeGeometries(parts);
}

const models = {
  sport: {
    body: [[-2.24, 0.72, 0.42, 0.84], [-2.1, 0.88, 0.3, 0.93], [-1.4, 0.985, 0.2, 0.97], [-0.6, 0.92, 0.19, 0.87], [0.4, 0.91, 0.19, 0.84], [1.3, 0.985, 0.2, 0.84], [1.85, 0.92, 0.24, 0.72], [2.16, 0.8, 0.3, 0.62], [2.26, 0.62, 0.36, 0.54]],
    glass: [[-1.95, 0.5, 0.8, 0.86], [-1.2, 0.7, 0.72, 1.13], [-0.45, 0.715, 0.72, 1.255], [0.2, 0.69, 0.72, 1.2], [1.08, 0.62, 0.7, 0.8]],
    roof: [[-1.25, 0.5, 1.09, 1.125], [-0.85, 0.565, 1.17, 1.225], [-0.4, 0.58, 1.215, 1.272], [0.02, 0.55, 1.2, 1.245], [0.2, 0.5, 1.17, 1.2]],
    wheels: [1.36, -1.34, 0.9, 0.345, 0.24], rim: '#f4f6f8', spokes: 5, box: 4.2, light: [0.62, 0.62, 2.06], tail: [0.62, 0.76, -2.2], length: 2.25,
  },
  classic: {
    body: [[-1.78, 0.5, 0.36, 0.72], [-1.66, 0.67, 0.3, 0.86], [-1.2, 0.76, 0.25, 0.98], [-0.5, 0.77, 0.22, 0.96], [0.4, 0.77, 0.22, 0.93], [1.1, 0.75, 0.24, 0.88], [1.56, 0.68, 0.28, 0.76], [1.72, 0.5, 0.36, 0.64]],
    glass: [[-1.28, 0.5, 0.86, 0.96], [-0.86, 0.63, 0.85, 1.32], [-0.3, 0.66, 0.85, 1.42], [0.3, 0.65, 0.85, 1.39], [0.86, 0.58, 0.82, 0.9]],
    roof: [[-0.95, 0.5, 1.28, 1.34], [-0.6, 0.57, 1.34, 1.42], [-0.15, 0.59, 1.37, 1.452], [0.25, 0.57, 1.35, 1.43], [0.45, 0.5, 1.3, 1.36]],
    wheels: [1.08, -1.06, 0.7, 0.29, 0.17], rim: '#d8dadc', spokes: 0, box: 3.2, light: [0.5, 0.68, 1.6], tail: [0.55, 0.66, -1.68], length: 1.75,
  },
  bus: {
    body: [[-4.3, 1.0, 0.5, 2.6], [-4.2, 1.18, 0.42, 2.82], [-3, 1.22, 0.4, 2.9], [0, 1.22, 0.4, 2.92], [3, 1.22, 0.4, 2.9], [4.1, 1.18, 0.42, 2.8], [4.28, 1.02, 0.5, 2.5]],
    glass: [[-4.0, 1.21, 1.62, 2.4], [-3.4, 1.24, 1.5, 2.46], [0, 1.245, 1.5, 2.46], [3.6, 1.24, 1.5, 2.46], [4.3, 1.04, 1.36, 2.42]],
    roof: [[-3.9, 0.9, 2.84, 2.93], [0, 1.0, 2.88, 2.97], [3.9, 0.9, 2.84, 2.93]],
    wheels: [2.7, -2.6, 1.1, 0.46, 0.3], rim: '#d8dadc', spokes: 0, box: 9, light: [0.86, 0.8, 4.18], tail: [0.95, 0.9, -4.24], length: 4.3,
  },
};

export function carGeometry(kind) {
  const m = models[kind], [zf, zr, x, r, w] = m.wheels;
  const paint = mergeGeometries([loft(m.body, m.box), loft(m.roof, 5, 16)]);
  const dark = [];
  for (const z of [zf, zr]) for (const s of [-1, 1]) dark.push(tint(new THREE.CylinderGeometry(r * 1.12, r * 1.12, w, 24).rotateZ(Math.PI / 2).translate(s * (x - w / 2 + 0.05), r + 0.012, z), '#0b0b0c'));
  const [lx, ly, lz] = m.light, [tx, ty, tz] = m.tail, L = m.length;
  dark.push(block(lx * 1.25, 0.16, 0.1, 0, ly - 0.17, L - 0.06, '#101214'), block(lx * 2.3, 0.07, 0.12, 0, ly - 0.32, L - 0.12, '#b9bec2'), block(tx * 2.1, 0.08, 0.12, 0, ty - 0.27, -L + 0.06, '#b9bec2'));
  dark.push(block(0.46, 0.12, 0.03, 0, ty - 0.12, -L - 0.01, '#f2efe2'), block(0.42, 0.1, 0.03, 0, ly - 0.24, L + 0.03, '#f2efe2'));
  const mirror = kind === 'bus' ? [1.32, 2.05, 4.05] : kind === 'sport' ? [0.93, 0.92, 0.66] : [0.78, 0.98, 0.6];
  for (const s of [-1, 1]) dark.push(ball(0.09, 0.07, 0.07, s * mirror[0], mirror[1], mirror[2], '#1a1c1e'));
  if (kind === 'sport') dark.push(block(1.5, 0.035, 0.24, 0, 1.04, -2.06, '#16181a'), block(0.05, 0.12, 0.12, 0.55, 0.98, -2.04, '#16181a'), block(0.05, 0.12, 0.12, -0.55, 0.98, -2.04, '#16181a'),
    ...[-0.45, 0.45].map((e) => tint(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12).rotateX(Math.PI / 2).translate(e, 0.33, -2.2), '#9a9fa3')));
  if (kind === 'classic') dark.push(block(0.02, 0.03, 2.2, 0.775, 0.66, -0.05, '#d5d8da'), block(0.02, 0.03, 2.2, -0.775, 0.66, -0.05, '#d5d8da'));
  const lights = [];
  for (const s of [-1, 1]) {
    lights.push(kind === 'sport' ? ball(0.2, 0.055, 0.12, s * lx, ly, lz, '#fff3d8') : ball(0.12, 0.12, 0.07, s * lx, ly, lz + 0.05, '#fff3d8'));
    lights.push(kind === 'sport' ? block(0.42, 0.06, 0.06, s * tx * 0.8, ty, tz + 0.03, '#ff2a18') : ball(0.07, 0.09, 0.05, s * tx, ty, tz, '#ff2a18'));
  }
  return { paint, glass: loft(m.glass, m.box + 0.6, 26), dark: mergeGeometries(dark), lights: mergeGeometries(lights), wheel: wheel(r, w, m.rim, m.spokes), wheels: [[x, r, zf], [-x, r, zf], [x, r, zr], [-x, r, zr]], r, length: L };
}

export const carMaterials = () => ({
  paint: new THREE.MeshPhysicalMaterial({ color: '#fff', metalness: 0.35, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.25 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#0a1013', metalness: 0.2, roughness: 0.03, clearcoat: 1, envMapIntensity: 1.4 }),
  dark: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.4 }),
  lights: new THREE.MeshBasicMaterial({ vertexColors: true }),
});

export function createPlayerCar(scene, materials, glowMap) {
  const g = carGeometry('sport'), car = new THREE.Group(), tilt = new THREE.Group(), wheels = [];
  const paint = materials.paint.clone();
  paint.color.set('#c21f1a');
  for (const [key, mat] of [['paint', paint], ['glass', materials.glass], ['dark', materials.dark], ['lights', materials.lights]]) {
    const m = new THREE.Mesh(g[key], mat); m.castShadow = key !== 'lights'; m.receiveShadow = key === 'paint'; tilt.add(m);
  }
  car.add(tilt);
  for (const p of g.wheels) {
    const pivot = new THREE.Group(), w = new THREE.Mesh(g.wheel, materials.dark);
    pivot.position.set(...p); w.castShadow = true; pivot.add(w); car.add(pivot); wheels.push(pivot);
  }
  const beam = new THREE.SpotLight('#ffe6bd', 0, 46, 0.52, 0.65, 1.3);
  beam.position.set(0, 0.8, 1.9); beam.target.position.set(0, 0, 14); car.add(beam, beam.target);
  const brake = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, color: '#ff2412', blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, transparent: true }));
  brake.position.set(0, 0.78, -2.35); brake.scale.set(2.6, 0.9, 1); car.add(brake);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 5.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowMap, color: '#000', transparent: true, opacity: 0.75, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3 }));
  shade.position.y = 0.03; car.add(shade);
  scene.add(car);
  return { group: car, tilt, wheels, beam, brake, paint, r: g.r };
}

/** Other cars follow the streets, keep right, slow down for the player and turn at crossings. */
export function createTraffic(scene, materials, glowMap, { line, N, ROAD }) {
  const lane = 3.2, M = new THREE.Matrix4(), W = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), E = new THREE.Euler();
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const colors = ['#e6b422', '#e6b422', '#e6b422', '#8fb7bd', '#efe6d2', '#c65b3b', '#5e7f63', '#e6b422', '#2f4d66', '#e9d9b0', '#9d2f2b', '#e6b422', '#b8c4c4', '#e6b422'];
  const dim = new THREE.MeshBasicMaterial({ map: glowMap, color: '#000', transparent: true, opacity: 0.75, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3 });
  const fleets = [['classic', 14, colors], ['bus', 3, ['#b8322a', '#b8322a', '#2d6b57']]].map(([kind, count, paint]) => {
    const g = carGeometry(kind), meshes = {};
    g.shade = new THREE.PlaneGeometry(g.length * 1.15, g.length * 2.7).rotateX(-Math.PI / 2).translate(0, 0.03, 0);
    if (kind === 'bus') g.shade.scale(0.85, 1, 1);
    for (const key of ['paint', 'glass', 'dark', 'lights', 'wheel', 'shade']) {
      const m = new THREE.InstancedMesh(g[key], key === 'wheel' ? materials.dark : key === 'shade' ? dim : materials[key], key === 'wheel' ? count * 4 : count);
      m.castShadow = key !== 'lights' && key !== 'shade'; m.receiveShadow = key === 'paint'; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(m); meshes[key] = m;
    }
    paint.forEach((c, i) => meshes.paint.setColorAt(i, new THREE.Color(c)));
    return { g, meshes, count };
  });
  const cars = [];
  fleets.forEach((f, k) => { for (let i = 0; i < f.count; i++) cars.push({ f, i, node: [1 + ((i * 3 + k) % (N - 1)), 1 + ((i * 5 + k * 2) % (N - 1))], dir: (i + k) % 4, next: (i + k) % 4, s: 20 + ((i * 13) % 30), v: 6, max: k ? 7.5 : 9 + (i % 4) * 1.2, h: 0, x: 0, z: 0, spin: 0, turn: 0 }); });
  const block = line(1) - line(0), half = ROAD / 2, straight = block - ROAD;
  const point = (car, dir, s) => { const [dx, dz] = dirs[dir]; return [line(car.node[0]) + dx * (half + s) - dz * lane, line(car.node[1]) + dz * (half + s) + dx * lane]; };
  const allowed = (node, dir) => { const a = node[0] + dirs[dir][0], b = node[1] + dirs[dir][1]; return a >= 0 && a <= N && b >= 0 && b <= N; };
  for (const c of cars) if (!allowed(c.node, c.dir)) c.dir = (c.dir + 2) % 4;
  let seed = 5;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return {
    cars,
    update(dt, player) {
      for (const c of cars) {
        let want = c.turn ? 5 : c.max;
        const fx = Math.sin(c.h), fz = Math.cos(c.h), L = c.f.g.length;
        for (const o of [player, ...cars]) {
          if (o === c) continue;
          const dx = o.x - c.x, dz = o.z - c.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
          if (ahead > 0 && ahead < L + 11 && side < 1.9 && (o === player || Math.cos(o.h - c.h) > 0.3)) want = Math.min(want, Math.max(0, (ahead - L - 3.2) * 1.3));
        }
        c.v += THREE.MathUtils.clamp(want - c.v, -14 * dt, 3.5 * dt);
        c.s += c.v * dt;
        if (!c.turn && c.s >= straight) {
          const [dx, dz] = dirs[c.dir], from = point(c, c.dir, straight);
          c.node = [c.node[0] + dx, c.node[1] + dz];
          const options = [0, 0, 1, 3].map((k) => (c.dir + k) % 4).filter((d) => allowed(c.node, d));
          c.next = options.length ? options[(chance() * options.length) | 0] : (c.dir + 2) % 4;
          const to = point(c, c.next, 0), n = dirs[c.next], reach = c.next === c.dir ? 0.33 : 0.55, d = Math.hypot(to[0] - from[0], to[1] - from[1]);
          c.turn = { from, to, a: [from[0] + dx * d * reach, from[1] + dz * d * reach], b: [to[0] - n[0] * d * reach, to[1] - n[1] * d * reach], len: d * 1.1 + 0.01 };
          c.s -= straight;
        }
        let x, z, h;
        if (c.turn) {
          const { from: a, a: b, b: e, to: f, len } = c.turn, t = Math.min(1, c.s / len), u = 1 - t, B = (k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * e[k] + t ** 3 * f[k], D = (k) => 3 * u * u * (b[k] - a[k]) + 6 * u * t * (e[k] - b[k]) + 3 * t * t * (f[k] - e[k]);
          x = B(0); z = B(1); h = Math.atan2(D(0), D(1));
          if (t >= 1) { c.s -= len; c.dir = c.next; c.turn = 0; }
        } else { [x, z] = point(c, c.dir, c.s); h = Math.atan2(...dirs[c.dir]); }
        c.x = x; c.z = z; c.h = h; c.spin += (c.v * dt) / c.f.g.r;
        Q.setFromAxisAngle(Y, h); M.compose(v.set(x, 0, z), Q, one);
        const { meshes, g } = c.f;
        for (const key of ['paint', 'glass', 'dark', 'lights', 'shade']) meshes[key].setMatrixAt(c.i, M);
        g.wheels.forEach((p, k) => { W.makeRotationFromEuler(E.set(c.spin, 0, 0)).setPosition(...p); meshes.wheel.setMatrixAt(c.i * 4 + k, W.premultiply(M)); });
      }
      for (const f of fleets) for (const m of Object.values(f.meshes)) m.instanceMatrix.needsUpdate = true;
    },
  };
}
