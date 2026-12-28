import { useEffect, useRef } from 'react';
import type { Game, Snapshot } from '../game';
import type { Animal } from '../animals/animal';
import { TALK, THING_TEXT, say } from '../village/dialogue';
import { E, ITEM } from '../i18n/economy';
import { B } from '../i18n/business';
import { H } from '../i18n/home';
import { J } from '../i18n/work';
import { Trouble } from './EcoPanel';
import type { T } from './App';

/** Conversation with a villager, or the story of a thing. Number keys choose an answer. */
export function TalkPanel({ game, s, t }: { game: Game; s: Snapshot; t: T }) {
  const p = s.panel!, l = s.settings.lang, box = useRef<HTMLDivElement>(null), person = p.kind === 'person' ? TALK[p.id] : null, topics = p.kind === 'person' ? game.topics(p.id) : [];
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { const f = (e: KeyboardEvent) => { const n = +e.key; if (n >= 1 && n <= topics.length) game.ask(topics[n - 1].i); else if (n === topics.length + 1 && p.kind !== 'animal') game.endTalk(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  if (p.kind === 'animal') return <AnimalPanel game={game} s={s} t={t} box={box} />;
  if (p.kind === 'plot' || p.kind === 'shop' || p.kind === 'bus' || p.kind === 'trader' || p.kind === 'sign' || p.kind === 'dish' || p.kind === 'till' || p.kind === 'post' || p.kind === 'counter' || p.kind === 'dealer' || p.kind === 'casino' || p.kind === 'caught') return null;
  const job = p.kind === 'person' ? s.purse.me?.missions.find((m) => m.kind === 'deliver' && !m.done && m.data.to === p.id) : undefined;
  const thing = p.kind === 'thing' ? THING_TEXT[p.id] : null, words = person && p.kind === 'person' ? (typeof p.line === 'number' ? TALK[p.id].topics[p.line]!.answer : person[p.line]) : thing!.text;
  return <div className="talk" role="dialog" aria-label={say(person?.name ?? thing!.name, l)} tabIndex={-1} ref={box}>
    <h2>{say(person?.name ?? thing!.name, l)}{person && <small>{say(person.role, l)}</small>}{thing && l !== 'ti' && <small lang="ti">{thing.name[1]}</small>}</h2>
    <p aria-live="polite" key={(s.words ?? words)[0]}>{say(s.words ?? words, l)}</p>{s.purse.error && person && <Trouble s={s} />}
    <div className="answers">{topics.map(({ i, topic }, n) => <button key={i} aria-pressed={p.kind === 'person' && p.line === i} onClick={() => game.ask(i)}><kbd>{n + 1}</kbd>{say(topic.ask, l)}</button>)}{p.kind === 'person' && game.tradeWith(p.id) && <button className="deal" onClick={() => game.shop(game.tradeWith(p.id)!)}>{game.tradeWith(p.id) === 'apension' ? say(H.rooms, l) : game.tradeWith(p.id) === 'ashop' ? t('business') : t(game.tradeWith(p.id) === 'ajobs' ? 'jobs' : 'trade')}</button>}{p.kind === 'person' && game.shiftWith(p.id) && <button className="deal" disabled={s.purse.busy || (!s.shift && !game.work?.shifts)} onClick={() => void game.startShift()}>{say(J.shift, l)} · {game.work?.shifts} {say(J.shifts, l)}</button>}{p.kind === 'person' && game.questsWith(p.id).map((q) => { const k = game.next(q)!.step; return <button key={q.id} className="deal" disabled={s.purse.busy} onClick={() => void game.quest(q)}>{'talk' in k ? say(k.button, l) : ''}{'talk' in k && k.gives ? ` (${game.eco.has(k.gives)})` : ''}</button>; })}{p.kind === 'person' && p.id === 'robel' && game.tradeWith('robel') === null && s.purse.me?.business.shop && <button className="deal" onClick={() => game.shop('ashop')}>{say(B.job, l)}</button>}{p.kind === 'person' && game.elder(p.id) && <button className="deal" disabled={s.purse.busy} onClick={() => void game.askElder()}>{say(game.elder(p.id) === 'letter' ? H.askLetter : H.back, l)}</button>}{job && <button className="deal" disabled={s.purse.busy || game.eco.has(job.data.item!) < job.data.qty!} onClick={() => void game.finishJob(job.n)}>{say(E.give, l)}: {job.data.qty} {say(ITEM[job.data.item!], l)} ({game.eco.has(job.data.item!)})</button>}<button className="bye" onClick={() => game.endTalk()}><kbd>{topics.length + 1}</kbd>{t(person ? 'bye' : 'close')}</button></div>
  </div>;
}

const STATS = [['food', 'fed'], ['thirst', 'water'], ['clean', 'clean'], ['health', 'health'], ['stamina', 'stamina'], ['trust', 'trust']] as const;
export function Meters({ a, t }: { a: Animal; t: T }) { return <div className="meters">{STATS.map(([k, f]) => { const v = a.state[f]; return <div key={k} className={`bar ${f !== 'trust' && v < 0.25 ? 'low' : ''} ${f === 'trust' ? 'gold' : ''}`} role="meter" aria-label={t(k)} aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}><span>{t(k)}</span><i><b style={{ width: `${v * 100}%` }} /></i></div>; })}</div>; }
function AnimalPanel({ game, s, t, box }: { game: Game; s: Snapshot; t: T; box: React.RefObject<HTMLDivElement | null> }) {
  const a = game.animal((s.panel as { id: Animal['who']['id'] }).id), l = s.settings.lang, acts = [['feed', `${t('feed')} (${s.hay})`], ['water', t('water')], ['brush', t('brush')]] as const;
  useEffect(() => { const f = (e: KeyboardEvent) => { const n = +e.key; if (n >= 1 && n <= 3) game.tend(acts[n - 1][0]); else if (n === 4) game.endTalk(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  return <div className="talk" role="dialog" aria-label={say(a.who.name, l)} tabIndex={-1} ref={box}><h2>{say(a.who.name, l)}<small>{t(a.who.kind)} · {t(a.state.owned ? 'yours' : 'lent')}</small></h2><Meters a={a} t={t} /><div className="answers">{acts.map(([k, label], i) => <button key={k} onClick={() => game.tend(k)}><kbd>{i + 1}</kbd>{label}</button>)}<button className="bye" onClick={() => game.endTalk()}><kbd>4</kbd>{t('close')}</button></div></div>;
}
