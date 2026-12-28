import * as THREE from 'three';
import { hash2, noise, smooth } from '../core/math';
import { CHUNK } from '../world/chunks';
import { AWDI, FIELD, HAY, MARKET, houseFloor } from '../world/layout';
import { CX, EDGE, isCity } from '../city/plan';
import { isTown } from '../towns/kit';
import { inPlot } from '../village/farm';
import { WORLD_HALF, groundColor, height, inField, roadDistance, slope } from '../world/terrain';

const c = new THREE.Color();
/** The streets of the city have their own surface, so the ground below them is lowered. */
const inTown = (x: number, z: number) => isCity(x) && x > CX + EDGE.x0 - 4 && x < CX + EDGE.x1 + 3 && z > EDGE.z0 - 6 && z < EDGE.z1 + 6;
function patch(x0: number, z0: number, size: number, cells: number, sink: number) {
  const n = cells + 1, p = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), step = size / cells, idx: number[] = [], e = Math.max(0.5, step * 0.5);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = x0 + i * step, z = z0 + j * step, gx = (height(x + e, z) - height(x - e, z)) / (2 * e), gz = (height(x, z + e) - height(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz);
    p.set([x, height(x, z) - sink - (inTown(x, z) ? 0.6 : 0), z], k * 3); nor.set([-gx / l, 1 / l, -gz / l], k * 3); uv.set([x / 5, z / 5], k * 2);
    c.setRGB(...groundColor(x, z, Math.hypot(gx, gz)), THREE.SRGBColorSpace); col.set([c.r, c.g, c.b], k * 3);
    if (i < cells && j < cells) { const a = k, b = k + 1, d = k + n; idx.push(a, d, b, b, d, d + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
export function groundMesh(cx: number, cz: number, m: THREE.Material, cells: number) {
  const x = new THREE.Mesh(patch(cx * CHUNK, cz * CHUNK, CHUNK, cells, 0), m); x.receiveShadow = true; return x;
}
/** The whole valley at low detail, seen beyond the loaded squares. Sits slightly lower so it never shows through. */
export function farGround(m: THREE.Material, mid = 0) { const x = new THREE.Mesh(patch(mid - WORLD_HALF - 160, -WORLD_HALF - 160, WORLD_HALF * 2 + 320, 120, 2.2), m); x.frustumCulled = false; return x; }

/** Dry grass and standing barley around the player. */
export class Grass {
  readonly mesh: THREE.InstancedMesh;
  private x = Infinity; private z = Infinity;
  private wind = { value: 0 };
  constructor(private count: number, private radius = 34) {
    const p: number[] = [], n: number[] = [], col: number[] = [], idx: number[] = [];
    for (let b = 0; b < 6; b++) {
      const a = b * 1.05 + 0.3, ox = Math.sin(a * 2.3) * 0.13, oz = Math.cos(a * 3.1) * 0.13, dx = Math.cos(a) * 0.022, dz = Math.sin(a) * 0.022, lean = 0.12 + (b % 3) * 0.05, h = 0.32 + (b % 4) * 0.07, k = p.length / 3;
      p.push(ox - dx, -0.05, oz - dz, ox + dx, -0.05, oz + dz, ox + Math.sin(a) * lean, h, oz + Math.cos(a) * lean); for (let q = 0; q < 3; q++) n.push(0, 1, 0); col.push(0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 1.15, 1.15, 1.1); idx.push(k, k + 1, k + 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.wind = this.wind; s.vertexShader = 'uniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float gust = sin(wind * 1.7 + instanceMatrix[3].x * .35 + instanceMatrix[3].z * .22) * .5 + sin(wind * 3.1 + instanceMatrix[3].x) * .2; transformed.x += gust * .13 * max(position.y, 0.) * 2.;');
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( vNormal );');
    };
    this.mesh = new THREE.InstancedMesh(g, m, count); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
  }
  update(x: number, z: number, time: number) {
    this.wind.value = time;
    this.mesh.visible = !isCity(x) && !isTown(x); if (!this.mesh.visible || Math.hypot(x - this.x, z - this.z) < 5) return;
    this.x = x; this.z = z;
    // A fixed grid: each tuft always stands in the same place, whichever way you arrive.
    const cell = Math.sqrt((Math.PI * this.radius * this.radius) / (this.count * 1.5)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(); let k = 0;
    const n = Math.ceil(this.radius / cell), ci = Math.round(x / cell), cj = Math.round(z / cell);
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n && k < this.count; j++) {
      const gx = (i + hash2(i, j, 1) - 0.5) * cell, gz = (j + hash2(i, j, 2) - 0.5) * cell, d = Math.hypot(gx - x, gz - z), r = hash2(i, j, 3);
      if (d > this.radius) continue;
      const crop = inField(gx, gz); if (crop && inPlot(gx, gz, 0.5)) continue; if (Math.abs(gx - FIELD.x) < FIELD.hx + 1 && Math.abs(gz - FIELD.z) < FIELD.hz + 1) continue; if (Math.abs(gx) < 90 && Math.abs(gz) < 80 && (houseFloor(gx, gz) || Math.hypot(gx - MARKET.x, gz - MARKET.z) < MARKET.r || Math.hypot(gx - HAY.x, gz - HAY.z) < 1.5)) continue;
      if (!crop && (noise(gx / 6, gz / 6, 3) * 0.7 + smooth(18, 60, Math.hypot(gx, gz)) * 0.5 < 0.46 + r * 0.25 || roadDistance(gx, gz) < 2.4 || Math.hypot(gx - AWDI.x, gz - AWDI.z) < AWDI.r || slope(gx, gz) > 0.75)) continue;
      const size = (crop ? 1.9 : 0.75 + r * 0.7) * (1 - smooth(this.radius * 0.7, this.radius, d) * 0.95);
      m.compose(v.set(gx, height(gx, gz), gz), q.setFromAxisAngle(up, r * 40), s.set(crop ? 1.5 : 1.3, size, crop ? 1.5 : 1.3)); this.mesh.setMatrixAt(k, m);
      const g = noise(gx / 14, gz / 14, 8); if (crop) c.set('#d8b154'); else c.setRGB(0.70 - g * 0.22, 0.62 - g * 0.06, 0.30, THREE.SRGBColorSpace); this.mesh.setColorAt(k++, c.multiplyScalar(0.8 + r * 0.35));
    }
    this.mesh.count = k; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); this.mesh.removeFromParent(); }
}
