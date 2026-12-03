import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { label } from '../../../games/darts.ts';
import type { GameId } from '../../../games/index.ts';
import type { Verdict } from '../../../games/turns.ts';
import { signed } from '../../../games/turns.ts';
import type { ClientState, LiveMatch } from '../../../server/protocol.ts';
import { DartTile } from '../components/DartTile.tsx';
import { GameIcon } from '../components/GameIcon.tsx';
import { HowToOverlay } from '../components/HowTo.tsx';
import { BullOffPanel } from '../components/BullOff.tsx';
import { Pips, PlayerRow } from '../components/PlayerRow.tsx';
import { usePopupFit } from '../components/popupFit.ts';
import { TurnCard } from '../components/TurnCard.tsx';
import { GameActions } from '../components/GameActions.tsx';
import { X01Hero } from '../components/GameHero.tsx';
import { ResultCard } from '../components/ResultCard.tsx';
import { Button, Icon, Logo, Presence, Qr, act, pilotUrl } from '../components/ui.tsx';
import type { X01Match } from '../match.ts';
import { controls, dartFace, dartTone, heroCorner, isX01, legTarget, playOrder, removedNote, visitScored, x01Dead } from '../match.ts';
import { FxLayer, useAnim } from '../components/FxLayer.tsx';
import { fmtAvg, useNow } from '../util.ts';
import { CricketGrid, MiniEnd, MiniHero, MiniList, MiniSide, RecordIntro, RecordModal, hasBoard } from './MiniBoard.tsx';

const STUCK_AFTER_MS = 15_000;

export function boardPill(s: ClientState): { dot: string; text: string } {
  const b = s.board;
  if (!b.connected) return { dot: 'red', text: 'Board offline' };
  if (b.busy) return { dot: 'amber', text: b.busy.action === 'calibrate' ? 'Calibrating…' : 'Restarting…' };
  if (b.takeout.active) return { dot: 'amber', text: 'Removing darts' };
  if (!b.detecting) return { dot: 'amber', text: 'Detection off' };
  const phase = s.match?.view.phase;
  if (phase === 'legWon') return { dot: 'green', text: 'Leg won' };
  if (phase === 'matchWon') return { dot: 'green', text: 'Game over' };
  return { dot: 'green', text: s.match ? 'Ready' : 'Board ready' };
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
        ? <button className="pill board-pill" aria-label={`Board panel: ${pill.text}`} onClick={onBoard}><span className={`dot ${pill.dot}`} />{pill.text}{Icon.board()}</button>
        : <div className="pill"><span className={`dot ${pill.dot}`} />{pill.text}</div>}
      <button className="icon-btn" aria-label="Menu" onClick={onMenu}>{Icon.menu()}</button>
    </header>
  );
}

/**
 * X01 hero, variant D (DECISIONS.md): name and legs on top, the score big on the left, and on the right half This turn
 * with the visit total and under it the checkout route or BUST. The corner pill only says "Checked out" or that a double
 * is needed to start.
 */
function Hero({ m, flash, onDart, canEdit }: { m: X01Match; flash: number | null; onDart: (i: number) => void; canEdit: boolean }) {
  const v = m.view;
  const p = v.current;
  const target = legTarget(m);
  const visit = v.visit;
  const dead = x01Dead(m);
  return (
    <X01Hero name={m.roster[p].name} legs={target ? { won: v.legs[p], of: target } : null} corner={heroCorner(m)}
      score={v.scores[p]} turn={visitScored(m) ?? 0} bust={visit.bust} checkout={v.checkout}>
      {[0, 1, 2].map(i => {
        const d = visit.darts[i];
        if (!d) {
          const addable = canEdit && i === visit.darts.length && visit.dartsLeft > 0 && v.phase === 'throwing' && !visit.bust;
          return <DartTile key={i} onClick={addable ? () => onDart(i) : undefined} />;
        }
        const face = dartFace(m, d);
        return <DartTile key={`${i}-${flash}`} face={face} tone={dead[i] ? 'dead' : ''} corrected={flash === i}
          onClick={canEdit ? () => onDart(i) : undefined} actionLabel={`Fix dart ${i + 1}: ${face.field}`} />;
      })}
    </X01Hero>
  );
}

