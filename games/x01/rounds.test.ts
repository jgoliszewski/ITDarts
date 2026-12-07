// Limit Tur (docs/UI.md#limit-tur): the leg ends after N visits each, the lowest score wins, a tie goes to a bull-off.
import { describe, expect, it } from 'vitest';
import type { Dart } from '../darts.ts';
import { parseDart } from '../darts.ts';
import type { X01Event, X01Options } from './index.ts';
import { x01Of } from '../report.ts';
import { compact, describeOptions, happenings, normalizeOptions, replay, view } from './index.ts';

const opts = (o: Partial<X01Options> = {}): X01Options => ({
  startScore: 501, checkIn: 'straight', checkOut: 'double', matchMode: { kind: 'legs', firstTo: 2 }, bullOff: 'off', maxRounds: 2, ...o,
});

let clock = 0;
const d = (s: string): X01Event => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: X01Event = { t: 'next', at: 0 };
const visit = (...s: string[]): X01Event[] => [...s.map(d), next];
const BULL: Dart = { n: 25, m: 2 }, OUTER: Dart = { n: 25, m: 1 }, S20: Dart = { n: 20, m: 1 };
/** A bull-off dart `mm` millimetres from the centre. */
const bull = (mm: number): X01Event => ({ t: 'bull', dart: mm < 6.35 ? BULL : mm < 15.9 ? OUTER : S20, coords: { x: 0, y: mm / 170 }, at: ++clock });
const run = (events: X01Event[], o = opts(), players = 2) => view(replay(events, players, o), players, o);

/** Two rounds of two players: 0 scores 100 + 60, 1 scores 60 + 60. */
const lowFirst = [...visit('T20', 'S20', 'S20'), ...visit('S20', 'S20', 'S20'), ...visit('T20'), ...visit('T20')];
/** Two rounds where both end on 381. */
const tied = [...visit('T20', 'S20', 'S20'), ...visit('T20', 'S20', 'S20'), ...visit('S20'), ...visit('S20')];

