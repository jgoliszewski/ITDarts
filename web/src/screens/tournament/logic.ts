// Pure helpers of the tournament screens (docs/TURNIEJE.md, Ekrany): the default name, the draw, the bracket's
// geometry, progress and what withdrawing a player does. The bracket and the table themselves come from the server.
import type { Format, TMatch, TournamentView } from '../../../../games/tournament.ts';
import type { MatchMode, X01Options } from '../../../../games/x01/rules.ts';
import { t, tn } from '../../i18n.ts';
import { shuffled } from '../../match.ts';
import { shortDate } from '../../util.ts';

export type TGame = 'x01' | 'cricket';

/** “501 · 8 Dec” or “Cricket · 8 Dec”: the game and the day it was created. */
export function defaultName(game: TGame, options: unknown, at: number): string {
  const score = (options as Partial<X01Options> | null)?.startScore;
  return `${game === 'x01' ? String(score ?? 501) : 'Cricket'} · ${shortDate(at)}`;
}

/** A Bracket's size (the nearest power of 2, at least 2) and its byes for `n` players. */
export function bracketSize(n: number): { size: number; byes: number } {
  let size = 2;
  while (size < n) size *= 2;
  return { size, byes: Math.max(0, size - n) };
}

/** Matches of a League of `n` players: everyone plays everyone once. */
export const leagueMatches = (n: number) => (n * (n - 1)) / 2;

/** The draw kept while the same players are in, a fresh one once somebody came or left. */
export function redraw<T>(prev: T[], roster: T[], same: (a: T, b: T) => boolean, rnd: () => number = Math.random): T[] {
  const kept = prev.length === roster.length && roster.every(r => prev.some(p => same(p, r)));
  return kept ? prev : shuffled(roster, rnd);
}

/** Two places of the draw swapped. */
export function swap<T>(list: T[], i: number, j: number): T[] {
  const r = [...list];
  [r[i], r[j]] = [r[j], r[i]];
  return r;
}

/** “First to 3 legs” of X01 options; null without a match mode (and for Cricket, which has none). */
export function firstTo(options: unknown): string | null {
  const mm = (options as Partial<X01Options> | null)?.matchMode;
  if (!mm || mm.kind === 'off') return null;
  return mm.kind === 'legs' ? tn(mm.firstTo, 'First to {n} leg', 'First to {n} legs') : tn(mm.firstTo, 'First to {n} set', 'First to {n} sets');
}

/** The final's First to: the Pilot's pick for this match mode, never below the other matches' (null without a match mode). */
export function finalFirstTo(mm: MatchMode, pick: { kind: string; n: number } | null): number | null {
  if (mm.kind === 'off') return null;
  return pick?.kind === mm.kind ? Math.max(pick.n, mm.firstTo) : mm.firstTo;
}

/** The final's options when its First to differs from the other matches', else null (protocol: `finalOptions`). */
export function finalOptionsOf(options: X01Options, finalFirstTo: number): X01Options | null {
  const mm = options.matchMode;
  if (mm.kind === 'off' || mm.firstTo === finalFirstTo) return null;
  return { ...options, matchMode: { ...mm, firstTo: finalFirstTo } };
}

/** Decided matches (played or walkover) of all; a bye is not a match. */
export function progress(v: TournamentView): { decided: number; total: number } {
  const all = v.matches.filter(m => m.state !== 'bye');
  return { decided: all.filter(m => m.state === 'played' || m.state === 'walkover').length, total: all.length };
}

/** The Cup's round still being played (the first with an undecided match); null once all are decided. */
export function currentRound(v: TournamentView): number | null {
  return v.matches.find(m => m.state === 'ready' || m.state === 'waiting')?.round ?? null;
}

// ---------- bracket geometry ----------

export interface BracketGeom {
  /** Width of a round's column and the gap between columns. */
  colW: number;
  gap: number;
  /** Height of a match box (two rows); a ready box gets `foot` more under it. */
  boxH: number;
  /** Room for the round names over the boxes. */
  top: number;
  /** Height one match of round 1 gets; every next round doubles it. */
  slot: number;
}

export interface BracketLayout {
  width: number;
  height: number;
  /** Per match of `matches` (the server's order): left edge and vertical centre. */
  boxes: { slot: string; x: number; cy: number }[];
  /** The winner's place right of the final. */
  champion: { x: number; cy: number };
  /** Lines from each match to the one its winner goes to (the final's to the winner's place). */
  paths: string[];
}

/** Where the boxes and lines of a Cup bracket go: round r in column r, each match centred on the two that feed it. */
export function bracketLayout(matches: Pick<TMatch, 'slot' | 'round'>[], rounds: number, g: BracketGeom): BracketLayout {
  const step = g.colW + g.gap;
  const index = new Map<number, number>();
  const boxes = matches.map(m => {
    const i = index.get(m.round) ?? 0;
    index.set(m.round, i + 1);
    const span = g.slot * 2 ** (m.round - 1);
    return { slot: m.slot, round: m.round, i, x: (m.round - 1) * step, cy: g.top + span * i + span / 2 };
  });
  const fin = boxes.find(b => b.round === rounds);
  const champion = { x: rounds * step, cy: fin?.cy ?? g.top + g.slot / 2 };
  const paths = boxes.map(b => {
    const next = b.round < rounds ? boxes.find(n => n.round === b.round + 1 && n.i === Math.floor(b.i / 2)) : null;
    const x1 = b.x + g.colW, xm = x1 + g.gap / 2, ny = next ? next.cy : champion.cy;
    return `M${x1} ${b.cy}H${xm}V${ny}H${x1 + g.gap}`;
  });
  return {
    width: (rounds + 1) * g.colW + rounds * g.gap,
    height: g.top + g.slot * 2 ** (rounds - 1),
    boxes: boxes.map(({ slot, x, cy }) => ({ slot, x, cy })),
    champion,
    paths,
  };
}

// ---------- withdraw ----------

/** What withdrawing a player does now (docs/TURNIEJE.md, Przebieg): who can go and what is left for them. */
export type WithdrawInfo =
  | { kind: 'withdrew' | 'out'; can: false; round?: number }
  | { kind: 'ready' | 'waiting'; can: true; round: number; opponent: number | null }
  | { kind: 'league'; can: true; open: number };

export function withdrawInfo(v: TournamentView, seed: number, withdrawn: boolean): WithdrawInfo {
  if (withdrawn) return { kind: 'withdrew', can: false };
  const mine = v.matches.filter(m => m.a === seed || m.b === seed);
  if (v.format === 'league') return { kind: 'league', can: true, open: mine.filter(m => m.state === 'ready').length };
  const lost = mine.find(m => m.winner !== null && m.winner !== seed);
  if (lost) return { kind: 'out', can: false, round: lost.round };
  const ready = mine.find(m => m.state === 'ready');
  if (ready) return { kind: 'ready', can: true, round: ready.round, opponent: ready.a === seed ? ready.b : ready.a };
  // Not in an open match: through to the next round, which waits for the opponent.
  const next = v.matches.find(m => m.state === 'waiting' && (m.a === seed || m.b === seed));
  const round = next?.round ?? Math.max(1, ...mine.map(m => m.round + 1));
  return { kind: 'waiting', can: true, round: Math.min(round, v.rounds), opponent: null };
}

/** Format line on the format card and in the summary. */
export const formatName = (f: Format) => (f === 'cup' ? t('Bracket') : t('League'));
