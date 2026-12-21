// Closest from event logs (docs/GRY.md#closest).
import { describe, expect, it } from 'vitest';
import { closest as g, dartMm, pointsOfMm } from './closest.ts';
import { parseDart } from './darts.ts';
import type { TurnEvent } from './turns.ts';

let clock = 0;
/** A dart at `mm` from the centre (on the board's x axis), as the board reports it. */
const at = (mm: number, s = 'S10'): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, coords: { x: mm / 170, y: 0 }, at: ++clock });
/** A dart with no position, as added by hand. */
const hand = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const undo: TurnEvent = { t: 'undo' };
const end: TurnEvent = { t: 'end' };
const remove = (player: number): TurnEvent => ({ t: 'remove', player, scope: 'match' });
/** A full visit whose darts are at the given distances. */
const visit = (...mm: number[]): TurnEvent[] => [...mm.map(x => at(x)), next];
/** Darts of a visit still open (no Takeout). */
const throws = (...mm: number[]): TurnEvent[] => mm.map(x => at(x));
/** A visit worth exactly `pts` points (its only good dart). */
const worth = (pts: number): TurnEvent[] => visit(170 * (1 - pts / 100), 170, 170);
const miss = (): TurnEvent => hand('M');
const o = g.defaults;
const view = (log: TurnEvent[], players = 1, opts = o) => g.view(log, players, opts);
const rounds = (n: number, ...pts: number[]) => Array.from({ length: n }, (_, i) => worth(pts[i % pts.length])).flat();

describe('closest: points of a distance', () => {
  it('is 100 in the centre and 0 on the outer edge of the double', () => {
    expect(pointsOfMm(0)).toBe(100);
    expect(pointsOfMm(170)).toBe(0);
  });
  it('rounds 100 × (1 − d / 170)', () => {
    expect(pointsOfMm(85)).toBe(50);
    expect(pointsOfMm(22)).toBe(87);
    expect(pointsOfMm(103)).toBe(39);
    expect(pointsOfMm(169)).toBe(1);
  });
  it('is 0 beyond the board, never negative', () => {
    expect(pointsOfMm(171)).toBe(0);
    expect(pointsOfMm(1000)).toBe(0);
    expect(pointsOfMm(Infinity)).toBe(0);
  });
});

describe('closest: distance of a dart', () => {
  it('comes from the coords in mm, not estimated', () => {
    expect(dartMm({ dart: parseDart('S5')!, coords: { x: 0.3, y: 0.4 } })).toEqual({ mm: 85, estimated: false });
  });
  it('is the middle of its field without coords, estimated', () => {
    const f = (s: string) => dartMm({ dart: parseDart(s)! });
    expect(f('Bull')).toEqual({ mm: 0, estimated: true });
    expect(f('25')).toEqual({ mm: 11, estimated: true });
    expect(f('S7')).toEqual({ mm: 55, estimated: true });
    expect(f('T7')).toEqual({ mm: 103, estimated: true });
    expect(f('D7')).toEqual({ mm: 166, estimated: true });
  });
  it('puts a miss on the edge, not estimated, ignoring any coords', () => {
    expect(dartMm({ dart: parseDart('M')! })).toEqual({ mm: 170, estimated: false });
    expect(dartMm({ dart: parseDart('M')!, coords: { x: 0, y: 0 } }).mm).toBe(170);
  });
  it('shows in the view: whole mm and the estimated flag', () => {
    const v = view([at(22.4), hand('T3'), hand('M')]);
    expect(v.darts).toEqual([
      { points: 87, mm: 22, estimated: false },
      { points: 39, mm: 103, estimated: true },
      { points: 0, mm: 170, estimated: false },
    ]);
  });
});

