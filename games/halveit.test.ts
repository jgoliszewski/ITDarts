// Halve-It from event logs (docs/GRY.md#halve-it).
import { describe, expect, it } from 'vitest';
import type { Coords } from './darts.ts';
import { parseDart, value } from './darts.ts';
import type { HalveTarget } from './halveit.ts';
import { drawTargets, fieldInZone, halveit, inZone } from './halveit.ts';
import type { TurnEvent } from './turns.ts';

let clock = 0;
const d = (s: string, coords?: Coords): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, ...(coords && { coords }), at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const end: TurnEvent = { t: 'end' };
const undo: TurnEvent = { t: 'undo' };
const remove = (player: number): TurnEvent => ({ t: 'remove', player, scope: 'match' });
const SEED = 7;
const seed = (s = SEED): TurnEvent => ({ t: 'seed', seed: s });
const o = halveit.defaults;
const o9 = { ...o, rounds: 9 };
const T = drawTargets(SEED, 6);
const T9 = drawTargets(SEED, 9);

/** A dart in the zone, worth `value(parseDart(...))`. */
const IN: Record<HalveTarget, string> = { top: 'S20', bottom: 'S19', left: 'S19', right: 'S20', even: 'S20', odd: 'S19', low: 'S10', high: 'S20', bigSingles: 'S20', doublesTrebles: 'T20', bull: 'Bull' };
const gain = (t: HalveTarget) => value(parseDart(IN[t])!);
/** A visit with one dart in the zone of round r, then two misses. */
const hit = (t: HalveTarget): TurnEvent[] => [d(IN[t]), d('M'), d('M'), next];
const blank = (): TurnEvent[] => [d('M'), d('M'), d('M'), next];
const view = (log: TurnEvent[], players = 1, opts = o) => halveit.view([seed(), ...log], players, opts);
const kinds = (log: TurnEvent[], players = 1) => halveit.happenings([seed(), ...log], players, o).map(h => (h.fact.kind === 'game' ? h.fact.event : h.fact.kind));
/** Everyone hits every round of the 6: the total after round r is the sum of the gains. */
const allHits = (n: number, from = 0) => Array.from({ length: n }, (_, i) => hit(T[from + i])).flat();

describe('halve-it: drawing the zones', () => {
  it('draws one zone per round, none twice, the bull last and only there, for many seeds', () => {
    for (const rounds of [6, 9]) {
      for (let s = 1; s <= 300; s++) {
        const t = drawTargets(s, rounds);
        expect(t, `seed ${s}`).toHaveLength(rounds);
        expect(new Set(t).size, `seed ${s} repeats`).toBe(rounds);
        expect(t.at(-1)).toBe('bull');
        expect(t.slice(0, -1)).not.toContain('bull');
      }
    }
  });

  it('never has both halves of a pair in 6 rounds, or in the first 6 zones of a longer game', () => {
    const pairs = [['top', 'bottom'], ['left', 'right'], ['even', 'odd'], ['low', 'high']] as const;
    for (let s = 1; s <= 300; s++) {
      for (const t of [drawTargets(s, 6), drawTargets(s, 9).slice(0, 6)]) {
        for (const [a, b] of pairs) expect(t.includes(a) && t.includes(b), `seed ${s}: ${a}/${b}`).toBe(false);
      }
    }
  });

  it('takes the opposite halves for the rounds after the sixth zone when it plays 9', () => {
    const t = drawTargets(SEED, 9);
    expect(t.slice(0, 6)).toContain('bigSingles');
    expect(t.slice(0, 6)).toContain('doublesTrebles');
    expect(t).toHaveLength(9);
  });

  it('draws the same zones from the same seed and others from another', () => {
    expect(drawTargets(3, 6)).toEqual(drawTargets(3, 6));
    expect(drawTargets(3, 6)).not.toEqual(drawTargets(4, 6));
    expect(view([]).targets).toEqual(T);
    expect(halveit.view([seed(8)], 1, o).targets).toEqual(drawTargets(8, 6));
  });
});

