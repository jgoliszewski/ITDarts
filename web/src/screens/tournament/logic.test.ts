import { describe, expect, it } from 'vitest';
import type { Result } from '../../../../games/tournament.ts';
import { tournamentView } from '../../../../games/tournament.ts';
import { DEFAULT_OPTIONS } from '../../../../games/x01/rules.ts';
import { bracketLayout, bracketSize, currentRound, defaultName, finalFirstTo, finalOptionsOf, firstTo, leagueMatches, progress, redraw, swap, withdrawInfo } from './logic.ts';

const entrants = (n: number, withdrawn: number[] = []) => Array.from({ length: n }, (_, i) => ({ seed: i + 1, withdrawn: withdrawn.includes(i + 1) }));
const res = (slot: string, winner: number, loser: number, wl = 2, ll = 1): Result => ({ slot, winner, loser, winnerLegs: wl, loserLegs: ll });
const DEC8 = new Date(2026, 11, 8, 14).getTime();

describe('default name', () => {
  it('is the start score and the day for X01', () => {
    expect(defaultName('x01', { ...DEFAULT_OPTIONS, startScore: 301 }, DEC8)).toBe('301 · 8 Dec');
  });
  it('is Cricket and the day for Cricket, whatever its options', () => {
    expect(defaultName('cricket', { mode: 'standard' }, DEC8)).toBe('Cricket · 8 Dec');
  });
  it('falls back to 501 when the options have no start score', () => {
    expect(defaultName('x01', null, DEC8)).toBe('501 · 8 Dec');
  });
});

describe('bracket size and league matches', () => {
  it('rounds up to a power of 2 and counts the byes', () => {
    expect(bracketSize(3)).toEqual({ size: 4, byes: 1 });
    expect(bracketSize(6)).toEqual({ size: 8, byes: 2 });
    expect(bracketSize(8)).toEqual({ size: 8, byes: 0 });
    expect(bracketSize(9)).toEqual({ size: 16, byes: 7 });
    expect(bracketSize(32)).toEqual({ size: 32, byes: 0 });
  });
  it('has everyone play everyone once in a League', () => {
    expect(leagueMatches(3)).toBe(3);
    expect(leagueMatches(5)).toBe(10);
    expect(leagueMatches(8)).toBe(28);
  });
});

