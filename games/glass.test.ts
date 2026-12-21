import { describe, expect, it } from 'vitest';
import { parseDart } from './darts.ts';
import { FOG, glass } from './glass.ts';
import type { TurnEvent } from './turns.ts';
import { seeded } from './turns.ts';

let clock = 0;
const d = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const visit = (...s: string[]): TurnEvent[] => [...s.map(d), next];
const quiet = () => visit('S1', 'S1', 'S1');
const undo: TurnEvent = { t: 'undo' };
const o = glass.defaults;

/** The generator's first draws: capacity, then the first visit's All 3 flag, then whatever the log consumes. */
const draws = (seed: number, n = 6) => { const r = seeded(seed); return Array.from({ length: n }, () => r()); };
const capOf = (seed: number) => 150 + Math.floor(draws(seed, 1)[0] * 201);
const flagOf = (seed: number, k = 1) => draws(seed, k + 1)[k] < 0.2;
const splashOf = (seed: number, k: number) => 5 + Math.floor(draws(seed, k + 1)[k] * 26);
const find = (pred: (seed: number) => boolean) => {
  for (let s = 1; s < 20000; s++) if (pred(s)) return s;
  throw new Error('no seed');
};
/** What the screen gets for a fraction of the capacity: up to the fog, in 2% steps (games/glass.ts). */
const seen = (x: number) => Math.min(FOG, Math.round(x * 50) / 50);
const run = (seed: number, players: number, log: TurnEvent[], opt = o) => glass.view([{ t: 'seed', seed }, ...log], players, opt);

// Seeds by what the first glass looks like. Overflow seeds: T20 x3 (180 ml) always overflows a capacity under 180.
const SMALL = find(s => capOf(s) < 180 && !flagOf(s));
const BIG = find(s => capOf(s) >= 330 && !flagOf(s) && !flagOf(s, 2));
const PLAIN = find(s => capOf(s) >= 250 && !flagOf(s) && !flagOf(s, 2));
const ALL3_FIRST = find(s => capOf(s) >= 250 && flagOf(s));

describe('glass pours', () => {
  it('pours as many ml as the dart scores: S1, T20, bull, 25', () => {
    const cap = capOf(BIG);
    const v = run(BIG, 2, [d('S1'), d('T20'), d('Bull')]);
    expect(v.pours).toEqual([{ ml: 1, splash: false }, { ml: 60, splash: false }, { ml: 50, splash: false }]);
    expect(v.level).toBe(seen(111 / cap));
    expect(run(BIG, 2, [d('25')]).pours[0].ml).toBe(25);
  });

  it('a miss splashes 5 to 30 ml from the seed, in any glass', () => {
    for (let s = 1; s <= 300; s++) {
      if (flagOf(s) || capOf(s) < 160) continue;
      const v = run(s, 2, [d('Miss')]);
      expect(v.pours[0].splash).toBe(true);
      expect(v.pours[0].ml).toBeGreaterThanOrEqual(5);
      expect(v.pours[0].ml).toBeLessThanOrEqual(30);
    }
    // The splash is the third draw: capacity, All 3 flag, splash.
    expect(run(BIG, 2, [d('Miss')]).pours[0].ml).toBe(splashOf(BIG, 2));
  });

  it('draws the same splash after an undo and after a fix', () => {
    const first = run(BIG, 2, [d('Miss')]).pours[0].ml;
    expect(run(BIG, 2, [d('Miss'), undo, d('Miss')]).pours[0].ml).toBe(first);
    expect(run(BIG, 2, [d('S5'), { t: 'fix', index: 0, dart: parseDart('Miss')! }]).pours[0].ml).toBe(first);
    const again = run(BIG, 2, [d('Miss'), d('S5'), undo, d('S5')]), once = run(BIG, 2, [d('Miss'), d('S5')]);
    expect([again.pours, again.level]).toEqual([once.pours, once.level]);
  });

  it('keeps the capacity out of the view', () => {
    expect(Object.keys(run(BIG, 2, [d('S1')]))).not.toContain('capacity');
    expect(JSON.stringify(run(BIG, 2, [d('S1')]))).not.toMatch(/capacity/i);
  });

  it('shows the water only up to the fog, so glasses a few ml apart look the same', () => {
    // Same darts, no misses: two capacities 2 ml apart give the same picture, and the water in the fog stops at its line.
    const a = find(s => capOf(s) === 300 && !flagOf(s) && !flagOf(s, 2));
    const b = find(s => capOf(s) === 302 && !flagOf(s) && !flagOf(s, 2));
    const log = [...visit('T20', 'T19', 'S20'), d('T20'), d('T17')];
    const look = (seed: number) => { const v = run(seed, 2, log); return [v.level, v.layers]; };
    expect(look(a)).toEqual(look(b));
    const v = run(a, 2, log);
    expect(v.level).toBe(FOG);
    expect(v.layers.reduce((x, l) => x + l.fraction, 0)).toBeCloseTo(FOG, 10);
  });

  it('merges the pours of one visit into a layer, a new visit starting a new one', () => {
    const cap = capOf(BIG);
    const v = run(BIG, 2, [...visit('T20', 'S1', 'S1'), d('S20')]);
    expect(v.layers).toHaveLength(2);
    expect(v.layers[0]).toMatchObject({ player: 0 });
    expect(v.layers[0].fraction).toBe(seen(62 / cap));
    expect(v.layers[1]).toMatchObject({ player: 1 });
    expect(v.layers[1].fraction).toBe(seen(82 / cap) - seen(62 / cap));
  });
});

