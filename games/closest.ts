// Closest: a dart scores for how close it lands to the centre, not for its sector (docs/GRY.md#closest). 1-8 players, solo plays for a record. Pure, no I/O.
import type { Coords, Dart } from './darts.ts';
import { BOARD_RADIUS_MM } from './darts.ts';
import type { Happening } from './effects.ts';
import { m, t, tn } from './i18n.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns } from './turns.ts';
import { BULL_OFF, compactTurns, cutShort, frame, isGone, isValidTurnEvent, nextUp, normalizeByDefs, placesBy, replayTurns, turnHappenings, walk } from './turns.ts';

export interface ClosestOptions {
  rounds: number;
  bullOff: BullOff;
}

/** The most a dart is worth: a bullseye in the dead centre. */
const MAX = 100;
const pointsText = (n: number) => tn(n, '{n} point', '{n} points');

/** Points for a distance from the centre: 100 in the centre down to 0 at the outer edge of the double (170 mm), 0 beyond. */
export const pointsOfMm = (mm: number) => (Number.isFinite(mm) ? Math.max(0, Math.round(MAX * (1 - mm / BOARD_RADIUS_MM))) : 0);

/** Distance from the middle of a field for a dart with no position (added or fixed by hand). */
const centreOf = ({ n, m }: Dart) => (n === 25 ? (m === 2 ? 0 : 11) : m === 3 ? 103 : m === 2 ? 166 : 55);

/**
 * How far a dart landed from the centre, in mm. Without coords it is the middle of its field and `estimated` is set.
 * A miss is 170 mm (the edge, worth 0) and not estimated; coords past the board stay beyond 170.
 */
export function dartMm(rec: { dart: Dart; coords?: Coords }): { mm: number; estimated: boolean } {
  if (rec.dart.n === 0) return { mm: BOARD_RADIUS_MM, estimated: false };
  if (rec.coords) return { mm: Math.hypot(rec.coords.x, rec.coords.y) * BOARD_RADIUS_MM, estimated: false };
  return { mm: centreOf(rec.dart), estimated: true };
}

/** A dart that hit the board: a miss and coords past the double do not. */
const onBoard = (rec: { dart: Dart }, mm: number) => rec.dart.n !== 0 && mm <= BOARD_RADIUS_MM;

interface State extends Turn {
  totals: number[];
  /** Visits played to the end per player: the rounds done. */
  done: number[];
  darts: number[];
  /** Per player, the best single dart in points, and the smallest distance of a dart on the board (mm, unrounded). */
  bestDart: number[];
  bestRaw: (number | null)[];
  round: number;
  winners: number[];
}

function play(t: Turns, players: number, rounds: number): State {
  const zero = () => Array<number>(players).fill(0);
  const totals = zero(), done = zero(), darts = zero(), bestDart = zero();
  const bestRaw: (number | null)[] = Array(players).fill(null);
  const goods: boolean[][] = [];
  const fx: Happening[] = [];
  let left = 3;

  for (const [vi, v] of t.visits.entries()) {
    const p = v.player;
    if (done[p] >= rounds) {
      goods.push([]);
      continue;
    }
    const thrown = v.darts.length - v.filled;
    const pts: number[] = [];
    const w = walk(v, (_, i) => {
      const rec = v.darts[i];
      const mm = dartMm(rec).mm;
      const x = pointsOfMm(mm);
      pts.push(x);
      if (i < thrown) {
        if (onBoard(rec, mm)) bestRaw[p] = Math.min(bestRaw[p] ?? Infinity, mm);
        bestDart[p] = Math.max(bestDart[p], x);
      }
      return { good: false };
    });
    // The best dart of the visit is the good one (first when tied, none worth 0).
    const best = Math.max(0, ...pts.slice(0, thrown));
    w.good.fill(false);
    if (best > 0) w.good[pts.indexOf(best)] = true;
    goods.push(w.good);
    darts[p] += thrown;
    left = w.dartsLeft;
    if (!w.complete || cutShort(t, vi)) continue;
    totals[p] += best;
    done[p]++;
  }

  const ranked = Array.from({ length: players }, (_, p) => p).filter(p => !isGone(t, p));
  const settled = (p: number) => done[p] >= rounds;
  const over = t.ended || ranked.every(settled);
  let winners: number[] = [];
  if (over) {
    // Highest total; a tie goes to the best single dart of the match, a further tie is shared. Nobody scored: no winner.
    const top = Math.max(...ranked.map(p => totals[p]));
    const tied = ranked.filter(p => totals[p] === top);
    const sharp = Math.max(...tied.map(p => bestDart[p]));
    winners = top > 0 ? tied.filter(p => bestDart[p] === sharp) : [];
    if (winners.length > 0) fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });
  }

  const last = t.visits.at(-1);
  const open = last && !last.closed ? last : null;
  // Over by the removal of the last thrower: the end screen shows a winner, not the one who left.
  const lastIn = last && !isGone(t, last.player) ? last.player : (winners[0] ?? ranked[0] ?? 0);
  const current = open ? open.player : over && last ? lastIn : nextUp(t, settled);
  return {
    over, current, dartsLeft: over ? 0 : open ? left : 3, goods, fx,
    totals, done, darts, bestDart, bestRaw, winners,
    round: over ? rounds : Math.min(rounds, done[current] + 1),
  };
}

