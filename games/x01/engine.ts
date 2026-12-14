// X01 match engine: replays the event log of one match into its state. Pure, no I/O.
import type { BullDart, BullEvent, BullOffView } from '../bulloff.ts';
import { beforeStart, bullOff, bullView, everyone, fromStarter, undoStart } from '../bulloff.ts';
import type { Coords, Dart } from '../darts.ts';
import { MISS } from '../darts.ts';
import type { Happening } from '../effects.ts';
import type { Sides } from '../teams.ts';
import { sidesOf } from '../teams.ts';
import type { Removal, RemoveEvent, Removed } from '../turns.ts';
import type { Setup } from './checkout.ts';
import { hintLines, NO_HINT } from './checkout.ts';
import type { X01Options } from './rules.ts';
import { scoreDart } from './rules.ts';

export type X01Event =
  | { t: 'start'; starter: number }
  | { t: 'dart'; dart: Dart; coords?: Coords; at: number }
  | { t: 'fix'; index: number; dart: Dart }
  | { t: 'undo' }
  | { t: 'next'; at?: number }
  | { t: 'nextLeg' }
  | RemoveEvent
  | BullEvent;

export interface DartRec {
  dart: Dart;
  coords?: Coords;
  at: number;
}

interface VisitRec {
  /** Who threw it (roster index); the visit counts for his side. */
  player: number;
  darts: DartRec[];
  /** Misses added when the visit was closed with fewer than three darts. */
  filled: number;
  closed: boolean;
  /** Ended by its thrower's removal: only the darts thrown count (docs/UI.md#wycofanie-gracza). */
  cut?: boolean;
}

interface LegRec {
  set: number;
  /** Side that starts the leg. */
  starter: number;
  visits: VisitRec[];
  /** Bull-off darts after a tie on the round limit (docs/UI.md#limit-tur). */
  bull?: BullDart[];
  /** The pilot's pick of the tie's winner. */
  pick?: number;
}

export interface Raw {
  /** Playing order of the sides from the bull-off or the pilot's pick; null until it is known. */
  order: number[] | null;
  legs: LegRec[];
  bull: BullDart[];
  /** Removals; `at` is the index of the leg they happened in. */
  removed: Removal[];
}

export interface VisitResult {
  /** Who threw it (roster index). */
  player: number;
  /** The side it counts for: the player himself, or his team (docs/DRUZYNY.md). */
  side: number;
  darts: DartRec[];
  start: number;
  scored: number;
  bust: boolean;
  /** Index of the dart that finished the leg, or -1. */
  checkoutAt: number;
  closed: boolean;
  /** Darts that count for averages: 3 for a closed visit, fewer only for the finishing one. */
  dartsCount: number;
  /** Darts that still take effect (nothing after a bust or a checkout). */
  live: number;
  /** Score left after each live dart, or null when the dart did not change it. */
  left: (number | null)[];
}

/** Per side: scores, the starter and the winner are sides. */
export interface LegResult {
  set: number;
  starter: number;
  visits: VisitResult[];
  scores: number[];
  winner: number | null;
  /** The leg ended on the round limit, with no checkout. */
  byRounds: boolean;
  /** The bull-off between those tied on the round limit, or null. */
  tie: BullOffView | null;
}

// ---------- analysis ----------

