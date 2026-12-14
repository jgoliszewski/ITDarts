// Scoreboard parts for the minigames: game widgets (Higher or Lower scale, Knockout's score to beat, the board), Cricket's grid, record screen and end screen.
import type { CSSProperties } from 'react';
import { useLayoutEffect, useRef } from 'react';
import { GAMES } from '../../../games/index.ts';
import { roundEndText } from '../../../games/knockout.ts';
import type { BoardMatch } from './boardTargets.ts';
import { boardTargets } from './boardTargets.ts';
import { Avatar, useFaces } from '../components/Avatar.tsx';
import { gameStats } from '../components/Compare.tsx';
import { Button, Icon, act } from '../components/ui.tsx';
import { RecordsModal } from '../components/RecordPills.tsx';
import { PbRows, RecordBanner, RecordPodium, ResultCard } from '../components/ResultCard.tsx';
import { HeroBoard } from '../components/HeroBoard.tsx';
import { t, tr } from '../i18n.ts';
import type { MiniMatch } from '../match.ts';
import { cricketHeaders, pickProps, playOrder, sideName, sideRemovedNote, teamsOf, throwing, winnersOf } from '../match.ts';
import { recordPodium, modalRows, ownRecord } from '../records.ts';
import { shortDate } from '../util.ts';

const TICKS = [0, 30, 60, 90, 120, 150, 180];

/**
 * Higher or Lower hero (docs/GRY.md#higher-or-lower): the visit sum stands like a pin over its spot on a 0–180 bar, red when the visit
 * fails. The bar is green outside the forbidden range and red inside it, with the range's edges big under the bar.
 */
export function HolScale({ lo, hi, sum, failed }: { lo: number; hi: number; sum: number | null; failed: boolean }) {
  const pct = (n: number) => (Math.min(180, Math.max(0, n)) / 180) * 100;
  // Centred on its spot, but within the last 20% of the bar it slides to sit flush with the end, so nothing leaves the hero.
  const shift = (p: number) => (p < 50 ? -50 * Math.min(1, p / 20) : -50 - 50 * Math.max(0, (p - 80) / 20));
  const at = (n: number, s = shift) => ({ left: `${pct(n)}%`, transform: `translateX(${s(pct(n))}%)` });
  // The edges stand outside the range, lo ending at its spot and hi starting at its own, so they never meet however narrow the
  // range (bug: 26 and 45 ran together at the start). Near the bar's ends they slide back in like the rest.
  const loShift = (p: number) => -100 * Math.min(1, p / 20);
  const hiShift = (p: number) => -100 * Math.max(0, (p - 80) / 20);
  // A tick hides under an edge's label: about 12 points of scale per digit at its size, plus a tick's half-width.
  const covers = (v: number, s: (p: number) => number, tick: number) => {
    const w = 12 * String(v).length, left = v + (s(pct(v)) / 100) * w;
    return tick > left - 8 && tick < left + w + 8;
  };
  const n = sum ?? 0;
  return (
    <div className={`hol-scale ${failed ? 'failed' : ''}`} aria-label={t('Sum {n}, forbidden range {lo} to {hi}', { n, lo, hi })}>
      <div className="num pin-num" style={at(n)}>{n}</div>
      <div className="stem" style={at(n)} />
      <div className="bar">
        <div className="range" style={{ left: `${pct(lo)}%`, width: `${pct(hi) - pct(lo)}%` }} />
      </div>
      {TICKS.filter(k => !covers(lo, loShift, k) && !covers(hi, hiShift, k)).map(k => <span key={k} className="tick num" style={at(k)}>{k}</span>)}
      <span className="edge num" style={at(lo, loShift)}>{lo}</span>
      <span className="edge num" style={at(hi, hiShift)}>{hi}</span>
      <span className="legend">{t('Lose a life inside {lo}–{hi}', { lo, hi })}</span>
    </div>
  );
}

/**
 * Knockout: the round's lowest visit so far is the hero's big number, green once this visit is past it (bug report
 * 2026-10-30); the visit itself is This turn in the panel, like in every game. Before anyone has thrown: only "First to throw", no number.
 */
