import { describe, expect, it } from 'vitest';
import { parseDart } from './darts.ts';
import { knockout, roundEndText } from './knockout.ts';
import type { TurnEvent } from './turns.ts';

let clock = 0;
const d = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const visit = (...s: string[]): TurnEvent[] => [...s.map(d), next];
const o = knockout.defaults;
const events = (log: TurnEvent[], players: number) => knockout.happenings(log, players, o).map(h => h.fact.kind === 'game' ? `${h.slot} ${h.fact.event}` : null).filter(Boolean);

describe('knockout', () => {
  it('takes a life from the lowest visit at the end of the round', () => {
    const log = [...visit('S20', 'S20', 'S20'), ...visit('S5', 'S1', 'S1'), ...visit('T20', 'S1', 'S1')];
    const mid = knockout.view(log.slice(0, 8), 3, o);
    expect(mid.lives).toEqual([3, 3, 3]);
    expect(mid.lowest).toBe(7);
    const v = knockout.view(log, 3, o);
    expect(v.lives).toEqual([3, 2, 3]);
    expect(v.roundEnd).toEqual({ losers: [1], out: [], replayed: false });
    // The lowest visit is bad news when it is thrown; the round's end says nothing to the last player, who was safe.
    expect(events(log, 3)).toEqual(['V2:lowest lowest']);
  });

  it('gives bad news only to a visit that is the lowest so far, not to the first one of a round', () => {
    // Kuba throws first and low: nothing yet. Ola goes lower (tie counts). Ada is safe and hears nothing when Kuba and Ola lose.
    const log = [...visit('S5'), ...visit('S5'), ...visit('S20')];
    expect(events(log, 3)).toEqual(['V2:lowest lowest']);
    expect(knockout.view(log, 3, o).lives).toEqual([2, 2, 3]);
    // The last player lowest of all hears it once more as the life goes.
    expect(events([...visit('S20'), ...visit('S5')], 2)).toEqual(['V2:lowest lowest', 'V2:life lifeLost']);
  });

  it('takes a life from everyone tied on the lowest visit', () => {
    const v = knockout.view([...visit('S10'), ...visit('S10'), ...visit('S20')], 3, o);
    expect(v.lives).toEqual([2, 2, 3]);
    expect(roundEndText(v.roundEnd!, ['Kuba', 'Ola', 'Ada'])).toBe('Kuba, Ola lose a life');
  });

  it('moves the starter on by one each round and skips players who are out', () => {
    // Round 1 starts with player 0, round 2 with player 1.
    let v = knockout.view([...visit('S1'), ...visit('S20'), ...visit('S20')], 3, o);
    expect(v.current).toBe(1);
    v = knockout.view([...visit('S1'), ...visit('S20'), ...visit('S20'), ...visit('S20'), ...visit('S20')], 3, o);
    expect(v.current).toBe(0);
  });

  it('puts a player out with the last life and lets the last one standing win', () => {
    // Player 1 throws lowest three rounds running; with two players that ends the game.
    const round = (lo: number) => (lo === 0 ? [...visit('S1'), ...visit('S20')] : [...visit('S20'), ...visit('S1')]);
    const log = [...round(1), ...round(0), ...round(1)];
    const v = knockout.view(log, 2, o);
    expect(v.lives).toEqual([3, 0]);
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([0]);
    expect(v.rows[1]).toMatchObject({ meta: 'Out', out: true });
    expect(v.roundEnd).toEqual({ losers: [1], out: [1], replayed: false });
    expect(events(log, 2).slice(-3)).toEqual(['V6:lowest lowest', 'V6:life lifeLost', 'V6:out eliminated']);
  });

  it('does not count a round that would put everyone out', () => {
    // Two players, one life each after two tied rounds; a third tie would put both out.
    const tie = [...visit('S10'), ...visit('S10')];
    let v = knockout.view([...tie, ...tie], 2, o);
    expect(v.lives).toEqual([1, 1]);
    v = knockout.view([...tie, ...tie, ...tie], 2, o);
    expect(v.lives).toEqual([1, 1]);
    expect(v.phase).toBe('throwing');
    expect(roundEndText(v.roundEnd!, ['Kuba', 'Ola'])).toBe('Round replayed: everyone would be out');
  });

  it('puts out every tied player on the last life while someone is left', () => {
    // Players 0 and 1 tie lowest three rounds running; player 2 wins. Visits go in throwing order: 0 1 2, 1 2 0, 2 0 1.
    const r = (a: string, b: string, c: string) => [...visit(a), ...visit(b), ...visit(c)];
    const log = [...r('S1', 'S1', 'S20'), ...r('S1', 'S20', 'S1'), ...r('S20', 'S1', 'S1')];
    const v = knockout.view(log, 3, o);
    expect(v.lives).toEqual([0, 0, 3]);
    expect(v.winners).toEqual([2]);
  });

  it('keeps the finished round on screen until the takeout, then clears the totals', () => {
    const log = [...visit('S20'), d('S1'), d('S1'), d('S1')];
    const open = knockout.view(log, 2, o);
    expect(open.roundTotals).toEqual([20, 3]);
    expect(open.roundEnd?.losers).toEqual([1]);
    const closed = knockout.view([...log, next], 2, o);
    expect(closed.roundTotals).toEqual([null, null]);
    expect(closed.roundEnd?.losers).toEqual([1]);
    expect(knockout.view([...log, next, d('S5')], 2, o).roundEnd).toBeNull();
  });

  it('counts a miss as zero and keeps points and visits for the average', () => {
    const v = knockout.view([...visit('MISS', 'T20', 'S5'), ...visit('S1')], 2, o);
    expect(v.stats).toMatchObject([{ points: 65, visits: 1 }, { points: 1, visits: 1 }]);
  });

  it('calls each visit total and undoes a lost life with Undo', () => {
    const log = [...visit('S20'), ...visit('S1')];
    expect(knockout.happenings(log, 2, o).filter(h => h.fact.kind === 'calledTotal').map(h => h.fact)).toEqual([
      { kind: 'calledTotal', total: 20 }, { kind: 'calledTotal', total: 1 },
    ]);
    expect(knockout.view([...log, { t: 'undo' }], 2, o).lives).toEqual([3, 3]);
  });
});

