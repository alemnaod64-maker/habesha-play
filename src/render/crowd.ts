/** Draws the nearest villagers. Bodies are built one at a time, so meeting a crowd does not stop the game. */
import * as THREE from 'three';
import type { Villager } from '../village/villager';
import { Character } from './character';

const SEEN = 85;
export class Crowd {
  private bodies = new Map<string, Character>(); private blobs = new Map<string, THREE.Mesh>();
  constructor(private scene: THREE.Object3D, private limit: number, private shadows: boolean, private blob: THREE.Mesh | null) {}
  update(all: readonly Villager[], at: { x: number; z: number }, dt: number, eager: boolean) {
    const near = all.filter((v) => !v.hidden).map((v) => ({ v, d: Math.hypot(v.x - at.x, v.z - at.z) })).filter((e) => e.d < SEEN).sort((a, b) => a.d - b.d).slice(0, this.limit), show = new Set(near.map((e) => e.v.who.id as string)); let build = eager ? 99 : 1;
    for (const [id, b] of this.bodies) { b.group.visible = show.has(id); const s = this.blobs.get(id); if (s) s.visible = b.group.visible; }
    for (const { v, d } of near) {
      let b = this.bodies.get(v.who.id);
      if (!b) { if (build-- <= 0) continue; const w = v.who; b = new Character({ name: '', presentation: w.presentation, skin: w.skin, trim: w.trim }, this.shadows, w.outfit, 0.5, w.day.some(([, p]) => p.doing === 'hoe')); b.group.scale.setScalar(w.tall); this.scene.add(b.group); this.bodies.set(w.id, b); if (this.blob) { const s = new THREE.Mesh(this.blob.geometry, this.blob.material); this.scene.add(s); this.blobs.set(w.id, s); } }
      b.castShadow = d < 32; b.update(v, v, dt); const s = this.blobs.get(v.who.id); if (s) s.position.set(v.x, v.y + 0.03, v.z);
    }
  }
  get count() { return this.bodies.size; }
  dispose() { for (const b of this.bodies.values()) b.dispose(); for (const s of this.blobs.values()) s.removeFromParent(); this.bodies.clear(); this.blobs.clear(); }
}
