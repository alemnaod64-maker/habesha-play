import { useEffect, useRef } from 'react';
/** A canvas that fills its box at the right sharpness and redraws every frame. */
export function useCanvas(draw: (g: CanvasRenderingContext2D, w: number, h: number, dt: number, t: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null), fn = useRef(draw); fn.current = draw;
  useEffect(() => {
    let id = 0, last = 0; const go = (now: number) => { id = requestAnimationFrame(go); const c = ref.current; if (!c) return; const w = c.clientWidth, h = c.clientHeight, r = Math.min(2, devicePixelRatio); if (!w || !h) return; if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } const g = c.getContext('2d')!; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; fn.current(g, w, h, dt, now / 1000); };
    id = requestAnimationFrame(go); return () => cancelAnimationFrame(id);
  }, []);
  return ref;
}
export const rounded = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
/** Wood with a soft grain, drawn once and reused. */
const woods = new Map<string, HTMLCanvasElement>();
export function wood(color: string, dark: string) {
  const k = color + dark; let c = woods.get(k); if (c) return c; c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d')!; g.fillStyle = color; g.fillRect(0, 0, 512, 256); g.strokeStyle = dark; let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.05 + r() * 0.16; g.lineWidth = 0.6 + r() * 2.4; const y = r() * 256, a = r() * 9; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(150, y + a, 330, y - a, 512, y + a * 0.6); g.stroke(); } woods.set(k, c); return c;
}