/** `out(s)`: side s is removed from this leg and does not count for the round limit. */
export function analyzeLeg(leg: LegRec, players: number, o: X01Options, out: (s: number) => boolean = () => false, S: Sides = sidesOf(o.teams, players)): LegResult {
  const scores = Array.from({ length: S.count }, () => o.startScore);
  const checkedIn = Array.from({ length: S.count }, () => o.checkIn === 'straight');
  let winner: number | null = null;
  const visits: VisitResult[] = leg.visits.map(v => {
    const side = S.sideOf[v.player];
    const start = scores[side];
    let remaining = start;
    let inn = checkedIn[side];
    let bust = false;
    let checkoutAt = -1;
    let live = 0;
    const left: (number | null)[] = [];
    for (const [i, rec] of v.darts.entries()) {
      if (bust || checkoutAt >= 0) break;
      const r = scoreDart(remaining, inn, rec.dart, o);
      live = i + 1;
      inn = r.checkedIn;
      if (r.bust) bust = true;
      else {
        remaining -= r.scored;
        if (r.checkout) checkoutAt = i;
      }
      left.push(r.scored > 0 && !r.checkout ? remaining : null);
    }
    if (bust) remaining = start;
    scores[side] = remaining;
    checkedIn[side] = inn;
    if (checkoutAt >= 0) winner = side;
    const dartsCount = checkoutAt >= 0 ? checkoutAt + 1 : v.closed && !v.cut ? 3 : v.darts.length;
    return { player: v.player, side, darts: v.darts, start, scored: bust ? 0 : start - remaining, bust, checkoutAt, closed: v.closed, dartsCount, live, left };
  });
  // Limit Tur: once every side still in has closed N visits, the lowest score wins; a tie goes to a bull-off in leg order.
  const inLeg = [...new Set(visits.map(v => v.side))].filter(s => !out(s));
  const closed = (s: number) => visits.filter(v => v.side === s && v.closed).length;
  const byRounds = winner === null && o.maxRounds > 0 && inLeg.length > 0
    && everyone(S.count).every(s => out(s) || closed(s) >= o.maxRounds);
  let tie: BullOffView | null = null;
  if (byRounds) {
    const low = Math.min(...inLeg.map(p => scores[p]));
    const tied = inLeg.filter(p => scores[p] === low);
    if (tied.length === 1) winner = tied[0];
    else {
      const b = bullOff(leg.bull ?? [], S.count, o.bullOff === 'pdc' ? 'pdc' : 'closest', tied);
      winner = leg.pick !== undefined && tied.includes(leg.pick) ? leg.pick : b.winner;
      tie = { ...b, winner, next: winner === null ? b.next : null, order: null, leg: true };
    }
  }
  return { set: leg.set, starter: leg.starter, visits, scores, winner, byRounds, tie };
}

/** Every leg of the match, each knowing which sides are removed from it; a removal once the leg was decided does not change who won it. */
const analyze = (raw: Raw, players: number, o: X01Options, S = sidesOf(o.teams, players)) =>
  raw.legs.map((l, li) => analyzeLeg(l, players, o, s => S.members[s].every(p =>
    raw.removed.some(x => x.player === p && (x.scope === 'match' ? x.at < li || (x.at === li && !x.late) : x.at === li))), S));

interface Tally {
  legs: number[];
  sets: number[];
  matchWinner: number | null;
  /** Set number for the leg after the current one. */
  nextSet: number;
}

function tally(results: LegResult[], sides: number, o: X01Options): Tally {
  const legs = Array(sides).fill(0);
  const sets = Array(sides).fill(0);
  let matchWinner: number | null = null;
  let set = 1;
  const mm = o.matchMode;
  for (const r of results) {
    if (r.winner === null) continue;
    legs[r.winner]++;
    if (mm.kind === 'legs' && legs[r.winner] >= mm.firstTo) matchWinner = r.winner;
    if (mm.kind === 'sets' && legs[r.winner] >= mm.legsPerSet) {
      sets[r.winner]++;
      legs.fill(0);
      set++;
      if (sets[r.winner] >= mm.firstTo) matchWinner = r.winner;
    }
  }
  return { legs, sets, matchWinner, nextSet: set };
}

// ---------- reducer ----------

export function initialRaw(o: X01Options, players: number): Raw {
  return o.bullOff === 'off'
    ? { order: fromStarter(0, sidesOf(o.teams, players).count), legs: [{ set: 1, starter: 0, visits: [] }], bull: [], removed: [] }
    : { order: null, legs: [], bull: [], removed: [] };
}

/** How player `p` is out of leg `li` (docs/UI.md#wycofanie-gracza): for the match from that leg on, or for that leg only. */
export function removedIn(raw: Raw, li: number, p: number): Removed {
  const mine = raw.removed.filter(x => x.player === p);
  return mine.some(x => x.scope === 'match' && x.at <= li) ? 'match' : mine.some(x => x.scope === 'leg' && x.at === li) ? 'leg' : null;
}

