// The player tiles, This turn and the left column of the three-column game screen (docs/UI.md, Ekran wyników).
import { describe, expect, it } from 'vitest';
import { oneTwentyOne } from '../../games/121.ts';
import { catch40 } from '../../games/catch40.ts';
import { football } from '../../games/football.ts';
import { gotcha } from '../../games/gotcha.ts';
import { hol } from '../../games/hol.ts';
import { atc } from '../../games/race.ts';
import type { LiveMatch } from '../../server/protocol.ts';
import { playerPanel, recordNow, tileCells, tileKey, tileProgress, tileScore, turnValue } from './tiles.ts';

const roster = (n: number) => ['Ann', 'Bob', 'Cy', 'Di', 'Ed'].slice(0, n).map(name => ({ name, playerId: null }));
const dart = (n: number, m = 1) => ({ t: 'dart', dart: { n, m }, at: 1 });
const mini = (mod: { view: (e: never, n: number, o: never) => unknown; defaults: object }, game: string, events: object[], n: number, o: object = {}, record: object | null = null) => {
  const options = { ...mod.defaults, ...o };
  return { game, options, roster: roster(n), record, view: mod.view(events as never, n, options as never) } as unknown as LiveMatch;
};
const x01 = (o: { mode?: object; scores?: number[]; bust?: boolean; total?: number } = {}) => ({
  game: 'x01', roster: roster(2), record: null,
  options: { startScore: 501, checkIn: 'straight', checkOut: 'double', matchMode: o.mode ?? { kind: 'sets', firstTo: 2, legsPerSet: 3 } },
  view: {
    current: 0, scores: o.scores ?? [81, 375], legs: [2, 0], sets: [1, 0], removed: [null, null], order: null,
    visit: { total: o.total ?? 60, bust: o.bust ?? false },
    stats: [{ matchAvg: 58.24, legAvg: 60, bestVisit: 140, c60: 3, c80: 1, c100: 2 }, { matchAvg: null }],
  },
}) as unknown as LiveMatch;
const show = (cells: ReturnType<typeof tileCells>) => cells.map(c => `${c.label}:${c.text ?? (c.dots ? `${c.dots.won}/${c.dots.of}` : `♥${c.hearts!.lives}/${c.hearts!.max}`)}`);

describe('the left column in co-op', () => {
  it('121: the attempt figures of the lineup, whoever throws', () => {
    // Three visits without a checkout: one failed attempt of the team, thrown by both players.
    const visit = [dart(1), dart(1), dart(1), { t: 'next' }];
    const m = mini(oneTwentyOne, '121', [...visit, ...visit, ...visit], 2);
    expect(playerPanel(m, false).stats).toContainEqual(['Attempts won', '0%']);
  });
});

describe('player tile cells', () => {
  it('X01: sets and legs as dots, then the match average', () => {
    expect(show(tileCells(x01(), 0))).toEqual(['Sets:1/2', 'Legs:2/3', 'Avg:58.2']);
    expect(show(tileCells(x01({ mode: { kind: 'legs', firstTo: 3 } }), 1))).toEqual(['Legs:0/3', 'Avg:–']);
  });

  it('121: the target, the lives as hearts and the checkouts', () => {
    expect(show(tileCells(mini(oneTwentyOne, '121', [], 2), 1))).toEqual(['Target:121', 'Lives:♥3/3', 'Checkouts:0']);
  });

  it('121 co-op: each tile counts the checkouts its player closed', () => {
    const m = mini(oneTwentyOne, '121', [dart(20, 3), dart(19, 3), dart(2, 2), { t: 'next' }], 2);
    expect([0, 1].map(i => show(tileCells(m, i)).at(-1))).toEqual(['Checkouts:1', 'Checkouts:0']);
    // Solo keeps its own key.
    expect(show(tileCells(mini(oneTwentyOne, '121', [dart(20, 3), dart(19, 3), dart(2, 2), { t: 'next' }], 1), 0)).at(-1)).toBe('Checkouts:1');
  });

  it('Catch 40: the target and the checkouts', () => {
    expect(show(tileCells(mini(catch40, 'catch40', [], 2), 0))).toEqual(['Target:61', 'Checkouts:0']);
  });

  it('ATC: the targets done of all and the darts', () => {
    expect(show(tileCells(mini(atc, 'atc', [dart(1), dart(2)], 1), 0))).toEqual(['Done:2 / 21', 'Darts:2']);
  });

  it('Gotcha and Higher or Lower with First to over 1: games won as dots', () => {
    // Ann checks out 101 in one visit: game 1 is hers.
    const m = mini(gotcha, 'gotcha', [dart(20, 3), dart(13, 3), dart(1, 2)], 2, { target: 101, firstTo: 3 });
    expect([0, 1].map(i => show(tileCells(m, i)))).toEqual([['Points:1/3', 'Left:0'], ['Points:0/3', 'Left:101']]);
    expect(show(tileCells(mini(gotcha, 'gotcha', [], 2, { firstTo: 1 }), 0))).toEqual(['Left:201']);
    expect(show(tileCells(mini(hol, 'hol', [], 2, { firstTo: 2 }), 0))).toEqual(['Points:0/2', 'Lives:♥3/3']);
    expect(show(tileKey(mini(gotcha, 'gotcha', [], 5, { firstTo: 3 }), 0))).toEqual(['P:0/3']);
  });

  it('falls back to the row line in a game the mockup did not show', () => {
    expect(show(tileCells(mini(football, 'football', [], 2), 0))).toEqual([':0 goals']);
  });
});

