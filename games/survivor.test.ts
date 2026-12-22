import { describe, expect, it } from 'vitest';
import { parseDart } from './darts.ts';
import { BOARD_ORDER, deal, survivor } from './survivor.ts';
import type { SurvivorOptions, SurvivorView } from './survivor.ts';
import type { TurnEvent } from './turns.ts';
import { seeded } from './turns.ts';

let clock = 0;
const d = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const undo: TurnEvent = { t: 'undo' };
const end: TurnEvent = { t: 'end' };
const remove = (player: number): TurnEvent => ({ t: 'remove', player, scope: 'match' });
const SEED = 11;
const seed = (n = SEED): TurnEvent => ({ t: 'seed', seed: n });
const o = survivor.defaults;
const view = (log: TurnEvent[], players = 2, opts: SurvivorOptions = o, s = SEED): SurvivorView => survivor.view([seed(s), ...log], players, opts);
/** Sectors a player owns in the view. */
const wedge = (v: SurvivorView, p: number) => v.owner.flatMap((x, n) => (x === p ? [n] : []));
/** A visit of three darts and Takeout. */
const visit = (...s: string[]): TurnEvent[] => [...s.map(d), next];
/** Misses for a whole round of `players` players. */
const passRound = (players: number): TurnEvent[] => Array.from({ length: players }, () => visit('MISS', 'MISS', 'MISS')).flat();
const rounds = (n: number, players: number) => Array.from({ length: n }, () => passRound(players)).flat();

describe('survivor split', () => {
  it('splits all 20 numbers into one run of neighbours per player, remainder to the first', () => {
    for (let n = 2; n <= 8; n++) {
      for (let s = 1; s <= 30; s++) {
        const owner = deal(seeded(s), [...Array(n).keys()]);
        expect(owner[0]).toBeNull();
        expect(owner.slice(1).every(x => x !== null), `n=${n} seed ${s}: every number owned`).toBe(true);
        const ring = BOARD_ORDER.map(x => owner[x]!);
        // One run per player: going round the ring the owner changes exactly n times.
        expect(ring.filter((x, i) => x !== ring[(i + 1) % 20]), `n=${n} seed ${s}`).toHaveLength(n);
        const sizes = Array.from({ length: n }, (_, p) => ring.filter(x => x === p).length);
        const base = Math.floor(20 / n), extra = 20 % n;
        expect(sizes.filter(x => x === base + 1)).toHaveLength(extra);
        expect(sizes.filter(x => x === base)).toHaveLength(n - extra);
      }
    }
  });

  it('gives 3 players 7, 7 and 6 numbers', () => {
    const v = view([], 3);
    expect([0, 1, 2].map(p => wedge(v, p).length).sort()).toEqual([6, 7, 7]);
  });

  it('starts at a random place and order, varying with the seed', () => {
    const owners = new Set(Array.from({ length: 20 }, (_, s) => JSON.stringify(view([], 3, o, s + 1).owner)));
    expect(owners.size).toBeGreaterThan(10);
  });

  it('shows the same split from the same seed, after undo and after a fix', () => {
    const v = view([]);
    expect(view([]).owner).toEqual(v.owner);
    expect(view([d('S1'), undo]).owner).toEqual(v.owner);
    expect(view([d('S1'), { t: 'fix', index: 0, dart: parseDart('T20')! }]).owner).toEqual(v.owner);
  });

  it('keeps the wedges of the round while its visits are on screen and draws new ones for every round', () => {
    const v1 = view([]);
    const mid = view([...visit('MISS', 'MISS', 'MISS'), d('MISS')]);
    expect(mid.round).toBe(1);
    expect(mid.owner).toEqual(v1.owner);
    // Player 1's visit is finished but not closed: still round 1, its wedges.
    const open = view([...visit('MISS', 'MISS', 'MISS'), d('MISS'), d('MISS'), d('MISS')]);
    expect(open.round).toBe(1);
    expect(open.owner).toEqual(v1.owner);
    const after = view(passRound(2));
    expect(after.round).toBe(2);
    expect(after.darts).toEqual([]);
    expect(after.owner.slice(1).every(x => x !== null)).toBe(true);
    // Across seeds the second round differs from the first.
    const differs = Array.from({ length: 10 }, (_, s) => JSON.stringify(view(passRound(2), 2, o, s + 1).owner) !== JSON.stringify(view([], 2, o, s + 1).owner));
    expect(differs.filter(Boolean).length).toBeGreaterThan(5);
  });

  it('draws round 2 the same whatever happened in round 1, so a fix of a round-1 dart does not move it', () => {
    const a = view(passRound(2));
    const b = view([...visit('S5', 'MISS', 'MISS'), ...visit('MISS', 'MISS', 'MISS')]);
    expect(b.owner).toEqual(a.owner);
  });
});