describe('halve-it: zones', () => {
  it('knows the halves of the board', () => {
    expect(fieldInZone('top', 20, 'innerSingle')).toBe(true);
    expect(fieldInZone('top', 3, 'innerSingle')).toBe(false);
    expect(fieldInZone('bottom', 3, 'treble')).toBe(true);
    expect(fieldInZone('left', 19, 'double')).toBe(true);
    expect(fieldInZone('left', 20, 'double')).toBe(false);
    expect(fieldInZone('right', 20, 'outerSingle')).toBe(true);
    expect(fieldInZone('right', 19, 'outerSingle')).toBe(false);
    // 5 and 12 are in the top and the left half, 6 in the bottom and the right one.
    expect([fieldInZone('top', 5, 'treble'), fieldInZone('left', 5, 'treble'), fieldInZone('bottom', 5, 'treble'), fieldInZone('right', 5, 'treble')]).toEqual([true, true, false, false]);
    expect([fieldInZone('top', 6, 'treble'), fieldInZone('left', 6, 'treble'), fieldInZone('bottom', 6, 'treble'), fieldInZone('right', 6, 'treble')]).toEqual([false, false, true, true]);
  });

  it('splits the numbers by parity and by 1–10 and 11–20, boundaries included', () => {
    expect(fieldInZone('even', 2, 'double')).toBe(true);
    expect(fieldInZone('even', 3, 'double')).toBe(false);
    expect(fieldInZone('odd', 3, 'double')).toBe(true);
    expect(fieldInZone('odd', 20, 'double')).toBe(false);
    expect(fieldInZone('low', 10, 'treble')).toBe(true);
    expect(fieldInZone('low', 11, 'treble')).toBe(false);
    expect(fieldInZone('high', 11, 'treble')).toBe(true);
    expect(fieldInZone('high', 10, 'treble')).toBe(false);
    expect(fieldInZone('low', 1, 'innerSingle')).toBe(true);
    expect(fieldInZone('high', 20, 'innerSingle')).toBe(true);
  });

  it('counts only the big single for Big singles and only doubles and trebles for the last one', () => {
    expect(fieldInZone('bigSingles', 7, 'outerSingle')).toBe(true);
    expect(fieldInZone('bigSingles', 7, 'innerSingle')).toBe(false);
    expect(fieldInZone('bigSingles', 7, 'double')).toBe(false);
    expect(fieldInZone('doublesTrebles', 7, 'double')).toBe(true);
    expect(fieldInZone('doublesTrebles', 7, 'treble')).toBe(true);
    expect(fieldInZone('doublesTrebles', 7, 'outerSingle')).toBe(false);
    expect(fieldInZone('doublesTrebles', 7, 'innerSingle')).toBe(false);
  });

  it('keeps the bull and the 25 for the bull zone alone', () => {
    for (const target of ['top', 'bottom', 'left', 'right', 'even', 'odd', 'low', 'high', 'bigSingles', 'doublesTrebles'] as const) {
      expect(fieldInZone(target, 25, 'bull'), target).toBe(false);
      expect(fieldInZone(target, 25, 'outerBull'), target).toBe(false);
    }
    expect(fieldInZone('bull', 25, 'bull')).toBe(true);
    expect(fieldInZone('bull', 25, 'outerBull')).toBe(true);
    expect(fieldInZone('bull', 20, 'double')).toBe(false);
  });

  it('tells the big single from the small one by coords, and takes one without coords as big', () => {
    const big = { x: 0.8, y: 0 }, small = { x: 0.3, y: 0 };
    const s20 = parseDart('S20')!;
    expect(inZone('bigSingles', { dart: s20, coords: big })).toBe(true);
    expect(inZone('bigSingles', { dart: s20, coords: small })).toBe(false);
    expect(inZone('bigSingles', { dart: s20 })).toBe(true);
    // The inner single still counts for the number zones.
    expect(inZone('top', { dart: s20, coords: small })).toBe(true);
  });

  it('reads a dart as a zone hit: a miss never, bulls only in the bull zone', () => {
    expect(inZone('even', { dart: parseDart('M')! })).toBe(false);
    expect(inZone('bull', { dart: parseDart('M')! })).toBe(false);
    expect(inZone('bull', { dart: parseDart('Bull')! })).toBe(true);
    expect(inZone('bull', { dart: parseDart('25')! })).toBe(true);
    expect(inZone('odd', { dart: parseDart('25')! })).toBe(false);
    expect(inZone('doublesTrebles', { dart: parseDart('Bull')! })).toBe(false);
    expect(inZone('doublesTrebles', { dart: parseDart('D3')! })).toBe(true);
  });
});