describe('closest: visit and rounds', () => {
  it('scores the best dart of a visit, not the sum', () => {
    const v = view(throws(85, 17, 120));
    expect(v.totals).toEqual([90]);
    expect(v.darts.map(x => x.points)).toEqual([50, 90, 29]);
    expect(v.best).toBe(1);
    expect(v.hero.note).toBe('90 · 17 mm');
  });
  it('has no best dart when all are worth 0', () => {
    const v = view(throws(170, 200, 300));
    expect(v.best).toBe(-1);
    expect(v.totals).toEqual([0]);
  });
  it('picks the first of two equal darts', () => {
    expect(view(throws(50, 50, 100)).best).toBe(0);
  });
  it('starts in round 1 of 5 and moves on after every visit', () => {
    expect(view([]).round).toBe(1);
    expect(view([]).hero.caption).toBe('Round 1 / 5');
    expect(view(rounds(2, 50)).round).toBe(3);
    expect(view(rounds(2, 50)).totals).toEqual([100]);
  });
  it('closes a short visit with misses worth nothing and not counted as darts', () => {
    const v = view([at(17), next]);
    expect(v.totals).toEqual([90]);
    expect(v.stats[0].darts).toBe(1);
    expect(view([at(17), next, hand('S1')]).darts).toHaveLength(1);
    expect(view([at(17)]).darts).toHaveLength(1);
  });
  it('counts a visit only when its third dart is thrown', () => {
    const v = view([at(17), miss()]);
    expect(v.totals).toEqual([0]);
    expect(v.visit.dartsLeft).toBe(1);
    expect(view([at(17), miss(), miss()]).totals).toEqual([90]);
  });
  it('ends after the last visit of the last round, for 5 rounds', () => {
    expect(view(rounds(4, 50)).phase).toBe('throwing');
    const v = view(rounds(5, 50));
    expect(v.phase).toBe('matchWon');
    expect(v.totals).toEqual([250]);
    expect(v.round).toBe(5);
  });
  it('plays 10 rounds when asked', () => {
    const t = { ...o, rounds: 10 };
    expect(view(rounds(9, 50), 1, t).phase).toBe('throwing');
    expect(view(rounds(10, 50), 1, t).phase).toBe('matchWon');
    expect(view([], 1, t).hero.caption).toBe('Round 1 / 10');
  });
  it('ignores darts after the game is over', () => {
    expect(view([...rounds(5, 50), miss()]).totals).toEqual([250]);
  });
  it('lets everyone throw one visit per round, the round ending after the last player', () => {
    const v = view([...worth(50), ...worth(60)], 2);
    expect(v.round).toBe(2);
    expect(v.current).toBe(0);
    expect(view(worth(50), 2).round).toBe(1);
    expect(view(rounds(9, 50), 2).phase).toBe('throwing');
    expect(view(rounds(10, 50), 2).phase).toBe('matchWon');
  });
  it('undo takes back a dart and a finished visit', () => {
    expect(view([...worth(50), undo]).totals).toEqual([50]);
    expect(view([...worth(50), undo, undo]).totals).toEqual([0]);
    expect(view([at(17), undo]).darts).toEqual([]);
  });
  it('fix recounts the dart, also from estimated to measured', () => {
    const fixed = view([hand('S5'), miss(), miss(), { t: 'fix', index: 0, dart: parseDart('S5')!, coords: { x: 0.1, y: 0 } }]);
    expect(fixed.totals).toEqual([pointsOfMm(17)]);
    expect(fixed.darts[0].estimated).toBe(false);
    expect(view([hand('S5'), miss(), miss()]).totals).toEqual([pointsOfMm(55)]);
  });
});

