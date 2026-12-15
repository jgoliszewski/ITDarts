import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { Dart } from '../../../games/darts.ts';
import { label } from '../../../games/darts.ts';
import type { GameId } from '../../../games/index.ts';
import type { Verdict } from '../../../games/turns.ts';
import { signed } from '../../../games/turns.ts';
import type { ClientState, LiveMatch } from '../../../server/protocol.ts';
import { DartTile } from '../components/DartTile.tsx';
import { GameIcon } from '../components/GameIcon.tsx';
import { HowToOverlay } from '../components/HowTo.tsx';
import { BullOffPanel } from '../components/BullOff.tsx';
import { usePopupFit } from '../components/popupFit.ts';
import { TurnCard } from '../components/TurnCard.tsx';
import { GameActions } from '../components/GameActions.tsx';
import { ResultCard } from '../components/ResultCard.tsx';
import { Button, Icon, Logo, Presence, Qr, act, pilotUrl } from '../components/ui.tsx';
import { t, tn } from '../i18n.ts';
import type { X01Match } from '../match.ts';
import { controls, dartFace, dartTone, isX01, sideName, visitScored, withTournament, x01Dead } from '../match.ts';
import { FxLayer, useAnim } from '../components/FxLayer.tsx';
import { fmtAvg, useNow } from '../util.ts';
import { GameMain } from './GameMain.tsx';
import { MiniEnd, RecordIntro, RecordModal } from './MiniBoard.tsx';

const STUCK_AFTER_MS = 15_000;

export function boardPill(s: ClientState): { dot: string; text: string } {
  const b = s.board;
  if (!b.connected) return { dot: 'red', text: t('Board offline') };
  if (b.busy) return { dot: 'amber', text: b.busy.action === 'calibrate' ? t('Calibrating…') : t('Restarting…') };
  if (b.takeout.active) return { dot: 'amber', text: t('Removing darts') };
  if (!b.detecting) return { dot: 'amber', text: t('Detection off') };
  const phase = s.match?.view.phase;
  if (phase === 'legWon') return { dot: 'green', text: t('Leg won') };
  if (phase === 'matchWon') return { dot: 'green', text: t('Game over') };
  return { dot: 'green', text: s.match ? t('Ready') : t('Board ready') };
}

export function BigHeader({ s, sub, game, onBoard, onMenu }: { s: ClientState; sub?: string; game?: GameId; onBoard?: () => void; onMenu: () => void }) {
  const pill = boardPill(s);
  return (
    <header className="big-header">
      <Logo />
      {sub && <><span className="sep" />{game && <GameIcon game={game} className="sub-icon" />}<div className="sub">{sub}</div></>}
      <div className="spacer" />
      {/* The status is the Board panel's button: one place for the board, not a pill and an icon beside it. */}
      {onBoard
        ? <button className="pill board-pill" aria-label={t('Board panel: {text}', { text: pill.text })} onClick={onBoard}><span className={`dot ${pill.dot}`} />{pill.text}{Icon.board()}</button>
        : <div className="pill"><span className={`dot ${pill.dot}`} />{pill.text}</div>}
      <button className="icon-btn" aria-label={t('Menu')} onClick={onMenu}>{Icon.menu()}</button>
    </header>
  );
}

/** The finished visit, from its last dart until the takeout ends (docs/UI.md, Tura i takeout). */
function TurnOverlay({ s, m, onDart, canEdit, onDismiss }: {
  s: ClientState; m: LiveMatch; onDart: (i: number) => void; canEdit: boolean; onDismiss: () => void;
}) {
  const now = useNow(1000);
  const v = m.view;
  const takeout = s.board.takeout.active;
  const since = s.board.takeout.since ?? now;
  const stuck = takeout && now - since > STUCK_AFTER_MS;
  const darts = v.visit.darts;
  const good = isX01(m) ? null : m.view.visit.good;
  const verdict: Verdict | null = isX01(m) ? (m.view.visit.bust ? { text: 'Bust', tone: 'bad' } : null) : m.view.visit.verdict;
  const hits = good?.filter(Boolean).length ?? 0;
  const scored = visitScored(m);
  // Cricket counts marks, so a fixed S17 to T17 shows; hits would not change.
  const counted = m.game === 'cricket' ? tn(m.view.visitMarks, '{n} mark', '{n} marks') : tn(hits, '{n} hit', '{n} hits');
  // Bullseye: the visit's points with a sign, +3 or −2.
  const headline = verdict ? verdict.text : m.game === 'bullseye' ? signed(m.view.visitPoints, true) : m.game === 'snakes' ? signed(scored ?? 0, true) : scored !== null ? String(scored) : counted;
  const dead = isX01(m) ? x01Dead(m) : null;
  const tone = verdict?.tone ?? (scored === null ? 'neutral' : undefined);
  // Only the name, the headline and the darts; what the visit left shows on the hero once the card is gone.
  return (
    <div className="overlay turn-overlay turn-surface" onClick={event => {
      if (event.target === event.currentTarget) onDismiss();
    }}>
      <TurnCard status={stuck ? 'stuck' : takeout ? 'removing' : 'pull'}
        result={darts.length ? { player: m.roster[v.current].name, headline, tone } : undefined}>
        {darts.length > 0 && [0, 1, 2].map(i => {
          const d = darts[i];
          if (!d) {
            // A dart the board missed can be added until the takeout ends (docs/UI.md, Tura i takeout).
            const addable = canEdit && i === darts.length && v.visit.dartsLeft > 0;
            return <DartTile key={i} onClick={addable ? () => onDart(i) : undefined} />;
          }
          const face = dartFace(m, d, i);
          const dartStyle = isX01(m) ? (dead?.[i] ? 'dead' : '') : dartTone(m, m.view.visit.good[i], d, i);
          return <DartTile key={i} face={face} tone={dartStyle}
            onClick={canEdit ? () => onDart(i) : undefined} actionLabel={t('Fix dart {n}: {field}', { n: i + 1, field: face.field })} />;
        })}
      </TurnCard>
    </div>
  );
}

