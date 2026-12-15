import { t, tn } from '../i18n.ts';
import type { ClientState, LiveMatch } from '../../../server/protocol.ts';
import type { ReactNode } from 'react';
import { useState } from 'react';
import type { Dart } from '../../../games/darts.ts';
import { BullOffPanel } from '../components/BullOff.tsx';
import { DartTile } from '../components/DartTile.tsx';
import { Keypad } from '../components/FixSheet.tsx';
import { Pips, PlayerRow } from '../components/PlayerRow.tsx';
import { Avatar, AvatarChip, useFaces } from '../components/Avatar.tsx';
import { Button, Icon, act } from '../components/ui.tsx';
import type { LobbyRecord } from '../../../server/protocol.ts';
import { aimHint, controls, dartFace, dartTone, isX01, legTarget, playOrder, removedNote, shortDescription, sideName, sideRemovedNote, teamsOf, throwing, turnHead, withTournament, x01Dead } from '../match.ts';
import { fmtAvg } from '../util.ts';
import { Records } from './Lobby.tsx';
import { EffectsTile, LastMatchCard, NewMatchButton, PlayersTile, RematchButton, TournamentsCard } from '../components/Home.tsx';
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
        ? <button className="pill board-pill" aria-label={t('Board panel: {text}', { text: pill.text })} onClick={onBoard}>{inner}{Icon.board(18)}</button>
        : <div className="pill">{inner}</div>}
      <button className="icon-btn" aria-label={t('Menu')} onClick={onMenu}>{Icon.menu()}</button>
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
  return <div className="av-chips"><span className="muted" style={{ fontSize: 'var(--fs-ui-sm)' }}>{t('Numbers:')}</span>{m.roster.map((r, i) => <AvatarChip key={i} a={faces[i]} name={r.name} value={m.view.numbers[i]} left={!!removedNote(m, i)} />)}</div>;
}

function Players({ m, onPick }: { m: LiveMatch; onPick?: (i: number) => void }) {
  const v = m.view;
  const legsWord = (n: number) => tn(n, '{n} leg', '{n} legs');
  const faces = useFaces(m.roster);
  return (
    <div className="p-players">
      {playOrder(m).map(i => {
        // In a team match a row per team: its name, the player throwing for it (docs/DRUZYNY.md#ekran-wyników).
        const teams = teamsOf(m);
        const r = teams ? { name: sideName(m, i) } : m.roster[i];
        const active = i === v.current && v.phase !== 'bulloff';
        let meta: ReactNode, big: string, out = false;
        if (isX01(m)) {
          // Legs as dots toward the target, like the rows on the scoreboard.
          const target = legTarget(m);
          const sets = m.options.matchMode.kind === 'sets' ? `${tn(m.view.sets[i], '{n} set', '{n} sets')} · ` : '';
          const avg = t('avg {n}', { n: fmtAvg(teams ? m.view.teamStats[i].matchAvg : m.view.stats[i].matchAvg) });
          meta = target ? <>{sets}<Pips won={m.view.legs[i]} of={target} />{avg}</> : `${sets}${legsWord(m.view.legs[i])} · ${avg}`;
          big = String(m.view.scores[i]);
        } else {
          ({ meta, value: big, out } = m.view.rows[i]);
          // The active player's line shows what the hero shows on the big screen.
          // Free throw: the number on the line is the average, the hero's caption names the visit total.
          if (active) meta = [m.game === 'freethrow' ? t('Average') : m.view.hero.caption, m.view.hero.note].filter(Boolean).join(' · ');
          if (active && m.game === '121') meta += ` · ${tn(m.view.attemptLeft, '{n} dart left in attempt', '{n} darts left in attempt')} · ${'♡'.repeat(m.view.lives)}`;
          if (active && m.game === 'catch40' && m.view.phase === 'throwing') meta = t('Target {target} · {left} left · {darts} left', { target: m.view.target, left: m.view.remaining, darts: tn(m.view.attemptLeft, '{n} dart', '{n} darts') });
        }
        const note = sideRemovedNote(m, i);
        if (note) meta = note;
        else if (teams && active) meta = <>{m.roster[throwing(m)].name} · {meta}</>;
        // Hare and Hounds: the count big, its total small.
        const [count, total] = m.game === 'hare' ? big.split(' / ') : [big];
        return (
          <PlayerRow key={i} layout="pilot" name={r.name} meta={meta} active={active} out={out || !!note}
            avatar={isX01(m) || teams ? undefined : <Avatar a={faces[i]} name={r.name} left={!!note} decorative className="row-av" />}
            score={<>{count}{total && <span className="of"> / {total}</span>}</>}
            onRemove={onPick ? () => onPick(teams ? teams[i].find(p => !v.removed[p]) ?? teams[i][0] : i) : undefined} />
        );
      })}
    </div>
  );
}

