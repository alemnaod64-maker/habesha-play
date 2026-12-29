/** The car stand (buy, fuel, paint, car jobs) and the police screen. Prices, fines and pay come from the server. */
import { useEffect, useState } from 'react';
import type { Game, Snapshot } from '../game';
import { C } from '../i18n/cars';
import { CHECKPOINT_NAME } from '../cars/cars';
import { say } from '../village/dialogue';
import { Coin } from './EcoPanel';

export function Dealer({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, me = s.purse.me, c = me?.cars; if (!c) return <p>…</p>; const busy = s.purse.busy;
  return <>
    <h3>{say(C.buy, l)}</h3>
    <div className="rows">{c.catalog.filter((v) => v.id in C).map((v) => { const own = c.garage.find((g) => g.vehicle === v.id && !g.stolen); return <div key={v.id}><span><b>{say(C[v.id as 'city'], l)}</b><small>{v.tank} {say(C.litres, l)}</small></span>{own ? <small>{say(C.bought, l)}</small> : <button disabled={busy || me!.coins < v.price} onClick={() => void game.act('buyCar', { vehicle: v.id })}><Coin n={v.price} /></button>}</div>; })}</div>
    <h3>{say(C.yours, l)}</h3>
    {c.garage.length === 0 ? <p>{say(C.none, l)}</p> : <div className="rows">{c.garage.filter((g) => g.vehicle in C).map((g) => { const tank = c.catalog.find((v) => v.id === g.vehicle)?.tank ?? 0; return <div key={g.id}><span><b>{say(C[g.vehicle as 'city'], l)}</b><small>{g.stolen ? say(C.hot, l) : `${say(C.fuel, l)} ${Math.round(g.fuel)} / ${tank} ${say(C.litres, l)}`}</small></span>
      {!g.stolen && <button disabled={busy || g.fuel >= tank - 1} onClick={() => void game.act('refuel', { car: g.id, litres: Math.floor(tank - g.fuel) })}>{say(C.refuel, l)}</button>}
      {g.stolen && <button disabled={busy || me!.coins < c.repaint || !!c.wanted} onClick={() => void game.act('repaint', { car: g.id })}>{say(C.repaint, l)} <Coin n={c.repaint} /></button>}</div>; })}</div>}
    <h3>{say(C.jobs, l)}</h3><details className="how"><summary>?</summary><p>{say(C.jobsWhy, l)}</p></details>
    <div className="rows">{c.jobs.map((j) => <div key={j.n}><span><b>{say(CHECKPOINT_NAME[j.from], l)} → {say(CHECKPOINT_NAME[j.to], l)}</b><small>{j.metres} m · <Coin n={j.pay} /></small></span>{j.done ? <small>{say(C.done, l)}</small> : <button disabled={busy || c.garage.filter((g) => !g.stolen).length === 0} onClick={() => game.startCarJob(j.n)}>{say(C.take, l)}</button>}</div>)}</div>
  </>;
}
export function Caught({ s, fine }: { s: Snapshot; fine: number }) {
  const l = s.settings.lang; return <><h3>{say(C.caught, l)}</h3><p>{say(C.caughtWhy, l)}</p><p>{say(C.fine, l)}: <Coin n={fine} /></p></>;
}
export function CarHud({ game, s }: { game: Game; s: Snapshot }) {
  const [, tick] = useState(0); useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 250); return () => clearInterval(t); }, []);
  const r = game.rides, l = s.settings.lang; if (s.phase !== 'play' || (!r.driving && !r.wanted)) return null;
  return <div className="carhud" role="status">{r.wanted && <b className="cops">{say(C.wantedChip, l)} <span className="stars" aria-label={`${s.purse.me?.cars?.stars ?? 2} / 5`}>{'★'.repeat(s.purse.me?.cars?.stars ?? 2)}<i>{'★'.repeat(5 - (s.purse.me?.cars?.stars ?? 2))}</i></span></b>}{r.driving && r.drive && <span>{say(C.fuel, l)} {Math.round(r.fuel)} · {Math.round(Math.abs(r.drive.speed) * 3.6)} km/h</span>}</div>;
}
