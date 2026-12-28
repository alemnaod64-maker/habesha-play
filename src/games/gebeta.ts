/**
 * Gebeta, two rows of six holes with four seeds each.
 * Rules as recorded at Ghinda, Eritrea, and almost the same at Gondar: R. Pankhurst, "Gabata and related board games
 * of Ethiopia and the Horn of Africa", Ethiopia Observer 14(3), 1971, summarised at gebeta.net.
 * 1. Lift a hole of your own row and sow anticlockwise, one seed in each hole.
 * 2. The last seed in a filled hole: lift them all and go on. In an empty hole: the turn ends.
 * 3. A hole that reaches exactly four while sowing goes to the owner of that row.
 * 4. If your last seed makes four, you take them wherever they are, and the turn ends.
 * 5. When a player cannot move, the other takes what is left. This version plays one round. Most seeds wins.
 */
import type { rng } from '../core/math';
import type { Level } from './record';

/** Holes 0 to 5 belong to player 0, left to right as that player sees them. Holes 6 to 11 belong to player 1. */
export interface Gebeta { holes: number[]; store: [number, number]; turn: 0 | 1; quiet: number; over: boolean }
export type Step = { kind: 'lift' | 'drop'; hole: number } | { kind: 'take'; hole: number; by: 0 | 1 } | { kind: 'rest'; by: 0 | 1 | null };
export const newGebeta = (first: 0 | 1 = 0): Gebeta => ({ holes: Array(12).fill(4), store: [0, 0], turn: first, quiet: 0, over: false });
export const owner = (h: number): 0 | 1 => (h < 6 ? 0 : 1);
export const holesOf = (s: Gebeta, p: 0 | 1) => [0, 1, 2, 3, 4, 5].map((i) => i + p * 6).filter((h) => s.holes[h] > 0);
/** Some positions could be sown for ever. After this many seeds the turn simply ends. */
const LONGEST = 400, QUIET = 40;

export function sow(s: Gebeta, hole: number): { next: Gebeta; steps: Step[] } {
  if (s.over || owner(hole) !== s.turn || !s.holes[hole]) throw new Error('Not a legal move');
  const holes = [...s.holes], store: [number, number] = [...s.store], steps: Step[] = [], me = s.turn; let at = hole, hand = holes[at], sown = 0, took = false;
  holes[at] = 0; steps.push({ kind: 'lift', hole: at });
  while (hand > 0) {
    at = (at + 1) % 12; holes[at]++; hand--; sown++; steps.push({ kind: 'drop', hole: at });
    if (holes[at] === 4) { const by = hand === 0 ? me : owner(at); store[by] += 4; holes[at] = 0; took = true; steps.push({ kind: 'take', hole: at, by }); if (hand === 0) break; }
    else if (hand === 0 && holes[at] > 1 && sown < LONGEST) { hand = holes[at]; holes[at] = 0; steps.push({ kind: 'lift', hole: at }); }
  }
  const next: Gebeta = { holes, store, turn: me ? 0 : 1, quiet: took ? 0 : s.quiet + 1, over: false }, left = holes.reduce((a, b) => a + b, 0);
  if (!holesOf(next, next.turn).length || next.quiet >= QUIET) {
    // Nobody can go on usefully: each keeps the seeds of their row, or the mover takes everything left.
    if (next.quiet >= QUIET) { for (let h = 0; h < 12; h++) store[owner(h)] += holes[h]; steps.push({ kind: 'rest', by: null }); } else { store[me] += left; steps.push({ kind: 'rest', by: me }); }
    holes.fill(0); next.over = true;
  }
  return { next, steps };
}
export const result = (s: Gebeta) => (s.store[0] > s.store[1] ? 'win' : s.store[0] < s.store[1] ? 'loss' : 'draw');

function search(s: Gebeta, me: 0 | 1, depth: number, a: number, b: number): number {
  if (s.over || depth === 0) return (s.store[me] - s.store[me ? 0 : 1]) * (s.over ? 3 : 1);
  const mine = s.turn === me; let best = mine ? -Infinity : Infinity;
  for (const h of holesOf(s, s.turn)) { const v = search(sow(s, h).next, me, depth - 1, a, b); if (mine) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); b = Math.min(b, v); } if (a >= b) break; }
  return best;
}
/** Easy often plays without thinking, medium looks at its own move, hard looks several turns ahead. */
export function chooseHole(s: Gebeta, level: Level, r: ReturnType<typeof rng>): number {
  const moves = holesOf(s, s.turn); if (level === 0 && r() < 0.6) return moves[Math.floor(r() * moves.length)];
  let best = moves[0], top = -Infinity; for (const h of moves) { const v = search(sow(s, h).next, s.turn, level === 2 ? 5 : level === 1 ? 1 : 0, -Infinity, Infinity) + r() * 0.5; if (v > top) { top = v; best = h; } }
  return best;
}
