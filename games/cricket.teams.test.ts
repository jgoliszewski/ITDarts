// Cricket in teams (docs/DRUZYNY.md#cricket): shared marks and points per team, visits and MPR per player.
import { describe, expect, it } from 'vitest';
import { cricket } from './cricket.ts';
import { parseDart } from './darts.ts';
import type { TurnEvent } from './turns.ts';

let clock = 0;
const d = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const remove = (player: number): TurnEvent => ({ t: 'remove', player, scope: 'match' });
const visit = (...s: string[]): TurnEvent[] => [...s.map(d), next];
const miss = visit('M', 'M', 'M');
// Ania and Cy (0, 2) against Bob (1).
const o = { ...cricket.defaults, teams: [0, 1, 0] };
const view = (log: TurnEvent[], opts = o) => cricket.view(log, 3, opts);
/** Who threw each visit, from the stored leg. */
const throwers = (log: TurnEvent[], opts = o) => cricket.compact(log, 3, opts)[0].visits.map(v => v.player);

describe('cricket teams', () => {
  it('alternates the teams and rotates the players within each: 2v1 is A1, B, A2, B', () => {
    const log = [...miss, ...miss, ...miss, ...miss, ...miss];
    expect(throwers(log)).toEqual([0, 1, 2, 1, 0]);
    const v = view(log);
    expect(v.current).toBe(1);
    expect(v.thrower).toBe(1);
    expect(v.teams).toEqual([[0, 2], [1]]);
  });

  it('shares marks and points within a team: Cy scores on the 20 that Ania closed', () => {
    const v = view([...visit('T20', 'M', 'M'), ...miss, ...visit('S20', 'S20', 'M')]);
    expect(v.marks.length).toBe(2);
    expect(v.marks[0][0]).toBe(3);
    expect(v.points).toEqual([40, 0]);
  });

  it('gives cut-throat points to the rival teams with the sector open', () => {
    const v = view([...visit('T20', 'S20', 'M')], { ...o, mode: 'cutthroat' });
    expect(v.points).toEqual([0, 20]);
  });

  it('keeps darts and marks per player, points and closed per team', () => {
    const s = view([...visit('T20', 'M', 'M'), ...miss, ...visit('S20', 'S20', 'M')]).stats;
    expect(s[0]).toMatchObject({ darts: 3, marks: 3, points: 40, closed: 1 });
    expect(s[2]).toMatchObject({ darts: 3, marks: 2, points: 40, closed: 1 });
    expect(s[1]).toMatchObject({ darts: 3, marks: 0, points: 0, closed: 0 });
  });

  it('the hero shows the team points and the thrower MPR, a row per team', () => {
    const v = view([...visit('T20', 'M', 'M'), ...miss]);
    // Cy throws next for Ania's team: his MPR is 0, the team's 3.00.
    expect(v.thrower).toBe(2);
    expect(v.hero).toMatchObject({ big: '0', note: 'MPR 0.00' });
    expect(v.rows.map(r => r.meta)).toEqual(['MPR 3.00', 'MPR 0.00']);
  });

  it('a team wins once it closes everything, the leg stored for its first player', () => {
    const close = (a: string, b: string) => [...visit(a, b, 'M'), ...miss];
    const log = [...close('T20', 'T19'), ...close('T18', 'T17'), ...close('T16', 'T15'), ...visit('Bull', '25', 'M')];
    const v = view(log);
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([0]);
    expect(cricket.compact(log, 3, o)[0].winner).toBe(0);
  });

  it('skips a removed player in his team; the team plays on with the other', () => {
    const log = [...miss, ...miss, remove(2), ...miss, ...miss];
    expect(throwers(log)).toEqual([0, 1, 0, 1]);
    expect(view(log).thrower).toBe(0);
  });

  it('a team whose players are all removed is out: its open sectors no longer score', () => {
    // Bob leaves; the 20 Ania closes is then dead, with no rival to score on.
    const v = view([remove(1), ...visit('T20', 'S20', 'M')]);
    expect(v.points).toEqual([0, 0]);
    expect(v.dead[0]).toBe(true);
  });

  it('bull-off between teams: one dart a team, the winner team starts', () => {
    const at = (mm: number) => ({ t: 'bull', dart: { n: 25, m: 1 }, coords: { x: mm / 170, y: 0 }, at: ++clock }) as unknown as TurnEvent;
    const v = view([at(30), at(5)], { ...o, bullOff: 'closest' });
    expect(v.order).toEqual([1, 0]);
    expect(v.current).toBe(1);
    expect(v.thrower).toBe(1);
  });

  it('keeps a valid split in the options and drops one that does not fit', () => {
    expect(cricket.normalizeOptions({ teams: [0, 1, 0] }).teams).toEqual([0, 1, 0]);
    expect(cricket.normalizeOptions({ teams: [0, 0, 0] }).teams).toBeUndefined();
  });
});