describe('halve-it: points and halving', () => {
  it('starts on 0 in round 1 with the first zone and the game named', () => {
    const v = view([]);
    expect(v.totals).toEqual([0]);
    expect(v.round).toBe(0);
    expect(v.targets[0]).toBe(T[0]);
    expect(v.hero.caption).toContain('Round 1 / 6');
    expect(halveit.describe(o, 1)).toBe('Halve-It · 6 rounds');
    expect(halveit.describe(o9, 1)).toBe('Halve-It · 9 rounds');
  });

  it('adds the points of every dart in the zone, doubles and trebles included', () => {
    const v = halveit.view([seed(), d(IN[T[0]]), d(IN[T[0]]), d('M')], 1, o);
    expect(v.totals).toEqual([2 * gain(T[0])]);
    expect(v.visit.good).toEqual([true, true, false]);
    expect(v.darts).toEqual([{ points: gain(T[0]), inZone: true }, { points: gain(T[0]), inZone: true }, { points: 0, inZone: false }]);
    expect(halveit.view([seed(), ...hit(T[0]), d('M')], 1, o).totals).toEqual([gain(T[0])]);
  });

  it('scores the bull 50 and the outer bull 25 in the bull round', () => {
    const upTo5 = allHits(5);
    const base = view(upTo5).totals[0];
    expect(view([...upTo5, d('Bull'), d('25'), d('M')]).totals).toEqual([base + 75]);
  });

  it('halves the total with no dart in the zone, rounding down', () => {
    const first = gain(T[0]);
    const v = view([...hit(T[0]), d('M'), d('M'), d('M')]);
    expect(v.totals).toEqual([Math.floor(first / 2)]);
    expect(v.halved).toEqual({ from: first, to: Math.floor(first / 2) });
  });

  it('rounds an odd total down when halving', () => {
    const odd = ['S1', 'S3', 'S5', 'S7', 'S9', 'S11', 'S13', 'S15', 'S17', 'S19'].find(x => inZone(T[0], { dart: parseDart(x)! }));
    expect(odd, 'the first zone has an odd single').toBeDefined();
    const n = value(parseDart(odd!)!);
    const v = view([d(odd!), d('M'), d('M'), next, d('M'), d('M'), d('M')]);
    expect(v.totals).toEqual([(n - 1) / 2]);
    expect(v.halved).toEqual({ from: n, to: (n - 1) / 2 });
  });

  it('leaves 0 at 0 when a blank visit halves it', () => {
    const v = view([d('M'), d('M'), d('M')]);
    expect(v.totals).toEqual([0]);
    expect(v.halved).toEqual({ from: 0, to: 0 });
    expect(v.history[0]).toEqual([{ gained: 0, halved: true }]);
  });

  it('halves only when the visit is complete, not after the first misses', () => {
    const mid = view([...hit(T[0]), d('M'), d('M')]);
    expect(mid.totals).toEqual([gain(T[0])]);
    expect(mid.halved).toBeNull();
    expect(mid.visit.verdict).toBeNull();
    const done = view([...hit(T[0]), d('M'), d('M'), d('M')]);
    expect(done.halved).toEqual({ from: gain(T[0]), to: Math.floor(gain(T[0]) / 2) });
  });

  it('halves a visit closed early with misses filled in', () => {
    const v = view([...hit(T[0]), d('M'), next]);
    expect(v.totals).toEqual([Math.floor(gain(T[0]) / 2)]);
    expect(v.history[0].at(-1)).toEqual({ gained: 0, halved: true });
  });

  it('does not halve a visit with a dart in the zone even when the other two miss', () => {
    const v = view(hit(T[0]));
    expect(v.totals).toEqual([gain(T[0])]);
    expect(v.halved).toBeNull();
    expect(v.history[0]).toEqual([{ gained: gain(T[0]), halved: false }]);
  });

  it('judges a dart against the zone of its own round', () => {
    // A dart in round 2's zone but off round 1's zone does not score in round 1 (and the reverse).
    const a = T[0], b = T[1];
    const offA = ['S20', 'S19', 'S10', 'S3', 'D20', 'T19', 'M', 'Bull'].find(s => !inZone(a, { dart: parseDart(s)! }) && inZone(b, { dart: parseDart(s)! }));
    expect(offA, 'seed 7 needs a dart in the second zone only').toBeDefined();
    const v = view([d(offA!), d('M'), d('M'), next, d(offA!)]);
    expect(v.totals[0]).toBe(value(parseDart(offA!)!));
  });
});

