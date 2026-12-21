// Cricket: close 15–20 and the bull, score on what rivals still have open (docs/GRY.md). Pure, no I/O.
import type { Happening } from './effects.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns } from './turns.ts';
import { m, t as tl, tn, tr } from './i18n.ts';
import { drawNumbers } from './killer.ts';
import { withTeams } from './teams.ts';
import { BULL_OFF, choiceLabel, compactTurns, dartSlot, frame, isGone, isValidTurnEvent, nextUp, normalizeByDefs, replayTurns, seeded, turnHappenings, walk } from './turns.ts';

export interface CricketOptions {
  mode: 'standard' | 'cutthroat';
  bullOff: BullOff;
  sectors: 'classic' | 'random';
  /** Drużyny: the team of each roster index (docs/DRUZYNY.md); none without teams. */
  teams?: number[];
}

export const CRICKET_SECTORS = [20, 19, 18, 17, 16, 15, 25];

/** The marks of the visit buckets, each visit in one (docs/STATYSTYKI.md#cricket-tury-według-marks-i-white-horse). */
export const MARK_BUCKETS = [3, 4, 5, 6, 7, 8, 9] as const;
/** The rows of the buckets in the summary and the profile: the label and the key in `stats`. */
export const MARK_ROWS = [
  [m('3 marks'), 'marks3'], [m('4 marks'), 'marks4'], [m('5 marks'), 'marks5'], [m('6 marks'), 'marks6'],
  [m('7 marks'), 'marks7'], [m('8 marks'), 'marks8'], [m('9 marks'), 'marks9'],
] as const;

/** The sectors in grid order: 15–20, or six numbers drawn from the match's logged seed, descending; the bull is always last. */
export const cricketSectors = (o: CricketOptions, seed = 0) =>
  o.sectors === 'random' ? [...drawNumbers(6, seeded(seed)).sort((a, b) => b - a), 25] : CRICKET_SECTORS;

/** Marks and points per side (a team shares them, docs/DRUZYNY.md#cricket), the rest per player. */
interface State extends Turn {
  marks: number[][];
  points: number[];
  darts: number[];
  /** Marks that counted, for MPR: closing marks plus marks that scored. */
  scoredMarks: number[];
  /** Per visit: the marks that counted, as in `scoredMarks`. */
  visitMarks: number[];
  /** Most marks that counted in one visit per player, undefined before they threw. */
  bestVisit: (number | undefined)[];
  /** Per player: visits by the marks that counted, index 0 for 3 marks … 6 for 9. */
  buckets: number[][];
  /** Per player: White Horses, as the Moment counts them. */
  whiteHorses: number[];
  /** Winning sides. */
  winners: number[];
}

