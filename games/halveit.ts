// Halve-It, zone version: a target zone per round, score in it or lose half of your total (docs/GRY.md#halve-it). Pure, no I/O.
import type { Coords, Dart } from './darts.ts';
import { isBigSingle } from './darts.ts';
import type { Happening } from './effects.ts';
import { m, t, tn, tr } from './i18n.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns } from './turns.ts';
import { BULL_OFF, compactTurns, cutShort, frame, isGone, isValidTurnEvent, nextUp, normalizeByDefs, placesBy, replayTurns, seeded, turnHappenings, walk } from './turns.ts';

export type HalveTarget = 'top' | 'bottom' | 'left' | 'right' | 'even' | 'odd' | 'low' | 'high' | 'bigSingles' | 'doublesTrebles' | 'bull';
export type Field = 'innerSingle' | 'outerSingle' | 'treble' | 'double' | 'outerBull' | 'bull';

export interface HalveItOptions {
  rounds: number;
  bullOff: BullOff;
}

export const TARGET_LABELS: Record<HalveTarget, string> = {
  top: m('Top half'),
  bottom: m('Bottom half'),
  left: m('Left half'),
  right: m('Right half'),
  even: m('Even numbers'),
  odd: m('Odd numbers'),
  low: m('1 to 10'),
  high: m('11 to 20'),
  bigSingles: m('Big singles'),
  doublesTrebles: m('Any double or treble'),
  bull: m('Bull or 25'),
};

const HALVES: Record<'top' | 'bottom' | 'left' | 'right', number[]> = {
  top: [11, 14, 9, 12, 5, 20, 1, 18, 4, 13],
  bottom: [6, 10, 15, 2, 17, 3, 19, 7, 16, 8],
  left: [5, 12, 9, 14, 11, 8, 16, 7, 19, 3],
  right: [20, 1, 18, 4, 13, 6, 10, 15, 2, 17],
};

/** Zones that draw: everything but the final bull. */
const POOL: HalveTarget[] = ['top', 'bottom', 'left', 'right', 'even', 'odd', 'low', 'high', 'bigSingles', 'doublesTrebles'];
const OPPOSITE: Partial<Record<HalveTarget, HalveTarget>> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left', even: 'odd', odd: 'even', low: 'high', high: 'low' };

/** Is a dart in this field of number `n` (1–20 for the ring fields, 25 for the bulls) inside the zone? */
export function fieldInZone(target: HalveTarget, n: number, field: Field): boolean {
  if (target === 'bull') return n === 25 && (field === 'bull' || field === 'outerBull');
  // Bull and 25 belong to the final target only.
  if (n < 1 || n > 20 || field === 'bull' || field === 'outerBull') return false;
  switch (target) {
    case 'top': case 'bottom': case 'left': case 'right': return HALVES[target].includes(n);
    case 'even': return n % 2 === 0;
    case 'odd': return n % 2 === 1;
    case 'low': return n <= 10;
    case 'high': return n >= 11;
    case 'bigSingles': return field === 'outerSingle';
    case 'doublesTrebles': return field === 'double' || field === 'treble';
  }
}

/** The field a dart landed in; a single without coords is a big one. */
function fieldOf(rec: { dart: Dart; coords?: Coords }): Field {
  const { n, m: mult } = rec.dart;
  if (n === 25) return mult === 2 ? 'bull' : 'outerBull';
  return mult === 3 ? 'treble' : mult === 2 ? 'double' : isBigSingle(rec) ? 'outerSingle' : 'innerSingle';
}

export const inZone = (target: HalveTarget, rec: { dart: Dart; coords?: Coords }): boolean =>
  rec.dart.n > 0 && fieldInZone(target, rec.dart.n, fieldOf(rec));

/**
 * The zones of a game, one per round, from the seed: no repeats, never both halves of a pair, the last one always the bull.
 * Only six zones fit that (one of each pair and the two singles), so the zones beyond the sixth take the other halves too.
 */
export function drawTargets(seed: number, rounds: number): HalveTarget[] {
  const rnd = seeded(seed);
  const picks: HalveTarget[] = [];
  let avail = [...POOL];
  while (picks.length < rounds - 1) {
    if (avail.length === 0) avail = POOL.filter(x => !picks.includes(x));
    const x = avail[Math.floor(rnd() * avail.length)];
    picks.push(x);
    avail = avail.filter(y => y !== x && y !== OPPOSITE[x]);
  }
  return [...picks, 'bull'];
}

