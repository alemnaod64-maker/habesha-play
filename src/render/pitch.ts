/** Draws the football players and the cotton ball. The rules live in src/games/football.ts. */
import * as THREE from 'three';
import type { Football } from '../games/football';
import { FIELD } from '../world/layout';
import { height } from '../world/terrain';
import { Character } from './character';

const SKINS = [2, 1, 3, 4, 2], TALL = [1, 1.02, 0.97, 1.03, 1];
export class PitchView {
  private men: Character[] = []; private ball: THREE.Mesh; private shade: THREE.Mesh; private y = height(FIELD.x, FIELD.z); private axis = new THREE.Vector3(); private spin = 0;
  constructor(private scene: THREE.Object3D, private shadows: boolean, private blob: THREE.Mesh | null) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; g.fillStyle = '#e9e0cd'; g.fillRect(0, 0, 128, 128); g.lineWidth = 3; for (let i = 0; i < 16; i++) { g.strokeStyle = i % 3 ? '#a08c6c' : '#8a3a2c'; g.beginPath(); g.moveTo(-10, i * 13 - 50); g.bezierCurveTo(40, i * 17 - 20, 90, i * 9, 140, i * 14 - 60); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 3), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 })); this.ball.castShadow = shadows;
    this.shade = new THREE.Mesh(new THREE.CircleGeometry(0.17, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2a1408', transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); this.scene.add(this.ball, this.shade);
  }
  update(m: Football, dt: number) {
    // Bodies are built one per frame, so kick-off is not held up.
    if (this.men.length < 5) { const i = this.men.length, team = i < 2 ? 0 : 1, c = new Character({ name: '', presentation: 'man', skin: SKINS[i], trim: 0 }, this.shadows, { top: team ? '#c23a2b' : '#2f6d9c', legs: team ? '#3a3230' : '#e8e0d0', shawl: false, cap: undefined }, 0.45); c.group.scale.setScalar(TALL[i]); this.scene.add(c.group); this.men.push(c); if (this.blob) { const s = new THREE.Mesh(this.blob.geometry, this.blob.material); s.position.y = 0.03; c.group.add(s); } }
    this.men.forEach((c, i) => { const a = m.men[i + 1]; c.update({ state: a.kick > 0 ? 'kick' : a.speed < 0.25 ? 'idle' : a.speed < 3 ? 'walk' : a.speed < 5 ? 'run' : 'sprint', speed: a.speed, grounded: true }, { x: FIELD.x + a.x, y: this.y, z: FIELD.z + a.z, h: a.h }, dt); });
    const b = m.ball, v = Math.hypot(b.vx, b.vz); this.ball.position.set(FIELD.x + b.x, this.y + 0.15 + b.y, FIELD.z + b.z); if (v > 0.05) this.ball.rotateOnWorldAxis(this.axis.set(b.vz / v, 0, -b.vx / v), (b.spin - this.spin) / 0.15); this.spin = b.spin; this.shade.position.set(FIELD.x + b.x, this.y + 0.02, FIELD.z + b.z); this.shade.scale.setScalar(1 / (1 + b.y * 0.5));
  }
  dispose() { for (const c of this.men) c.dispose(); for (const o of [this.ball, this.shade]) { o.geometry.dispose(); const x = o.material as THREE.MeshStandardMaterial; x.map?.dispose(); x.dispose(); o.removeFromParent(); } }
}
