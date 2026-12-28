/** FALLBACK_2D: the same world and movement seen from above, for devices without working 3D. */
import type { Animal } from '../animals/animal';
import { ChunkStream } from '../world/chunks';
import { PITCH } from '../games/football';
import { DOORS, FENCE, PLAY, PROPS } from '../village/objects';
import { BENCHES, DOOR, FIELD, HAY, POTS, SHELTER, SPRING, TROUGH, WALL, houseFloor, type House } from '../world/layout';
import type { Look } from '../save/save';
import { PLOT, PLOTS } from '../village/farm';
import { SKIN_COLORS, TRIM_COLORS } from './palette';
import { SIZE } from '../city/traffic';
import { SHOP_DOOR } from '../city/shop';
import { MY_DOOR } from '../city/home';
import { cityRoom, isCity } from '../city/plan';
import { GroundTiles, drawCity, drawPalms, drawTown, drawTownTrees, drawVillage } from './tiles2d';
import { isTown, town as townOf, townAt } from '../towns/kit';
import type { Frame, View, ViewDeps } from './view';

export class View2D implements View {
  readonly stream = new ChunkStream({ load() {}, unload() {} }, 1);
  private g: CanvasRenderingContext2D; private tiles = new GroundTiles(96); private w = 1; private h = 1; private look: Look; private phase = 0;
  constructor(private deps: ViewDeps) { this.g = deps.canvas.getContext('2d')!; this.look = deps.look; }
  setLook(l: Look) { this.look = l; }
  resize(w: number, h: number) { const r = Math.min(devicePixelRatio, 1.5); this.w = w; this.h = h; this.deps.canvas.width = w * r; this.deps.canvas.height = h * r; }
  render(f: Frame) {
    const { g, w, h } = this, c = this.deps.canvas, r = c.width / w, scale = (Math.min(w, h) / 15) * (4.6 / f.zoom) * (f.match ? 0.66 : 1), { x, z } = f.at, reach = Math.hypot(w, h) / scale / 2 + 8;
    const town = isCity(x); this.stream.update(x, z, 1); g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = '#6d4f35'; g.fillRect(0, 0, w, h);
    // Up on the screen is where the camera points, exactly as in 3D.
    g.translate(w / 2, h * (f.title ? 0.4 : 0.52)); g.scale(scale, scale); g.rotate(f.yaw + Math.PI); g.translate(-x, -z); this.tiles.draw(g, x, z, reach);
    const plants = [...this.stream.loaded.values()].flatMap((k) => k.plants).filter((p) => Math.hypot(p.x - x, p.z - z) < reach), disc = (px: number, pz: number, s: number, fill: string) => { g.fillStyle = fill; g.beginPath(); g.arc(px, pz, s, 0, 7); g.fill(); };
    for (const p of plants) if (p.kind === 'rock') disc(p.x, p.z, 0.9 * p.s, '#8d7b6c'); else if (p.kind === 'shrub') disc(p.x, p.z, 0.6 * p.s, '#84824a'); else if (p.kind === 'beles') { for (let i = 0; i < 5; i++) disc(p.x + Math.sin(i * 1.26) * 0.45, p.z + Math.cos(i * 1.26) * 0.45, 0.36 * p.s, i % 2 ? '#7c9457' : '#667f48'); disc(p.x, p.z, 0.14, '#cf5a2c'); }
    for (const b of BENCHES) { g.save(); g.translate(b.x, b.z); g.rotate(-b.rot); g.fillStyle = '#d3c2a9'; g.fillRect(-0.85, -0.27, 1.7, 0.54); g.restore(); }
    f.farm.plots.forEach((p, i) => { const o = PLOTS[i], a = o.x - PLOT / 2, b = o.z - PLOT / 2; g.fillStyle = p.state === 'none' ? '#8d7a52' : p.state === 'rough' ? '#94714f' : p.wet ? '#4a2f1e' : '#6e4a30'; g.fillRect(a, b, PLOT, PLOT); if (p.state === 'ready' || p.state === 'growing') { g.strokeStyle = 'rgba(30,16,8,.4)'; g.lineWidth = 0.18; g.beginPath(); for (let k = 0; k < 8; k++) { const x = a + (k + 0.02) * (PLOT / 8); g.moveTo(x, b); g.lineTo(x, b + PLOT); } g.stroke(); } if (p.crop) { const s = 0.1 + p.grow * (p.crop === 'coffee' ? 0.45 : 0.24), n = p.crop === 'coffee' ? 4 : 8; for (let k = 0; k < n * n; k++) disc(a + ((k % n) + 0.5) * (PLOT / n), b + (Math.floor(k / n) + 0.5) * (PLOT / n), s, p.grow > 0.8 && p.crop !== 'coffee' ? (p.crop === 'sorghum' ? '#a8593a' : '#dcb04a') : '#7aa045'); if (p.crop === 'coffee' && p.grow > 0.8) for (let k = 0; k < 16; k++) disc(a + ((k % 4) + 0.6) * (PLOT / 4), b + (Math.floor(k / 4) + 0.4) * (PLOT / 4), 0.09, '#e0402c'); } g.strokeStyle = '#a48f7a'; g.lineWidth = 0.14; g.strokeRect(a, b, PLOT, PLOT); });
    if (f.farm.lost) { disc(f.farm.lost.x, f.farm.lost.z, 0.36, '#b3261e'); disc(f.farm.lost.x, f.farm.lost.z, 0.26, '#d8ab58'); }
    g.strokeStyle = '#efe6d2'; g.lineWidth = 0.1; g.strokeRect(FIELD.x - FIELD.hx, FIELD.z - FIELD.hz, FIELD.hx * 2, FIELD.hz * 2); g.beginPath(); g.moveTo(FIELD.x, FIELD.z - FIELD.hz); g.lineTo(FIELD.x, FIELD.z + FIELD.hz); g.stroke(); for (const k of [-1, 1]) { g.strokeStyle = k > 0 ? '#f2b632' : '#8a6a48'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(FIELD.x + k * FIELD.hx, FIELD.z - PITCH.goal); g.lineTo(FIELD.x + k * FIELD.hx, FIELD.z + PITCH.goal); g.stroke(); }
    disc(PLAY.gebeta.x, PLAY.gebeta.z, 0.62, '#b9a78f'); g.save(); g.translate(PLAY.gebeta.x, PLAY.gebeta.z); g.rotate(-PLAY.gebeta.rot); g.fillStyle = '#8f5d32'; g.fillRect(-0.5, -0.18, 1, 0.36); g.restore(); disc(PLAY.handay.x, PLAY.handay.z, 0.9, '#cdb07a'); for (let i = 0; i < 6; i++) disc(PLAY.handay.x + Math.sin(i * 2.4) * 0.4, PLAY.handay.z + Math.cos(i * 2.4) * 0.4, 0.07, '#f0e8dc');
    g.strokeStyle = '#8a6a48'; g.lineWidth = 0.16; g.beginPath(); for (const e of FENCE) { g.moveTo(...e.a); g.lineTo(...e.b); } g.stroke(); g.fillStyle = '#b9a58c'; g.fillRect(TROUGH.x - 1.05, TROUGH.z - 0.42, 2.1, 0.84); g.fillStyle = '#356a6c'; g.fillRect(TROUGH.x - 0.9, TROUGH.z - 0.28, 1.8, 0.56); disc(HAY.x, HAY.z, 1.45, '#d9b868'); g.fillStyle = '#c9a868'; g.fillRect(SHELTER.x - 3, SHELTER.z - 1.8, 6, 3.7); disc(SPRING.x, SPRING.z, SPRING.r, '#b9a58c'); disc(SPRING.x, SPRING.z, SPRING.r - 0.4, '#356a6c'); for (const p of POTS) disc(p.x, p.z, 0.26 * p.s, '#9c5230');
    // The roof of the house you are in is lifted off.
    const home = houseFloor(x, z); if (isTown(x)) drawTown(g, townOf(townAt(x)!), true); else if (town) { drawCity(g, true, cityRoom(x, z), f.farm.room, f.farm.shop); if (!(f.doors.get('myshop')! > 0.5)) { g.fillStyle = '#7a2f26'; g.fillRect(SHOP_DOOR.x - 0.95, SHOP_DOOR.z - 0.1, 1.9, 0.2); } if (!(f.doors.get('myroom')! > 0.5)) { g.fillStyle = '#2f5d57'; g.fillRect(MY_DOOR.x - 0.95, MY_DOOR.z - 0.1, 1.9, 0.2); } } else drawVillage(g, true, home?.indoors ? home.house : undefined); if (home?.indoors) this.room(home.house, disc);
    for (const d of DOORS) { g.save(); g.translate(d.x, d.z); g.rotate(-d.house.rot); g.translate(-DOOR / 2, 0); g.rotate(-(f.doors.get(d.id) ?? 1) * 1.75); g.fillStyle = '#5b7f80'; g.fillRect(0, -0.06, DOOR, 0.12); g.restore(); }
    if (f.marker) { g.strokeStyle = '#f2b632'; g.lineWidth = 0.18; g.beginPath(); g.arc(f.marker.x, f.marker.z, 1.4 + Math.sin(f.time * 3) * 0.25, 0, 7); g.stroke(); }
    for (const a of f.animals) if (a !== f.riding && Math.hypot(a.x - x, a.z - z) < reach) this.beast(a, a);
    if (f.riding) this.beast(f.riding, f.at); if (f.farm.cargo) { const a = f.farm.cargo === f.riding ? f.at : f.farm.cargo; g.save(); g.translate(a.x, a.z); g.rotate(-a.h); g.fillStyle = '#c4a270'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 0.34, -0.4, 0.2, 0.32, 0, 0, 7); g.fill(); } g.restore(); }
    if (f.match) { f.match.men.forEach((m, i) => { if (!m.me) this.person({ x: FIELD.x + m.x, z: FIELD.z + m.z, h: m.h }, m.speed, false, 0, SKIN_COLORS[2 + (i % 3)], m.team ? '#c23a2b' : '#2f6d9c', null, '#17110e', f.time * m.speed * 2.4 + i); }); const b = f.match.ball; disc(FIELD.x + b.x + b.y * 0.3, FIELD.z + b.z + b.y * 0.3, 0.17, 'rgba(30,15,8,.35)'); disc(FIELD.x + b.x, FIELD.z + b.z, 0.19 + b.y * 0.05, '#f3ecdc'); }
    for (const v of f.villagers) if (!v.hidden && Math.hypot(v.x - x, v.z - z) < reach) this.person(v, v.speed, v.state === 'sit', 0, SKIN_COLORS[v.who.skin], v.who.outfit.top ?? '#efe8d9', v.who.outfit.shawl === false ? null : TRIM_COLORS[v.who.trim], v.who.outfit.scarf ?? v.who.outfit.cap ?? v.who.outfit.hair ?? '#17110e', f.time * 3.6 + v.who.tall * 40);
    this.phase += f.player.speed * f.dt * 2.9; const e = f.riding ? f.seat : 1, side = f.beside ?? f.at; this.person({ x: side.x + (f.at.x - side.x) * e, z: side.z + (f.at.z - side.z) * e, h: f.at.h }, f.riding ? 0 : f.player.speed, !!f.player.bench, f.riding ? 0 : Math.max(0, f.at.y - this.deps.world.ground(f.at.x, f.at.z, f.at.y)), SKIN_COLORS[this.look.skin], '#efe8d9', TRIM_COLORS[this.look.trim], '#17110e', this.phase);
    if (f.farm.load) { const s = Math.sin(f.at.h), k = Math.cos(f.at.h), t = f.farm.load === 'dish', px = f.at.x + (t ? -k * 0.6 : -s * 0.32), pz = f.at.z + (t ? s * 0.6 : -k * 0.32); if (t) { disc(px, pz, 0.3, '#b9bcc0'); disc(px, pz, 0.17, '#b5533c'); } else { g.save(); g.translate(px, pz); g.rotate(-f.at.h); g.fillStyle = f.farm.load === 'food' ? '#b8291f' : '#b98d5a'; g.fillRect(-0.32, -0.2, 0.64, 0.4); g.restore(); } }
    for (const p of plants) if (p.kind === 'acacia' || p.kind === 'olive') { const s = (p.kind === 'acacia' ? 3 : 1.9) * p.s; g.globalAlpha = Math.hypot(p.x - x, p.z - z) < s + 1 ? 0.35 : 0.92; disc(p.x + 0.4, p.z + 0.4, s, 'rgba(40,25,10,.3)'); disc(p.x, p.z, s, p.kind === 'acacia' ? '#7f8f49' : '#6b7d52'); disc(p.x - s * 0.2, p.z - s * 0.2, s * 0.6, p.kind === 'acacia' ? '#92a257' : '#7c8f60'); } else if (p.kind === 'qolqual') { disc(p.x, p.z, 1.2 * p.s, '#56693f'); for (let i = 0; i < 9; i++) disc(p.x + Math.sin(i * 2.4) * i * 0.13, p.z + Math.cos(i * 2.4) * i * 0.13, 0.18, '#86a062'); }
    if (town) { for (const c of f.cars) { const s = SIZE[c.kind]; g.save(); g.translate(c.x, c.z); g.rotate(-c.h); g.fillStyle = 'rgba(30,16,8,.35)'; g.fillRect(-s.wide + 0.2, -s.half + 0.3, s.wide * 2, s.half * 2); g.fillStyle = c.tint; g.beginPath(); g.roundRect(-s.wide, -s.half, s.wide * 2, s.half * 2, 0.4); g.fill(); g.fillStyle = '#2a3a42'; g.fillRect(-s.wide + 0.15, s.half * 0.25, s.wide * 2 - 0.3, s.half * 0.22); g.fillRect(-s.wide + 0.15, -s.half * 0.7, s.wide * 2 - 0.3, s.half * 0.18); g.restore(); } g.globalAlpha = 0.9; drawPalms(g); g.globalAlpha = 1; } else if (isTown(x)) { g.globalAlpha = 0.9; drawTownTrees(g, townOf(townAt(x)!)); g.globalAlpha = 1; }
    g.globalAlpha = Math.hypot(x, z) < 9 ? 0.4 : 0.95; for (let i = 0; i < 9; i++) disc(Math.sin(i * 0.698) * 5, Math.cos(i * 0.698) * 5, 3.6, '#64803c'); disc(0, 0, 5.4, '#76944a'); disc(-1.5, -1.5, 2.8, '#87a558'); g.globalAlpha = 1;
    const night = f.hour < 6 || f.hour > 18.2 ? 0.45 : f.hour > 17 ? 0.12 : 0; if (night) { g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = `rgba(18,22,60,${night})`; g.fillRect(0, 0, w, h); }
  }
  private room(h: House, disc: (x: number, z: number, r: number, c: string) => void) {
    const { g } = this, a = h.w / 2, b = h.d / 2; g.save(); g.translate(h.x, h.z); g.rotate(-h.rot); g.fillStyle = '#c3a07a'; g.fillRect(-a, -b, h.w, h.d + 2.4); g.fillStyle = '#8d7a67'; g.fillRect(-a, -b, h.w, WALL); for (const k of [-1, 1]) { g.fillRect(k > 0 ? a - WALL : -a, -b, WALL, h.d); g.fillRect(k > 0 ? DOOR / 2 : -a, b - WALL, a - DOOR / 2, WALL); } g.restore();
    const color: Record<string, string> = { hearth: '#e8702a', jebena: '#241812', mesob: '#c5452f', stool: '#a5794d', gotera: '#d9ba92', kebero: '#a5552f', sack: '#c9ab7b', basket: '#d3a85e', pots: '#a4552f' };
    for (const p of PROPS) { if (Math.abs(p.x - h.x) > 8 || Math.abs(p.z - h.z) > 8) continue; if (color[p.kind]) disc(p.x, p.z, p.kind === 'gotera' ? 0.55 : 0.3, color[p.kind]); else { const [w, d, c] = ({ medeb: [2.7, 1, '#8f3b30'], mthan: [0.6, 0.9, '#9d938a'], plough: [0.25, 2.6, '#8a6340'], timber: [0.9, 2, '#a88058'], krar: [0.35, 0.7, '#7d4a2b'], mat: [2.5, 2, '#cdb07a'] } as Record<string, [number, number, string]>)[p.kind] ?? [0, 0, '#000']; g.save(); g.translate(p.x, p.z); g.rotate(-p.rot); g.fillStyle = c; g.fillRect(-w / 2, -d / 2, w, d); g.restore(); } }
  }
  private beast(a: Animal, at: { x: number; z: number; h: number }) {
    const { g } = this, k = a.breed.size, c = a.who.coat, oval = (x: number, y: number, p: number, q: number, f: string) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, p, q, 0, 0, 7); g.fill(); }; g.save(); g.translate(at.x, at.z); oval(0.15, 0.2, 0.6 * k, 1.1 * k, 'rgba(30,15,8,.3)'); g.rotate(-at.h); g.scale(k * 1.15, k * 1.15); const s = Math.sin(a.steps * 2.2) * Math.min(0.22, a.speed * 0.07);
    for (const [x, z, q] of [[0.2, 0.55, s], [-0.2, 0.55, -s], [0.2, -0.6, -s], [-0.2, -0.6, s]]) oval(x, z + q, 0.08, 0.13, c.dark); oval(0, -1.1, 0.05, 0.25, c.mane); oval(0, 0, 0.31, 0.92, c.body); oval(0, 0.95, 0.15, 0.36, c.body); oval(0, 1.42, 0.12, 0.27, c.body); oval(0, 1.62, 0.09, 0.1, a.who.kind === 'donkey' ? c.pale : c.dark); oval(0, 0.85, 0.045, 0.42, c.mane); for (const q of [-1, 1]) oval(q * 0.11, 1.2, 0.05, a.who.kind === 'donkey' ? 0.17 : 0.08, c.dark);
    g.fillStyle = c.blanket; g.fillRect(-0.3, -0.38, 0.6, 0.72); g.fillStyle = '#eadfc8'; g.fillRect(-0.3, -0.33, 0.6, 0.06); g.fillRect(-0.3, 0.24, 0.6, 0.06); g.restore();
  }
  private person(at: { x: number; z: number; h: number }, speed: number, sitting: boolean, up: number, skin: string, cloth: string, trim: string | null, hair: string, phase: number) {
    const { g } = this, lift = 1 + up * 0.25, s = Math.sin(phase) * Math.min(1, speed / 3) * 0.32, oval = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
    g.save(); g.translate(at.x, at.z); oval(0.12 * lift, 0.15 * lift, 0.42, 0.34, 'rgba(30,15,8,.35)'); g.rotate(-at.h); g.scale(lift * 1.5, lift * 1.5);
    for (const k of [-1, 1]) oval(k * 0.11, k * s + (sitting ? 0.3 : 0.03), 0.07, 0.14, '#4b3020'); for (const k of [-1, 1]) oval(k * 0.27, -k * s * 0.8 + 0.05, 0.065, 0.065, skin);
    oval(0, 0, 0.29, 0.18, cloth); if (trim) { g.strokeStyle = trim; g.lineWidth = 0.06; g.beginPath(); g.moveTo(0.2, -0.13); g.lineTo(-0.12, 0.17); g.stroke(); } oval(0, 0.05, 0.115, 0.13, skin); oval(0, 0, 0.13, 0.13, hair); g.restore();
  }
  stats() { return { calls: 0, triangles: 0, geometries: 0, textures: 0, chunks: this.stream.loaded.size }; }
  dispose() { this.stream.clear(); }
}