/** How side `s` is out of leg `li`: once all its players are (for a solo side, its player). */
export function sideRemovedIn(raw: Raw, li: number, members: number[]): Removed {
  const each = members.map(p => removedIn(raw, li, p));
  return each.every(r => r === 'match') ? 'match' : each.every(r => r !== null) ? 'leg' : null;
}

/** Next side in the playing order after `s`, skipping those removed from leg `li`. */
function nextInLeg(raw: Raw, li: number, s: number, S: Sides): number {
  const order = raw.order!;
  const i = order.indexOf(s);
  for (let k = 1; k <= order.length; k++) {
    const q = order[(i + k) % order.length];
    if (!sideRemovedIn(raw, li, S.members[q])) return q;
  }
  return s;
}

/** The side whose turn it is. */
function currentSide(raw: Raw, r: LegResult, S: Sides): number {
  if (r.winner !== null) return r.winner;
  if (r.tie) return r.tie.next!;
  const li = raw.legs.length - 1;
  const last = r.visits.at(-1);
  if (last) return last.closed ? nextInLeg(raw, li, last.side, S) : last.side;
  return sideRemovedIn(raw, li, S.members[r.starter]) ? nextInLeg(raw, li, r.starter, S) : r.starter;
}

/**
 * Who throws for side `s` (docs/DRUZYNY.md#kolejka): the thrower of its open visit, else the member after the one who
 * last threw for it, in this leg or an earlier one, skipping those out of this leg. A bull-off is thrown by its first player in.
 */
export function throwerOf(raw: Raw, s: number, S: Sides, bull = false): number {
  const li = raw.legs.length - 1;
  const team = S.members[s];
  const inLeg = (p: number) => !removedIn(raw, li, p);
  const first = team.find(inLeg) ?? team[0];
  if (bull || team.length === 1) return first;
  const leg = raw.legs[li];
  const open = leg?.visits.at(-1);
  if (open && !open.closed && S.sideOf[open.player] === s) return open.player;
  const last = raw.legs.flatMap(l => l.visits).findLast(v => S.sideOf[v.player] === s);
  if (!last) return first;
  const i = team.indexOf(last.player);
  for (let k = 1; k <= team.length; k++) {
    const q = team[(i + k) % team.length];
    if (inLeg(q)) return q;
  }
  return first;
}

function startNextLeg(raw: Raw, results: LegResult[], S: Sides, o: X01Options) {
  const leg = raw.legs.at(-1)!;
  const last = leg.visits.at(-1);
  if (last) last.closed = true;
  const set = tally(results, S.count, o).nextSet;
  // The starter moves on by one place in the playing order each leg, past sides removed from the match;
  // one removed from a leg only keeps its turn to start.
  const order = raw.order!;
  const goneForGood = (s: number) => S.members[s].every(p => raw.removed.some(r => r.player === p && r.scope === 'match'));
  let starter = order[(order.indexOf(leg.starter) + 1) % order.length];
  while (goneForGood(starter) && starter !== leg.starter) {
    starter = order[(order.indexOf(starter) + 1) % order.length];
  }
  raw.legs.push({ set, starter, visits: [] });
}

const mark = (raw: Raw) => {
  const leg = raw.legs.at(-1);
  const last = leg?.visits.at(-1);
  return `${raw.legs.length}:${leg?.visits.length ?? 0}:${last?.darts.length ?? 0}:${last?.closed ?? true}:${leg?.bull?.length ?? 0}:${leg?.pick ?? ''}`;
};

/** Closes the open visit: Next player fills in misses, unless the visit already ended with a bust. */
function closeVisit(visit: VisitRec, bust: boolean, at: number | undefined) {
  if (!bust) {
    while (visit.darts.length < 3) {
      visit.darts.push({ dart: MISS, at: at ?? visit.darts.at(-1)?.at ?? 0 });
      visit.filled++;
    }
  }
  visit.closed = true;
}