export function ToBeat({ lowest, visit }: { lowest: number | null; visit: number }) {
  const safe = lowest !== null && visit > lowest;
  return (
    <div className={`mini-big ${safe ? 'safe' : ''}`}>
      <div className="caps">{lowest === null ? t('First to throw') : safe ? t('Beaten') : t('To beat')}</div>
      {lowest !== null && <div className="num">{lowest}</div>}
    </div>
  );
}

/** The games with targets on the board put it next to the hero (bug report 2026-10-27); Cricket and Killer since 2026-11-26. */
export const hasBoard = (m: MiniMatch): m is BoardMatch =>
  m.game === 'atc' || m.game === 'fullboard' || m.game === 'shanghai' || m.game === 'bobs27' || m.game === 'football' || m.game === 'bullseye' || m.game === 'freethrow'
  || m.game === 'cricket' || m.game === 'killer' || m.game === 'hare';

/** Hare and Hounds: the role of player `i`. */
export const roleOf = (m: Extract<MiniMatch, { game: 'hare' }>, i: number) => (i === m.view.hare ? 'hare' : 'hound');

export function RaceBoard({ m }: { m: BoardMatch }) {
  const v = m.view;
  const darts = v.visit.darts.map((d, i) => ({ dart: d.dart, good: v.visit.good[i], coords: d.coords }));
  const { board, label } = boardTargets(m);
  return <HeroBoard board={board} darts={darts} label={label} />;
}

/** Gotcha: who the last visit sent to zero, on the hero once that visit's card is gone (docs/GRY.md). */
export const gotchaNote = (m: MiniMatch): string | null =>
  m.game === 'gotcha' && m.view.zeroed.length && m.view.visit.darts.length === 0 ? t('Gotcha! {names} → 0', { names: m.view.zeroed.map(i => m.roster[i].name).join(', ') }) : null;

/** Knockout: how the last round ended, in words, or null when no round has ended since the last dart. */
export const knockoutNote = (m: MiniMatch): string | null =>
  m.game === 'knockout' && m.view.roundEnd ? roundEndText(m.view.roundEnd, m.roster.map(r => r.name)) : null;

/** The hero's line under the score in the games without a board: the game's own, with names where the game module has none. */
export function heroNote(m: MiniMatch): string {
  if (m.game === 'knockout' && m.view.visit.darts.length === 0) return knockoutNote(m) ?? m.view.hero.note;
  return gotchaNote(m) ?? m.view.hero.note;
}

/** The best result the player throwing can still reach, when the game tells (docs/GRY.md#rekordy-i-ekran-rekordu). */
export const recordBound = (m: MiniMatch): number | null => GAMES[m.game].record?.bound?.(m.view, m.view.current, m.options) ?? null;


/** 121 and Catch 40 hold the finished visit until the takeout: no darts left in the attempt means it just ended, by a checkout or not. */
export const attemptEnd = (m: Extract<MiniMatch, { game: '121' | 'catch40' }>): 'out' | 'failed' | null =>
  m.view.attemptLeft === 0 && m.view.phase !== 'matchWon' ? (m.view.remaining === 0 ? 'out' : 'failed') : null;

// Drawn, not typed: in the condensed font an X's strokes don't cross at a right angle.
const mark = (n: number) => n > 0 && (
  <svg width="0.8em" height="0.8em" viewBox="-12 -12 24 24" fill="none" stroke="currentColor" strokeWidth={n === 3 ? 2.6 : 3} strokeLinecap="round" aria-label={t('{n} of 3', { n })}>
    {n === 3 && <circle r="10.5" />}
    <path d={n === 3 ? 'M-5 5L5-5' : 'M-8 8L8-8'} />
    {n > 1 && <path d={n === 3 ? 'M-5-5L5 5' : 'M-8-8L8 8'} />}
  </svg>
);