function PlayerList({ m, onPick }: { m: X01Match; onPick?: (i: number) => void }) {
  const v = m.view;
  // Up to 4 players the rows stay full size; the stats cards make room for them.
  const compact = m.roster.length > 4;
  const target = legTarget(m);
  const sets = m.options.matchMode.kind === 'sets';
  return (
    <div className="plist">
      {playOrder(m).map(i => {
        const r = m.roster[i];
        const active = i === v.current && v.phase !== 'bulloff';
        const note = removedNote(m, i);
        return (
          <PlayerRow key={i} name={r.name} score={v.scores[i]} active={active} out={!!note} compact={compact}
            onRemove={onPick ? () => onPick(i) : undefined}
            meta={<>
              {note && <span>{note} ·</span>}
              {sets && <span>Sets {v.sets[i]} ·</span>}
              {target ? <Pips won={v.legs[i]} of={target} /> : <span>{v.legs[i]} {v.legs[i] === 1 ? 'leg' : 'legs'}</span>}
              <span style={{ marginLeft: 8 }}>avg {fmtAvg(v.stats[i].matchAvg)}</span>
            </>} />
        );
      })}
    </div>
  );
}

function StatsCards({ m }: { m: X01Match }) {
  const p = m.view.current;
  const st = m.view.stats[p];
  const name = m.roster[p].name.toUpperCase();
  const visits = [...st.lastVisits];
  while (visits.length < 6) visits.push(undefined as unknown as number);
  const tiles: [string, string][] = [
    ['Leg avg', fmtAvg(st.legAvg)], ['Match avg', fmtAvg(st.matchAvg)], ['Best visit', st.bestVisit ? String(st.bestVisit) : '–'],
    ['60+', String(st.c60)], ['80+', String(st.c80)], ['100+', String(st.c100)],
  ];
  return (
    <>
      {m.roster.length <= 2 && <div className="card">
        <div className="caps">{name} · Last visits</div>
        <div className="visits">
          {visits.map((x, i) => x === undefined ? <div key={i} className="none" /> : x === null ? <div key={i} className="bust num">BUST</div> : <div key={i} className="num">{x}</div>)}
        </div>
      </div>}
      <div className="card stats-card">
        <div className="caps">{name} · This match</div>
        <div className={`mstats ${m.roster.length >= 4 ? 'tight' : ''}`}>
          {tiles.map(([l, val]) => <div key={l}><span className="l">{l}</span><span className="num">{val}</span></div>)}
        </div>
      </div>
    </>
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
  const [n, unit] = m.game === 'cricket' ? [m.view.visitMarks, 'mark'] : [hits, 'hit'];
  // Bullseye: the visit's points with a sign, +3 or −2.
  const headline = verdict ? verdict.text : m.game === 'bullseye' ? signed(m.view.visitPoints, true) : scored !== null ? String(scored) : `${n} ${unit}${n === 1 ? '' : 's'}`;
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
          const face = dartFace(m, d);
          const dartStyle = isX01(m) ? (dead?.[i] ? 'dead' : '') : dartTone(m, m.view.visit.good[i], d);
          return <DartTile key={i} face={face} tone={dartStyle}
            onClick={canEdit ? () => onDart(i) : undefined} actionLabel={`Fix dart ${i + 1}: ${face.field}`} />;
        })}
      </TurnCard>
    </div>
  );
}

// Leg and match end look the same in every game: kicker, winner and big tiles, with no lines under them;
// the action row under the side column says what comes next (docs/UI.md, Start i koniec meczu).
const toSummary = () => act({ type: 'closeMatch', then: 'summary' });

/** What the leg end says, on the scoreboard and on the pilot. */
export function legEnd(m: X01Match) {
  const v = m.view;
  const leg = v.lastLeg!;
  return {
    kicker: `${m.options.matchMode.kind === 'sets' ? `Set ${v.set} · ` : ''}Leg ${v.legNo} won`,
    title: m.roster[leg.winner].name,
    who: { roster: m.roster, winners: [leg.winner] },
    tiles: [{ label: 'Checkout', value: label(leg.checkout) }, { label: 'Darts', value: leg.darts }, { label: 'Leg avg', value: fmtAvg(leg.avg) }],
  };
}

export function matchEnd(m: X01Match) {
  const v = m.view;
  const w = v.matchWinner!;
  const sets = m.options.matchMode.kind === 'sets';
  return {
    kicker: 'Winner',
    title: m.roster[w].name,
    who: { roster: m.roster, winners: [w] },
    tiles: [
      { label: sets ? 'Sets' : 'Legs', value: [...(sets ? v.sets : v.legs)].sort((a, b) => b - a).join('–') },
      { label: 'Match avg', value: fmtAvg(v.stats[w].matchAvg) },
      { label: 'Checkout', value: v.lastLeg ? label(v.lastLeg.checkout) : '–' },
    ],
  };
}

function LegEnd({ m }: { m: X01Match }) {
  return <div className="overlay result-overlay turn-surface"><ResultCard {...legEnd(m)} /></div>;
}