function reopenLast(leg: LegRec) {
  const last = leg.visits.at(-1);
  if (!last) return;
  last.closed = false;
  last.cut = false;
  last.darts.splice(last.darts.length - last.filled);
  last.filled = 0;
  if (last.darts.length === 0) leg.visits.pop();
}

export function applyEvent(raw: Raw, e: X01Event, players: number, o: X01Options, S: Sides = sidesOf(o.teams, players)): void {
  if (raw.order === null) {
    const order = beforeStart(raw.bull, e, S.count, o.bullOff);
    if (order !== null) {
      raw.order = order;
      raw.legs = [{ set: 1, starter: order[0], visits: [] }];
    }
    return;
  }
  const leg = raw.legs.at(-1)!;
  const results = analyze(raw, players, o, S);
  const cur = results.at(-1)!;
  const t = tally(results, S.count, o);
  const open = leg.visits.at(-1)?.closed === false ? leg.visits.at(-1)! : null;
  const openResult = open ? cur.visits.at(-1)! : null;
  const removal = raw.removed.at(-1);
  if (e.t === 'undo' && removal?.mark === mark(raw)) {
    raw.removed.pop();
    if (removal.closed) reopenLast(leg);
    return;
  }
  // A tie on the round limit: only its bull-off, the pilot's pick and undo count until it is decided.
  if (cur.tie && cur.winner === null) {
    if (e.t === 'bull') (leg.bull ??= []).push({ dart: e.dart, coords: e.coords, at: e.at });
    else if (e.t === 'start' && cur.tie.field.includes(e.starter)) leg.pick = e.starter;
    else if (e.t === 'undo') {
      if (leg.bull?.length) leg.bull.pop();
      else reopenLast(leg);
    }
    return;
  }
  if (e.t === 'undo' && cur.tie) {
    if (leg.pick !== undefined) delete leg.pick;
    else leg.bull!.pop();
    return;
  }

  switch (e.t) {
    case 'remove': {
      const li = raw.legs.length - 1;
      const already = removedIn(raw, li, e.player);
      if (e.player < 0 || e.player >= players || already === 'match' || (already && e.scope === 'leg') || t.matchWinner !== null) return;
      if (e.scope === 'leg' && cur.winner !== null) return;
      // Removed during their own visit: it ends with the darts thrown, no misses filled in.
      const closed = !!open && open.player === e.player && cur.winner === null;
      if (closed) {
        open!.closed = true;
        open!.cut = true;
      }
      raw.removed.push({ player: e.player, scope: e.scope, at: li, closed, cut: closed, mark: mark(raw), late: cur.winner !== null || undefined });
      return;
    }
    case 'start':
    case 'bull':
      return;
    case 'dart': {
      if (cur.winner !== null) return;
      if (openResult && (openResult.bust || openResult.checkoutAt >= 0 || open!.darts.length >= 3)) return;
      const visit = open ?? { player: throwerOf(raw, currentSide(raw, cur, S), S), darts: [], filled: 0, closed: false };
      if (!open) leg.visits.push(visit);
      visit.darts.push({ dart: e.dart, coords: e.coords, at: e.at });
      return;
    }
    case 'fix': {
      if (!open || e.index < 0 || e.index >= open.darts.length) return;
      // A fixed dart keeps its time but loses the board coordinates.
      open.darts[e.index] = { dart: e.dart, at: open.darts[e.index].at };
      return;
    }
    case 'undo': {
      if (open) {
        open.darts.pop();
        if (open.darts.length === 0) leg.visits.pop();
      } else if (leg.visits.length > 0) {
        reopenLast(leg);
      } else if (raw.legs.length > 1) {
        raw.legs.pop();
        // Back to the end of the last leg; one won on the round limit already had its last visit closed.
        if (!results.at(-2)!.byRounds) reopenLast(raw.legs.at(-1)!);
      } else if (o.bullOff !== 'off') {
        undoStart(raw.bull, S.count, o.bullOff);
        raw.order = null;
        raw.legs = [];
      }
      return;
    }
    case 'next': {
      if (cur.winner !== null) {
        if (t.matchWinner === null && o.matchMode.kind !== 'off') startNextLeg(raw, results, S, o);
        return;
      }
      const visit = open ?? { player: throwerOf(raw, currentSide(raw, cur, S), S), darts: [], filled: 0, closed: false };
      if (!open) leg.visits.push(visit);
      closeVisit(visit, !!openResult?.bust, e.at);
      return;
    }
    case 'nextLeg': {
      if (cur.winner !== null && t.matchWinner === null) startNextLeg(raw, results, S, o);
      return;
    }
  }
}

