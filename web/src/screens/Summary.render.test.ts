// The summary of a tournament match (docs/TURNIEJE.md, Ekrany): the advance note, Back to tournament and Next match
// only while a match of that tournament is ready, never Rematch or New match.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../net.ts', () => ({ onFx: () => () => {}, send: async () => ({ ok: true }), useSnapshot: () => ({ state: { players: [] } }) }));
import type { Result } from '../../../games/tournament.ts';
import { tournamentView } from '../../../games/tournament.ts';
import { DEFAULT_OPTIONS } from '../../../games/x01/rules.ts';
import type { ClientState, TournamentInfo } from '../../../server/protocol.ts';
import { SCREENS } from '../catalog/screens/states.ts';
import { Summary } from './Summary.tsx';

const base = SCREENS.find(x => x.id === 'summary')!.state;

function cup(results: Result[]): TournamentInfo {
  const entrants = ['Ann', 'Bob', 'Cy', 'Dee'].map((name, i) => ({ seed: i + 1, playerId: null, name, withdrawn: false, withdrawnAt: null, won: false }));
  return {
    id: 7, name: 'Cup', format: 'cup', game: 'x01', options: DEFAULT_OPTIONS, finalOptions: null, description: '501', status: 'active',
    createdAt: 0, endedAt: null, entrants, view: tournamentView('cup', entrants, results), played: results.length,
  };
}
const SEMIS: Result[] = [{ slot: 'R1M1', winner: 1, loser: 4, winnerLegs: 2, loserLegs: 0 }];
const ALL: Result[] = [...SEMIS, { slot: 'R1M2', winner: 2, loser: 3, winnerLegs: 2, loserLegs: 0 }, { slot: 'R2M1', winner: 2, loser: 1, winnerLegs: 2, loserLegs: 1 }];

function render(over: Partial<ClientState>, pilot = true, wide = false) {
  const s = { ...base, ...over, you: { ...base.you, isPilot: pilot } } as ClientState;
  return renderToStaticMarkup(createElement(Summary, { s, wide, onNew: () => {}, onMenu: () => {} }));
}

describe('the summary of a tournament match', () => {
  for (const wide of [false, true]) {
    it(`offers Back to tournament and Next match while one is ready, never Rematch (${wide ? 'TV' : 'phone'})`, () => {
      const out = render({ summaryTournament: { id: 7, note: 'Ann → Final' }, tournaments: [cup(SEMIS)] }, true, wide);
      expect(out).toContain('Ann → Final');
      expect(out).toContain('Back to tournament');
      expect(out).toContain('Next match · Bob vs Cy');
      expect(out).not.toContain('Rematch');
      expect(out).not.toContain('New match');
    });

    it(`has no Next match after the deciding match (${wide ? 'TV' : 'phone'})`, () => {
      // The final settled the tournament: it is no longer active, so nothing of it is ready.
      const out = render({ summaryTournament: { id: 7, note: 'Bob wins the tournament' }, tournaments: [] }, true, wide);
      expect(out).toContain('Back to tournament');
      expect(out).not.toContain('Next match');
      expect(out).not.toContain('Rematch');
    });
  }

  it('has no Next match when only another tournament has a ready match', () => {
    const other = { ...cup(SEMIS), id: 8 };
    const out = render({ summaryTournament: { id: 7, note: null }, tournaments: [{ ...cup(ALL) }, other] });
    expect(out).not.toContain('Next match');
  });

  it('tells a watcher to choose on the Pilot, without buttons', () => {
    const out = render({ summaryTournament: { id: 7, note: null }, tournaments: [cup(SEMIS)] }, false);
    expect(out).toContain('Next match, tournament or lobby: choose on the pilot.');
    expect(out).not.toContain('Back to tournament');
  });

  it('keeps Rematch for an ordinary match', () => {
    const out = render({ summaryTournament: null, tournaments: [cup(SEMIS)] });
    expect(out).toContain('Rematch');
    expect(out).not.toContain('Back to tournament');
  });
});
