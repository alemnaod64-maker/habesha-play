/** Flat pictures of the ground, shared by the mini-map and the 2D view. */
import { CAFE_TABLES, RACKS, type TradeId } from '../city/shop';
import { BACK, MORE, PIECES, SIDE, type RoomId } from '../city/home';
import { CHUNK, chunkExists, chunkKey, chunkOf } from '../world/chunks';
import { BUILDINGS, BUSES, CITY_BENCHES, CITY_COUNTERS, LAMPS, LAND, MARKET_STALLS, PALMS, STEPS, TABLES, type Building, within } from '../city/plan';
import type { Town } from '../towns/kit';
import { STALLS, VILLAGE_BUS } from '../village/objects';
import { PLOT, PLOTS } from '../village/farm';
import { HOUSES, WALLS, type House } from '../world/layout';
import { groundColor, height } from '../world/terrain';

export class GroundTiles {
  private cache = new Map<string, HTMLCanvasElement>();
  constructor(private px: number, private keep = 40) {}
  get(cx: number, cz: number) {
    const k = chunkKey(cx, cz); let c = this.cache.get(k);
    if (c || !chunkExists(cx, cz)) return c;
    c = document.createElement('canvas'); c.width = c.height = this.px; const g = c.getContext('2d')!, d = g.createImageData(this.px, this.px), s = CHUNK / this.px;
    for (let j = 0; j < this.px; j++) for (let i = 0; i < this.px; i++) {
      const x = cx * CHUNK + (i + 0.5) * s, z = cz * CHUNK + (j + 0.5) * s, gx = height(x + 1, z) - height(x - 1, z), gz = height(x, z + 1) - height(x, z - 1), col = groundColor(x, z, Math.hypot(gx, gz) / 2), l = 1 + Math.max(-0.4, Math.min(0.35, (gx + gz) * 0.16));
      d.data.set([col[0] * 255 * l, col[1] * 255 * l, col[2] * 255 * l, 255], (j * this.px + i) * 4);
    }
    g.putImageData(d, 0, 0); if (this.cache.size > this.keep) this.cache.delete(this.cache.keys().next().value!); this.cache.set(k, c); return c;
  }
  /** Draws the ground in world metres. The context must already be moved and scaled. */
  draw(g: CanvasRenderingContext2D, x: number, z: number, reach: number, budget = 99) {
    let done = true;
    for (let i = chunkOf(x - reach); i <= chunkOf(x + reach); i++) for (let j = chunkOf(z - reach); j <= chunkOf(z + reach); j++) { if (!this.cache.has(chunkKey(i, j)) && chunkExists(i, j) && budget-- <= 0) { done = false; continue; } const t = this.get(i, j); if (t) g.drawImage(t, i * CHUNK - 0.1, j * CHUNK - 0.1, CHUNK + 0.2, CHUNK + 0.2); }
    return done;
  }
}
export function drawHouse(g: CanvasRenderingContext2D, h: House, detail: boolean) {
  g.save(); g.translate(h.x, h.z); g.rotate(-h.rot);
  if (h.kind === 'agdo') { g.fillStyle = '#c9a563'; g.beginPath(); g.arc(0, 0, h.w / 2 + 0.5, 0, 7); g.fill(); if (detail) { g.strokeStyle = '#8a6a38'; g.lineWidth = 0.09; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(i * 0.449) * (h.w / 2 + 0.4), Math.cos(i * 0.449) * (h.w / 2 + 0.4)); g.stroke(); } g.fillStyle = '#6b4e37'; g.beginPath(); g.arc(0, 0, 0.25, 0, 7); g.fill(); } }
  else { if (detail) { g.fillStyle = 'rgba(40,20,10,.3)'; g.fillRect(-h.w / 2 + 0.4, -h.d / 2 + 0.5, h.w + 0.6, h.d + 3); } g.fillStyle = '#a57f59'; g.fillRect(-h.w / 2 - 0.35, -h.d / 2 - 0.3, h.w + 0.7, h.d + 2.9); if (detail) { g.fillStyle = '#c39d72'; g.fillRect(-h.w / 2, -h.d / 2, h.w, h.d + 2.3); g.strokeStyle = 'rgba(90,60,35,.45)'; g.lineWidth = 0.12; for (let x = -h.w / 2 + 0.7; x < h.w / 2; x += 0.9) { g.beginPath(); g.moveTo(x, -h.d / 2); g.lineTo(x, h.d / 2 + 2.3); g.stroke(); } } }
  g.restore();
}
/** City houses from above. The roof of the room you are in is lifted off. */
export function drawCity(g: CanvasRenderingContext2D, detail: boolean, open?: Building | null, room: RoomId = 'small', shop: { trade: TradeId; shelves: number } | null = null) {
  const box = (o: { x: number; z: number; rot?: number }, w: number, d: number, c: string, edge = '#7a6248') => { g.save(); g.translate(o.x, o.z); g.rotate(-(o.rot ?? 0)); if (detail) { g.fillStyle = 'rgba(30,16,8,.3)'; g.fillRect(-w / 2 + 0.5, -d / 2 + 0.6, w + 0.4, d + 0.4); } g.fillStyle = c; g.fillRect(-w / 2, -d / 2, w, d); g.strokeStyle = edge; g.lineWidth = detail ? 0.16 : 0.5; g.strokeRect(-w / 2, -d / 2, w, d); g.restore(); };
  for (const b of BUILDINGS) if (b !== open) box(b, b.w, b.d, b.room ? '#d06a4a' : ['#d8c39a', '#c99b66', '#d6cab2', '#bf8264', '#cfad84'][b.tint % 5]); const L = LAND;
  box(L.cathedral, L.cathedral.w, L.cathedral.d, '#a5583c', '#e8d6b4'); box(L.tower, L.tower.w, L.tower.w, '#8e4a34', '#e8d6b4'); box(L.mosque, L.mosque.w, L.mosque.d, '#efe6d3', '#b39a70'); box(L.mariam, L.mariam.w, L.mariam.d, '#a88a72', '#5a4030'); for (const t of L.gates) box(t, 5, 5, '#b98a4e'); box(L.opera, L.opera.w, L.opera.d, '#e4c58e'); box(L.cinema, L.cinema.w, L.cinema.d, '#a8412c', '#f0d9a8'); box(L.hall, L.hall.w, L.hall.d, '#dcb27a'); box(L.station, L.station.w, L.station.d, '#aebfa8'); box(L.tagliero, L.tagliero.w + L.tagliero.wing * 2, 4.6, '#e9dfc8', '#b5503a'); box(L.tagliero, L.tagliero.w, L.tagliero.d, '#e9dfc8', '#b5503a');
  const disc = (x: number, z: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); }; disc(L.mosque.x, L.mosque.z, 4.6, '#cfd8d0'); disc(L.minaret.x, L.minaret.z, 2.2, '#fff6e2'); disc(L.fountain.x, L.fountain.z, L.fountain.r, '#cfc0a8'); disc(L.fountain.x, L.fountain.z, L.fountain.r - 0.6, '#5f9aa0');
  for (let i = 0; i < STEPS.n; i++) { g.fillStyle = i % 2 ? '#d8c9ae' : '#c2ae90'; g.fillRect(STEPS.x + i * STEPS.deep, -STEPS.half, STEPS.deep, STEPS.half * 2); } for (const b of BUSES) box(b, 2.5, 9, '#c0392b'); if (!detail) return;
  for (const s of [...MARKET_STALLS, ...CITY_COUNTERS.slice(0, 2)]) for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#efe4cc' : '#b3372a'; g.fillRect(s.x - 1.8 + i * 0.6, s.z - 1.2, 0.6, 2.4); } if (open?.room === 'shop' && shop) { if (shop.trade === 'cafe') for (const [r, f] of CAFE_TABLES.slice(0, shop.shelves + 1)) { const p = within(open, r, f); disc(p.x, p.z, 0.45, '#efe6d2'); } else for (const k of RACKS) if (shop.shelves >= k[5]) box({ ...within(open, k[0], k[1]), rot: open.rot }, k[2] * 2, k[3] * 2, '#8a5f3a'); } if (open?.room === 'home') { const flat = (p: readonly [number, number, number, number, number], c: string) => box({ ...within(open, p[0], p[1]), rot: open.rot }, p[2] * 2, p[3] * 2, c); flat([0, (BACK + open.d / 2) / 2, open.w / 2, (open.d / 2 - BACK) / 2, 0], '#b08558'); flat(PIECES.bed, '#efe6d2'); flat(PIECES.chest, '#8a5f3a'); flat(PIECES.table, '#8a5f3a'); if (room === 'small') flat([SIDE, 2, 0.1, 3.7, 0], '#dcc7a4'); else { flat(MORE.stove, '#c9b68c'); flat(MORE.dining, '#8a5f3a'); flat(MORE.seat, room === 'flat' ? '#3f5d56' : '#8a5f3a'); } } for (const c of CITY_COUNTERS.slice(2)) if (open) box(c, 3.2, 0.8, '#7a4a30'); for (const t of TABLES) if (t.out || open) disc(t.x, t.z, 0.42, '#efe7d6'); for (const b of CITY_BENCHES) box(b, 1.7, 0.5, '#8a5a36'); for (const l of LAMPS) disc(l.x, l.z, 0.14, '#2f3a38');
}
export function drawPalms(g: CanvasRenderingContext2D) { for (const p of PALMS) { g.fillStyle = '#6f8f3e'; for (let i = 0; i < 9; i++) { g.save(); g.translate(p.x, p.z); g.rotate(i * 0.698 + p.x); g.beginPath(); g.ellipse(0, 1.2, 0.32, 1.35, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#8a6a44'; g.beginPath(); g.arc(p.x, p.z, 0.3, 0, 7); g.fill(); } }
export function drawVillage(g: CanvasRenderingContext2D, detail: boolean, open?: House) {
  g.strokeStyle = '#8f7c69'; g.lineWidth = detail ? 0.56 : 1.2; g.lineCap = 'round'; g.beginPath(); for (const w of WALLS) { g.moveTo(...w.a); g.lineTo(...w.b); } g.stroke();
  if (!detail) for (const p of PLOTS) { g.fillStyle = '#6e4a30'; g.fillRect(p.x - PLOT / 2, p.z - PLOT / 2, PLOT, PLOT); }
  for (const h of HOUSES) if (h !== open) drawHouse(g, h, detail);
  g.save(); g.translate(VILLAGE_BUS.x, VILLAGE_BUS.z); g.rotate(-VILLAGE_BUS.rot); g.fillStyle = '#c0392b'; g.fillRect(-1.25, -4.5, 2.5, 9); g.fillStyle = '#f1e6cf'; g.fillRect(-1, -4, 2, 8); g.restore();
  for (const s of STALLS) { g.save(); g.translate(s.x, s.z); g.rotate(-s.rot); for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#efe4cc' : s.awning; g.fillRect(-1.7 + i * 0.486, -1.4, 0.49, 2.5); } g.restore(); }
}
/** A town from above: houses, landmarks, stalls, the bus and the signs. */
export function drawTown(g: CanvasRenderingContext2D, t: Town, detail: boolean) {
  const box = (o: { x: number; z: number; rot?: number }, w: number, d: number, c: string, edge = '#7a6248') => { g.save(); g.translate(o.x, o.z); g.rotate(-(o.rot ?? 0)); if (detail) { g.fillStyle = 'rgba(30,16,8,.3)'; g.fillRect(-w / 2 + 0.5, -d / 2 + 0.6, w + 0.4, d + 0.4); } g.fillStyle = c; g.fillRect(-w / 2, -d / 2, w, d); if (detail) { g.strokeStyle = edge; g.lineWidth = 0.16; g.strokeRect(-w / 2, -d / 2, w, d); } g.restore(); }, disc = (x: number, z: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); };
  for (const h of t.houses) { if (h.kind === 'hut') { disc(h.x, h.z, h.w / 2 + 0.5, '#c9a14e'); if (detail) disc(h.x, h.z, 0.6, '#8a6a38'); } else box(h, h.w, h.d, h.kind === 'hidmo' ? '#a8896c' : h.kind === 'arcade' ? '#efe6d3' : ['#d8c39a', '#c99b66', '#d6cab2', '#bf8264', '#cfad84'][h.tint % 5]); }
  const cx = t.cx; for (const m of t.def.marks) { const x = cx + m.u, s = m.s ?? 1; switch (m.kind) { case 'mosque': box({ x, z: m.z }, 16 * s, 12 * s, m.color ?? '#efe6d3', '#b39a70'); disc(x, m.z, 4.3 * s, '#cfd8d0'); disc(x + 9.5 * s, m.z - 3 * s, 1.4 * s, '#fff6e2'); break; case 'church': box({ x, z: m.z }, 9 * s, 14 * s, m.color ?? '#a8886a', '#5a4030'); break; case 'fort': box({ x, z: m.z }, 14 * s, 14 * s, '#a8886a', '#5a4030'); for (const [a, b] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) disc(x + a * s, m.z + b * s, 2 * s, '#8f7358'); break; case 'baobab': disc(x, m.z, 5.2 * s, '#7c8f48'); disc(x, m.z, 2 * s, '#8f7e6c'); break; case 'station': box({ x, z: m.z }, 24 * s, 7 * s, '#e0c590', '#a4552f'); box({ x, z: m.z + 6 * s }, 25 * s, 5 * s, '#a4552f'); break; case 'palace': box({ x, z: m.z }, 26 * s, 15 * s, '#ebdfc4', '#a89684'); break; case 'bank': box({ x, z: m.z }, 20 * s, 14 * s, '#9c9286', '#6b6258'); break; case 'port': box({ x, z: m.z }, 30, 80, '#aaa296', '#6b6258'); break; case 'salt': for (let i = 0; i < 8; i++) box({ x: x + ((i % 4) - 1.5) * 15.5, z: m.z + (Math.floor(i / 4) - 0.5) * 11 }, 13, 9, '#f2efe6', '#bdb8aa'); break; case 'rows': for (let i = 0; i < Math.floor((m.keep[1] * 2) / 2.2); i++) box({ x, z: m.z - m.keep[1] + 1.5 + i * 2.2 }, m.keep[0] * 2 - 4, 0.8, i % 2 ? (m.color ?? '#5f7f3a') : '#4f6e32', 'rgba(0,0,0,0)'); break; case 'camels': for (let i = 0; i < 4; i++) box({ x: x - 6 + i * 4.2, z: m.z + ((i % 2) - 0.5) * 6, rot: i * 1.9 }, 0.8, 2.1, '#b99569'); break; case 'well': disc(x, m.z, 1.3, '#a8967e'); disc(x, m.z, 0.9, '#356a6c'); break; case 'shade': disc(x, m.z, 4, '#7f8f49'); break; } }
  for (const s of t.stalls) { g.save(); g.translate(s.x, s.z); g.rotate(-s.rot); for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#efe4cc' : ['#b3372a', '#2f6f69', '#d8a23a', '#54708c'][s.seed % 4]; g.fillRect(-1.5 + i * 0.43, -0.9, 0.44, 1.8); } g.restore(); }
  box(t.counter, 3.2, 0.8, '#9a6e44'); g.save(); g.translate(t.bus.x, t.bus.z); g.rotate(-t.bus.rot); g.fillStyle = '#c0392b'; g.fillRect(-1.25, -4.5, 2.5, 9); g.fillStyle = '#f1e6cf'; g.fillRect(-1, -4, 2, 8); g.restore();
  if (detail) for (const s of t.def.signs) { disc(cx + s.u, s.z, 0.5, '#2b2522'); disc(cx + s.u, s.z, 0.32, '#f2b632'); }
}
export function drawTownTrees(g: CanvasRenderingContext2D, t: Town) { for (const p of t.trees) { g.fillStyle = t.def.tree === 'palm' || t.def.tree === 'doum' ? '#6f8f3e' : '#7f8f49'; for (let i = 0; i < (t.def.tree === 'palm' || t.def.tree === 'doum' ? 9 : 5); i++) { g.save(); g.translate(p.x, p.z); g.rotate(i * 0.698 + p.x); g.beginPath(); g.ellipse(0, 1.2, 0.32, 1.35, 0, 0, 7); g.fill(); g.restore(); } } }