export function replay(events: X01Event[], players: number, o: X01Options): Raw {
  const raw = initialRaw(o, players);
  const S = sidesOf(o.teams, players);
  for (const e of events) applyEvent(raw, e, players, o, S);
  return raw;
}

// ---------- view ----------

export interface PlayerMatchStats {
  legAvg: number | null;
  matchAvg: number | null;
  bestVisit: number;
  c60: number;
  c80: number;
  c100: number;
  /** Last closed visits, oldest first; null marks a bust. */
  lastVisits: (number | null)[];
  /** Closed visits of the current leg, oldest first; null marks a bust. */
  legVisits: (number | null)[];
}

/**
 * `current`, `scores`, `legs`, `sets`, `checkedIn`, `order`, the winners and the bull-off are per side: a player, or in a
 * team match a Drużyna (docs/DRUZYNY.md). `stats`, `removed` and `visit.player` are per player of the roster.
 */
export interface X01View {
  phase: 'bulloff' | 'throwing' | 'legWon' | 'matchWon';
  current: number;
  /** Who throws now (roster index); the same as `current` without teams. */
  thrower: number;
  /** Players of each team in throwing order, or null without teams. */
  teams: number[][] | null;
  set: number;
  legNo: number;
  scores: number[];
  legs: number[];
  sets: number[];
  checkedIn: boolean[];
  visit: { player: number; darts: DartRec[]; total: number; bust: boolean; checkout: boolean; dartsLeft: number };
  /** Checkout route for the darts left, or null. */
  checkout: string | null;
  /** Setup darts when the darts left can't finish (220 or less), or null. */
  setup: Setup | null;
  /** `checkout` is null for a leg won on the round limit; `closer` threw it. */
  lastLeg: { winner: number; checkout: Dart | null; closer: number | null; darts: number; avg: number | null } | null;
  matchWinner: number | null;
  stats: PlayerMatchStats[];
  /** Per side in a team match: the team's averages (docs/DRUZYNY.md#ekran-wyników); empty without teams. */
  teamStats: { legAvg: number | null; matchAvg: number | null }[];
  bullOff: BullOffView | null;
  /** Playing order, null during the bull-off. */
  order: number[] | null;
  /** Per player: removed from the match or from this leg (docs/UI.md#wycofanie-gracza). */
  removed: Removed[];
}

const avg = (points: number, darts: number) => (darts > 0 ? Math.round((points / darts) * 3 * 100) / 100 : null);

function playerStats(results: LegResult[], p: number, mine: (v: VisitResult) => boolean = v => v.player === p): PlayerMatchStats {
  let points = 0, darts = 0, legPoints = 0, legDarts = 0, best = 0, c60 = 0, c80 = 0, c100 = 0;
  const visits: (number | null)[] = [];
  const leg: (number | null)[] = [];
  results.forEach((r, i) => {
    for (const v of r.visits) {
      if (!mine(v)) continue;
      points += v.scored;
      darts += v.dartsCount;
      if (i === results.length - 1) {
        legPoints += v.scored;
        legDarts += v.dartsCount;
      }
      if (!v.closed && v.checkoutAt < 0) continue;
      best = Math.max(best, v.scored);
      if (v.scored >= 100) c100++;
      else if (v.scored >= 80) c80++;
      else if (v.scored >= 60) c60++;
      visits.push(v.bust ? null : v.scored);
      if (i === results.length - 1) leg.push(v.bust ? null : v.scored);
    }
  });
  return { legAvg: avg(legPoints, legDarts), matchAvg: avg(points, darts), bestVisit: best, c60, c80, c100, lastVisits: visits.slice(-6), legVisits: leg };
}

