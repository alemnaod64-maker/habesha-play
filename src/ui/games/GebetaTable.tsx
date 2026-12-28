import { useEffect, useRef, useState } from 'react';
import { hash2, rng } from '../../core/math';
import { chooseHole, holesOf, newGebeta, result, sow, type Gebeta, type Step } from '../../games/gebeta';
import type { TableProps } from './BoardScreen';
import { rounded, useCanvas, wood } from './canvas';

const SEEDS = ['#ead9ae', '#c4823f', '#8c4a2a', '#d9b45f', '#b0603a'];
/** Column and row of a hole on screen. The top row runs back, so sowing goes round anticlockwise. */
const spot = (h: number) => (h < 6 ? [h, 1] : [11 - h, 0]);
export function GebetaTable({ game, level, w, rival, done }: TableProps) {
  const seed = useRef((Date.now() * 7) >>> 0), r = useRef(rng(seed.current)), state = useRef<Gebeta>(newGebeta(0)), show = useRef({ holes: Array(12).fill(4) as number[], store: [0, 0] as [number, number], at: -1, flash: Array(12).fill(0) as number[], hand: 0 }), queue = useRef<Step[]>([]), after = useRef<(() => void) | null>(null), clock = useRef(0), log = useRef(''), [, redraw] = useState(0), [hint, setHint] = useState(-1), [busy, setBusy] = useState(false), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const play = (h: number) => {
    const { next, steps } = sow(state.current, h); log.current += h.toString(12); setBusy(true); setHint(-1); queue.current = steps; clock.current = 0; state.current = next;
    after.current = () => { setBusy(false); redraw((n) => n + 1); if (next.over) done({ game: 'gebeta', level, outcome: result(next), score: [...next.store], seed: seed.current, moves: log.current }); else if (next.turn === 1) setTimeout(() => { if (alive.current) play(chooseHole(state.current, level, r.current)); }, 700); };
  };
  const apply = (x: Step) => { const v = show.current; if (x.kind === 'lift') { v.hand = v.holes[x.hole]; v.holes[x.hole] = 0; v.at = x.hole; game.audio.tick(0.8); } else if (x.kind === 'drop') { v.holes[x.hole]++; v.hand--; v.at = x.hole; v.flash[x.hole] = 0.5; game.audio.tick(1); } else if (x.kind === 'take') { v.store[x.by] += v.holes[x.hole]; v.holes[x.hole] = 0; v.flash[x.hole] = 1.4; game.audio.notes(x.by ? 330 : 523, x.by ? 294 : 659); } else if (x.kind === 'rest') { if (x.by !== null) v.store[x.by] += v.holes.reduce((a, b) => a + b, 0); else v.holes.forEach((n, i) => { v.store[i < 6 ? 0 : 1] += n; }); v.holes.fill(0); v.at = -1; } };
  const mine = !busy && !state.current.over && state.current.turn === 0, legal = mine ? holesOf(state.current, 0) : [], v = show.current;
  const ref = useCanvas((g, W, H, dt) => {
    const q = queue.current; if (q.length) { clock.current -= dt; while (q.length && clock.current <= 0) { const x = q.shift()!; apply(x); clock.current += x.kind === 'take' ? 0.55 : x.kind === 'lift' ? 0.3 : q.length > 26 ? 0.075 : 0.16; } if (!q.length) { clock.current = 0; show.current.at = -1; show.current.hand = 0; const f = after.current; after.current = null; setTimeout(() => alive.current && f?.(), 260); } }
    g.save(); g.shadowColor = 'rgba(20,8,4,.6)'; g.shadowBlur = 18; g.shadowOffsetY = 8; rounded(g, 4, 4, W - 8, H - 12, H * 0.16); g.fillStyle = '#8f5a2f'; g.fill(); g.restore(); g.save(); rounded(g, 4, 4, W - 8, H - 12, H * 0.16); g.clip(); g.drawImage(wood('#a96f3c', '#4c2810'), 0, 0, W, H); g.restore(); g.strokeStyle = '#d9a05f'; g.lineWidth = 2; rounded(g, 9, 9, W - 18, H - 22, H * 0.14); g.stroke();
    const cw = (W - 24) / 6, ch = (H - 28) / 2, R = Math.min(cw, ch) * 0.43;
    for (let h = 0; h < 12; h++) {
      const [c, row] = spot(h), x = 12 + cw * (c + 0.5), y = 10 + ch * (row + 0.5), f = (v.flash[h] = Math.max(0, v.flash[h] - dt)), n = v.holes[h], k = g.createRadialGradient(x - R * 0.2, y - R * 0.35, R * 0.1, x, y, R); k.addColorStop(0, '#3a1d0d'); k.addColorStop(0.8, '#59301a'); k.addColorStop(1, '#7c4a26'); g.fillStyle = k; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
      if (legal.includes(h) || f > 0 || v.at === h || hint === h) { g.lineWidth = hint === h ? 5 : 3; g.strokeStyle = f > 0.5 ? '#ffd35a' : hint === h ? '#ffffff' : v.at === h ? '#fff3dc' : 'rgba(242,182,50,.85)'; g.beginPath(); g.arc(x, y, R + 2, 0, 7); g.stroke(); }
      const m = Math.min(n, 18), s = R * (n > 9 ? 0.17 : 0.21); for (let i = 0; i < m; i++) { const a = i * 2.4 + h, d = Math.sqrt((i + 0.35) / Math.max(m, 4)) * R * 0.68, px = x + Math.cos(a) * d + (hash2(h, i, 1) - 0.5) * 3, py = y + Math.sin(a) * d + (hash2(h, i, 2) - 0.5) * 3; g.fillStyle = 'rgba(15,6,2,.5)'; g.beginPath(); g.ellipse(px + 1.5, py + 2.5, s, s * 0.8, a, 0, 7); g.fill(); g.fillStyle = SEEDS[(h * 3 + i) % 5]; g.beginPath(); g.ellipse(px, py, s, s * 0.78, a, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(px - s * 0.3, py - s * 0.3, s * 0.3, s * 0.2, a, 0, 7); g.fill(); }
      if (n) { g.font = `800 ${Math.max(13, R * 0.4)}px "Noto Sans Ethiopic",system-ui`; g.textAlign = 'center'; const ty = row ? y + R + Math.max(11, R * 0.32) : y - R - 3; g.lineWidth = 3.5; g.strokeStyle = 'rgba(60,28,10,.9)'; g.strokeText(String(n), x, Math.min(H - 14, Math.max(17, ty))); g.fillStyle = '#fff3dc'; g.fillText(String(n), x, Math.min(H - 14, Math.max(17, ty))); }
    }
  });
  const bar = (p: 0 | 1, name: string) => <div className={`store ${(p === 0) === mine && !state.current.over ? 'on' : ''}`}><b>{name}</b><span>{v.store[p]}</span></div>;
  useEffect(() => { const id = setInterval(() => busy && redraw((n) => n + 1), 180); return () => clearInterval(id); }, [busy]);
  return <>{bar(1, rival)}<div className="woodBoard gebetaBoard"><canvas ref={ref} aria-hidden="true" /><div className="holes">{Array.from({ length: 12 }, (_, i) => { const h = i < 6 ? 11 - i : i - 6; return <button key={h} disabled={!legal.includes(h)} aria-label={`${h < 6 ? w('you') : rival} ${(h % 6) + 1}: ${v.holes[h]}`} data-hole={h} onClick={() => play(h)} />; })}</div></div>{bar(0, w('you'))}
    <p className="status" role="status">{state.current.over ? '' : mine ? w('yourTurn') : state.current.turn === 1 && !busy ? `${rival} ${w('theirTurn')}` : '\u00a0'}</p><button className="hint" disabled={!mine} onClick={() => setHint(chooseHole(state.current, 2, r.current))}>{w('hint')}</button></>;
}
