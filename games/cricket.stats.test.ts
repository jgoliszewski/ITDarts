// Stats v3 keys of Cricket: points, closed and bestVisit.
import { describe, expect, it } from 'vitest';
import { cricket, cricketSectors } from './cricket.ts';
import { parseDart } from './darts.ts';
import type { TurnEvent } from './turns.ts';

let clock = 0;
const d = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const end: TurnEvent = { t: 'end' };
const remove = (player: number): TurnEvent => ({ t: 'remove', player, scope: 'match' });
const visit = (...s: string[]): TurnEvent[] => [...s.map(d), next];
const o = cricket.defaults;
const stats = (log: TurnEvent[], players = 2, opts = o) => cricket.view(log, players, opts).stats;
/** Visits by marks (3 … 9) and White Horses, all zero. */
const none = { marks3: 0, marks4: 0, marks5: 0, marks6: 0, marks7: 0, marks8: 0, marks9: 0, whiteHorses: 0 };

describe('cricket stats: points and closed', () => {
  it('takes points from the end state and counts the closed sectors', () => {
    // 20 closed with two extra singles of 20 while the rival has it open.
    expect(stats(visit('T20', 'S20', 'S20'))[0]).toMatchObject({ points: 40, closed: 1 });
    expect(stats(visit('T20', 'S20', 'S20'))[1]).toMatchObject({ points: 0, closed: 0 });
  });

  it('does not count a sector with fewer than three marks as closed', () => {
    expect(stats(visit('D19', 'S18', 'M'))[0]).toMatchObject({ closed: 0, points: 0 });
  });

  it('counts the bull as a closed sector', () => {
    // The bullseye is 2 marks, the 25 one more.
    expect(stats(visit('Bull', '25', 'M'))[0]).toMatchObject({ closed: 1 });
    expect(stats(visit('Bull', 'M', 'M'))[0]).toMatchObject({ closed: 0 });
  });

  it('gives cut-throat points to the rivals', () => {
    const s = stats(visit('T20', 'S20', 'S20'), 3, { ...o, mode: 'cutthroat' });
    expect(s.map(x => x.points)).toEqual([0, 40, 40]);
    expect(s.map(x => x.closed)).toEqual([1, 0, 0]);
  });

  it('counts the sectors of Random, the bull included', () => {
    const seed: TurnEvent = { t: 'seed', seed: 9 };
    const r = { ...o, sectors: 'random' as const };
    const sectors = cricketSectors(r, 9);
    expect(stats([seed, ...visit(`T${sectors[0]}`, `T${sectors[1]}`, 'Bull'), ...visit('M', 'M', 'M'), ...visit('25', 'M', 'M')], 2, r)[0]).toMatchObject({ closed: 3 });
    // A number outside the drawn six does nothing.
    const out = [...Array(20).keys()].map(i => i + 1).find(n => !sectors.includes(n))!;
    expect(stats([seed, ...visit(`T${out}`, 'M', 'M')], 2, r)[0]).toMatchObject({ closed: 0, points: 0 });
  });

  it('solo: closing everything wins with all seven closed and no points', () => {
    const log = [...visit('T20', 'T19', 'T18'), ...visit('T17', 'T16', 'T15'), d('Bull'), d('25')];
    const v = cricket.view(log, 1, o);
    expect(v.phase).toBe('matchWon');
    expect(v.stats[0]).toEqual({ darts: 8, marks: 21, points: 0, closed: 7, bestVisit: 9, ...none, marks9: 2, marks3: 1, whiteHorses: 2 });
  });

  it('keeps the numbers of a removed player and gives them nothing more', () => {
    const log = [...visit('T20', 'S20', 'S20'), ...visit('T19', 'M', 'M'), remove(1), ...visit('S20', 'M', 'M')];
    const s = stats(log);
    expect(s[1]).toMatchObject({ closed: 1, points: 0 });
    expect(s[0]).toMatchObject({ points: 40 });
  });

  it('counts what was played on End match', () => {
    expect(stats([...visit('T20', 'S20', 'S20'), d('T19'), end])[0]).toMatchObject({ points: 40, closed: 1 });
  });
});