// Leg and match end look the same in every game: kicker, winner and big tiles, with no lines under them;
// the action row under the side column says what comes next (docs/UI.md, Start i koniec meczu).
const toSummary = () => act({ type: 'closeMatch', then: 'summary' });

/** The winning side's avatars: a team's players ringed in its colour (docs/DRUZYNY.md#koniec-legu-koniec-meczu-i-podsumowanie). */
const winnersOf = (m: X01Match, side: number) =>
  m.view.teams ? { roster: m.roster, winners: m.view.teams[side], ring: `var(--p${side + 1})` } : { roster: m.roster, winners: [side] };

/** The checkout, in a team match with who threw it. */
const checkoutValue = (m: X01Match, dart: Dart, closer: number | null): ReactNode =>
  m.view.teams && closer !== null ? <>{label(dart)}<small className="by">{m.roster[closer].name}</small></> : label(dart);

/** What the leg end says, on the scoreboard and on the pilot. */
export function legEnd(m: X01Match) {
  const v = m.view;
  const leg = v.lastLeg!;
  return {
    kicker: m.options.matchMode.kind === 'sets' ? t('Set {set} · Leg {n} won', { set: v.set, n: v.legNo }) : t('Leg {n} won', { n: v.legNo }),
    title: sideName(m, leg.winner),
    who: winnersOf(m, leg.winner),
    tiles: [leg.checkout ? { label: 'Checkout', value: checkoutValue(m, leg.checkout, leg.closer) } : { label: t('Won on'), value: t('Rounds|won') }, { label: t('Darts'), value: leg.darts }, { label: t('Leg avg'), value: fmtAvg(leg.avg) }],
  };
}

export function matchEnd(m: X01Match) {
  const v = m.view;
  const w = v.matchWinner!;
  const sets = m.options.matchMode.kind === 'sets';
  return {
    kicker: t('Winner'),
    title: sideName(m, w),
    advance: m.tournament?.note,
    who: winnersOf(m, w),
    tiles: [
      { label: sets ? t('Sets') : t('Legs'), value: [...(sets ? v.sets : v.legs)].sort((a, b) => b - a).join('–') },
      { label: v.teams ? t('Team avg') : t('Match avg'), value: fmtAvg(v.teams ? v.teamStats[w].matchAvg : v.stats[w].matchAvg) },
      v.lastLeg && !v.lastLeg.checkout ? { label: t('Won on'), value: t('Rounds|won') } : { label: 'Checkout', value: v.lastLeg ? checkoutValue(m, v.lastLeg.checkout!, v.lastLeg.closer) : '–' },
    ],
  };
}

function LegEnd({ m }: { m: X01Match }) {
  return <div className="overlay result-overlay turn-surface"><ResultCard {...legEnd(m)} /></div>;
}

function MatchEnd({ m, isPilot }: { m: X01Match; isPilot: boolean }) {
  return (
    <div className="overlay result-overlay turn-surface">
      <ResultCard {...matchEnd(m)} actions={isPilot && <Button variant="primary" onClick={toSummary}>{t('Summary')}</Button>} />
    </div>
  );
}

function BullOff({ m, isPilot }: { m: LiveMatch; isPilot: boolean }) {
  const b = m.view.bullOff;
  if (!b) return null;
  return (
    <div className="overlay bulloff-overlay">
      <div className="bulloff-card"><BullOffPanel m={m} b={b} picks={isPilot} /></div>
    </div>
  );
}