describe('one-line tile key value', () => {
  it('X01: S and L with their dots', () => {
    expect(show(tileKey(x01(), 0))).toEqual(['S:1/2', 'L:2/3']);
  });

  it('121: the hearts; Catch 40: the target; ATC: nothing', () => {
    expect(show(tileKey(mini(oneTwentyOne, '121', [], 5), 0))).toEqual([':♥3/3']);
    expect(show(tileKey(mini(catch40, 'catch40', [], 5), 0))).toEqual(['Target:61']);
    expect(tileKey(mini(atc, 'atc', [], 5), 0)).toEqual([]);
  });
});

describe('tile progress bar', () => {
  it('X01: points scored in the leg', () => {
    expect(tileProgress(x01({ scores: [401, 501] }), 0)).toBeCloseTo(100 / 501);
    expect(tileProgress(x01({ scores: [401, 501] }), 1)).toBe(0);
  });

  it('121: targets cleared against the office record, empty without one', () => {
    const rec = { raw: 124 };
    expect(tileProgress(mini(oneTwentyOne, '121', [], 1, {}, null), 0)).toBe(0);
    expect(tileProgress(mini(oneTwentyOne, '121', [dart(20, 3), dart(19, 3), dart(2, 2), { t: 'next' }], 1, {}, rec), 0)).toBeCloseTo(1 / 4);
  });

  it('ATC and Catch 40: targets played of all', () => {
    expect(tileProgress(mini(atc, 'atc', [dart(1), dart(2)], 1), 0)).toBeCloseTo(2 / 21);
    expect(tileProgress(mini(catch40, 'catch40', [], 1), 0)).toBe(0);
  });
});

describe('This turn', () => {
  it('is the visit total, grey at 0, BUST in red', () => {
    expect(turnValue(x01({ total: 60 }))).toEqual({ text: '60', tone: '' });
    expect(turnValue(x01({ total: 0 }))).toEqual({ text: '0', tone: 'zero' });
    expect(turnValue(x01({ bust: true }))).toEqual({ text: 'BUST', tone: 'bust' });
  });

  it('counts hits without a unit in games counted in hits', () => {
    expect(turnValue(mini(atc, 'atc', [dart(1), dart(5)], 1))).toEqual({ text: '1', tone: '' });
  });
});

describe('left column and record panel number', () => {
  it('X01: Left and the score, six stats', () => {
    const p = playerPanel(x01(), false);
    expect([p.label, p.big]).toEqual(['Left', '81']);
    expect(p.stats).toHaveLength(6);
  });

  it('121: Left of the target in orange, and Cleared for the record', () => {
    const m = mini(oneTwentyOne, '121', [dart(20)], 1);
    const p = playerPanel(m, false);
    expect([p.label, p.aim, p.big]).toEqual(['Left of 121', true, '101']);
    expect(recordNow(m as never)).toEqual({ label: 'Cleared', value: null });
  });

  it('ATC: the darts count for the record', () => {
    expect(recordNow(mini(atc, 'atc', [dart(1), dart(5)], 1) as never)).toEqual({ label: 'Darts', value: 2 });
  });

  it('keeps the score split for Hare and Hounds style values', () => {
    expect(tileScore(x01(), 1)).toEqual({ value: '375', of: null });
  });
});
