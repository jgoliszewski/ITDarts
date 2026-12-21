import { describe, expect, it } from 'vitest';
import { parseDart } from './darts.ts';
import { GAMES } from './index.ts';
import { matchReport } from './report.ts';
import type { TurnEvent } from './turns.ts';
import type { X01Event, X01Options } from './x01/index.ts';

const o: X01Options = { startScore: 101, checkIn: 'straight', checkOut: 'double', matchMode: { kind: 'off' }, bullOff: 'off', maxRounds: 0 };
let clock = 0;
const d = (s: string, coords = true): X01Event => ({ t: 'dart', dart: parseDart(s)!, ...(coords && { coords: { x: 0, y: 0.6 } }), at: ++clock });
const next: X01Event = { t: 'next', at: 0 };

describe('match report', () => {
  it('compares an X01 match, guests included, and walks two oche lengths per visit', () => {
    // Player 1 checks out 101 in two visits; player 2 throws one visit, one dart entered by hand.
    const events = [d('T20'), d('S1'), d('S20'), next, d('S5'), d('S5', false), d('S5'), next, d('D10')];
    const x01 = GAMES.x01;
    const view = x01.view(events, 2, o);
    const r = matchReport({
      game: 'x01', description: 'X01', names: ['Ann', 'Guest 1'], legs: x01.compact(events, 2, o), view,
      checkOut: 'double', startScore: 101, ended: false,
    });
    expect([r.kicker, r.title, r.line]).toEqual(['WINNER', 'Ann', '1–0']);
    expect(r.x01![0]).toMatchObject({ visits: 2, busts: 0, bustRate: 0, highestVisit: 81, bestLeg: 4, bestLegStart: 101 });
    expect(r.x01![0]).not.toHaveProperty('until170');
    expect(r.x01!.map(x => x.darts)).toEqual([4, 3]);
    expect(r.x01![0].highestCheckout).toBe(20);
    expect(r.heat.map(h => [h.darts.length, h.noPos, h.visits])).toEqual([[4, 0, 2], [2, 1, 1]]);
  });

  it('heads a team match with the winning team and compares the teams (docs/DRUZYNY.md)', () => {
    // Ann and Cy against Bob: Ann 60, Bob 1, Cy checks out the 41 left.
    const t = { ...o, teams: [0, 1, 0] };
    const events = [d('T20'), next, d('S1'), next, d('S1'), d('D20')];
    const x01 = GAMES.x01;
    const r = matchReport({
      game: 'x01', description: 'X01', names: ['Ann', 'Bob', 'Cy'], legs: x01.compact(events, 3, t), view: x01.view(events, 3, t),
      checkOut: 'double', startScore: 101, ended: false,
    });
    expect(r.title).toBe('Ann & Cy');
    expect(r.teams!.names).toEqual(['Ann & Cy', 'Bob']);
    expect(r.teams!.x01!.map(x => [x.legsWon, x.darts])).toEqual([[1, 5], [0, 3]]);
    // A player's leg is won with his team.
    expect(r.x01!.map(x => x.legsWon)).toEqual([1, 0, 1]);
  });

  it('adds up a cricket team: its darts and marks together, its points once', () => {
    const cricket = GAMES.cricket;
    const t = { ...cricket.defaults, teams: [0, 1, 0] };
    const c = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
    const nx: TurnEvent = { t: 'next', at: 0 };
    const events = [c('T20'), nx, nx, c('S20'), c('S20'), nx];
    const r = matchReport({
      game: 'cricket', description: 'Cricket', names: ['Ann', 'Bob', 'Cy'], legs: cricket.compact(events, 3, t), view: cricket.view(events, 3, t),
      checkOut: null, ended: true,
    });
    expect(r.teams!.totals![0]).toMatchObject({ points: 40, closed: 1, darts: 6, marks: 5, bestVisit: 3 });
    // Visits by marks and White Horses add up too (docs/STATYSTYKI.md#cricket-tury-według-marks-i-white-horse).
    // 2v1 throws A1, B, A2, B: Bob passes, Ann throws a White Horse, Bob passes, Cy closes 16.
    const more = [...events, nx, c('T19'), c('T18'), c('T17'), nx, nx, c('T16'), c('M'), c('M'), nx];
    const r2 = matchReport({
      game: 'cricket', description: 'Cricket', names: ['Ann', 'Bob', 'Cy'], legs: cricket.compact(more, 3, t), view: cricket.view(more, 3, t),
      checkOut: null, ended: true,
    });
    expect(r2.teams!.totals![0]).toMatchObject({ marks3: 2, marks9: 1, whiteHorses: 1, marks4: 0 });
    expect(r2.teams!.totals![1]).toMatchObject({ marks3: 0, marks9: 0, whiteHorses: 0 });
  });

  it('heads an ended match with the players, and a minigame with its result', () => {
    const atc = GAMES.atc;
    const events = [{ t: 'dart', dart: parseDart('S1')!, at: 1 }];
    const r = matchReport({
      game: 'atc', description: 'ATC', names: ['Ann'], legs: atc.compact(events, 1, atc.defaults), view: atc.view(events, 1, atc.defaults),
      checkOut: null, ended: true,
    });
    expect(r.kicker).toBe('MATCH ENDED');
    expect(r.x01).toBeNull();
    expect(r.totals).toHaveLength(1);
  });

  it('puts a player removed from the match last, marked as left', () => {
    // Ann throws a 60 and leaves; Bob and Cy play on, Bob checks out.
    const events = [d('T20'), { t: 'remove', player: 0, scope: 'match' } as X01Event, d('S1'), next, d('S1'), next, d('T20'), d('D20')];
    const x01 = GAMES.x01;
    const view = x01.view(events, 3, o);
    const r = matchReport({
      game: 'x01', description: 'X01', names: ['Ann', 'Bob', 'Cy'], legs: x01.compact(events, 3, o), view,
      checkOut: 'double', ended: false,
    });
    expect(r.title).toBe('Bob');
    expect(r.names).toEqual(['Bob', 'Cy', 'Ann']);
    expect(r.left).toEqual([false, false, true]);
    expect(r.x01!.map(x => x.darts)).toEqual([5, 3, 1]);
  });

  it('maps the closer of a Random Checkouts number onto the report order, a removed player last', () => {
    const rc = GAMES.randomco;
    const opts = rc.normalizeOptions({ min: 40, max: 40 });
    const events = [
      { t: 'seed', seed: 1 }, { t: 'remove', player: 0, scope: 'match' },
      { t: 'dart', dart: parseDart('D20')!, at: 1 }, { t: 'next', at: 2 }, { t: 'end' },
    ] as TurnEvent[];
    const r = matchReport({
      game: 'randomco', description: 'RC', names: ['Ann', 'Bob', 'Cy'], legs: rc.compact(events, 3, opts), view: rc.view(events, 3, opts),
      checkOut: null, ended: true,
    });
    expect(r.names).toEqual(['Bob', 'Cy', 'Ann']);
    expect(r.checkouts).toEqual([expect.objectContaining({ number: 40, closer: 0, darts: 1, finish: 'D20', firstVisit: true })]);
    expect(matchReport({
      game: 'x01', description: 'X', names: ['Ann'], legs: [], view: GAMES.x01.view([], 1, o), checkOut: 'double', ended: false,
    }).checkouts).toBeNull();
  });
});

// C#6 (stats audit): a solo summary compares with the player's own history, so it needs to know who played.
describe('match report players', () => {
  it('keeps each player id next to the name, guests as null, removed players last like the names', () => {
    const atc = GAMES.atc;
    const opts = atc.normalizeOptions({});
    const events = [{ t: 'dart', dart: parseDart('S1')!, at: 1 }];
    const view = { ...atc.view(events as TurnEvent[], 3, opts), removed: ['match', null, null] as ('match' | null)[] };
    const r = matchReport({ game: 'atc', description: 'ATC', names: ['Ann', 'Bob', 'Guest 1'], ids: [7, 9, null], legs: [], view, checkOut: null, ended: true });
    expect(r.names).toEqual(['Bob', 'Guest 1', 'Ann']);
    expect(r.ids).toEqual([9, null, 7]);
  });

  it('has no ids when the caller does not know them', () => {
    const atc = GAMES.atc;
    const r = matchReport({ game: 'atc', description: 'ATC', names: ['Ann'], legs: [], view: atc.view([], 1, atc.normalizeOptions({})), checkOut: null, ended: true });
    expect(r.ids).toEqual([null]);
  });
});
