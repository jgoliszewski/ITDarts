// “How to play”: the game's own text in a fixed layout, on the pilot or on the big screen.
import { useRef } from 'react';
import type { GameId } from '../../../games/index.ts';
import { GAMES } from '../../../games/index.ts';
import type { OptionDef } from '../../../games/turns.ts';
import type { ClientState } from '../../../server/protocol.ts';
import { Icon, Presence, act } from './ui.tsx';
import { t, tr } from '../i18n.ts';
import { usePopupFit } from './popupFit.ts';
import { useModal } from './primitives.tsx';

export function HowToButton({ onClick, compact }: { onClick: () => void; compact?: boolean }) {
  return (
    <button className={`howto-btn ${compact ? 'compact' : ''}`} onClick={onClick}>
      <span className="q">?</span>{t('How to play')}
    </button>
  );
}

function OptionLine({ d, options }: { d: OptionDef<any>; options: Record<string, unknown> | null }) {
  return (
    <li>
      <b>{tr(d.label)}</b>
      {d.choices.length > 0 && (
        <span className="choices">
          {d.choices.map(([v, l]) => <span key={String(v)} className={options && d.key && options[d.key] === v ? 'on' : ''}>{tr(l)}</span>)}
        </span>
      )}
      <span className="muted">{tr(d.info)}</span>
    </li>
  );
}

export function HowToBody({ game, options }: { game: GameId; options: unknown }) {
  const g = GAMES[game];
  const o = options ? (g.normalizeOptions(options) as Record<string, unknown>) : null;
  const parts: [string, string][] = [[t('Goal|howto'), g.howTo.goal], [t('Your turn'), g.howTo.turn], [t('What counts'), g.howTo.counts], [t('How to win'), g.howTo.win]];
  return (
    <div className="howto">
      {parts.map(([h, text]) => <section key={h}><h3>{h}</h3><p>{tr(text)}</p></section>)}
      <section>
        <h3>{t('Options')}</h3>
        <ul>{g.options.map(d => <OptionLine key={d.label} d={d} options={o} />)}</ul>
      </section>
    </div>
  );
}

/** Full-screen on a phone pilot, with “Show on screen” for the big screen; a wide screen opens HowToCard instead. */
export function HowToScreen({ game, options, onClose }: { game: GameId; options: unknown; onClose: () => void }) {
  return (
    <div className="howto-screen">
      <div className="phone" style={{ maxWidth: 720 }}>
        <header className="phone-header">
          <button className="icon-btn" style={{ background: 'transparent' }} aria-label={t('Back')} onClick={onClose}>{Icon.back(22)}</button>
          <h1>{GAMES[game].name} · {t('How to play')}</h1>
        </header>
        <div className="phone-body">
          <HowToBody game={game} options={options} />
        </div>
        <div className="p-actions">
          <button className="btn" onClick={() => act({ type: 'showHowTo', game, options })}>{t('Show on screen')}</button>
          <button className="btn primary" onClick={onClose}>{t('Close')}</button>
        </div>
      </div>
    </div>
  );
}

/** On the scoreboard or lobby while the pilot shows it there. The pilot or the first dart closes it; it fades in and out. */
export function HowToOverlay({ s }: { s: ClientState }) {
  return <Presence>{s.howTo && <HowToShown h={s.howTo} pilot={s.you.isPilot} />}</Presence>;
}

function HowToShown({ h, pilot }: { h: NonNullable<ClientState['howTo']>; pilot: boolean }) {
  return <HowToCard game={h.game} options={h.options} onClose={pilot ? () => void act({ type: 'showHowTo', game: null }) : undefined} />;
}

/**
 * The big card: shown on the big screen by the pilot, or (`local`) opened on this wide screen from Setup or the menu,
 * over the whole page, with Escape and focus kept inside. A tap outside the card closes it for whoever can close it.
 */
export function HowToCard({ game, options, onClose, local }: { game: GameId; options: unknown; onClose?: () => void; local?: boolean }) {
  const card = useRef<HTMLDivElement>(null);
  usePopupFit(card, 'parent');
  useModal(card, () => onClose?.(), !!local);
  return (
    <div className={`overlay howto-overlay ${local ? 'local' : ''}`} onClick={e => { if (onClose && e.target === e.currentTarget) onClose(); }}>
      <div ref={card} className="howto-card" {...(local && { role: 'dialog', 'aria-modal': true, 'aria-label': t('How to play {game}', { game: GAMES[game].name }), tabIndex: -1 })}>
        <div className="option-row">
          <div className="kicker">{t('HOW TO PLAY')} · {GAMES[game].name.toUpperCase()}</div>
          {onClose && <button className="btn primary" onClick={onClose}>{t('Close')}</button>}
        </div>
        <HowToBody game={game} options={options} />
      </div>
    </div>
  );
}