/** Most a dart can score in a round: T20, the bullseye in the bull round. */
const dartMax = (target: HalveTarget) => (target === 'bull' ? 50 : 60);

interface Shown {
  round: number;
  darts: { points: number; inZone: boolean }[];
  halved: { from: number; to: number } | null;
}

interface State extends Turn {
  totals: number[];
  targets: HalveTarget[];
  darts: number[];
  halves: number[];
  done: number[];
  history: { gained: number; halved: boolean }[][];
  /** Per visit: its round, darts and halving. */
  visits: Shown[];
  round: number;
  winners: number[];
  ended: boolean;
}

function play(turns: Turns, players: number, o: HalveItOptions): State {
  const targets = drawTargets(turns.seed, o.rounds);
  const zero = () => Array<number>(players).fill(0);
  const totals = zero(), darts = zero(), halves = zero(), done = zero();
  const history = Array.from({ length: players }, () => [] as { gained: number; halved: boolean }[]);
  const goods: boolean[][] = [];
  const visits: Shown[] = [];
  const fx: Happening[] = [];
  let left = 3, lastRound = 0;

  for (const [vi, v] of turns.visits.entries()) {
    const p = v.player, round = done[p];
    if (round >= o.rounds) {
      goods.push([]);
      visits.push({ round: o.rounds - 1, darts: [], halved: null });
      continue;
    }
    const target = targets[round];
    const shown: Shown = { round, darts: [], halved: null };
    let gained = 0, hits = 0;
    const w = walk(v, (d, i) => {
      const hit = inZone(target, v.darts[i]);
      shown.darts.push({ points: hit ? d.n * d.m : 0, inZone: hit });
      if (hit) {
        gained += d.n * d.m;
        hits++;
      }
      return { good: hit };
    });
    goods.push(w.good);
    visits.push(shown);
    darts[p] += w.used;
    totals[p] += gained;
    left = w.dartsLeft;
    lastRound = round;
    if (!w.complete || cutShort(turns, vi)) continue;
    const halved = hits === 0;
    if (halved) {
      shown.halved = { from: totals[p], to: Math.floor(totals[p] / 2) };
      totals[p] = shown.halved.to;
      halves[p]++;
      fx.push({ slot: `V${vi + 1}:halved`, fact: { kind: 'game', event: 'halved' } });
    }
    history[p].push({ gained, halved });
    done[p]++;
  }

  const ranked = Array.from({ length: players }, (_, p) => p).filter(p => !isGone(turns, p));
  const settled = (p: number) => done[p] >= o.rounds;
  const over = turns.ended || ranked.every(settled);
  let winners: number[] = [];
  if (over && ranked.length > 0) {
    const best = Math.max(...ranked.map(p => totals[p]));
    winners = ranked.filter(p => totals[p] === best);
    fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });
  }

  const last = turns.visits.at(-1);
  const open = last && !last.closed ? last : null;
  // Over by the removal of the last thrower: the end screen shows a winner, not the one who left.
  const lastIn = last && !isGone(turns, last.player) ? last.player : (winners[0] ?? ranked[0] ?? 0);
  const current = open ? open.player : over && last ? lastIn : nextUp(turns, settled);
  const onScreen = !!last && (!!open || over);
  return {
    over, current, dartsLeft: over ? 0 : open ? left : 3, goods, fx,
    totals, targets, darts, halves, done, history, visits,
    round: onScreen ? lastRound : Math.min(o.rounds - 1, done[current]),
    winners,
    ended: turns.ended,
  };
}

export interface HalveItView extends MiniView {
  totals: number[];
  /** All rounds of this game. */
  targets: HalveTarget[];
  /** 0-based round being played (the last when over). */
  round: number;
  /** Per player, per finished round. */
  history: { gained: number; halved: boolean }[][];
  /** The visit on screen. */
  darts: { points: number; inZone: boolean }[];
  /** The visit on screen halved the total. */
  halved: { from: number; to: number } | null;
}

