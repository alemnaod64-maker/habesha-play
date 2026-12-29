import { useEffect, useState } from 'react';
import type { Game, Snapshot } from '../game';
import { LANGS, type Key } from '../i18n/text';
import { ACTIONS, DEFAULT_KEYS, keyName, rebind, type Action } from '../input/bindings';
import { QUALITIES } from '../render/quality';
import { TALK, THING_TEXT, say, type PersonId } from '../village/dialogue';
import { THINGS } from '../village/objects';
import { GAMES } from '../games/record';
import { GAME_TEXT, W } from '../games/text';
import { PRACTICE, practice } from '../animals/animal';
import { E } from '../i18n/economy';
import { BusinessTab } from './Business';
import { HomeTab } from './Home';
import { WorkTab } from './Work';
import { Purse, Ranking } from './Purse';
import { Meters } from './Panel';
import { VillageMap } from './VillageMap';
import { TravelPage } from './Towns';
import { FriendsTab, TodayTab } from './Social';
import type { T } from './App';
import { Look } from './Title';

/** Five groups with a picture each; the pages of the open group are below them. */
const GROUPS: { id: string; label: Key; d: string; tabs: Key[] }[] = [
  { id: 'map', label: 'map', d: 'M9 4L3 6.5v13L9 17l6 3 6-2.5v-13L15 7 9 4zM9 4v13M15 7v13', tabs: ['map', 'travel'] },
  { id: 'play', label: 'playGame', d: 'M7 4.5v15l12-7.5z', tabs: ['go', 'games', 'animals', 'today'] },
  { id: 'earn', label: 'earn', d: 'M12 3a9 9 0 100 18 9 9 0 000-18M15 9c-.6-1-1.7-1.5-3-1.5-1.7 0-3 .8-3 2.2 0 3 6 1.5 6 4.6 0 1.4-1.3 2.2-3 2.2-1.3 0-2.4-.5-3-1.5M12 5.7v12.6', tabs: ['jobs', 'purse', 'business', 'myHome'] },
  { id: 'people', label: 'people', d: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.2 3.2 0 010 6.2M18 14.5c2.2.7 3.5 2.7 3.5 5.5', tabs: ['friends', 'ranking', 'people', 'things'] },
  { id: 'settings', label: 'settings', d: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', tabs: ['character', 'controls', 'sound', 'graphics', 'language'] },
];
const ICON = { board: 'M3 7h18v10H3zM7.5 10v.01M12 10v.01M16.5 10v.01M7.5 14v.01M12 14v.01M16.5 14v.01', ball: 'M12 3a9 9 0 100 18 9 9 0 000-18M12 8l3.5 2.6-1.3 4.100H9.800l-1.3-4.1z', farm: 'M12 21V9M12 13c-4 0-6-2-6-6 4 0 6 2 6 6zM12 11c0-4 2-6 6-6 0 4-2 6-6 6z', cards: 'M8 4h11v15H8zM5 7v15h11M13.5 9l2.5 3-2.5 3-2.5-3z', car: 'M3 16v-4l2.5-5h13l2.5 5v4zM3 12h18M7 16v2.5M17 16v2.5', work: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', bus: 'M4 5h16v12H4zM4 12h16M8 17v2.5M16 17v2.5', animal: 'M5 20v-7l-2-3 4-5 4 3h6l3 4v8M9 20v-5h6v5' };
/** Big buttons that show the way to something to do here. */
function Go({ game, t, open }: { game: Game; t: T; open(k: Key): void }) {
  const go = (id: string) => { game.mark(id); game.resume(); }, mark = (id: string, d: string) => <button key={id} onClick={() => go(id)}><Icon d={d} />{game.placeName(id)}</button>, page = (k: Key, d: string) => <button key={k} onClick={() => open(k)}><Icon d={d} />{t(k)}</button>;
  return <div className="tiles">{game.inCity ? [mark('casino', ICON.cards), mark('dealer', ICON.car), mark('food', ICON.work)] : game.inTown ? null : [...GAMES.map((g) => mark(`play-${g}`, g === 'football' ? ICON.ball : ICON.board)), mark('farm', ICON.farm), page('animals', ICON.animal)]}{page('jobs', ICON.work)}{page('travel', ICON.bus)}</div>;
}
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
export function Menu({ game, s, t }: { game: Game; s: Snapshot; t: T }) {
  const [tab, setTab] = useState<Key>('map'), k = s.settings, group = GROUPS.find((g) => g.tabs.includes(tab))!;
  return <div className="menu" role="dialog" aria-label={t('menu')}>
    <div className="sheet">
      <div className="head"><button className="main" onClick={() => game.resume()}>{t('resume')}</button><button onClick={() => game.toTitle()}>{t('title')}</button></div>
      <div className="groups">{GROUPS.map((g) => <button key={g.id} data-group={g.id} aria-pressed={g === group} onClick={() => setTab(g.tabs[0])}><Icon d={g.d} />{t(g.label)}</button>)}</div>
      <nav>{group.tabs.map((x) => <button key={x} data-tab={x} aria-pressed={x === tab} onClick={() => setTab(x)}>{t(x)}</button>)}</nav>
      <section>
        {tab === 'go' && <Go game={game} t={t} open={setTab} />}{tab === 'map' && <VillageMap game={game} s={s} t={t} />}{tab === 'travel' && <TravelPage game={game} s={s} />}{tab === 'friends' && <FriendsTab game={game} s={s} />}{tab === 'today' && <TodayTab game={game} s={s} />}
        {tab === 'jobs' && <WorkTab game={game} s={s} />}{tab === 'myHome' && <HomeTab game={game} s={s} />}{tab === 'business' && <BusinessTab game={game} s={s} />}{tab === 'purse' && <Purse game={game} s={s} />}{tab === 'ranking' && <Ranking game={game} s={s} />}
        {tab === 'games' && <div className="beasts">{GAMES.map((g) => { const r = s.games[g]; return <article key={g}><h3>{say(GAME_TEXT[g].name, k.lang)}<small>{say(GAME_TEXT[g].rival, k.lang)}</small></h3><p>{say(W.played, k.lang)} {r.played} · {say(W.won, k.lang)} {r.won} · {say(W.best, k.lang)} {r.best}</p><div className="row"><button aria-pressed={s.marker === `play-${g}`} onClick={() => game.mark(s.marker === `play-${g}` ? null : `play-${g}`)}>{say(W.show, k.lang)}</button></div></article>; })}<p>{say(E.gamePay, k.lang)}</p></div>}
        {tab === 'people' && <ul className="list">{(Object.keys(TALK) as PersonId[]).map((id) => { const ok = s.met.includes(id); return <li key={id} className={ok ? 'found' : ''}><b>{ok ? say(TALK[id].name, k.lang) : t('notMet')}</b>{ok && <span>{say(TALK[id].role, k.lang)}</span>}</li>; })}</ul>}
        {tab === 'animals' && <div className="beasts"><label className="bar"><span>{t('practice')}</span><i><b style={{ width: `${Math.min(1, practice(game.animals) / PRACTICE) * 100}%` }} /></i><em>{Math.min(PRACTICE, Math.floor(practice(game.animals)))} / {PRACTICE} m</em></label><p>{t('hayLeft')}: {s.hay} / 3</p>{game.animals.map((a) => <article key={a.who.id}><h3>{a.who.name[k.lang === 'en' ? 0 : k.lang === 'ti' ? 1 : 2]}<small>{t(a.who.kind)} · {t(a.state.owned ? 'yours' : 'lent')}</small></h3><Meters a={a} t={t} />{s.riding !== a.who.id && <div className="row"><button onClick={() => { game.resume(); game.call(a.who.id); }}>{t('callAnimal')}</button><button onClick={() => game.sendHome(a.who.id)}>{t('sendHome')}</button></div>}</article>)}</div>}
        {tab === 'things' && <ul className="list">{THINGS.map((id) => { const ok = s.learned.includes(id); return <li key={id} className={ok ? 'found' : ''}>{ok ? <details><summary>{say(THING_TEXT[id].name, k.lang)}</summary><p>{say(THING_TEXT[id].text, k.lang)}</p></details> : <b>{t('notLearned')}</b>}</li>; })}</ul>}
        {tab === 'character' && <Look game={game} s={s} t={t} />}
        {tab === 'graphics' && <><div className="choices">{(['auto', ...QUALITIES] as const).map((q) => <button key={q} aria-pressed={k.quality === q} onClick={() => game.change({ quality: q })}>{t(q)}{q === 'auto' && k.quality === 'auto' ? ` (${t(s.quality)})` : ''}</button>)}</div><Check label={t('showFps')} on={k.showFps} set={(showFps) => game.change({ showFps })} /><details className="how"><summary>Photo credits</summary><p>Cinema Impero front: photo “Asmara, cinema impero, 07” by Sailko, Wikimedia Commons, CC BY-SA 3.0 (creativecommons.org/licenses/by-sa/3.0). Cropped and resized; the changed picture is shared under the same licence.</p></details></>}
        {tab === 'sound' && <Slide label={t('volume')} v={k.volume} a={0} b={1} set={(volume) => game.change({ volume })} />}
        {tab === 'language' && <><div className="choices">{LANGS.map((l) => <button key={l.id} lang={l.id} aria-pressed={k.lang === l.id} onClick={() => game.change({ lang: l.id })}>{l.name}</button>)}</div><p>{t('draft')}</p></>}
        {tab === 'controls' && <><p className="touchOnly">{t('helpTouch')}</p><p className="keysOnly">{t('helpKeys')}</p>
          <Slide label={t('sensitivity')} v={k.sensitivity} a={0.3} b={2.5} set={(sensitivity) => game.change({ sensitivity })} /><Slide label={t('buttonSize')} v={k.buttonSize} a={0.8} b={1.4} set={(buttonSize) => game.change({ buttonSize })} />
          <Check label={t('invert')} on={k.invert} set={(invert) => game.change({ invert })} /><Check label={t('leftHand')} on={k.leftHand} set={(leftHand) => game.change({ leftHand })} /><Keys game={game} s={s} t={t} /></>}
      </section>
    </div>
  </div>;
}
const Slide = ({ label, v, a, b, set }: { label: string; v: number; a: number; b: number; set(v: number): void }) => <label className="slide">{label}<input type="range" min={a} max={b} step={0.05} value={v} onChange={(e) => set(+e.target.value)} /></label>;
const Check = ({ label, on, set }: { label: string; on: boolean; set(v: boolean): void }) => <label className="check"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />{label}</label>;
function Keys({ game, s, t }: { game: Game; s: Snapshot; t: T }) {
  const [wait, setWait] = useState<Action | null>(null);
  useEffect(() => {
    if (!wait) return; const f = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); if (/^\w{2,24}$/.test(e.code)) game.change({ keys: rebind(game.snapshot.settings.keys, wait, e.code) }); setWait(null); };
    addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true);
  }, [wait, game]);
  return <div className="keysOnly"><h3>{t('keys')}</h3><div className="keys">{ACTIONS.map((a) => <button key={a} onClick={() => setWait(a)} aria-pressed={wait === a}><span>{t(a === 'menu' ? 'openMenu' : a)}</span><kbd>{wait === a ? t('pressKey') : keyName(s.settings.keys[a])}</kbd></button>)}</div><button onClick={() => game.change({ keys: { ...DEFAULT_KEYS } })}>{t('resetKeys')}</button></div>;
}