describe('glass early takeout', () => {
  it('pours nothing for the darts filled in, and draws nothing for them', () => {
    const cap = capOf(PLAIN);
    const v = run(PLAIN, 2, [d('S20'), next]);
    expect(v.level).toBe(seen(20 / cap));
    expect(v.layers).toEqual([{ player: 0, fraction: v.layers[0].fraction }]);
    // The next visit's flag is the third draw: no splash was drawn between.
    const lookahead = find(s => !flagOf(s) && flagOf(s, 2) && !flagOf(s, 3) && !flagOf(s, 4) && capOf(s) >= 250);
    expect(run(lookahead, 2, [d('S20'), next]).all3).toBe(true);
  });

  it('splashes the first dart of a visit closed before any dart, so passing costs at least one pour', () => {
    // One splash drawn (the second draw), none for the other two darts filled in.
    expect(run(PLAIN, 2, [next]).level).toBe(seen(splashOf(PLAIN, 2) / capOf(PLAIN)));
    expect(run(PLAIN, 2, [next, d('S20')]).level).toBe(seen((splashOf(PLAIN, 2) + 20) / capOf(PLAIN)));
  });

  it('on an All 3 visit each dart filled in splashes 5 to 30 ml', () => {
    const cap = capOf(ALL3_FIRST);
    const v = run(ALL3_FIRST, 2, [d('S20'), next]);
    expect(v.level).toBe(seen((20 + splashOf(ALL3_FIRST, 2) + splashOf(ALL3_FIRST, 3)) / cap));
  });

  it('shows the filled darts of an All 3 visit as splashes on the visit still on screen', () => {
    const v = run(ALL3_FIRST, 2, [d('S20'), d('S1'), d('S1')]);
    expect(v.pours.map(p => p.splash)).toEqual([false, false, false]);
    // Over after a match: the closed visit stays on screen, filled splashes included.
    // 140 ml in, then S20 and an early Takeout on an All 3 visit: the first splash tops 160 over the capacity.
    const small = find(s => !flagOf(s) && flagOf(s, 2) && capOf(s) >= 160 && 160 + splashOf(s, 3) > capOf(s));
    const done = run(small, 2, [...visit('T20', 'T20', 'D10'), d('S20'), next], { ...o, lives: 1 });
    expect(done.phase).toBe('matchWon');
    expect(done.pours.map(p => p.splash)).toEqual([false, true]);
    expect(done.overflow).toEqual({ player: 1, glass: 1 });
  });

  it('tells the view of the All 3 visit before its first dart, and of the one about to start', () => {
    expect(run(ALL3_FIRST, 2, []).all3).toBe(true);
    expect(run(PLAIN, 2, []).all3).toBe(false);
    expect(run(PLAIN, 2, [d('S1')]).all3).toBe(false);
    const second = find(s => !flagOf(s) && flagOf(s, 2) && capOf(s) >= 250);
    expect(run(second, 2, quiet()).all3).toBe(true);
    expect(run(second, 2, [...quiet(), d('S1')]).all3).toBe(true);
  });

  it('draws the All 3 flag about one visit in five', () => {
    const hits = Array.from({ length: 2000 }, (_, i) => flagOf(i + 1)).filter(Boolean).length;
    expect(hits).toBeGreaterThan(300);
    expect(hits).toBeLessThan(500);
  });
});

