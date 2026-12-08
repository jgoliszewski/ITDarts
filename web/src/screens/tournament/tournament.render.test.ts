// The tournament screens' pieces rendered: who may start a match, the bracket's states and the League's tie (docs/TURNIEJE.md).
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../net.ts', () => ({ onFx: () => () => {}, send: async () => ({ ok: true }), useSnapshot: () => ({ state: { players: [] } }) }));
import type { Format, Result } from '../../../../games/tournament.ts';
import { tournamentView } from '../../../../games/tournament.ts';
import { DEFAULT_OPTIONS } from '../../../../games/x01/rules.ts';
import type { AvatarSpec } from '../../../../server/avatar.ts';
import type { TournamentInfo } from '../../../../server/protocol.ts';
import { Bracket } from './Bracket.tsx';
import { LeagueMatches, LeagueTable, TieCard } from './League.tsx';
import { ReadyRow } from './parts.tsx';

const NAMES = ['Ann', 'Bob', 'Cy', 'Dee', 'Eve', 'Fay'];
const faces = NAMES.map((): AvatarSpec => ({ kind: 'initials', color: null }));

function info(format: Format, n: number, results: Result[] = [], withdrawn: number[] = [], status: TournamentInfo['status'] = 'active'): TournamentInfo {
  const entrants = NAMES.slice(0, n).map((name, i) => ({ seed: i + 1, playerId: i + 1, name, withdrawn: withdrawn.includes(i + 1), won: false }));
  return {
    id: 1, name: 'Test', format, game: 'x01', options: DEFAULT_OPTIONS, finalOptions: null, description: '501', status,
    createdAt: 0, endedAt: null, entrants, view: tournamentView(format, entrants, results), played: results.length,
  };
}
/** Plays every ready match, the first player winning 2–1, until nothing is ready. */
function playOut(format: Format, n: number): Result[] {
  const results: Result[] = [];
  for (;;) {
    const m = info(format, n, results).view.matches.find(x => x.state === 'ready');
    if (!m) return results;
    results.push({ slot: m.slot, winner: m.a!, loser: m.b!, winnerLegs: 2, loserLegs: 1 });
  }
}
const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);
const count = (s: string, part: string) => s.split(part).length - 1;

describe('the bracket', () => {
  it('lets only the Pilot start a ready match; others see it marked Ready', () => {
    const i = info('cup', 6);
    const ready = i.view.matches.filter(m => m.state === 'ready').length;
    expect(ready).toBeGreaterThan(0);
    const viewer = html(createElement(Bracket, { info: i, faces, wide: false }));
    expect(viewer).not.toContain('<button');
    expect(count(viewer, '>Ready<')).toBe(ready);
    const pilot = html(createElement(Bracket, { info: i, faces, wide: false, onStart: () => {} }));
    expect(count(pilot, '<button class="tr-mb ready"')).toBe(ready);
    expect(count(pilot, 'Tap to start')).toBe(ready);
  });

  it('shows the byes of a bracket that is not a power of 2, and an undecided winner', () => {
    const out = html(createElement(Bracket, { info: info('cup', 6), faces, wide: false }));
    expect(count(out, '>Bye<')).toBe(2);
    expect(out).toContain('To be decided');
  });

  it('strikes out a withdrawn player and marks the walkover', () => {
    const first = info('cup', 4).view.matches.find(m => m.state === 'ready')!;
    const out = html(createElement(Bracket, { info: info('cup', 4, [], [first.b!]), faces, wide: false }));
    expect(out).toContain('>W/O<');
    expect(out).toMatch(/tr-mr lose out/);
  });

  it('puts the winner in the last column, or Ended early when the tournament was ended', () => {
    const results = playOut('cup', 4);
    const done = info('cup', 4, results, [], 'finished');
    const champ = NAMES[done.view.winners![0] - 1];
    expect(html(createElement(Bracket, { info: done, faces, wide: false }))).toMatch(new RegExp(`tr-champ won.*<b>${champ}</b>`));
    expect(html(createElement(Bracket, { info: info('cup', 4, [], [], 'ended'), faces, wide: false }))).toContain('Ended early');
  });

  it('has nothing ready to start once the tournament was ended', () => {
    const out = html(createElement(Bracket, { info: info('cup', 4, [], [], 'ended'), faces, wide: false, onStart: () => {} }));
    expect(out).not.toContain('<button');
    expect(out).not.toContain('>Ready<');
    expect(out).not.toContain('tr-mb ready');
  });
});