export interface ClosestView extends MiniView {
  totals: number[];
  /** 1-based round being played (the last one when over). */
  round: number;
  rounds: number;
  /** The visit on screen, one per dart thrown (mm rounded to whole mm; a miss is 170). */
  darts: { points: number; mm: number; estimated: boolean }[];
  /** Index of the best dart in `darts`, -1 when none scored. */
  best: number;
  /** Per player, the best single dart of the match in points. */
  bestDart: number[];
  /** Per player, the closest dart of the match in whole mm, null when none was on the board. */
  bestMm: (number | null)[];
}

function view(events: TurnEvent[], players: number, o: ClosestOptions): ClosestView {
  const turns = replayTurns(events, players, o.bullOff, x => play(x, players, o.rounds));
  const s = play(turns, players, o.rounds);
  const f = frame(turns, s);
  const c = f.current;
  const lv = turns.visits.at(-1);
  const thrown = f.visit.darts.length ? f.visit.darts.length - (lv?.filled ?? 0) : 0;
  const darts = f.visit.darts.slice(0, thrown).map(rec => {
    const { mm, estimated } = dartMm(rec);
    return { points: pointsOfMm(mm), mm: Math.round(mm), estimated };
  });
  const best = darts.reduce((b, x, i) => (x.points > (darts[b]?.points ?? 0) ? i : b), -1);
  const bestMm = s.bestRaw.map(x => (x === null ? null : Math.round(x)));
  const w = s.winners[0] ?? 0;
  const own = pointsText(s.totals[w]);
  // Place: total, then the best dart (at most 100 points), as the win.
  const places = s.over ? placesBy(turns, s.totals.map((x, i) => x * 1000 + s.bestDart[i])) : s.totals.map(() => null);
  return {
    ...f,
    winners: s.winners,
    hero: {
      big: String(s.totals[c]),
      caption: t('Round {n} / {total}', { n: s.round, total: o.rounds }),
      note: best >= 0 ? `${darts[best].points} · ${darts[best].mm} mm` : '',
    },
    rows: s.totals.map((x, i) => ({ value: String(x), meta: bestMm[i] === null ? '' : t('Best {mm} mm', { mm: bestMm[i]! }), out: false })),
    result: !s.over || s.winners.length === 0 ? '' : s.winners.length > 1 ? t('Shared win · {value}', { value: own }) : own,
    // Only a game played through every round counts for the record.
    scores: s.totals.map((x, i) => (s.over && s.done[i] >= o.rounds ? x : null)),
    stats: s.totals.map((_, i) => ({ darts: s.darts[i], ...(bestMm[i] !== null && { minMm: bestMm[i]! }), ...(places[i] !== null && { place: places[i]! }) })),
    totals: s.totals,
    round: s.round,
    rounds: o.rounds,
    darts,
    best,
    bestDart: s.bestDart,
    bestMm,
  };
}

const OPTIONS: OptionDef<ClosestOptions>[] = [
  BULL_OFF as OptionDef<ClosestOptions>,
  { key: 'rounds', label: m('Rounds'), info: m('How many rounds the game lasts. In a round everyone throws one visit.'), choices: [[5, '5'], [10, '10']] },
];
const DEFAULTS: ClosestOptions = { bullOff: 'off', rounds: 5 };
const describe = (o: ClosestOptions) => `Closest · ${tn(o.rounds, '{n} round', '{n} rounds')}`;

export const closest: GameModule<ClosestOptions, ClosestView> = {
  id: 'closest',
  name: 'Closest',
  blurb: m('Points for how close to the centre you land, not for the sector.'),
  group: 'party',
  minPlayers: 1,
  maxPlayers: 8,
  defaults: DEFAULTS,
  options: OPTIONS,
  howTo: {
    goal: m('Score the most points over 5 or 10 rounds by landing your darts close to the centre.'),
    turn: m('One visit of three darts per round, in turn. Only your best dart of the visit counts.'),
    counts: m('A dart is worth up to 100 points: the nearer the centre, the more. The outer edge of the double and anything beyond, or a miss, is worth 0. A dart added by hand counts from the middle of its field.'),
    win: m('The highest total after the last round wins. A tie goes to the best single dart of the game; if that ties too, the win is shared. Alone, you play for the record.'),
  },
  record: {
    variant: (o, players) => (players === 1 ? { key: `closest:${o.rounds}`, label: describe(o) } : null),
    better: 'higher',
    format: pointsText,
    // A perfect dart in every visit left, the open one included.
    bound: (v, p, o) => (v.phase === 'matchWon' ? v.scores[p] ?? v.totals[p] : v.totals[p] + (o.rounds - v.round + 1) * MAX),
  },
  normalizeOptions: input => normalizeByDefs(OPTIONS, DEFAULTS, input),
  describe,
  view,
  compact: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o.rounds));
    const s = play(t, players, o.rounds);
    return compactTurns(t, s, players, s.winners.length === 1 ? s.winners[0] : null);
  },
  happenings: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o.rounds));
    return turnHappenings(t, play(t, players, o.rounds));
  },
  isValidEvent: isValidTurnEvent,
};
