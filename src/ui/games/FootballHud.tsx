import type { Game, Snapshot } from '../../game';
import { W, type Word } from '../../games/text';
import { say } from '../../village/dialogue';
import { Result } from './BoardScreen';

export function FootballHud({ game, s }: { game: Game; s: Snapshot }) {
  const f = s.football!, w = (k: Word) => say(W[k], s.settings.lang), m = Math.floor(f.time / 60), sec = String(f.time % 60).padStart(2, '0');
  return <><div className="scoreboard"><i className="blue" /><b>{f.score[0]} : {f.score[1]}</b><i className="red" /><span>{m}:{sec}</span></div><button className="leaveMatch" onClick={() => game.leaveFootball()}>{w('leave')}</button>
    {f.say && !f.over && <p className="call" key={f.say + f.score.join()} role="status">{w(f.say)}</p>}
    {f.over && <Result m={f.over} s={s} w={w}><button className="main" onClick={() => game.startFootball(f.level)}>{w('again')}</button><button onClick={() => game.leaveFootball()}>{w('done')}</button></Result>}</>;
}
