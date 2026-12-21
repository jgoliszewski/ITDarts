import { describe, expect, it } from 'vitest';
import { GAMES } from '../../games/index.ts';
import { blankColumns, ordinal, rate, summaryRows } from './summary.ts';

const labels = (rows: { label: string }[]) => rows.map(r => r.label);

describe('match summary rows', () => {
  it('shows a percentage with its counts', () => {
    expect(rate(1, 4)).toEqual(['25%', '1 / 4']);
    expect(rate(0, 3)).toEqual(['0%', '0 / 3']);
    expect(rate(undefined, 3)).toEqual(['0%', '0 / 3']);
    // Nothing to divide by is no data, not 0%.
    expect(rate(0, 0)).toBeNull();
    expect(rate(1, undefined)).toBeNull();
  });

  it('orders solo 121 as result, efficiency, best moment, volume', () => {
    const rows = summaryRows('121', [{ target: 124, attempts: 6, checkouts: 4, checkoutDarts: 22, best: 124, darts: 40 }]);
    expect(rows[1].subs).toEqual(['4 / 6']);
    expect(rows[0]).not.toHaveProperty('subs');
    expect(rows.map(r => [r.label, r.values[0]])).toEqual([
      ['Highest target', '124'],
      ['Attempts won', '66.7%'],
      ['Darts per checkout', '5.5'],
      ['Highest checkout', '124'],
      ['Darts', '40'],
    ]);
  });

  it('gives a co-op 121 player only what they threw, and the lineup the attempt figures', () => {
    const share = summaryRows('121', [{ darts: 30, ownCheckouts: 3, best: 121 }, { darts: 28, ownCheckouts: 0 }]);
    expect(share.map(r => [r.label, ...r.values])).toEqual([
      ['Checkouts', '3', '0'],
      ['Highest checkout', '121', '–'],
      ['Darts', '30', '28'],
    ]);
    const team = summaryRows('121', [{ target: 123, attempts: 5, checkouts: 3, checkoutDarts: 18, best: 123, darts: 58 }]);
    expect(labels(team)).toEqual(['Highest target', 'Attempts won', 'Darts per checkout', 'Highest checkout', 'Darts']);
  });

  it('leaves out a row nobody has data for, and dashes the player who has none', () => {
    // An old match, or no checkout at all: no “Highest checkout” tile instead of a 0.
    expect(labels(summaryRows('121', [{ attempts: 3, checkouts: 0, darts: 27 }]))).toEqual(['Attempts won', 'Darts']);
    const rows = summaryRows('knockout', [{ place: 1, points: 120, visits: 3, best: 60 }, { points: 30, visits: 1, best: 30 }]);
    expect(rows[0]).toMatchObject({ label: 'Place', values: ['1st', '–'], nums: [1, null], better: 'lower' });
  });

  it('has the game figures of Higher or Lower (issue #18: the summary showed none)', () => {
    const rows = summaryRows('hol', [{ place: 2, visits: 8, survived: 6, best: 100 }]);
    expect(rows.map(r => [r.label, r.values[0]])).toEqual([
      ['Place', '2nd'], ['Visits survived', '75%'], ['Highest visit', '100'], ['Visits', '8'],
    ]);
  });

  it('compares by the number in front of the counts, lower first where fewer is better', () => {
    const [, won, per] = summaryRows('catch40', [{ points: 9, attempts: 5, checkouts: 4, checkoutDarts: 16 }, { points: 4, attempts: 5, checkouts: 2, checkoutDarts: 12 }]);
    expect(won).toMatchObject({ label: 'Points per target', nums: [1.8, 0.8], better: 'higher' });
    expect(per).toMatchObject({ label: 'Checkout %', nums: [80, 40], better: 'higher' });
    expect(summaryRows('football', [{ goals: 2, darts: 30, minGoalDarts: 4 }])[1]).toMatchObject({ label: 'Darts per goal', values: ['15.0'], better: 'lower' });
  });

  it('names a finished race by its darts once, and an unfinished one by the darts thrown', () => {
    expect(labels(summaryRows('atc', [{ darts: 74, hits: 20, finish: 74, bestStreak: 3 }]))).toEqual(['Darts to finish', 'Hit rate', 'Longest hit streak']);
    expect(labels(summaryRows('atc', [{ darts: 30, hits: 5 }]))).toEqual(['Hit rate', 'Darts']);
  });

  it('says how a Bob\'s 27 game ended and who was the hare', () => {
    expect(summaryRows('bobs27', [{ points: 0, outAt: 5, completed: 0, darts: 15, hits: 1 }])[1].values).toEqual(['Out at D5']);
    expect(summaryRows('bobs27', [{ points: 300, outAt: 0, completed: 1, darts: 63, hits: 20 }])[1].values).toEqual(['Completed']);
    expect(summaryRows('bobs27', [{ points: 0, outAt: 21, completed: 0, darts: 63, hits: 9 }])[1].values).toEqual(['Out at Bull']);
    expect(summaryRows('hare', [{ hare: 1, darts: 9, hits: 3 }, { hare: 0, darts: 9, hits: 4 }])[0].values).toEqual(['Hare', 'Hound']);
  });

  it('gives Cricket the visits by marks and the White Horses, zeros included, before the darts', () => {
    const buckets = { marks3: 4, marks4: 2, marks5: 1, marks6: 0, marks7: 0, marks8: 0, marks9: 1, whiteHorses: 1 };
    const zero = { marks3: 1, marks4: 0, marks5: 0, marks6: 0, marks7: 0, marks8: 0, marks9: 0, whiteHorses: 0 };
    const rows = summaryRows('cricket', [
      { points: 60, closed: 7, marks: 40, darts: 45, bestVisit: 9, ...buckets },
      { points: 20, closed: 3, marks: 15, darts: 45, bestVisit: 3, ...zero },
    ]);
    expect(rows.map(r => [r.label, ...r.values])).toEqual([
      ['Points', '60', '20'], ['Sectors closed', '7', '3'], ['MPR', '2.67', '1.00'], ['Best visit (marks)', '9', '3'],
      ['3 marks', '4', '1'], ['4 marks', '2', '0'], ['5 marks', '1', '0'], ['6 marks', '0', '0'], ['7 marks', '0', '0'], ['8 marks', '0', '0'], ['9 marks', '1', '0'],
      ['White Horse', '1', '0'], ['Darts', '45', '45'],
    ]);
    expect(rows[4]).toMatchObject({ nums: [4, 1], better: 'higher' });
  });

  it('has no Place row when the engines gave nobody a place: a match stopped with End match', () => {
    const totals = [{ points: 120, visits: 3, best: 60 }, { points: 30, visits: 1, best: 30 }];
    expect(labels(summaryRows('knockout', totals))).toEqual(['Average visit', 'Highest visit', 'Visits']);
  });

  it('shows a co-op Random Checkouts player the checkouts they closed', () => {
    expect(summaryRows('randomco', [{ darts: 12, ownCheckouts: 2, best: 40 }, { darts: 9, ownCheckouts: 0 }]).map(r => [r.label, ...r.values])).toEqual([
      ['Checkouts', '2', '0'], ['Highest checkout', '40', '–'], ['Darts', '12', '9'],
    ]);
  });

  it('keeps the darts of a race player who did not finish next to one who did', () => {
    const rows = summaryRows('atc', [{ darts: 60, hits: 21, finish: 60 }, { darts: 60, hits: 12 }]);
    expect(rows.map(r => [r.label, ...r.values])).toEqual([
      ['Darts to finish', '60', '–'], ['Hit rate', '35%', '20%'], ['Darts', '60', '60'],
    ]);
  });

  it('keeps with “–” a row an older match from history was saved without, and only that one', () => {
    const old = [{ darts: 30, marks: 21, points: 40, closed: 7 }, { darts: 27, marks: 12, points: 0, closed: 4 }];
    const missing = ['marks3', 'marks4', 'marks5', 'marks6', 'marks7', 'marks8', 'marks9', 'whiteHorses'];
    // After the match: no data, no row.
    expect(labels(summaryRows('cricket', old))).not.toContain('3 marks');
    const rows = summaryRows('cricket', old, missing);
    expect(rows.find(r => r.label === '3 marks')!.values).toEqual(['–', '–']);
    expect(rows.find(r => r.label === 'White Horse')!.values).toEqual(['–', '–']);
    // Best visit is empty for another reason (the key is kept only with a value): it goes as after the match.
    expect(labels(rows)).not.toContain('Best visit (marks)');
  });

  it('blanks the column of a player with no saved darts: a guest in X01 from history', () => {
    const rows = blankColumns([{ label: 'Darts', values: ['9', '0'], nums: [9, 0], subs: ['a', 'b'], better: 'higher' }], [false, true]);
    expect(rows).toEqual([{ label: 'Darts', values: ['9', '–'], nums: [9, null], subs: ['a', null], better: 'higher' }]);
  });

  it('writes places as ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd']);
  });

  it('has rows for every minigame, so no summary is left with the heatmap alone', () => {
    const any = { darts: 9, visits: 3, points: 30, hits: 3, place: 1, checkouts: 1, attempts: 2, goals: 1, taken: 1, gotchas: 1, marks: 3, survived: 2 };
    for (const game of Object.keys(GAMES) as (keyof typeof GAMES)[]) {
      if (game === 'x01') continue;
      expect(summaryRows(game, [any]).length, game).toBeGreaterThanOrEqual(2);
    }
  });
});
