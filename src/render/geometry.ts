/** Collects triangles for one material, so many objects become one draw call. */
import * as THREE from 'three';

const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
export const pose = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s: number | [number, number, number] = 1) => {
  const k = typeof s === 'number' ? [s, s, s] : s;
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')).clone(), new THREE.Vector3(...(k as [number, number, number])));
};
export class Builder {
  private p: number[] = []; private n: number[] = []; private u: number[] = []; private c: number[] = []; private i: number[] = [];
  private col = new THREE.Color();
  get empty() { return this.i.length === 0; }
  add(g: THREE.BufferGeometry, at: THREE.Matrix4 | null, color: THREE.ColorRepresentation = '#fff', shade?: (x: number, y: number, z: number) => number) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, base = this.p.length / 3, v = new THREE.Vector3(), nm = new THREE.Matrix3();
    if (at) nm.getNormalMatrix(at);
    this.col.set(color);
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k); const f = shade ? shade(v.x, v.y, v.z) : 1;
      if (at) v.applyMatrix4(at); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, k); if (at) v.applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      if (U) this.u.push(U.getX(k), U.getY(k)); else this.u.push(0, 0);
      this.c.push(this.col.r * f, this.col.g * f, this.col.b * f);
    }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(base + g.index.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(base + k);
    g.dispose();
    return this;
  }
  /** Box with texture size measured in metres. */
  box(w: number, h: number, d: number, at: THREE.Matrix4, color: THREE.ColorRepresentation = '#fff', metres = 2) {
    const g = new THREE.BoxGeometry(w, h, d), U = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) U.setXY(f * 4 + k, (U.getX(f * 4 + k) * dims[f][0]) / metres + f * 0.37, (U.getY(f * 4 + k) * dims[f][1]) / metres);
    return this.add(g, at, color);
  }
  tube(r0: number, r1: number, l: number, at: THREE.Matrix4, color: THREE.ColorRepresentation = '#fff', sides = 7, metres = 1) {
    const g = new THREE.CylinderGeometry(r1, r0, l, sides, 1).translate(0, l / 2, 0), U = g.attributes.uv;
    for (let k = 0; k < U.count; k++) U.setXY(k, (U.getX(k) * Math.max(1, Math.round(r0 * 6.28))) / metres, (U.getY(k) * l) / metres);
    return this.add(g, at, color);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    return g;
  }
}
export const mul = (a: THREE.Matrix4, b: THREE.Matrix4) => m.multiplyMatrices(a, b).clone();
/** Frees GPU memory of everything under an object. Shared materials are left alone. */
export function release(o: THREE.Object3D) { o.traverse((c) => { const x = c as THREE.Mesh; x.geometry?.dispose(); (c as THREE.InstancedMesh).isInstancedMesh && (c as THREE.InstancedMesh).dispose(); }); o.removeFromParent(); }
