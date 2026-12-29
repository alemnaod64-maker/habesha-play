import { K } from '../i18n/casino';
import { FOOD_NAME } from '../cars/cars';
import { checkCode, emailPossible, looksLikeEmail, sendCode } from '../server/email';
import type { Line } from '../village/dialogue';
import { Casino } from './Casino';
import { C } from '../i18n/cars';
import { Caught, Dealer } from './Cars';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Game, Panel, Snapshot } from '../game';
import { E, ITEM, SEASON, SHOP, TROUBLE } from '../i18n/economy';
import { translate } from '../i18n/text';
import { CROPS, growth, showCode, thirsty } from '../server/economy';
import { GOODS } from '../village/farm';
import { say } from '../village/dialogue';
import { J } from '../i18n/work';
import { B } from '../i18n/business';
import { Counter, Shopkeeper, Wholesale } from './Business';
import { H } from '../i18n/home';
import { Pension, Post } from './Home';
import { Centre, Dishes, Till } from './Work';
import { BusList, Counter as TradeCounter, SignPanel } from './Towns';
import { TRADER, T } from '../i18n/towns';
import type { TownId } from '../towns/kit';

export const Coin = ({ n }: { n: number }) => <span className="coin"><i />{n}</span>;
export function Trouble({ s }: { s: Snapshot }) { const e = s.purse.error, l = s.settings.lang; return e ? <p className="trouble" role="alert">{say(TROUBLE[e] ?? TROUBLE.other, l)}</p> : null; }
/** Opening an account, coming back with a code, or connecting again. */
/** Email: ask for a code, type it, and sign in (or link this game to the email). */
export function Email({ game, s, link }: { game: Game; s: Snapshot; link?: boolean }) {
  const l = s.settings.lang, [mail, setMail] = useState(''), [code, setCode] = useState(''), [name, setName] = useState(s.look.name), [step, setStep] = useState<'mail' | 'code'>('mail'), [note, setNote] = useState<Line | null>(null), [wait, setWait] = useState(false), [needName, setNeedName] = useState(false);
  if (!emailPossible()) return <p className="note">{say(E.emailApp, l)}</p>;
  const send = async () => { setWait(true); const r = await sendCode(mail); setWait(false); if (r === 'sent') { setStep('code'); setNote(null); } else setNote(r === 'slow' ? E.emailSlow : r === 'offline' ? TROUBLE.offline ?? E.badCode : E.badCode); };
  const go = async () => { setWait(true); const pass = await checkCode(mail, code); if (!pass) { setWait(false); setNote(E.badCode); return; } if (link) { await game.eco.emailLink(pass); setWait(false); return; } const a = await game.eco.emailLogin(pass, needName ? name : undefined); setWait(false); if (a.error === 'name') { setNeedName(true); setNote(null); return; } if (a.token && a.save) await game.enterSave(a.save); };
  return <div className="email"><h3>{say(link ? E.linkEmail : E.email, l)}</h3>{!link && <p>{say(E.emailWhy, l)}</p>}{note && <p className="warnText">{say(note, l)}</p>}
    {step === 'mail' ? <><label>{say(E.email, l)}<input id="account-email" type="email" inputMode="email" autoComplete="email" value={mail} onChange={(e) => setMail(e.target.value)} /></label><button className="main" disabled={wait || !looksLikeEmail(mail)} onClick={() => void send()}>{say(wait ? E.waiting : E.sendCode, l)}</button></>
      : <><p>{say(E.codeSent, l)} <b>{mail.trim()}</b></p><label>{say(E.emailCode, l)}<input id="email-code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(e) => setCode(e.target.value)} /></label>{needName && <label>{say(E.newName, l)}<input id="email-name" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} /></label>}<button className="main" disabled={wait || code.replace(/\D/g, '').length < 6 || (needName && !name.trim())} onClick={() => void go()}>{say(wait ? E.waiting : E.signIn, l)}</button><button onClick={() => { setStep('mail'); setCode(''); }}>{say(E.sendCode, l)}</button></>}
  </div>;
}
export function Entry({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, [name, setName] = useState(s.look.name), [code, setCode] = useState(''), [old, setOld] = useState(false), busy = s.purse.busy;
  if (s.purse.status === 'away') return <><Trouble s={s} /><button className="main" disabled={busy} onClick={() => void game.eco.connect()}>{say(busy ? E.waiting : E.reach, l)}</button></>;
  return <div className="entry"><h3>{say(E.noAccount, l)}</h3><p>{say(E.why, l)}</p><Trouble s={s} />{old ? <><label>{say(E.code, l)}<input id="account-code" value={code} autoComplete="off" spellCheck={false} maxLength={60} onChange={(e) => setCode(e.target.value)} /></label><button className="main" disabled={busy || !code} onClick={() => void game.enterCode(code)}>{say(busy ? E.waiting : E.enter, l)}</button></>
    : <><label>{say(E.name, l)}<input id="account-name" value={name} maxLength={20} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label><p>{say(E.seen, l)}</p><button className="main" disabled={busy || !name.trim()} onClick={() => void game.eco.join(name)}>{say(busy ? E.waiting : E.open, l)}</button></>}
    <button onClick={() => setOld(!old)}>{say(old ? E.open : E.haveCode, l)}</button><details className="how"><summary>{say(E.haveEmail, l)}</summary><Email game={game} s={s} /></details></div>;
}
export function Code({ game, s }: { game: Game; s: Snapshot }) { const [on, set] = useState(false), l = s.settings.lang; return <div className="code"><h3>{say(E.code, l)}</h3><p>{say(E.codeWhy, l)}</p>{on ? <output>{showCode(game.eco.code ?? '')}</output> : <button onClick={() => set(true)}>{say(E.showCode, l)}</button>}</div>; }

/** Food deliveries of the day. */
function Food({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, jobs = s.purse.me?.food ?? [];
  return <><details className="how"><summary>{say(K.how, l)}</summary><p>{say(C.foodWhy, l)}</p></details><div className="rows">{jobs.map((j) => <div key={j.n} className={j.done ? 'over' : ''}><span><b>{say(FOOD_NAME[j.to] ?? ['', '', ''], l)}</b><small>{j.metres} m · <Coin n={j.pay} /></small></span>{j.done ? <em>{say(E.done, l)}</em> : game.food?.n === j.n ? <em>{say(C.onWay, l)}</em> : <button disabled={s.purse.busy || !!game.food} onClick={() => void game.startFood(j.n)}>{say(C.deliver2, l)}</button>}</div>)}</div></>;
}
export function EcoPanel({ game, s, panel }: { game: Game; s: Snapshot; panel: Extract<Panel, { kind: 'plot' | 'shop' | 'bus' | 'trader' | 'sign' | 'dish' | 'till' | 'post' | 'counter' | 'dealer' | 'caught' | 'casino' | 'food' }> }) {
  const l = s.settings.lang, me = s.purse.me, box = useRef<HTMLDivElement>(null), title = panel.kind === 'plot' ? `${say(E.field, l)} ${panel.n}` : panel.kind === 'bus' ? say(E.bus, l) : panel.kind === 'trader' ? say(TRADER[game.area as TownId]?.role ?? T.trader, l) : panel.kind === 'sign' ? game.signName(panel.id) : panel.kind === 'dish' ? say(J.dishes, l) : panel.kind === 'till' ? say(SHOP.agrocer, l) : panel.kind === 'post' ? say(H.office, l) : panel.kind === 'counter' ? say(B.what, l) : panel.kind === 'food' ? say(C.food, l) : panel.kind === 'dealer' ? say(C.dealer, l) : panel.kind === 'casino' ? say(K.casino, l) : panel.kind === 'caught' ? say(C.caught, l) : say(SHOP[panel.goods], l);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  return <div className="talk eco" role="dialog" aria-label={title} tabIndex={-1} ref={box}>
    <h2>{title}{me && <small><Coin n={me.coins} /> {say(SEASON[me.season], l)}</small>}</h2>
    {panel.kind === 'bus' ? <Bus game={game} s={s} /> : panel.kind === 'sign' ? <SignPanel s={s} id={panel.id} /> : !me ? <Entry game={game} s={s} /> : <><Trouble s={s} />{panel.kind === 'trader' ? <TradeCounter game={game} s={s} /> : panel.kind === 'plot' ? <PlotWork game={game} s={s} n={panel.n} /> : panel.kind === 'dish' ? <Dishes game={game} s={s} /> : panel.kind === 'till' ? <Till game={game} s={s} /> : panel.kind === 'post' ? <Post game={game} s={s} /> : panel.kind === 'counter' ? <Counter game={game} s={s} /> : panel.kind === 'food' ? <Food game={game} s={s} /> : panel.kind === 'dealer' ? <Dealer game={game} s={s} /> : panel.kind === 'casino' ? <Casino game={game} s={s} /> : panel.kind === 'caught' ? <Caught s={s} fine={panel.fine} /> : panel.goods === 'ashop' ? <Shopkeeper game={game} s={s} /> : panel.goods === 'ajobs' ? <Centre game={game} s={s} /> : panel.goods === 'apension' ? <Pension game={game} s={s} /> : <Shop game={game} s={s} goods={panel.goods} />}</>}
    {panel.kind !== 'till' && panel.kind !== 'post' && <button className="bye" onClick={() => game.endTalk()}>{translate(l, 'close')}</button>}
  </div>;
}
const time = (ms: number) => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
function PlotWork({ game, s, n }: { game: Game; s: Snapshot; n: number }) {
  const l = s.settings.lang, me = s.purse.me!, c = s.purse.catalog!, p = game.eco.plot(n), busy = s.purse.busy, [, tick] = useState(0); useEffect(() => { const i = setInterval(() => tick((k) => k + 1), 500); return () => clearInterval(i); }, []);
  const seek = (id: string, text: ReactNode) => <button className="seek" onClick={() => { game.mark(id); game.endTalk(); }}>{text}<small>{say(E.show, l)}</small></button>;
  if (!p) { const next = n === 1 || !!game.eco.plot(n - 1), cost = c.plots[n - 1]; return <><p>{say(next ? E.notYours : E.first, l)}</p>{next && <button className="main" disabled={busy || cost > me.coins} onClick={() => void game.act('plot', { n })}>{say(E.take, l)} · {cost ? <Coin n={cost} /> : say(E.free, l)}</button>}</>; }
  if (p.state === 'rough') return <><p>{say(E.rough, l)}</p><button className="main" disabled={busy} onClick={() => { game.audio.thud(); void game.act('plough', { n }); }}>{say(E.plough, l)}</button></>;
  if (p.state === 'ready') return <><p>{say(E.ready, l)}</p><div className="rows">{CROPS.map((k) => { const have = game.eco.has(`${k}-seed`); return <div key={k}><span><b>{say(ITEM[k], l)}</b><small>{c.crops[k].minutes} {say(E.min, l)} · {have} {say(E.bags, l)}</small></span><button disabled={busy || !have} onClick={() => void game.act('plant', { n, crop: k })}>{say(E.sow, l)}</button></div>; })}</div>{seek('market', say(E.seedShop, l))}</>;
  const now = game.eco.now(), g = growth(p, now), dry = thirsty(p, now);
  return <><p><b>{say(ITEM[p.crop!], l)}</b> · {g >= 1 ? say(E.ripe, l) : `${say(E.ripeIn, l)} ${time(p.ripe! - now)}`}</p><div className="grow" role="meter" aria-valuenow={Math.round(g * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={say(ITEM[p.crop!], l)}><i style={{ width: `${g * 100}%` }} /></div>
    {g >= 1 ? <button className="main" disabled={busy} onClick={() => void game.act('harvest', { n })}>{say(E.harvest, l)}</button> : <><p>{say(E.watered, l)} {p.watered} / {p.need}. {say(dry ? E.thirsty : E.later, l)}</p>{dry && (me.water > 0 ? <button className="main" disabled={busy} onClick={() => { game.audio.tick(0.6); void game.act('water', { n }); }}>{say(E.waterIt, l)} ({me.water} / {me.jar})</button> : seek('spring', say(E.fillAt, l)))}</>}</>;
}
function Bus({ game, s }: { game: Game; s: Snapshot }) { const l = s.settings.lang, me = s.purse.me; if (game.area === 'village' || game.area === 'asmara') return <><BusList game={game} s={s} />{me && me.home.lives === 'asmara' && <p><small>{say(H.gains, l)}</small></p>}</>; return <BusList game={game} s={s} />; }
function Shop({ game, s, goods }: { game: Game; s: Snapshot; goods: keyof typeof GOODS }) {
  const l = s.settings.lang, me = s.purse.me!, c = s.purse.catalog!, busy = s.purse.busy;
  return <><Wholesale game={game} s={s} at={goods} />{(goods === 'grain' || goods === 'amarket') && <><h3>{say(E.sell, l)}</h3><div className="rows">{CROPS.map((k) => { const q = game.eco.has(k); return <div key={k}><span><b>{say(ITEM[k], l)}</b><small><Coin n={(goods === 'amarket' ? me.cityPrices : me.prices)[k]} /> {say(E.each, l)} · {say(E.youHave, l)} {q}</small></span><button disabled={busy || !q} onClick={() => void game.act('sell', { item: k, qty: 1 })}>1</button><button disabled={busy || q < 2} onClick={() => void game.act('sell', { item: k, qty: Math.min(50, q) })}>{say(E.all, l)}</button></div>; })}</div><p>{say(E.priceNote, l)}</p></>}
    {GOODS[goods].length > 0 && <h3>{say(E.buy, l)}</h3>}<div className="rows">{GOODS[goods].map((k) => { const i = c.items[k], q = game.eco.has(k); return <div key={k}><span><b>{say(ITEM[k], l)}</b><small><Coin n={i.price} />{i.once ? '' : ` · ${say(E.youHave, l)} ${q}`}</small></span>{i.once ? <button disabled={busy || q > 0 || me.coins < i.price} onClick={() => void game.act('buy', { item: k, qty: 1 })}>{say(q ? E.owned : E.buy, l)}</button> : [1, 5].map((n) => <button key={n} disabled={busy || me.coins < i.price * n} onClick={() => void game.act('buy', { item: k, qty: n })}>+{n}</button>)}</div>; })}</div></>;
}
