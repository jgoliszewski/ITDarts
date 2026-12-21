import { describe, expect, it } from 'vitest';
import { parseDart } from './darts.ts';
import { GAMES } from './index.ts';
import { dartCue, type GameId, type TurnEvent } from './turns.ts';

const darts = (...s: string[]): TurnEvent[] => [{ t: 'start', starter: 0 }, ...s.map(x => ({ t: 'dart' as const, dart: parseDart(x)!, at: 0 }))];
const cue = (game: GameId, ...s: string[]) =>
  dartCue(game, GAMES[game].view(darts(...s), 2, GAMES[game].defaults), s.length - 1);

describe('dart sounds', () => {
  it('sounds every dart in ATC, Full Board and Cricket', () => {
    expect(cue('atc', 'S1')).toBe('hit');
    expect(cue('atc', 'S1', 'S5')).toBe('miss');
    expect(cue('fullboard', 'S7', 'S7')).toBe('miss');
    expect(cue('cricket', 'T20')).toBe('hit');
    expect(cue('cricket', 'S14')).toBe('miss');
  });
  it('sounds every dart in Shanghai: a hit on the round number, a miss elsewhere', () => {
    expect(cue('shanghai', 'D1')).toBe('hit');
    expect(cue('shanghai', 'D1', 'S2')).toBe('miss');
  });
  it("sounds every dart in Bob's 27: a hit on the double of the round, a miss elsewhere", () => {
    expect(cue('bobs27', 'D1')).toBe('hit');
    expect(cue('bobs27', 'D1', 'S1')).toBe('miss');
    expect(cue('bobs27', 'D1', 'D1', 'D2')).toBe('miss');
  });
  it('sounds a Bullseye dart by its points: a gain hit, −1 miss, 0 silent', () => {
    expect(cue('bullseye', '25')).toBe('hit');
    expect(cue('bullseye', '25', 'Bull')).toBe('hit');
    expect(cue('bullseye', '25', 'S20')).toBeNull();
    expect(cue('bullseye', '25', 'T20')).toBe('miss');
    expect(cue('bullseye', '25', 'Miss')).toBe('miss');
  });
  it('sounds Higher or Lower once, when the visit is decided', () => {
    expect(cue('hol', 'S20', 'S20')).toBeNull();
    expect(cue('hol', 'S20', 'S20', 'S20')).toBe('hit');
    expect(cue('hol', 'S20', 'S5', 'S1')).toBe('miss');
    expect(cue('hol', 'T20', 'Miss')).toBe('miss');
  });
  it('sounds a Closest dart only in the bull or the 25', () => {
    expect(cue('closest', 'Bull')).toBe('hit');
    expect(cue('closest', '25')).toBe('hit');
    expect(cue('closest', 'T20')).toBeNull();
  });
  it('stays silent in the other games', () => {
    expect(cue('x01', 'T20')).toBeNull();
    expect(cue('killer', 'D20')).toBeNull();
  });
});