describe('the League matches', () => {
  it('lists the ready ones while the tournament is on, and none once it was ended', () => {
    expect(count(html(createElement(LeagueMatches, { info: info('league', 3), faces, onStart: () => {} })), '<button class="tr-rm"')).toBe(3);
    expect(html(createElement(LeagueMatches, { info: info('league', 3, [], [], 'ended'), faces, onStart: () => {} }))).not.toContain('tr-rm');
  });
});

describe('a ready match row', () => {
  const i = info('league', 3);
  const m = i.view.matches.find(x => x.state === 'ready')!;
  it('is a button for the Pilot and plain text for the others', () => {
    expect(html(createElement(ReadyRow, { info: i, m, faces, onStart: () => {} }))).toMatch(/^<button class="tr-rm" aria-label="Start Ann vs Bob"/);
    expect(html(createElement(ReadyRow, { info: i, m, faces }))).toMatch(/^<div class="tr-rm">/);
  });
});

describe('the League tie for first', () => {
  // Three players, each beats the next one 2–1: level on wins, legs and between them.
  const results: Result[] = [
    { slot: '1-2', winner: 1, loser: 2, winnerLegs: 2, loserLegs: 1 },
    { slot: '2-3', winner: 2, loser: 3, winnerLegs: 2, loserLegs: 1 },
    { slot: '1-3', winner: 3, loser: 1, winnerLegs: 2, loserLegs: 1 },
  ];
  const i = info('league', 3, results);

  it('is a three-way tie in this league', () => {
    expect(i.view.tie).toEqual([1, 2, 3]);
  });

  it('lets the Pilot pick one winner or share the title; others only read', () => {
    const pilot = html(createElement(TieCard, { info: i, faces, onPick: () => {} }));
    expect(count(pilot, '<button')).toBe(4);
    expect(pilot).toContain('Shared');
    const viewer = html(createElement(TieCard, { info: i, faces }));
    expect(viewer).not.toContain('<button');
    expect(viewer).toContain('The Pilot picks the winner');
  });

  it('marks the tied players in the table', () => {
    expect(count(html(createElement(LeagueTable, { info: i, faces })), 'Tied for first')).toBe(3);
  });
});

describe('the League table', () => {
  it('lists the players in table order with the leg difference signed', () => {
    const out = html(createElement(LeagueTable, { info: info('league', 3, playOut('league', 3)), faces }));
    expect([...out.matchAll(/<b>([^<]+)<\/b>/g)].map(x => x[1])).toEqual(['Ann', 'Bob', 'Cy']);
    expect(out).toContain('+2');
    expect(out).toContain('−2');
  });

  it('leaves out the legs in Cricket, where they only repeat the wins', () => {
    const x01 = html(createElement(LeagueTable, { info: info('league', 3, playOut('league', 3)), faces }));
    const cricket = html(createElement(LeagueTable, { info: { ...info('league', 3, playOut('league', 3)), game: 'cricket' }, faces }));
    expect(x01).toContain('>Legs<');
    expect(cricket).not.toContain('>Legs<');
    expect(cricket).not.toContain('+2');
  });

  it('marks a withdrawn player', () => {
    expect(html(createElement(LeagueTable, { info: info('league', 3, [], [2]), faces }))).toMatch(/<tr class="out">.*Bob.*Withdrew/);
  });
});
