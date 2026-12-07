// Higher or Lower's summary keys (docs/STATYSTYKI.md, Stats v3): best and place across all games of a match.
import { describe, expect, it } from 'vitest';
import { parseDart } from './darts.ts';
import { hol } from './hol.ts';
import type { TurnEvent } from './turns.ts';

let clock = 0;
const d = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const end: TurnEvent = { t: 'end' };
const remove = (player: number): TurnEvent => ({ t: 'remove', player, scope: 'match' });
const visit = (...s: string[]): TurnEvent[] => [...s.map(d), next];
const stats = (log: TurnEvent[], players: number, o: Partial<typeof hol.defaults> = {}) => hol.view(log, players, { ...hol.defaults, ...o }).stats;

const HIGH = ['S20', 'S20', 'S20'], LOW = ['S1', 'S1', 'S1'], INSIDE = ['S20', 'S10', 'S1'];

describe('higher or lower best', () => {
  it('is the highest judged visit, failed ones included, and absent before the first visit', () => {
    const s = stats([...visit(...HIGH), ...visit(...INSIDE)], 3);
    expect(s[0].best).toBe(60);
    expect(s[1].best).toBe(31);
    expect(s[2]).not.toHaveProperty('best');
    expect(s[2]).toMatchObject({ visits: 0, survived: 0 });
  });

  it('counts a visit with a miss as the game does: the sum up to the miss', () => {
    expect(stats(visit('T20', 'Miss'), 2)[0].best).toBe(60);
  });

  it('takes the best from all games of the match and counts their visits together', () => {
    const o = { firstTo: 2, lives: 1 };
    // Game 1: Ann 60, Bob 31 (out). Game 2 (Bob starts): Bob 100, Ann 31 (out). Game 3 (Ann starts): Ann 60, Bob 31 (out).
    const log = [...visit(...HIGH), ...visit(...INSIDE), ...visit('T20', 'S20', 'S20'), ...visit(...INSIDE), ...visit(...HIGH), ...visit(...INSIDE)];
    const v = hol.view(log, 2, { ...hol.defaults, ...o });
    expect(v.phase).toBe('matchWon');
    expect(v.stats).toEqual([
      { visits: 3, survived: 2, place: 1, best: 60 },
      { visits: 3, survived: 1, place: 2, best: 100 },
    ]);
  });
});

describe('higher or lower place', () => {
  it('follows the games won: the match winner first, the rest after', () => {
    const s = stats([...visit(...HIGH), ...visit(...INSIDE), ...visit(...INSIDE)], 3, { lives: 1 });
    expect(s.map(x => x.place)).toEqual([1, 2, 2]);
  });

  it('shares the place between players on equal games won in a match that is not decided', () => {
    // Ann wins game 1, Bob (the starter of game 2) wins game 2: 1–1 in a First to 3.
    const log = [...visit(...HIGH), ...visit(...INSIDE), ...visit(...INSIDE), ...visit(...HIGH), ...visit(...INSIDE), ...visit(...INSIDE)];
    const s = stats(log, 3, { firstTo: 3, lives: 1 });
    expect(s.map(x => x.place)).toEqual([1, 1, 3]);
  });

  it('has no place for anyone when End match comes before the match is won', () => {
    for (const x of stats([...visit(...LOW), end], 2)) expect(x).not.toHaveProperty('place');
  });

  it('keeps the places when End match comes after the match was won', () => {
    const log = [...visit(...HIGH), ...visit(...INSIDE), ...visit(...INSIDE), end];
    expect(stats(log, 3, { lives: 1 }).map(x => x.place)).toEqual([1, 2, 2]);
  });

  it('gives a removed player no place and ranks the others without him', () => {
    const s = stats([remove(2), ...visit(...HIGH), ...visit(...INSIDE)], 3, { lives: 1 });
    expect(s.map(x => x.place)).toEqual([1, 2, undefined]);
    expect(s[2]).not.toHaveProperty('place');
  });
});
