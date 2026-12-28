/** Draws and plays the two arcade games in 3D with Three.js. The rules are in sim.ts. */
import * as THREE from 'three';
import { BalloonSim, BrickSim, type Flight } from './sim';

export type Kind = 'balloons' | 'bricks';
export interface Over { score: number; log: number[][] }
const COLORS = ['#e4572e', '#f3a712', '#a8c256', '#29b6a8', '#4f7cac', '#b05fa8'];
export class ArcadeView {
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80); private raf = 0; private last = 0; private ray = new THREE.Raycaster(); private plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  private meshes = new Map<number, THREE.Mesh>(); private bricks: THREE.Mesh[] = []; private ball!: THREE.Mesh; private paddleMesh!: THREE.Mesh; private balloons?: BalloonSim; private brick?: BrickSim; private target = 0; private finished = false; private owed = 0; private shown = 0;
  constructor(private host: HTMLElement, kind: Kind, private over: (o: Over) => void, private onScore: (n: number, extra: string) => void, flights?: readonly Flight[], seed = Date.now() % 100000) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true }); this.renderer.setPixelRatio(Math.min(2, devicePixelRatio)); host.appendChild(this.renderer.domElement); this.renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;border-radius:12px';
    this.scene.background = new THREE.Color(kind === 'balloons' ? '#bfe3f5' : '#1d2433'); this.scene.add(new THREE.HemisphereLight('#ffffff', '#556', 1.3)); const sun = new THREE.DirectionalLight('#fff', 1.6); sun.position.set(-4, 10, 12); this.scene.add(sun);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: kind === 'balloons' ? '#8cc084' : '#2b3550', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, kind === 'balloons' ? -2.6 : -0.6, -2); this.scene.add(floor);
    if (kind === 'balloons') { this.balloons = new BalloonSim(seed, flights); this.camera.position.set(0, 5.4, 17); this.camera.lookAt(0, 5.4, 0); } else { this.brick = new BrickSim(); this.camera.position.set(0, 5.2, 17); this.camera.lookAt(0, 5.6, 0); this.buildBricks(); }
    const el = this.renderer.domElement; el.addEventListener('pointerdown', this.down); el.addEventListener('pointermove', this.move); this.resize(); addEventListener('resize', this.resize); this.raf = requestAnimationFrame(this.tick); (window as unknown as { __arcade?: ArcadeView }).__arcade = this;
  }
  get sims() { return { balloons: this.balloons, brick: this.brick }; }
  private world(e: PointerEvent) { const r = this.renderer.domElement.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)), p = new THREE.Vector3(); this.ray.setFromCamera(v, this.camera); this.ray.ray.intersectPlane(this.plane, p); return p; }
  private down = (e: PointerEvent) => { const p = this.world(e); if (this.balloons && !this.finished) { const b = this.balloons.pop(p.x, p.y); if (b) { const m = this.meshes.get(b.id); if (m) { m.userData.pop = 0.0001; } this.onScore(this.balloons.popped, `${this.balloons.popped} / 30`); } } else if (this.brick) this.target = p.x; };
  private move = (e: PointerEvent) => { if (this.brick) this.target = this.world(e).x; };
  private resize = () => { const w = this.host.clientWidth || 360, h = this.host.clientHeight || 480; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = w / h < 0.9 ? 56 : 42; this.camera.updateProjectionMatrix(); };
  private buildBricks() {
    const s = this.brick!, g = new THREE.BoxGeometry(1.4, 0.55, 0.7); for (const k of s.bricks) { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: COLORS[k.row % COLORS.length], roughness: 0.5, metalness: 0.15 })); m.position.set(k.x, k.y, 0); this.scene.add(m); this.bricks.push(m); }
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 14), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#aaccff', emissiveIntensity: 0.6 })); this.scene.add(this.ball);
    this.paddleMesh = new THREE.Mesh(new THREE.BoxGeometry(s.pw, 0.3, 0.7), new THREE.MeshStandardMaterial({ color: '#f3a712', roughness: 0.4 })); this.paddleMesh.position.set(0, 0.6, 0); this.scene.add(this.paddleMesh);
    for (const x of [-5.15, 5.15]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, 12.5, 0.8), new THREE.MeshStandardMaterial({ color: '#46506e' })); w.position.set(x, 6, 0); this.scene.add(w); } const top = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.3, 0.8), new THREE.MeshStandardMaterial({ color: '#46506e' })); top.position.set(0, 12.15, 0); this.scene.add(top);
  }
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); const dt = Math.min(0.1, this.last ? (now - this.last) / 1000 : 0.016); this.last = now;
    for (this.owed += dt; this.owed >= 1 / 60; this.owed -= 1 / 60) if (!this.finished) { this.balloons?.step(1 / 60); this.brick?.step(this.target); }
    if (this.balloons) this.drawBalloons(dt); else this.drawBricks();
    this.renderer.render(this.scene, this.camera);
    const done = (this.balloons?.done ?? this.brick?.done) && !this.finished; if (done) { this.finished = true; const s = (this.balloons ?? this.brick)!; this.over({ score: s.score, log: s.log }); }
  };
  private drawBalloons(dt: number) {
    const s = this.balloons!;
    for (const b of s.balloons) { let m = this.meshes.get(b.id); if (!m) { const g = new THREE.SphereGeometry(0.55, 24, 18); g.scale(1, 1.25, 1); m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(b.hue, 0.75, 0.55), roughness: 0.25, metalness: 0.05 })); this.scene.add(m); this.meshes.set(b.id, m); }
      if (m.userData.pop) { m.userData.pop += dt * 5; const k = 1 + m.userData.pop * 1.6; m.scale.setScalar(k); (m.material as THREE.MeshStandardMaterial).opacity = Math.max(0, 1 - m.userData.pop); (m.material as THREE.MeshStandardMaterial).transparent = true; if (m.userData.pop > 1) { m.visible = false; } }
      else if (!b.alive) m.visible = false; m.position.set(s.sway(b), b.y + 0.5, 0); m.rotation.z = Math.sin(s.time * 1.6 + b.phase) * 0.12; }
    const left = Math.max(0, 30 - s.popped - s.escaped); if (left !== this.shown) { this.shown = left; this.onScore(s.popped, `${s.popped} / 30`); }
  }
  private drawBricks() {
    const s = this.brick!; s.bricks.forEach((k, i) => { this.bricks[i].visible = k.alive; }); this.ball.position.set(s.ball.x, s.ball.y, 0); this.paddleMesh.position.x = s.paddle;
    if (s.broken !== this.shown) { this.shown = s.broken; this.onScore(s.broken, `${s.broken} / 24`); }
  }
  get lives() { return this.brick?.lives ?? 0; }
  dispose() { cancelAnimationFrame(this.raf); removeEventListener('resize', this.resize); this.scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mat = m.material as THREE.Material | undefined; mat?.dispose?.(); }); this.renderer.dispose(); this.renderer.domElement.remove(); }
}
