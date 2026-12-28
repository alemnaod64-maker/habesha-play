import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { C } from '../i18n/cars';
import type { Game, Snapshot } from '../game';
import { W } from '../games/text';
import { say } from '../village/dialogue';
import { keyName } from '../input/bindings';
import { GroundTiles, drawCity, drawTown, drawTownTrees, drawVillage } from '../render/tiles2d';
import { areaOf, town as townOf } from '../towns/kit';
import { FIELD } from '../world/layout';
import { PLACES } from '../world/registry';
import { Task } from './Work';
import type { T } from './App';

export function Hud({ game, s, t }: { game: Game; s: Snapshot; t: T }) {
  const k = s.settings, play = s.phase === 'play';
  return <div className={`hud ${k.leftHand ? 'lefty' : ''} ${s.football ? 'match' : ''}`} style={{ '--k': k.buttonSize } as React.CSSProperties} inert={!play || !!s.football?.over}>
    <div className="corner"><MiniMap game={game} label={t('map')} /><div className="where"><b>{game.placeName(s.placeId)}</b><span>{s.clock}</span>{s.purse.me && <span className="coins"><i />{s.purse.me.coins}</span>}{s.marker && <Way game={game} id={s.marker} />}</div></div>
    <Task game={game} s={s} />
    <button className="menuB" onClick={() => game.pause()} aria-label={t('menu')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg></button>
    {k.showFps && s.stats && <output className="perf">{s.fps} fps · {s.quality} · {s.stats.calls} calls · {(s.stats.triangles / 1000).toFixed(0)}k tris · {s.stats.chunks} squares</output>}
    <div className={`stamina ${s.stamina > 0.98 ? 'full' : ''} ${s.tired ? 'tired' : ''}`} role="meter" aria-label={t('stamina')} aria-valuenow={Math.round(s.stamina * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${s.stamina * 100}%` }} /></div>
    <Stick game={game} />
    <div className="zoomB"><button onClick={() => game.zoomStep(-1)} aria-label={say(C.zoomIn, k.lang)}>+</button><button onClick={() => game.zoomStep(1)} aria-label={say(C.zoomOut, k.lang)}>−</button></div>
    <div className="acts">
      {s.care && <button className="careB" onClick={() => game.input.care()}><span>{t('care')}{!s.riding && <small>{game.animal(s.care).who.name[k.lang === 'en' ? 0 : k.lang === 'ti' ? 1 : 2]}</small>}</span><kbd>{keyName(k.keys.care)}</kbd></button>}
      {s.action && <button className="use" onClick={() => game.input.use()}><span>{t(s.action.key)}{s.action.name && <small>{s.action.name}</small>}</span><kbd>{keyName(k.keys.interact)}</kbd></button>}
      {s.action?.key === 'exitCar' ? <Press className="jump brake" label={say(C.brake, k.lang)} down={() => (game.input.sprint = true)} up={() => (game.input.sprint = false)}><path d="M6 6h12v12H6z" /></Press> : <><Press className={`sprint ${s.sprinting ? 'on' : ''}`} label={t(s.riding ? 'gallop' : 'sprint')} down={() => (game.input.sprint = true)} up={() => (game.input.sprint = false)}><path d="M5 6l6 6-6 6M12 6l6 6-6 6" /></Press>
      {s.football ? <><Press className="pass" label={`${say(W.pass, k.lang)}`} down={() => game.input.use()}><path d="M4 12h13M12 6l6 6-6 6" /></Press><Press className="jump shoot" label={say(W.shoot, k.lang)} down={() => game.input.jump()}><path d="M12 4a8 8 0 100 16 8 8 0 000-16M9 9l6 6M15 9l-6 6" /></Press><p className="matchKeys"><kbd>{keyName(k.keys.jump)}</kbd>{say(W.shoot, k.lang)}<kbd>{keyName(k.keys.interact)}</kbd>{say(W.pass, k.lang)}</p></> : <Press className="jump" label={t('jump')} down={() => game.input.jump()}><path d="M12 19V6M6 12l6-6 6 6" /></Press>}</>}
    </div>
  </div>;
}
function Way({ game, id }: { game: Game; id: string }) {
  const [m, set] = useState(() => Math.round(game.distance())); useEffect(() => { const i = setInterval(() => set(Math.round(game.distance())), 250); return () => clearInterval(i); }, [game, id]);
  return <span className="way">{game.placeName(id)} · {m} m</span>;
}
function Press({ className, label, down, up, children }: { className: string; label: string; down(): void; up?(): void; children: React.ReactNode }) {
  return <button className={`touch ${className}`} onPointerDown={(e) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* Pointer already gone. */ } down(); }} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onContextMenu={(e) => e.preventDefault()}><svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg><span>{label}</span></button>;
}
function Stick({ game }: { game: Game }) {
  const zone = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null), id = useRef<number | null>(null), mid = useRef([0, 0]), went = useRef({ t: 0, far: false });
  const move = (e: PointerEvent) => { if (e.pointerId !== id.current) return; const r = ring.current!.offsetWidth / 2, dx = e.clientX - mid.current[0], dy = e.clientY - mid.current[1], l = Math.hypot(dx, dy), f = l > r ? r / l : 1; knob.current!.style.transform = `translate(${dx * f}px,${dy * f}px)`; if (l > 12) went.current.far = true; const v = Math.min(1, l / r); game.input.stick = v < 0.12 ? { x: 0, y: 0 } : { x: (dx * f) / r, y: (-dy * f) / r }; };
  const end = (e: PointerEvent) => { if (e.pointerId !== id.current) return; id.current = null; if (e.type === 'pointerup' && !went.current.far && performance.now() - went.current.t < 400) game.input.tapScreen(mid.current[0], mid.current[1]); game.input.stick = { x: 0, y: 0 }; knob.current!.style.transform = ''; ring.current!.style.cssText = ''; };
  // The stick appears wherever the thumb lands in its half of the screen.
  const start = (e: PointerEvent) => { if (id.current !== null) return; e.preventDefault(); id.current = e.pointerId; try { zone.current!.setPointerCapture(e.pointerId); } catch { /* Pointer already gone. */ } const b = zone.current!.getBoundingClientRect(), r = ring.current!; r.style.left = `${e.clientX - b.left - r.offsetWidth / 2}px`; r.style.top = `${e.clientY - b.top - r.offsetHeight / 2}px`; r.style.bottom = r.style.right = 'auto'; mid.current = [e.clientX, e.clientY]; went.current = { t: performance.now(), far: false }; move(e); };
  return <div className="zone" ref={zone} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onContextMenu={(e) => e.preventDefault()}><div className="ring" ref={ring}><div className="knob" ref={knob} /></div></div>;
}
const tiles = new GroundTiles(40, 60);
function MiniMap({ game, label }: { game: Game; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!, n = c.width, scale = n / 130;
    const draw = () => {
      const p = game.player, found = game.snapshot.discovered; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#5c432e'; g.fillRect(0, 0, n, n);
      // North is up. North is -z in the world.
      g.translate(n / 2, n / 2); g.scale(scale, scale); g.translate(-p.x, -p.z); tiles.draw(g, p.x, p.z, 68); if (game.inTown) { drawTown(g, townOf(game.area as never), false); drawTownTrees(g, townOf(game.area as never)); } else if (game.inCity) drawCity(g, false); else { drawVillage(g, false); g.fillStyle = '#587536'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); }
      for (const l of PLACES) if (l.kind === 'location' && l.at && areaOf(l.at.x) === game.area) { const d = Math.hypot(l.at.x - p.x, l.at.z - p.z), e = d > 58 ? 58 / d : 1, x = p.x + (l.at.x - p.x) * e, z = p.z + (l.at.z - p.z) * e; g.beginPath(); g.arc(x, z, e < 1 ? 3 : 4, 0, 7); g.fillStyle = found.includes(l.id) ? '#ffffff' : '#8cc4ff'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#0b2a66'; g.stroke(); }
      const m = game.snapshot.marker, ms = m ? game.spot(m) : null; if (ms) { const d = Math.hypot(ms.x - p.x, ms.z - p.z), e = d > 54 ? 54 / d : 1; g.beginPath(); g.arc(p.x + (ms.x - p.x) * e, p.z + (ms.z - p.z) * e, 6, 0, 7); g.lineWidth = 3; g.strokeStyle = '#d5301f'; g.stroke(); }
      for (const v of game.villagers) if (!v.hidden && Math.hypot(v.x - p.x, v.z - p.z) < 60) { g.beginPath(); g.arc(v.x, v.z, 1.9, 0, 7); g.fillStyle = '#bfe0ea'; g.fill(); }
      for (const c of game.cars) if (Math.hypot(c.x - p.x, c.z - p.z) < 60) { g.save(); g.translate(c.x, c.z); g.rotate(-c.h); g.fillStyle = c.tint; g.fillRect(-1.2, -2.6, 2.4, 5.2); g.restore(); }
      for (const a of game.animals) if (a !== game.riding && Math.hypot(a.x - p.x, a.z - p.z) < 60) { g.beginPath(); g.arc(a.x, a.z, 2.3, 0, 7); g.fillStyle = a.who.coat.body; g.fill(); g.lineWidth = 0.9; g.strokeStyle = '#ffffff'; g.stroke(); }
      if (game.match) for (const q of game.match.men) if (!q.me) { g.beginPath(); g.arc(FIELD.x + q.x, FIELD.z + q.z, 1.8, 0, 7); g.fillStyle = q.team ? '#e2503f' : '#5aa0d6'; g.fill(); } if (game.match) { g.beginPath(); g.arc(FIELD.x + game.match.ball.x, FIELD.z + game.match.ball.z, 1.5, 0, 7); g.fillStyle = '#fff'; g.fill(); }
      g.translate(p.x, p.z); g.rotate(-game.yaw); g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 32, Math.PI / 2 - 0.5, Math.PI / 2 + 0.5); g.fill(); g.rotate(game.yaw - p.h); g.fillStyle = '#1463e6'; g.strokeStyle = '#ffffff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 8); g.lineTo(5.4, -6); g.lineTo(0, -3); g.lineTo(-5.4, -6); g.closePath(); g.fill(); g.stroke();
    };
    draw(); const id = setInterval(draw, 100); return () => clearInterval(id);
  }, [game]);
  return <canvas ref={ref} className="mini" width={240} height={240} role="img" aria-label={label} />;
}