describe('the draw', () => {
  const same = (a: string, b: string) => a === b;
  it('keeps the seeding while the same players are in, in any order of the lineup', () => {
    expect(redraw(['c', 'a', 'b'], ['a', 'b', 'c'], same, () => 0)).toEqual(['c', 'a', 'b']);
    expect(redraw(['c', 'a', 'b'], ['b', 'c', 'a'], same, () => 0.99)).toEqual(['c', 'a', 'b']);
  });
  it('draws again once a player came or left', () => {
    let k = 0;
    const rnd = () => [0.9, 0.1, 0.5][k++ % 3];
    const came = redraw(['b', 'a'], ['a', 'b', 'c'], same, rnd);
    expect([...came].sort()).toEqual(['a', 'b', 'c']);
    const swapped = redraw(['a', 'b', 'c'], ['a', 'b', 'd'], same, () => 0.99);
    expect([...swapped].sort()).toEqual(['a', 'b', 'd']);
  });
  it('swaps two places and leaves the rest', () => {
    const before = ['a', 'b', 'c', 'd'];
    expect(swap(before, 1, 3)).toEqual(['a', 'd', 'c', 'b']);
    expect(before).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('First to', () => {
  it('says the legs or sets to win, nothing without a match mode', () => {
    expect(firstTo(DEFAULT_OPTIONS)).toBe('First to 3 legs');
    expect(firstTo({ ...DEFAULT_OPTIONS, matchMode: { kind: 'legs', firstTo: 1 } })).toBe('First to 1 leg');
    expect(firstTo({ ...DEFAULT_OPTIONS, matchMode: { kind: 'sets', firstTo: 2, legsPerSet: 3 } })).toBe('First to 2 sets');
    expect(firstTo({ ...DEFAULT_OPTIONS, matchMode: { kind: 'off' } })).toBeNull();
    expect(firstTo({ mode: 'standard' })).toBeNull();
  });
  it('gives the final its own options only when its First to differs', () => {
    expect(finalOptionsOf(DEFAULT_OPTIONS, 3)).toBeNull();
    expect(finalOptionsOf(DEFAULT_OPTIONS, 5)).toEqual({ ...DEFAULT_OPTIONS, matchMode: { kind: 'legs', firstTo: 5 } });
    expect(finalOptionsOf({ ...DEFAULT_OPTIONS, matchMode: { kind: 'sets', firstTo: 2, legsPerSet: 3 } }, 3)?.matchMode).toEqual({ kind: 'sets', firstTo: 3, legsPerSet: 3 });
    expect(finalOptionsOf({ ...DEFAULT_OPTIONS, matchMode: { kind: 'off' } }, 5)).toBeNull();
  });
  it('keeps the final at least as long as the other matches and drops a pick made for the other match mode', () => {
    const legs = (firstTo: number) => ({ kind: 'legs' as const, firstTo });
    expect(finalFirstTo(legs(3), null)).toBe(3);
    expect(finalFirstTo(legs(3), { kind: 'legs', n: 5 })).toBe(5);
    expect(finalFirstTo(legs(7), { kind: 'legs', n: 5 })).toBe(7);
    expect(finalFirstTo({ kind: 'sets', firstTo: 2, legsPerSet: 3 }, { kind: 'legs', n: 15 })).toBe(2);
    expect(finalFirstTo({ kind: 'off' }, { kind: 'legs', n: 5 })).toBeNull();
  });
});

describe('progress', () => {
  it('counts played matches and walkovers of all matches, byes not at all', () => {
    // 6 in a bracket of 8: two byes, so 5 matches. 2 beat 7 in R1 (slot R1M?), 6 withdrew: 3 goes through by walkover.
    const v0 = tournamentView('cup', entrants(6), []);
    expect(progress(v0)).toEqual({ decided: 0, total: 5 });
    const r1 = v0.matches.filter(m => m.round === 1 && m.state === 'ready');
    const v = tournamentView('cup', entrants(6, [r1[1].b!]), [res(r1[0].slot, r1[0].a!, r1[0].b!)]);
    expect(progress(v)).toEqual({ decided: 2, total: 5 });
  });
  it('names the round being played and nothing once all is decided', () => {
    const v = tournamentView('cup', entrants(4), []);
    expect(currentRound(v)).toBe(1);
    const v2 = tournamentView('cup', entrants(4), [res('R1M1', 1, 4), res('R1M2', 2, 3)]);
    expect(currentRound(v2)).toBe(2);
    const done = tournamentView('cup', entrants(4), [res('R1M1', 1, 4), res('R1M2', 2, 3), res('R2M1', 1, 2)]);
    expect(currentRound(done)).toBeNull();
  });
  it('counts a League match by match', () => {
    const v = tournamentView('league', entrants(4), [res('1-2', 1, 2)]);
    expect(progress(v)).toEqual({ decided: 1, total: 6 });
  });
});

describe('bracket layout', () => {
  const g = { colW: 100, gap: 20, boxH: 40, top: 30, slot: 60 };
  const v = tournamentView('cup', entrants(8), []);
  const L = bracketLayout(v.matches, v.rounds, g);

  it('puts round r in column r and the winner after the final', () => {
    const x = (slot: string) => L.boxes.find(b => b.slot === slot)!.x;
    expect([x('R1M1'), x('R2M1'), x('R3M1')]).toEqual([0, 120, 240]);
    expect(L.champion.x).toBe(360);
    expect(L.width).toBe(4 * 100 + 3 * 20);
    expect(L.height).toBe(30 + 4 * 60);
  });
  it('centres each match on the two that feed it', () => {
    const cy = (slot: string) => L.boxes.find(b => b.slot === slot)!.cy;
    expect([cy('R1M1'), cy('R1M2'), cy('R1M3'), cy('R1M4')]).toEqual([60, 120, 180, 240]);
    expect(cy('R2M1')).toBe((cy('R1M1') + cy('R1M2')) / 2);
    expect(cy('R2M2')).toBe((cy('R1M3') + cy('R1M4')) / 2);
    expect(cy('R3M1')).toBe((cy('R2M1') + cy('R2M2')) / 2);
    expect(L.champion.cy).toBe(cy('R3M1'));
  });
  it('draws a line from every match to the next one, the final to the winner', () => {
    expect(L.paths).toHaveLength(7);
    const i = v.matches.findIndex(m => m.slot === 'R1M2');
    expect(L.paths[i]).toBe('M100 120H110V90H120');
    expect(L.paths.at(-1)).toBe('M340 150H350V150H360');
  });
  it('lays a bracket of 2 as one final', () => {
    const v2 = tournamentView('cup', entrants(2), []);
    const l2 = bracketLayout(v2.matches, v2.rounds, g);
    expect(l2.boxes).toEqual([{ slot: 'R1M1', x: 0, cy: 60 }]);
    expect(l2.champion).toEqual({ x: 120, cy: 60 });
  });
});

describe('withdraw', () => {
  it('in a Cup: a player in a ready match gives it to the opponent', () => {
    const v = tournamentView('cup', entrants(4), []);
    expect(withdrawInfo(v, 1, false)).toEqual({ kind: 'ready', can: true, round: 1, opponent: 4 });
    expect(withdrawInfo(v, 4, false)).toEqual({ kind: 'ready', can: true, round: 1, opponent: 1 });
  });
  it('in a Cup: a player through to the next round waits there', () => {
    const v = tournamentView('cup', entrants(4), [res('R1M1', 1, 4)]);
    expect(withdrawInfo(v, 1, false)).toEqual({ kind: 'waiting', can: true, round: 2, opponent: null });
    // A bye goes through without a match: seed 1 of 3 waits in the final.
    const bye = tournamentView('cup', entrants(3), []);
    expect(withdrawInfo(bye, 1, false)).toEqual({ kind: 'waiting', can: true, round: 2, opponent: null });
  });
  it('in a Cup: a player who lost is out and cannot be withdrawn', () => {
    const v = tournamentView('cup', entrants(4), [res('R1M1', 1, 4)]);
    expect(withdrawInfo(v, 4, false)).toEqual({ kind: 'out', can: false, round: 1 });
  });
  it('a withdrawn player cannot be withdrawn again', () => {
    const v = tournamentView('cup', entrants(4, [2]), []);
    expect(withdrawInfo(v, 2, true)).toEqual({ kind: 'withdrew', can: false });
    expect(withdrawInfo(tournamentView('league', entrants(3, [2]), []), 2, true).can).toBe(false);
  });
  it('in a League: counts the open matches that go as walkovers', () => {
    const v = tournamentView('league', entrants(4), [res('1-2', 1, 2), res('2-3', 3, 2)]);
    expect(withdrawInfo(v, 2, false)).toEqual({ kind: 'league', can: true, open: 1 });
    expect(withdrawInfo(v, 4, false)).toEqual({ kind: 'league', can: true, open: 3 });
  });
});
