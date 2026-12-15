// Snakes and Ladders: every dart moves the pawn, ladders up, snakes down, exactly 100 wins (docs/GRY.md#snakes-and-ladders). Pure, no I/O.
import type { Dart } from './darts.ts';
import type { Happening } from './effects.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns, Verdict } from './turns.ts';
import { m, t as tl } from './i18n.ts';
import { BULL_OFF, compactTurns, dartSlot, frame, isGone, isValidTurnEvent, nextUp, normalizeByDefs, replayTurns, seeded, turnHappenings, walk } from './turns.ts';

export interface SnakesOptions {
  bullOff: BullOff;
}

/** `[from, to]` cells: a ladder goes up, a snake down. */
export interface Board {
  ladders: [number, number][];
  snakes: [number, number][];
}

export const FINISH = 100;
const COUNT = 7;
const MIN_LEN = 8;
/** Rows a ladder or snake spans at most, and columns it leans by: short and upright reads from the oche. */
const MAX_ROWS = 4;
const MAX_COLS = 3;
/** A ladder or snake may cross one other, and a board has this many crossings at most. */
const MAX_CROSSINGS = 4;

const int = (rnd: () => number, lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));

/** Column and row of a cell, 0-based from the bottom left, the rows snaking as on the screen. */
const colRow = (n: number): [number, number] => {
  const i = n - 1, row = Math.floor(i / 10);
  return [row % 2 ? 9 - (i % 10) : i % 10, row];
};

type P = [number, number];
const side = (a: P, b: P, c: P) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
/** Distance from point `c` to segment `ab`, in cells. */
function dist(a: P, b: P, c: P): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const k = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(a[0] + k * dx - c[0], a[1] + k * dy - c[1]);
}
const crosses = ([a1, z1]: [number, number], [a2, z2]: [number, number]) => {
  const [p, q, r, s] = [colRow(a1), colRow(z1), colRow(a2), colRow(z2)];
  return side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0;
};
/** Does one ladder or snake run over the other's end (so the end looks like part of it)? */
function overEnd([a1, z1]: [number, number], [a2, z2]: [number, number]): boolean {
  const [p, q, r, s] = [colRow(a1), colRow(z1), colRow(a2), colRow(z2)];
  return dist(p, q, r) < 0.6 || dist(p, q, s) < 0.6 || dist(r, s, p) < 0.6 || dist(r, s, q) < 0.6;
}

/**
 * A board for one match (docs/GRY.md#snakes-and-ladders): 7 ladders and 7 snakes, each 8+ cells long, spanning 1–4 rows
 * and leaning 3 columns at most, each crossing one other at most (4 crossings a board, counted on the straight lines from
 * end to end; a drawn snake waves around its line), none running over another's end,
 * every end on its own cell (so no chains), nothing on 1 or 100, one snake head or more in 91–99.
 */
export function drawBoard(rnd: () => number): Board {
  for (;;) {
    const all: [number, number][] = [];
    const crossed = new Set<number>();
    const fits = (a: number, z: number) => {
      const [ca, ra] = colRow(a), [cz, rz] = colRow(z), rows = Math.abs(ra - rz);
      if (Math.abs(a - z) < MIN_LEN || rows > MAX_ROWS || Math.abs(ca - cz) > MAX_COLS) return false;
      if (!all.every(([x, y]) => x !== a && x !== z && y !== a && y !== z && !overEnd([x, y], [a, z]))) return false;
      const hit = all.flatMap((o, k) => (crosses(o, [a, z]) ? [k] : []));
      return hit.length <= 1 && hit.every(k => !crossed.has(k)) && crossed.size / 2 + hit.length <= MAX_CROSSINGS;
    };
    // ponytail: rejection sampling; 400 misses restart the board, which about one seed in 80,000 needs.
    const add = (pick: () => [number, number]) => {
      for (let miss = 0; miss < 400; miss++) {
        const [a, z] = pick();
        if (fits(a, z)) {
          all.forEach((o, k) => crosses(o, [a, z]) && crossed.add(k).add(all.length));
          return all.push([a, z]);
        }
      }
      return 0;
    };
    const ladder = (): [number, number] => {
      const a = int(rnd, 2, 89);
      return [a, a + int(rnd, MIN_LEN, Math.min(49, 99 - a))];
    };
    const snake = (lo: number) => (): [number, number] => {
      const a = int(rnd, lo, 99);
      return [a, a - int(rnd, MIN_LEN, Math.min(49, a - 2))];
    };
    if (!add(snake(91))) continue;
    let ok = true;
    for (let i = 1; i < COUNT && ok; i++) ok = !!add(snake(2 + MIN_LEN));
    for (let i = 0; i < COUNT && ok; i++) ok = !!add(ladder);
    if (!ok) continue;
    const sort = (xs: [number, number][]) => xs.sort((x, y) => x[0] - y[0]);
    return { snakes: sort(all.slice(0, COUNT)), ladders: sort(all.slice(COUNT)) };
  }
}

