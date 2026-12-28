/** Turns touch, mouse and keyboard into one simple description of what the player wants. */
import { clamp } from '../core/math';
import { actionFor, type Action, type Bindings } from './bindings';

export class Input {
  /** Stick, -1 to 1. Set by the on-screen joystick. */
  stick = { x: 0, y: 0 };
  sprint = false;
  private held = new Set<string>(); private runTime = 0; private jumpWish = false; private useWish = false; private menuWish = false; private careWish = false; private lookX = 0; private lookY = 0; private zoomBy = 0; private pointers = new Map<number, [number, number]>(); private taps: [number, number][] = []; private press = new Map<number, { x: number; y: number; t: number; far: boolean }>(); private off: (() => void)[] = [];
  enabled = false;
  constructor(private el: HTMLElement, private keys: () => Bindings) {
    const on = <K extends keyof WindowEventMap>(t: Window | HTMLElement, n: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => { t.addEventListener(n, f as EventListener, o); this.off.push(() => t.removeEventListener(n, f as EventListener)); };
    on(window, 'keydown', (e) => {
      const a = actionFor(this.keys(), e.code); if (!a || (e.target as HTMLElement)?.closest?.('input,select')) return;
      if (a === 'menu') { if (!e.repeat) this.menuWish = true; return; }
      if (!this.enabled) return; e.preventDefault(); if (e.repeat) return; this.held.add(e.code); if (a === 'jump') this.jumpWish = true; if (a === 'interact') this.useWish = true; if (a === 'care') this.careWish = true;
    });
    on(window, 'keyup', (e) => this.held.delete(e.code)); on(window, 'blur', () => this.clear());
    on(el, 'pointerdown', (e) => { if (!this.enabled) return; this.pointers.set(e.pointerId, [e.clientX, e.clientY]); this.press.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), far: this.pointers.size > 1 }); try { el.setPointerCapture(e.pointerId); } catch { /* Pointer already gone. */ } });
    on(el, 'pointermove', (e) => {
      const p = this.pointers.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      const q = this.press.get(e.pointerId); if (q && Math.hypot(e.clientX - q.x, e.clientY - q.y) > 12) q.far = true; if (this.pointers.size === 1 && q?.far) { this.lookX += dx; this.lookY += dy; }
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) on(el, n, (e) => { const q = this.press.get(e.pointerId); this.press.delete(e.pointerId); if (n === 'pointerup' && q && !q.far && this.enabled && performance.now() - q.t < 400) { const r = el.getBoundingClientRect(); this.taps.push([q.x - r.left, q.y - r.top]); } this.pointers.delete(e.pointerId); });
    on(el, 'wheel', (e) => { if (!this.enabled) return; e.preventDefault(); this.zoomBy += Math.sign(e.deltaY) * 0.45; }, { passive: false }); on(el, 'contextmenu', (e) => e.preventDefault());
  }
  private down(a: Action) { for (const c of this.held) if (actionFor(this.keys(), c) === a) return true; return false; }
  jump() { this.jumpWish = true; }
  care() { this.careWish = true; }
  use() { this.useWish = true; }
  clear() { this.held.clear(); this.pointers.clear(); this.stick = { x: 0, y: 0 }; this.sprint = false; this.jumpWish = this.useWish = this.careWish = false; this.lookX = this.lookY = this.zoomBy = 0; this.taps = []; this.press.clear(); }
  read(dt: number) {
    const kx = (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0), ky = (this.down('forward') ? 1 : 0) - (this.down('back') ? 1 : 0), key = kx || ky;
    let x = clamp(this.stick.x + kx, -1, 1), y = clamp(this.stick.y + ky, -1, 1); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const shift = this.down('run'); this.runTime = shift && key ? this.runTime + dt : 0;
    // Hold run for a moment and it becomes a sprint. On touch, a full push runs.
    return { x, y, run: shift || (!key && l > 0.82) || this.sprint, sprint: this.sprint || this.runTime > 1.4 };
  }
  takeJump() { const v = this.jumpWish; this.jumpWish = false; return v; }
  takeUse() { const v = this.useWish; this.useWish = false; return v; }
  takeCare() { const v = this.careWish; this.careWish = false; return v; }
  takeMenu() { const v = this.menuWish; this.menuWish = false; return v; }
  /** A short tap on the world (not a drag), in pixels from the corner of the game. */
  /** A tap that landed on the joystick area (which covers the world). */
  tapScreen(cx: number, cy: number) { if (!this.enabled) return; const r = this.el.getBoundingClientRect(); this.taps.push([cx - r.left, cy - r.top]); }
  takeTap() { return this.taps.shift() ?? null; }
  /** Zoom by the + and - buttons. */
  zoomStep(n: number) { this.zoomBy += n; }
  takeLook() { const v = [this.lookX, this.lookY, this.zoomBy] as const; this.lookX = this.lookY = this.zoomBy = 0; return v; }
  dispose() { for (const f of this.off) f(); }
}
