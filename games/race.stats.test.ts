// Stats v3 keys of Around the Clock and Full Board: finish, bestStreak and the co-op team numbers.
import { describe, expect, it } from 'vitest';
import { parseDart } from './darts.ts';
import { atc, fullBoard } from './race.ts';
import type { TurnEvent } from './turns.ts';

let clock = 0;
const d = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const end: TurnEvent = { t: 'end' };
const remove = (player: number): TurnEvent => ({ t: 'remove', player, scope: 'match' });
/** One visit per row, each closed with Takeout. */
const rows = (...r: string[][]): TurnEvent[] => r.flatMap(x => [...x.map(d), next]);
const miss = ['M', 'M', 'M'];
/** 1 to 20 and the bull, a visit of three each: 21 darts in Order 1-20 without skips. */
const clock21 = [
  ['S1', 'S2', 'S3'], ['S4', 'S5', 'S6'], ['S7', 'S8', 'S9'], ['S10', 'S11', 'S12'],
  ['S13', 'S14', 'S15'], ['S16', 'S17', 'S18'], ['S19', 'S20', 'Bull'],
];

const o = { ...atc.defaults, skips: false };
const solo = (log: TurnEvent[]) => atc.view(log, 1, o);
const two = (log: TurnEvent[], opts = o) => atc.view(log, 2, opts);

describe('around the clock: bestStreak', () => {
  it('is the longest run of consecutive counted darts, across visits', () => {
    // 1, 2, miss, then 3, 4, 5, miss, 6: the run of three wins.
    expect(solo(rows(['S1', 'S2', 'M'], ['S3', 'S4', 'S5'], ['M', 'S6'])).stats[0]).toEqual({ darts: 9, hits: 6, bestStreak: 3 });
  });

  it('leaves the key out when nothing counted', () => {
    expect(solo(rows(miss, ['S5', 'S6', 'M'])).stats[0]).toEqual({ darts: 6, hits: 0 });
  });

  it('is kept per player', () => {
    const v = two(rows(['S1', 'S2', 'S3'], miss, ['S4', 'M', 'S5'], ['S1', 'S2', 'M']));
    expect(v.stats[0]).toMatchObject({ hits: 5, bestStreak: 4 });
    expect(v.stats[1]).toMatchObject({ hits: 2, bestStreak: 2 });
  });

  it('breaks on the misses a closed visit is filled with', () => {
    // Takeout after one dart adds two misses, so the next visit starts a new run.
    expect(solo([d('S1'), next, ...rows(['S2', 'S3'])]).stats[0]).toMatchObject({ bestStreak: 2 });
    expect(solo([d('S1'), next, d('S2'), next, d('S3'), d('S4'), d('S5'), next]).stats[0]).toMatchObject({ bestStreak: 3 });
  });

  it('counts what was played when End match comes mid-game, with no finish', () => {
    expect(solo([...rows(['S1', 'S2', 'S3']), d('S4'), end]).stats[0]).toEqual({ darts: 4, hits: 4, bestStreak: 4 });
  });

  it('treats a dart that clears nothing new as a break in Full Board', () => {
    // S1 again clears nothing.
    expect(fullBoard.view(rows(['S1', 'S1', 'S2']), 1, fullBoard.defaults).stats[0]).toEqual({ darts: 3, hits: 2, bestStreak: 1 });
  });
});

