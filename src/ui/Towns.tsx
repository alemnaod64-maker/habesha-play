/** The bus list, the trader's counter, the signs and the Travel page. Every amount comes from the server. */
import { useState } from 'react';
import type { Game, Snapshot } from '../game';
import { E, ITEM } from '../i18n/economy';
import { AREA, SIGN, T, TRADER } from '../i18n/towns';
import { TOWN_IDS, defOf, type AreaId, type TownId } from '../towns/kit';
import { WARES, wareAt } from '../towns/wares';
import { say } from '../village/dialogue';
import { Coin, Trouble } from './EcoPanel';
import { BikeButton, Orders } from './Social';

const ORDER: AreaId[] = ['village', 'asmara', ...TOWN_IDS];
const isReal = (id: AreaId) => id !== 'geza-awlie' && id !== 'hilat-dom' && id !== 'village';
const geo = (id: AreaId) => (id === 'village' ? { lat: 15.33, lon: 38.93, off: [-0.1, -0.1] } : id === 'geza-awlie' ? { lat: 14.89, lon: 38.82, off: [0.12, 0.14] } : id === 'hilat-dom' ? { lat: 15.55, lon: 37.88, off: [0.12, 0.14] } : id === 'asmara' ? { lat: 15.33, lon: 38.93, off: [0, 0] } : { lat: defOf(id as TownId).geo![0], lon: defOf(id as TownId).geo![1], off: [0, 0] });
/** Where the bus can go from here, with the fare of each ride. */
export function BusList({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, me = s.purse.me, here = game.area, fares = me?.travel?.fares;
  return <><Trouble s={s} /><p>{say(me ? T.fareHow : T.noAccount, l)}</p><div className="rows">{ORDER.filter((id) => id !== here).map((id) => { const fare = fares?.[id] ?? (me ? undefined : 0); return <div key={id}><span><b>{say(AREA[id], l)}</b><small>{say(isReal(id) ? T.real : T.invented, l)}{id === 'village' ? '' : ''}</small></span>{fare !== undefined && <Coin n={me ? Math.min(fare, me.coins) : 0} />}<button className="go" disabled={s.purse.busy} onClick={() => void game.takeBus(id)}>{say(T.go, l)}</button></div>; })}</div>{here !== 'village' && <BikeButton game={game} s={s} />}</>;
}
const pieces = (n: number) => `${n}`;
/** What is sold here and what can be sold here. */
export function Counter({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, me = s.purse.me!, tr = me.travel, here = game.area as TownId, own = wareAt(here), busy = s.purse.busy, t = TRADER[here];
  if (!tr) return <p>{say(T.elsewhere, l)}</p>;
  const room = tr.cargoMax - tr.cargo, carried = WARES.filter((w) => game.eco.has(w.id) > 0);
  return <><p><b>{say(t.name, l)}</b> · {say(t.role, l)}</p><p>{say(t.words, l)}</p><Trouble s={s} />
    {own && <><h3>{say(T.buy, l)}</h3><div className="rows"><div><span><b>{say(ITEM[own.id], l)}</b><small>{say(T.home, l)} · <Coin n={tr.wares[own.id]?.cost ?? 0} /> {say(T.each, l)}</small></span><button disabled={busy || room < 1} onClick={() => void game.buyWare(own.id, 1)}>1</button><button disabled={busy || room < 5} onClick={() => void game.buyWare(own.id, Math.min(5, room))}>5</button><button disabled={busy || room < 2} onClick={() => void game.buyWare(own.id, room)}>{say(E.all, l)}</button></div></div></>}
    <h3>{say(T.cargo, l)} · {tr.cargo} / {tr.cargoMax}</h3>{carried.length === 0 ? <p>{say(T.cargoNone, l)}</p> : <div className="rows">{carried.map((w) => { const q = game.eco.has(w.id), unit = tr.wares[w.id]?.here, ok = unit !== null && unit !== undefined && w.home !== here; return <div key={w.id}><span><b>{say(ITEM[w.id], l)}</b><small>{pieces(q)} · {ok ? <><Coin n={Math.floor(unit!)} /> {say(T.each, l)}</> : say(T.home, l)}</small></span><button disabled={busy || !ok} onClick={() => void game.sellWare(w.id, 1)}>1</button><button disabled={busy || !ok} onClick={() => void game.sellWare(w.id, Math.min(60, q))}>{say(E.all, l)}</button></div>; })}</div>}
    <Orders game={game} s={s} /><p>{say(T.how, l)}</p></>;
}
/** A sign in a town. Reading it for the first time pays once. */
export function SignPanel({ s, id }: { s: Snapshot; id: string }) {
  const l = s.settings.lang, here = s.purse.me?.travel?.album.includes(id), g = Object.values(TOWN_IDS).map((k) => defOf(k)).flatMap((d) => d.signs.map((x) => ({ ...x, real: d.real }))).find((x) => x.id === id);
  return <><p><b>{say(g?.name ?? ['', '', ''], l)}</b></p><p>{say(SIGN[id] ?? ['', '', ''], l)}</p><small>{say(g?.real === false ? T.invented : T.real, l)}</small>{s.purse.me && <p>{here ? say(T.seen, l) : ''}</p>}<Trouble s={s} /></>;
}
/** The Travel page of the menu: a map of dots, the fares, the cargo and the album. */
export function TravelPage({ game, s }: { game: Game; s: Snapshot }) {
  const l = s.settings.lang, me = s.purse.me, tr = me?.travel, [pick, setPick] = useState<AreaId | null>(null), here = game.area, W = 340, H = 200, X = (lon: number) => 14 + ((lon - 36.4) / 6.5) * (W - 28), Y = (lat: number) => 14 + ((15.95 - lat) / 3.1) * (H - 28);
  const point = (id: AreaId) => { const g = geo(id); return { x: X(g.lon + g.off[1]), y: Y(g.lat + g.off[0]) }; };
  const all = (TOWN_IDS as readonly string[]).length ? ORDER : ORDER, done = tr?.album.length ?? 0, total = TOWN_IDS.flatMap((k) => defOf(k).signs).length;
  return <><svg className="tmap" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={say(T.travel, l)}><rect width={W} height={H} rx="10" />{pick && pick !== here && <line x1={point(here).x} y1={point(here).y} x2={point(pick).x} y2={point(pick).y} />}{all.map((id) => { const p = point(id), cur = id === here; return <g key={id} className={`${cur ? 'cur' : ''} ${pick === id ? 'pick' : ''} ${isReal(id) ? '' : 'inv'}`} onClick={() => setPick(id)} role="button" aria-label={say(AREA[id], l)}><circle cx={p.x} cy={p.y} r={cur ? 7 : 5.4} /><text x={p.x} y={p.y - 9} textAnchor="middle">{say(AREA[id], l)}</text></g>; })}</svg>
    <p><small>{say(T.mapNote, l)}</small></p>
    {pick && pick !== here ? <div className="rows"><div><span><b>{say(AREA[pick], l)}</b><small>{say(isReal(pick) ? T.real : T.invented, l)}</small></span>{tr && <Coin n={Math.min(tr.fares[pick] ?? 0, me!.coins)} />}</div></div> : <p>{say(T.here, l)}: <b>{say(AREA[here], l)}</b></p>}
    {tr ? <><h3>{say(T.cargo, l)}</h3><p>{tr.cargo} / {tr.cargoMax} {say(T.pieces, l)}</p>{here === 'asmara' && <><p>{say(T.asmaraSell, l)}</p><div className="rows">{WARES.filter((w) => game.eco.has(w.id) > 0).map((w) => { const q = game.eco.has(w.id), unit = tr.wares[w.id]?.here; return <div key={w.id}><span><b>{say(ITEM[w.id], l)}</b><small>{q} · {unit != null && <><Coin n={Math.floor(unit)} /> {say(T.each, l)}</>}</small></span><button disabled={s.purse.busy} onClick={() => void game.sellWare(w.id, Math.min(60, q))}>{say(E.all, l)}</button></div>; })}</div></>}
      <h3>{say(T.album, l)} · {done} / {total}</h3><p>{say(T.albumHow, l)}</p>
      <div className="rows">{TOWN_IDS.map((k) => { const n = defOf(k).signs.filter((x) => tr.album.includes(x.id)).length, of = defOf(k).signs.length, c = tr.trade[k] ?? 0; return <div key={k}><span><b>{say(AREA[k], l)}</b><small>{n} / {of}{c > 0 && <> · {say(T.gain, l)} <Coin n={c} /></>}</small></span></div>; })}</div></> : <p>{say(T.noAccount, l)}</p>}
    <p><small>{say(T.how, l)}</small></p></>;
}
