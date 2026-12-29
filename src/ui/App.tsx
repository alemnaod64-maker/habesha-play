import { CarHud } from './Cars';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Game } from '../game';
import { E } from '../i18n/economy';
import { H } from '../i18n/home';
import { say } from '../village/dialogue';
import { translate, type Key } from '../i18n/text';
import { BoardScreen } from './games/BoardScreen';
import { FootballHud } from './games/FootballHud';
import { Hud } from './Hud';
import { Menu } from './Menu';
import { EcoPanel } from './EcoPanel';
import { TalkPanel } from './Panel';
import { Title } from './Title';

export type T = (k: Key) => string;
export function App() {
  const host = useRef<HTMLDivElement>(null), [game, setGame] = useState<Game | null>(null);
  useEffect(() => {
    // Let the loading text appear before the heavy work begins.
    let g: Game | null = null; const id = setTimeout(() => { g = new Game(host.current!); (window as unknown as { __game: Game }).__game = g; setGame(g); }, 60);
    return () => { clearTimeout(id); g?.dispose(); };
  }, []);
  return <><div ref={host} className="host" />{game ? <Screens game={game} /> : <div className="loading"><b>ሓበሻ ፕለይ</b><span>{translate('ti', 'loading')}</span></div>}</>;
}
function Screens({ game }: { game: Game }) {
  const s = useSyncExternalStore(game.subscribe, game.get), t: T = (k) => translate(s.settings.lang, k);
  useEffect(() => { document.documentElement.lang = s.settings.lang; }, [s.settings.lang]);
  return <>
    {s.phase === 'title' && <Title game={game} s={s} t={t} />}
    {s.phase === 'board' && s.board && <BoardScreen key={s.board} game={game} s={s} />}
    {s.football && s.phase === 'play' && <FootballHud game={game} s={s} />}
    {s.phase !== 'title' && s.phase !== 'board' && <Hud game={game} s={s} t={t} />}
    {s.phase === 'play' && <CarHud game={game} s={s} />}
    {s.phase === 'talk' && s.panel && (s.panel.kind === 'plot' || s.panel.kind === 'shop' || s.panel.kind === 'bus' || s.panel.kind === 'trader' || s.panel.kind === 'sign' || s.panel.kind === 'dish' || s.panel.kind === 'till' || s.panel.kind === 'post' || s.panel.kind === 'counter' || s.panel.kind === 'dealer' || s.panel.kind === 'food' || s.panel.kind === 'casino' || s.panel.kind === 'caught' ? <EcoPanel game={game} s={s} panel={s.panel} /> : <TalkPanel game={game} s={s} t={t} />)}
    {s.phase === 'travel' && (s.travel === 'sleep' || s.travel === 'move') && <div className="travel still" role="status"><svg viewBox="0 0 64 40" aria-hidden="true">{s.travel === 'sleep' ? <path d="M4 36V12M4 28h56v8M60 28v-6a6 6 0 0 0-6-6H24v12M10 24a4 4 0 1 0 8 0a4 4 0 1 0-8 0M44 4h8l-8 7h8" /> : <path d="M8 36V16L32 4l24 12v20zM26 36V22h12v14M31 29h1" />}</svg><b>{say(s.travel === 'sleep' ? H.sleeping : H.moving, s.settings.lang)}</b></div>}
    {s.phase === 'travel' && s.travel !== 'sleep' && s.travel !== 'move' && s.travel && <div className="travel" role="status"><svg viewBox="0 0 64 34" aria-hidden="true"><rect x="2" y="4" width="60" height="22" rx="5" /><path d="M2 16h60M14 4v12M26 4v12M38 4v12M50 4v12" /><circle cx="15" cy="27" r="5" /><circle cx="49" cy="27" r="5" /></svg><p>{say(E.riding, s.settings.lang)}</p><b>{game.placeName(s.travel === 'village' ? 'adi-felema' : s.travel)}</b></div>}
    {s.phase === 'paused' && <Menu game={game} s={s} t={t} />}
    <div className="notice" role="status">{s.phase !== 'paused' && s.notice && <p key={s.notice.id}>{s.notice.placeId ? <><small>{t(s.notice.key)}</small><b>{game.placeName(s.notice.placeId)}</b></> : <>{s.notice.note && <b>{s.notice.note}</b>} {s.notice.text ?? t(s.notice.key)}</>}</p>}</div>
  </>;
}
