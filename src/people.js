// People share a few instanced body parts. Number 0 is the player.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tint = (g, color) => {
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};
const lathe = (points, sx = 1, sz = 1) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 10).scale(sx, 1, sz);
const limb = (r0, r1, l) => lathe([[0, 0.05], [r0 * 0.8, 0.03], [r0, -0.02], [(r0 + r1) / 2, -l * 0.55], [r1, -l], [0, -l - r1 * 0.6]]);

export function createPeople(scene, city, { line, N, P, ROAD }, count = 44) {
  const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
  const torso = lathe([[0, -0.08], [0.15, -0.07], [0.165, 0.02], [0.145, 0.16], [0.175, 0.36], [0.19, 0.47], [0.12, 0.545], [0.055, 0.57], [0, 0.575]], 1.12, 0.74);
  const head = [tint(new THREE.CylinderGeometry(0.052, 0.06, 0.13, 12).translate(0, -0.1, 0), '#fff'), tint(new THREE.SphereGeometry(0.108, 12, 10).scale(0.88, 1.16, 0.98).translate(0, 0.04, 0), '#fff'),
    tint(new THREE.SphereGeometry(0.02, 6, 4).scale(0.8, 1.2, 1).translate(0, 0.03, 0.108), '#f0f0f0'),
    ...[-1, 1].map((s) => tint(new THREE.SphereGeometry(0.013, 5, 4).translate(s * 0.038, 0.06, 0.092), '#1a100c'))];
  const parts = {
    torso: [tint(torso, '#fff'), cloth, 1], head: [mergeGeometries(head), skin, 1],
    hair: [tint(new THREE.SphereGeometry(0.122, 12, 7, 0, 6.2832, 0, 1.75).scale(0.95, 1.1, 1.02).rotateX(-0.42).translate(0, 0.055, -0.012), '#fff'), cloth, 1],
    thigh: [tint(limb(0.088, 0.062, 0.42), '#fff'), cloth, 2],
    shin: [mergeGeometries([tint(limb(0.06, 0.046, 0.4), '#fff'), tint(new THREE.SphereGeometry(1, 8, 6).scale(0.052, 0.042, 0.125).translate(0, -0.43, 0.052), '#3a3a3a')]), cloth, 2],
    arm: [tint(limb(0.056, 0.045, 0.27), '#fff'), cloth, 2],
    hand: [mergeGeometries([tint(limb(0.041, 0.032, 0.24), '#fff'), tint(new THREE.SphereGeometry(0.044, 7, 5).scale(0.75, 1.25, 1).translate(0, -0.29, 0), '#fff')]), skin, 2],
    dress: [mergeGeometries([tint(lathe([[0.14, 0], [0.19, -0.2], [0.25, -0.5], [0.3, -0.74]], 1, 0.82), '#fff'), tint(lathe([[0.302, -0.74], [0.318, -0.82]], 1, 0.82), '#c8871d')]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 1],
  };
  const meshes = {};
  for (const [k, [g, m, per]] of Object.entries(parts)) {
    const mesh = new THREE.InstancedMesh(g, m, count * per);
    mesh.castShadow = true; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh); meshes[k] = mesh;
  }
  const pick = (l, i) => l[(i * 7 + 3) % l.length], shirts = ['#c4552f', '#e8e2d2', '#2f5d73', '#7a8b4b', '#d9a441', '#6b3b52', '#3a3f4a', '#b7c6c4'], pants = ['#2c3340', '#574a3e', '#1f2226', '#7c7263'], skins = ['#6b4430', '#7d5138', '#8d5e41', '#5a3827', '#9a6a4a'];
  const walkers = [], col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const woman = i > 0 && i % 5 < 2, tone = i ? pick(skins, i) : '#7d5138', shirt = !i ? '#f1ead9' : woman ? '#f7f3ea' : pick(shirts, i), leg = i ? pick(pants, i) : '#27405a';
    const set = (k, c, per = 1) => { for (let j = 0; j < per; j++) meshes[k].setColorAt(i * per + j, col.set(c)); };
    set('torso', shirt); set('head', tone); set('hair', woman && i % 2 ? '#f7f3ea' : '#17110e'); set('thigh', leg, 2); set('shin', leg, 2); set('arm', shirt, 2); set('hand', tone, 2); set('dress', '#f7f3ea');
    // The middle of the city is busier.
    const mid = (k) => Math.max(0, Math.min(N - 1, Math.round((N - 1) / 2 + Math.sin(i * k) * 1.9)));
    walkers.push({ woman, x: 0, z: 0, h: 0, phase: i, speed: i ? 1.1 + (i % 5) * 0.13 : 0, block: [mid(2.3), mid(3.7)], s: (i * 37) % 200, way: i % 2 ? 1 : -1, out: 0, visible: true, size: 0.95 + (i % 6) * 0.018 });
  }
  const base = new THREE.Matrix4(), a = new THREE.Matrix4(), b = new THREE.Matrix4(), r = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), sc = new THREE.Vector3(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  const joint = (out, parent, x, y, z, rx, rz = 0) => { r.makeRotationX(rx); if (rz) r.premultiply(b.makeRotationZ(rz)); return out.multiplyMatrices(parent, r.setPosition(x, y, z)); };
  const c = new THREE.Matrix4(), d = new THREE.Matrix4(), body = new THREE.Matrix4();

  function pose(w, i, y) {
    if (!w.visible) {
      for (const k of ['torso', 'head', 'hair', 'dress']) meshes[k].setMatrixAt(i, none);
      for (const k of ['thigh', 'shin', 'arm', 'hand']) { meshes[k].setMatrixAt(i * 2, none); meshes[k].setMatrixAt(i * 2 + 1, none); }
      return;
    }
    const f = w.phase, run = Math.min(1, Math.max(0, (w.speed - 1.8) / 3)), amp = Math.min(1, w.speed / 1.2) * (0.42 + run * 0.42), sw = Math.sin(f);
    q.setFromAxisAngle(Y, w.h);
    base.compose(p.set(w.x, y + Math.abs(Math.cos(f)) * 0.03 * (1 + run) * Math.min(1, w.speed), w.z), q, sc.setScalar(w.size));
    joint(body, base, 0, 0.93, 0, run * 0.22);
    meshes.torso.setMatrixAt(i, body);
    joint(c, body, 0, 0.668, 0.012, -run * 0.18); meshes.head.setMatrixAt(i, c); meshes.hair.setMatrixAt(i, c);
    joint(c, body, 0, 0.02, 0, -run * 0.2); meshes.dress.setMatrixAt(i, w.woman ? c : none);
    for (const s of [0, 1]) {
      const side = s ? 1 : -1, g = s ? sw : -sw, lift = Math.max(0, s ? Math.cos(f) : -Math.cos(f));
      joint(c, base, side * 0.088, 0.91, 0, -g * amp - run * 0.12); meshes.thigh.setMatrixAt(i * 2 + s, c);
      joint(d, c, 0, -0.42, 0, lift * (0.75 + run * 0.7) * Math.min(1, w.speed) + 0.04); meshes.shin.setMatrixAt(i * 2 + s, d);
      joint(c, body, side * 0.205, 0.47, 0, g * amp * 0.9, side * 0.1); meshes.arm.setMatrixAt(i * 2 + s, c);
      joint(d, c, 0, -0.27, 0, -0.18 - run * 1.25); meshes.hand.setMatrixAt(i * 2 + s, d);
    }
  }
  const E = (P - ROAD) / 2 - 2.5, side = E * 2;
  return {
    walkers,
    update(dt, car) {
      walkers.forEach((w, i) => {
        if (i) {
          const [bx, bz] = w.block, cx = line(bx) + P / 2, cz = line(bz) + P / 2;
          const threat = Math.hypot(car.x - w.x, car.z - w.z) < 7 && Math.abs(car.v) > 4;
          w.speed += ((threat ? 3.6 : 1.1 + (i % 5) * 0.13) - w.speed) * Math.min(1, dt * 5);
          w.s += w.way * w.speed * dt;
          const t = ((w.s % (side * 4)) + side * 4) % (side * 4), k = (t / side) | 0, u = t - k * side - E, lane = (i % 3) * 0.55;
          const [x, z, h] = [[u, -E - 0.6 + lane, Math.PI / 2], [E + 0.6 - lane, u, 0], [-u, E + 0.6 - lane, -Math.PI / 2], [-E - 0.6 + lane, -u, Math.PI]][k];
          w.x = cx + x; w.z = cz + z;
          // People always step out of the way. Nobody gets hurt in this city.
          const dx = w.x - car.x, dz = w.z - car.z, l = Math.hypot(dx, dz) || 1;
          if (l < 3.4) { w.x += (dx / l) * (3.4 - l); w.z += (dz / l) * (3.4 - l); }
          const goal = h + (w.way < 0 ? Math.PI : 0), turn = Math.atan2(Math.sin(goal - w.h), Math.cos(goal - w.h));
          w.h += turn * Math.min(1, dt * 6);
        }
        w.phase += dt * (w.speed > 1.8 ? 5 + w.speed * 1.35 : w.speed * 4.6);
        pose(w, i, i ? 0.16 : w.y ?? 0);
      });
      for (const m of Object.values(meshes)) m.instanceMatrix.needsUpdate = true;
    },
  };
}
