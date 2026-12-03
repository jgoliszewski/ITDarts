import { plural } from '../../../games/turns.ts';
import type { ClientState, LiveMatch } from '../../../server/protocol.ts';
import type { ReactNode } from 'react';
import { useState } from 'react';
import type { Dart } from '../../../games/darts.ts';
import { BullOffPanel } from '../components/BullOff.tsx';
import { DartTile } from '../components/DartTile.tsx';
import { Keypad } from '../components/FixSheet.tsx';
import { Pips, PlayerRow } from '../components/PlayerRow.tsx';
import { Avatar, AvatarChip, RematchLabel, useFaces } from '../components/Avatar.tsx';
import { Button, Icon, act } from '../components/ui.tsx';
import type { LobbyRecord } from '../../../server/protocol.ts';
import { aimHint, controls, dartFace, dartTone, isX01, legTarget, playOrder, removedNote, shortDescription, turnHead, x01Dead } from '../match.ts';
import { fmtAvg } from '../util.ts';
import { Records } from './Lobby.tsx';
import { CricketGrid, miniEnd, recordIntro } from './MiniBoard.tsx';
import { boardPill, legEnd, matchEnd } from './Scoreboard.tsx';
import { GameActions } from '../components/GameActions.tsx';
import { RecordBanner, ResultCard } from '../components/ResultCard.tsx';

export function PhoneHeader({ s, title, onMenu, onBoard }: { s: ClientState; title: string; onMenu: () => void; onBoard?: () => void }) {
  const pill = boardPill(s);
  const inner = <><span className={`dot ${pill.dot}`} />{pill.text}</>;
  // Only the pilot opens the board panel; for anyone else the status is plain text, not a button (B#17).
  return (
    <header className="phone-header">
      <div className="title">{title}</div>
      {onBoard
        ? <button className="pill board-pill" aria-label={`Board panel: ${pill.text}`} onClick={onBoard}>{inner}{Icon.board(18)}</button>
        : <div className="pill">{inner}</div>}
      <button className="icon-btn" aria-label="Menu" onClick={onMenu}>{Icon.menu()}</button>
    </header>
  );
}

/** Cricket: the marks table of the scoreboard's right column instead of the player rows (docs/UI.md, Telefon). */
function Roster({ m, onPick }: { m: LiveMatch; onPick?: (i: number) => void }) {
  const [overflow, setOverflow] = useState(false);
  return m.game === 'cricket' ? <CricketGrid m={m} onPick={onPick} overflow={overflow} onOverflow={setOverflow} /> : <Players m={m} onPick={onPick} />;
}

/** Killer's numbers before the first dart: avatar and number per player. */
function KillerNumbers({ m }: { m: Extract<LiveMatch, { game: 'killer' }> }) {
  const faces = useFaces(m.roster);
  return <div className="av-chips"><span className="muted" style={{ fontSize: 'var(--fs-ui-sm)' }}>Numbers:</span>{m.roster.map((r, i) => <AvatarChip key={i} a={faces[i]} name={r.name} value={m.view.numbers[i]} left={!!removedNote(m, i)} />)}</div>;
}

function Players({ m, onPick }: { m: LiveMatch; onPick?: (i: number) => void }) {
  const v = m.view;
  const legsWord = (n: number) => `${n} ${n === 1 ? 'leg' : 'legs'}`;
  const faces = useFaces(m.roster);
  return (
    <div className="p-players">
      {playOrder(m).map(i => {
        const r = m.roster[i];
        const active = i === v.current && v.phase !== 'bulloff';
        let meta: ReactNode, big: string, out = false;
        if (isX01(m)) {
          // Legs as dots toward the target, like the rows on the scoreboard.
          const target = legTarget(m);
          const sets = m.options.matchMode.kind === 'sets' ? `${m.view.sets[i]} sets · ` : '';
          const avg = `avg ${fmtAvg(m.view.stats[i].matchAvg)}`;
          meta = target ? <>{sets}<Pips won={m.view.legs[i]} of={target} />{avg}</> : `${sets}${legsWord(m.view.legs[i])} · ${avg}`;
          big = String(m.view.scores[i]);
        } else {
          ({ meta, value: big, out } = m.view.rows[i]);
          // The active player's line shows what the hero shows on the big screen.
          // Free throw: the number on the line is the average, the hero's caption names the visit total.
          if (active) meta = [m.game === 'freethrow' ? 'Average' : m.view.hero.caption, m.view.hero.note].filter(Boolean).join(' · ');
          if (active && m.game === '121') meta += ` · ${m.view.attemptLeft} darts left in attempt · ${'♡'.repeat(m.view.lives)}`;
          if (active && m.game === 'catch40' && m.view.phase === 'throwing') meta = `Target ${m.view.target} · ${m.view.remaining} left · ${plural(m.view.attemptLeft, 'dart')} left`;
        }
        const note = removedNote(m, i);
        if (note) meta = note;
        // Hare and Hounds: the count big, its total small.
        const [count, total] = m.game === 'hare' ? big.split(' / ') : [big];
        return (
          <PlayerRow key={i} layout="pilot" name={r.name} meta={meta} active={active} out={out || !!note}
            avatar={isX01(m) ? undefined : <Avatar a={faces[i]} name={r.name} left={!!note} decorative className="row-av" />}
            score={<>{count}{total && <span className="of"> / {total}</span>}</>}
            onRemove={onPick ? () => onPick(i) : undefined} />
        );
      })}
    </div>
  );
}