/** `overflow` comes from the parent, which also gives it to the hero; the layout effect sets it, so both change before paint. */
export function CricketGrid({ m, onPick, overflow = false, onOverflow }: { m: Extract<MiniMatch, { game: 'cricket' }>; onPick?: (i: number) => void; overflow?: boolean; onOverflow?: (on: boolean) => void }) {
  const v = m.view;
  const grid = useRef<HTMLDivElement>(null);
  // A team match: a column per team, its players' avatars over the team's name (docs/DRUZYNY.md#cricket).
  const teams = teamsOf(m);
  const cols = playOrder(m).length;
  const headers = teams ? 'names' : cricketHeaders(cols, overflow);
  const faces = useFaces(m.roster);
  const names = m.roster.map(r => r.name).join('\n');
  // Measure the names before paint and again when the grid resizes. The names stay in the DOM (hidden once avatars show),
  // so the measure does not depend on what is shown and cannot flip back and forth.
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    let alive = true;
    const measure = () => { if (alive) onOverflow?.([...el.querySelectorAll<HTMLElement>('.ch .n')].some(n => n.scrollWidth > n.clientWidth)); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    void document.fonts?.ready.then(measure);
    return () => { alive = false; ro.disconnect(); };
  }, [names, onOverflow]);
  return (
    <div ref={grid} className={`cricket h-${headers} n${cols}`} style={{ gridTemplateColumns: `var(--cr-label, calc(72 * var(--u))) repeat(${cols}, minmax(0, 1fr))` }}>
      <span />
      {teams && playOrder(m).map(s => {
        const note = sideRemovedNote(m, s);
        return (
          <div key={s} className={`ch team ${s === v.current ? 'active' : ''} ${note ? 'out' : ''}`} style={{ '--c': `var(--p${s + 1})` } as CSSProperties}
            {...pickProps(onPick, teams[s].find(p => !v.removed[p]) ?? teams[s][0], sideName(m, s))}>
            <span className="tavs">
              {teams[s].map(p => <Avatar key={p} a={faces[p]} name={m.roster[p].name} left={!!v.removed[p]} ring={s === v.current && p === throwing(m) ? 'var(--c)' : undefined} size="var(--cr-av-sm, min(calc(44 * var(--u)), 80cqi))" decorative />)}
            </span>
            <span className="n">{sideName(m, s)}</span>
            <span className="num">{v.points[s]}</span>
            {note && <span className="left">{note}</span>}
          </div>
        );
      })}
      {!teams && playOrder(m).map((i, k) => (
        <div key={i} className={`ch ${i === v.current ? 'active' : ''} ${v.removed[i] ? 'out' : ''}`} {...pickProps(onPick, i, m.roster[i].name)}>
          {headers === 'numbers' && <span className="no num">{k + 1}</span>}
          <Avatar a={faces[i]} name={m.roster[i].name} left={!!v.removed[i]} size={headers === 'avatars' ? 'var(--cr-av, min(calc(64 * var(--u)), 80cqi))' : 'var(--cr-av-sm, min(calc(44 * var(--u)), 80cqi))'} decorative={headers === 'names'} />
          {headers !== 'numbers' && <span className="n">{m.roster[i].name}</span>}
          {!v.solo && <span className="num">{v.points[i]}</span>}
          {v.removed[i] && <span className="left">{t('Left')}</span>}
        </div>
      ))}
      {v.sectors.map((s, k) => (
        <div key={s} className={`crow ${v.dead[k] ? 'dead' : ''}`} style={{ display: 'contents' }}>
          <span className="sector num">{s === 25 ? 'Bull' : s}</span>
          {playOrder(m).map(i => <span key={i} className={`mk num ${i === v.current ? 'active' : ''} ${(teams ? sideRemovedNote(m, i) : v.removed[i]) ? 'out' : ''}`}>{mark(v.marks[i][k])}</span>)}
        </div>
      ))}
    </div>
  );
}