describe('cricket stats: bestVisit', () => {
  it('is the most marks that counted in one visit', () => {
    // First visit: closing 20 (3) + 2 scoring singles = 5. Rival: 2 marks, then closing 19 (1) and two scoring marks of the treble = 3.
    const s = stats([...visit('T20', 'S20', 'S20'), ...visit('S19', 'S19', 'M'), ...visit('M', 'M', 'M'), ...visit('T19', 'M', 'M')]);
    expect(s[0]).toMatchObject({ bestVisit: 5 });
    expect(s[1]).toMatchObject({ bestVisit: 3 });
  });

  it('counts a mark on a closed sector that scores nothing as nothing', () => {
    // Everyone has 20 closed: the extra marks are worth nothing.
    const s = stats([...visit('T20'), ...visit('T20'), ...visit('T20', 'T20', 'T20')]);
    expect(s[0]).toMatchObject({ bestVisit: 3 });
  });

  it('is 0 after a visit without a mark, and missing before the first visit', () => {
    expect(stats(visit('M', 'S1', 'D14'))[0]).toMatchObject({ bestVisit: 0 });
    expect(stats(visit('M', 'S1', 'D14'))[1]).not.toHaveProperty('bestVisit');
  });

  it('counts the open visit and leaves out darts after the winning one', () => {
    // Solo: the closing dart ends the game, the dart thrown after it counts for nothing.
    const log = [...visit('T20', 'T19', 'T18'), ...visit('T17', 'T16', 'T15'), d('Bull'), d('25'), d('T20')];
    expect(stats(log, 1)[0]).toMatchObject({ bestVisit: 9, darts: 8 });
    expect(stats([d('T20'), d('S19')])[0]).toMatchObject({ bestVisit: 4 });
  });

  it('is not written for a player removed before throwing', () => {
    expect(stats([remove(1), ...visit('T20', 'M', 'M')])[1]).toEqual({ darts: 0, marks: 0, points: 0, closed: 0, ...none });
  });
});

describe('cricket stats: visits by marks and White Horse', () => {
  it('puts each visit in one bucket by the marks that counted', () => {
    // Ania: 5 (closes 20, two scoring singles), then 3 (closes 19), then 7 (closes 18, a scoring treble of 18 and a scoring 20).
    // Bob: 2 marks and a miss, no bucket.
    const log = [...visit('T20', 'S20', 'S20'), ...visit('S19', 'S19', 'M'), ...visit('T19', 'M', 'M'), ...visit('M', 'M', 'M'), ...visit('T18', 'T18', 'S20')];
    const s = stats(log);
    expect(s[0]).toMatchObject({ ...none, marks5: 1, marks3: 1, marks7: 1 });
    expect(s[1]).toMatchObject(none);
  });

  it('puts a 9-mark visit in 9 marks only', () => {
    expect(stats(visit('T20', 'T19', 'T18'))[0]).toMatchObject({ ...none, marks9: 1, whiteHorses: 1 });
  });

  it('does not count marks on a sector closed by everyone', () => {
    // Both closed 20: the three trebles of 20 are worth nothing.
    const s = stats([...visit('T20', 'M', 'M'), ...visit('T20', 'M', 'M'), ...visit('T20', 'T20', 'T20')]);
    expect(s[0]).toMatchObject({ ...none, marks3: 1 });
    expect(s[1]).toMatchObject({ ...none, marks3: 1 });
  });

  it('counts the winning visit, the open one and one cut by End match', () => {
    // Solo: 9, 9, then Bull and 25 win with 3 marks in 2 darts.
    expect(stats([...visit('T20', 'T19', 'T18'), ...visit('T17', 'T16', 'T15'), d('Bull'), d('25')], 1)[0]).toMatchObject({ marks9: 2, marks3: 1, whiteHorses: 2 });
    expect(stats([d('T20'), d('S19')])[0]).toMatchObject({ ...none, marks4: 1 });
    expect(stats([...visit('T20', 'S20', 'S20'), d('T19'), end])[1]).toMatchObject({ ...none, marks3: 1 });
  });

  it('counts a White Horse only on three numbers the side had no mark on, as the Moment does', () => {
    // Ania has a single 20 already: T20, T19, T18 is 9 marks but no White Horse.
    const log = [...visit('S20', 'M', 'M'), ...visit('M', 'M', 'M'), ...visit('T20', 'T19', 'T18')];
    expect(stats(log)[0]).toMatchObject({ marks9: 1, whiteHorses: 0 });
    expect(cricket.happenings(log, 2, o).some(h => h.fact.kind === 'game' && h.fact.whiteHorse)).toBe(false);
    // Three trebles on one number are no White Horse either.
    expect(stats(visit('T20', 'T20', 'T20'))[0]).toMatchObject({ marks9: 1, whiteHorses: 0 });
  });

  it('in teams, counts the visits of each player, and a White Horse needs numbers fresh for the team', () => {
    // Ania and Cy (0, 2) against Bob (1). Ania opens 20, Cy throws T20, T19, T18: 9 marks, no White Horse.
    const t = { ...o, teams: [0, 1, 0] };
    const s = stats([...visit('S20', 'M', 'M'), ...visit('M', 'M', 'M'), ...visit('T20', 'T19', 'T18')], 3, t);
    expect(s[0]).toMatchObject(none);
    expect(s[2]).toMatchObject({ ...none, marks9: 1 });
  });
});