/** One dart's move. `luck`: the 1–6 a miss drew; `bull`: a bull's jump; `via` and `at`: the ladder or snake taken and its start. */
export interface Move {
  from: number;
  to: number;
  steps: number;
  luck?: number;
  bull?: true;
  bounce?: true;
  via?: 'ladder' | 'snake';
  at?: number;
}

interface State extends Turn {
  board: Board;
  pos: number[];
  ladders: number[];
  snakes: number[];
  darts: number[];
  /** Per visit, the moves of its darts. */
  visits: Move[][];
  /** Per player, his last move that took a ladder or a snake. */
  last: (Move | null)[];
  winners: number[];
  places: (number | null)[];
}

/** Cells a dart moves: the last digit of its number, 10 for 10 and 20; doubles and trebles do not multiply. */
export const stepsOf = (d: Dart) => d.n % 10 || 10;

function play(t: Turns, players: number): State {
  // One generator for the whole replay: the board first, then the misses in order, so undo and fixes give the same.
  const rnd = seeded(t.seed);
  const board = drawBoard(rnd);
  const up = new Map(board.ladders), down = new Map(board.snakes);
  const pos = Array(players).fill(0), ladders = Array(players).fill(0), snakes = Array(players).fill(0), darts = Array(players).fill(0);
  const last: (Move | null)[] = Array(players).fill(null);
  const goods: boolean[][] = [];
  const fx: Happening[] = [];
  const visits: Move[][] = [];
  let over = false, left = 3, winners: number[] = [];

  for (const [vi, v] of t.visits.entries()) {
    const p = v.player;
    const moves: Move[] = [];
    // Misses filled in when the visit was closed early were never thrown: no luck for them.
    const thrown = v.darts.length - v.filled;
    const w = walk(v, (d, di) => {
      if (over) return { good: false, end: true };
      if (di >= thrown) return { good: false };
      const from = pos[p];
      const move: Move = { from, to: from, steps: 0 };
      let cell: number;
      if (d.n === 25) {
        move.bull = true;
        const ladder = board.ladders.find(([a]) => a > from);
        if (ladder) {
          move.steps = ladder[0] - from;
          cell = ladder[0];
        } else {
          move.steps = 10;
          cell = from + 10;
        }
      } else {
        if (d.n === 0) move.luck = int(rnd, 1, 6);
        move.steps = move.luck ?? stepsOf(d);
        cell = from + move.steps;
      }
      if (cell > FINISH) {
        cell = 2 * FINISH - cell;
        move.bounce = true;
      }
      const to = up.get(cell) ?? down.get(cell);
      if (to !== undefined) {
        move.via = to > cell ? 'ladder' : 'snake';
        move.at = cell;
        (move.via === 'ladder' ? ladders : snakes)[p]++;
        fx.push({ slot: dartSlot(vi, di, move.via), fact: { kind: 'game', event: move.via } });
        last[p] = { ...move, to };
        cell = to;
      }
      move.to = cell;
      pos[p] = cell;
      moves.push(move);
      if (cell === FINISH) {
        over = true;
        winners = [p];
      }
      return { good: move.via !== 'snake', end: over };
    });
    goods.push(w.good);
    darts[p] += Math.min(w.used, thrown);
    visits.push(moves);
    left = w.dartsLeft;
  }
  const inGame = (i: number) => !isGone(t, i);
  // End match with Save: the furthest wins, ties share it, nobody before a single move.
  if (!over && t.ended) {
    over = true;
    const best = Math.max(...pos.filter((_, i) => inGame(i)));
    winners = best > 0 ? pos.flatMap((x, i) => (x === best && inGame(i) ? [i] : [])) : [];
  }
  if (over && winners.length) fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });
  const places = pos.map((x, i) => (inGame(i) ? 1 + pos.filter((y, j) => inGame(j) && y > x).length : null));

  const lastVisit = t.visits.at(-1);
  const open = lastVisit && !lastVisit.closed ? lastVisit : null;
  const current = open ? open.player : over && lastVisit ? lastVisit.player : nextUp(t);
  return { over, current, dartsLeft: over ? 0 : open ? left : 3, goods, fx, board, pos, ladders, snakes, darts, visits, last, winners, places };
}