function checkoutHint(m: LiveMatch): string | null {
  if (m.view.phase !== 'throwing') return null;
  if (!isX01(m) && m.game !== '121' && m.game !== 'randomco' && m.game !== 'catch40') return null;
  return m.view.checkout ? t('Checkout {route}', { route: m.view.checkout }) : null;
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
        const tone = isX01(m) ? (x01Dead(m)[i] ? 'dead' : '') : dartTone(m, m.view.visit.good[i], d, i);
        return <DartTile key={editable ? `${i}-${flash}` : i} layout="pilot" face={dartFace(m, d, i)} tone={tone}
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
        <span className="caps">{t('{name} · this turn', { name: m.roster[throwing(m)].name })}</span>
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
    const summary = <Button variant="primary" className="block" onClick={() => act({ type: 'closeMatch', then: 'summary' })}>{t('Summary')}</Button>;
    return isX01(m)
      ? <ResultCard layout="pilot" {...matchEnd(m)} actions={summary} />
      : <ResultCard layout="pilot" {...miniEnd(m)} banner={m.newRecord && <RecordBanner n={m.newRecord} />} actions={summary} />;
  }
  if (s.board.takeout.active) {
    return <div className="banner info" style={{ borderRadius: 16 }}>{t("Removing darts… don't throw yet")}</div>;
  }
  if (m.game === 'killer' && m.view.canReroll) {
    return (
      <div className="box">
        <KillerNumbers m={m} />
        <button className="btn block" onClick={() => act({ type: 'reroll' })}>{t('Reroll numbers')}</button>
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
      <PhoneHeader s={s} title={withTournament(m, shortDescription(m))} onMenu={onMenu} onBoard={onBoard} />
      {offline && <div className="banner">{t('Board offline · enter darts by hand')}</div>}
      <div className="phone-body">
        <Roster m={m} onPick={onPlayer} />
        <PhaseCard s={s} m={m} />
        {!inBull && <Turn m={m} editable onDart={onFix} hint={checkoutHint(m) ?? aimHint(m) ?? c.hint} />}
        {offline && !inBull && v.phase === 'throwing' && v.visit.dartsLeft > 0 && (
          <div className="section">
            <span className="caps">{t('Enter dart {n}', { n: v.visit.darts.length + 1 })}</span>
            <Keypad cur={null} onPick={addDart} />
          </div>
        )}
      </div>
      <GameActions layout="pilot" onUndo={c.canUndo ? () => act({ type: 'undo' }) : undefined}
        extra={c.endInstead ? { label: t('End match'), onClick: onEnd } : c.finish ? { label: t('Finish'), onClick: () => act({ type: 'endMatch', save: true }) } : undefined}
        primary={c.primary ? { label: c.primary.label, onClick: () => act(c.primary!.cmd) } : undefined} />
    </div>
  );
}

/** Phone that is not the pilot: a small read-only scoreboard. */
export function PhoneWatch({ s, onMenu }: { s: ClientState; onMenu: () => void }) {
  const m = s.match;
  return (
    <div className="phone">
      <PhoneHeader s={s} title={m ? withTournament(m, shortDescription(m)) : 'ITDarts'} onMenu={onMenu} />
      <div className="phone-body">
        {m ? (
          <>
            <Roster m={m} />
            {m.view.phase !== 'bulloff' && <Turn m={m} editable={false} onDart={() => undefined} />}
          </>
        ) : (
          <div className="center-msg">
            <h2>{t('No match right now')}</h2>
            <p>{t('Take control to start one, or look at the stats.')}</p>
          </div>
        )}
        <div className="p-hint">{s.pilot ? t('Pilot: {name}', { name: s.pilot.deviceName }) : t('Nobody is the pilot yet')}</div>
      </div>
      <div className="p-actions lead">
        <a className="btn" href="/stats" style={{ textDecoration: 'none' }}>{t('Players')}</a>
        <button className="btn primary" onClick={() => act({ type: 'takeControl' })}>{t('Take control')}</button>
      </div>
    </div>
  );
}

/** Pilot phone with no match running. */
export function PhoneHome({ s, onMenu, onBoard, onNew, onNewTournament, onRecord }: {
  s: ClientState; onMenu: () => void; onBoard: () => void; onNew: () => void; onNewTournament: () => void; onRecord: (r: LobbyRecord) => void;
}) {
  const last = s.lastMatch;
  return (
    <div className="phone">
      <PhoneHeader s={s} title="ITDarts" onMenu={onMenu} onBoard={onBoard} />
      <div className="phone-body">
        <nav className="home-tiles"><PlayersTile players={s.players} /><EffectsTile fx={s.effects} /></nav>
        {s.tournaments.length > 0 && (
          <TournamentsCard s={s} max={Infinity} onNew={onNewTournament}
            onStart={r => act({ type: 'startTournamentMatch', id: r.tournament.id, slot: r.match.slot })}
            onOpen={id => act({ type: 'showTournament', id })} />
        )}
        <LastMatchCard last={last} players={s.players} />
        {/* The office records from the lobby: the phone does everything the kiosk does (docs/UI.md, Ekrany i tryby). */}
        <Records lastId={last?.id} onPick={onRecord} />
      </div>
      <div className="p-actions" style={{ gridTemplateColumns: '1fr' }}>
        <NewMatchButton onClick={onNew} />
        {last && !last.tournament && <RematchButton last={last} players={s.players} onClick={() => act({ type: 'rematch' })} />}
      </div>
    </div>
  );
}