describe('round limit', () => {
  it('plays on past any number of visits when off', () => {
    const v = run(lowFirst, opts({ maxRounds: 0 }));
    expect(v.phase).toBe('throwing');
  });

  it('keeps the leg going until the last player closes the last visit', () => {
    expect(run(lowFirst.slice(0, -2)).phase).toBe('throwing');
    expect(run(lowFirst.slice(0, -1)).phase).toBe('throwing');
  });

  it('gives the leg to the lowest score, with no checkout', () => {
    const v = run(lowFirst);
    expect(v.phase).toBe('legWon');
    expect(v.scores).toEqual([341, 381]);
    expect(v.legs).toEqual([1, 0]);
    expect(v.lastLeg).toMatchObject({ winner: 0, checkout: null, darts: 6 });
  });

  it('ignores darts once the leg is decided, and the next leg starts with the next player', () => {
    const v = run([...lowFirst, d('T20'), next]);
    expect(v.phase).toBe('throwing');
    expect(v.legNo).toBe(2);
    expect(v.current).toBe(1);
    expect(v.scores).toEqual([501, 501]);
  });

  it('counts a player who never checked in at the start score', () => {
    const v = run([...visit('S20'), ...visit('D1'), ...visit('S20'), ...visit('S1')], opts({ checkIn: 'double' }));
    expect(v.scores).toEqual([501, 498]);
    expect(v.lastLeg?.winner).toBe(1);
  });

  it('leaves out a player removed from the leg', () => {
    const three = [...visit('S20'), ...visit('S1'), { t: 'remove', player: 2, scope: 'leg' } as X01Event, ...visit('S20'), ...visit('S1')];
    const v = run(three, opts(), 3);
    expect(v.phase).toBe('legWon');
    expect(v.lastLeg?.winner).toBe(0);
  });

  it('undoes from the next leg back to the end of the leg, then the last visit', () => {
    const back = run([...lowFirst, next, { t: 'undo' }]);
    expect(back.phase).toBe('legWon');
    expect(back.legNo).toBe(1);
    const visitAgain = run([...lowFirst, next, { t: 'undo' }, { t: 'undo' }]);
    expect(visitAgain.phase).toBe('throwing');
    expect(visitAgain.current).toBe(1);
    expect(visitAgain.visit.darts).toHaveLength(1);
  });

  it('keeps the winner when he leaves the match after the leg is decided', () => {
    // 0 wins on 381, 1 is on 461, 2 on 499; then 0 leaves.
    const three = [...visit('T20', 'S20', 'S20'), ...visit('S20'), ...visit('S1'), ...visit('S20'), ...visit('S20'), ...visit('S1')];
    const o = opts({ matchMode: { kind: 'legs', firstTo: 3 } });
    expect(run(three, o, 3).lastLeg?.winner).toBe(0);
    const v = run([...three, { t: 'remove', player: 0, scope: 'match' }], o, 3);
    expect(v.phase).toBe('legWon');
    expect(v.legs).toEqual([1, 0, 0]);
    expect(v.lastLeg?.winner).toBe(0);
    expect(v.removed[0]).toBe('match');
  });

  it('records the leg as won with no checkout visit', () => {
    const legs = compact(replay(lowFirst, 2, opts()), 2, opts());
    expect(legs[0].winner).toBe(0);
    expect(legs[0].visits.some(v => v.checkout)).toBe(false);
  });

  it('counts the leg as won and its darts as checkout attempts, with no best leg or highest checkout', () => {
    // 101, one round: 0 leaves 40 and misses D20 with an S1, ending on 39; 1 ends on 81.
    const o = opts({ startScore: 101, maxRounds: 1, matchMode: { kind: 'legs', firstTo: 1 } });
    const [mine, his] = x01Of(compact(replay([...visit('T20', 'S1', 'S1'), ...visit('S20')], 2, o), 2, o), 2, 'double', 101);
    expect(mine).toMatchObject({ legs: 1, legsWon: 1, checkoutAttempts: 1, checkoutHits: 0, highestCheckout: null, bestLeg: null });
    expect(mine.doubles).toEqual([{ double: 20, hits: 0, attempts: 1 }]);
    expect(his).toMatchObject({ legs: 1, legsWon: 0 });
  });

  it('fires the leg end like a checkout, so the caller and Momenty follow', () => {
    const o = opts({ matchMode: { kind: 'legs', firstTo: 1 } });
    const kinds = happenings(replay(lowFirst, 2, o), 2, o).map(h => h.fact.kind);
    expect(kinds.slice(-2)).toEqual(['checkout', 'matchWon']);
  });
});

