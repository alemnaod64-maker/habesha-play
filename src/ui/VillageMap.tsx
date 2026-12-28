import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Game, Snapshot } from '../game';
import { GroundTiles, drawCity, drawPalms, drawVillage } from '../render/tiles2d';
import { markName, markSpot } from '../village/marks';
import { CX, isCity } from '../city/plan';
import { say } from '../village/dialogue';
import { PLACES } from '../world/registry';
import type { T } from './App';
import { T as TT } from '../i18n/towns';

const tiles = new GroundTiles(72, 90), HOUSES = ['farm', 'coffee', 'store', 'home', 'workshop'], ALL = PLACES.filter((p) => p.kind === 'location'), VILLAGE = ALL.filter((p) => !isCity(p.at!.x)).map((p) => p.id), CITY = ALL.filter((p) => isCity(p.at!.x)).map((p) => p.id);
/** The whole village on one map: drag to move, pinch or use the buttons to zoom, tap a place to mark it. */
export function VillageMap({ game, s, t }: { game: Game; s: Snapshot; t: T }) {
  if (game.inTown) return <p>{t('mapHelp')} — {game.placeName(game.area)}: {say(TT.mapTown, s.settings.lang)}</p>;
  const [city, setCity] = useState(game.inCity), mid = city ? CX + 18 : 0, LOCS = city ? CITY : VILLAGE, OPEN = city ? CITY : HOUSES, start = (c: boolean) => (c === game.inCity ? { x: (c ? CX + 18 : 0) + (game.player.x - (c ? CX : 0)) * 0.6 + (c ? 0 : 8), z: game.player.z * 0.6 + (c ? -8 : 10), k: 0 } : { x: c ? CX + 18 : 8, z: 0, k: 0 }), ref = useRef<HTMLCanvasElement>(null), view = useRef(start(city)), drag = useRef(new Map<number, [number, number]>()), moved = useRef(0), [, again] = useState(0), l = s.settings.lang, known = city ? CITY : [...HOUSES, ...LOCS];
  const paint = () => {
    const c = ref.current; if (!c) return; const w = c.clientWidth, h = c.clientHeight, r = Math.min(2, devicePixelRatio), g = c.getContext('2d')!, v = view.current; if (!w) return; if (!v.k) v.k = Math.max(w / 210, 1.7); if (c.width !== Math.round(w * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
    v.x = Math.max(mid - 290, Math.min(mid + 290, v.x)); v.z = Math.max(-230, Math.min(230, v.z)); const sx = (x: number) => w / 2 + (x - v.x) * v.k, sz = (z: number) => h / 2 + (z - v.z) * v.k;
    g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = '#5c432e'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.scale(v.k, v.k); g.translate(-v.x, -v.z); const done = tiles.draw(g, v.x, v.z, Math.hypot(w, h) / v.k / 2, 2); if (city) { drawCity(g, v.k > 3); if (v.k > 2.2) drawPalms(g); } else { drawVillage(g, v.k > 3); g.fillStyle = '#587536'; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); }
    g.setTransform(r, 0, 0, r, 0, 0); g.textAlign = 'center'; g.lineJoin = 'round';
    const boxes: number[][] = [], label = (text: string, x: number, y: number, size: number, bold: boolean) => { g.font = `${bold ? 800 : 500} ${size}px "Noto Sans Ethiopic",system-ui,sans-serif`; const m = g.measureText(text).width / 2; for (const dy of [-13, size + 12]) { const b = [x - m, y + dy - size, x + m, y + dy + 3]; if (boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue; boxes.push(b); g.lineWidth = 4; g.strokeStyle = 'rgba(11,42,102,.92)'; g.strokeText(text, x, y + dy); g.fillStyle = '#ffffff'; g.fillText(text, x, y + dy); return; } };
    for (const id of known) { const p = markSpot(id)!, found = (!city && HOUSES.includes(id)) || s.discovered.includes(id), x = sx(p.x), y = sz(p.z), on = s.marker === id; g.beginPath(); g.arc(x, y, on ? 9 : 6, 0, 7); g.fillStyle = on ? '#d5301f' : found ? '#ffffff' : '#8cc4ff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#0b2a66'; g.stroke(); boxes.push([x - 9, y - 9, x + 9, y + 9]); }
    for (const id of [...(s.marker ? [s.marker] : []), ...LOCS, ...OPEN.filter(() => v.k > 2.4)]) if (known.includes(id) && (id === s.marker || OPEN.includes(id) || s.discovered.includes(id))) { const p = markSpot(id)!; label(say(markName(id), l), sx(p.x), sz(p.z), 14, LOCS.includes(id)); }
    if (city === game.inCity) for (const q of game.villagers) if (!q.hidden && s.met.includes(q.who.id as string)) { g.beginPath(); g.arc(sx(q.x), sz(q.z), 3.6, 0, 7); g.fillStyle = '#bfe0ea'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = '#0b2a66'; g.stroke(); }
    if (!city) for (const a of game.animals) if (a !== game.riding) { g.beginPath(); g.arc(sx(a.x), sz(a.z), 4.4, 0, 7); g.fillStyle = a.who.coat.body; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#ffffff'; g.stroke(); }
    if (city !== game.inCity) return done; const p = game.player; g.translate(sx(p.x), sz(p.z)); g.rotate(-p.h); g.beginPath(); g.moveTo(0, 13); g.lineTo(9, -9); g.lineTo(0, -4); g.lineTo(-9, -9); g.closePath(); g.fillStyle = '#1463e6'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = '#ffffff'; g.stroke();
    return done;
  };
  useEffect(() => { let id = 0; const go = () => { if (paint() === false) id = window.setTimeout(go, 16); }; go(); const ro = new ResizeObserver(go); ro.observe(ref.current!); return () => { clearTimeout(id); ro.disconnect(); }; });
  const zoom = (f: number) => { const v = view.current; v.k = Math.max(0.9, Math.min(9, v.k * f)); again((n) => n + 1); }, spread = () => { const [a, b] = [...drag.current.values()]; return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0; };
  const down = (e: PointerEvent) => { drag.current.set(e.pointerId, [e.clientX, e.clientY]); if (drag.current.size === 1) moved.current = 0; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* Pointer already gone. */ } };
  const move = (e: PointerEvent) => { const o = drag.current.get(e.pointerId); if (!o) return; const v = view.current, was = spread(); drag.current.set(e.pointerId, [e.clientX, e.clientY]); if (drag.current.size > 1) { const n = spread(); moved.current = 99; if (was) zoom(n / was); return; } moved.current += Math.hypot(e.clientX - o[0], e.clientY - o[1]); v.x -= (e.clientX - o[0]) / v.k; v.z -= (e.clientY - o[1]) / v.k; again((n) => n + 1); };
  const up = (e: PointerEvent) => {
    if (!drag.current.delete(e.pointerId) || e.type !== 'pointerup' || moved.current > 8 || drag.current.size) return; const b = ref.current!.getBoundingClientRect(), v = view.current, x = v.x + (e.clientX - b.left - b.width / 2) / v.k, z = v.z + (e.clientY - b.top - b.height / 2) / v.k; let best: string | null = null, d = 26 / v.k;
    for (const id of known) { const p = markSpot(id)!, k = Math.hypot(p.x - x, p.z - z); if (k < d) { d = k; best = id; } } if (best) game.mark(best === s.marker ? null : best);
  };
  return <div className="mapBox">
    <div className="mapView"><canvas ref={ref} role="img" aria-label={t('map')} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onWheel={(e) => zoom(e.deltaY < 0 ? 1.15 : 0.87)} /><div className="zoom"><button aria-label={t('zoomIn')} onClick={() => zoom(1.4)}><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg></button><button aria-label={t('zoomOut')} onClick={() => zoom(0.71)}><svg viewBox="0 0 24 24"><path d="M5 12h14" /></svg></button></div></div>
    <div className="pair">{([false, true] as const).map((c) => <button key={String(c)} aria-pressed={city === c} onClick={() => { view.current = start(c); setCity(c); }}>{game.placeName(c ? 'asmara' : 'adi-felema')}</button>)}</div>
    <p>{t('mapHelp')}</p>
    <div className="chips">{known.map((id) => { const ok = city || HOUSES.includes(id) || s.discovered.includes(id); return <button key={id} aria-pressed={s.marker === id} onClick={() => game.mark(s.marker === id ? null : id)}>{ok ? say(markName(id), l) : t('unknown')}</button>; })}</div>
  </div>;
}
