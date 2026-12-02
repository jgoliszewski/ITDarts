// “How to play”: the game's own text in a fixed layout, on the pilot or on the big screen.
import { useRef } from 'react';
import type { GameId } from '../../../games/index.ts';
import { GAMES } from '../../../games/index.ts';
import type { OptionDef } from '../../../games/turns.ts';
import type { ClientState } from '../../../server/protocol.ts';
import { Icon, Presence, act } from './ui.tsx';
import { usePopupFit } from './popupFit.ts';

export function HowToButton({ onClick, compact }: { onClick: () => void; compact?: boolean }) {
  return (
    <button className={`howto-btn ${compact ? 'compact' : ''}`} onClick={onClick}>
      <span className="q">?</span>How to play
    </button>
  );
}

function OptionLine({ d, options }: { d: OptionDef<any>; options: Record<string, unknown> | null }) {
  return (
    <li>
      <b>{d.label}</b>
      {d.choices.length > 0 && (
        <span className="choices">
          {d.choices.map(([v, l]) => <span key={String(v)} className={options && d.key && options[d.key] === v ? 'on' : ''}>{l}</span>)}
        </span>
      )}
      <span className="muted">{d.info}</span>
    </li>
  );
}

export function HowToBody({ game, options }: { game: GameId; options: unknown }) {
  const g = GAMES[game];
  const o = options ? (g.normalizeOptions(options) as Record<string, unknown>) : null;
  const parts: [string, string][] = [['Goal', g.howTo.goal], ['Your turn', g.howTo.turn], ['What counts', g.howTo.counts], ['How to win', g.howTo.win]];
  return (
    <div className="howto">
      {parts.map(([h, text]) => <section key={h}><h3>{h}</h3><p>{text}</p></section>)}
      <section>
        <h3>Options</h3>
        <ul>{g.options.map(d => <OptionLine key={d.label} d={d} options={o} />)}</ul>
      </section>
    </div>
  );
}

/** Full-screen on the pilot, with “Show on screen” for the big screen. */
export function HowToScreen({ game, options, onClose }: { game: GameId; options: unknown; onClose: () => void }) {
  return (
    <div className="howto-screen">
      <div className="phone" style={{ maxWidth: 720 }}>
        <header className="phone-header">
          <button className="icon-btn" style={{ background: 'transparent' }} aria-label="Back" onClick={onClose}>{Icon.back(22)}</button>
          <h1>{GAMES[game].name} · How to play</h1>
        </header>
        <div className="phone-body">
          <HowToBody game={game} options={options} />
        </div>
        <div className="p-actions">
          <button className="btn" onClick={() => act({ type: 'showHowTo', game, options })}>Show on screen</button>
          <button className="btn primary" onClick={onClose}>Close</button>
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
  const card = useRef<HTMLDivElement>(null);
  usePopupFit(card, 'parent');
  return (
    // A tap outside the card closes it too, for the pilot (the one who can close it).
    <div className="overlay howto-overlay" onClick={e => { if (pilot && e.target === e.currentTarget) void act({ type: 'showHowTo', game: null }); }}>
      <div ref={card} className="howto-card">
        <div className="option-row">
          <div className="kicker">HOW TO PLAY · {GAMES[h.game].name.toUpperCase()}</div>
          {pilot && <button className="btn primary" onClick={() => act({ type: 'showHowTo', game: null })}>Close</button>}
        </div>
        <HowToBody game={h.game} options={h.options} />
      </div>
    </div>
  );
}