describe('glass overflow', () => {
  it('ends the visit, costs a life, starts a fresh glass and hands over to the next player', () => {
    const v = run(SMALL, 2, [d('T20'), d('T20'), d('T20')]);
    expect(v.overflow).toEqual({ player: 0, glass: 1 });
    expect(v.visit.verdict).toEqual({ text: 'Overflow!', tone: 'bad' });
    expect(v.lives).toEqual([2, 3]);
    expect(v.overflows).toEqual([1, 0]);
    expect(v.glass).toBe(2);
    expect(v.level).toBe(0);
    expect(v.layers).toEqual([]);
    expect(v.visit.dartsLeft).toBe(0);
    const after = run(SMALL, 2, [...visit('T20', 'T20', 'T20')]);
    expect(after.visit.player).toBe(1);
    expect(after.current).toBe(1);
    expect(after.overflow).toBeNull();
    expect(after.stats[0]).toMatchObject({ overflows: 1, darts: 3 });
  });

  it('counts no further darts after the overflow', () => {
    const cap = capOf(SMALL);
    const log = [...visit('T20', 'T20'), d('T20'), d('T20'), d('T20')];
    // Visit 1 pours 120 (under any capacity); player 1's first T20 may overflow, nothing after it counts.
    const v = run(SMALL, 2, log);
    expect(v.pours.length).toBeLessThanOrEqual(3);
    expect(v.stats[1].darts).toBeLessThanOrEqual(3);
    expect(cap).toBeLessThan(180);
    // A capacity under 200 overflows on the first T20 of the next visit; its other two darts count for nothing.
    const mid = find(s => capOf(s) < 200 && capOf(s) >= 150);
    const cut = run(mid, 2, [...visit('T20', 'T20', 'D10'), d('T20'), d('S20'), d('S20')]);
    expect(cut.pours).toEqual([{ ml: 60, splash: false }]);
    expect(cut.stats[1].darts).toBe(1);
    expect(cut.level).toBe(0);
    expect(cut.lives).toEqual([3, 2]);
    const alone = run(SMALL, 2, [d('T20'), d('T20'), d('T20'), d('T20')]);
    expect(alone.pours).toHaveLength(3);
  });

  it('is over only past the capacity: pouring exactly to the brim is fine, one more ml overflows', () => {
    const exact = find(s => capOf(s) === 150 && !flagOf(s) && !flagOf(s, 2));
    const brim = run(exact, 2, [d('T20'), d('T20'), d('D15')]);
    expect(brim.overflow).toBeNull();
    expect(brim.level).toBe(FOG);
    expect(brim.lives).toEqual([3, 3]);
    const over = run(exact, 2, [...visit('T20', 'T20', 'D15'), d('S1')]);
    expect(over.overflow).toEqual({ player: 1, glass: 1 });
    expect(over.lives).toEqual([3, 2]);
  });

  it('an undo of the overflowing dart gives the glass and the life back', () => {
    const v = run(SMALL, 2, [d('T20'), d('T20'), d('T20'), undo]);
    expect(v.lives).toEqual([3, 3]);
    expect(v.glass).toBe(1);
    expect(v.overflow).toBeNull();
    expect(v.level).toBe(seen(120 / capOf(SMALL)));
  });

  it('draws the second glass from the generator too: the same after replaying', () => {
    const log = [...visit('T20', 'T20', 'T20'), d('Miss')];
    expect(run(SMALL, 2, log)).toEqual(run(SMALL, 2, log));
    // After the overflow the capacity and the All 3 flag are the third and fourth draws.
    const r = draws(SMALL, 5);
    expect(run(SMALL, 2, visit('T20', 'T20', 'T20')).all3).toBe(r[3] < 0.2);
    const v = run(SMALL, 2, [...visit('T20', 'T20', 'T20'), d('Miss')]);
    expect(v.pours[0].ml).toBe(5 + Math.floor(r[4] * 26));
    expect(v.level).toBe(seen(v.pours[0].ml / (150 + Math.floor(r[2] * 201))));
  });

  it('fires Overflow and Life lost on the dart, Close call not', () => {
    const fx = glass.happenings([{ t: 'seed', seed: SMALL }, d('T20'), d('T20'), d('T20')], 2, o)
      .filter(h => h.fact.kind === 'game').map(h => `${h.slot} ${(h.fact as { event: string }).event}`);
    expect(fx).toEqual(['V1D3:overflow overflow', 'V1D3:life lifeLost']);
  });
});

