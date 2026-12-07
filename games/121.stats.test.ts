// Stats v3 keys of 121, from event logs (docs/STATYSTYKI.md, Stats v3; plan in .scratch/stats-v3/PLAN.md).
import { describe, expect, it } from 'vitest';
import { parseDart } from './darts.ts';
import { oneTwentyOne } from './121.ts';
import type { O121 } from './121.ts';
import type { TurnEvent } from './turns.ts';

let clock = 0;
const d = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const visit = (...s: string[]): TurnEvent[] => [...s.map(d), next];
const end: TurnEvent = { t: 'end' };
const remove = (player: number): TurnEvent => ({ t: 'remove', player, scope: 'match' });
const view = (log: TurnEvent[], players = 1, o: Partial<O121> = {}) => oneTwentyOne.view(log, players, { ...oneTwentyOne.defaults, ...o });
// 121 = T20 T17 D5, 61 = T11 D14, 122 = T20 T20 D1, 123 = T20 T17 D6.
const OUT_121 = ['T20', 'T17', 'D5'];
const MISS = visit('MISS', 'MISS', 'MISS');
/** A failed attempt of 3 visits: the last one ends after one dart, as nothing can check out 115 with two. */
const FAILED = [...MISS, ...MISS, ...visit('MISS')];

describe('121 solo stats', () => {
  it('keeps the counters and leaves out target and best when nothing was checked out', () => {
    const v = view(FAILED);
    expect(v.stats).toEqual([{ darts: 7, checkouts: 0, attempts: 1, checkoutDarts: 0 }]);
    expect(v.team).toBeUndefined();
  });

  it('counts a first-visit checkout: target, best and the darts of the attempt', () => {
    const v = view(visit(...OUT_121));
    expect(v.stats).toEqual([{ darts: 3, checkouts: 1, attempts: 1, checkoutDarts: 3, target: 121, best: 121 }]);
    expect(v.team).toBeUndefined();
  });

  it('counts the darts of the whole attempt that ended in a checkout, not of the failed ones', () => {
    const v = view([...FAILED, ...MISS, ...visit(...OUT_121)]);
    expect(v.stats[0]).toMatchObject({ darts: 7 + 3 + 3, attempts: 2, checkouts: 1, checkoutDarts: 6 });
  });

  it('tells the highest checkout of a visit from the highest target', () => {
    const log = [
      ...visit('T20'), ...visit('T11', 'D14'), // 121 out in the second visit with 61
      ...visit('T20', 'T20', 'D1'), // 122 out with 122
      ...visit('T20'), ...visit('T11', 'D15'), // 123 out with 63
    ];
    expect(view(log).stats[0]).toMatchObject({ target: 123, best: 122, checkouts: 3 });
  });

  it('counts a visit that busted as 3 darts of the attempt, but only the darts thrown in darts', () => {
    // T20 T20 leaves 1, a bust on the second dart; then the checkout.
    const v = view([...visit('T20', 'T20'), ...visit(...OUT_121)]);
    expect(v.stats[0]).toMatchObject({ darts: 2 + 3, checkoutDarts: 3 + 3, best: 121 });
  });

  it('counts the open visit when the match is ended in the middle of an attempt', () => {
    const log = [...MISS, d('S5'), end];
    const v = view(log);
    expect(v.stats).toEqual([{ darts: 4, checkouts: 0, attempts: 0, checkoutDarts: 0 }]);
  });
});

describe('121 co-op stats', () => {
  it('gives the checkout to the closer and the attempt to the team', () => {
    // Ann misses the first visit, Bob checks out 121 in the second: 61 left after T20, T11 D14 closes it.
    const v = view([...visit('T20'), ...visit('T11', 'D14')], 2);
    expect(v.stats).toEqual([{ darts: 3, ownCheckouts: 0 }, { darts: 2, ownCheckouts: 1, best: 61 }]);
    expect(v.team).toEqual({ darts: 5, checkouts: 1, attempts: 1, checkoutDarts: 5, target: 121, best: 61 });
  });

  it('leaves out best and target when nobody checked out, and keeps the team counters', () => {
    const v = view(FAILED, 2);
    expect(v.stats).toEqual([{ darts: 4, ownCheckouts: 0 }, { darts: 3, ownCheckouts: 0 }]);
    expect(v.team).toEqual({ darts: 7, checkouts: 0, attempts: 1, checkoutDarts: 0 });
  });

  it('keeps each player their own best and the team the highest', () => {
    const log = [
      ...visit(...OUT_121), // Ann closes 121 with 121
      ...visit('T20'), ...visit('T10', 'D16'), // 122, started by Bob: Ann closes the last 62
      ...MISS, ...visit('T20', 'T17', 'D6'), // 123, started by Ann: Bob closes it in one visit
    ];
    const v = view(log, 2);
    expect(v.stats[0]).toMatchObject({ ownCheckouts: 2, best: 121 });
    expect(v.stats[1]).toMatchObject({ ownCheckouts: 1, best: 123 });
    expect(v.team).toMatchObject({ checkouts: 3, attempts: 3, target: 123, best: 123 });
  });

  it('keeps no checkouts key on a player: only ownCheckouts, as profile sums checkouts with attempts', () => {
    const v = view([...visit('T20'), ...visit('T11', 'D14')], 2);
    for (const p of v.stats) expect(p).not.toHaveProperty('checkouts');
  });

  it('keeps a removed player\'s own numbers and counts the whole attempt for the team', () => {
    const log = [...MISS, ...MISS, remove(1), ...visit(...OUT_121)];
    const v = view(log, 2);
    expect(v.stats).toEqual([{ darts: 6, ownCheckouts: 1, best: 121 }, { darts: 3, ownCheckouts: 0 }]);
    expect(v.team).toEqual({ darts: 9, checkouts: 1, attempts: 1, checkoutDarts: 9, target: 121, best: 121 });
  });

  it('counts the open visit but not the open attempt when the match is ended', () => {
    const v = view([...MISS, d('S5'), end], 2);
    expect(v.stats).toEqual([{ darts: 3, ownCheckouts: 0 }, { darts: 1, ownCheckouts: 0 }]);
    expect(v.team).toEqual({ darts: 4, checkouts: 0, attempts: 0, checkoutDarts: 0 });
  });

  it('counts a bust of the closer\'s partner as 3 darts of the team attempt', () => {
    const v = view([...visit('T20', 'T20'), ...visit(...OUT_121)], 2);
    expect(v.team).toMatchObject({ darts: 5, checkoutDarts: 6 });
  });
});