describe('survivor darts', () => {
  it('scores 1, 2, 3 for single, double, treble in the own wedge', () => {
    const n = wedge(view([]), 0)[0];
    const v = view([d(`S${n}`), d(`D${n}`), d(`T${n}`)]);
    expect(v.darts).toEqual([{ delta: 1, player: 0 }, { delta: 2, player: 0 }, { delta: 3, player: 0 }]);
    expect(v.scores).toEqual([6, 0]);
    expect(v.taken).toEqual([0, 0]);
  });

  it('takes the same from the rival, never from the thrower', () => {
    const v0 = view([]);
    const n = wedge(v0, 1)[0];
    const v = view([d(`S${n}`), d(`D${n}`)]);
    expect(v.scores).toEqual([0, 0]);
    expect(v.darts).toEqual([{ delta: 0, player: 1 }, { delta: 0, player: 1 }]);
    // Player 1 scores in his own wedge.
    const own1 = wedge(v0, 1)[0];
    const log = [...visit('MISS', 'MISS', 'MISS'), ...visit(`T${own1}`, 'MISS', 'MISS')];
    expect(view(log).scores).toEqual([0, 3]);
  });

  it('takes from a rival in the same round', () => {
    // 3 players, so player 0 can hit player 1 after he scored; the order of play is 0, 1, 2.
    const v0 = view([], 3);
    const own1 = wedge(v0, 1)[0];
    const r = view([...visit('MISS', 'MISS', 'MISS'), ...visit(`D${own1}`, 'MISS', 'MISS'), ...visit(`S${own1}`, 'MISS', 'MISS')], 3);
    expect(r.scores).toEqual([0, 1, 0]);
    expect(r.taken).toEqual([0, 0, 1]);
  });

  it('floors a rival at 0 and counts only what was really taken', () => {
    const v0 = view([], 3);
    const own1 = wedge(v0, 1)[0];
    // Player 1 has 1 point, player 2 throws a treble at him: takes 1, then another dart finds 0.
    const log = [...visit('MISS', 'MISS', 'MISS'), ...visit(`S${own1}`, 'MISS', 'MISS'), d(`T${own1}`), d(`T${own1}`)];
    const v = view(log, 3);
    expect(v.scores).toEqual([0, 0, 0]);
    expect(v.taken).toEqual([0, 0, 1]);
    expect(v.darts.map(x => x.delta)).toEqual([-1, 0]);
  });

  it('gives a bull or 25 +3 to the thrower, whatever the multiplier', () => {
    expect(view([d('Bull')]).darts).toEqual([{ delta: 3, player: 0 }]);
    expect(view([d('25')]).scores).toEqual([3, 0]);
    expect(view([d('Bull'), d('25')]).scores).toEqual([6, 0]);
  });

  it('does nothing on a miss', () => {
    const v = view([d('MISS')]);
    expect(v.darts).toEqual([{ delta: 0, player: null }]);
    expect(v.scores).toEqual([0, 0]);
    expect(survivor.happenings([seed(), d('MISS')], 2, o).filter(h => h.fact.kind === 'game')).toEqual([]);
  });

  it('counts darts and leaves out the misses filled in at Takeout', () => {
    const n = wedge(view([]), 0)[0];
    const v = view([d(`S${n}`), next, ...visit('S1')]);
    expect(v.stats.map(x => x.darts)).toEqual([1, 1]);
    expect(v.stats.map(x => x.taken)).toEqual([0, 0]);
  });
});