export function view(raw: Raw, players: number, o: X01Options): X01View {
  const S = sidesOf(o.teams, players);
  const n = S.count;
  const teams = S.teams ? S.members : null;
  const stats = Array.from({ length: players }, (_, p) => playerStats([], p));
  const teamStats = (results: LegResult[]) => (S.teams ? S.members.map((_, s) => playerStats(results, -1, v => v.side === s)).map(x => ({ legAvg: x.legAvg, matchAvg: x.matchAvg })) : []);
  if (raw.order === null) {
    const bull = bullView(raw.bull, n, o.bullOff);
    return {
      phase: 'bulloff', current: 0, thrower: bull?.next != null ? S.members[bull.next][0] : 0, teams, set: 1, legNo: 1,
      scores: Array(n).fill(o.startScore), legs: Array(n).fill(0), sets: Array(n).fill(0),
      checkedIn: Array(n).fill(o.checkIn === 'straight'),
      visit: { player: 0, darts: [], total: 0, bust: false, checkout: false, dartsLeft: 3 },
      checkout: null, setup: null, lastLeg: null, matchWinner: null, stats, teamStats: teamStats([]),
      bullOff: bull, order: null, removed: Array(players).fill(null),
    };
  }
  const results = analyze(raw, players, o, S);
  const cur = results.at(-1)!;
  const t = tally(results, n, o);
  const current = currentSide(raw, cur, S);
  const thrower = throwerOf(raw, current, S, !!cur.tie && cur.winner === null);
  const last = cur.visits.at(-1);
  const openVisit = last && (!last.closed || cur.winner !== null) ? last : null;
  const visitDarts = openVisit ? openVisit.darts : [];
  const total = openVisit ? openVisit.scored : 0;
  const dartsLeft = openVisit && !openVisit.closed ? (openVisit.bust || openVisit.checkoutAt >= 0 ? 0 : 3 - openVisit.darts.length) : 3;

  // Checked-in state per side as of now.
  const checkedIn = Array.from({ length: n }, (_, s) => {
    if (o.checkIn === 'straight') return true;
    return cur.visits.some(v => v.side === s && v.darts.slice(0, v.live).some(d => d.dart.m === 2 && d.dart.n > 0));
  });

  let lastLeg: X01View['lastLeg'] = null;
  const wonLeg = cur.winner !== null ? cur : null;
  if (wonLeg) {
    const winVisit = wonLeg.visits.find(v => v.checkoutAt >= 0);
    const mine = wonLeg.visits.filter(v => v.side === wonLeg.winner);
    const darts = mine.reduce((a, v) => a + v.dartsCount, 0);
    lastLeg = {
      winner: wonLeg.winner!,
      checkout: winVisit ? winVisit.darts[winVisit.checkoutAt].dart : null,
      closer: winVisit ? winVisit.player : null,
      darts,
      avg: avg(o.startScore, darts),
    };
  }

  const remaining = cur.scores[current];
  const hints = cur.winner === null && !cur.tie && checkedIn[current] ? hintLines(remaining, dartsLeft, o.checkOut, total, visitDarts.slice(0, openVisit?.live ?? 0).map(d => d.dart)) : NO_HINT;
  const legNo = o.matchMode.kind === 'sets' ? results.filter(r => r.set === cur.set).length : results.length;

  return {
    phase: t.matchWinner !== null ? 'matchWon' : cur.winner !== null ? 'legWon' : cur.tie ? 'bulloff' : 'throwing',
    current,
    thrower,
    teams,
    set: cur.set,
    legNo,
    scores: cur.scores,
    legs: t.legs,
    sets: t.sets,
    checkedIn,
    visit: {
      player: openVisit ? openVisit.player : thrower,
      darts: visitDarts,
      total,
      bust: openVisit?.bust ?? false,
      checkout: (openVisit?.checkoutAt ?? -1) >= 0,
      dartsLeft,
    },
    ...hints,
    lastLeg,
    matchWinner: t.matchWinner,
    stats: Array.from({ length: players }, (_, p) => playerStats(results, p)),
    teamStats: teamStats(results),
    bullOff: cur.tie ?? bullView(raw.bull, n, o.bullOff),
    order: raw.order,
    removed: Array.from({ length: players }, (_, p) => removedIn(raw, raw.legs.length - 1, p)),
  };
}

