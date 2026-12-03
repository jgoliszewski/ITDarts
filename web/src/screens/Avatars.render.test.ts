// Avatars in the places that choose their colour, label and order (docs/UI.md, Własne awatary).
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
// Anna and Cy picked colours, Bob has an icon, Dee is from before avatars (grey); Eve is a guest.
const players = [
  { id: 1, name: 'Anna', archived: false, avatar: { kind: 'initials', color: '#E0325F' } },
  { id: 2, name: 'Bob', archived: false, avatar: { kind: 'icon', color: '#16B2C9', icon: 'crown' } },
  { id: 3, name: 'Cy', archived: false, avatar: { kind: 'initials', color: '#F5D63D', text: 'C!' } },
  { id: 4, name: 'Dee', archived: false, avatar: { kind: 'initials', color: null } },
];
vi.mock('../net.ts', () => ({ onFx: () => () => {}, send: async () => ({ ok: true }), useSnapshot: () => ({ state: { players } }) }));
import { cricket } from '../../../games/cricket.ts';
import { RematchLabel } from '../components/Avatar.tsx';
import { CompareTable } from '../components/Compare.tsx';
import { ResultCard } from '../components/ResultCard.tsx';
import { MiniHero } from './MiniBoard.tsx';

const tones = (html: string) => [...html.matchAll(/--tone:([^;"]+)/g)].map(x => x[1]);
const labels = (html: string) => [...html.matchAll(/aria-label="([^"]*)"/g)].map(x => x[1]);
const roster = [{ playerId: 1, name: 'Anna' }, { playerId: 2, name: 'Bob' }, { playerId: 3, name: 'Cy' }, { playerId: 4, name: 'Dee' }, { playerId: null, name: 'Eve' }];

describe('Rematch label', () => {
  const last = (left: number[] = []) => roster.map((r, i) => ({ ...r, left: left.includes(i) }));
  const render = (p: ReturnType<typeof last>) => renderToStaticMarkup(createElement('button', null, createElement(RematchLabel, { players: p })));

  it('names the players who stay, up to 3, when withdrawn ones leave three', () => {
    expect(render(last([1, 4]))).toBe('<button>Rematch Anna vs Cy vs Dee</button>');
  });

  it('shows avatars from 4 staying players in their own colours and the last match order', () => {
    const html = render(last([1]));
    expect(html).toContain('>Rematch<span class="av-row">');
    expect(tones(html).slice(0, 3)).toEqual(['#E0325F', '#F5D63D', '#A1A1AA']);
    expect(labels(html)).toEqual(['Anna', 'Cy', 'Dee', 'Eve']);
  });
});

describe('Summary header', () => {
  const faces = [{ kind: 'initials', color: '#E0325F', text: 'AN' }, { kind: 'icon', color: '#16B2C9', icon: 'crown' }, { kind: 'initials', color: '#F5D63D', text: 'CY' }] as const;
  const html = renderToStaticMarkup(createElement(CompareTable, { names: ['Anna', 'Bob', 'Cy'], rows: [], left: [false, true, false], faces: [...faces] }));

  it('from 3 players puts the avatar over the name, in the player\'s own colour', () => {
    expect(html).toContain('class="cmp-names avatars"');
    expect(html).toMatch(/class="avatar initials[^"]*"[^>]*>AN<\/span><span class="nm">Anna<\/span>/);
    expect(tones(html)[0]).toBe('#E0325F');
    expect(tones(html)[2]).toBe('#F5D63D');
  });

  it('draws a withdrawn player all grey with Left under the name', () => {
    expect(html).toMatch(/class="avatar icon left/);
    expect(html).toContain('<span class="nm">Bob</span><small>Left</small>');
  });

  it('gives two players big avatars over their names', () => {
    const two = renderToStaticMarkup(createElement(CompareTable, { names: ['Anna', 'Bob'], rows: [], faces: [faces[0], faces[1]] }));
    expect(two).toContain('class="cmp-names faces"');
    expect(two).toContain('--sz:var(--cmp-av-big)');
  });
});

describe('Leg won / Match won', () => {
  it('rings the winner\'s own avatar in the place colour', () => {
    const html = renderToStaticMarkup(createElement(ResultCard, { kicker: 'Winner', title: 'Cy', who: { roster, winners: [2] } }));
    expect(html).toContain('class="winner-avs"');
    expect(html).toContain('--tone:#F5D63D;--ring:var(--p3)');
    expect(html).toContain('>C!</span>');
  });
});

describe('Cricket hero legend', () => {
  const o = cricket.defaults;
  // Throwing order Cy, Anna, Bob, Eve, Dee: not the order of the roster.
  const m = { game: 'cricket', options: o, roster, record: null, view: { ...cricket.view([], 5, o), order: [2, 0, 1, 4, 3] } } as never;
  const html = renderToStaticMarkup(createElement(MiniHero, { m, flash: null, onDart: () => {}, canEdit: true }));
  const rows = [...html.matchAll(/<span class="n num">(\d)<\/span><span class="avatar[^"]*" style="--tone:([^;"]+)[^>]*>(?:<svg.*?<\/svg>|([^<]*))<\/span><span class="who">(\w+)<\/span>/g)].map(x => [x[1], x[2], x[3] ?? 'svg', x[4]]);

  it('numbers by throwing order, each avatar in its own colour', () => {
    expect(rows).toEqual([['1', '#F5D63D', 'C!', 'Cy'], ['2', '#E0325F', 'AN', 'Anna'], ['3', '#16B2C9', 'svg', 'Bob'], ['4', rows[3][1], 'EV', 'Eve'], ['5', '#A1A1AA', 'DE', 'Dee']]);
  });

  it('gives a guest a colour nobody in the match has', () => {
    expect(['#E0325F', '#16B2C9', '#F5D63D', '#A1A1AA']).not.toContain(rows[3][1]);
  });

  it('shows no legend for 3 players whose names fit', () => {
    const three = { ...(m as object), roster: roster.slice(0, 3), view: { ...cricket.view([], 3, o), order: [0, 1, 2] } } as never;
    expect(renderToStaticMarkup(createElement(MiniHero, { m: three, flash: null, onDart: () => {}, canEdit: true }))).not.toContain('class="legend"');
  });

  it('shows the legend without numbers when a name overflows', () => {
    const three = { ...(m as object), roster: roster.slice(0, 3), view: { ...cricket.view([], 3, o), order: [0, 1, 2] } } as never;
    const out = renderToStaticMarkup(createElement(MiniHero, { m: three, flash: null, onDart: () => {}, canEdit: true, overflow: true }));
    expect(out).toContain('class="legend"');
    expect(out).not.toContain('<span class="n num">');
  });
});
