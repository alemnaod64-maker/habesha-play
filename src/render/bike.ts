import * as THREE from 'three';
/** A rented bicycle under the rider. Wheels turn with the distance covered. */
export class Bike {
  readonly group = new THREE.Group(); private wheels: THREE.Group[] = []; private mats: THREE.Material[] = []; private geos: THREE.BufferGeometry[] = [];
  constructor(shadows: boolean) {
    const tire = new THREE.MeshStandardMaterial({ color: '#1d1a18', roughness: 0.9 }), frame = new THREE.MeshStandardMaterial({ color: '#b3372a', roughness: 0.5, metalness: 0.3 }), steel = new THREE.MeshStandardMaterial({ color: '#c9c4b8', roughness: 0.4, metalness: 0.6 }), seat = new THREE.MeshStandardMaterial({ color: '#2b1810', roughness: 0.8 });
    this.mats.push(tire, frame, steel, seat); const bar = (a: [number, number, number], b: [number, number, number], r: number, m: THREE.Material) => { const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 6); this.geos.push(g); const o = new THREE.Mesh(g, m); o.position.copy(va).add(vb).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); o.castShadow = shadows; this.group.add(o); };
    const R = 0.34, ring = new THREE.TorusGeometry(R, 0.03, 6, 20), hub = new THREE.CylinderGeometry(0.03, 0.03, 0.1, 6); this.geos.push(ring, hub);
    for (const z of [-0.55, 0.55]) { const w = new THREE.Group(), t = new THREE.Mesh(ring, tire), h = new THREE.Mesh(hub, steel), sp = new THREE.Mesh(new THREE.BoxGeometry(0.01, R * 2 - 0.04, 0.01), steel); this.geos.push(sp.geometry); t.rotation.y = Math.PI / 2; h.rotation.z = Math.PI / 2; w.add(t, h, sp); w.position.set(0, R + 0.03, z); t.castShadow = shadows; this.group.add(w); this.wheels.push(w); }
    bar([0, 0.37, -0.55], [0, 0.62, -0.1], 0.02, frame); bar([0, 0.62, -0.1], [0, 0.37, 0.55], 0.02, frame); bar([0, 0.37, -0.55], [0, 0.85, -0.3], 0.02, frame); bar([0, 0.85, -0.3], [0, 0.62, -0.1], 0.02, frame); bar([0, 0.62, -0.1], [0, 0.98, 0.42], 0.02, frame); bar([0, 0.37, 0.55], [0, 0.98, 0.42], 0.02, steel); bar([-0.28, 1.0, 0.42], [0.28, 1.0, 0.42], 0.018, steel);
    const sd = new THREE.BoxGeometry(0.14, 0.05, 0.26); this.geos.push(sd); const s = new THREE.Mesh(sd, seat); s.position.set(0, 0.88, -0.3); this.group.add(s); this.group.visible = false;
  }
  update(on: boolean, at: { x: number; y: number; z: number; h: number }, travelled: number) { this.group.visible = on; if (!on) return; this.group.position.set(at.x, at.y, at.z); this.group.rotation.set(0, at.h, 0); for (const w of this.wheels) w.rotation.x += travelled / 0.34; }
  dispose() { for (const g of this.geos) g.dispose(); for (const m of this.mats) m.dispose(); }
}