describe('round limit tie', () => {
  it('goes to a bull-off between the tied players, in leg order', () => {
    const v = run(tied);
    expect(v.phase).toBe('bulloff');
    expect(v.bullOff).toMatchObject({ leg: true, field: [0, 1], next: 0, winner: null });
    expect(v.current).toBe(0);
    expect(v.legs).toEqual([0, 0]);
  });

  it('is no tie when one point apart', () => {
    const v = run([...visit('T20', 'S20', 'S20'), ...visit('T20', 'S20', 'S20'), ...visit('S20'), ...visit('S19')]);
    expect(v.phase).toBe('legWon');
    expect(v.lastLeg?.winner).toBe(0);
  });

  it('ignores darts and next during the bull-off', () => {
    const v = run([...tied, d('T20'), next]);
    expect(v.phase).toBe('bulloff');
    expect(v.scores).toEqual([381, 381]);
  });

  it('gives the leg to the closest dart and keeps the starter rotation', () => {
    const v = run([...tied, bull(20), bull(4)]);
    expect(v.phase).toBe('legWon');
    expect(v.legs).toEqual([0, 1]);
    expect(v.lastLeg).toMatchObject({ winner: 1, checkout: null });
    expect(v.bullOff).toMatchObject({ leg: true, winner: 1 });
    const n = run([...tied, bull(20), bull(4), next]);
    expect(n.legNo).toBe(2);
    expect(n.current).toBe(1);
    expect(n.bullOff).toBeNull();
  });

  it('plays the tie only between the tied players, the leg starter first', () => {
    // Leg 1 goes to player 0 on rounds; leg 2 starts with player 1, and 1 and 2 tie on 441 while 0 is on 481.
    const leg1 = [...visit('T20'), ...visit('S1'), ...visit('S1'), ...visit('S1'), ...visit('S1'), ...visit('S1'), next];
    const leg2 = [...visit('T20'), ...visit('T20'), ...visit('S20'), ...visit(), ...visit(), ...visit()];
    const v = run([...leg1, ...leg2], opts(), 3);
    expect(v.legNo).toBe(2);
    expect(v.scores).toEqual([481, 441, 441]);
    expect(v.phase).toBe('bulloff');
    expect(v.bullOff).toMatchObject({ field: [1, 2], next: 1 });
  });

  it('takes a pick on the pilot as the winner', () => {
    const v = run([...tied, { t: 'start', starter: 1 }]);
    expect(v.phase).toBe('legWon');
    expect(v.lastLeg?.winner).toBe(1);
  });

  it('ignores a pick of a player who is not in the tie', () => {
    // 0 and 1 tie on 381, 2 is on 499.
    const three = [...visit('T20', 'S20', 'S20'), ...visit('T20', 'S20', 'S20'), ...visit('S1'), ...visit('S20'), ...visit('S20'), ...visit('S1')];
    expect(run(three, opts(), 3).bullOff).toMatchObject({ field: [0, 1] });
    const v = run([...three, { t: 'start', starter: 2 }], opts(), 3);
    expect(v.phase).toBe('bulloff');
  });

  it('undoes the deciding dart, then the bull-off, then the last visit', () => {
    const decided = [...tied, bull(20), bull(4)];
    const back = run([...decided, { t: 'undo' }]);
    expect(back.phase).toBe('bulloff');
    expect(back.bullOff).toMatchObject({ next: 1, winner: null });
    const visitAgain = run([...decided, { t: 'undo' }, { t: 'undo' }, { t: 'undo' }]);
    expect(visitAgain.phase).toBe('throwing');
    expect(visitAgain.current).toBe(1);
    expect(visitAgain.visit.darts).toHaveLength(1);
  });

  it('undoes from the next leg back to the decided tie, then the bull-off', () => {
    const back = run([...tied, bull(20), bull(4), next, { t: 'undo' }]);
    expect(back.phase).toBe('legWon');
    expect(back.legNo).toBe(1);
    expect(back.lastLeg?.winner).toBe(1);
    const again = run([...tied, bull(20), bull(4), next, { t: 'undo' }, { t: 'undo' }]);
    expect(again.phase).toBe('bulloff');
    expect(again.bullOff).toMatchObject({ next: 1, winner: null });
  });

  it('undoes a bull-off dart before the removal that made the tie', () => {
    // 0 and 1 end on 381; 2 is removed from the leg before his second visit.
    const three = [...visit('T20', 'S20', 'S20'), ...visit('T20', 'S20', 'S20'), ...visit('S1'), ...visit('S20'), ...visit('S20'), { t: 'remove', player: 2, scope: 'leg' } as X01Event];
    expect(run(three, opts(), 3).phase).toBe('bulloff');
    const one = run([...three, bull(20), { t: 'undo' }], opts(), 3);
    expect(one.phase).toBe('bulloff');
    expect(one.bullOff?.throws).toHaveLength(0);
    const two = run([...three, bull(20), { t: 'undo' }, { t: 'undo' }], opts(), 3);
    expect(two.phase).toBe('throwing');
    expect(two.current).toBe(2);
  });

  it('undoes a pick on the pilot', () => {
    const v = run([...tied, { t: 'start', starter: 1 }, { t: 'undo' }]);
    expect(v.phase).toBe('bulloff');
  });

  it('uses PDC when the match bull-off is PDC', () => {
    const o = opts({ bullOff: 'pdc' });
    const v = run([{ t: 'start', starter: 0 }, ...tied], o);
    expect(v.bullOff).toMatchObject({ rule: 'pdc', leg: true });
  });
});

describe('round limit options', () => {
  it('keeps 10, 15 and 20, anything else is off', () => {
    expect(normalizeOptions({ maxRounds: 15 }).maxRounds).toBe(15);
    expect(normalizeOptions({ maxRounds: 7 }).maxRounds).toBe(0);
    expect(normalizeOptions({}).maxRounds).toBe(0);
  });

  it('says the limit in the match description', () => {
    expect(describeOptions(opts({ maxRounds: 15 }))).toBe('X01 · 501 · Double out · 15 rounds · First to 2 legs');
    expect(describeOptions(opts({ maxRounds: 0 }))).toBe('X01 · 501 · Double out · First to 2 legs');
  });
});
