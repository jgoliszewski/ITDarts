// One game screen for every game (docs/UI.md, Ekran wyników; ADR 0005): the player throwing on the left, the game's scene
// with the strip of darts in the middle, the player tiles (Cricket: its grid) and the pilot's buttons on the right.
import type { CSSProperties, ReactNode } from 'react';
import { useState } from 'react';
import { START_TARGET } from '../../../games/121.ts';
import { checkoutPoints, FIRST_TARGET } from '../../../games/catch40.ts';
import type { Dart } from '../../../games/darts.ts';
import { label } from '../../../games/darts.ts';
import { altRoute } from '../../../games/x01/alt.ts';
import type { LiveMatch } from '../../../server/protocol.ts';
import { Avatar, useFaces } from '../components/Avatar.tsx';
import { DartTile } from '../components/DartTile.tsx';
import { AttemptBar, Hearts, PlayerTile, RecordPanel, RouteHint, TargetAxis, TurnStrip, VisitBars } from '../components/GameHero.tsx';
import { RoleToken } from '../components/HeroBoard.tsx';
import { Pips } from '../components/PlayerRow.tsx';
import { t } from '../i18n.ts';
import type { MiniMatch, X01Match } from '../match.ts';
import { cricketHeaders, dartFace, dartTone, heroCorner, isX01, legTarget, playOrder, removedNote, sideName, sideRemovedNote, teamsOf, throwing, x01Dead } from '../match.ts';
import { attemptBar, axis121, axisCatch40, ladderMarks, recordPanel } from '../records.ts';
import { livesOf, playerPanel, recordNow, tileCells, tileKey, tileProgress, tileScore, turnValue } from '../tiles.ts';
import { boardNote } from './boardHero.ts';
import { CricketGrid, HolScale, RaceBoard, ToBeat, attemptEnd, hasBoard, heroNote, recordBound, roleOf } from './MiniBoard.tsx';
import { GlassScene } from './GlassScene.tsx';
import { ClosestBoard, HalveItBoard, SurvivorBoard } from './PartyBoards.tsx';
import { SnakesBoard } from './SnakesBoard.tsx';
import { TicTacToeGrid } from './TicTacToeGrid.tsx';

interface GameMainProps {
  m: LiveMatch;
  flash: number | null;
  onFix: (i: number) => void;
  isPilot: boolean;
  onRecords: () => void;
  onPlayer?: (i: number) => void;
  actions: ReactNode;
}

export function GameMain({ m, flash, onFix, isPilot, onRecords, onPlayer, actions }: GameMainProps) {
  // Cricket's grid tells the left column whether its names overflow (state here, set before paint).
  const [overflow, setOverflow] = useState(false);
  const board = !isX01(m) && hasBoard(m);
  const n = m.roster.length;
  // Cricket from 6 players: a wider right column, so the grid's columns stay readable; no wider than for 6, so the board keeps its card.
  const right = m.game === 'cricket' && n >= 6 ? 150 + 140 * 6 : 520;
  return (
    <main className={`game-main ${board ? 'with-board' : ''}`} style={{ '--right': `calc(${right} * var(--u))` } as CSSProperties}>
      <PlayerColumn m={m} board={board} overflow={overflow} onRecords={onRecords} />
      <div className="mid">
        <Scene m={m} onRecords={onRecords} />
        <TurnStrip turn={turnValue(m)}><StripDarts m={m} flash={flash} onDart={onFix} canEdit={isPilot} /></TurnStrip>
      </div>
      <aside className="side">
        {m.game === 'cricket' ? <CricketGrid m={m} onPick={onPlayer} overflow={overflow} onOverflow={setOverflow} /> : <Tiles m={m} onPick={onPlayer} />}
        {actions}
      </aside>
    </main>
  );
}