describe('survivor sabotage', () => {
  const log = (dart: string, p = 1) => {
    const n = wedge(view([]), p)[0];
    return [d(dart.replace('#', String(n)))];
  };
  const sab = (l: TurnEvent[]) => survivor.happenings([seed(), ...l], 2, o).filter(h => h.fact.kind === 'game' && h.fact.event === 'sabotage');

  it('fires on a treble in a rival wedge, even at 0 points', () => {
    expect(sab(log('T#'))).toEqual([{ slot: 'V1D1:sabotage', fact: { kind: 'game', event: 'sabotage' } }]);
  });

  it('does not fire on a single or a double in a rival wedge, nor on a treble in your own', () => {
    expect(sab(log('S#'))).toEqual([]);
    expect(sab(log('D#'))).toEqual([]);
    expect(sab(log('T#', 0))).toEqual([]);
    expect(sab([d('Bull')])).toEqual([]);
  });

  it('is gone with the dart on Undo and on a fix to a single', () => {
    expect(sab([...log('T#'), undo])).toEqual([]);
    const n = wedge(view([]), 1)[0];
    expect(sab([...log('T#'), { t: 'fix', index: 0, dart: parseDart(`S${n}`)! }])).toEqual([]);
  });
});

describe('survivor rounds and result', () => {
  it('plays 5 rounds by default and ends after the last visit of the fifth', () => {
    expect(o.rounds).toBe(5);
    const almost = view(rounds(4, 2).concat(visit('MISS', 'MISS', 'MISS')));
    expect(almost.phase).toBe('throwing');
    expect(almost.round).toBe(5);
    const v = view(rounds(5, 2));
    expect(v.phase).toBe('matchWon');
    expect(v.round).toBe(5);
    expect(v.rounds).toBe(5);
  });

  it('plays 10 rounds when asked', () => {
    const o10 = survivor.normalizeOptions({ rounds: 10 });
    expect(view(rounds(5, 2), 2, o10).phase).toBe('throwing');
    expect(view(rounds(10, 2), 2, o10).phase).toBe('matchWon');
    expect(survivor.normalizeOptions({ rounds: 7 }).rounds).toBe(5);
  });

  it('lets every player throw one visit a round, in the playing order', () => {
    const v = view([...visit('MISS', 'MISS', 'MISS')], 3);
    expect(v.current).toBe(1);
    expect(view(passRound(3), 3).current).toBe(0);
  });

  it('gives the win to the highest score', () => {
    const n = wedge(view([]), 0)[0];
    const v = view([...visit(`T${n}`, 'MISS', 'MISS'), ...visit('MISS', 'MISS', 'MISS'), ...rounds(4, 2)]);
    expect(v.phase).toBe('matchWon');
    expect(v.scores).toEqual([3, 0]);
    expect(v.winners).toEqual([0]);
    expect(v.result).toBe('3 points');
    expect(survivor.happenings([seed(), ...[...visit(`T${n}`, 'MISS', 'MISS'), ...visit('MISS', 'MISS', 'MISS'), ...rounds(4, 2)]], 2, o).some(h => h.fact.kind === 'matchWon')).toBe(true);
  });

  it('shares the win on a tie, also at 0', () => {
    const v = view(rounds(5, 2));
    expect(v.winners).toEqual([0, 1]);
  });

  it('ends a saved match like the last round: highest wins, ties share, none before a dart', () => {
    const n = wedge(view([]), 1)[0];
    const log = [...visit('MISS', 'MISS', 'MISS'), ...visit(`S${n}`, 'MISS', 'MISS')];
    const v = view([...log, end]);
    expect(v.phase).toBe('matchWon');
    expect(v.scores).toEqual([0, 1]);
    expect(v.winners).toEqual([1]);
    expect(view([...visit('Bull', 'MISS', 'MISS'), ...visit('Bull', 'MISS', 'MISS'), end]).winners).toEqual([0, 1]);
    expect(view([end]).winners).toEqual([]);
    expect(view([...log, end, undo]).phase).toBe('throwing');
  });

  it('stops taking darts once the game is over', () => {
    const v = view([...rounds(5, 2), d('Bull')]);
    expect(v.scores).toEqual([0, 0]);
  });
});

