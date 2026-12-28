/** Friends by code, days of the year, today's trade orders and the bicycle. Every amount comes from the server. */
import { useState } from 'react';
import type { Game, Snapshot } from '../game';
import { ITEM } from '../i18n/economy';
import { S } from '../i18n/social';
import { AREA } from '../i18n/towns';
import { say } from '../village/dialogue';
import { Coin, Trouble } from './EcoPanel';
import type { AreaId } from '../towns/kit';

export function BikeButton({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, me = s.purse.me; if (!me) return null; const left = me.bike ? Math.max(0, Math.ceil((me.bike - game.eco.now()) / 60000)) : 0;
  return left > 0 ? <p>{say(S.bikeLeft, l)}: <b>{left}</b></p> : <><button className="main" disabled={s.purse.busy || me.coins < 8} onClick={() => void game.act('rentBike', { what: 'bicycle' })}>{say(S.bike, l)} · <Coin n={8} /></button><p><small>{say(S.bikeWhy, l)}</small></p></>;
}
export function Orders({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, me = s.purse.me; if (!me?.orders) return null;
  return <><h3>{say(S.orders, l)}</h3><p><small>{say(S.ordersWhy, l)}</small></p><div className="rows">{me.orders.map((o) => { const here = game.area === o.town, have = game.eco.has(o.item); return <div key={o.n}><span><b>{o.qty} × {say(ITEM[o.item], l)}</b><small>{say(S.inTown, l)} {say(AREA[o.town as AreaId], l)} · <Coin n={o.pay} />{o.done ? ` · ${say(S.done, l)}` : ''}</small></span><button disabled={s.purse.busy || o.done || !here || have < o.qty} onClick={() => void game.act('order', { n: o.n })}>{say(o.done ? S.done : S.deliver, l)}</button></div>; })}</div></>;
}
export function TodayTab({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, me = s.purse.me; if (!me) return <p>{say(S.none, l)}</p>;
  return <><Trouble s={s} /><Orders game={game} s={s} /><h3>{say(S.events, l)}</h3><p><small>{say(S.eventsNote, l)}</small></p><div className="rows">{(me.events ?? []).map((e) => <div key={e.id}><span><b>{say(S[e.id as 'meskel'], l)}</b><small>{e.open ? say(S.today, l) : `${say(S.next, l)}: ${e.start}`} · <Coin n={e.coins} /> +{e.xp} XP{e.claimed ? ` · ${say(S.taken, l)}` : ''}</small></span><button disabled={s.purse.busy || !e.open || e.claimed} onClick={() => void game.act('event', { id: e.id })}>{say(e.claimed ? S.taken : S.take, l)}</button></div>)}</div></>;
}
export function FriendsTab({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, me = s.purse.me, [code, setCode] = useState(''); if (!me?.social) return <p>{say(S.none, l)}</p>; const f = me.social;
  return <><Trouble s={s} /><h3>{say(S.yourCode, l)}</h3><output className="friendcode">{f.code}</output><p><small>{say(S.codeWhy, l)}</small></p>
    {f.incoming.map((x) => <div className="rows" key={x.code}><div><span><b>{x.name}</b><small>{say(S.incoming, l)}</small></span><button disabled={s.purse.busy} onClick={() => void game.act('friendYes', { code: x.code })}>{say(S.yes, l)}</button><button disabled={s.purse.busy} onClick={() => void game.act('friendNo', { code: x.code })}>{say(S.no, l)}</button></div></div>)}
    <label>{say(S.codeOf, l)}<input id="friend-code" value={code} maxLength={8} autoComplete="off" spellCheck={false} onChange={(e) => setCode(e.target.value.toUpperCase())} /></label><button className="main" disabled={s.purse.busy || code.length !== 8} onClick={() => { void game.act('friendAsk', { code }).then(() => setCode('')); }}>{say(S.add, l)}</button>{f.asked.length > 0 && <p><small>{say(S.asked, l)}: {f.asked.length}</small></p>}
    <h3>{say(S.list, l)}</h3>{f.friends.length === 0 ? <p>{say(S.none, l)}</p> : <div className="rows">{f.friends.map((x, i) => <div key={x.code}><span><b>{i + 1}. {x.name}</b><small>{say(S.level, l)} {x.level} · {x.xp} XP · {say(S.wins, l)} {x.wins}</small></span><button disabled={s.purse.busy} onClick={() => void game.act('friendNo', { code: x.code })}>{say(S.drop, l)}</button></div>)}</div>}
    <p><small>{say(S.online, l)}</small></p></>;
}
