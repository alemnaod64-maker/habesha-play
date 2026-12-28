import { useEffect, useState } from 'react';
import type { Game, Snapshot } from '../game';
import { E, ITEM, KIND, SEASON } from '../i18n/economy';
import type { Entry as Row, Job, Rank } from '../server/economy';
import { TALK, say, type PersonId } from '../village/dialogue';
import { HOME } from '../village/farm';
import { J } from '../i18n/work';
import { Code, Coin, Email, Entry, Trouble } from './EcoPanel';

/** Coins, jobs of the day, bag, history and the account itself. */
export function Purse({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, me = s.purse.me, [rows, setRows] = useState<Row[] | null>(null), [sure, setSure] = useState(false);
  if (!me) return <Entry game={game} s={s} />;
  const bag = Object.entries(me.items).filter(([, q]) => q > 0);
  return <><div className="purseTop"><Coin n={me.coins} /><span>{say(E.level, l)} {me.level} · {me.xp} XP</span><span>{say(SEASON[me.season], l)}</span></div><Trouble s={s} />
    <h3>{say(E.jobs, l)}</h3><div className="rows">{me.missions.map((m) => <JobRow key={m.n} m={m} game={game} s={s} />)}</div>
    <h3>{say(E.bag, l)}</h3><div className="rows">{bag.length ? bag.map(([k, q]) => <div key={k}><span><b>{say(ITEM[k], l)}</b></span><em>{q}</em>{['himbasha', 'ful', 'fodder', 'macchiato', 'shiro', 'pasta'].includes(k) && <button disabled={s.purse.busy} onClick={() => void game.useItem(k)}>{say(E.use, l)}</button>}</div>) : <p>{say(E.empty, l)}</p>}</div>
    <h3>{say(E.history, l)}</h3>{rows ? <div className="rows">{rows.map((r, i) => <div key={i}><span><b>{say(KIND[r.kind] ?? [r.kind, r.kind, r.kind], l)}</b>{ITEM[r.ref.split(' ')[0]] && <small>{say(ITEM[r.ref.split(' ')[0]], l).split(/[:፣]/)[0]} {r.ref.split(' ')[1]}</small>}</span><em className={r.coins > 0 ? 'in' : ''}>{r.coins > 0 ? '+' : ''}{r.coins}</em></div>)}</div> : <button disabled={s.purse.busy} onClick={() => void game.eco.do('history').then((a) => a.rows && setRows(a.rows as Row[]))}>{say(E.history, l)}</button>}
    {me.email ? <p className="note">{say(E.emailIs, l)} <b>{me.email}</b></p> : <Email game={game} s={s} link />}<Code game={game} s={s} /><button className={sure ? 'warn' : ''} onBlur={() => setSure(false)} onClick={() => (sure ? void game.eco.erase() : setSure(true))}>{say(sure ? E.eraseSure : E.erase, l)}</button></>;
}
function JobRow({ m, game, s }: { m: Job; game: Game; s: Snapshot }) {
  const l = s.settings.lang, who = (id?: string) => (id && id in TALK ? say(TALK[id as PersonId].name, l) : ''), d = m.data, busy = s.purse.busy, go = (id: string) => { game.mark(id); game.resume(); };
  const text = m.kind === 'deliver' ? `${say(E.jobDeliver, l)} ${who(d.to)}: ${d.qty} ${say(ITEM[d.item!], l)}` : m.kind === 'carry' ? `${say(E.jobCarry, l)} ${game.placeName(d.to!)}` : m.kind === 'find' ? `${say(E.jobFind, l)} ${who(d.for)}` : `${say(E.jobHarvest, l)}: ${Math.min(m.progress, d.qty!)} / ${d.qty} ${say(E.units, l)}`;
  return <div className={m.done ? 'over' : ''}><span><b>{text}</b><small><Coin n={m.coins} /> · {m.xp} XP</small></span>{m.done ? <em>{say(E.done, l)}</em> : m.kind === 'harvest' ? (m.progress >= d.qty! ? <button disabled={busy} onClick={() => void game.finishJob(m.n)}>{say(E.reward, l)}</button> : <button onClick={() => go('farm')}>{say(E.show, l)}</button>) : m.kind === 'find' ? <button disabled={busy} onClick={() => void game.beginJob(m.n).then((a) => a.ok && game.resume())}>{say(m.started ? E.show : E.start, l)}</button> : <button onClick={() => go(m.kind === 'deliver' ? HOME[d.to!] : 'store')}>{say(E.show, l)}</button>}</div>;
}
export function Ranking({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, i = l === 'en' ? 0 : l === 'ti' ? 1 : 2, on = !!s.purse.me, [r, set] = useState<Rank | null>(null); useEffect(() => { if (on) void game.eco.do('rank').then((a) => a.players && set(a as unknown as Rank)); }, [on, game]);
  if (!on) return <Entry game={game} s={s} />; if (!r) return s.purse.error ? <Trouble s={s} /> : <p>{say(E.waiting, l)}</p>;
  return <><h3>{say(E.gdp, l)}</h3>{r.villages.map((v, k) => <article className="village" key={v.id}><b>{k + 1}. {v.name[i]}</b><Coin n={v.total} /><p>{say(E.week, l)}: {v.week} · {v.people} {say(E.people, l)}</p><p>{say(E.cropsSold, l)} {v.crops} · {say(E.service, l)} {v.service} · {say(E.seedUsed, l)} {v.seed}</p></article>)}<p>{say(E.gdpWhy, l)}</p>
    <article className="village"><b>{game.placeName('asmara')}</b><Coin n={s.purse.me!.work.city} /><p>{say(J.cityWork, l)}</p></article>
    <h3>{say(E.top, l)}</h3><ol className="ranks">{r.players.map((p, k) => <li key={k} className={p.me ? 'me' : ''}><span>{p.place}</span><b>{p.name}</b><small>{say(E.level, l)} {p.level}</small><em>{p.total}</em></li>)}</ol><p>{say(E.one, l)}</p></>;
}