describe('knockout summary keys', () => {
  const remove = (player: number): TurnEvent => ({ t: 'remove', player, scope: 'match' });
  const end: TurnEvent = { t: 'end' };
  /** Plays visits for whoever is up, `shots[p]` for player p, until `stop` says so. */
  const play = (players: number, shots: string[], stop: (v: ReturnType<typeof knockout.view>) => boolean, start: TurnEvent[] = []) => {
    const log = [...start];
    for (let i = 0; i < 60; i++) {
      const v = knockout.view(log, players, o);
      if (stop(v)) break;
      log.push(...visit(shots[v.current]));
    }
    return { log, view: knockout.view(log, players, o) };
  };
  const won = (v: { phase: string }) => v.phase === 'matchWon';

  it('keeps the highest complete visit as best, absent before the first', () => {
    const v = knockout.view([...visit('S20'), ...visit('T20', 'S5')], 3, o);
    expect(v.stats[0].best).toBe(20);
    expect(v.stats[1].best).toBe(65);
    expect(v.stats[2]).not.toHaveProperty('best');
    expect(v.stats[2]).toMatchObject({ points: 0, visits: 0 });
  });

  it('keeps the highest visit, not the latest or the lowest', () => {
    // Round 1: Ann 5, Bob 20. Round 2 starts with Bob: 1, then Ann 21.
    const v = knockout.view([...visit('S5'), ...visit('S20'), ...visit('S1'), ...visit('S20', 'S1')], 2, o);
    expect(v.stats.map(s => s.best)).toEqual([21, 20]);
  });

  it('counts a visit of zero as a best of 0', () => {
    expect(knockout.view(visit('Miss'), 2, o).stats[0].best).toBe(0);
  });

  it('ranks by when players went out: the winner first, the last one out second', () => {
    const { view } = play(3, ['S1', 'S5', 'S20'], won);
    expect(view.winners).toEqual([2]);
    expect(view.stats.map(s => s.place)).toEqual([3, 2, 1]);
    expect(view.stats.map(s => s.best)).toEqual([1, 5, 20]);
  });

  it('shares a place between players who go out in the same round', () => {
    const { view } = play(3, ['S1', 'S1', 'S20'], won);
    expect(view.lives).toEqual([0, 0, 3]);
    expect(view.stats.map(s => s.place)).toEqual([2, 2, 1]);
  });

  it('has no place for anyone when the match is ended in the middle, and keeps them when ended after the win', () => {
    const { log } = play(3, ['S1', 'S5', 'S20'], v => v.lives[0] === 0);
    const v = knockout.view([...log, end], 3, o);
    expect(v.phase).not.toBe('matchWon');
    for (const s of v.stats) expect(s).not.toHaveProperty('place');
    expect(knockout.view(visit('S1'), 3, o).stats.map(s => s.place)).toEqual([1, 1, 1]);
    const done = play(3, ['S1', 'S5', 'S20'], won).log;
    expect(knockout.view([...done, end], 3, o).stats.map(s => s.place)).toEqual([3, 2, 1]);
  });

  it('gives a removed player no place and ranks the others without him', () => {
    const { view } = play(3, ['S20', 'S1', 'S5'], won, [remove(2)]);
    expect(view.stats.map(s => s.place)).toEqual([1, 2, undefined]);
    expect(view.stats[2]).not.toHaveProperty('place');
  });
});
