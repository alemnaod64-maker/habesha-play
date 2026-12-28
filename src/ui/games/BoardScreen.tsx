import { useState, type ReactNode } from 'react';
import type { Game, Snapshot } from '../../game';
import type { GameId, Level, Match, Outcome } from '../../games/record';
import { GAME_TEXT, W, type Word } from '../../games/text';
import { say } from '../../village/dialogue';
import { DamaTable } from './DamaTable';
import { GebetaTable } from './GebetaTable';
import { HandayMat } from './HandayMat';

export type Say = (w: Word) => string;
export interface TableProps { game: Game; level: Level; w: Say; rival: string; lang: Snapshot['settings']['lang']; done(m: Omit<Match, 'at' | 'seconds'>): void }
const LEVELS: Word[] = ['easy', 'medium', 'hard'];

/** Everything around a game: choosing a level, learning the rules, the table itself and the result. */
export function BoardScreen({ game, s }: { game: Game; s: Snapshot }) {
  const id = s.board!, l = s.settings.lang, w: Say = (k) => say(W[k], l), text = GAME_TEXT[id], first = s.games[id].played === 0;
  const [step, setStep] = useState<'setup' | 'play'>('setup'), [level, setLevel] = useState<Level>(0), [rules, setRules] = useState(first), [over, setOver] = useState<Match | null>(null), [round, setRound] = useState(0), [stones, setStones] = useState<5 | 7>(7), [began, setBegan] = useState(0);
  const start = () => { if (id === 'football') return game.startFootball(level); setOver(null); if (id === 'gebeta') game.startPaid(level); setRound((n) => n + 1); setBegan(Date.now()); setStep('play'); };
  const done = (m: Omit<Match, 'at' | 'seconds'>) => { const full: Match = { ...m, at: Date.now(), seconds: Math.round((Date.now() - began) / 1000) }; game.finish(full); game.audio.cheer(m.outcome === 'win'); setOver(full); if (id === 'gebeta') void game.endPaid(m.moves); };
  const props: TableProps = { game, level, w, rival: say(text.rival, l), lang: l, done };
  return <div className={`board ${id} ${step}`} role="dialog" aria-label={say(text.name, l)}>
    <header><button onClick={() => (step === 'play' && !over ? (setStep('setup'), setOver(null)) : game.closeBoard())}>{w('leave')}</button><h2>{say(text.name, l)}</h2><button aria-label={w('how')} aria-expanded={rules} onClick={() => setRules(!rules)}>?</button></header>
    {step === 'setup' ? <main className="setup">
      <p className="rival">{w('against')} <b>{say(text.rival, l)}</b></p>
      <div className="trio">{LEVELS.map((k, i) => <button key={k} aria-pressed={level === i} onClick={() => setLevel(i as Level)}>{w(k)}</button>)}</div>
      {id === 'handay' && <div className="duo">{([5, 7] as const).map((n) => <button key={n} aria-pressed={stones === n} onClick={() => setStones(n)}>{n} {w('pebbles')}</button>)}</div>}
      <button className="main" onClick={start}>{w('play')}</button>
      <Rules id={id} l={l} w={w} />
    </main> : <main className="table">
      {id === 'gebeta' && <GebetaTable key={round} {...props} />}{id === 'dama' && <DamaTable key={round} {...props} />}{id === 'handay' && <HandayMat key={round} {...props} stones={stones} />}
      {rules && <div className="sheetOver" onClick={() => setRules(false)}><div onClick={(e) => e.stopPropagation()}><Rules id={id} l={l} w={w} /><button className="main" onClick={() => setRules(false)}>{w('play')}</button></div></div>}
      {over && <Result m={over} s={s} w={w}><button className="main" onClick={start}>{w('again')}</button><button onClick={() => game.closeBoard()}>{w('done')}</button></Result>}
    </main>}
  </div>;
}
function Rules({ id, l, w }: { id: GameId; l: Snapshot['settings']['lang']; w: Say }) { const t = GAME_TEXT[id]; return <section className="rules"><h3>{w('how')}</h3><ol>{t.steps.map((x) => <li key={x[0]}>{say(x, l)}</li>)}</ol><p className="source">{say(t.source, l)}</p></section>; }
export function Result({ m, s, w, children }: { m: Match; s: Snapshot; w: Say; children: ReactNode }) { const t = s.games[m.game], head: Record<Outcome, Word> = { win: 'win', loss: 'loss', draw: 'draw' }; return <div className="sheetOver"><div className={`result ${m.outcome}`} role="alertdialog" aria-label={w(head[m.outcome])}><h2>{w(head[m.outcome])}</h2><p className="score">{m.score[0]} : {m.score[1]}</p><p>{w('won')} {t.won} / {t.played} · {w('best')} {t.best}</p>{children}</div></div>; }
