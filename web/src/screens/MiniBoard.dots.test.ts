// Repro: Football hero board draws a dart at the middle of its field, not where Board Manager says it stuck.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../net.ts', () => ({ onFx: () => () => {}, send: async () => ({ ok: true }), useSnapshot: () => ({}) }));
import { bullseye } from '../../../games/bullseye.ts';
import { football } from '../../../games/football.ts';
import { hasBoard } from './MiniBoard.tsx';
import { Scene } from './GameMain.tsx';
import { DOT, SHOWN, coordsSpot, dartSpot } from '../components/Dartboard.tsx';
import { HeroBoard } from '../components/HeroBoard.tsx';
import { boardOf } from '../components/targets.ts';

const o = { kickOff: 'any', goals: 5, bullOff: 'off' } as const;
// A single 20 thrown into the INNER single, a bit left of centre.
const coords = { x: -0.05, y: 0.4 }; // 68 mm from the centre, 7 degrees left of the 20 wire
const events = [{ t: 'dart', dart: { n: 20, m: 1 }, coords, at: 1 }] as never[];

const heroDot = (game: 'football' | 'bullseye') => {
  const view = game === 'football' ? football.view(events, 2, o as never) : bullseye.view(events, 2, bullseye.defaults);
  const m = { game, options: game === 'football' ? o : bullseye.defaults, roster: [{ name: 'A' }, { name: 'B' }], view } as never;
  return renderToStaticMarkup(createElement(Scene, { m, onRecords: () => {} }));
};

describe('Football hero board', () => {
  it('draws a dart with coords where it stuck', () => {
    const svg = heroDot('football');
    const dot = /<svg class="target-board"[\s\S]*?<circle cx="([-\d.e]+)" cy="([-\d.e]+)" r="7"/.exec(svg);
    expect(dot, 'a dart dot on the board').not.toBeNull();
    const [ex, ey] = coordsSpot(coords.x, coords.y);
    const off = Math.hypot(Number(dot![1]) - ex, Number(dot![2]) - ey);
    expect(off, `dot at ${dot![1]},${dot![2]}; coords put it at ${ex.toFixed(0)},${ey.toFixed(0)}`).toBeLessThan(2);
  });
});

describe('Bullseye hero board', () => {
  it('draws a dart with coords where it stuck', () => {
    const dot = /<svg class="target-board"[\s\S]*?<circle cx="([-\d.e]+)" cy="([-\d.e]+)" r="7"/.exec(heroDot('bullseye'));
    const [ex, ey] = coordsSpot(coords.x, coords.y);
    expect(Math.hypot(Number(dot![1]) - ex, Number(dot![2]) - ey)).toBeLessThan(2);
  });
});

// The hero board of ATC, Full Board, Shanghai, Football and Bullseye (HeroBoard) with and without coords.
describe('dart dots on the hero board', () => {
  const dots = (darts: { dart: { n: number; m: 1 | 2 | 3 }; good: boolean; coords?: { x: number; y: number } }[]) =>
    [...renderToStaticMarkup(createElement(HeroBoard, { board: boardOf({ state: 'none' }), darts, label: 'x' }))
      .matchAll(/<circle cx="([-\d.e]+)" cy="([-\d.e]+)" r="7"/g)].map(m => [Number(m[1]), Number(m[2])]);

  it('keeps a miss with coords far off the board inside the view, on its own side', () => {
    const [[x, y]] = dots([{ dart: { n: 0, m: 1 }, good: false, coords: { x: 3, y: -3 } }]);
    expect(Math.abs(x) + DOT).toBeLessThanOrEqual(380);
    expect(Math.abs(y) + DOT).toBeLessThanOrEqual(380);
    expect(Math.hypot(x, y)).toBeCloseTo(368);
    expect(x).toBeGreaterThan(0); // down and right
    expect(y).toBeGreaterThan(0);
  });

  it('puts a miss that Board Manager reports at (0, 0) off the board like a miss without coords, not on the bull', () => {
    const miss = { dart: { n: 0, m: 1 as const }, good: false };
    expect(dots([{ ...miss, coords: { x: 0, y: 0 } }])).toEqual([[...dartSpot(miss.dart, 0, SHOWN)]]);
    expect(dots([{ ...miss, coords: { x: 0.5, y: 0 } }])).toEqual([[...dartSpot(miss.dart, 0, SHOWN)]]);
  });

  it('draws miss dots under the numbers, so a number stays readable', () => {
    const svg = renderToStaticMarkup(createElement(HeroBoard, { board: boardOf({ state: 'none' }), darts: [{ dart: { n: 0, m: 1 }, good: false, coords: { x: 3, y: 0 } }], label: 'x' }));
    expect(svg.indexOf('r="7"')).toBeLessThan(svg.indexOf('<text'));
  });

  it('puts a dart without coords in the middle of its field, as before', () => {
    const darts = [{ dart: { n: 20, m: 1 as const }, good: true }, { dart: { n: 5, m: 3 as const }, good: false }];
    expect(dots(darts)).toEqual(darts.map((d, i) => [...dartSpot(d.dart, i, SHOWN)]));
  });
});

describe('hasBoard for Cricket and Killer', () => {
  const cricket = (sectors: string) => ({ game: 'cricket', options: { sectors } }) as never;
  it('shows the board in Cricket with either sectors, and in Killer', () => {
    expect(hasBoard(cricket('random'))).toBe(true);
    expect(hasBoard(cricket('classic'))).toBe(true);
    expect(hasBoard({ game: 'killer', options: {} } as never)).toBe(true);
    expect(hasBoard({ game: 'bobs27', options: {} } as never)).toBe(true);
  });
  it('shows no board in a game without one', () => {
    expect(hasBoard({ game: 'knockout', options: {} } as never)).toBe(false);
  });
});