export function QrOverlay({ s, onClose }: { s: ClientState; onClose: () => void }) {
  const url = pilotUrl(s);
  const content = useRef<HTMLDivElement>(null);
  usePopupFit(content, 'parent');
  return (
    <div className="qr-overlay" onClick={onClose} role="dialog" aria-label={t('Scan to take control')}>
      <div ref={content} className="qr-content">
        <Qr text={url} />
        <div className="lobby-text">
          <div className="kicker">PILOT</div>
          <h1>{t('Scan to take')}<br />{t('control')}</h1>
          <p>{t('Your phone becomes the pilot.')}</p>
          <div className="url">{t('or open')} <b>{url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</b></div>
          <p style={{ fontSize: 'calc(20 * var(--u))' }}>{t('Tap anywhere to close')}</p>
        </div>
      </div>
    </div>
  );
}

export function Scoreboard({ s, onMenu, onBoard, onFix, onEnd, onPlayer, overlay }: {
  s: ClientState;
  /** Opens the removal dialog for a player; the pilot only. */
  onPlayer?: (i: number) => void;
  onMenu: () => void;
  onBoard?: () => void;
  onFix: (index: number) => void;
  onEnd: () => void;
  overlay?: ReactNode;
}) {
  const m = s.match!;
  const v = m.view;
  const isPilot = s.you.isPilot;
  const c = controls(s);
  const anim = useAnim();
  // The records modal, open for the match whose key it holds, so a new match starts without it.
  const [records, setRecords] = useState<string | null>(null);
  // A fixed dart flashes; so does a fresh T20 or bull (docs/EFEKTY.md).
  const flash = m.lastFix && Date.now() - m.lastFix.at < 3000 ? m.lastFix.index : anim?.anim === 'tile' ? v.visit.darts.length - 1 : null;
  const takeout = s.board.takeout.active;
  const reroll = m.game === 'killer' && m.view.canReroll && !m.intro;
  const finished = v.visit.darts.length > 0 && v.visit.dartsLeft === 0;
  const showTurn = v.phase === 'throwing' && (takeout || finished) && !m.bullTakeout;
  const [turnDismissed, setTurnDismissed] = useState(false);
  useEffect(() => {
    if (!showTurn) setTurnDismissed(false);
  }, [showTurn]);

  // The last row of the right column; the third button (Reroll or End match) gets a row above Undo and the main action.
  const third = reroll ? { label: t('Reroll numbers'), onClick: () => act({ type: 'reroll' }) }
    : c.endInstead ? { label: t('End match'), onClick: onEnd }
    : c.finish ? { label: t('Finish'), onClick: () => act({ type: 'endMatch', save: true }) } : null;
  const actions = isPilot && <GameActions extra={third ?? undefined} onUndo={c.canUndo ? () => act({ type: 'undo' }) : undefined}
    primary={c.primary ? { label: c.primary.label, onClick: () => act(c.primary!.cmd) } : undefined} />;

  return (
    <div className="big">
      <BigHeader s={s} sub={withTournament(m, m.description)} game={m.game} onBoard={onBoard} onMenu={onMenu} />
      {!s.board.connected && <div className="banner">{t('Board offline · tap a dart to enter it by hand')}</div>}
      <GameMain m={m} flash={flash} onFix={onFix} isPilot={isPilot} onRecords={() => setRecords(m.key)} onPlayer={onPlayer} actions={actions} />
      {m.intro && !isX01(m) ? <RecordIntro m={m} />
        : <Presence>{(v.phase === 'bulloff' || m.bullTakeout) && <BullOff m={m} isPilot={isPilot} />}</Presence>}
      <Presence>{showTurn && !turnDismissed && (
        <TurnOverlay s={s} m={m} onDart={onFix} canEdit={isPilot} onDismiss={() => {
          setTurnDismissed(true);
          // No dart yet: a hand at the board started the takeout, so a tap beside the card ends it and the player throws.
          if (takeout && isPilot && v.visit.darts.length === 0) void act({ type: 'endTakeout' });
        }} />
      )}</Presence>
      {/* After a tie on the round limit the bull-off stays up until its dart is out (docs/UI.md#limit-tur). */}
      {isX01(m) && m.view.phase === 'legWon' && !m.bullTakeout && <LegEnd m={m} />}
      {v.phase === 'matchWon' && !m.bullTakeout && (isX01(m) ? <MatchEnd m={m} isPilot={isPilot} /> : <MiniEnd m={m} isPilot={isPilot} />)}
      <Presence>{records === m.key && !isX01(m) && m.record && <RecordModal m={m} onClose={() => setRecords(null)} />}</Presence>
      <HowToOverlay s={s} />
      {/* The 140+ badge shows the visit total in X01, Free throw and Gotcha (docs/EFEKTY.md). */}
      <FxLayer total={isX01(m) ? m.view.visit.total : m.game === 'freethrow' ? m.view.visitTotal : m.game === 'gotcha' ? m.view.visitScore : null} />
      {overlay}
    </div>
  );
}
