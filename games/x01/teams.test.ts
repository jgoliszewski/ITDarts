// Drużyny in X01 (docs/DRUZYNY.md).
import { describe, expect, it } from 'vitest';
import { parseDart } from '../darts.ts';
import { sidesOf, teamName, teamsWithout } from '../teams.ts';
import type { X01Event, X01Options } from './index.ts';
import { compact, happenings, replay, view } from './index.ts';

// 2v2: Ala (0) and Ola (2) against Kuba (1) and Marek (3).
const opts = (o: Partial<X01Options> = {}): X01Options => ({
  startScore: 501, checkIn: 'straight', checkOut: 'double', matchMode: { kind: 'legs', firstTo: 2 }, bullOff: 'off', maxRounds: 0, teams: [0, 1, 0, 1], ...o,
});

let clock = 0;
const d = (s: string): X01Event => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: X01Event = { t: 'next', at: 0 };
const visit = (...s: string[]): X01Event[] => [...s.map(d), next];
const run = (events: X01Event[], o = opts(), players = o.teams?.length ?? 2) => view(replay(events, players, o), players, o);
const misses = (n: number) => Array.from({ length: n }, () => visit('S1')).flat();

describe('sides', () => {
  it('groups the roster by team, in roster order', () => {
    expect(sidesOf([0, 1, 0, 1, 1], 5)).toMatchObject({ count: 2, members: [[0, 2], [1, 3, 4]], teams: true });
  });

  it('plays without teams for a split that does not fit', () => {
    for (const t of [[0, 0, 0], [0, 2, 0], [0, 1], [0, 1, 4], [0, 1, 0]]) expect(sidesOf(t, 4).teams).toBe(false);
    expect(sidesOf(undefined, 3)).toMatchObject({ count: 3, members: [[0], [1], [2]], teams: false });
  });

  it('names a team after its players', () => {
    expect(teamName(['Kuba', 'Marek'])).toBe('Kuba & Marek');
    expect(teamName(['Ania', 'Ola', 'Ewa'])).toBe('Ania, Ola & Ewa');
  });

  it('drops players and renumbers the teams, or ends them under two teams', () => {
    expect(teamsWithout([0, 1, 2, 1], i => i === 0)).toEqual([0, 1, 0]);
    expect(teamsWithout([0, 1, 0, 1], i => i === 1 || i === 3)).toBeUndefined();
  });
});

describe('X01 in teams', () => {
  it('shares one score per team and interleaves the teams', () => {
    const v = run([...visit('T20', 'T20', 'T20'), ...visit('S20'), ...visit('S1')]);
    expect(v.teams).toEqual([[0, 2], [1, 3]]);
    expect(v.scores).toEqual([501 - 180 - 1, 501 - 20]);
    expect(v.current).toBe(1);
    expect(v.thrower).toBe(3);
    expect(v.visit.player).toBe(3);
  });

  it('lets a lone player throw every visit of his team in 2v1', () => {
    const o = opts({ teams: [0, 1, 0] });
    const throwers = [0, 1, 2, 3].map(k => run(misses(k), o, 3).thrower);
    expect(throwers).toEqual([0, 1, 2, 1]);
  });

  it('carries the rotation within a team over to the next leg', () => {
    // Team A wins leg 1 on its first visit (Ala); the next leg starts with team B, and A goes on with Ola.
    const o = opts({ startScore: 40 });
    const v = run([d('D20'), next, ...visit('S1')], o);
    expect(v.legs).toEqual([1, 0]);
    expect(v.current).toBe(0);
    expect(v.thrower).toBe(2);
  });

  it('finishes for the team with whoever throws the checkout', () => {
    const v = run([...visit('S20'), ...visit('S1'), d('D10')], opts({ startScore: 40 }));
    expect(v.phase).toBe('legWon');
    expect(v.lastLeg).toMatchObject({ winner: 0, closer: 2, darts: 4 });
  });

  it('keeps averages per player and per team', () => {
    const v = run([...visit('T20', 'T20', 'T20'), ...visit('S1'), ...visit('S20', 'S20', 'S20')]);
    expect(v.stats[0].matchAvg).toBe(180);
    expect(v.stats[2].matchAvg).toBe(60);
    expect(v.teamStats[0].matchAvg).toBe(120);
  });

  it('checks in per team', () => {
    const v = run([...visit('D10'), ...visit('S1'), d('S20')], opts({ checkIn: 'double' }));
    expect(v.checkedIn).toEqual([true, false]);
    expect(v.scores[0]).toBe(501 - 20 - 20);
  });

  it('gives the round limit to each team, not each player', () => {
    // Two rounds: team A ends lower after its two visits (Ala, Ola), B threw two misses.
    const o = opts({ maxRounds: 2 });
    expect(run([...visit('T20'), ...visit('S1'), ...visit('T20')], o).phase).toBe('throwing');
    const won = run([...visit('T20'), ...visit('S1'), ...visit('T20'), ...visit('S1')], o);
    expect(won.phase).toBe('legWon');
    expect(won.lastLeg?.winner).toBe(0);
  });

  it('bulls off one dart per team, thrown by its first player', () => {
    const o = opts({ bullOff: 'closest' });
    const before = run([], o);
    expect(before.phase).toBe('bulloff');
    expect(before.bullOff?.field).toEqual([0, 1]);
    expect(before.thrower).toBe(0);
    const bull = (n: number, m: number, x: number): X01Event => ({ t: 'bull', dart: { n, m } as never, coords: { x, y: 0 }, at: ++clock } as X01Event);
    const v = run([bull(25, 1, 0.05), bull(25, 2, 0)], o);
    expect(v.phase).toBe('throwing');
    expect(v.current).toBe(1);
    expect(v.thrower).toBe(1);
  });

  it('skips a removed player in his team and ends the team once all of it is out', () => {
    const o = opts({ teams: [0, 1, 0, 1, 1] });
    // Ala throws, then Kuba is removed from the match: team B goes on with Marek and then Ewa.
    const v1 = run([...visit('S1'), { t: 'remove', player: 1, scope: 'match' }], o, 5);
    expect(v1.current).toBe(1);
    expect(v1.thrower).toBe(3);
    const v2 = run([...visit('S1'), { t: 'remove', player: 1, scope: 'match' }, ...visit('S1'), ...visit('S1')], o, 5);
    expect(v2.thrower).toBe(4);
  });

  it('stores visits under their throwers and the leg under the one who finished it', () => {
    const o = opts({ startScore: 40 });
    const raw = replay([...visit('S20'), ...visit('S1'), d('D10')], 4, o);
    const [leg] = compact(raw, 4, o);
    expect(leg.visits.map(v => [v.player, v.visitNo])).toEqual([[0, 1], [1, 1], [2, 1]]);
    expect(leg.winner).toBe(2);
    expect(leg.starter).toBe(0);
    expect(happenings(raw, 4, o).some(h => h.fact.kind === 'checkout')).toBe(true);
  });
});