describe('closest: winner', () => {
  const duel = (a: number[], b: number[], opts = o) => view(a.flatMap((x, i) => [...worth(x), ...worth(b[i])]), 2, { ...opts, rounds: a.length as 5 });
  it('is the highest total', () => {
    const v = duel([50, 50, 50, 50, 50], [60, 40, 50, 50, 51]);
    expect(v.totals).toEqual([250, 251]);
    expect(v.winners).toEqual([1]);
    expect(v.result).toBe('251 points');
  });
  it('breaks a tie with the best single dart of the match', () => {
    const v = duel([90, 10, 50, 50, 50], [50, 50, 50, 50, 50]);
    expect(v.totals).toEqual([250, 250]);
    expect(v.bestDart).toEqual([90, 50]);
    expect(v.winners).toEqual([0]);
  });
  it('keeps the best dart over all darts thrown, including the open visit', () => {
    expect(view([...throws(85, 17, 120)]).bestDart).toEqual([90]);
    expect(view([...visit(85, 17, 120), ...throws(0)]).bestDart).toEqual([100]);
  });
  it('shares the win when the best dart ties too', () => {
    const v = duel([50, 50, 50, 50, 50], [50, 50, 50, 50, 50]);
    expect(v.winners).toEqual([0, 1]);
    expect(v.result).toBe('Shared win · 250 points');
  });
  it('wins solo by finishing, with points', () => {
    expect(view(rounds(5, 50)).winners).toEqual([0]);
  });
  it('has no winner when nobody scored', () => {
    const v = view([...rounds(5, 0)]);
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([]);
  });
});

describe('closest: End match with Save', () => {
  it('ranks the same way: total, then best dart, then shared', () => {
    const v = view([...worth(40), ...worth(60), end], 2);
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([1]);
    const tied = view([...worth(40), ...worth(40), end], 2);
    expect(tied.winners).toEqual([0, 1]);
  });
  it('breaks a tie by best dart', () => {
    // 100 + 20 = 120 against 60 + 60 = 120; the 100 is the best dart.
    const v = view([...worth(100), ...worth(60), ...worth(20), ...worth(60), end], 2);
    expect(v.totals).toEqual([120, 120]);
    expect(v.winners).toEqual([0]);
  });
  it('undo takes the end back', () => {
    expect(view([...worth(40), end, undo], 1).phase).toBe('throwing');
  });
  it('ends with no winner before a dart', () => {
    const v = view([end]);
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([]);
  });
});

describe('closest: removal', () => {
  it('skips the removed player, who never wins, and the game ends without them', () => {
    const log = [...worth(10), ...worth(90), remove(1), ...rounds(1, 20)];
    const v = view(log, 2);
    expect(v.removed).toEqual([null, 'match']);
    expect(v.current).toBe(0);
    expect(v.round).toBe(3);
  });
  it('ends when the rest have played their rounds, the removed one left out of the ranking', () => {
    const v = view([...worth(10), ...worth(90), remove(1), ...rounds(4, 10)], 2);
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([0]);
  });
  it('leaves out the visit of a player removed mid-visit', () => {
    const v = view([at(17), miss(), remove(0), ...worth(30)], 3);
    expect(v.totals[0]).toBe(0);
    expect(v.stats[0].darts).toBe(2);
    expect(v.round).toBe(1);
    expect(v.current).toBe(2);
  });
});

describe('closest: record', () => {
  const rec = g.record!;
  it('is solo only, a variant per number of rounds', () => {
    expect(rec.variant(o, 1)).toEqual({ key: 'closest:5', label: 'Closest · 5 rounds' });
    expect(rec.variant({ ...o, rounds: 10 }, 1)!.key).toBe('closest:10');
    expect(rec.variant(o, 2)).toBeNull();
  });
  it('is better when higher, formatted as points', () => {
    expect(rec.better).toBe('higher');
    expect(rec.format(1)).toBe('1 point');
    expect(rec.format(250)).toBe('250 points');
  });
  it('gives the total as the score once all rounds are played', () => {
    expect(view(rounds(4, 50)).scores).toEqual([null]);
    expect(view(rounds(5, 50)).scores).toEqual([250]);
  });
  it('gives no score for a game ended early', () => {
    expect(view([...rounds(2, 50), end]).scores).toEqual([null]);
  });
  it('bounds the result by the total plus 100 for every visit left', () => {
    expect(rec.bound!(view([]), 0, o)).toBe(500);
    expect(rec.bound!(view(rounds(2, 50)), 0, o)).toBe(100 + 300);
    // An open visit is still to come.
    expect(rec.bound!(view([...rounds(2, 50), at(17)]), 0, o)).toBe(100 + 300);
    expect(rec.bound!(view(rounds(3, 50), 1, { ...o, rounds: 10 }), 0, { ...o, rounds: 10 })).toBe(150 + 700);
  });
  it('bounds a finished game by its score', () => {
    const v = view(rounds(5, 50));
    expect(rec.bound!(v, 0, o)).toBe(250);
    expect(rec.bound!(view([...rounds(2, 50), end]), 0, o)).toBe(100);
  });
});