/** The three darts of the visit; the pilot taps one to fix it, or the next empty one to add a dart. */
function StripDarts({ m, flash, onDart, canEdit }: { m: LiveMatch; flash: number | null; onDart: (i: number) => void; canEdit: boolean }) {
  const v = m.view;
  const visit = v.visit;
  const bust = isX01(m) && m.view.visit.bust;
  const dead = isX01(m) ? x01Dead(m) : null;
  return <>
    {[0, 1, 2].map(i => {
      const d = visit.darts[i];
      if (!d) {
        const addable = canEdit && i === visit.darts.length && visit.dartsLeft > 0 && v.phase === 'throwing' && !bust;
        return <DartTile key={i} onClick={addable ? () => onDart(i) : undefined} />;
      }
      const face = dartFace(m, d, i);
      const tone = isX01(m) ? (dead![i] ? 'dead' : '') : dartTone(m, m.view.visit.good[i], d, i);
      return <DartTile key={`${i}-${flash}`} face={face} tone={tone} corrected={flash === i}
        onClick={canEdit ? () => onDart(i) : undefined} actionLabel={t('Fix dart {n}: {field}', { n: i + 1, field: face.field })} />;
    })}
  </>;
}

/** X01: sets and legs as dots under the name. */
function X01Dots({ m }: { m: X01Match }) {
  const v = m.view, p = v.current, mm = m.options.matchMode, target = legTarget(m);
  return (
    <div className="hx">
      {mm.kind === 'sets' && mm.firstTo <= 7 && <span className="kd"><span className="kl">{t('Sets')}</span><Pips won={v.sets[p]} of={mm.firstTo} /></span>}
      {target && <span className="kd"><span className="kl">{t('Legs')}</span><Pips won={v.legs[p]} of={target} /></span>}
    </div>
  );
}

/** What stands under the name: X01's dots, the hearts, the Hare and Hounds role. */
function Extras({ m }: { m: LiveMatch }) {
  if (isX01(m)) {
    const corner = heroCorner(m);
    return <><X01Dots m={m} />{corner && <div className={`status ${corner.tone}`}>{corner.text}</div>}</>;
  }
  const p = m.view.current;
  const lives = livesOf(m, p);
  if (lives) {
    const losing = m.game === '121' ? attemptEnd(m) === 'failed' : m.game === 'hol' ? m.view.losing : false;
    return <div className="hx">
      <Hearts lives={lives.lives} max={lives.max} losing={losing} />
      {m.game === 'killer' && m.view.killer[p] && <b className="tag">Killer</b>}
    </div>;
  }
  if (m.game === 'hare') return <div className={`role ${roleOf(m, p)}`}><RoleToken role={roleOf(m, p)} />{m.view.rows[p].meta}</div>;
  return null;
}

/** The line under the big number, where the game has one the scene does not already show. */
function noteOf(m: LiveMatch, board: boolean): string | null {
  if (isX01(m) || m.game === '121' || m.game === 'catch40' || m.game === 'hol' || m.game === 'knockout') return null;
  return board ? boardNote(m as never) : heroNote(m) || null;
}

/** The left column (docs/UI.md, Lewa kolumna): name, extras, the label and the big number, the record panel and the stats. */
export function PlayerColumn({ m, board, overflow, onRecords }: { m: LiveMatch; board: boolean; overflow: boolean; onRecords: () => void }) {
  const v = m.view;
  const p = v.current;
  const panel = playerPanel(m, board);
  const note = noteOf(m, board);
  const rec = !isX01(m) && m.record ? recordPanel(m.record, m.roster, p, recordBound(m), recordNow(m)) : null;
  // Cricket columns that show avatars (or numbers from 5 players) leave the names to this legend (docs/UI.md, Awatary graczy).
  const headers = cricketHeaders(m.roster.length, overflow);
  const legend = m.game === 'cricket' && !teamsOf(m) && headers !== 'names';
  const faces = useFaces(m.roster);
  const teams = teamsOf(m);
  const who = m.roster[throwing(m)].name;
  return (
    <section className="card pcol">
      <div className="pname"><span>{who}</span></div>
      {teams && <div className="pteam" style={{ '--c': `var(--p${p + 1})` } as CSSProperties}>{sideName(m, p)}</div>}
      <Extras m={m} />
      <div className="pbig">
        {panel.label && <span className={`caps ${panel.aim ? 'o' : ''} ${m.game === 'killer' && m.view.killer[p] ? 'killer' : ''}`}>{panel.label}</span>}
        <span className={`bn num ${rec || panel.big.length > 2 ? 's' : ''} ${panel.big.length > 3 ? 'long' : ''}`}>{panel.big}{panel.of && <span className="of"> {panel.of}</span>}</span>
      </div>
      {note && <div className="pnote">{note}</div>}
      {legend && (
        <div className="legend" style={{ gridTemplateColumns: `${headers === 'numbers' ? 'auto ' : ''}auto minmax(0, 1fr)` }}>
          {playOrder(m).map((i, k) => (
            <div key={i} className={i === p ? 'on' : ''}>
              {headers === 'numbers' && <span className="n num">{k + 1}</span>}
              <Avatar a={faces[i]} name={m.roster[i].name} left={!!m.view.removed[i]} size="max(28px, calc(36 * var(--u)))" decorative />
              <span className="who">{m.roster[i].name}</span>
            </div>
          ))}
        </div>
      )}
      {rec && <RecordPanel cells={rec} onOpen={onRecords} />}
      {panel.stats.length > 0 && (
        <div className={`slist ${rec ? 'after' : ''}`} aria-label={`${who} · ${t('This match')}`}>
          {panel.stats.map(([l, val]) => <div key={l}><span>{l}</span><b className="num">{val}</b></div>)}
        </div>
      )}
    </section>
  );
}

