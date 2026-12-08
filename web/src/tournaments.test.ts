// Ready tournament matches across tournaments (docs/TURNIEJE.md, Ekrany).
import { describe, expect, it } from 'vitest';
import { tournamentView } from '../../games/tournament.ts';
import type { Format } from '../../games/tournament.ts';
import type { TournamentInfo } from '../../server/protocol.ts';
import { readyAll } from './tournaments.ts';

function info(id: number, format: Format, names: string[], results: Parameters<typeof tournamentView>[2] = []): TournamentInfo {
  const entrants = names.map((name, i) => ({ seed: i + 1, playerId: null, name, withdrawn: false, won: false }));
  const view = tournamentView(format, entrants, results);
  return { id, name: `T${id}`, format, game: 'x01', options: {}, finalOptions: null, description: '', status: 'active', createdAt: id, endedAt: null, entrants, view, played: 0 };
}

describe('readyAll', () => {
  it('lists the ready matches of each tournament in turn, with the round and both entrants', () => {
    // 3 in a bracket of 4: Ann has a bye, Bob plays Cy in the semi-final; a League of 3 has all three pairs ready.
    const r = readyAll([info(1, 'cup', ['Ann', 'Bob', 'Cy']), info(2, 'league', ['Di', 'Ed', 'Flo'])]);
    expect(r.map(x => [x.tournament.id, x.round, x.a.name, x.b.name])).toEqual([
      [1, 'Semi-final', 'Bob', 'Cy'],
      [2, 'League', 'Di', 'Ed'], [2, 'League', 'Di', 'Flo'], [2, 'League', 'Ed', 'Flo'],
    ]);
  });

  it('leaves out matches already played and those still waiting for a player', () => {
    const r = readyAll([info(1, 'cup', ['Ann', 'Bob', 'Cy'], [{ slot: 'R1M2', winner: 2, loser: 3, winnerLegs: 1, loserLegs: 0 }])]);
    expect(r.map(x => [x.match.slot, x.round, x.a.name, x.b.name])).toEqual([['R2M1', 'Final', 'Ann', 'Bob']]);
  });
});
