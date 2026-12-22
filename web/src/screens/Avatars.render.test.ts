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
import { CompareTable } from '../components/Compare.tsx';
import { LastMatchCard, NewestRecordCard, PlayerOfMonthPoster, RematchButton, StreakPoster, WeekCard, effectsLine } from '../components/Home.tsx';
import { HolderAvatars, ResultCard } from '../components/ResultCard.tsx';
import { PlayerColumn } from './GameMain.tsx';
import { RecordsDialog } from './Lobby.tsx';

const tones = (html: string) => [...html.matchAll(/--tone:([^;"]+)/g)].map(x => x[1]);
const roster = [{ playerId: 1, name: 'Anna' }, { playerId: 2, name: 'Bob' }, { playerId: 3, name: 'Cy' }, { playerId: 4, name: 'Dee' }, { playerId: null, name: 'Eve' }];

describe('Rematch and the last match on the main screen', () => {
  const last = (left: number[] = []) => ({
    id: 1, game: 'shanghai' as const, description: 'Shanghai · Solo · 7 rounds', endedAt: 0, status: 'finished' as const, checkout: null,
    players: roster.map((r, i) => ({ ...r, value: `${90 - i} points`, avg: null, winner: i === 2, left: left.includes(i) })),
  });
  const p = players as never;

  it('stacks the avatars of the players who stay, in their own colours and the last match order', () => {
    const render = (left: number[]) => renderToStaticMarkup(createElement(RematchButton, { last: last(left), players: p, onClick: () => {} }));
    const html = render([1]);
    expect(tones(html).slice(0, 3)).toEqual(['#E0325F', '#F5D63D', '#A1A1AA']);
    expect(tones(html)).toHaveLength(4);
    expect(html).toContain('Shanghai · Anna, Cy +2');
    // Five stay: four avatars and the count of the rest.
    expect(tones(render([]))).toHaveLength(4);
    expect(render([])).toContain('class="home-more">+1<');
  });

  it('lists the winner first and a removed player last, greyed and marked Left', () => {
    const html = renderToStaticMarkup(createElement(LastMatchCard, { last: last([0]), players: p }));
    expect([...html.matchAll(/<b>([^<]+)<\/b>/g)].map(x => x[1])).toEqual(['Cy', 'Bob', 'Dee', 'Eve', 'Anna']);
    expect(html).toContain('5 players');
    expect(html).toMatch(/home-last-r  left"><span class="avatar initials left/);
  });
});

describe('Dashboard tiles on the kiosk', () => {
  const p = players as never;
  const last = (o: object) => ({ id: 1, game: 'x01' as const, description: 'X01 · 501', endedAt: 0, status: 'finished' as const, checkout: null, players: roster.slice(0, 2).map((r, i) => ({ ...r, value: String(i), avg: null, winner: i === 1, left: false })), ...o }) as never;

  it('puts Rematch on the last match, except on the phone and after a tournament match', () => {
    const html = (o: object, onRematch?: () => void) => renderToStaticMarkup(createElement(LastMatchCard, { last: last(o), players: p, onRematch }));
    expect(html({}, () => {})).toContain('Rematch</button>');
    expect(html({ teams: [[0], [1]] }, () => {})).toContain('Rematch</button>');
    expect(html({})).not.toContain('Rematch');
    expect(html({ tournament: { id: 1 } }, () => {})).not.toContain('Rematch');
  });

  it('shows the newest record with both ways to play one, and a hint without any', () => {
    const rec = (at: number, who: string, chase: object[]) => ({ key: who, game: 'atc', title: 'ATC', sub: 'Any', label: 'ATC · Any', value: '24 darts', who, at, chase, options: {}, coop: false, minPlayers: 1, maxPlayers: 1 });
    const render = (records: object[] | undefined) => renderToStaticMarkup(createElement(NewestRecordCard, { records: records as never, onPick: () => {}, onAll: () => {} }));
    const html = render([rec(1, 'Anna', []), rec(2, 'Bob', [{ who: 'Cy', value: '27 darts' }])]);
    expect(html).toContain('<b>Bob</b>');
    expect(html).toContain('Beat it</button>');
    expect(html).toContain('All records</button>');
    expect(render([])).toContain('No records yet');
    expect(render([])).not.toContain('All records');
    expect(render(undefined)).not.toContain('No records yet');
  });

  it('lists all records one game at a time: every game with its count, only the picked one\'s records', () => {
    vi.stubGlobal('HTMLElement', class {});
    vi.stubGlobal('document', { activeElement: null });
    const rec = (game: string, title: string, sub: string) => ({ key: `${game}:${sub}`, game, title, sub, label: `${title} · ${sub}`, value: '24 darts', who: 'Anna', at: 1, chase: [], options: {}, coop: false, minPlayers: 1, maxPlayers: 1 });
    const html = renderToStaticMarkup(createElement(RecordsDialog, { records: [rec('atc', 'ATC', 'Any'), rec('121', '121', '3 visits'), rec('121', '121', '4 visits')] as never, game: '121', onGame: () => {}, onPick: () => {}, onClose: () => {} }));
    vi.unstubAllGlobals();
    expect([...html.matchAll(/aria-pressed="(\w+)".*?<b>([^<]+)<\/b><span class="num">(\d)/g)].map(x => x.slice(1))).toEqual([['false', 'ATC', '1'], ['true', '121', '2']]);
    expect([...html.matchAll(/aria-label="(Record attempt[^"]*)"/g)].map(x => x[1])).toEqual(['Record attempt: 121 · 3 visits, record 24 darts by Anna', 'Record attempt: 121 · 4 visits, record 24 darts by Anna']);
  });

  it('names the month only while last month\'s winner stays, and shows the change', () => {
    const now = new Date();
    const render = (back: number, change: number | null) => renderToStaticMarkup(createElement(PlayerOfMonthPoster, { best: { id: 1, avg: 58.44, matches: 3, month: new Date(now.getFullYear(), now.getMonth() - back, 1).getTime(), change }, players: p }));
    expect(render(0, 4.3)).toContain('Player of the month</span>');
    expect(render(0, 4.3)).toContain('3 matches · ↑ 4.3');
    expect(render(0, -1)).toContain('↓ 1.0');
    expect(render(0, null)).toContain('3 matches</span>');
    expect(render(1, null)).toContain(`Player of the month · ${new Date(now.getFullYear(), now.getMonth() - 1, 1).toLocaleDateString('en-GB', { month: 'long' })}`);
    expect(tones(render(0, null))[0]).toBe('#E0325F');
  });

  it('says how to get on an empty tile, but not while it loads', () => {
    const render = (streak: null | undefined) => renderToStaticMarkup(createElement(StreakPoster, { streak, players: p }));
    expect(render(null)).toContain('Win 2 matches in a row');
    expect(render(undefined)).not.toContain('Win 2');
  });

  it('scales the bars to the busiest day and adds the matches up', () => {
    const html = renderToStaticMarkup(createElement(WeekCard, { week: [0, 0, 4, 0, 0, 2, 1].map((matches, i) => ({ at: i * 86_400_000, matches })) }));
    expect([...html.matchAll(/height:(\d+)%/g)].map(x => x[1])).toEqual(['0', '0', '100', '0', '0', '50', '25']);
    expect(html).toContain('7 matches');
    expect(html.match(/class="now"/g)).toHaveLength(1);
  });
});

describe('Record holders', () => {
  const render = (who: string, max?: number) => renderToStaticMarkup(createElement(HolderAvatars, { who, max }));

  it('shows the whole team up to the limit', () => {
    expect(tones(render('Anna & Bob & Cy', 3))).toEqual(['#E0325F', '#16B2C9', '#F5D63D']);
  });

  it('keeps a bigger team to the limit, the last circle counting the rest', () => {
    const html = render('Anna & Bob & Cy & Dee', 3);
    expect(tones(html)).toHaveLength(2);
    expect(html).toContain('class="avatar more" aria-hidden="true">+2<');
    expect(tones(render('Anna & Bob & Cy & Dee'))).toHaveLength(4);
  });
});

describe('Effects tile line', () => {
  const fx = (sounds: boolean, caller: boolean, leds: boolean, muted = false) => effectsLine({ sounds, caller, leds, muted });

  it('says what is on in one short line, keeping LEDs in capitals', () => {
    expect(fx(true, true, true)).toBe('All on');
    expect(fx(false, false, false)).toBe('All off');
    expect(fx(true, true, false)).toBe('Sounds and caller on');
    expect(fx(false, true, true)).toBe('Caller and LEDs on');
    expect(fx(false, false, true)).toBe('LEDs on');
    expect(fx(true, true, true, true)).toBe('Muted');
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
  const html = renderToStaticMarkup(createElement(PlayerColumn, { m, board: true, overflow: false, onRecords: () => {} }));
  const rows = [...html.matchAll(/<span class="n num">(\d)<\/span><span class="avatar[^"]*" style="--tone:([^;"]+)[^>]*>(?:<svg.*?<\/svg>|([^<]*))<\/span><span class="who">(\w+)<\/span>/g)].map(x => [x[1], x[2], x[3] ?? 'svg', x[4]]);

  it('numbers by throwing order, each avatar in its own colour', () => {
    expect(rows).toEqual([['1', '#F5D63D', 'C!', 'Cy'], ['2', '#E0325F', 'AN', 'Anna'], ['3', '#16B2C9', 'svg', 'Bob'], ['4', rows[3][1], 'EV', 'Eve'], ['5', '#A1A1AA', 'DE', 'Dee']]);
  });

  it('gives a guest a colour nobody in the match has', () => {
    expect(['#E0325F', '#16B2C9', '#F5D63D', '#A1A1AA']).not.toContain(rows[3][1]);
  });

  it('shows no legend for 3 players whose names fit', () => {
    const three = { ...(m as object), roster: roster.slice(0, 3), view: { ...cricket.view([], 3, o), order: [0, 1, 2] } } as never;
    expect(renderToStaticMarkup(createElement(PlayerColumn, { m: three, board: true, overflow: false, onRecords: () => {} }))).not.toContain('class="legend"');
  });

  it('shows the legend without numbers when a name overflows', () => {
    const three = { ...(m as object), roster: roster.slice(0, 3), view: { ...cricket.view([], 3, o), order: [0, 1, 2] } } as never;
    const out = renderToStaticMarkup(createElement(PlayerColumn, { m: three, board: true, overflow: true, onRecords: () => {} }));
    expect(out).toContain('class="legend"');
    expect(out).not.toContain('<span class="n num">');
  });
});