function checkoutHint(m: LiveMatch): string | null {
  if (m.view.phase !== 'throwing') return null;
  if (!isX01(m) && m.game !== '121' && m.game !== 'randomco' && m.game !== 'catch40') return null;
  return m.view.checkout ? `Checkout ${m.view.checkout}` : null;
}

function Darts({ m, editable, onDart }: { m: LiveMatch; editable: boolean; onDart: (i: number) => void }) {
  const v = m.view;
  const flash = m.lastFix && Date.now() - m.lastFix.at < 3000 ? m.lastFix.index : null;
  return (
    <div className="p-darts">
      {[0, 1, 2].map(i => {
        const d = v.visit.darts[i];
        if (!d) {
          const addable = editable && i === v.visit.darts.length && v.visit.dartsLeft > 0 && v.phase === 'throwing';
          return <DartTile key={i} layout="pilot" onClick={addable ? () => onDart(i) : undefined} />;
        }
        // As on the scoreboard (D1): neutral in scoring games, a dart that did nothing dimmed, green and red in games counted in hits.
        const tone = isX01(m) ? (x01Dead(m)[i] ? 'dead' : '') : dartTone(m, m.view.visit.good[i], d);
        return <DartTile key={editable ? `${i}-${flash}` : i} layout="pilot" face={dartFace(m, d)} tone={tone}
          corrected={editable && flash === i} onClick={editable ? () => onDart(i) : undefined} />;
      })}
    </div>
  );
}

/** This turn: whose, what it made so far, and the darts; just above the action bar, in reach of the thumb (B#10). */
function Turn({ m, editable, onDart, hint }: { m: LiveMatch; editable: boolean; onDart: (i: number) => void; hint?: string }) {
  const head = turnHead(m);
  return (
    <div className="section p-turn">
      <div className="p-turn-head">
        <span className="caps">{m.roster[m.view.current].name} · this turn</span>
        <span className={`num ${head.tone}`}>{head.text}</span>
      </div>
      <Darts m={m} editable={editable} onDart={onDart} />
      {hint !== undefined && <div className="p-hint">{hint}</div>}
    </div>
  );
}

function PhaseCard({ s, m }: { s: ClientState; m: LiveMatch }) {
  const v = m.view;
  if (m.intro && m.record && !isX01(m)) {
    return <ResultCard layout="pilot" {...recordIntro(m)} />;
  }
  const b = v.bullOff;
  if (b && (v.phase === 'bulloff' || m.bullTakeout)) {
    return <div className="box p-bull"><BullOffPanel m={m} b={b} picks /></div>;
  }
  if (isX01(m) && m.view.phase === 'legWon' && m.view.lastLeg) return <ResultCard layout="pilot" {...legEnd(m)} />;
  if (v.phase === 'matchWon') {
    const summary = <Button variant="primary" className="block" onClick={() => act({ type: 'closeMatch', then: 'summary' })}>Summary</Button>;
    return isX01(m)
      ? <ResultCard layout="pilot" {...matchEnd(m)} actions={summary} />
      : <ResultCard layout="pilot" {...miniEnd(m)} banner={m.newRecord && <RecordBanner n={m.newRecord} />} actions={summary} />;
  }
  if (s.board.takeout.active) {
    return <div className="banner info" style={{ borderRadius: 16 }}>Removing darts… don't throw yet</div>;
  }
  if (m.game === 'killer' && m.view.canReroll) {
    return (
      <div className="box">
        <KillerNumbers m={m} />
        <button className="btn block" onClick={() => act({ type: 'reroll' })}>Reroll numbers</button>
      </div>
    );
  }
  return null;
}

