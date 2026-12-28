import { useState } from 'react';
import type { Game, Snapshot } from '../game';
import { LANGS } from '../i18n/text';
import { SKIN_COLORS, TRIM_COLORS } from '../render/palette';
import type { T } from './App';

export function Title({ game, s, t }: { game: Game; s: Snapshot; t: T }) {
  const [edit, setEdit] = useState(false), [sure, setSure] = useState(false);
  const fresh = () => { if (s.hasSave && !sure) return setSure(true); game.begin(true); };
  return <div className="title">
    <div className="langs">{LANGS.map((l) => <button key={l.id} lang={l.id} aria-pressed={s.settings.lang === l.id} onClick={() => game.change({ lang: l.id })}>{l.name}</button>)}</div>
    <div className="card">
      {edit ? <>
        <h2>{t('character')}</h2><Look game={game} s={s} t={t} /><button className="main" onClick={() => setEdit(false)}>{t('done')}</button>
      </> : <>
        <h1 lang="ti">ሓበሻ ፕለይ<span lang="en">Habesha Play</span></h1><p>{t('intro')}</p>
        <button className="main" onClick={() => (s.hasSave ? game.begin(false) : fresh())}>{t(s.hasSave ? 'continue' : 'start')}</button>
        <div className="row"><button onClick={() => setEdit(true)}>{t('character')}</button>{s.hasSave && <button onClick={fresh} onBlur={() => setSure(false)} className={sure ? 'warn' : ''}>{t('newGame')}</button>}</div>
        {sure && <p role="alert">{t('newGameSure')}</p>}
        <p className="maker">WINBAGA</p>
      </>}
    </div>
  </div>;
}
export function Look({ game, s, t }: { game: Game; s: Snapshot; t: T }) {
  const l = s.look, dots = (label: string, colors: string[], now: number, set: (i: number) => void) => <fieldset><legend>{label}</legend><div className="dots">{colors.map((c, i) => !c ? null : <button key={c} style={{ background: c }} aria-label={`${label} ${i + 1}`} aria-pressed={i === now} onClick={() => set(i)} />)}</div></fieldset>;
  return <div className="look">
    <label>{t('name')}<input value={l.name} maxLength={20} autoComplete="off" onChange={(e) => game.setLook({ name: e.target.value })} /></label>
    <div className="pair">{(['man', 'woman'] as const).map((p) => <button key={p} aria-pressed={l.presentation === p} onClick={() => game.setLook({ presentation: p })}>{t(p)}</button>)}</div>
    {dots(t('skin'), SKIN_COLORS, l.skin, (skin) => game.setLook({ skin }))}{dots(t('trim'), TRIM_COLORS.map((c, i) => (i < 5 || l.trim === i || game.eco.has(i === 5 ? 'shawl-gold' : 'shawl-night') ? c : '')), l.trim, (trim) => game.setLook({ trim }))}
  </div>;
}
