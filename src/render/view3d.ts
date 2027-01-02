import * as THREE from 'three';
import { busSigns } from './busSign';
import { clamp, damp, lerp } from '../core/math';
import { ChunkStream, chunkKey } from '../world/chunks';
import { height } from '../world/terrain';
import { HOUSES, houseFloor, inHouse } from '../world/layout';
import { PROPS } from '../village/objects';
import { Character } from './character';
import { Bike } from './bike';
import { PitchView } from './pitch';
import { BUILDINGS, CX, ROOM_H, cityRoom, isCity, within } from '../city/plan';
import { BUS_STOP, VILLAGE_BUS } from '../village/objects';
import { CityView, vehicle } from './city';
import { FarmView } from './farm';
import { Beast } from './beast';
import { Crowd } from './crowd';
import { release } from './geometry';
import { Grass, farGround, groundMesh } from './ground';
import { PlantField, plantMaterials } from './plants';
import type { Preset } from './quality';
import { buildVillage, type Village } from './settlement';
import { Sky } from './sky';
import * as tex from './textures';
import { TownShared, TownView } from './town';
import { centerOf, isTown, town as townOf, townAt, type TownId } from '../towns/kit';
import type { Frame, View, ViewDeps } from './view';

const VILLAGE_IN = 330, VILLAGE_OUT = 370;
export class View3D implements View {
  readonly stream: ChunkStream;
  readonly character: Character; private bike: Bike; private lastX = 0; private lastZ = 0;
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(56, 1, 0.12, 1300); private sky: Sky;
  private tiles = new Map<string, THREE.Mesh>(); private plants: PlantField; private plantMats: ReturnType<typeof plantMaterials>; private grass: Grass | null = null; private village: Village | null = null; private far: THREE.Mesh;
  private stone: ReturnType<typeof tex.stone>; private soil: ReturnType<typeof tex.ground>; private groundMat: THREE.MeshStandardMaterial; private farMat: THREE.MeshStandardMaterial; private blob: THREE.Mesh | null = null;
  private beasts = new Map<string, Beast>(); private hide = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide, envMapIntensity: 0.7 }); private pitch: PitchView | null = null; private crowd: Crowd; private farm: FarmView; private city: CityView | null = null; private cityFar: THREE.Mesh | null = null; private bus: THREE.Mesh; private last = { x: 0, z: 0 }; private beam: THREE.Mesh; private fire: THREE.PointLight | null = null; private hearth = PROPS.find((p) => p.kind === 'hearth')!; private inside = 0; private lean = 0;
  private townShared: TownShared | null = null; private townView: TownView | null = null; private townFar: THREE.Mesh | null = null; private townId: TownId | null = null;
  private dist = 4.2; private aim = new THREE.Vector3(); private first = true; private planted: [number, number] | null = null; private lost: (e: Event) => void; private post: THREE.Mesh[] = [];

  constructor(private deps: ViewDeps, private q: Preset, onLost: () => void) {
    const { canvas, look } = deps;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q.antialias, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.shadowMap.enabled = q.shadow > 0; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.lost = (e) => { e.preventDefault(); onLost(); }; canvas.addEventListener('webglcontextlost', this.lost);
    this.sky = new Sky(this.renderer, this.scene, q.shadow);
    this.stone = tex.stone(q.textures); this.soil = tex.ground(q.textures);
    this.groundMat = new THREE.MeshStandardMaterial({ ...this.soil, vertexColors: true, roughness: 1, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 0.6 }); this.farMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.6 });
    this.plantMats = plantMaterials(this.stone); this.plants = new PlantField(this.scene, this.plantMats, q.leaves, q.shadow > 0);
    this.far = farGround(this.farMat); this.scene.add(this.far);
    if (q.grass) { this.grass = new Grass(q.grass); this.scene.add(this.grass.mesh); }
    this.character = new Character(look, q.shadow > 0); this.scene.add(this.character.group); this.bike = new Bike(q.shadow > 0); this.scene.add(this.bike.group);
    if (!q.shadow) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(30,15,8,.62)'); r.addColorStop(1, 'rgba(30,15,8,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); this.scene.add(this.blob);
    }
    this.bus = new THREE.Mesh(vehicle('bus', '#c0392b'), this.hide); this.bus.position.set(VILLAGE_BUS.x, height(VILLAGE_BUS.x, VILLAGE_BUS.z) + 0.02, VILLAGE_BUS.z); this.bus.rotation.y = VILLAGE_BUS.rot + Math.PI; this.bus.castShadow = q.shadow > 0; this.bus.add(busSigns(['Asmara', 'ኣስመራ'], '1')); this.scene.add(this.bus); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 7).translate(0, 1.25, 0), new THREE.MeshStandardMaterial({ color: '#3a3a3a' })), flag = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.06).translate(0, 2.4, 0), new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: 0.6 })); for (const m of [pole, flag]) { m.position.set(BUS_STOP.x - 1.2, height(BUS_STOP.x, BUS_STOP.z), BUS_STOP.z - 0.6); this.post.push(m); this.scene.add(m); }
    this.farm = new FarmView(this.scene, q.shadow > 0);
    this.crowd = new Crowd(this.scene, q.people, q.shadow > 0, this.blob);
    // A soft column of light over the place chosen on the map.
    const bc = document.createElement('canvas'); bc.width = 2; bc.height = 64; const bg = bc.getContext('2d')!, fade = bg.createLinearGradient(0, 0, 0, 64); fade.addColorStop(0, 'rgba(255,255,255,0)'); fade.addColorStop(1, 'rgba(255,255,255,.8)'); bg.fillStyle = fade; bg.fillRect(0, 0, 2, 64);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 12, 20, 1, true).translate(0, 6, 0), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), color: '#ffc84a', transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.beam.visible = false; this.scene.add(this.beam);
    if (q.shadow) { this.fire = new THREE.PointLight('#ff9a4a', 9, 9, 1.5); this.scene.add(this.fire); }
    this.stream = new ChunkStream({
      load: (c) => { const m = groundMesh(c.cx, c.cz, this.groundMat, q.textures > 256 ? 40 : 28); this.tiles.set(chunkKey(c.cx, c.cz), m); this.scene.add(m); },
      unload: (c) => { const k = chunkKey(c.cx, c.cz), m = this.tiles.get(k); if (m) release(m); this.tiles.delete(k); },
    }, q.chunkRadius);
  }
  resize(w: number, h: number) { this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.q.pixelRatio)); this.renderer.setSize(w, h, false); this.camera.aspect = w / Math.max(1, h); this.camera.fov = w < h ? 68 : 54; this.camera.updateProjectionMatrix(); }
  setLook(l: ViewDeps['look']) { this.character.setLook(l); }

  render(f: Frame) {
    const { at } = f, town = isCity(at.x);
    // After a bus ride everything near the new place is loaded at once, behind the travel screen.
    if (Math.hypot(at.x - this.last.x, at.z - this.last.z) > 200) this.first = true; this.last = { x: at.x, z: at.z };
    if (town && !this.city) { this.city = new CityView(this.scene, { textures: this.q.textures, shadows: this.q.shadow > 0 }, this.stone); this.cityFar = farGround(this.farMat, CX); this.scene.add(this.cityFar); } else if (!town && this.city) { this.city.dispose(); this.city = null; if (this.cityFar) release(this.cityFar); this.cityFar = null; }
    // A town is built the moment somebody arrives, and thrown away when they leave.
    const tw = isTown(at.x) ? townAt(at.x) : null; if (tw !== this.townId) { this.townView?.dispose(); if (this.townFar) release(this.townFar); this.townView = this.townFar = null; this.townId = tw; if (tw) { this.townShared ??= new TownShared({ textures: this.q.textures }, this.stone); this.townView = new TownView(this.scene, this.townShared, { textures: this.q.textures, shadows: this.q.shadow > 0 }, townOf(tw)); this.townFar = farGround(this.farMat, centerOf(tw)); this.scene.add(this.townFar); } }
    this.far.visible = !town && !tw; this.bus.visible = !town && !tw; for (const p of this.post) p.visible = !town && !tw; this.townView?.update(f.hour, f.time); this.city?.update(f.cars, f.hour, f.farm.room, f.doors.get('myroom') ?? 0, f.farm.shop, f.doors.get('myshop') ?? 0);
    if (this.stream.update(at.x, at.z, this.first ? 99 : 1)) this.planted = null;
    if (!this.planted || Math.hypot(at.x - this.planted[0], at.z - this.planted[1]) > 14) { this.planted = [at.x, at.z]; this.plants.fill(this.stream.loaded.values(), at.x, at.z); }
    const away = Math.hypot(at.x, at.z);
    if (!this.village && away < VILLAGE_IN) { this.village = buildVillage({ textures: this.q.textures, leaves: this.q.leaves, shadows: this.q.shadow > 0 }, this.plantMats, this.stone); this.scene.add(this.village.group); }
    else if (this.village && away > VILLAGE_OUT) { this.village.dispose(); this.village = null; }
    this.grass?.update(at.x, at.z, f.time);
    if (f.match) { this.pitch ??= new PitchView(this.scene, this.q.shadow > 0, this.blob); this.pitch.update(f.match, f.dt); } else if (this.pitch) { this.pitch.dispose(); this.pitch = null; }
    let built = false;
    for (const a of f.animals) {
      const d = Math.hypot(a.x - at.x, a.z - at.z); let b = this.beasts.get(a.who.id); if (!b) { if (d > 130 || (built && !this.first)) continue; b = new Beast(a, this.hide, this.q.shadow > 0); built = true; this.beasts.set(a.who.id, b); this.scene.add(b.group); }
      b.group.visible = d < 140; if (!b.group.visible) continue; b.shadow = this.q.shadow > 0 && d < 34; b.update(a, a === f.riding ? at : a, f.dt);
    }
    const load = f.farm.cargo, under = load && this.beasts.get(load.who.id), spot = load === f.riding ? at : load; this.farm.update(f.farm, at, f.time, load && under && spot ? { x: spot.x, y: spot.y, z: spot.z, h: spot.h, seat: load.breed.seat, lift: under.lift } : null);
    const mount = f.riding, back = mount ? this.beasts.get(mount.who.id) : undefined;
    if (mount && back) {
      const e = f.seat * f.seat * (3 - 2 * f.seat), side = f.beside ?? at, y = mount.breed.seat - 0.94 + back.lift, aft = 0.17 * mount.breed.size * e, sx = Math.sin(at.h) * aft, sz = Math.cos(at.h) * aft;
      this.character.update({ state: f.seat < 1 ? 'mount' : mount.gait === 'gallop' || mount.gait === 'jump' ? 'gallop' : 'ride', speed: 0, grounded: true }, { x: lerp(side.x, at.x, e) - sx, y: at.y + y * e + Math.sin(e * Math.PI) * 0.35, z: lerp(side.z, at.z, e) - sz, h: at.h }, f.dt); this.character.group.rotation.set(-(mount.pitch + back.rock * 0.5) * e, at.h, 0, 'YXZ');
    } else if (f.player.cycling && !f.player.bench && !(f.match && f.match.me.kick > 0)) { this.character.update({ state: 'sit', speed: 0, grounded: true }, { x: at.x, y: at.y + 0.44, z: at.z, h: at.h }, f.dt); }
    else this.character.update(f.match && f.match.me.kick > 0 ? { state: 'kick', speed: 0, grounded: true } : f.player, at, f.dt);
    this.character.group.visible = !f.driving;
    const riding = f.player.cycling && !mount && !f.player.bench; this.bike.update(riding, at, riding ? Math.hypot(at.x - this.lastX, at.z - this.lastZ) : 0); this.lastX = at.x; this.lastZ = at.z;
    if (this.blob) this.blob.visible = !f.driving; if (this.blob) { const g = f.riding ? height(at.x, at.z) : this.deps.world.ground(at.x, at.z, at.y); this.blob.position.set(at.x, g + 0.03, at.z); this.blob.scale.setScalar(clamp(1 - (at.y - g) * 0.4, 0.3, 1) * (f.riding ? 1.7 : 1)); }
    this.crowd.update(f.villagers, at, f.dt, this.first);
    if (this.village) { for (const [id, hinge] of this.village.doors) hinge.rotation.y = hinge.userData.closed + (f.doors.get(id) ?? 1) * 1.75; this.village.glow.color.setScalar(1.5 + Math.sin(f.time * 11) * 0.12 + Math.sin(f.time * 17.3) * 0.1); }
    if (this.fire) {
      // One lamp serves every open house: the fire in the coffee house, warm daylight or lamplight in the others.
      const c = town ? BUILDINGS.filter((b) => b.room).reduce((a, b) => (Math.hypot(b.x - at.x, b.z - at.z) < Math.hypot(a.x - at.x, a.z - at.z) ? b : a)) : null, h = HOUSES.filter((k) => k.use).reduce((a, b) => (Math.hypot(b.x - at.x, b.z - at.z) < Math.hypot(a.x - at.x, a.z - at.z) ? b : a));
      if (c) { const p = within(c, 0, 0.6); this.fire.position.set(p.x, ROOM_H - 0.55, p.z); this.fire.color.set('#ffe2b4'); this.fire.distance = 11; this.fire.intensity = 22; }
      else if (h.use === 'coffee') { const p = this.hearth; this.fire.position.set(p.x, p.y + 0.6, p.z); this.fire.color.set('#ff9a4a'); this.fire.distance = 9; this.fire.intensity = 9 + Math.sin(f.time * 11) * 0.9 + Math.sin(f.time * 17.3) * 0.7; }
      else { const p = inHouse(h, 0, 0.4); this.fire.position.set(p.x, height(h.x, h.z) + 2.25, p.z); this.fire.color.set('#ffdcae'); this.fire.distance = 8; this.fire.intensity = 15; }
    }
    this.beam.visible = !!f.marker && !f.title && Math.hypot(f.marker.x - at.x, f.marker.z - at.z) > 5; if (f.marker) this.beam.position.set(f.marker.x, height(f.marker.x, f.marker.z), f.marker.z);
    this.look(f);
    this.sky.update(f.hour, this.character.group.position, f.time);
    this.renderer.render(this.scene, this.camera); this.first = false;
  }
  pick(sx: number, sy: number, y: number) {
    const el = this.renderer.domElement, v = new THREE.Vector2((sx / el.clientWidth) * 2 - 1, -(sy / el.clientHeight) * 2 + 1), r = new THREE.Raycaster(); r.setFromCamera(v, this.camera); const p = new THREE.Vector3();
    return r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -(y + 0.6)), p) ? { x: p.x, z: p.z } : null;
  }
  touch(sx: number, sy: number, y: number, cars: readonly { x: number; z: number }[]) {
    const el = this.renderer.domElement, r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((sx / el.clientWidth) * 2 - 1, -(sy / el.clientHeight) * 2 + 1), this.camera);
    let best = -1, bd = 1; cars.forEach((c, i) => { const at = new THREE.Vector3(c.x, y + 0.75, c.z); if (at.clone().sub(r.ray.origin).dot(r.ray.direction) < 0) return; const d = Math.sqrt(r.ray.distanceSqToPoint(at)) / (1.7 + at.distanceTo(r.ray.origin) * 0.03); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  private look(f: Frame) {
    const { at, yaw, pitch } = f, eye = f.title ? 1.18 : f.riding ? 1.5 + (f.riding.breed.seat - 0.8) * f.seat : f.player.bench ? 1.15 : 1.5, cp = Math.cos(pitch), dx = -Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = -Math.cos(yaw) * cp;
    // The aim follows height softly, so steps and jumps do not shake the view.
    // In a conversation the view moves towards the other person.
    this.lean = lerp(this.lean, f.talking ? 0.42 : 0, damp(4, f.dt)); this.inside = lerp(this.inside, houseFloor(at.x, at.z)?.indoors || cityRoom(at.x, at.z) ? 1 : 0, damp(4, f.dt)); const tx = f.talking ? (f.talking.x - at.x) * this.lean : 0, tz = f.talking ? (f.talking.z - at.z) * this.lean : 0;
    const ty = at.y + eye; const gx = at.x + tx, gz = at.z + tz, snap = this.first || Math.hypot(gx - this.aim.x, gz - this.aim.z) > 25, k = damp(f.driving ? 7 : 16, f.dt); this.aim.set(snap ? gx : lerp(this.aim.x, gx, k), this.first ? ty : lerp(this.aim.y, ty, damp(f.player.grounded ? 9 : 14, f.dt)), snap ? gz : lerp(this.aim.z, gz, k));
    let want = f.title ? 3.4 : f.talking ? 2.5 : lerp(f.zoom, Math.min(f.zoom, 3), this.inside) * (f.riding ? 1.18 + f.riding.speed * 0.025 : f.match ? 1.45 : f.driving ? 1.35 : 1);
    for (let k = 1; k <= 16; k++) { const d = (k / 16) * want; if (this.deps.world.blocksCamera(this.aim.x + dx * d, this.aim.y + dy * d, this.aim.z + dz * d)) { want = Math.max(0.75, d - want / 16 - 0.1); break; } }
    this.dist = this.first ? want : lerp(this.dist, want, damp(want < this.dist ? 22 : 3.5, f.dt));
    const side = f.title ? 0 : 0.32 * clamp(this.dist / 4, 0, 1), cam = this.camera.position; cam.set(this.aim.x + dx * this.dist - Math.cos(yaw) * side, this.aim.y + dy * this.dist, this.aim.z + dz * this.dist + Math.sin(yaw) * side); cam.y = Math.max(cam.y, height(cam.x, cam.z) + 0.22);
    // On the title screen the player stands beside the text, not behind it.
    const wide = this.camera.aspect > 1, t = f.title ? (wide ? -0.75 : 0) : side; this.camera.lookAt(this.aim.x - Math.cos(yaw) * t, this.aim.y + (f.title && !wide ? -0.62 : 0), this.aim.z + Math.sin(yaw) * t);
    this.character.group.visible = this.dist > 0.9;
  }
  stats() { const i = this.renderer.info; return { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, chunks: this.stream.loaded.size }; }
  dispose() {
    this.deps.canvas.removeEventListener('webglcontextlost', this.lost);
    for (const b of this.beasts.values()) b.dispose(); this.hide.dispose();
    this.pitch?.dispose(); this.crowd.dispose(); this.farm.dispose(); this.city?.dispose(); if (this.cityFar) release(this.cityFar); release(this.bus); for (const p of this.post) { (p.material as THREE.Material).dispose(); release(p); } const bm = this.beam.material as THREE.MeshBasicMaterial; bm.map?.dispose(); bm.dispose(); release(this.beam); this.fire?.dispose();
    this.townView?.dispose(); if (this.townFar) release(this.townFar); this.townShared?.dispose(); this.stream.clear(); this.village?.dispose(); this.grass?.dispose(); this.plants.dispose(); this.character.dispose(); this.bike.dispose(); release(this.far); this.groundMat.dispose(); this.farMat.dispose();
    if (this.blob) { const m = this.blob.material as THREE.MeshBasicMaterial; m.map?.dispose(); m.dispose(); release(this.blob); }
    for (const t of [this.stone, this.soil]) { t.map.dispose(); t.normalMap.dispose(); }
    this.sky.dispose(); this.renderer.dispose();
  }
}