describe('glass lives and the winner', () => {
  const one = { ...o, lives: 1 };

  it('eliminates at 0 lives and the last player with a life wins', () => {
    const v = run(SMALL, 2, [d('T20'), d('T20'), d('T20')], one);
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([1]);
    expect(v.out).toEqual([true, false]);
    expect(v.rows[0]).toMatchObject({ out: true });
    expect(v.result).toBe('1 life left');
    expect(v.stats.map(s => s.place)).toEqual([2, 1]);
    const fx = glass.happenings([{ t: 'seed', seed: SMALL }, d('T20'), d('T20'), d('T20')], 2, one).map(h => h.slot);
    expect(fx).toEqual(expect.arrayContaining(['V1D3:overflow', 'V1D3:life', 'V1D3:out', 'match:won']));
  });

  it('skips the eliminated in the rotation', () => {
    const log = [...visit('T20', 'T20', 'T20'), ...quiet(), ...quiet()];
    const v = run(SMALL, 3, log, one);
    // 0 is out; 1 threw, 2 threw: 1 again, never 0.
    expect(v.out).toEqual([true, false, false]);
    expect(v.current).toBe(1);
    expect(run(SMALL, 3, [...log, ...quiet()], one).current).toBe(2);
  });

  it('starts the next player in order after an overflow, the loser throwing last', () => {
    const log = [...quiet(), ...visit('T20', 'T20', 'T20')];
    const v = run(SMALL, 3, log);
    expect(v.overflows).toEqual([0, 1, 0]);
    expect(v.current).toBe(2);
  });

  it('keeps a 2 and a 3 lives game going and shows the option in describe', () => {
    expect(run(SMALL, 2, [d('T20'), d('T20'), d('T20')], { ...o, lives: 2 }).lives).toEqual([1, 2]);
    expect(run(SMALL, 2, [d('T20'), d('T20'), d('T20')]).phase).toBe('throwing');
    expect(glass.describe(o, 2)).toBe('Glass · 3 lives');
    expect(glass.describe(one, 2)).toBe('Glass · 1 life');
    expect(run(SMALL, 2, []).livesMax).toBe(3);
  });

  it('normalizes options: lives 1, 2, 3, default 3', () => {
    expect(glass.normalizeOptions({ lives: 2, bullOff: 'closest' })).toEqual({ lives: 2, bullOff: 'closest' });
    expect(glass.normalizeOptions({ lives: 7 })).toEqual({ lives: 3, bullOff: 'off' });
    expect(glass.normalizeOptions(null)).toEqual({ lives: 3, bullOff: 'off' });
    expect(glass.minPlayers).toBe(2);
    expect(glass.maxPlayers).toBe(8);
    expect(glass.group).toBe('party');
  });
});

describe('glass End match with Save', () => {
  it('the most lives win', () => {
    const v = run(SMALL, 2, [...visit('T20', 'T20', 'T20'), { t: 'end' }]);
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([1]);
    expect(v.stats.map(s => s.place)).toEqual([2, 1]);
  });

  it('ties share the win', () => {
    const v = run(SMALL, 3, [...visit('T20', 'T20', 'T20'), { t: 'end' }]);
    expect(v.winners).toEqual([1, 2]);
    expect(run(SMALL, 2, [...quiet(), { t: 'end' }]).winners).toEqual([0, 1]);
  });

  it('an undo takes the end back', () => {
    expect(run(SMALL, 2, [...quiet(), { t: 'end' }, undo]).phase).toBe('throwing');
  });
});