function MatchEnd({ m, isPilot }: { m: X01Match; isPilot: boolean }) {
  return (
    <div className="overlay result-overlay turn-surface">
      <ResultCard {...matchEnd(m)} actions={isPilot && <Button variant="primary" onClick={toSummary}>Summary</Button>} />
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
    <div className="qr-overlay" onClick={onClose} role="dialog" aria-label="Scan to take control">
      <div ref={content} className="qr-content">
        <Qr text={url} />
        <div className="lobby-text">
          <div className="kicker">PILOT</div>
          <h1>Scan to take<br />control</h1>
          <p>Your phone becomes the pilot.</p>
          <div className="url">or open <b>{url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</b></div>
          <p style={{ fontSize: 'calc(20 * var(--u))' }}>Tap anywhere to close</p>
        </div>
      </div>
    </div>
  );
}

/** Hero and list of a minigame; Cricket's grid tells the hero whether its names overflow (state here, set before paint). */
function MiniMain({ m, flash, onFix, isPilot, onRecords, onPlayer, actions }: { m: Exclude<LiveMatch, X01Match>; flash: number | null; onFix: (i: number) => void; isPilot: boolean; onRecords: () => void; onPlayer?: (i: number) => void; actions: ReactNode }) {
  const [overflow, setOverflow] = useState(false);
  return (
    <>
      <MiniHero m={m} flash={flash} onDart={onFix} canEdit={isPilot} onRecords={onRecords} overflow={overflow} />
      <aside className="side">{m.game === 'cricket' ? <CricketGrid m={m} onPick={onPlayer} overflow={overflow} onOverflow={setOverflow} /> : <><MiniList m={m} onPick={onPlayer} /><MiniSide m={m} /></>}{actions}</aside>
    </>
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
  const third = reroll ? { label: 'Reroll numbers', onClick: () => act({ type: 'reroll' }) }
    : c.endInstead ? { label: 'End match', onClick: onEnd }
    : c.finish ? { label: 'Finish', onClick: () => act({ type: 'endMatch', save: true }) } : null;
  const actions = isPilot && <GameActions extra={third ?? undefined} onUndo={c.canUndo ? () => act({ type: 'undo' }) : undefined}
    primary={c.primary ? { label: c.primary.label, onClick: () => act(c.primary!.cmd) } : undefined} />;

  return (
    <div className="big">
      <BigHeader s={s} sub={m.description} game={m.game} onBoard={onBoard} onMenu={onMenu} />
      {!s.board.connected && <div className="banner">Board offline · tap a dart to enter it by hand</div>}
      <main className={`board-main ${!isX01(m) && hasBoard(m) ? 'with-board' : ''}`}>
        {isX01(m) ? (
          <>
            <Hero m={m} flash={flash} onDart={onFix} canEdit={isPilot} />
            <aside className="side">
              <PlayerList m={m} onPick={onPlayer} />
              {m.roster.length <= 4 && <StatsCards m={m} />}
              {actions}
            </aside>
          </>
        ) : (
          <MiniMain m={m} flash={flash} onFix={onFix} isPilot={isPilot} onRecords={() => setRecords(m.key)} onPlayer={onPlayer} actions={actions} />
        )}
      </main>
      {m.intro && !isX01(m) ? <RecordIntro m={m} />
        : <Presence>{(v.phase === 'bulloff' || m.bullTakeout) && <BullOff m={m} isPilot={isPilot} />}</Presence>}
      <Presence>{showTurn && !turnDismissed && (
        <TurnOverlay s={s} m={m} onDart={onFix} canEdit={isPilot} onDismiss={() => {
          setTurnDismissed(true);
          // No dart yet: a hand at the board started the takeout, so a tap beside the card ends it and the player throws.
          if (takeout && isPilot && v.visit.darts.length === 0) void act({ type: 'endTakeout' });
        }} />
      )}</Presence>
      {isX01(m) && m.view.phase === 'legWon' && <LegEnd m={m} />}
      {v.phase === 'matchWon' && (isX01(m) ? <MatchEnd m={m} isPilot={isPilot} /> : <MiniEnd m={m} isPilot={isPilot} />)}
      <Presence>{records === m.key && !isX01(m) && m.record && <RecordModal m={m} onClose={() => setRecords(null)} />}</Presence>
      <HowToOverlay s={s} />
      {/* The 140+ badge shows the visit total in X01, Free throw and Gotcha (docs/EFEKTY.md). */}
      <FxLayer total={isX01(m) ? m.view.visit.total : m.game === 'freethrow' ? m.view.visitTotal : m.game === 'gotcha' ? m.view.visitScore : null} />
      {overlay}
    </div>
  );
}
