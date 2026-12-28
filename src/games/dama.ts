/**
 * Dama on eight by eight squares, with twelve pieces each.
 * Style: "Tankegna", as described by the Ethiopian Dama site dama.games: capturing is mandatory, kings fly along open
 * diagonals, and men may also capture backwards. It also matches the old Habesha Play ("8x8, mandatory capture, flying king").
 * No published source for rules special to Asmara was found, so none are claimed.
 */
import type { rng } from '../core/math';
import type { Level } from './record';

/** Squares run from 0 (top left) to 63. Positive pieces are the player's and move up. 1 is a man, 2 is a king. */
export interface Dama { board: Int8Array; turn: 1 | -1; quiet: number; over: 0 | 1 | -1 | 'draw' }
export interface Move { path: number[]; taken: number[] }
const dark = (r: number, c: number) => (r + c) % 2 === 1, D = [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const;
export function newDama(): Dama { const board = new Int8Array(64); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (dark(r, c)) board[r * 8 + c] = r < 3 ? -1 : r > 4 ? 1 : 0; return { board, turn: 1, quiet: 0, over: 0 }; }
const inside = (r: number, c: number) => r >= 0 && c >= 0 && r < 8 && c < 8;

function jumps(b: Int8Array, from: number, piece: number, taken: number[]): { over: number; to: number[] }[] {
  const out: { over: number; to: number[] }[] = [], r = from >> 3, c = from & 7, side = Math.sign(piece), king = Math.abs(piece) === 2;
  for (const [dr, dc] of D) {
    let y = r + dr, x = c + dc; if (king) while (inside(y, x) && b[y * 8 + x] === 0) { y += dr; x += dc; }
    if (!inside(y, x)) continue; const over = y * 8 + x; if (Math.sign(b[over]) !== -side || taken.includes(over)) continue;
    const to: number[] = []; y += dr; x += dc; while (inside(y, x) && b[y * 8 + x] === 0) { to.push(y * 8 + x); if (!king) break; y += dr; x += dc; }
    if (to.length) out.push({ over, to });
  }
  return out;
}
function chains(b: Int8Array, from: number, piece: number, path: number[], taken: number[], out: Move[]) {
  const js = jumps(b, from, piece, taken); if (!js.length) { if (taken.length) out.push({ path, taken }); return; }
  for (const j of js) {
    const t = [...taken, j.over], on = j.to.filter((s) => jumps(b, s, piece, t).length > 0);
    // Once a capture has started it must be finished, so landing squares that go on come first.
    for (const s of on.length ? on : j.to) chains(b, s, piece, [...path, s], t, out);
  }
}
export function moves(s: Dama): Move[] {
  if (s.over) return []; const takes: Move[] = [], quiet: Move[] = [];
  for (let i = 0; i < 64; i++) { const p = s.board[i]; if (Math.sign(p) !== s.turn) continue; s.board[i] = 0; chains(s.board, i, p, [i], [], takes); s.board[i] = p; }
  if (takes.length) return takes;
  for (let i = 0; i < 64; i++) { const p = s.board[i]; if (Math.sign(p) !== s.turn) continue; const r = i >> 3, c = i & 7, king = Math.abs(p) === 2; for (const [dr, dc] of D) { if (!king && dr !== -s.turn) continue; let y = r + dr, x = c + dc; while (inside(y, x) && s.board[y * 8 + x] === 0) { quiet.push({ path: [i, y * 8 + x], taken: [] }); if (!king) break; y += dr; x += dc; } } }
  return quiet;
}
export function play(s: Dama, m: Move): Dama {
  const board = s.board.slice(), from = m.path[0], to = m.path[m.path.length - 1]; let p = board[from]; const man = Math.abs(p) === 1; board[from] = 0; for (const t of m.taken) board[t] = 0;
  if (man && (to >> 3) === (p > 0 ? 0 : 7)) p *= 2; board[to] = p;
  const next: Dama = { board, turn: -s.turn as 1 | -1, quiet: m.taken.length || man ? 0 : s.quiet + 1, over: 0 }; if (!moves(next).length) next.over = s.turn; else if (next.quiet >= 30) next.over = 'draw';
  return next;
}
export const count = (s: Dama, side: 1 | -1) => s.board.reduce((n, p) => n + (Math.sign(p) === side ? 1 : 0), 0);

function value(s: Dama) { let v = 0; for (let i = 0; i < 64; i++) { const p = s.board[i]; if (!p) continue; const r = i >> 3, c = i & 7, k = Math.sign(p), up = p > 0 ? 7 - r : r; v += k * (Math.abs(p) === 2 ? 330 : 100 + up * 3 + (up === 0 ? 9 : 0)) + k * (c > 1 && c < 6 && r > 1 && r < 6 ? 5 : 0); } return v * s.turn; }
function search(s: Dama, depth: number, a: number, b: number, ply: number, stop: () => boolean): number {
  if (s.over) return s.over === 'draw' ? 0 : -10000 + ply; const list = moves(s); if ((depth <= 0 && !list[0].taken.length) || ply > 14) return value(s); if (stop()) return value(s);
  list.sort((x, y) => y.taken.length - x.taken.length); for (const m of list) { const v = -search(play(s, m), depth - 1, -b, -a, ply + 1, stop); if (v > a) a = v; if (a >= b) break; } return a;
}
export function chooseMove(s: Dama, level: Level, r: ReturnType<typeof rng>, now: () => number = () => performance.now(), ms = 450): Move {
  const list = moves(s); if (list.length === 1) return list[0]; if (level === 0 && r() < 0.4) return list[Math.floor(r() * list.length)];
  const end = now() + ms, stop = () => now() > end; let best = list[0], scored = list.map((m) => ({ m, v: r() * 6 }));
  for (let d = level === 0 ? 1 : 2; d <= [1, 3, 8][level]; d++) { const round: typeof scored = []; let a = -Infinity; for (const { m } of scored) { const v = -search(play(s, m), d - 1, -Infinity, -a + 6, 1, stop) + r() * 5; round.push({ m, v }); a = Math.max(a, v); if (stop()) break; } if (stop() && round.length < scored.length) break; round.sort((x, y) => y.v - x.v); scored = round; best = round[0].m; }
  return best;
}
export const name = (i: number) => 'abcdefgh'[i & 7] + (8 - (i >> 3));
