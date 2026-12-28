/** Results of games. Every match keeps its moves, so a server can check it later before giving coins or XP. */
export type GameId = 'gebeta' | 'dama' | 'handay' | 'football';
export const GAMES: readonly GameId[] = ['gebeta', 'dama', 'handay', 'football'];
export type Level = 0 | 1 | 2;
export type Outcome = 'win' | 'draw' | 'loss';
export interface Tally { played: number; won: number; drawn: number; streak: number; best: number; /** Wins at each level. */ levels: [number, number, number] }
export interface Match { game: GameId; level: Level; outcome: Outcome; score: [number, number]; seed: number; moves: string; seconds: number; at: number }
export type Tallies = Record<GameId, Tally>;
export const emptyTally = (): Tally => ({ played: 0, won: 0, drawn: 0, streak: 0, best: 0, levels: [0, 0, 0] });
export const emptyTallies = (): Tallies => ({ gebeta: emptyTally(), dama: emptyTally(), handay: emptyTally(), football: emptyTally() });
export const KEEP = 40;
export function record(t: Tallies, log: readonly Match[], m: Match): { tallies: Tallies; log: Match[] } {
  const o = t[m.game], win = m.outcome === 'win', streak = win ? o.streak + 1 : 0, levels = [...o.levels] as Tally['levels']; if (win) levels[m.level]++;
  return { tallies: { ...t, [m.game]: { played: o.played + 1, won: o.won + (win ? 1 : 0), drawn: o.drawn + (m.outcome === 'draw' ? 1 : 0), streak, best: Math.max(o.best, streak), levels } }, log: [...log, m].slice(-KEEP) };
}
const n = (v: unknown, max = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);
export function cleanTallies(v: unknown): Tallies {
  const o = (v ?? {}) as Partial<Record<GameId, Partial<Tally>>>, out = emptyTallies();
  for (const g of GAMES) { const s = o[g]; if (!s || typeof s !== 'object') continue; const played = n(s.played), won = Math.min(played, n(s.won)); out[g] = { played, won, drawn: Math.min(played - won, n(s.drawn)), streak: Math.min(won, n(s.streak)), best: Math.min(won, n(s.best)), levels: [0, 1, 2].map((i) => n(Array.isArray(s.levels) ? s.levels[i] : 0)) as Tally['levels'] }; }
  return out;
}
export function cleanLog(v: unknown): Match[] {
  if (!Array.isArray(v)) return [];
  return v.filter((m): m is Match => !!m && GAMES.includes(m.game) && ['win', 'draw', 'loss'].includes(m.outcome) && [0, 1, 2].includes(m.level) && Array.isArray(m.score) && m.score.length === 2 && typeof m.moves === 'string' && m.moves.length < 4000).slice(-KEEP).map((m) => ({ game: m.game, level: m.level, outcome: m.outcome, score: [n(m.score[0]), n(m.score[1])], seed: n(m.seed, 4294967295), moves: m.moves, seconds: n(m.seconds), at: n(m.at, 1e15) }));
}
