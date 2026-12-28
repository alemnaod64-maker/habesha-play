import { useState } from 'react';
import type { Game, Snapshot } from '../game';
import { FEES, PRICING, TRADES, WHOLESALE, isOpen, profit } from '../city/shop';
import { B, PRICE, TRADE, WARES } from '../i18n/business';
import { ITEM } from '../i18n/economy';
import { H } from '../i18n/home';
import { say } from '../village/dialogue';
import { Coin, Entry, Trouble } from './EcoPanel';

type P = { game: Game; s: Snapshot };
const Stars = ({ n }: { n: number }) => <b aria-label={`${n} / 3`} className="stars">{'●'.repeat(n)}{'○'.repeat(3 - n)}</b>;
/** Choosing and opening a business, at the door of the empty shop. */
function Choose({ game, s }: P) {
  const l = s.settings.lang, me = s.purse.me!, biz = me.business, home = me.home.lives === 'asmara', worked = me.home.worked;
  return <><p>{say(B.rules, l)}</p><ol className="way"><li className={home ? 'ok' : ''}><span><b>{say(H.live, l)} {game.placeName('asmara')}</b></span>{home && <em>✓</em>}</li><li className={worked >= FEES.worked ? 'ok' : ''}><span><b>{say(B.worked, l)}</b><small>{Math.min(worked, FEES.worked)} / {FEES.worked}</small></span>{worked >= FEES.worked && <em>✓</em>}</li></ol>
    <h3>{say(B.choose, l)}</h3>{TRADES.map((t) => { const k = biz.trades[t]; return <article key={t} className="career"><h3>{say(TRADE[t].name, l)} <Coin n={k.start} /></h3><p>{say(TRADE[t].text, l)}</p><p className="need">{say(TRADE[t].need, l)}</p><button className="main" disabled={s.purse.busy || !home || worked < FEES.worked || !k.can || me.coins < k.start} onClick={() => void game.openShop(t)}>{say(B.open, l)} · <Coin n={k.start} /></button></article>; })}</>;
}
function Rows({ s, items, right }: { s: Snapshot; items: [string, number][]; right?: (k: string, q: number) => React.ReactNode }) { const l = s.settings.lang; return <div className="rows">{items.map(([k, q]) => <div key={k}><span><b>{say(WARES[k].name, l)}</b><small><Coin n={s.purse.me!.business.goods[k]?.price ?? 0} /></small></span><em>{q}</em>{right?.(k, q)}</div>)}</div>; }
/** What the shop earned, day by day. */
function Books({ s }: { s: Snapshot }) {
  const l = s.settings.lang, days = s.purse.me!.business.books; if (!days.length) return <p>{say(B.noBooks, l)}</p>; const f = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
  return <><table className="books"><thead><tr><th>{say(B.date, l)}</th><th>{say(B.sales, l)}</th><th>{say(B.goods, l)}</th><th>{say(B.costs, l)}</th><th>{say(B.profit, l)}</th></tr></thead><tbody>{days.map((d) => <tr key={d.day}><td>{f.format(new Date(`${d.day}T12:00:00Z`))}</td><td>{d.sales}</td><td>−{d.goods}</td><td>−{d.costs}</td><td className={profit(d) < 0 ? 'minus' : 'plus'}>{profit(d)}</td></tr>)}</tbody></table><p>{say(B.note, l)}</p></>;
}
function Sure({ s, text, sure, run }: { s: Snapshot; text: React.ReactNode; sure: React.ReactNode; run: () => void }) { const [on, set] = useState(false); return <button className={on ? 'warn' : ''} disabled={s.purse.busy} onBlur={() => set(false)} onClick={() => (on ? run() : set(true))}>{on ? sure : text}</button>; }
/** The desk of the shop: serve, take the money, fill shelves, decide. */
export function Shopkeeper({ game, s }: P) {
  const l = s.settings.lang, me = s.purse.me!, biz = me.business, k = biz.shop, busy = s.purse.busy, now = game.eco.now(), do_ = (a: string, b: object = {}) => void game.act(a, b); if (!k) return <Choose game={game} s={s} />;
  const open = isOpen(biz, now), own = biz.owns.includes('shop'), stock = Object.entries(k.stock).sort(), helper = k.hired && k.hired > now ? (k.hired - now) / 3600000 : 0, harvest = Object.keys(me.items).filter((i) => biz.goods[i]?.own || (k.trade === 'cafe' && i === 'coffee')), rent = Math.max(0, (k.until - now) / 86400000), free = k.space - k.filled;
  return <><div className="numbers"><span>{say(B.till, l)}<Coin n={k.cash} /></span><span>{say(B.shelf, l)}<b>{k.filled} / {k.space}</b></span><span>{say(B.name, l)}<b>{k.rep}</b></span></div>
    {!open && <p className="trouble">{say(B.over, l)}</p>}
    {open && <button className="main" disabled={busy || (!s.serving && (!k.left || !stock.length))} onClick={() => void game.serveCustomers()}>{say(s.serving ? B.goOn : B.serve, l)}{!s.serving && ` · ${k.left} ${say(B.left, l)}`}</button>}
    <button disabled={busy || !k.cash} onClick={() => do_('takings')}>{say(B.take, l)} · <Coin n={k.cash} /></button>
    {k.crate && <p className="now">{say(k.porter ? B.coming : B.bring, l)}</p>}
    <h3>{say(B.shelf, l)}</h3>{stock.length ? <Rows s={s} items={stock} /> : <p>{say(B.empty, l)}</p>}{!k.crate && <button onClick={() => { game.mark('citymarket'); game.leavePanels(); }}>{say(B.market, l)}</button>}
    {harvest.length > 0 && open && <><h3>{say(B.own, l)}</h3><div className="rows">{harvest.map((i) => { const q = me.items[i], each = i === 'coffee' ? FEES.cups : 1, fit = Math.min(q, Math.floor(free / each)); return <div key={i}><span><b>{say(ITEM[i], l)} · {q}</b>{i === 'coffee' && <small>{say(B.cups, l)}</small>}</span><button disabled={busy || fit < 1} onClick={() => do_('shelve', { item: i, qty: fit })}>{say(B.shelve, l)}: {fit}</button></div>; })}</div></>}
    <h3>{say(B.prices, l)}</h3><div className="trio">{PRICING.map((p) => <button key={p} aria-pressed={k.pricing === p} disabled={busy || !open} onClick={() => do_('pricing', { to: p })}>{say(PRICE[p].name, l)}</button>)}</div><p>{say(PRICE[k.pricing].text, l)}</p>
    <h3>{say(B.help, l)}</h3><p>{helper > 0 ? <b>Robel · {say(B.until, l)} {helper > 48 ? `${Math.floor(helper / 24)} ${say(B.days, l)}` : `${Math.ceil(helper)} ${say(B.hours, l)}`}</b> : say(B.hire, l)}</p><div className="row">{[1, 7].map((d) => <button key={d} disabled={busy || !open || me.coins < FEES.wage * d} onClick={() => do_('hire', { days: d })}>{say(d === 1 ? B.day : B.week, l)} · <Coin n={FEES.wage * d} /></button>)}</div>
    <h3>{say(B.grow, l)} <small>{say(B.rank, l)} {biz.rank} / 5</small></h3><div className="rows">{(['shelves', 'decor'] as const).map((u) => { const n = k[u], next = n + 1, cost = FEES[u][next - 1]; return <div key={u}><span><b>{say(B[u], l)}</b><small><Stars n={n} /> {say(u === 'shelves' ? B.shelvesWhy : B.decorWhy, l)}{n < 3 && biz.rank < next ? ` · ${say(B.needs, l)} ${next}` : ''}</small></span>{n < 3 ? <button disabled={busy || !open || biz.rank < next || me.coins < cost} onClick={() => do_('upgrade', { what: u })}><Coin n={cost} /></button> : <em>{say(B.full, l)}</em>}</div>; })}</div>
    <h3>{say(B.place, l)}</h3>{own ? <><p>{say(B.owned, l)}</p><Sure s={s} text={say(B.sell, l)} sure={<>{say(B.sell, l)} · <Coin n={Math.floor(FEES.shop * 0.7)} /></>} run={() => do_('disown', { what: 'shop' })} /></> : <><p>{say(B.rent, l)}: {Math.ceil(rent)} {say(B.days, l)}</p><div className="row"><button className={open ? '' : 'main'} disabled={busy || me.coins < FEES.rent} onClick={() => do_('lease')}>{say(B.more, l)} · <Coin n={FEES.rent} /></button><button disabled={busy || biz.rank < 2 || me.coins < FEES.shop} onClick={() => do_('purchase', { what: 'shop' })}>{say(B.buyShop, l)} · <Coin n={FEES.shop} /></button></div>{biz.rank < 2 && <p className="need">{say(B.buyShop, l)}: {say(B.needs, l)} 2</p>}</>}
    <h3>{say(B.books, l)}</h3><Books s={s} /><Sure s={s} text={say(B.close, l)} sure={<>{say(B.closeSure, l)} <Coin n={Math.floor(biz.trades[k.trade].start * 0.4) + k.cash + k.worth} /></>} run={() => do_('close')} /></>;
}
/** The page "Business" in the menu: how it goes, from anywhere. */
export function BusinessTab({ game, s }: P) {
  const l = s.settings.lang, me = s.purse.me; if (!me) return <Entry game={game} s={s} />; const biz = me.business, k = biz.shop, go = (id: string) => { game.mark(id); game.resume(); }, now = game.eco.now();
  return <><Trouble s={s} />{k ? <article className="career"><h3>{say(TRADE[k.trade].name, l)}</h3><div className="numbers"><span>{say(B.till, l)}<Coin n={k.cash} /></span><span>{say(B.shelf, l)}<b>{k.filled} / {k.space}</b></span><span>{say(B.name, l)}<b>{k.rep}</b></span></div>{!isOpen(biz, now) ? <p>{say(B.over, l)}</p> : !k.filled && <p>{say(B.empty, l)}</p>}<div className="row"><button onClick={() => go('myshop')}>{say(B.show, l)}</button></div></article> : <><p>{say(B.none, l)}</p><button onClick={() => go('myshop')}>{say(B.show, l)}</button></>}
    <h3>{say(B.rank, l)} {biz.rank} / 5</h3><p>{say(B.total, l)}: <Coin n={biz.profit} /></p>{(k || biz.books.length > 0) && <><h3>{say(B.books, l)}</h3><Books s={s} /></>}
    {biz.top.length > 0 && <><h3>{say(B.top, l)}</h3><ol className="ranks">{biz.top.map((p, i) => <li key={i} className={p.me ? 'me' : ''}><span>{i + 1}</span><b>{p.name}</b><small>{p.trade ? say(TRADE[p.trade].name, l) : ''}</small><em>{p.profit}</em></li>)}</ol></>}</>;
}
/** Buying goods wholesale at a market counter. */
export function Wholesale({ game, s, at }: P & { at: string }) {
  const l = s.settings.lang, me = s.purse.me!, biz = me.business, k = biz.shop, [want, setWant] = useState<Record<string, number>>({}); if (!k || WHOLESALE[k.trade] !== at) return null; if (k.crate) return <><h3>{say(B.buy, l)}</h3><p className="now">{say(k.porter ? B.coming : B.bring, l)}</p></>;
  const list = Object.entries(biz.goods).filter(([, g]) => !g.own).sort((x, y) => x[1].cost - y[1].cost), n = Object.values(want).reduce((a, q) => a + q, 0), cost = Object.entries(want).reduce((a, [i, q]) => a + biz.goods[i].cost * q, 0), free = k.space - k.filled, put = (i: string, d: number) => setWant({ ...want, [i]: Math.max(0, (want[i] ?? 0) + d) }), step = k.trade === 'clothes' ? 1 : 5, busy = s.purse.busy;
  const buy = (porter: boolean) => void game.buyStock(Object.fromEntries(Object.entries(want).filter(([, q]) => q > 0)), porter).then((ok) => ok && setWant({}));
  return <><h3>{say(B.buy, l)} <small>{say(B.room, l)}: {free - n}</small></h3><div className="rows stockUp">{list.map(([i, g]) => <div key={i}><span><b>{say(WARES[i].name, l)}</b><small><Coin n={g.cost} /> {say(B.pays, l)} <Coin n={g.price} /></small></span><button aria-label={`− ${say(WARES[i].name, l)}`} disabled={!want[i]} onClick={() => put(i, -step)}>−</button><em>{want[i] ?? 0}</em><button aria-label={`+ ${say(WARES[i].name, l)}`} disabled={n + step > free} onClick={() => put(i, step)}>+</button></div>)}</div>
    <button className="main" disabled={busy || !n || cost > me.coins} onClick={() => buy(false)}>{say(B.carry, l)} · <Coin n={cost} /></button><button disabled={busy || !n || cost + FEES.porter > me.coins} onClick={() => buy(true)}>{say(B.porter, l)} · <Coin n={cost + FEES.porter} /></button></>;
}
/** One customer after the other. The words say what is needed, not its name. */
export function Counter({ game, s }: P) {
  const l = s.settings.lang, v = s.serving, biz = s.purse.me!.business, [pick, setPick] = useState<string | null>(null), [qty, setQty] = useState(1); if (!v || !biz.shop) return null; const c = v.orders[v.i], goods = Object.keys(biz.goods).filter((g) => v.orders.some((o) => o.item === g) || biz.shop!.stock[g]).sort();
  return <><p><b>{say(B.customer, l)} {v.i + 1} / {v.orders.length}</b></p><blockquote key={v.i}>{say(WARES[c.item].wish, l)} <b>× {c.qty}</b></blockquote><div className="grid ware">{goods.map((g) => <button key={g} aria-pressed={pick === g} onClick={() => { game.audio.tick(1.2); setPick(g); }}><b>{say(WARES[g].name, l)}</b></button>)}</div>
    <div className="change three"><button aria-label="−" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><output>{qty}</output><button aria-label="+" onClick={() => setQty(Math.min(5, qty + 1))}>+</button></div><button className="main" disabled={!pick || s.purse.busy} onClick={() => { game.handTo({ item: pick!, qty }); setPick(null); setQty(1); }}>{say(B.give, l)}</button></>;
}
/** Buying the furnished flat for good, at Weyni's desk. */
export function Flat({ game, s }: P) {
  const l = s.settings.lang, me = s.purse.me!, biz = me.business; if (me.home.lives !== 'asmara') return null; if (biz.owns.includes('home')) return <article className="career"><p>{say(B.buyHomeWhy, l)}</p><Sure s={s} text={say(B.sell, l)} sure={<>{say(B.sell, l)}?</>} run={() => void game.act('disown', { what: 'home' })} /></article>;
  return <article className="career"><h3>{say(B.buyHome, l)} <Coin n={biz.homePrice} /></h3><p>{say(B.buyHomeWhy, l)}</p><button disabled={s.purse.busy || me.coins < biz.homePrice} onClick={() => void game.act('purchase', { what: 'home' })}>{say(B.buyHome, l)} · <Coin n={biz.homePrice} /></button></article>;
}
