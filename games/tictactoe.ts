// Tic-Tac-Toe: two teams, X and O, take squares of a 3×3 grid of board numbers; a line of three wins the game (docs/GRY.md#tic-tac-toe). Pure, no I/O.
import type { Happening } from './effects.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns, Verdict } from './turns.ts';
import { m, t as tl, tn } from './i18n.ts';
import { matchTeams } from './teams.ts';
import { BULL_OFF, compactTurns, dartSlot, frame, isGone, isValidTurnEvent, nextUp, normalizeByDefs, replayTurns, seeded, turnHappenings, walk } from './turns.ts';

export interface TicTacToeOptions {
  firstTo: number;
  bullOff: BullOff;
}

export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

const pick = <T>(rnd: () => number, xs: T[]) => xs[Math.floor(rnd() * xs.length)];

/** A grid for one game: 9 different numbers 1–20, row by row. */
export function drawGrid(rnd: () => number): number[] {
  const left = Array.from({ length: 20 }, (_, i) => i + 1);
  return Array.from({ length: 9 }, () => left.splice(Math.floor(rnd() * left.length), 1)[0]);
}

/** X and O by throwing order (1st, 3rd, 5th player are X); two players are their own sides. */
const tttTeams = (players: number) => matchTeams('tictactoe', null, players);

/** What a dart did: took a free square, stole a rival's, nothing (`none`), or hit a number off the grid. */
export interface Mark {
  kind: 'take' | 'steal' | 'none' | 'off';
  cell?: number;
  luck?: true;
}

type Side = 0 | 1;

interface State extends Turn {
  grid: number[];
  owner: (Side | null)[];
  points: number[];
  game: number;
  winners: number[];
  /** Per visit, what each dart did. */
  marks: Mark[][];
  /** The visit on screen won a game (not the match) or drew one: its grid stays until the takeout. */
  gameEnd: 'won' | 'draw' | null;
  squares: number[];
  steals: number[];
  darts: number[];
}

function play(t: Turns, players: number, o: TicTacToeOptions): State {
  // One generator for the replay: each game's grid when it starts, the misses' and bulls' squares in order.
  const rnd = seeded(t.seed);
  const S = t.sides;
  let grid = drawGrid(rnd);
  let owner: (Side | null)[] = Array(9).fill(null);
  const points = [0, 0], squares = Array(players).fill(0), steals = Array(players).fill(0), darts = Array(players).fill(0);
  const goods: boolean[][] = [], marks: Mark[][] = [], fx: Happening[] = [];
  let over = false, winner: number | null = null, left = 3, game = 0, ended = -1;
  let held: { grid: number[]; owner: (Side | null)[] } | null = null, end: State['gameEnd'] = null;

  for (const [vi, v] of t.visits.entries()) {
    const p = v.player, side = S.sideOf[p] as Side, rival = (1 - side) as Side;
    const thrown = v.darts.length - v.filled;
    const mine: Mark[] = [];
    let result: State['gameEnd'] = null;
    const w = walk(v, (d, di) => {
      if (over) return { good: false, end: true };
      if (di >= thrown) return { good: false };
      const free = owner.flatMap((x, k) => (x === null ? [k] : []));
      const theirs = owner.flatMap((x, k) => (x === rival ? [k] : []));
      let mark: Mark;
      if (d.n === 0) mark = { kind: 'take', cell: pick(rnd, free), luck: true };
      else if (d.n === 25) mark = theirs.length ? { kind: 'steal', cell: pick(rnd, theirs) } : { kind: 'take', cell: pick(rnd, free) };
      else {
        const k = grid.indexOf(d.n);
        mark = k < 0 ? { kind: 'off' } : owner[k] === null ? { kind: 'take', cell: k } : owner[k] === rival && d.m >= 2 ? { kind: 'steal', cell: k } : { kind: 'none', cell: k };
      }
      mine.push(mark);
      if (mark.kind !== 'take' && mark.kind !== 'steal') return { good: false };
      owner[mark.cell!] = side;
      if (mark.kind === 'steal') {
        steals[p]++;
        fx.push({ slot: dartSlot(vi, di, 'stolen'), fact: { kind: 'game', event: 'stolen' } });
      } else squares[p]++;
      const line = LINES.some(l => l.every(k => owner[k] === side));
      if (!line && owner.some(x => x === null)) return { good: true };
      result = line ? 'won' : 'draw';
      return { good: true, end: true };
    });
    goods.push(w.good);
    marks.push(mine);
    darts[p] += Math.min(w.used, thrown);
    left = w.dartsLeft;
    if (!result) continue;
    end = result;
    if (result === 'won') {
      points[side]++;
      fx.push({ slot: `G${game + 1}:won`, fact: { kind: 'checkout' } });
      if (points[side] >= o.firstTo) {
        over = true;
        winner = side;
        continue;
      }
    }
    held = { grid, owner };
    grid = drawGrid(rnd);
    owner = Array(9).fill(null);
    game++;
    ended = vi;
    fx.push({ slot: `G${game + 1}:start`, fact: { kind: 'legStart' } });
  }
  // End match with Save: the team with more points; a tie wins nobody.
  if (!over && t.ended) {
    over = true;
    winner = points[0] === points[1] ? null : points[0] > points[1] ? 0 : 1;
  }
  if (over && winner !== null) fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });

  const last = t.visits.at(-1);
  const open = last && !last.closed ? last : null;
  const justEnded = ended >= 0 && ended === t.visits.length - 1;
  // Game k is started by the team that did not start game k − 1, whoever won it.
  const starter = t.order ? t.order[game % 2] : 0;
  const current = open ? open.player : over && last ? last.player : justEnded ? nextUp(t, q => S.sideOf[q] !== starter) : nextUp(t);
  // A game won or drawn keeps its grid on screen until the takeout; a match over shows the grid it ended on.
  const shown = !over && justEnded && !!open && !!held;
  return {
    over, current, dartsLeft: over ? 0 : open ? left : 3, goods, fx,
    grid: shown ? held!.grid : grid, owner: shown ? held!.owner : owner,
    points, game: shown ? game : game + 1, winners: winner === null ? [] : [winner], marks,
    gameEnd: justEnded && !!open ? end : null, squares, steals, darts,
  };
}

