import { useEffect, useState } from 'react';
import type { Game, Snapshot } from '../game';
import { PERSON_PLACE } from '../game';
import { CAREERS, DISHES, DOORSTEPS, PICKUP_PLACE, QUESTS, RANKS, SHELF, type Career, type Load } from '../city/work';
import { CAREER, DISH, J, LOAD, WARE } from '../i18n/work';
import { TALK, say, type Line } from '../village/dialogue';
import { translate } from '../i18n/text';
import { B } from '../i18n/business';
import { H } from '../i18n/home';
import { E } from '../i18n/economy';
import { Coin, Entry, Trouble } from './EcoPanel';

type P = { game: Game; s: Snapshot };
const clock = (secs: number) => `${secs < 0 ? '-' : ''}${Math.floor(Math.abs(secs) / 60)}:${String(Math.floor(Math.abs(secs) % 60)).padStart(2, '0')}`;
const useTick = (ms: number, on = true) => { const [, set] = useState(0); useEffect(() => { if (!on) return; const i = setInterval(() => set((n) => n + 1), ms); return () => clearInterval(i); }, [ms, on]); };
const from = (game: Game, id: string) => game.placeName(PICKUP_PLACE[id]);

/** What to do now, always in view: the delivery and its time, the shift, or the mission. */
export function Task({ game, s }: P) {
  const l = s.settings.lang, w = s.purse.me?.work, n = w?.now, sh = s.shift, active = w ? QUESTS.filter((q) => w.quests[q.id] && !w.quests[q.id].done) : [], timed = active.find((q) => { const k = game.next(q)?.step; return k && 'go' in k && k.max; }); useTick(500, !!(n || timed));
  if (sh?.career === 'waiter') { const t = sh.tables[sh.i]; return <div className="task"><b>{say(J.table, l)} {t.table}</b><span>{sh.stage === 'fetch' ? say(J.take, l) : sh.stage === 'ask' ? translate(l, 'askTable') : `${translate(l, 'serve')}: ${say(DISH[sh.hand!], l)}`}</span><em>{sh.i + 1}/{sh.tables.length}</em></div>; }
  if (n && game.inCity) { const left = n.collected ? n.secs - (game.eco.now() - n.collected) / 1000 : n.secs; return <div className={`task ${n.collected && left < 12 ? 'late' : ''}`}><b>{say(LOAD[n.kind], l)}</b><span>{n.collected ? `${say(J.bring, l)} ${say(J.to, l)} ${say(DOORSTEPS[n.to].name, l)}` : `${say(J.fetch, l)}: ${from(game, n.from)}`}</span><em>{clock(left)}</em>{s.shaken > 0 && <i aria-label={say(J.shake, l)}>{'●'.repeat(s.shaken)}{'○'.repeat(3 - s.shaken)}</i>}</div>; }
  const crate = s.purse.me?.business.shop?.crate; if (crate && game.inCity && !s.purse.me!.business.shop!.porter) return <div className="task"><b>{say(B.mine, l)}</b><span>{say(B.bring, l)}</span></div>;
  const q = timed ?? active[0]; if (!q || !w) return null; const k = game.next(q)!.step, left = 'go' in k && k.max ? k.max - (game.eco.now() - w.quests[q.id].at) / 1000 : null; return <div className={`task ${left !== null && left < 10 ? 'late' : ''}`}><b>{say(q.title, l)}</b><span>{say(k.say, l)}</span>{left !== null && <em>{clock(left)}</em>}</div>;
}
function Standing({ s, c }: { s: Snapshot; c: Career }) {
  const l = s.settings.lang, j = s.purse.me!.work.jobs[c]; if (!j) return null; const next = RANKS[j.rank], base = RANKS[j.rank - 1];
  return <div className="standing"><p><b>{say(CAREER[c].ranks[j.rank - 1], l)}</b> · {say(J.rank, l)} {j.rank} / 5</p><div className="grow"><i style={{ width: `${next ? ((j.points - base) / (next - base)) * 100 : 100}%` }} /></div><p>{say(J.name, l)} {j.rep} / 100 · {say(J.done, l)} {j.done} · {say(J.earned, l)} <Coin n={j.earned} /></p></div>;
}
/** The desk of the job centre: every career, what it asks for and how to get it. */
export function Centre({ game, s }: P) {
  const l = s.settings.lang, w = s.purse.me!.work, busy = s.purse.busy;
  return <><p>{say(J.pick, l)}</p>{CAREERS.map((c) => <article key={c} className="career"><h3>{say(CAREER[c].name, l)}</h3><p>{say(CAREER[c].text, l)}</p><Standing s={s} c={c} />{w.career === c ? <p className="now">{say(J.yours, l)}</p> : <><p className="need">{say(CAREER[c].need, l)}</p><button className="main" disabled={busy} onClick={() => void game.apply(c)}>{say(J.apply, l)}</button></>}</article>)}{w.career === 'courier' && <Offers game={game} s={s} />}</>;
}
function Offers({ game, s }: P) {
  const l = s.settings.lang, w = s.purse.me!.work, busy = s.purse.busy, now = Math.floor(game.eco.now() / 600000); useTick(5000); useEffect(() => { if (now !== w.slot) void game.eco.connect(); }, [now, w.slot, game]);
  if (w.now) return <Current game={game} s={s} />;
  return <><h3>{say(J.offers, l)} <small>{w.left} {say(J.left, l)}</small></h3>{!game.inCity && <p>{say(J.inCity, l)}</p>}<div className="rows">{w.offers.map((o) => <div key={o.n}><span><b>{say(LOAD[o.kind], l)}</b><small>{from(game, o.from)} → {say(DOORSTEPS[o.to].name, l)} · {o.metres} m · {clock(o.secs)}</small><small><Coin n={o.pay} /> +{o.bonus} {say(J.onTime, l)}</small></span><button disabled={busy || !game.inCity || !w.left} onClick={() => void game.accept(o).then((a) => { if (a.ok) { if (s.phase === 'paused') game.resume(); else game.endTalk(); } })}>{say(J.accept, l)}</button></div>)}</div><p>{say(J.newSoon, l)}</p></>;
}
function Current({ game, s }: P) { const l = s.settings.lang, n = s.purse.me!.work.now!; const [sure, setSure] = useState(false); return <><h3>{say(J.now, l)}</h3><div className="rows"><div><span><b>{say(LOAD[n.kind], l)}</b><small>{from(game, n.from)} → {say(DOORSTEPS[n.to].name, l)}</small></span><button onClick={() => { game.mark(`drop-${n.collected ? n.to : n.from}`); if (s.phase === 'paused') game.resume(); else game.endTalk(); }}>{say(J.show, l)}</button></div></div><button className={sure ? 'warn' : ''} disabled={s.purse.busy} onBlur={() => setSure(false)} onClick={() => (sure ? void game.giveUp() : setSure(true))}>{say(J.stop, l)}</button></>; }
const RESULT: Record<string, Line> = { great: E.done, late: J.late, lost: J.lost, stopped: J.stopped };
export function WorkTab({ game, s }: P) {
  const l = s.settings.lang, me = s.purse.me; if (!me) return <Entry game={game} s={s} />; const w = me.work, go = (id: string) => { game.mark(id); game.resume(); };
  return <><Trouble s={s} /><h3>{say(J.yourJob, l)}</h3>{w.career ? <article className="career"><h3>{say(CAREER[w.career].name, l)}</h3><Standing s={s} c={w.career} />{w.career !== 'courier' && <div className="row"><span>{w.shifts} {say(J.shifts, l)}</span><button onClick={() => go(w.career === 'waiter' ? 'kitchen' : w.career === 'clerk' ? 'jobcentre' : 'grocer')}>{say(J.goWork, l)}</button></div>}{s.shift && <button onClick={() => { game.leaveShift(); game.resume(); }}>{say(J.leave, l)}</button>}</article> : <><p>{say(J.none, l)}</p><button onClick={() => go('jobcentre')}>{say(J.show, l)}</button></>}
    {w.career === 'courier' && <Offers game={game} s={s} />}
    <h3>{say(J.missions, l)}</h3><div className="rows">{QUESTS.map((q) => { const k = game.next(q), on = !!w.quests[q.id], shut = q.resident && me.home.lives !== 'asmara'; return <div key={q.id} className={k ? '' : 'over'}><span><b>{say(q.title, l)}</b><small>{say(q.kind, l)} · <Coin n={q.coins} /> · {q.xp} XP</small>{k && <small className="step">{shut ? say(H.only, l) : on ? say(k.step.say, l) : `${say(J.startAt, l)} ${'talk' in k.step ? say(TALK[k.step.talk].name, l) : ''}`}</small>}</span>{k && shut ? null : k ? <button onClick={() => { if (on) { game.lead(q); game.resume(); } else if ('talk' in k.step) go(PERSON_PLACE[k.step.talk]!); }}>{say(J.show, l)}</button> : <em>{say(J.finished, l)}</em>}</div>; })}</div>
    {w.last.length > 0 && <><h3>{say(J.last, l)}</h3><div className="rows">{w.last.map((d, i) => <div key={i}><span><b>{say(LOAD[d.kind as Load], l)} → {say(DOORSTEPS[d.to].name, l)}</b><small>{say(RESULT[d.result], l)}</small></span><em className={d.coins ? 'in' : ''}>{d.coins ? `+${d.coins}` : 0}</em></div>)}</div></>}</>;
}
/** The counter of the kitchen. The guest's wish is not shown here again: remember it. */
export function Dishes({ game, s }: P) { const l = s.settings.lang; return <div className="grid">{DISHES.map((d) => <button key={d} onClick={() => game.takeDish(d)}>{say(DISH[d], l)}</button>)}</div>; }
/** Packing goods and giving change in Gebre's shop. */
export function Till({ game, s }: P) {
  const l = s.settings.lang, sh = s.shift, [i, setI] = useState(0), [bag, setBag] = useState<Record<string, number>>({}), [change, setChange] = useState(0), [answers, setAnswers] = useState<unknown[]>([]); if (!sh) return null; const c = sh.sales[i], sum = Object.entries(bag).reduce((a, [k, q]) => a + SHELF[k] * q, 0);
  const next = () => { const all = [...answers, { items: bag, change }]; game.audio.tick(0.9); if (i + 1 < sh.sales.length) { setAnswers(all); setI(i + 1); setBag({}); setChange(0); } else { game.endTalk(); void game.endShift(all); } };
  return <><p><b>{say(J.customer, l)} {i + 1} / {sh.sales.length}.</b> {say(J.pack, l)}: {Object.entries(c.items).map(([k, q]) => `${q} ${say(WARE[k], l)}`).join(', ')}</p>
    <div className="grid ware">{Object.keys(SHELF).map((k) => <button key={k} aria-label={say(WARE[k], l)} onClick={() => { game.audio.tick(1.3); setBag({ ...bag, [k]: (bag[k] ?? 0) + 1 }); }}><b>{say(WARE[k], l)}</b><small><Coin n={SHELF[k]} /></small>{bag[k] ? <em>{bag[k]}</em> : null}</button>)}</div>
    <div className="row till"><span>{say(J.total, l)} <Coin n={sum} /></span><button disabled={!sum} onClick={() => { setBag({}); setChange(0); }}>{say(J.again, l)}</button></div>
    <p>{say(J.paid, l)} <Coin n={c.paid} />. {say(J.change, l)}</p><div className="change">{[-10, -1].map((n) => <button key={n} onClick={() => setChange(Math.max(0, change + n))}>{n}</button>)}<output>{change}</output>{[1, 10].map((n) => <button key={n} onClick={() => setChange(change + n)}>+{n}</button>)}</div>
    <button className="main" disabled={!sum || s.purse.busy} onClick={next}>{say(E.give, l)}</button></>;
}