// ---------- effects ----------

/** Every Wyzwalacz occurrence so far (games/effects.ts). Slots are leg, visit and dart numbers. */
export function happenings(raw: Raw, players: number, o: X01Options): Happening[] {
  if (raw.order === null) return [];
  const S = sidesOf(o.teams, players);
  const out: Happening[] = [];
  const results = analyze(raw, players, o, S);
  let sets = 0;
  results.forEach((r, li) => {
    const L = `L${li + 1}`;
    out.push({ slot: `${L}:start`, fact: { kind: 'legStart' } });
    r.visits.forEach((v, vi) => {
      const V = `${L}V${vi + 1}`;
      // Misses filled in by Next player are no throws.
      const thrown = v.darts.length - raw.legs[li].visits[vi].filled;
      v.darts.slice(0, Math.min(thrown, v.live)).forEach((d, di) => {
        out.push({ slot: `${V}D${di + 1}`, fact: { kind: 'dart', dart: d.dart } });
        const left = v.left[di];
        // A bust later in the visit does not take back what this dart left.
        if (left !== null) out.push({ slot: `${V}D${di + 1}:left`, fact: { kind: 'left', score: left } });
      });
      if (!(v.closed || v.bust || v.checkoutAt >= 0 || v.darts.length >= 3)) return;
      out.push({
        slot: V,
        fact: v.bust ? { kind: 'bust' } : { kind: 'visit', total: v.scored, darts: v.darts.slice(0, v.live).map(d => d.dart), checkout: v.checkoutAt >= 0 },
      });
    });
    if (r.winner === null) return;
    out.push({ slot: `${L}:won`, fact: { kind: 'checkout' } });
    const t = tally(results.slice(0, li + 1), S.count, o);
    const setsNow = t.sets.reduce((a, b) => a + b, 0);
    if (setsNow > sets) out.push({ slot: `S${setsNow}:won`, fact: { kind: 'setWon' } });
    sets = setsNow;
    if (t.matchWinner !== null) out.push({ slot: 'match:won', fact: { kind: 'matchWon' } });
  });
  return out;
}

// ---------- history ----------

export interface VisitRecord {
  player: number;
  /** 1-based visit number of this player in the leg. */
  visitNo: number;
  start: number;
  scored: number;
  bust: boolean;
  checkout: boolean;
  dartsCount: number;
  darts: DartRec[];
}

/** Players are roster indexes; in a team match `starter` is who threw first and `winner` who finished the leg (docs/DRUZYNY.md#statystyki). */
export interface LegRecord {
  set: number;
  legNo: number;
  starter: number;
  winner: number | null;
  visits: VisitRecord[];
}

/** Compacts the match to the darts that stand, as stored in history (ADR 0004). */
export function compact(raw: Raw, players: number, o: X01Options): LegRecord[] {
  const S = sidesOf(o.teams, players);
  const results = analyze(raw, players, o, S);
  const perSet = new Map<number, number>();
  return results
    .map(r => {
      const legNo = (perSet.get(r.set) ?? 0) + 1;
      perSet.set(r.set, legNo);
      const counter = Array(players).fill(0);
      const closer = r.visits.find(v => v.checkoutAt >= 0)?.player;
      return {
        set: r.set,
        legNo,
        starter: S.teams ? r.visits[0]?.player ?? S.members[r.starter][0] : r.starter,
        winner: S.teams ? (r.winner === null ? null : closer ?? S.members[r.winner][0]) : r.winner,
        visits: r.visits
          .filter(v => v.darts.length > 0)
          .map(v => ({
            player: v.player,
            visitNo: ++counter[v.player],
            start: v.start,
            scored: v.scored,
            bust: v.bust,
            checkout: v.checkoutAt >= 0,
            dartsCount: v.dartsCount,
            darts: v.darts.slice(0, v.bust || v.checkoutAt >= 0 ? v.live : v.darts.length),
          })),
      };
    })
    .filter(l => l.visits.length > 0);
}
