import { describe, expect, it } from 'vitest';
import { GAMES, GAME_GROUPS } from './index.ts';

describe('game groups', () => {
  it('cover every game exactly once, in the order of docs/GRY.md', () => {
    expect(GAME_GROUPS.map(g => [g.title, g.ids])).toEqual([
      ['Classic', ['x01']],
      ['Practice', ['atc', 'fullboard', '121', 'randomco', 'freethrow', 'catch40', 'bobs27']],
      ['Versus', ['cricket', 'killer', 'hol', 'shanghai', 'knockout', 'football', 'bullseye', 'hare']],
      ['Party', ['gotcha', 'snakes', 'tictactoe', 'glass', 'closest', 'halveit', 'survivor']],
    ]);
    expect(GAME_GROUPS.flatMap(g => g.ids).sort()).toEqual(Object.keys(GAMES).sort());
  });

  it('note under the Party header only', () => {
    expect(GAME_GROUPS.map(g => g.note ?? null)).toEqual([null, null, null, 'No darts skill needed']);
  });
});
