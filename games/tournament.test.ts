import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from './i18n.ts';
import type { Entrant, Result } from './tournament.ts';
import { LIMITS, advanceNote, bracketOrder, readyMatches, roundName, tournamentView } from './tournament.ts';

afterEach(() => setLang('en'));

const entrants = (n: number, withdrawn: number[] = []): Entrant[] => Array.from({ length: n }, (_, i) => ({ seed: i + 1, withdrawn: withdrawn.includes(i + 1) }));
const res = (slot: string, winner: number, loser: number, winnerLegs = 2, loserLegs = 0): Result => ({ slot, winner, loser, winnerLegs, loserLegs });
const cup = (n: number, results: Result[] = [], withdrawn: number[] = []) => tournamentView('cup', entrants(n, withdrawn), results);
const league = (n: number, results: Result[] = [], withdrawn: number[] = [], pick?: number[] | null) => tournamentView('league', entrants(n, withdrawn), results, pick);
const slot = (v: ReturnType<typeof cup>, s: string) => v.matches.find((m) => m.slot === s)!;

describe('bracketOrder', () => {
  it('seeds the standard way', () => {
    expect(bracketOrder(2)).toEqual([1, 2]);
    expect(bracketOrder(4)).toEqual([1, 4, 2, 3]);
    expect(bracketOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
  });
  it('pairs neighbours to a constant sum and keeps 1 and 2 on opposite halves', () => {
    const o = bracketOrder(16);
    for (let i = 0; i < 16; i += 2) expect(o[i] + o[i + 1]).toBe(17);
    expect(o.indexOf(1)).toBeLessThan(8);
    expect(o.indexOf(2)).toBeGreaterThanOrEqual(8);
  });
});

describe('Cup bracket and byes', () => {
  it.each([3, 5, 6, 7, 9, 17, 31, 32])('n=%i: byes fill the gap, go to the top seeds, and nobody meets an empty place in round 2', (n) => {
    const v = cup(n);
    let size = 2;
    while (size < n) size *= 2;
    const r1 = v.matches.filter((m) => m.round === 1);
    expect(v.rounds).toBe(Math.log2(size));
    expect(r1).toHaveLength(size / 2);
    const byes = r1.filter((m) => m.state === 'bye');
    expect(byes).toHaveLength(size - n);
    expect(byes.map((m) => m.winner).sort((a, b) => a! - b!)).toEqual(Array.from({ length: size - n }, (_, i) => i + 1));
    for (const m of byes) expect([m.a, m.b].filter((s) => s === null)).toHaveLength(1);
    for (const m of r1.filter((x) => x.state !== 'bye')) expect(m.state).toBe('ready');
    for (const m of v.matches.filter((x) => x.round === 2)) expect(m.state).not.toBe('walkover');
    // every player plays exactly one place in round 1
    expect(r1.flatMap((m) => [m.a, m.b]).filter((s) => s !== null).sort((a, b) => a! - b!)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
  });

  it('lays out 6 players: 1 and 2 have byes, 4-5 and 3-6 are ready, round 2 waits', () => {
    const v = cup(6);
    expect(v.matches.map((m) => [m.slot, m.a, m.b, m.state])).toEqual([
      ['R1M1', 1, null, 'bye'],
      ['R1M2', 4, 5, 'ready'],
      ['R1M3', 2, null, 'bye'],
      ['R1M4', 3, 6, 'ready'],
      ['R2M1', 1, null, 'waiting'],
      ['R2M2', 2, null, 'waiting'],
      ['R3M1', null, null, 'waiting'],
    ]);
    expect(slot(v, 'R3M1').final).toBe(true);
    expect(v.matches.filter((m) => m.final)).toHaveLength(1);
    expect(v.done).toBe(false);
    expect(v.winners).toBeNull();
    expect(v.table).toEqual([]);
  });

  it('sends a winner to R{r+1}M{ceil(i/2)}: a for odd i, b for even i; ready once both are known', () => {
    let v = cup(6, [res('R1M2', 5, 4, 2, 1)]);
    expect(slot(v, 'R1M2')).toMatchObject({ state: 'played', winner: 5, legs: [1, 2] });
    expect(slot(v, 'R2M1')).toMatchObject({ a: 1, b: 5, state: 'ready' });
    expect(slot(v, 'R2M2')).toMatchObject({ a: 2, b: null, state: 'waiting' });
    v = cup(6, [res('R1M4', 3, 6, 2, 1)]);
    expect(slot(v, 'R2M2')).toMatchObject({ a: 2, b: 3, state: 'ready' });
    expect(slot(v, 'R2M1')).toMatchObject({ b: null, state: 'waiting' });
  });

  it('maps legs to sides a and b whichever side won', () => {
    const v = cup(4, [res('R1M2', 3, 2, 3, 1)]);
    expect(slot(v, 'R1M2')).toMatchObject({ a: 2, b: 3, winner: 3, legs: [1, 3] });
  });

  it('plays a full 8-player Cup to a winner and a podium with two 3rd places', () => {
    const v = cup(8, [
      res('R1M1', 1, 8), res('R1M2', 4, 5), res('R1M3', 2, 7), res('R1M4', 3, 6),
      res('R2M1', 1, 4), res('R2M2', 3, 2),
      res('R3M1', 3, 1, 3, 2),
    ]);
    expect(v.done).toBe(true);
    expect(v.winners).toEqual([3]);
    expect(v.podium).toEqual([[3], [1], [4, 2]]);
    expect(v.tie).toBeNull();
  });

  it('is not done until the final is decided', () => {
    const v = cup(4, [res('R1M1', 1, 4), res('R1M2', 2, 3)]);
    expect(v.done).toBe(false);
    expect(v.winners).toBeNull();
    expect(v.podium).toEqual([]);
  });

  it('gives a 3-player Cup one semi-final loser for 3rd place', () => {
    const v = cup(3, [res('R1M2', 3, 2), res('R2M1', 1, 3)]);
    expect(v.winners).toEqual([1]);
    expect(v.podium).toEqual([[1], [3], [2]]);
  });
});

describe('Cup walkovers', () => {
  it('awards a walkover at once when a known pair has a withdrawn player', () => {
    const v = cup(4, [], [3]);
    expect(slot(v, 'R1M2')).toMatchObject({ state: 'walkover', winner: 2, legs: null });
    expect(slot(v, 'R2M1')).toMatchObject({ a: null, b: 2, state: 'waiting' });
    expect(readyMatches(v).map((m) => m.slot)).toEqual(['R1M1']);
  });

  it('awards a walkover later, when the opponent is known', () => {
    const results = [res('R1M1', 1, 4), res('R1M2', 2, 3)];
    expect(slot(cup(4, results), 'R2M1').state).toBe('ready');
    const v = cup(4, results, [2]);
    expect(slot(v, 'R2M1')).toMatchObject({ state: 'walkover', winner: 1 });
    expect(v.done).toBe(true);
    expect(v.winners).toEqual([1]);
    expect(v.podium).toEqual([[1], [2], [4, 3]]);
  });

  it('keeps a withdrawn player waiting while the opponent is unknown', () => {
    const v = cup(4, [res('R1M1', 1, 4)], [1]);
    // 1 is withdrawn but R1M2 is still open: R2M1 has b unknown, so nobody wins by walkover yet
    expect(slot(v, 'R2M1')).toMatchObject({ a: 1, b: null, state: 'waiting' });
  });

  it('keeps a played match played after the winner withdraws', () => {
    const v = cup(4, [res('R1M1', 1, 4)], [1, 4]);
    expect(slot(v, 'R1M1')).toMatchObject({ state: 'played', winner: 1, legs: [2, 0] });
  });

  it('turns a walkover of both withdrawn into an empty place: the opponent walks over once known', () => {
    let v = cup(4, [], [1, 4]);
    expect(slot(v, 'R1M1')).toMatchObject({ state: 'walkover', winner: null });
    expect(slot(v, 'R2M1')).toMatchObject({ a: null, b: null, state: 'waiting' });
    v = cup(4, [res('R1M2', 3, 2)], [1, 4]);
    expect(slot(v, 'R2M1')).toMatchObject({ a: null, b: 3, state: 'walkover', winner: 3 });
    expect(v.winners).toEqual([3]);
    expect(v.done).toBe(true);
  });

  it('keeps a walkover once given: of two withdrawn players the one who left later takes their match', () => {
    const at = (times: Record<number, number>): Entrant[] => [1, 2, 3, 4].map((seed) => ({ seed, withdrawn: seed in times, withdrawnAt: times[seed] ?? null }));
    // 4 left first, so 1 had the walkover before leaving too: 1 goes on and 3 walks over 1, not over an empty place.
    let v = tournamentView('cup', at({ 4: 10, 1: 20 }), [res('R1M2', 3, 2)]);
    expect(slot(v, 'R1M1')).toMatchObject({ state: 'walkover', winner: 1 });
    expect(slot(v, 'R2M1')).toMatchObject({ a: 1, b: 3, state: 'walkover', winner: 3 });
    expect(v.podium).toEqual([[3], [1], [4, 2]]);
    v = tournamentView('cup', at({ 1: 10, 4: 20 }), []);
    expect(slot(v, 'R1M1')).toMatchObject({ state: 'walkover', winner: 4 });
    // The same moment (or no time) decides nothing: an empty place, as before.
    v = tournamentView('cup', at({ 1: 10, 4: 10 }), []);
    expect(slot(v, 'R1M1')).toMatchObject({ state: 'walkover', winner: null });
  });

  it('ends with no winner when everybody withdrew', () => {
    const v = cup(4, [], [1, 2, 3, 4]);
    expect(slot(v, 'R2M1')).toMatchObject({ state: 'walkover', winner: null });
    expect(v.done).toBe(true);
    expect(v.winners).toEqual([]);
    expect(v.podium).toEqual([]);
  });
});

describe('ignoring bad results', () => {
  const clean = cup(4, [res('R1M1', 1, 4)]);
  it.each([
    ['an unknown slot', res('R9M9', 1, 4)],
    ['seeds that do not fit the slot', res('R1M2', 1, 4)],
    ['the same seed twice', res('R1M2', 2, 2)],
    ['a match nobody can play yet', res('R2M1', 1, 2)],
  ])('%s', (_, r) => {
    expect(cup(4, [res('R1M1', 1, 4), r])).toEqual(clean);
  });
  it('ignores a wrong league pair and keeps the first of duplicates', () => {
    expect(league(3, [res('1-2', 1, 3)])).toEqual(league(3));
    expect(slot(league(3, [res('1-2', 1, 2), res('1-2', 2, 1)]), '1-2').winner).toBe(1);
  });
});

describe('League', () => {
  it('makes every pair ready, smaller seed first', () => {
    const v = league(4);
    expect(v.rounds).toBe(1);
    expect(v.matches.map((m) => m.slot)).toEqual(['1-2', '1-3', '1-4', '2-3', '2-4', '3-4']);
    expect(v.matches.every((m) => m.state === 'ready' && m.round === 1 && !m.final)).toBe(true);
    expect(readyMatches(v)).toHaveLength(6);
    expect(v.done).toBe(false);
    expect(v.winners).toBeNull();
    expect(v.tie).toBeNull();
    expect(v.podium).toEqual([]);
  });

  it('builds the table from wins and legs and removes played matches from the ready list', () => {
    const v = league(3, [res('1-2', 1, 2, 2, 0), res('1-3', 1, 3, 2, 1), res('2-3', 2, 3, 2, 0)]);
    expect(v.table).toEqual([
      { seed: 1, place: 1, played: 2, won: 2, lost: 0, legsFor: 4, legsAgainst: 1, withdrawn: false },
      { seed: 2, place: 2, played: 2, won: 1, lost: 1, legsFor: 2, legsAgainst: 2, withdrawn: false },
      { seed: 3, place: 3, played: 2, won: 0, lost: 2, legsFor: 1, legsAgainst: 4, withdrawn: false },
    ]);
    expect(v.done).toBe(true);
    expect(v.winners).toEqual([1]);
    expect(v.podium).toEqual([[1], [2], [3]]);
    expect(readyMatches(v)).toEqual([]);
    expect(readyMatches(league(3, [res('1-2', 1, 2)])).map((m) => m.slot)).toEqual(['1-3', '2-3']);
  });

  it('ranks by wins first, then by leg difference', () => {
    // 1 and 2 and 3 all have 1 win; the leg difference decides (1: +1, 3: 0, 2: -1).
    const v = league(3, [res('1-2', 2, 1, 2, 1), res('2-3', 3, 2, 2, 0), res('1-3', 1, 3, 2, 0)]);
    expect(v.table.map((s) => [s.seed, s.place])).toEqual([[1, 1], [3, 2], [2, 3]]);
    expect(v.winners).toEqual([1]);
    // wins beat leg difference: 1 has more wins despite a worse diff
    const w = league(3, [res('1-2', 1, 2, 2, 1), res('1-3', 1, 3, 2, 1), res('2-3', 2, 3, 3, 0)]);
    expect(w.table.map((s) => s.seed)).toEqual([1, 2, 3]);
  });

  it('breaks a two-way tie on wins and diff by the head-to-head match', () => {
    // wins 1:2 2:2 3:1 4:1, all 2:0 so the diffs match too; 2 beat 1, 3 beat 4.
    const v = league(4, [
      res('1-2', 2, 1), res('1-3', 1, 3), res('1-4', 1, 4), res('2-3', 2, 3), res('2-4', 4, 2), res('3-4', 3, 4),
    ]);
    expect(v.table.map((s) => [s.seed, s.place])).toEqual([[2, 1], [1, 2], [3, 3], [4, 4]]);
    expect(v.winners).toEqual([2]);
    expect(v.podium).toEqual([[2], [1], [3]]);
  });

  it('shares a place without a decided head-to-head (two withdrawn players, no winner of their match)', () => {
    let v = league(4, [], [3, 4]);
    expect(slot(v, '3-4')).toMatchObject({ state: 'walkover', winner: null });
    expect(v.table.map((s) => [s.seed, s.place, s.played])).toEqual([[1, 1, 2], [2, 1, 2], [3, 3, 2], [4, 3, 2]]);
    expect(v.done).toBe(false);
    v = league(4, [res('1-2', 1, 2)], [3, 4]);
    expect(v.table.map((s) => [s.seed, s.place])).toEqual([[1, 1], [2, 2], [3, 3], [4, 3]]);
    expect(v.podium).toEqual([[1], [2], [3, 4]]);
  });

  it('shares places among three players level on wins and diff (ex aequo), no head-to-head', () => {
    const v = league(3, [res('1-2', 1, 2), res('2-3', 2, 3), res('1-3', 3, 1)]);
    expect(v.table.map((s) => [s.seed, s.place])).toEqual([[1, 1], [2, 1], [3, 1]]);
    expect(v.done).toBe(true);
    expect(v.tie).toEqual([1, 2, 3]);
    expect(v.winners).toBeNull();
    expect(v.podium).toEqual([]);
  });

  it('shares places below the top and numbers the next one after the shared block', () => {
    // 1 wins all; 2, 3, 4 each beat one of the others in a cycle
    const v = league(4, [res('1-2', 1, 2), res('1-3', 1, 3), res('1-4', 1, 4), res('2-3', 2, 3), res('3-4', 3, 4), res('2-4', 4, 2)]);
    expect(v.table.map((s) => s.place)).toEqual([1, 2, 2, 2]);
    // no ties: 1, 2, 3, 4
    const w = league(4, [res('1-2', 1, 2), res('1-3', 1, 3), res('1-4', 1, 4), res('2-3', 2, 3), res('2-4', 2, 4), res('3-4', 3, 4)]);
    expect(w.table.map((s) => s.place)).toEqual([1, 2, 3, 4]);
    // 1 beats 2 and 3 and 4 (all level below): 2, 3, 4 share 2nd
    const x = league(4, [res('1-2', 1, 2), res('1-3', 1, 3), res('1-4', 1, 4)], [2, 3, 4]);
    expect(x.table.map((s) => s.place)).toEqual([1, 2, 2, 2]);
    // two level below two leaders: 1, 1, 3, 3
    const y = league(4, [res('1-3', 1, 3), res('1-4', 1, 4), res('2-3', 2, 3), res('2-4', 2, 4), res('1-2', 1, 2), res('3-4', 3, 4)].slice(0, 4), [3, 4]);
    expect(y.table.map((s) => s.place)).toEqual([1, 1, 3, 3]);
  });

  it('lets the Pilot settle a tie for 1st: one seed, or all of them (Shared)', () => {
    const results = [res('1-2', 1, 2), res('2-3', 2, 3), res('1-3', 3, 1)];
    let v = league(3, results, [], [2]);
    expect(v.winners).toEqual([2]);
    expect(v.tie).toBeNull();
    expect(v.podium).toEqual([[2], [1, 3], []]);
    v = league(3, results, [], [1, 2, 3]);
    expect(v.winners).toEqual([1, 2, 3]);
    expect(v.tie).toBeNull();
    expect(v.podium).toEqual([[1, 2, 3], [], []]);
    // a pick outside the tie or an empty one does not count
    expect(league(3, results, [], [9]).tie).toEqual([1, 2, 3]);
    expect(league(3, results, [], []).winners).toBeNull();
    expect(league(3, results, [], null).tie).toEqual([1, 2, 3]);
  });

  it('puts the next table place on 3rd when a picked winner leaves a tied rest', () => {
    // 1, 2, 3 tied on top, 4 loses everything
    const results = [res('1-2', 1, 2), res('2-3', 2, 3), res('1-3', 3, 1), res('1-4', 1, 4), res('2-4', 2, 4), res('3-4', 3, 4)];
    const v = league(4, results, [], [3]);
    expect(v.podium).toEqual([[3], [1, 2], [4]]);
  });

  it('ignores the pick before the last match', () => {
    const v = league(3, [res('1-2', 1, 2)], [], [1]);
    expect(v.winners).toBeNull();
    expect(v.tie).toBeNull();
  });

  it('counts a walkover as a 0:0 win for the opponent and keeps played matches of a withdrawn player', () => {
    const v = league(3, [res('1-2', 1, 2, 2, 1)], [3]);
    expect(slot(v, '1-3')).toMatchObject({ state: 'walkover', winner: 1, legs: null });
    expect(slot(v, '2-3')).toMatchObject({ state: 'walkover', winner: 2, legs: null });
    expect(v.table).toEqual([
      { seed: 1, place: 1, played: 2, won: 2, lost: 0, legsFor: 2, legsAgainst: 1, withdrawn: false },
      { seed: 2, place: 2, played: 2, won: 1, lost: 1, legsFor: 1, legsAgainst: 2, withdrawn: false },
      { seed: 3, place: 3, played: 2, won: 0, lost: 2, legsFor: 0, legsAgainst: 0, withdrawn: true },
    ]);
    expect(v.done).toBe(true);
    expect(v.winners).toEqual([1]);
    const kept = league(3, [res('1-3', 3, 1, 2, 0)], [3]);
    expect(slot(kept, '1-3')).toMatchObject({ state: 'played', winner: 3, legs: [0, 2] });
    expect(slot(kept, '2-3')).toMatchObject({ state: 'walkover', winner: 2 });
    expect(slot(kept, '1-2').state).toBe('ready');
    expect(kept.table.find((s) => s.seed === 3)).toMatchObject({ won: 1, lost: 1, legsFor: 2, legsAgainst: 0, withdrawn: true });
  });
});

describe('roundName', () => {
  it.each([
    [2, ['Final']],
    [4, ['Semi-final', 'Final']],
    [8, ['Quarter-final', 'Semi-final', 'Final']],
    [16, ['Round 1', 'Quarter-final', 'Semi-final', 'Final']],
    [32, ['Round 1', 'Round 2', 'Quarter-final', 'Semi-final', 'Final']],
  ])('bracket of %i', (size, names) => {
    const rounds = Math.log2(size);
    expect(Array.from({ length: rounds }, (_, i) => roundName(i + 1, rounds))).toEqual(names);
  });
  it('is Polish in Polish', () => {
    setLang('pl');
    expect(roundName(3, 3)).toBe('Finał');
    expect(roundName(2, 3)).toBe('Półfinał');
    expect(roundName(1, 3)).toBe('Ćwierćfinał');
    expect(roundName(1, 4)).toBe('Runda 1');
  });
});

describe('advanceNote', () => {
  const names = ['Ania', 'Bob', 'Cleo', 'Dan', 'Eve', 'Fay'];
  it('Cup: names the round the winner moves to, and the tournament win after the final', () => {
    const r1 = [res('R1M2', 4, 5)];
    expect(advanceNote(cup(6, r1), 'R1M2', names)).toBe('Dan → Semi-final');
    expect(advanceNote(cup(4, [res('R1M1', 1, 4)]), 'R1M1', names)).toBe('Ania → Final');
    const all = [...r1, res('R1M4', 3, 6), res('R2M1', 1, 4), res('R2M2', 2, 3), res('R3M1', 2, 1)];
    expect(advanceNote(cup(6, all), 'R3M1', names)).toBe('Bob wins the tournament');
    setLang('pl');
    expect(advanceNote(cup(6, all), 'R3M1', names)).toBe('Bob wygrywa turniej');
    expect(advanceNote(cup(6, r1), 'R1M2', names)).toBe('Dan → Półfinał');
  });
  it('Cup: names the tournament win after the match that decides it, also before the final (the other finalist withdrew)', () => {
    // 1 has a bye and withdraws: the winner of R1M2 walks over 1 in the final.
    expect(advanceNote(tournamentView('cup', entrants(3, [1]), [res('R1M2', 3, 2)]), 'R1M2', names)).toBe('Cleo wins the tournament');
  });
  it('Cup: says nothing for an unknown, unplayed, bye or walkover match', () => {
    const v = cup(6, [res('R1M2', 4, 5)], [3]);
    expect(advanceNote(v, 'R9M9', names)).toBeNull();
    expect(advanceNote(v, 'R2M1', names)).toBeNull();
    expect(advanceNote(v, 'R1M1', names)).toBeNull();
    expect(advanceNote(v, 'R1M4', names)).toBeNull();
  });
  it('League: gives the place, and the tournament win when the last match decides', () => {
    expect(advanceNote(league(3, [res('1-2', 1, 2)]), '1-2', names)).toBe('Ania · place 1');
    const all = [res('1-2', 1, 2), res('1-3', 1, 3), res('2-3', 2, 3)];
    expect(advanceNote(league(3, all), '2-3', names)).toBe('Bob · place 2');
    expect(advanceNote(league(3, all), '1-3', names)).toBe('Ania wins the tournament');
    setLang('pl');
    expect(advanceNote(league(3, [res('1-2', 1, 2)]), '1-2', names)).toBe('Ania · miejsce 1');
    expect(advanceNote(league(3), '1-2', names)).toBeNull();
  });
});

describe('LIMITS', () => {
  it('holds the ranges of the formats', () => {
    expect(LIMITS).toEqual({ cup: { min: 3, max: 32 }, league: { min: 3, max: 8 } });
  });
});