export interface TicTacToeView extends MiniView {
  grid: number[];
  /** Per square: X (0), O (1) or free (null). */
  owner: (0 | 1 | null)[];
  /** Points (games won) per team. */
  points: number[];
  /** The same per player: what his team won. */
  playerPoints: number[];
  game: number;
  /** What the darts of the visit on screen did. */
  marks: Mark[];
  /** Squares stolen in the visit on screen, marked until it ends. */
  stolen: number[];
}

export const SIDE_MARK = ['X', 'O'];

const verdictOf = (s: State, marks: Mark[]): Verdict | null =>
  s.gameEnd === 'won' ? { text: tl('Game won'), tone: 'good' }
  : s.gameEnd === 'draw' ? { text: tl('Draw|tictactoe'), tone: 'bad' }
  : marks.some(x => x.kind === 'steal') ? { text: tl('Stolen!'), tone: 'good' }
  : null;

function view(events: TurnEvent[], players: number, o: TicTacToeOptions): TicTacToeView {
  const t = replayTurns(events, players, o.bullOff, x => play(x, players, o), tttTeams(players));
  const s = play(t, players, o);
  const f = frame(t, s);
  const S = t.sides;
  const marks = f.visit.darts.length ? s.marks.at(-1) ?? [] : [];
  const owned = (side: number) => s.owner.filter(x => x === side).length;
  const sq = (side: number) => tn(owned(side), '{n} square', '{n} squares');
  const inGame = (side: number) => S.members[side].some(q => !isGone(t, q));
  // A tie shares the place (docs/STATYSTYKI.md).
  const places = s.points.map((x, side) => 1 + s.points.filter((y, r) => r !== side && inGame(r) && y > x).length);
  const p = f.current;
  return {
    ...f,
    visit: { ...f.visit, verdict: f.visit.verdict ?? (f.visit.dartsLeft === 0 ? verdictOf(s, marks) : null) },
    winners: s.winners,
    hero: { big: String(owned(p)), caption: `${SIDE_MARK[p]} · ${tl('Squares')}`, note: `${tl('Game {n}', { n: s.game })} · ${tl('First to {n}', { n: o.firstTo })}` },
    rows: s.points.map((x, side) => ({ value: String(x), meta: `${SIDE_MARK[side]} · ${sq(side)}`, out: false })),
    result: s.over && s.winners.length ? tl('Points {scores}', { scores: [...s.points].sort((a, b) => b - a).join('–') }) : '',
    scores: s.points.map(() => null),
    stats: s.darts.map((dd, i) => ({ squares: s.squares[i], steals: s.steals[i], darts: dd, ...(!isGone(t, i) && { place: places[S.sideOf[i]] }) })),
    grid: s.grid,
    owner: s.owner,
    points: s.points,
    playerPoints: S.sideOf.map(side => s.points[side]),
    game: s.game,
    marks,
    stolen: marks.flatMap(x => (x.kind === 'steal' ? [x.cell!] : [])),
  };
}

const OPTIONS: OptionDef<TicTacToeOptions>[] = [
  {
    key: 'firstTo',
    label: m('First to'),
    info: m('Games a team needs to win the match. Every game has a new grid.'),
    choices: [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']],
  },
  BULL_OFF as OptionDef<TicTacToeOptions>,
];

const DEFAULTS: TicTacToeOptions = { firstTo: 3, bullOff: 'off' };

export const tictactoe: GameModule<TicTacToeOptions, TicTacToeView> = {
  id: 'tictactoe',
  name: 'Tic-Tac-Toe',
  blurb: m('Two teams, X and O. Hit the grid\'s numbers to get three in a row.'),
  group: 'party',
  minPlayers: 2,
  maxPlayers: 8,
  defaults: DEFAULTS,
  options: OPTIONS,
  howTo: {
    goal: m('Get three squares in a row before the other team. Players split into X and O by throwing order.'),
    turn: m('Teams take turns, three darts each, the team\'s players one after another.'),
    counts: m('Each square shows a board number. Hit a free square\'s number in any ring to take it. A double or treble on a rival square steals it. A miss takes a random free square; a bull steals a random rival square (or takes a free one). Numbers off the grid do nothing.'),
    win: m('A line of three wins the game at once. A full grid without a line is a draw and a new game. The first team to the set number of games wins the match.'),
  },
  points: { of: v => v.playerPoints, show: () => true },
  normalizeOptions: input => normalizeByDefs(OPTIONS, DEFAULTS, input),
  describe: o => `Tic-Tac-Toe · ${tl('First to {n}', { n: o.firstTo })}`,
  view,
  compact: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o), tttTeams(players));
    const s = play(t, players, o);
    return compactTurns(t, s, players, s.winners.length ? t.sides.members[s.winners[0]][0] : null);
  },
  happenings: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o), tttTeams(players));
    return turnHappenings(t, play(t, players, o));
  },
  isValidEvent: isValidTurnEvent,
};