function view(events: TurnEvent[], players: number, o: HalveItOptions): HalveItView {
  const turns = replayTurns(events, players, o.bullOff, x => play(x, players, o));
  const s = play(turns, players, o);
  const f = frame(turns, s);
  const c = f.current;
  const last = turns.visits.length > 0 && f.visit.darts.length > 0 ? s.visits.at(-1) ?? null : null;
  const halved = last && f.visit.dartsLeft === 0 ? last.halved : null;
  if (halved && !f.visit.verdict) f.visit.verdict = { text: t('Halved! {a} → {b}', { a: halved.from, b: halved.to }), tone: 'bad' };
  const w = s.winners[0] ?? 0;
  const places = s.over ? placesBy(turns, s.totals) : s.totals.map(() => null);
  const name = (r: number) => tr(TARGET_LABELS[s.targets[r]]);
  const own = (i: number) => (i === c ? s.round : Math.min(o.rounds - 1, s.done[i]));
  return {
    ...f,
    winners: s.winners,
    hero: {
      big: String(s.totals[c]),
      caption: t('Round {n} / {of} · {name}', { n: s.round + 1, of: o.rounds, name: name(s.round) }),
      note: halved ? t('Halved! {a} → {b}', { a: halved.from, b: halved.to }) : last ? t('{n} this visit', { n: last.darts.reduce((a, x) => a + x.points, 0) }) : '',
    },
    rows: s.totals.map((x, i) => ({
      value: String(x),
      meta: s.done[i] >= o.rounds && i !== c ? t('Finished') : t('Round {n} · {name}', { n: own(i) + 1, name: name(own(i)) }),
      out: false,
    })),
    result: !s.over || s.winners.length === 0 ? '' : s.winners.length > 1 ? t('Shared win · {value}', { value: tn(s.totals[w], '{n} point', '{n} points') }) : tn(s.totals[w], '{n} point', '{n} points'),
    // Only a game played through the last round counts for the record.
    scores: s.totals.map((x, i) => (players === 1 && s.over && s.done[i] >= o.rounds ? x : null)),
    stats: s.totals.map((_, i) => ({ halved: s.halves[i], darts: s.darts[i], ...(places[i] !== null && { place: places[i]! }) })),
    totals: s.totals,
    targets: s.targets,
    round: s.round,
    history: s.history,
    darts: last?.darts ?? [],
    halved,
  };
}

const OPTIONS: OptionDef<HalveItOptions>[] = [
  { key: 'rounds', label: m('Rounds'), info: m('One zone per round, the last always the bull. 9 rounds also use the opposite halves.'), choices: [[6, '6'], [9, '9']] },
  BULL_OFF as OptionDef<HalveItOptions>,
];
const DEFAULTS: HalveItOptions = { rounds: 6, bullOff: 'off' };
const describe = (o: HalveItOptions) => `Halve-It · ${tn(o.rounds, '{n} round', '{n} rounds')}`;

export const halveit: GameModule<HalveItOptions, HalveItView> = {
  id: 'halveit',
  name: 'Halve-It',
  blurb: m('Hit the zone of the round or lose half your score.'),
  group: 'party',
  minPlayers: 1,
  maxPlayers: 8,
  defaults: DEFAULTS,
  options: OPTIONS,
  howTo: {
    goal: m('Finish the rounds with the highest score. Each round has its own zone on the board, the last one the bull.'),
    turn: m('One visit of three darts per round, the same zone for everyone.'),
    counts: m('A dart in the zone adds its points (the bull 50, the 25 gives 25). A visit with no dart in the zone halves your total, rounded down.'),
    win: m('The highest total after the last round wins; ties share the win. Alone you play for the record.'),
  },
  record: {
    variant: (o, players) => (players === 1 ? { key: `halveit:${o.rounds}`, label: describe(o) } : null),
    better: 'higher',
    format: v => tn(v, '{n} point', '{n} points'),
    // The highest dart in every dart left: the open visit's, then the rounds after it.
    bound: (v, p) => {
      if (v.phase === 'matchWon') return v.totals[p];
      const done = v.history[p].length;
      const mine = p === v.current && v.visit.dartsLeft > 0;
      let max = v.totals[p];
      if (mine) max += v.visit.dartsLeft * dartMax(v.targets[done]);
      for (let r = done + (mine ? 1 : 0); r < v.targets.length; r++) max += 3 * dartMax(v.targets[r]);
      return max;
    },
  },
  normalizeOptions: input => normalizeByDefs(OPTIONS, DEFAULTS, input),
  describe,
  view,
  compact: (events, players, o) => {
    const turns = replayTurns(events, players, o.bullOff, x => play(x, players, o));
    const s = play(turns, players, o);
    return compactTurns(turns, s, players, s.winners.length === 1 ? s.winners[0] : null);
  },
  happenings: (events, players, o) => {
    const turns = replayTurns(events, players, o.bullOff, x => play(x, players, o));
    return turnHappenings(turns, play(turns, players, o));
  },
  isValidEvent: isValidTurnEvent,
};
