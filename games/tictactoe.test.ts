import { describe, expect, it } from 'vitest';
import { parseDart } from './darts.ts';
import type { TurnEvent } from './turns.ts';
import { removeBlock, seeded } from './turns.ts';
import { LINES, drawGrid, tictactoe } from './tictactoe.ts';

let clock = 0;
const d = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const seed: TurnEvent = { t: 'seed', seed: 11 };
const o = { ...tictactoe.defaults, firstTo: 3 };
const play = (players: number, ...log: TurnEvent[]) => tictactoe.view([seed, ...log], players, o);
const at = (players: number, opts: typeof o, ...log: TurnEvent[]) => tictactoe.view([seed, ...log], players, opts);
/** The number on cell `k` of the grid on screen, as a dart with ring `r` (S, D or T). */
const cell = (v: { grid: number[] }, k: number, r = 'S') => d(`${r}${v.grid[k]}`);
const offGrid = (v: { grid: number[] }) => d(`S${[...Array(20).keys()].map(i => i + 1).find(n => !v.grid.includes(n))}`);

describe('tic-tac-toe grid', () => {
  it('draws 9 different numbers 1–20, the same for a seed', () => {
    for (let s = 1; s <= 200; s++) {
      const g = drawGrid(seeded(s));
      expect(g).toHaveLength(9);
      expect(new Set(g).size).toBe(9);
      expect(g.every(n => Number.isInteger(n) && n >= 1 && n <= 20)).toBe(true);
    }
    expect(drawGrid(seeded(5))).toEqual(drawGrid(seeded(5)));
    expect(LINES).toHaveLength(8);
  });
});

describe('tic-tac-toe darts', () => {
  const v0 = play(2);

  it('takes a free square with any ring, and a number off the grid does nothing', () => {
    const v = play(2, cell(v0, 4, 'T'), offGrid(v0));
    expect(v.owner[4]).toBe(0);
    expect(v.owner.filter(x => x !== null)).toHaveLength(1);
    expect(v.marks.map(x => x.kind)).toEqual(['take', 'off']);
    expect(v.visit.good).toEqual([true, false]);
  });

  it('steals a rival square with a double or treble only; a single there or on an own square does nothing', () => {
    const v = play(2, cell(v0, 0), offGrid(v0), offGrid(v0), next, cell(v0, 0), cell(v0, 0, 'D'), cell(v0, 0, 'T'));
    expect(v.owner[0]).toBe(1);
    expect(v.marks.map(x => x.kind)).toEqual(['none', 'steal', 'none']);
    expect(v.stolen).toEqual([0]);
    expect(tictactoe.happenings([seed, cell(v0, 0), next, cell(v0, 0, 'D')], 2, o)).toContainEqual({ slot: 'V2D1:stolen', fact: { kind: 'game', event: 'stolen' } });
  });

  it('gives a miss a random free square, the same after undo and a fix', () => {
    const v = play(2, d('MISS'));
    const k = v.owner.indexOf(0);
    expect(k).toBeGreaterThanOrEqual(0);
    expect(v.marks[0]).toMatchObject({ kind: 'take', cell: k, luck: true });
    expect(play(2, d('S1'), { t: 'undo' }, d('MISS')).owner).toEqual(v.owner);
    expect(play(2, cell(v0, 0), { t: 'fix', index: 0, dart: parseDart('MISS')! }).owner).toEqual(v.owner);
  });

  it('gives misses filled in at the takeout nothing', () => {
    const v = play(2, cell(v0, 0), next);
    expect(v.owner.filter(x => x !== null)).toHaveLength(1);
    expect(v.stats[0].darts).toBe(1);
  });

  it('lets a bull steal a random rival square, or take a free one when the rival has none', () => {
    const first = play(2, d('25'));
    expect(first.owner.filter(x => x === 0)).toHaveLength(1);
    expect(first.marks[0].kind).toBe('take');
    const v = play(2, cell(v0, 0), cell(v0, 1), offGrid(v0), next, d('Bull'));
    expect(v.owner.filter(x => x === 1)).toHaveLength(1);
    expect(v.owner.filter(x => x === 0)).toHaveLength(1);
    expect(v.marks[0].kind).toBe('steal');
    expect([0, 1]).toContain(v.marks[0].cell);
  });
});