/** What the record screen says, on the scoreboard and on the pilot. */
/** What the record screen says, on the scoreboard and on the pilot: the office podium and the PBs of players not on it. */
export function recordIntro(m: MiniMatch) {
  const r = m.record!;
  const kicker = t('Office record · {label}', { label: r.label });
  if (!r.value) return { kicker, tone: 'record' as const, title: t('No record yet') };
  const p = recordPodium(r, m.roster);
  return {
    kicker, tone: 'record' as const, icon: Icon.trophy(),
    badge: <>
      <RecordPodium steps={p.steps} />
      <PbRows rows={p.pills} two={p.two} />
    </>,
  };
}

export function RecordIntro({ m }: { m: MiniMatch }) {
  return (
    <div className="overlay result-overlay turn-surface">
      {/* Skip is the pilot's action row under the card (GameActions), so the card has no button of its own. */}
      <ResultCard {...recordIntro(m)} />
    </div>
  );
}

/**
 * The records of the variant on demand, from the record pills or a 121 ladder flag (docs/UI.md#rekordy-w-trakcie-gry): the office
 * record, the PB of the player (of every player, the one throwing marked) or the co-op Team best, and the office top 5 with
 * the player's or lineup's row marked, its place under a gap when it is lower.
 */
export function RecordModal({ m, onClose }: { m: MiniMatch; onClose: () => void }) {
  const r = m.record!;
  const p = m.view.current;
  const own = ownRecord(r, m.roster, p);
  const merged = own?.res?.place === 1;
  const date = (at: number | null | undefined) => (at ? shortDate(at) : t('First game'));
  const many = !r.coop && m.roster.length > 1;
  return (
    <RecordsModal title={r.label} coop={r.coop} onClose={onClose} top={modalRows(r, m.roster, p)}
      best={{ cls: `best ${merged ? 'me' : ''}`, label: merged ? t('Office best · {label}', { label: own!.label }) : t('Office best'), who: r.by ?? t('No record yet'), value: r.value, when: r.at ? shortDate(r.at) : '' }}
      own={!many && own && !merged ? { label: own.label === 'Team' ? t('Team best') : 'PB', who: own.res?.by ?? (r.coop ? m.roster.map(x => x.name).join(' & ') : m.roster[p].name), value: own.res?.value ?? null, when: date(own.res?.at) } : null}
      note={own ? null : r.coop ? t('Co-op with a guest keeps no Team best.') : t('Guests have no PB.')}
      players={many ? playOrder(m).map(i => {
        const guest = m.roster[i].playerId === null, res = r.personal[i];
        return { cls: `small ${i === p ? 'me' : ''}`, label: 'PB', who: m.roster[i].name, value: res?.value ?? null, when: guest ? t('Guest') : date(res?.at), now: i === p };
      }) : []} />
  );
}

/** Like X01's match end: kicker, winner, the game's result and the winner's numbers in big tiles (docs/UI.md, Start i koniec meczu). */
export function miniEnd(m: MiniMatch) {
  const v = m.view;
  // Free throw has no winner, but its one player's numbers are the result.
  // A team's win: the team's name and players; its numbers are in the note and the summary (docs/DRUZYNY.md).
  const teams = teamsOf(m);
  const who = teams ? null : v.winners.length === 1 ? v.winners[0] : m.game === 'freethrow' ? 0 : null;
  return {
    kicker: v.winners.length > 1 ? t('Shared win') : v.winners.length === 1 ? t('Winner') : t('Game over'),
    title: winnersOf(m),
    who: teams && v.winners.length ? { roster: m.roster, winners: teams[v.winners[0]], ring: `var(--p${v.winners[0] + 1})` } : { roster: m.roster, winners: v.winners },
    note: v.result,
    advance: m.tournament?.note,
    tiles: who === null ? [] : gameStats(m.game, v.stats[who] ?? {}).map(([label, value]) => ({ label: tr(label), value })),
  };
}

export function MiniEnd({ m, isPilot }: { m: MiniMatch; isPilot: boolean }) {
  return (
    <div className="overlay result-overlay turn-surface">
      <ResultCard {...miniEnd(m)} banner={m.newRecord && <RecordBanner n={m.newRecord} />}
        actions={isPilot && <Button variant="primary" onClick={() => act({ type: 'closeMatch', then: 'summary' })}>{t('Summary')}</Button>} />
    </div>
  );
}
