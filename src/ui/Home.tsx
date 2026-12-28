import { useState } from 'react';
import type { Game, Snapshot } from '../game';
import { ROOM_IDS, TRAY, TRAYS, daysLeft, housed, steps, type RoomId, type Tray } from '../city/home';
import { H, ROOM, STEP } from '../i18n/home';
import { J } from '../i18n/work';
import { E } from '../i18n/economy';
import { growth } from '../server/economy';
import { TALK, say, type PersonId } from '../village/dialogue';
import { B } from '../i18n/business';
import { Flat } from './Business';
import { Coin, Entry, Trouble } from './EcoPanel';

type P = { game: Game; s: Snapshot };
/** The steps to the city, each with what is done and where to go next. */
function Way({ game, s, go }: P & { go: (id: string) => void }) {
  const l = s.settings.lang, list = steps(s.purse.me!, game.eco.now()), next = list.find((k) => !k.done);
  return <ol className="way">{list.map((k) => <li key={k.id} className={k.done ? 'ok' : ''} aria-current={k === next ? 'step' : undefined}><span><b>{say(STEP[k.id], l)}{k.id === 'level' ? ` ${k.want}` : ''}</b>{!k.done && k.want > 1 && <small>{k.have} / {k.want}</small>}</span>{k.done ? <em aria-label={say(E.done, l)}>✓</em> : k === next && <button onClick={() => go(k.mark)}>{say(J.show, l)}</button>}</li>)}</ol>;
}
const Left = ({ game, s }: P) => { if (s.purse.me!.business.owns.includes('home')) return <p><b>{say(B.owned, s.settings.lang)}</b></p>; const l = s.settings.lang, h = s.purse.me!.home, d = daysLeft(h, game.eco.now()); return h.room ? <p>{d > 0 ? <><b>{say(ROOM[h.room].name, l)}</b> · {Math.ceil(d)} {say(H.left, l)}</> : say(H.over, l)}</p> : null; };
/** The page "Home": where you live, your room, and how the village is doing while you are away. */
export function HomeTab({ game, s }: P) {
  const l = s.settings.lang, me = s.purse.me; if (!me) return <Entry game={game} s={s} />; const h = me.home, now = game.eco.now(), go = (id: string) => { game.mark(id); game.resume(); }, ripe = me.plots.filter((p) => p.state === 'growing' && growth(p, now) >= 1).length, grow = me.plots.filter((p) => p.state === 'growing').length - ripe;
  return <><Trouble s={s} /><p className="lives">{say(H.live, l)} <b>{game.placeName(h.lives === 'asmara' ? 'asmara' : 'adi-felema')}</b></p>
    {h.room && <article className="career"><h3>{say(H.yours, l)}</h3><Left game={game} s={s} /><div className="row"><button onClick={() => go(housed(h, now) ? 'myroom' : 'pension')}>{say(J.show, l)}</button></div></article>}
    {h.lives === 'village' ? <><h3>{say(H.way, l)}</h3><p>{say(H.why, l)}</p><Way game={game} s={s} go={go} /></> : <p>{say(H.gains, l)}</p>}
    <h3>{say(H.village, l)}</h3><article className="village"><p>{say(H.fields, l)}: {ripe} {say(H.ripe, l)} · {grow} {say(H.growing, l)} · {me.plots.length - ripe - grow} {say(H.empty, l)}</p><p>{say(H.record, l)}: <Coin n={h.given} /></p></article>{game.inCity && <button onClick={() => go('busstop')}>{say(H.bus, l)}</button>}
    <p>{say(H.residents, l)}: {h.residents}</p></>;
}
/** Weyni's desk: rooms, paying ahead, and the decision to move. */
export function Pension({ game, s }: P) {
  const l = s.settings.lang, me = s.purse.me!, h = me.home, busy = s.purse.busy, now = game.eco.now(), open = housed(h, now), list = steps(me, now), ready = list.slice(0, 5).every((k) => k.done);
  return <><Left game={game} s={s} />
    {h.lives === 'village' && (ready ? <article className="career"><p>{say(H.moveWhy, l)}</p><button className="main" disabled={busy} onClick={() => void game.moveToCity()}>{say(H.move, l)}</button></article> : <Way game={game} s={s} go={(id) => { game.mark(id); game.endTalk(); }} />)}
    <Flat game={game} s={s} />{!me.business.owns.includes('home') && <h3>{say(H.rooms, l)} <small>{say(H.week, l)}</small></h3>}{!me.business.owns.includes('home') && ROOM_IDS.map((r: RoomId) => { const c = h.rooms[r], mine = h.room === r; return <article key={r} className="career"><h3>{say(ROOM[r].name, l)} <Coin n={c.price} /></h3><p>{say(ROOM[r].text, l)} {c.xp} {say(H.xp, l)}.</p><button className={mine ? '' : 'main'} disabled={busy || !h.letter || me.coins < c.pay} onClick={() => void game.rent(r)}>{say(mine ? (open ? H.more : H.rent) : open ? H.change : H.rent, l)} · <Coin n={c.pay} /></button></article>; })}{!me.business.owns.includes('home') && <p>{say(H.fair, l)}</p>}</>;
}
/** Office work: one letter after the other into the right tray. */
export function Post({ game, s }: P) {
  const l = s.settings.lang, sh = s.shift, [all, setAll] = useState<Tray[]>([]), n = all.length; if (!sh) return null; const to = sh.mail[n]?.to; if (!to) return null; const name = to in TALK ? say(TALK[to as PersonId].name, l) : game.placeName(to);
  const put = (t: Tray) => { const next = [...all, t]; game.audio.tick(1.1); if (next.length < sh.mail.length) setAll(next); else { game.endTalk(); void game.endShift(next); } };
  return <><p>{say(H.tray, l)}</p><div className="envelope" key={n}><small>{say(H.letterTo, l)} · {n + 1} / {sh.mail.length}</small><b>{name}</b></div><div className="grid">{TRAYS.map((t) => <button key={t} onClick={() => put(t)}>{say(TRAY[t], l)}</button>)}</div></>;
}