export interface SnakesView extends MiniView {
  board: Board;
  pos: number[];
  /** The moves of the visit on screen, one per dart that moved. */
  moves: Move[];
  /** Per player, his last ladder or snake. */
  last: (Move | null)[];
}

export const moveNote = (x: Move) => (x.via === 'ladder' ? tl('Ladder! {a} → {b}', { a: x.at!, b: x.to }) : tl('Snake! {a} → {b}', { a: x.at!, b: x.to }));

/** The turn card's headline: the visit's last ladder or snake. */
function verdict(moves: Move[]): Verdict | null {
  const x = moves.findLast(mv => mv.via);
  return x ? { text: x.via === 'ladder' ? tl('Ladder!') : tl('Snake!'), tone: x.via === 'ladder' ? 'good' : 'bad' } : null;
}

function view(events: TurnEvent[], players: number, o: SnakesOptions): SnakesView {
  const t = replayTurns(events, players, o.bullOff, x => play(x, players));
  const s = play(t, players);
  const f = frame(t, s);
  const moves = f.visit.darts.length ? s.visits.at(-1) ?? [] : [];
  const p = f.current;
  const toGo = (i: number) => tl('{n} to go', { n: FINISH - s.pos[i] });
  const shown = moves.findLast(mv => mv.via);
  return {
    ...f,
    visit: { ...f.visit, verdict: f.visit.verdict ?? (f.visit.dartsLeft === 0 ? verdict(moves) : null) },
    winners: s.winners,
    hero: { big: String(s.pos[p]), caption: tl('Cell'), note: shown && f.visit.player === p ? moveNote(shown) : toGo(p) },
    rows: s.pos.map((x, i) => ({ value: String(x), meta: s.last[i] ? `${toGo(i)} · ${moveNote(s.last[i]!)}` : toGo(i), out: false })),
    result: s.winners.length === 1 && s.pos[s.winners[0]] === FINISH ? tl('Reached 100') : '',
    scores: s.pos.map(() => null),
    stats: s.pos.map((_, i) => ({ ladders: s.ladders[i], snakes: s.snakes[i], darts: s.darts[i], ...(s.places[i] !== null && { place: s.places[i]! }) })),
    board: s.board,
    pos: s.pos,
    moves,
    last: s.last,
  };
}

const OPTIONS: OptionDef<SnakesOptions>[] = [BULL_OFF as OptionDef<SnakesOptions>];
const DEFAULTS: SnakesOptions = { bullOff: 'off' };

export const snakes: GameModule<SnakesOptions, SnakesView> = {
  id: 'snakes',
  name: 'Snakes and Ladders',
  blurb: m('Every dart moves you on. Climb ladders, dodge snakes.'),
  group: 'party',
  minPlayers: 2,
  defaults: DEFAULTS,
  options: OPTIONS,
  howTo: {
    goal: m('Be the first to reach cell 100 on a board with ladders and snakes, drawn anew every match.'),
    turn: m('Three darts each, in turn. Every dart moves your pawn at once.'),
    counts: m('A dart moves you by the last digit of its number: 7 and 17 move 7, 10 and 20 move 10. Doubles and trebles do not multiply. A miss draws 1 to 6 cells at random. A bull takes you to the nearest ladder ahead and up it (10 cells when no ladder is ahead). Land on the foot of a ladder and you climb it; land on a snake\'s head and you slide down.'),
    win: m('Reach 100 exactly and you win at once, even mid-visit. Going past 100 bounces you back by the extra cells.'),
  },
  normalizeOptions: input => normalizeByDefs(OPTIONS, DEFAULTS, input),
  describe: () => 'Snakes and Ladders',
  view,
  compact: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players));
    const s = play(t, players);
    return compactTurns(t, s, players, s.winners.length === 1 ? s.winners[0] : null);
  },
  happenings: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players));
    return turnHappenings(t, play(t, players));
  },
  isValidEvent: isValidTurnEvent,
};