describe('halve-it: rounds and winners', () => {
  const sums = (n: number) => T.slice(0, n).reduce((a, t) => a + gain(t), 0);

  it('plays one visit per player in a round, the round index following the player up', () => {
    const v = view(hit(T[0]), 2);
    expect(v.current).toBe(1);
    expect(v.round).toBe(0);
    const w = view([...hit(T[0]), ...hit(T[0])], 2);
    expect(w.current).toBe(0);
    expect(w.round).toBe(1);
    expect(w.hero.caption).toContain('Round 2 / 6');
  });

  it('ends after the last round of the last player and names the highest total', () => {
    // Player 0 hits every round, player 1 none: interleave visit by visit.
    const inter: TurnEvent[] = [];
    for (let r = 0; r < 6; r++) inter.push(...hit(T[r]), ...blank());
    const v = view(inter, 2);
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([0]);
    expect(v.totals).toEqual([sums(6), 0]);
    expect(v.round).toBe(5);
    expect(v.result).toBe(`${sums(6)} points`);
  });

  it('is not over before the last player has thrown the last round', () => {
    const inter: TurnEvent[] = [];
    for (let r = 0; r < 5; r++) inter.push(...hit(T[r]), ...hit(T[r]));
    inter.push(...hit('bull'));
    const v = view(inter, 2);
    expect(v.phase).toBe('throwing');
    expect(v.current).toBe(1);
  });

  it('shares the win on a tie', () => {
    const inter: TurnEvent[] = [];
    for (let r = 0; r < 6; r++) inter.push(...hit(T[r]), ...hit(T[r]));
    const v = view(inter, 2);
    expect(v.winners).toEqual([0, 1]);
    expect(v.result).toContain('Shared win');
    expect(kinds(inter, 2)).toContain('matchWon');
  });

  it('plays 9 rounds when asked and ends the solo game on the last', () => {
    const solo = Array.from({ length: 8 }, (_, i) => hit(T9[i])).flat();
    expect(view(solo, 1, o9).phase).toBe('throwing');
    const v = view([...solo, ...hit('bull')], 1, o9);
    expect(v.phase).toBe('matchWon');
    expect(v.targets).toEqual(T9);
    expect(v.winners).toEqual([0]);
  });

  it('keeps the finished rounds of every player in the history', () => {
    const v = view([...hit(T[0]), ...blank()], 2);
    expect(v.history[0]).toEqual([{ gained: gain(T[0]), halved: false }]);
    expect(v.history[1]).toEqual([{ gained: 0, halved: true }]);
  });

  it('counts halvings and darts per player in the stats', () => {
    const v = view([...hit(T[0]), ...blank(), ...blank(), ...hit(T[1])], 2);
    expect(v.stats).toEqual([{ halved: 1, darts: 6 }, { halved: 1, darts: 6 }]);
  });

  it('gives the place by total at the end, equal totals sharing it', () => {
    expect(view([...hit(T[0]), ...blank()], 2).stats.map(x => x.place)).toEqual([undefined, undefined]);
    expect(view([...hit(T[0]), ...blank(), end], 2).stats.map(x => x.place)).toEqual([1, 2]);
    expect(view([...blank(), ...blank(), end], 2).stats.map(x => x.place)).toEqual([1, 1]);
  });
});

describe('halve-it: End match', () => {
  it('ends it as won by the highest total so far, ties sharing', () => {
    const log = [...hit(T[0]), ...blank(), end];
    const v = view(log, 2);
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([0]);
    const tie = view([...hit(T[0]), ...hit(T[0]), end], 2);
    expect(tie.winners).toEqual([0, 1]);
  });

  it('gives a solo player the win but nothing for the record before the last round', () => {
    const v = view([...hit(T[0]), end]);
    expect(v.winners).toEqual([0]);
    expect(v.scores).toEqual([null]);
  });

  it('takes the end back with an undo', () => {
    expect(view([...hit(T[0]), end, undo]).phase).toBe('throwing');
  });
});

describe('halve-it: removal', () => {
  it('leaves the removed player out of the ranking and of the turns', () => {
    const log = [...hit(T[0]), ...hit(T[0]), remove(1), ...hit(T[0])];
    const v = view(log, 3);
    expect(v.removed).toEqual([null, 'match', null]);
    // Player 2 has played round 1, so player 0 is up for round 2; after that player 1 is skipped.
    expect(v.current).toBe(0);
    expect(view([...log, ...hit(T[1])], 3).current).toBe(2);
    expect(v.winners).toEqual([]);
  });

  it('ends the game once everyone left has played every round, the removed one not winning', () => {
    const log: TurnEvent[] = [...hit(T[0]), ...hit(T[0]), remove(0)];
    for (let r = 0; r < 5; r++) log.push(...hit(T[r + 1]));
    // Player 0 had a visit on 1 point more than 1 would, yet cannot win after removal.
    const v = view(log, 2);
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([1]);
  });

  it('does not halve the visit a removal cut short', () => {
    const v = view([d('M'), remove(0)], 2);
    expect(v.history[0]).toEqual([]);
    expect(v.totals[0]).toBe(0);
  });
});