/** Labels of the darts of the visit on screen, for the route block. */
const thrownOf = (visit: { darts: { dart: Dart }[] }) => visit.darts.map(d => label(d.dart));

/** The scene in the middle: the board, or the game's numbers (docs/UI.md, Dwa szablony środka). */
export function Scene({ m, onRecords }: { m: LiveMatch; onRecords: () => void }) {
  if (!isX01(m) && hasBoard(m)) return <section className="card bcard"><RaceBoard m={m} /></section>;
  if (isX01(m)) return <section className="card scene"><X01Scene m={m} /></section>;
  if (m.game === 'snakes') return <section className="card bcard"><SnakesBoard m={m} /></section>;
  if (m.game === 'tictactoe') return <section className="card bcard"><TicTacToeGrid m={m} /></section>;
  if (m.game === 'glass') return <section className="card bcard"><GlassScene m={m} /></section>;
  if (m.game === 'closest') return <section className="card bcard"><ClosestBoard m={m} /></section>;
  if (m.game === 'halveit') return <section className="card bcard"><HalveItBoard m={m} /></section>;
  if (m.game === 'survivor') return <section className="card bcard"><SurvivorBoard m={m} /></section>;
  if (m.game === '121' || m.game === 'catch40') return <section className="card scene"><AttemptScene m={m} onRecords={onRecords} /></section>;
  return <section className="card scene"><NumberScene m={m} /></section>;
}

/** X01: the checkout and the second route, or Setup darts from 220 down; under it the visits of this leg. */
function X01Scene({ m }: { m: X01Match }) {
  const v = m.view, p = v.thrower, score = v.scores[v.current];
  const alt = v.checkout ? altRoute(score, v.visit.dartsLeft, m.options.checkOut === 'double') : null;
  const open = v.visit.player === p && v.visit.darts.length > 0;
  return <>
    <RouteHint key={v.legNo} checkout={v.checkout} setup={v.setup} alt={alt && alt !== v.checkout ? alt : null} thrown={thrownOf(v.visit)} bust={v.visit.bust} done={v.visit.checkout} />
    <VisitBars visits={v.stats[p].legVisits ?? []} current={open ? (v.visit.bust ? null : v.visit.total) : null} />
  </>;
}

