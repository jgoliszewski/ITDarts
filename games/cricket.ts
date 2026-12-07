// Cricket: close 15–20 and the bull, score on what rivals still have open (docs/GRY.md). Pure, no I/O.
import type { Happening } from './effects.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns } from './turns.ts';
import { m, t as tl, tn, tr } from './i18n.ts';
import { drawNumbers } from './killer.ts';
import { BULL_OFF, choiceLabel, compactTurns, dartSlot, frame, isGone, isValidTurnEvent, nextUp, normalizeByDefs, replayTurns, seeded, turnHappenings, walk } from './turns.ts';

export interface CricketOptions {
  mode: 'standard' | 'cutthroat';
  bullOff: BullOff;
  sectors: 'classic' | 'random';
}

export const CRICKET_SECTORS = [20, 19, 18, 17, 16, 15, 25];

/** The sectors in grid order: 15–20, or six numbers drawn from the match's logged seed, descending; the bull is always last. */
export const cricketSectors = (o: CricketOptions, seed = 0) =>
  o.sectors === 'random' ? [...drawNumbers(6, seeded(seed)).sort((a, b) => b - a), 25] : CRICKET_SECTORS;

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
  winners: number[];
}

function play(t: Turns, players: number, o: CricketOptions): State {
  const sectors = cricketSectors(o, t.seed);
  const marks = Array.from({ length: players }, () => sectors.map(() => 0));
  const points = Array(players).fill(0), darts = Array(players).fill(0), scoredMarks = Array(players).fill(0);
  const bestVisit: (number | undefined)[] = Array(players).fill(undefined);
  const goods: boolean[][] = [], visitMarksAll: number[] = [];
  const closedAll = (p: number) => marks[p].every(m => m >= 3);
  // A removed player's marks and points stay as they were and no longer count against anyone (docs/UI.md#wycofanie-gracza).
  let vi = 0;
  const inPlay = (p: number) => !isGone(t, p, vi);
  const others = (p: number) => points.filter((_, i) => i !== p && inPlay(i));
  const wins = (p: number) => inPlay(p) && closedAll(p) && (players === 1
    || (o.mode === 'standard' ? points[p] >= Math.max(...others(p)) : points[p] <= Math.min(...others(p))));
  const fx: Happening[] = [];
  let winner: number | null = null, left = 3;

  for (const v of t.visits) {
    const p = v.player;
    let visitMarks = 0;
    const freshTrebles = new Set<number>();
    const w = walk(v, (d, di) => {
      if (winner !== null) return { good: false, end: true };
      const k = sectors.indexOf(d.n);
      if (k < 0) return { good: false };
      const add = Math.min(3 - marks[p][k], d.m);
      marks[p][k] += add;
      const extra = d.m - add;
      const open = [...Array(players).keys()].filter(r => r !== p && inPlay(r) && marks[r][k] < 3);
      const scores = extra > 0 && open.length > 0;
      if (scores) {
        if (o.mode === 'standard') points[p] += extra * d.n;
        else for (const r of open) points[r] += extra * d.n;
      }
      scoredMarks[p] += add + (scores ? extra : 0);
      visitMarks += add + (scores ? extra : 0);
      if (add === 3) freshTrebles.add(d.n);
      if (add > 0 && marks[p][k] === 3) fx.push({ slot: dartSlot(vi, di, 'closed'), fact: { kind: 'game', event: 'sectorClosed' } });
      // Cut-throat points land on rivals, so anyone may be the one who now wins.
      winner = wins(p) ? p : [...Array(players).keys()].find(wins) ?? null;
      return { good: add > 0 || scores, end: winner !== null };
    });
    goods.push(w.good);
    visitMarksAll.push(visitMarks);
    bestVisit[p] = Math.max(bestVisit[p] ?? visitMarks, visitMarks);
    darts[p] += w.used;
    left = w.dartsLeft;
    // White Horse: three trebles on three different numbers, each one fresh.
    if (w.complete && visitMarks >= 5) {
      fx.push({ slot: `V${vi + 1}:marks`, fact: { kind: 'game', event: 'marks', marks: Math.min(visitMarks, 9), whiteHorse: freshTrebles.size === 3 } });
    }
    vi++;
  }
  if (winner !== null) fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });
  const last = t.visits.at(-1);
  const over = winner !== null;
  const current = last && !last.closed ? last.player : nextUp(t);
  return { over, current, dartsLeft: over ? 0 : last && !last.closed ? left : 3, goods, fx, marks, points, darts, scoredMarks, visitMarks: visitMarksAll, bestVisit, winners: over ? [winner!] : [] };
}

export interface CricketView extends MiniView {
  /** The sectors in grid order, bull last. */
  sectors: number[];
  marks: number[][];
  points: number[];
  /** Per sector: closed by every player. */
  dead: boolean[];
  solo: boolean;
  /** Marks of the visit on screen, the headline of the turn card. */
  visitMarks: number;
}

const mpr = (marks: number, darts: number) => (darts ? (marks / darts) * 3 : 0);

function view(events: TurnEvent[], players: number, o: CricketOptions): CricketView {
  const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
  const s = play(t, players, o);
  const f = frame(t, s);
  const solo = players === 1;
  const p = f.current;
  const w = s.winners[0];
  return {
    ...f,
    winners: s.winners,
    hero: solo
      ? { big: String(s.darts[p]), caption: tl('Darts'), note: `MPR ${mpr(s.scoredMarks[p], s.darts[p]).toFixed(2)}` }
      : { big: String(s.points[p]), caption: tl('Points'), note: `MPR ${mpr(s.scoredMarks[p], s.darts[p]).toFixed(2)}` },
    rows: s.points.map((pts, i) => ({ value: solo ? String(s.darts[i]) : String(pts), meta: `MPR ${mpr(s.scoredMarks[i], s.darts[i]).toFixed(2)}`, out: false })),
    result: w === undefined ? '' : solo ? tn(s.darts[w], 'Closed in {n} dart', 'Closed in {n} darts') : `${tn(s.points[w], '{n} point', '{n} points')} · MPR ${mpr(s.scoredMarks[w], s.darts[w]).toFixed(2)}`,
    scores: s.darts.map(d => (solo && s.winners.length ? d : null)),
    stats: s.darts.map((d, i) => ({
      darts: d, marks: s.scoredMarks[i], points: s.points[i], closed: s.marks[i].filter(m => m >= 3).length,
      ...(s.bestVisit[i] === undefined ? {} : { bestVisit: s.bestVisit[i] }),
    })),
    sectors: cricketSectors(o, t.seed),
    marks: s.marks,
    points: s.points,
    dead: s.marks[0].map((_, k) => s.marks.every((m, i) => m[k] >= 3 || f.removed[i])),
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
  normalizeOptions: input => normalizeByDefs(OPTIONS, DEFAULTS, input),
  describe: (o, players) => `Cricket · ${players === 1 ? 'Solo' : tr(choiceLabel(OPTIONS, o, 'mode'))}${o.sectors === 'random' ? ` · ${tl('Random|sectors')}` : ''}`,
  view,
  compact: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
    const s = play(t, players, o);
    return compactTurns(t, s, players, s.winners[0] ?? null);
  },
  happenings: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
    return turnHappenings(t, play(t, players, o));
  },
  isValidEvent: isValidTurnEvent,
};