describe('survivor removal', () => {
  it('leaves a removed player out of the next round: his numbers go to the others', () => {
    const before = view(passRound(3), 3);
    expect(wedge(before, 2).length).toBeGreaterThan(0);
    const v = view([...visit('MISS', 'MISS', 'MISS'), ...visit('MISS', 'MISS', 'MISS'), remove(2)], 3);
    // Removed after player 1 but before player 2 threw: round 1 keeps its wedges, he just does not throw.
    expect(v.removed).toEqual([null, null, 'match']);
    expect(v.round).toBe(2);
    expect(wedge(v, 2)).toEqual([]);
    expect([0, 1].map(p => wedge(v, p).length)).toEqual([10, 10]);
    expect(v.current).toBe(0);
  });

  it('removed between rounds: no wedge, skipped in the order', () => {
    const v = view([...passRound(3), remove(1)], 3);
    expect(wedge(v, 1)).toEqual([]);
    expect([0, 2].map(p => wedge(v, p).length)).toEqual([10, 10]);
    const after = view([...passRound(3), remove(1), ...visit('MISS', 'MISS', 'MISS')], 3);
    expect(after.current).toBe(2);
  });

  it('never wins after removal, and Save counts the others', () => {
    const n = wedge(view([], 3), 1)[0];
    const log = [...visit('MISS', 'MISS', 'MISS'), ...visit(`T${n}`, 'MISS', 'MISS'), ...visit(`T${wedge(view([], 3), 2)[0]}`, 'MISS', 'MISS'), remove(1), end];
    const v = view(log, 3);
    expect(v.scores).toEqual([0, 3, 3]);
    expect(v.winners).toEqual([2]);
  });

  it('plays on after a removal mid-round to the last round', () => {
    const v = view([...visit('MISS', 'MISS', 'MISS'), remove(1), ...visit('MISS', 'MISS', 'MISS')], 3);
    // Player 2 finished the round without player 1: round 2 is dealt to 0 and 2.
    expect(v.phase).toBe('throwing');
    expect(v.round).toBe(2);
    expect(v.current).toBe(0);
    expect(wedge(v, 1)).toEqual([]);
  });
});

describe('survivor module', () => {
  it('describes itself and fits the party group', () => {
    expect(survivor.describe(o, 3)).toBe('Survivor · 5 rounds');
    expect(survivor.describe({ ...o, rounds: 10 }, 3)).toBe('Survivor · 10 rounds');
    expect(survivor.group).toBe('party');
    expect(survivor.minPlayers).toBe(2);
    expect(survivor.maxPlayers).toBe(8);
    expect(survivor.record).toBeUndefined();
  });

  it('shows score and taken on the rows and in the stats', () => {
    const m = wedge(view([], 3), 0)[0];
    const v = view([...visit(`T${m}`, 'MISS', 'MISS'), ...visit(`D${m}`, 'MISS', 'MISS'), ...visit('MISS', 'MISS', 'MISS')], 3);
    expect(v.rows.map(r => r.value)).toEqual(['1', '0', '0']);
    expect(v.stats).toEqual([{ taken: 0, darts: 3 }, { taken: 2, darts: 3 }, { taken: 0, darts: 3 }]);
  });

  it('gives the place by score at the end, equal scores sharing it', () => {
    const m = wedge(view([], 3), 1)[0];
    const log = [...passRound(1), ...visit(`T${m}`, 'MISS', 'MISS'), ...passRound(1)];
    expect(view(log, 3).stats.map(x => x.place)).toEqual([undefined, undefined, undefined]);
    expect(view([...log, end], 3).stats.map(x => x.place)).toEqual([2, 1, 2]);
  });
});