export function PhonePilot({ s, onMenu, onBoard, onFix, onEnd, onPlayer }: {
  s: ClientState; onMenu: () => void; onBoard: () => void; onFix: (i: number) => void; onEnd: () => void; onPlayer: (i: number) => void;
}) {
  const m = s.match!;
  const v = m.view;
  const c = controls(s);
  const offline = !s.board.connected;
  const addDart = (d: Dart) => act({ type: 'dart', dart: d });
  const inBull = v.phase === 'bulloff' || m.bullTakeout;
  return (
    <div className="phone">
      <PhoneHeader s={s} title={shortDescription(m)} onMenu={onMenu} onBoard={onBoard} />
      {offline && <div className="banner">Board offline · enter darts by hand</div>}
      <div className="phone-body">
        <Roster m={m} onPick={onPlayer} />
        <PhaseCard s={s} m={m} />
        {!inBull && <Turn m={m} editable onDart={onFix} hint={checkoutHint(m) ?? aimHint(m) ?? c.hint} />}
        {offline && !inBull && v.phase === 'throwing' && v.visit.dartsLeft > 0 && (
          <div className="section">
            <span className="caps">Enter dart {v.visit.darts.length + 1}</span>
            <Keypad cur={null} onPick={addDart} />
          </div>
        )}
      </div>
      <GameActions layout="pilot" onUndo={c.canUndo ? () => act({ type: 'undo' }) : undefined}
        extra={c.endInstead ? { label: 'End match', onClick: onEnd } : c.finish ? { label: 'Finish', onClick: () => act({ type: 'endMatch', save: true }) } : undefined}
        primary={c.primary ? { label: c.primary.label, onClick: () => act(c.primary!.cmd) } : undefined} />
    </div>
  );
}

/** Phone that is not the pilot: a small read-only scoreboard. */
export function PhoneWatch({ s, onMenu }: { s: ClientState; onMenu: () => void }) {
  const m = s.match;
  return (
    <div className="phone">
      <PhoneHeader s={s} title={m ? shortDescription(m) : 'ITDarts'} onMenu={onMenu} />
      <div className="phone-body">
        {m ? (
          <>
            <Roster m={m} />
            {m.view.phase !== 'bulloff' && <Turn m={m} editable={false} onDart={() => undefined} />}
          </>
        ) : (
          <div className="center-msg">
            <h2>No match right now</h2>
            <p>Take control to start one, or look at the stats.</p>
          </div>
        )}
        <div className="p-hint">{s.pilot ? `Pilot: ${s.pilot.deviceName}` : 'Nobody is the pilot yet'}</div>
      </div>
      <div className="p-actions lead">
        <a className="btn" href="/stats" style={{ textDecoration: 'none' }}>Players</a>
        <button className="btn primary" onClick={() => act({ type: 'takeControl' })}>Take control</button>
      </div>
    </div>
  );
}

/** Pilot phone with no match running. */
export function PhoneHome({ s, onMenu, onBoard, onNew, onRecord }: {
  s: ClientState; onMenu: () => void; onBoard: () => void; onNew: () => void; onRecord: (r: LobbyRecord) => void;
}) {
  const last = s.lastMatch;
  return (
    <div className="phone">
      <PhoneHeader s={s} title="ITDarts" onMenu={onMenu} onBoard={onBoard} />
      <div className="phone-body">
        <nav className="phone-nav">
          <a className="btn" href="/stats">Players</a>
          <a className="btn" href="/effects">Effects</a>
        </nav>
        {last && (
          <div className="box">
            <span className="caps" style={{ fontSize: 'var(--fs-ui-sm)' }}>Last match · {last.description.replace(/^X01 · /, '')}</span>
            {last.players.map((p, i) => (
              // As in the lobby: the winner in plain white, a removed player in --off (not faded).
              <div key={i} className="option-row">
                <span style={{ fontWeight: p.winner || last.players.length === 1 ? 800 : 500, color: p.left ? 'var(--off)' : p.winner || last.players.length === 1 ? 'var(--text)' : 'var(--muted)' }}>{p.name}{p.left && ' · Left'}</span>
                <span className="num" style={{ fontSize: 'var(--fs-ui-2xl)', color: p.left ? 'var(--off)' : p.winner || last.players.length === 1 ? 'var(--text)' : 'var(--muted)' }}>{p.value}</span>
              </div>
            ))}
          </div>
        )}
        {/* The office records from the lobby: the phone does everything the kiosk does (docs/UI.md, Ekrany i tryby). */}
        <Records lastId={last?.id} onPick={onRecord} />
        <div className="phone-start">
          <div className="caps">{last ? 'Ready for the next one' : 'No match yet'}</div>
          <h2>Game on?</h2>
        </div>
      </div>
      <div className="p-actions" style={{ gridTemplateColumns: '1fr' }}>
        <button className="btn primary" onClick={onNew}>New match</button>
        {last && <button className="btn" onClick={() => act({ type: 'rematch' })}><RematchLabel players={last.players} /></button>}
      </div>
    </div>
  );
}
