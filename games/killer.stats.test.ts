// Killer's summary keys (docs/STATYSTYKI.md, Stats v3): darts, shots and place, counted from the event log.
import { describe, expect, it } from 'vitest';
import { parseDart } from './darts.ts';
import { killer } from './killer.ts';
import type { TurnEvent } from './turns.ts';

let clock = 0;
const d = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const end: TurnEvent = { t: 'end' };
const remove = (player: number): TurnEvent => ({ t: 'remove', player, scope: 'match' });
const numbers: TurnEvent = { t: 'numbers', numbers: [5, 9, 13] };
const stats = (log: TurnEvent[], players = 3, lives = 3) => killer.view([numbers, ...log], players, { ...killer.defaults, lives }).stats;

describe('killer darts, shots and shot hits', () => {
  it('counts a shot for every dart thrown as a killer, and a hit when it lands on a living rival double', () => {
    // D5 makes Ann a killer (not a shot); D9 takes a life (shot, hit); S1 is a shot that misses.
    const s = stats([d('D5'), d('D9'), d('S1')]);
    expect(s[0]).toMatchObject({ taken: 1, darts: 3, shots: 2 });
  });

  it('has no shots before the killer status, even when the dart hits a rival double', () => {
    const s = stats([d('D9'), d('S1'), d('S1')]);
    expect(s[0]).toMatchObject({ darts: 3, shots: 0, taken: 0 });
    // Nobody has thrown: the counters are there, at 0.
    expect(s[1]).toEqual({ taken: 0, place: 1, darts: 0, shots: 0 });
  });

  it('counts a dart on his own double after the status as a shot that is not a hit', () => {
    const s = stats([d('D5'), d('D5'), d('S1')]);
    expect(s[0]).toMatchObject({ shots: 2, taken: 0 });
  });

  it('does not count a hit on the double of a player who is already out', () => {
    const s = stats([d('D5'), d('D9'), d('D9')], 3, 1);
    expect(s[0]).toMatchObject({ shots: 2, taken: 1 });
  });

  it('counts the misses a closed visit is filled with as darts, and as shots once a killer', () => {
    expect(stats([d('D5'), next])[0]).toMatchObject({ darts: 3, shots: 2, taken: 0 });
  });
});

describe('killer place', () => {
  it('ranks the winner first and the others by how late they went out', () => {
    const log = [d('D5'), d('D9'), d('D13')];
    const v = killer.view([numbers, ...log], 3, { ...killer.defaults, lives: 1 });
    expect(v.phase).toBe('matchWon');
    expect(v.stats.map(x => x.place)).toEqual([1, 3, 2]);
  });

  it('puts everyone still in on the shared first place, the eliminated below them', () => {
    const s = stats([d('D5'), d('D9'), d('S1')], 3, 1);
    expect(s.map(x => x.place)).toEqual([1, 3, 1]);
  });

  it('has no place for anyone when End match comes before anyone wins', () => {
    const s = stats([d('D5'), d('D9'), d('S1'), end], 3, 1);
    for (const x of s) expect(x).not.toHaveProperty('place');
  });

  it('keeps the places when End match comes after the game was won', () => {
    const s = stats([d('D5'), d('D9'), d('D13'), end], 3, 1);
    expect(s.map(x => x.place)).toEqual([1, 3, 2]);
  });

  it('gives a player removed from the match no place, and ranks the others without him', () => {
    const s = stats([remove(2), d('D5'), d('D9')], 3, 1);
    expect(s.map(x => x.place)).toEqual([1, 2, undefined]);
    expect(s[2]).not.toHaveProperty('place');
  });
});