describe('tic-tac-toe games', () => {
  const v0 = play(2);
  // X: 0 1 5 6 8, O: 2 3 4 7, no line: a full grid.
  const drawn = [cell(v0, 0), cell(v0, 1), cell(v0, 5), next, cell(v0, 2), cell(v0, 3), cell(v0, 4), next, cell(v0, 6), cell(v0, 8), offGrid(v0), next, cell(v0, 7)];

  it('wins a game at once with a line, mid-visit, and the other team starts the next game on a new grid', () => {
    const v = play(2, cell(v0, 0), cell(v0, 1), cell(v0, 2));
    expect(v.points).toEqual([1, 0]);
    // The won grid stays on screen until the takeout.
    expect(v.game).toBe(1);
    expect(v.owner.slice(0, 3)).toEqual([0, 0, 0]);
    expect(v.visit.dartsLeft).toBe(0);
    expect(v.visit.verdict?.text).toBe('Game won');
    const after = play(2, cell(v0, 0), cell(v0, 1), cell(v0, 2), next);
    expect(after.owner.every(x => x === null)).toBe(true);
    expect(after.grid).not.toEqual(v0.grid);
    expect(after.game).toBe(2);
    expect(after.current).toBe(1);
  });

  it('lets the team that did not start the last game start the next one, whoever won it', () => {
    // O wins game 1 (X started); game 2 is started by O.
    const log = [offGrid(v0), offGrid(v0), offGrid(v0), next, cell(v0, 3), cell(v0, 4), cell(v0, 5), next];
    expect(play(2, ...log).current).toBe(1);
  });

  it('counts a full grid without a line as a draw: no point, a new game', () => {
    const v = play(2, ...drawn, next);
    expect(v.points).toEqual([0, 0]);
    expect(v.game).toBe(2);
    expect(v.owner.every(x => x === null)).toBe(true);
  });

  it('wins the match on reaching First to, for every player of the team', () => {
    const v = at(4, { ...o, firstTo: 1 }, cell(v0, 0), cell(v0, 1), cell(v0, 2));
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([0]);
    expect(v.playerPoints).toEqual([1, 0, 1, 0]);
    expect(tictactoe.points!.of(v)).toEqual([1, 0, 1, 0]);
    expect(v.stats.map(s => s.place)).toEqual([1, 2, 1, 2]);
    expect(tictactoe.happenings([seed, cell(v0, 0), cell(v0, 1), cell(v0, 2)], 4, { ...o, firstTo: 1 }).at(-1)).toEqual({ slot: 'match:won', fact: { kind: 'matchWon' } });
  });

  it('ends a saved match with the team with more points winning, a tie with nobody', () => {
    const one = [cell(v0, 0), cell(v0, 1), cell(v0, 2), next];
    expect(play(2, ...one, { t: 'end' }).winners).toEqual([0]);
    expect(play(2, { t: 'end' }).winners).toEqual([]);
  });
});

describe('tic-tac-toe teams', () => {
  it('splits players by throwing order into X and O, X1 O1 X2 O2', () => {
    const v0 = play(4);
    expect(v0.teams).toEqual([[0, 2], [1, 3]]);
    const throwers = [0, 1, 2, 3, 4].map(k => play(4, ...Array.from({ length: k }, () => [d('S1'), next]).flat()).thrower);
    expect(throwers).toEqual([0, 1, 2, 3, 0]);
    expect(play(3).teams).toEqual([[0, 2], [1]]);
    expect(play(2).teams ?? null).toBeNull();
  });

  it('counts squares and steals for the player who threw them', () => {
    const v0 = play(4);
    const v = play(4, cell(v0, 0), next, cell(v0, 0, 'D'), cell(v0, 1), next);
    expect(v.stats.map(s => [s.squares, s.steals])).toEqual([[1, 0], [1, 1], [0, 0], [0, 0]]);
  });

  it('plays on without a removed player, and keeps the last player of a team in', () => {
    const rm: TurnEvent = { t: 'remove', player: 1, scope: 'match' };
    const v = play(4, d('S1'), next, rm, d('S1'), next);
    expect(v.thrower).toBe(2);
    expect(play(4, d('S1'), next, rm).thrower).toBe(3);
    expect(removeBlock('tictactoe', play(4), 1, 'match')).toBeNull();
    expect(removeBlock('tictactoe', play(3), 1, 'match')).toBe('Fewer than two teams would be left: use End match');
    expect(removeBlock('tictactoe', play(2), 1, 'match')).toBe('Fewer than two players would be left: use End match');
  });

  it('describes itself', () => {
    expect(tictactoe.describe(o, 2)).toBe('Tic-Tac-Toe · First to 3');
    expect(tictactoe.group).toBe('party');
    expect(tictactoe.minPlayers).toBe(2);
    expect(tictactoe.maxPlayers).toBe(8);
  });
});