/** 121 and Catch 40: the route and the attempt bar over the full width, the target axis along the bottom edge. */
function AttemptScene({ m, onRecords }: { m: Extract<MiniMatch, { game: '121' | 'catch40' }>; onRecords: () => void }) {
  const v = m.view;
  const c40 = m.game === 'catch40';
  const bar = attemptBar(v.attemptDarts, v.attemptLeft, c40 ? checkoutPoints : undefined);
  const used = v.attemptDarts - v.attemptLeft;
  const rows = c40 ? axisCatch40(FIRST_TARGET, m.view.history ?? [], m.view.targets) : axis121(v.target, ladderMarks(m.record, m.roster), START_TARGET);
  const ghost = c40
    ? (rows[0]?.t !== null && rows[0].t! > FIRST_TARGET ? { t: rows[0].t! - 1, state: 'done' as const, note: null, flags: [] } : null)
    : v.target - 2 >= START_TARGET - 1 ? { t: v.target - 2, state: 'done' as const, note: null, flags: [] } : null;
  return <>
    <RouteHint key={`${v.current}:${v.target}`} checkout={v.checkout} setup={v.setup} thrown={thrownOf(v.visit)} bust={v.visit.bust} done={v.visit.checkout} />
    <AttemptBar label={c40 ? t('Checkout now') : t('Darts left')} value={c40 ? (v.attemptLeft ? checkoutPoints(used + 1) : 0) : v.attemptLeft} unit={c40 ? t('pts') : undefined}
      visits={bar.visits} now={bar.now} end={attemptEnd(m)} attempt={m.game === 'catch40' ? `${v.current}:${v.target}` : `${v.target}:${m.view.lives}`} />
    <TargetAxis rows={rows} ghost={ghost} target={v.target} onOpen={m.record ? onRecords : undefined} />
  </>;
}

/** Random Checkouts, Gotcha, Knockout, Higher or Lower: their own scene (the scale, the score to beat, the route, the note). */
function NumberScene({ m }: { m: MiniMatch }) {
  switch (m.game) {
    case 'hol': return <HolScale lo={m.view.lo} hi={m.view.hi} sum={m.view.sum} failed={m.view.failed} />;
    case 'knockout': return <><ToBeat lowest={m.view.lowest} visit={m.view.visitScore} />{heroNote(m) && <div className="hero-note">{heroNote(m)}</div>}</>;
    case 'randomco': return <RouteHint key={m.view.number} checkout={m.view.checkout} setup={m.view.setup} thrown={thrownOf(m.view.visit)} bust={m.view.visit.bust} done={m.view.visit.checkout} />;
    default: return heroNote(m) ? <div className="scene-note">{heroNote(m)}</div> : null;
  }
}

/** The player tiles: tile A up to 4 players, one line each from 5 (docs/UI.md, Kafelek gracza). */
function Tiles({ m, onPick }: { m: LiveMatch; onPick?: (i: number) => void }) {
  const faces = useFaces(m.roster);
  const teams = teamsOf(m);
  const line = (teams ?? m.roster).length > 4;
  const v = m.view;
  // A team's tile (docs/DRUZYNY.md#ekran-wyników): its colour, its players' avatars with the thrower ringed, the team's score.
  if (teams) return (
    <div className="tiles teams">
      {playOrder(m).map(s => {
        const name = sideName(m, s);
        const note = sideRemovedNote(m, s);
        const active = s === v.current && v.phase !== 'bulloff';
        const avatar = (
          <span className="av tavs">
            {teams[s].map(p => <Avatar key={p} a={faces[p]} name={m.roster[p].name} left={!!removedNote(m, p)} ring={active && p === throwing(m) ? 'var(--c)' : undefined} decorative />)}
          </span>
        );
        // The pilot picks the player to remove in the dialog.
        const pick = teams[s].find(p => !v.removed[p]) ?? teams[s][0];
        return (
          <PlayerTile key={s} name={name} line={false} active={active} out={!!note} avatar={avatar} color={`var(--p${s + 1})`}
            score={tileScore(m, s)} cells={tileCells(m, s)} keys={tileKey(m, s)} progress={tileProgress(m, s)}
            onRemove={onPick ? () => onPick(pick) : undefined} />
        );
      })}
    </div>
  );
  return (
    <div className={`tiles ${line ? 'lines' : ''}`}>
      {playOrder(m).map(i => {
        const r = m.roster[i];
        const note = removedNote(m, i);
        const out = !!note || (!isX01(m) && m.view.rows[i].out);
        return (
          <PlayerTile key={i} name={r.name} line={line} active={i === v.current && v.phase !== 'bulloff'} out={out}
            avatar={<Avatar a={faces[i]} name={r.name} left={!!note} decorative className="av" />}
            score={tileScore(m, i)} cells={tileCells(m, i)} keys={tileKey(m, i)} progress={tileProgress(m, i)}
            onRemove={onPick ? () => onPick(i) : undefined} />
        );
      })}
    </div>
  );
}