describe('around the clock: finish', () => {
  it('is the darts the player threw to complete the game', () => {
    const v = solo(rows(...clock21));
    expect(v.phase).toBe('matchWon');
    expect(v.stats[0]).toEqual({ darts: 21, hits: 21, finish: 21, bestStreak: 21 });
  });

  it('counts the misses on the way', () => {
    const v = solo(rows(['M', 'S1', 'S2'], ['S3', 'S4', 'S5'], ['S6', 'S7', 'S8'], ['S9', 'S10', 'S11'], ['S12', 'S13', 'S14'], ['S15', 'S16', 'S17'], ['S18', 'S19', 'S20'], ['Bull']));
    expect(v.stats[0]).toMatchObject({ finish: 22, bestStreak: 21 });
  });

  it('does not exist for a game not completed', () => {
    expect(solo(rows(...clock21.slice(0, 6), ['S19', 'S20'])).stats[0]).not.toHaveProperty('finish');
  });

  it('is missing for the player who had not finished when the round was played out', () => {
    const v = two(rows(clock21[0], miss, clock21[1], miss, clock21[2], miss, clock21[3], miss, clock21[4], miss, clock21[5], miss, clock21[6], miss));
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([0]);
    expect(v.stats[0]).toMatchObject({ finish: 21 });
    expect(v.stats[1]).toEqual({ darts: 21, hits: 0 });
  });

  it('is kept by each player who finishes in the same round', () => {
    const v = two(rows(...clock21.flatMap(r => [r, r])));
    expect(v.winners).toEqual([0, 1]);
    expect(v.stats.map(s => s.finish)).toEqual([21, 21]);
  });

  it('is not written for a player removed from the match', () => {
    const v = two([remove(1), ...rows(...clock21)]);
    expect(v.phase).toBe('matchWon');
    expect(v.stats[0]).toMatchObject({ finish: 21 });
    expect(v.stats[1]).toEqual({ darts: 0, hits: 0 });
  });

  it('counts the sectors of Full Board: a repeat of a cleared one is a wasted dart', () => {
    const board = [['S1', 'S1', 'S2'], ['S3', 'S4', 'S5'], ['S6', 'S7', 'S8'], ['S9', 'S10', 'S11'], ['S12', 'S13', 'S14'], ['S15', 'S16', 'S17'], ['S18', 'S19', 'S20'], ['Bull']];
    const v = fullBoard.view(rows(...board), 1, fullBoard.defaults);
    expect(v.phase).toBe('matchWon');
    expect(v.stats[0]).toEqual({ darts: 22, hits: 21, finish: 22, bestStreak: 20 });
  });
});

describe('around the clock: co-op', () => {
  const coop = { ...o, coop: true };

  it('has no team on a normal game', () => {
    expect(solo(rows(['S1'])).team).toBeUndefined();
    expect(two(rows(['S1'])).team).toBeUndefined();
  });

  it('keeps each player their own numbers and adds the lineup’s', () => {
    const v = two(rows(['M', 'S1', 'S2'], ['S3', 'S4', 'M']), coop);
    expect(v.stats).toEqual([{ darts: 3, hits: 2, bestStreak: 2 }, { darts: 3, hits: 2, bestStreak: 2 }]);
    // The run goes over the players: 1, 2, 3, 4 after a miss.
    expect(v.team).toEqual({ darts: 6, hits: 4, bestStreak: 4 });
  });

  it('writes finish only on the team, with the team’s darts', () => {
    const v = two(rows(...clock21), coop);
    expect(v.phase).toBe('matchWon');
    expect(v.team).toEqual({ darts: 21, hits: 21, finish: 21, bestStreak: 21 });
    expect(v.stats[0]).toEqual({ darts: 12, hits: 12, bestStreak: 12 });
    expect(v.stats[1]).toEqual({ darts: 9, hits: 9, bestStreak: 9 });
  });

  it('counts the misses of both players in the team’s finish', () => {
    const v = two(rows(['S1', 'M', 'M'], ['S2', 'S3', 'M'], ['S4', 'S5', 'S6'], ['S7', 'S8', 'S9'], ['S10', 'S11', 'S12'], ['S13', 'S14', 'S15'], ['S16', 'S17', 'S18'], ['S19', 'S20', 'Bull']), coop);
    expect(v.team).toMatchObject({ darts: 24, hits: 21, finish: 24, bestStreak: 18 });
    expect(v.stats[0].finish).toBeUndefined();
    expect(v.stats[1].finish).toBeUndefined();
  });

  it('has no finish while the team has not finished', () => {
    expect(two([...rows(['S1', 'S2', 'S3']), d('S4')], coop).team).toEqual({ darts: 4, hits: 4, bestStreak: 4 });
  });

  it('has no bestStreak before anything counted', () => {
    expect(two(rows(miss), coop).team).toEqual({ darts: 3, hits: 0 });
  });

  it('counts what was played on End match', () => {
    expect(two([...rows(['S1', 'S2', 'S3']), end], coop).team).toEqual({ darts: 3, hits: 3, bestStreak: 3 });
  });

  it('is not a team game for one player', () => {
    expect(atc.view(rows(['S1']), 1, coop).team).toBeUndefined();
  });

  it('works in Full Board too', () => {
    const v = fullBoard.view(rows(['S1', 'S1', 'S2'], ['S3', 'S3', 'S4']), 2, { ...fullBoard.defaults, coop: true });
    expect(v.team).toEqual({ darts: 6, hits: 4, bestStreak: 2 });
    expect(v.stats).toEqual([{ darts: 3, hits: 2, bestStreak: 1 }, { darts: 3, hits: 2, bestStreak: 1 }]);
  });
});