describe('glass close call', () => {
  const closeAt = (cap: number) => find(s => capOf(s) === cap && !flagOf(s));
  const slots = (seed: number, log: TurnEvent[]) =>
    glass.happenings([{ t: 'seed', seed }, ...log], 2, o).filter(h => h.fact.kind === 'game' && h.fact.event === 'closeCall').map(h => h.slot);

  it('fires when the visit ends at 7/10 of the capacity or more without overflowing, for its thrower', () => {
    // 140 ml: exactly 7/10 of 200, 14/15 of 150.
    expect(slots(closeAt(200), visit('T20', 'T20', 'D10'))).toEqual(['V1:close']);
    expect(slots(closeAt(150), visit('T20', 'T20', 'D10'))).toEqual(['V1:close']);
    expect(slots(closeAt(200), [...quiet(), ...visit('T20', 'T20', 'D10')])).toEqual(['V2:close']);
  });

  it('does not fire just under 7/10, on a low glass, or on an overflow', () => {
    expect(slots(closeAt(201), visit('T20', 'T20', 'D10'))).toEqual([]);
    expect(slots(BIG, visit('T20', 'T20', 'D10'))).toEqual([]);
    expect(slots(SMALL, visit('T20', 'T20', 'T20'))).toEqual([]);
  });

  it('can end an early Takeout in the fog too', () => {
    expect(slots(closeAt(150), [d('T20'), d('T20'), next])).toEqual(['V1:close']);
  });
});

describe('glass removal', () => {
  const remove = (player: number): TurnEvent => ({ t: 'remove', player, scope: 'match' });

  it('skips a removed player', () => {
    const v = run(BIG, 3, [...quiet(), remove(1)]);
    expect(v.removed).toEqual([null, 'match', null]);
    expect(v.current).toBe(2);
  });

  it('keeps what a player threw when he is removed mid-visit, no splashes for the rest', () => {
    const cap = capOf(BIG);
    const v = run(BIG, 3, [d('S20'), remove(0)]);
    expect(v.level).toBe(seen(20 / cap));
    expect(v.current).toBe(1);
  });

  it('ends the game when removals leave one player with a life', () => {
    const v = run(SMALL, 3, [...visit('T20', 'T20', 'T20'), remove(1)], { ...o, lives: 1 });
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([2]);
    expect(v.stats[1].place).toBeUndefined();
  });

  it('a removed player never shares the Save win', () => {
    const v = run(BIG, 3, [...quiet(), remove(0), { t: 'end' }]);
    expect(v.winners).toEqual([1, 2]);
  });
});

describe('glass stats and history', () => {
  it('counts overflows and the darts thrown, the filled-in ones not', () => {
    const v = run(PLAIN, 2, [d('S1'), next, ...visit('S1', 'S1'), ...quiet()]);
    expect(v.stats[0]).toMatchObject({ darts: 4, overflows: 0 });
    expect(v.stats[1]).toMatchObject({ darts: 2, overflows: 0 });
    const hit = run(SMALL, 2, visit('T20', 'T20', 'T20'));
    expect(hit.stats[0]).toMatchObject({ darts: 3, overflows: 1 });
  });

  it('compacts the visits and names the winner', () => {
    const log: TurnEvent[] = [{ t: 'seed', seed: SMALL }, d('T20'), d('T20'), d('T20')];
    const [leg] = glass.compact(log, 2, { ...o, lives: 1 });
    expect(leg.winner).toBe(1);
    expect(leg.visits).toHaveLength(1);
    expect(glass.compact([{ t: 'seed', seed: SMALL }], 2, o)).toEqual([]);
  });

  it('is deterministic: the same log gives the same view', () => {
    const log = [...quiet(), ...visit('Miss', 'T20'), d('S5')];
    expect(run(SMALL, 3, log)).toEqual(run(SMALL, 3, log));
  });
});
