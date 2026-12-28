/** The casino screen: card duel and the two arcade games. Wins, losses and pay come from the server. */
import type { Flight } from '../arcade/sim';
import { useEffect, useRef, useState } from 'react';
import type { Game, Snapshot } from '../game';
import { ArcadeView } from '../arcade/view';
import { RANKS, SUITS, name, red } from '../casino/cards';
import { K } from '../i18n/casino';
import { say } from '../village/dialogue';
import { Coin } from './EcoPanel';

type Tab = 'cards' | 'balloons' | 'bricks';
export function Casino({ game, s }: { game: Game; s: Snapshot }) {
  const [tab, setTab] = useState<Tab>('cards'), l = s.settings.lang, me = s.purse.me, c = me?.casino; if (!c) return <p>…</p>;
  return <>
    <div className="tabs" role="tablist">{(['cards', 'balloons', 'bricks'] as Tab[]).map((k) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{say(K[k], l)}</button>)}</div>
    {tab === 'cards' ? <Duel game={game} s={s} /> : <Arcade key={tab} game={game} s={s} kind={tab} />}
  </>;
}
function Duel({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, me = s.purse.me!, c = me.casino!, [card, setCard] = useState(0), [suit, setSuit] = useState(0), [bet, setBet] = useState(10), [shown, setShown] = useState(0), [res, setRes] = useState<{ deal: number[]; won: boolean; coins: number } | null>(null), busy = s.purse.busy || (res !== null && shown < res.deal.length);
  useEffect(() => { if (!res || shown >= res.deal.length) return; const t = setTimeout(() => setShown((n) => n + 1), Math.max(60, 380 - shown * 18)); return () => clearTimeout(t); }, [res, shown]);
  const table = useRef<HTMLDivElement>(null); useEffect(() => { table.current?.scrollIntoView({ block: 'nearest' }); }, [shown, res]);
  const deal = async () => { setRes(null); setShown(0); const a = await game.act('duel', { card, bet }); if (a.ok) { setRes(a.ok as never); game.audio.thud(); } };
  const cards = res ? res.deal.slice(0, shown) : [], done = !!res && shown >= res.deal.length;
  return <>
    <details className="how"><summary>{say(K.how, l)}</summary><p>{say(K.rules, l)}</p></details>
    <h3>{say(K.pick, l)}: <b className={red(card) ? 'redcard' : ''}>{name(card)}</b></h3>
    <div className="suits">{SUITS.map((x, i) => <button key={x} aria-pressed={suit === i} className={suit === i ? 'on' : ''} disabled={busy} onClick={() => { setSuit(i); setCard(i * 13 + (card % 13)); }}><span className={i === 1 || i === 2 ? 'redcard' : ''}>{x}</span></button>)}</div>
    <div className="ranks">{RANKS.map((r, i) => <button key={r} className={card === suit * 13 + i ? 'on' : ''} disabled={busy} onClick={() => setCard(suit * 13 + i)}>{r}</button>)}</div>
    <h3>{say(K.bet, l)}: <Coin n={bet} /></h3>
    <div className="bets">{[5, 10, 25, 50, 100, 200].map((b) => <button key={b} className={bet === b ? 'on' : ''} disabled={busy} onClick={() => setBet(b)}>{b}</button>)}</div>
    <p><small>{say(K.lostToday, l)}: {c.lost} / {c.limit}</small></p>
    <button className="main" disabled={busy || me.coins < bet || c.lost >= c.limit} onClick={() => void deal()}>{say(K.deal, l)}</button>
    <div ref={table}>
    {res && <div className="dealt" aria-live="polite"><div><b>{say(K.you, l)}</b>{cards.filter((_, i) => i % 2 === 0).map((x, i) => <span key={i} className={`pcard ${red(x) ? 'redcard' : ''} ${x === card ? 'hit' : ''}`}>{name(x)}</span>)}</div><div><b>{say(K.house, l)}</b>{cards.filter((_, i) => i % 2 === 1).map((x, i) => <span key={i} className={`pcard ${red(x) ? 'redcard' : ''} ${x === card ? 'hit' : ''}`}>{name(x)}</span>)}</div></div>}
    {done && res && <p className={res.won ? 'win' : 'lose'} role="status"><b>{say(res.won ? K.won : K.lost, l)}</b> <Coin n={res.coins} /></p>}
    </div>
  </>;
}
function Arcade({ game, s, kind }: { game: Game; s: Snapshot; kind: 'balloons' | 'bricks' }) {
  const l = s.settings.lang, me = s.purse.me!, c = me.casino!, host = useRef<HTMLDivElement>(null), view = useRef<ArcadeView | null>(null), run = useRef<number | null>(null), [state, setState] = useState<'idle' | 'play' | 'over'>('idle'), [hud, setHud] = useState(kind === 'balloons' ? '0 / 30' : '0 / 24'), [paid, setPaid] = useState<number | null>(null);
  useEffect(() => () => view.current?.dispose(), []);
  const start = async () => {
    const a = await game.act('arcadeStart', { game: kind }); if (!a.ok) return; run.current = Number(a.ok.run); const flights = a.ok.balloons as Flight[] | undefined; setPaid(null); setState('play');
    setTimeout(() => { if (!host.current) return; view.current?.dispose(); view.current = new ArcadeView(host.current, kind, (o) => { setState('over'); const id = run.current; void (async () => { await new Promise((r) => setTimeout(r, 300)); const b = await game.act('arcadeEnd', { run: id, log: o.log }); setPaid(b.ok ? Number(b.ok.coins) : 0); })(); }, (_n, text) => setHud(text), flights); }, 30);
  };
  const full = c.paid >= c.cap;
  return <>
    <details className="how"><summary>{say(K.how, l)}</summary><p>{say(kind === 'balloons' ? K.ruleBalloons : K.ruleBricks, l)} {say(K.capNote, l)}</p></details><p><small>{say(K.paidToday, l)}: {c.paid} / {c.cap}</small></p>
    {state !== 'idle' && <div className="arcadebox" ref={host} role="application" aria-label={say(K[kind], l)}>{state === 'play' && <output className="arcadehud">{say(K.score, l)} {hud}</output>}</div>}
    {state === 'over' && <p role="status"><b>{say(K.result, l)}</b>{paid !== null && <> · <Coin n={paid} /> {say(K.earned, l)}</>}</p>}
    {state !== 'play' && <button className="main" disabled={s.purse.busy || full || me.coins < c.fee} onClick={() => void start()}>{say(state === 'over' ? K.again : K.start, l)} · {say(K.fee, l)}</button>}
  </>;
}