function play(t: Turns, players: number, o: CricketOptions): State {
  const sectors = cricketSectors(o, t.seed);
  const S = t.sides, sides = S.count;
  const marks = Array.from({ length: sides }, () => sectors.map(() => 0));
  const points = Array(sides).fill(0), darts = Array(players).fill(0), scoredMarks = Array(players).fill(0);
  const bestVisit: (number | undefined)[] = Array(players).fill(undefined);
  const buckets = Array.from({ length: players }, () => MARK_BUCKETS.map(() => 0));
  const whiteHorses: number[] = Array(players).fill(0);
  const goods: boolean[][] = [], visitMarksAll: number[] = [];
  const closedAll = (p: number) => marks[p].every(m => m >= 3);
  // A removed player's marks and points stay as they were and no longer count against anyone (docs/UI.md#wycofanie-gracza).
  let vi = 0;
  // A side plays while one of its players does.
  const inPlay = (s: number) => S.members[s].some(p => !isGone(t, p, vi));
  const others = (p: number) => points.filter((_, i) => i !== p && inPlay(i));
  const wins = (p: number) => inPlay(p) && closedAll(p) && (players === 1
    || (o.mode === 'standard' ? points[p] >= Math.max(...others(p)) : points[p] <= Math.min(...others(p))));
  const fx: Happening[] = [];
  let winner: number | null = null, left = 3;

  for (const v of t.visits) {
    const p = S.sideOf[v.player], thrower = v.player;
    let visitMarks = 0;
    const freshTrebles = new Set<number>();
    const w = walk(v, (d, di) => {
      if (winner !== null) return { good: false, end: true };
      const k = sectors.indexOf(d.n);
      if (k < 0) return { good: false };
      const add = Math.min(3 - marks[p][k], d.m);
      marks[p][k] += add;
      const extra = d.m - add;
      const open = [...Array(sides).keys()].filter(r => r !== p && inPlay(r) && marks[r][k] < 3);
      const scores = extra > 0 && open.length > 0;
      if (scores) {
        if (o.mode === 'standard') points[p] += extra * d.n;
        else for (const r of open) points[r] += extra * d.n;
      }
      scoredMarks[thrower] += add + (scores ? extra : 0);
      visitMarks += add + (scores ? extra : 0);
      if (add === 3) freshTrebles.add(d.n);
      if (add > 0 && marks[p][k] === 3) fx.push({ slot: dartSlot(vi, di, 'closed'), fact: { kind: 'game', event: 'sectorClosed' } });
      // Cut-throat points land on rivals, so anyone may be the one who now wins.
      winner = wins(p) ? p : [...Array(sides).keys()].find(wins) ?? null;
      return { good: add > 0 || scores, end: winner !== null };
    });
    goods.push(w.good);
    visitMarksAll.push(visitMarks);
    bestVisit[thrower] = Math.max(bestVisit[thrower] ?? visitMarks, visitMarks);
    if (visitMarks >= 3) buckets[thrower][visitMarks - 3]++;
    const whiteHorse = w.complete && freshTrebles.size === 3;
    if (whiteHorse) whiteHorses[thrower]++;
    darts[thrower] += w.used;
    left = w.dartsLeft;
    // White Horse: three trebles on three different numbers, each one fresh.
    if (w.complete && visitMarks >= 5) {
      fx.push({ slot: `V${vi + 1}:marks`, fact: { kind: 'game', event: 'marks', marks: Math.min(visitMarks, 9), whiteHorse } });
    }
    vi++;
  }
  if (winner !== null) fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });
  const last = t.visits.at(-1);
  const over = winner !== null;
  const current = last && !last.closed ? last.player : nextUp(t);
  return { over, current, dartsLeft: over ? 0 : last && !last.closed ? left : 3, goods, fx, marks, points, darts, scoredMarks, visitMarks: visitMarksAll, bestVisit, buckets, whiteHorses, winners: over ? [winner!] : [] };
}

export interface CricketView extends MiniView {
  /** The sectors in grid order, bull last. */
  sectors: number[];
  /** Per side, as `current`: the player, or the team in a team match. */
  marks: number[][];
  points: number[];
  /** Per sector: closed by every side still in. */
  dead: boolean[];
  solo: boolean;
  /** Marks of the visit on screen, the headline of the turn card. */
  visitMarks: number;
}

const mpr = (marks: number, darts: number) => (darts ? (marks / darts) * 3 : 0);

const replay = (events: TurnEvent[], players: number, o: CricketOptions) =>
  replayTurns(events, players, o.bullOff, x => play(x, players, o), o.teams);

function view(events: TurnEvent[], players: number, o: CricketOptions): CricketView {
  const t = replay(events, players, o);
  const s = play(t, players, o);
  const f = frame(t, s);
  const S = t.sides;
  const solo = players === 1;
  const p = f.current, thrower = f.thrower ?? p;
  const w = s.winners[0];
  // MPR of a side: its players' marks and darts together; the hero's is the thrower's own (docs/DRUZYNY.md#statystyki).
  const sum = (xs: number[], side: number) => S.members[side].reduce((a, q) => a + xs[q], 0);
  const sideMpr = (side: number) => mpr(sum(s.scoredMarks, side), sum(s.darts, side)).toFixed(2);
  return {
    ...f,
    winners: s.winners,
    hero: solo
      ? { big: String(s.darts[p]), caption: tl('Darts'), note: `MPR ${mpr(s.scoredMarks[p], s.darts[p]).toFixed(2)}` }
      : { big: String(s.points[p]), caption: tl('Points'), note: `MPR ${mpr(s.scoredMarks[thrower], s.darts[thrower]).toFixed(2)}` },
    rows: s.points.map((pts, i) => ({ value: solo ? String(s.darts[i]) : String(pts), meta: `MPR ${sideMpr(i)}`, out: false })),
    result: w === undefined ? '' : solo ? tn(s.darts[w], 'Closed in {n} dart', 'Closed in {n} darts') : `${tn(s.points[w], '{n} point', '{n} points')} · MPR ${sideMpr(w)}`,
    scores: s.darts.map(d => (solo && s.winners.length ? d : null)),
    stats: s.darts.map((d, i) => ({
      darts: d, marks: s.scoredMarks[i], points: s.points[S.sideOf[i]], closed: s.marks[S.sideOf[i]].filter(m => m >= 3).length,
      ...(s.bestVisit[i] === undefined ? {} : { bestVisit: s.bestVisit[i] }),
      ...Object.fromEntries(MARK_BUCKETS.map((n, k) => [`marks${n}`, s.buckets[i][k]])),
      whiteHorses: s.whiteHorses[i],
    })),
    sectors: cricketSectors(o, t.seed),
    marks: s.marks,
    points: s.points,
    dead: s.marks[0].map((_, k) => s.marks.every((m, i) => m[k] >= 3 || S.members[i].every(q => f.removed[q]))),
    solo,
    visitMarks: f.visit.darts.length ? s.visitMarks.at(-1) ?? 0 : 0,
  };
}

