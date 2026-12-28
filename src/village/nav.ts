/** Path finding on a half-metre grid around the village. Built once from the same shapes the player bumps into. */
import { CX, EDGE } from '../city/plan';
import { buildChunk, chunkOf, placedNear } from '../world/chunks';
import { pushOut, reach, type Collider } from '../world/colliders';
import { height } from '../world/terrain';

const CELL = 0.5;
/** Area a grid covers: corner, cells, and one point that is certainly open. */
export interface Area { X0: number; Z0: number; W: number; H: number; open: readonly [number, number] }
export const VILLAGE_AREA: Area = { X0: -146, Z0: -95, W: 492, H: 470, open: [4, 19] }, CITY_AREA: Area = { X0: CX + EDGE.x0, Z0: EDGE.z0, W: 1112, H: 754, open: [CX + 30, 12] };
export class Nav {
  private blocked: Uint8Array; private g: Float64Array; private done: Uint32Array; private from: Int32Array; private seen: Uint32Array; private run = 0;
  /** `BODY` is half the width of whoever walks. Animals need more room than people. */
  constructor(BODY = 0.3, private area: Area = VILLAGE_AREA) {
    const { X0, Z0, W, H } = area, n = W * H; this.blocked = new Uint8Array(n); this.g = new Float64Array(n); this.done = new Uint32Array(n); this.from = new Int32Array(n); this.seen = new Uint32Array(n); const all: Collider[] = [...placedNear(X0 + 1)];
    for (let i = chunkOf(X0); i <= chunkOf(X0 + W * CELL); i++) for (let j = chunkOf(Z0); j <= chunkOf(Z0 + H * CELL); j++) all.push(...buildChunk(i, j).colliders);
    for (const c of all) {
      if (c.roof || (c.top - height(c.x, c.z) < 0.15)) continue;
      const r = reach(c) + BODY, a = this.cell(c.x - r), b = this.cell(c.x + r), d = this.row(c.z - r), e = this.row(c.z + r);
      for (let z = Math.max(0, d); z <= Math.min(H - 1, e); z++) for (let x = Math.max(0, a); x <= Math.min(W - 1, b); x++) if (pushOut(c, X0 + x * CELL, Z0 + z * CELL, BODY)) this.blocked[z * W + x] = 1;
    }
    this.closePockets(...area.open);
  }
  /** Closes pockets nobody can walk into, such as the gap behind a plough. */
  private closePockets(x: number, z: number) {
    const { W, H } = this.area;
    const start = this.row(z) * W + this.cell(x), ok = new Uint8Array(W * H), todo = [start]; ok[start] = 1;
    while (todo.length) { const n = todo.pop()!, i = n % W; for (const m of [i ? n - 1 : -1, i < W - 1 ? n + 1 : -1, n - W, n + W]) if (m >= 0 && m < W * H && !ok[m] && !this.blocked[m]) { ok[m] = 1; todo.push(m); } }
    for (let n = 0; n < ok.length; n++) if (!ok[n]) this.blocked[n] = 1;
  }
  private cell(x: number) { return Math.round((x - this.area.X0) / CELL); }
  private row(z: number) { return Math.round((z - this.area.Z0) / CELL); }
  free(x: number, z: number) { const { W, H } = this.area, i = this.cell(x), j = this.row(z); return i >= 0 && j >= 0 && i < W && j < H && !this.blocked[j * W + i]; }
  /** Nearest open cell. Seats and stalls stand inside or beside solid shapes. */
  private open(x: number, z: number) {
    const { X0, Z0, W, H } = this.area, i = this.cell(x), j = this.row(z); let best = -1, d = Infinity;
    for (let r = 0; r <= 6 && best < 0; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const p = i + a, q = j + b; if (Math.max(Math.abs(a), Math.abs(b)) !== r || p < 0 || q < 0 || p >= W || q >= H || this.blocked[q * W + p]) continue; const k = Math.hypot(X0 + p * CELL - x, Z0 + q * CELL - z); if (k < d) { d = k; best = q * W + p; } }
    return best;
  }
  /** True when a straight walk between two points touches nothing. */
  clear(ax: number, az: number, bx: number, bz: number) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2); for (let i = 1; i < n; i++) if (!this.free(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)) return false; return true; }
  path(ax: number, az: number, bx: number, bz: number): [number, number][] | null {
    const { X0, Z0, W, H } = this.area, s = this.open(ax, az), t = this.open(bx, bz); if (s < 0 || t < 0) return null;
    const { g, from, seen, blocked } = this, run = ++this.run, tx = t % W, tz = (t / W) | 0, heap: number[] = [], key: number[] = [], guess = (n: number) => { const dx = Math.abs((n % W) - tx), dz = Math.abs(((n / W) | 0) - tz); return (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)) * 1.05; };
    const push = (n: number, k: number) => { let i = heap.length; heap.push(n); key.push(k); while (i) { const p = (i - 1) >> 1; if (key[p] <= key[i]) break; swap(i, p); i = p; } }, swap = (a: number, b: number) => { const h = heap[a], k = key[a]; heap[a] = heap[b]; key[a] = key[b]; heap[b] = h; key[b] = k; };
    const pop = () => { const n = heap[0], l = heap.pop()!, k = key.pop()!; if (heap.length) { heap[0] = l; key[0] = k; let i = 0; for (;;) { const a = i * 2 + 1, b = a + 1; let m = i; if (a < heap.length && key[a] < key[m]) m = a; if (b < heap.length && key[b] < key[m]) m = b; if (m === i) break; swap(i, m); i = m; } } return n; };
    g[s] = 0; seen[s] = run; from[s] = -1; push(s, guess(s)); let found = false;
    while (heap.length) {
      const n = pop(); if (n === t) { found = true; break; } if (this.done[n] === run) continue; this.done[n] = run; const x = n % W, z = (n / W) | 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        if (!a && !b) continue; const p = x + a, q = z + b, m = q * W + p; if (p < 0 || q < 0 || p >= W || q >= H || blocked[m]) continue;
        if (a && b && (blocked[z * W + p] || blocked[q * W + x])) continue; // No cutting corners.
        const c = g[n] + (a && b ? 1.414 : 1); if (seen[m] === run && g[m] <= c) continue; g[m] = c; seen[m] = run; from[m] = n; push(m, c + guess(m));
      }
    }
    if (!found) return null;
    const pts: [number, number][] = []; for (let n = t; n >= 0; n = from[n]) pts.push([X0 + (n % W) * CELL, Z0 + ((n / W) | 0) * CELL]); pts.reverse();
    // Straighten: skip points while the way ahead is open.
    const out: [number, number][] = [pts[0]]; for (let i = 0; i < pts.length - 1; ) { let k = Math.min(pts.length - 1, i + 60); while (k > i + 1 && !this.clear(...pts[i], ...pts[k])) k -= k - i > 12 ? 6 : 1; out.push(pts[k]); i = k; }
    return out;
  }
}
