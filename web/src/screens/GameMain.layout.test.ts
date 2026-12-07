// The three-column game screen (docs/UI.md, Ekran wyników; ADR 0005): the player, the scene with the strip, the tiles.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../net.ts', () => ({ onFx: () => () => {}, send: async () => ({ ok: true }), useSnapshot: () => ({}) }));
import { oneTwentyOne } from '../../../games/121.ts';
import { catch40 } from '../../../games/catch40.ts';
import { killer } from '../../../games/killer.ts';
import { atc } from '../../../games/race.ts';
import { GameMain } from './GameMain.tsx';

const roster = ['Maximilian', 'Bob', 'Cy', 'Di', 'Ed'].map(name => ({ name, playerId: null }));
const record = { label: 'Darts', value: '41', raw: 41, by: 'Cy', at: 1, better: 'lower', coop: false, personal: [null, null, null], team: null, top: [] };
const atcMatch = (rec: object | null, n = 3) => {
  const o = { ...atc.defaults, order: 'numeric' as const };
  return { game: 'atc', options: o, roster: roster.slice(0, n), record: rec, view: atc.view([{ t: 'dart', dart: { n: 1, m: 1 }, at: 1 }], n, o) } as never;
};
const render = (m: never) => renderToStaticMarkup(createElement(GameMain, { m, flash: null, onFix: () => {}, isPilot: true, onRecords: () => {}, actions: null }));
/** The markup of the section with this class, up to its closing tag. */
const part = (html: string, cls: string) => html.slice(html.indexOf(`class="${cls}`), html.indexOf('</section>', html.indexOf(`class="${cls}`)));

describe('board games: three columns', () => {
  it('puts the player, the record panel and the stats in the left column, the board in the middle', () => {
    const html = render(atcMatch(record));
    const left = part(html, 'card pcol'), board = part(html, 'card bcard');
    expect(left).toContain('Maximilian');
    expect(left).toContain('class="slist');
    expect(left).toContain('class="rec3"');
    expect(left).not.toContain('target-board');
    expect(board).toContain('target-board');
    expect(board).not.toContain('rec3');
  });

  it('shows the record panel only in a game with a record', () => {
    expect(render(atcMatch(null))).not.toContain('rec3');
  });

  it('keeps the darts tappable to fix, in the strip after This turn', () => {
    const html = render(atcMatch(null));
    expect(html).toContain('This turn');
    expect(html).toContain('aria-label="Fix dart 1: S1"');
  });

  it('draws a tile per player with Done and Darts and a progress bar', () => {
    const html = render(atcMatch(null));
    expect(html.match(/class="pt /g)).toHaveLength(3);
    expect(html).toContain('>Done<');
    expect(html).toContain(`width:${((1 / 21) * 100).toFixed(1)}%`);
  });

  it('switches to one line per player from 5 players', () => {
    expect(render(atcMatch(null, 5)).match(/class="tmin"/g)).toHaveLength(5);
    expect(render(atcMatch(null, 4))).not.toContain('class="tmin"');
  });
});

describe('Killer: the hearts under the name', () => {
  const o = { ...killer.defaults, lives: 5 };
  const m = { game: 'killer', options: o, roster: roster.slice(0, 3), record: null, view: killer.view([{ t: 'numbers', numbers: [14, 5, 17] }], 3, o) } as never;

  it('puts the hearts in their own row under the name', () => {
    expect(part(render(m), 'card pcol')).toContain('<div class="hx"><div class="hearts" aria-label="5 of 5 lives">');
  });

  it('drops the line about the double to hit', () => {
    expect(render(m)).not.toContain('Hit your double');
  });
});

describe('121 and Catch 40: route, attempt bar and target axis', () => {
  it('121 shows the darts left over the attempt and the axis from the target', () => {
    const o = oneTwentyOne.defaults;
    const html = render({ game: '121', options: o, roster: roster.slice(0, 1), record: null, view: oneTwentyOne.view([{ t: 'dart', dart: { n: 20, m: 1 }, at: 1 }] as never, 1, o) } as never);
    expect(html).toContain('Darts left');
    expect(html.match(/class="num (used|cur|free)"/g)).toHaveLength(9);
    expect(html).toContain('class="vl');
    expect(html).toContain('Left of 121');
  });

  it('stacks the route, the attempt bar and the axis over the full width of the scene', () => {
    const o = oneTwentyOne.defaults;
    const html = render({ game: '121', options: o, roster: roster.slice(0, 1), record: null, view: oneTwentyOne.view([], 1, o) } as never);
    const scene = part(html, 'card scene');
    const at = (cls: string) => scene.indexOf(`class="${cls}`);
    expect(at('route')).toBeGreaterThan(-1);
    expect(at('route')).toBeLessThan(at('att'));
    expect(at('att')).toBeLessThan(at('vl'));
    expect(scene).not.toContain('scol');
  });

  it('Catch 40 shows the checkout points of each dart', () => {
    const o = catch40.defaults;
    const html = render({ game: 'catch40', options: o, roster: roster.slice(0, 2), record: null, view: catch40.view([], 2, o) } as never);
    expect(html).toContain('Checkout now');
    expect([...html.matchAll(/class="num (?:used|cur|free)">(\d)</g)].map(x => x[1])).toEqual(['3', '3', '2', '1', '1', '1']);
  });
});