describe('halve-it: the halved Moment and the turn card', () => {
  it('raises halved on the visit that halves and not on one that scores', () => {
    expect(kinds(hit(T[0]))).not.toContain('halved');
    const log = [...hit(T[0]), ...blank()];
    const fx = halveit.happenings([seed(), ...log], 1, o);
    expect(fx.filter(h => h.fact.kind === 'game' && h.fact.event === 'halved').map(h => h.slot)).toEqual(['V2:halved']);
  });

  it('raises it once for each halved visit', () => {
    expect(kinds([...blank(), ...blank()]).filter(k => k === 'halved')).toHaveLength(2);
  });

  it('shows Halved! with the totals on the turn card, in the bad tone, once the visit is done', () => {
    const first = gain(T[0]);
    const v = view([...hit(T[0]), d('M'), d('M'), d('M')]);
    expect(v.visit.verdict).toEqual({ text: `Halved! ${first} → ${Math.floor(first / 2)}`, tone: 'bad' });
    expect(v.hero.note).toBe(`Halved! ${first} → ${Math.floor(first / 2)}`);
    expect(view(hit(T[0])).visit.verdict).toBeNull();
  });

  it('adds the match won Moment at the end', () => {
    const inter: TurnEvent[] = [];
    for (let r = 0; r < 6; r++) inter.push(...hit(T[r]));
    expect(kinds(inter)).toContain('matchWon');
  });
});

describe('halve-it: record, options and module', () => {
  it('keeps a solo record per round count and none with rivals', () => {
    const rec = halveit.record!;
    expect(rec.variant(o, 1)).toEqual({ key: 'halveit:6', label: 'Halve-It · 6 rounds' });
    expect(rec.variant(o9, 1)).toEqual({ key: 'halveit:9', label: 'Halve-It · 9 rounds' });
    expect(rec.variant(o, 2)).toBeNull();
    expect(rec.better).toBe('higher');
  });

  it('gives the record score of a solo game played to the end', () => {
    const solo = Array.from({ length: 6 }, (_, i) => hit(T[i])).flat();
    const v = view(solo);
    expect(v.scores).toEqual([T.reduce((a, t) => a + gain(t), 0)]);
    expect(view(solo, 2).scores).toEqual([null, null]);
  });

  const bound = (log: TurnEvent[], players = 1, p = 0, opts = o) => halveit.record!.bound!(view(log, players, opts), p, opts);
  const rest = (from: number, opts = o) => drawTargets(SEED, opts.rounds).slice(from).reduce((a, t) => a + 3 * (t === 'bull' ? 50 : 60), 0);

  it('bounds the score by the highest dart in every dart left', () => {
    expect(bound([])).toBe(rest(0));
    expect(bound([], 1, 0, o9)).toBe(rest(0, o9));
    // Two darts of round 1 left, then the other rounds.
    expect(bound([d(IN[T[0]])])).toBe(gain(T[0]) + 2 * 60 + rest(1));
    expect(bound(hit(T[0]))).toBe(gain(T[0]) + rest(1));
  });

  it('counts the bull round at 50 a dart and drops what a halving took', () => {
    expect(bound(allHits(5))).toBe(view(allHits(5)).totals[0] + 150);
    expect(bound(blank())).toBe(0 + rest(1));
  });

  it('bounds a player who is not up by his own rounds, and a finished game by its score', () => {
    expect(bound(hit(T[0]), 2, 0)).toBe(gain(T[0]) + rest(1));
    expect(bound(hit(T[0]), 2, 1)).toBe(rest(0));
    const solo = Array.from({ length: 6 }, (_, i) => hit(T[i])).flat();
    expect(bound(solo)).toBe(view(solo).totals[0]);
  });

  it('takes 1 to 8 players in the party group with 6 or 9 rounds', () => {
    expect(halveit.minPlayers).toBe(1);
    expect(halveit.maxPlayers).toBe(8);
    expect(halveit.group).toBe('party');
    expect(halveit.name).toBe('Halve-It');
    expect(halveit.defaults.rounds).toBe(6);
    expect(halveit.normalizeOptions({ rounds: 9 })).toMatchObject({ rounds: 9 });
    expect(halveit.normalizeOptions({ rounds: 7 })).toMatchObject({ rounds: 6 });
  });

  it('compacts a finished game to one record', () => {
    const inter: TurnEvent[] = [];
    for (let r = 0; r < 6; r++) inter.push(...hit(T[r]), ...blank());
    expect(halveit.compact([seed(), ...inter], 2, o)).toHaveLength(1);
  });
});