const OPTIONS: OptionDef<CricketOptions>[] = [
  {
    key: 'mode',
    label: m('Mode'),
    info: m('Standard: your points go to you. Cut-throat: your points go to the rivals who still have the sector open, and the lowest score wins.'),
    choices: [['standard', m('Standard')], ['cutthroat', m('Cut-throat')]],
    when: (_o, players) => players >= 2,
  },
  {
    key: 'sectors',
    label: m('Sectors'),
    info: m('15–20 is classic cricket. Random draws six numbers from 1 to 20 each game; the bull stays.'),
    choices: [['classic', '15–20'], ['random', m('Random|sectors')]],
  },
  BULL_OFF as OptionDef<CricketOptions>,
];

const DEFAULTS: CricketOptions = { mode: 'standard', bullOff: 'off', sectors: 'classic' };

export const cricket: GameModule<CricketOptions, CricketView> = {
  id: 'cricket',
  name: 'Cricket',
  blurb: m('Close 15 to 20 (or six random numbers) and the bull, score on open ones.'),
  group: 'versus',
  minPlayers: 1,
  defaults: DEFAULTS,
  options: OPTIONS,
  howTo: {
    goal: m('Close 15, 16, 17, 18, 19, 20 and the bull before your rivals, and stay ahead on points. In Random, the six numbers are drawn for each game and shown on the grid.'),
    turn: m('Three darts per visit, at any of the cricket numbers. Other numbers do nothing.'),
    counts: m('A single is 1 mark, a double 2, a treble 3; 25 is 1 mark and the bullseye 2. Three marks close a number. Extra marks on a number you closed score its value while a rival still has it open.'),
    win: m('Standard: close everything with at least as many points as each rival. Cut-throat: your points go to rivals who have the number open, and you win by closing everything with the fewest points. Alone, close everything in as few darts as you can.'),
  },
  record: {
    variant: (o, players) => (players === 1 ? (o.sectors === 'random' ? { key: 'cricket:solo:random', label: tl('Cricket · Solo · Random') } : { key: 'cricket:solo', label: 'Cricket · Solo' }) : null),
    better: 'lower',
    format: v => tn(v, '{n} dart', '{n} darts'),
    // A treble closes a number in one dart, the bull takes at most 2 marks a dart.
    bound: (v, p) => v.stats[p].darts + v.marks[p].reduce((a, m, k) => a + Math.ceil((3 - m) / (v.sectors[k] === 25 ? 2 : 3)), 0),
  },
  normalizeOptions: input => ({ ...normalizeByDefs(OPTIONS, DEFAULTS, input), ...withTeams((input as { teams?: unknown } | null)?.teams) }),
  describe: (o, players) => `Cricket · ${players === 1 ? 'Solo' : tr(choiceLabel(OPTIONS, o, 'mode'))}${o.sectors === 'random' ? ` · ${tl('Random|sectors')}` : ''}`,
  view,
  compact: (events, players, o) => {
    const t = replay(events, players, o);
    const s = play(t, players, o);
    // The leg is the winning side's; its first player stands for it.
    return compactTurns(t, s, players, s.winners.length ? t.sides.members[s.winners[0]][0] : null);
  },
  happenings: (events, players, o) => {
    const t = replay(events, players, o);
    return turnHappenings(t, play(t, players, o));
  },
  isValidEvent: isValidTurnEvent,
};