describe('closest: stats', () => {
  it('keeps the closest dart in whole mm, from real and estimated darts, and the dart count', () => {
    const v = view([at(22.4), hand('S5'), at(60)]);
    expect(v.bestMm).toEqual([22]);
    expect(v.stats[0]).toEqual({ darts: 3, minMm: 22 });
    const est = view([hand('25'), hand('S1'), hand('M')]);
    expect(est.stats[0]).toEqual({ darts: 3, minMm: 11 });
  });

  it('gives the place at the end like the win: total, then the best dart, equal sharing', () => {
    // Both 80: 60 + 20 beats 40 + 40 on the best dart.
    const log = [...worth(60), ...worth(40), ...worth(20), ...worth(40)];
    expect(view(log, 2).stats.map(x => x.place)).toEqual([undefined, undefined]);
    expect(view([...log, end], 2).stats.map(x => x.place)).toEqual([1, 2]);
    expect(view([...worth(50), ...worth(50), end], 2).stats.map(x => x.place)).toEqual([1, 1]);
  });
  it('rounds the smallest distance', () => {
    expect(view(throws(40.6, 90, 90)).bestMm).toEqual([41]);
  });
  it('leaves bestMm out when no dart landed on the board', () => {
    const v = view([hand('M'), at(171), at(300)]);
    expect(v.bestMm).toEqual([null]);
    expect(v.stats[0]).toEqual({ darts: 3 });
  });
  it('takes the best over the whole match and per player', () => {
    const v = view([...visit(100, 100, 100), ...visit(30, 100, 100)], 2);
    expect(v.bestMm).toEqual([100, 30]);
  });
  it('shows it in the rows', () => {
    expect(view([at(22), miss(), miss()]).rows[0].meta).toBe('Best 22 mm');
    expect(view([]).rows[0].meta).toBe('');
  });
});

describe('closest: module', () => {
  it('describes itself and keeps 1 to 8 players', () => {
    expect(g.describe(o, 1)).toBe('Closest · 5 rounds');
    expect(g.describe({ ...o, rounds: 10 }, 1)).toBe('Closest · 10 rounds');
    expect([g.id, g.group, g.minPlayers, g.maxPlayers, g.name]).toEqual(['closest', 'party', 1, 8, 'Closest']);
  });
  it('normalizes options: 5 or 10 rounds, 5 by default', () => {
    expect(g.normalizeOptions({ rounds: 10 }).rounds).toBe(10);
    expect(g.normalizeOptions({ rounds: 7 }).rounds).toBe(5);
    expect(g.normalizeOptions(null)).toEqual({ rounds: 5, bullOff: 'off' });
  });
  it('raises only the match won Wyzwalacz from the engine', () => {
    const kinds = (log: TurnEvent[]) => g.happenings(log, 1, o).filter(h => h.fact.kind !== 'dart' && h.fact.kind !== 'legStart').map(h => h.fact.kind);
    expect(kinds(rounds(2, 50))).toEqual([]);
    expect(kinds(rounds(5, 50))).toEqual(['matchWon']);
  });
  it('compacts a game into one leg with its winner', () => {
    const legs = g.compact(rounds(5, 50), 1, o);
    expect(legs).toHaveLength(1);
    expect(legs[0].winner).toBe(0);
    expect(legs[0].visits).toHaveLength(5);
  });
});
