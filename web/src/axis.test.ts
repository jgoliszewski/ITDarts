// The 121 and Catch 40 target axis, the attempt bar and the record panel (docs/UI.md, Ekran wyników). Ported from the 121 ladder tests.
import { describe, expect, it } from 'vitest';
import type { RecordInfo, RecordResult, RosterEntry } from '../../server/protocol.ts';
import type { LadderMark } from './records.ts';
import { attemptBar, axis121, axisCatch40, recordPanel } from './records.ts';

const best = (value: number): LadderMark => ({ value, kind: 'best', label: 'Best' });
const pb = (value: number): LadderMark => ({ value, kind: 'pb', label: 'PB' });
const flags = (target: number, marks: LadderMark[]) =>
  axis121(target, marks, 121).map(r => r.flags.map(f => `${f.label} ${f.far ? 'far' : ''}${f.beaten ? 'beaten' : ''}`.trim()));

describe('121 target axis', () => {
  it('starts with an empty row before 121 and five ahead', () => {
    const w = axis121(121, [], 121);
    expect(w.map(r => r.t)).toEqual([null, 121, 122, 123, 124, 125, 126]);
    expect(w.map(r => r.state)).toEqual(['done', 'cur', 'next', 'next', 'next', 'next', 'next']);
  });

  it('shows the last target cleared above the current one', () => {
    const w = axis121(123, [], 121);
    expect(w.map(r => r.t)).toEqual([122, 123, 124, 125, 126, 127, 128]);
    expect(w[0].state).toBe('done');
  });

  it('puts the flag on its target, and on the last row while the record is further', () => {
    expect(flags(121, [best(123)])).toEqual([[], [], [], ['Best'], [], [], []]);
    expect(flags(121, [best(135)])[6]).toEqual(['Best far']);
    expect(flags(130, [best(135)])[6]).toEqual(['Best']);
  });

  it('ticks a beaten record while it is on the axis, then drops it', () => {
    expect(flags(124, [best(123)])[0]).toEqual(['Best beaten']);
    expect(flags(125, [best(123)]).flat()).toEqual([]);
  });

  it('shows the PB and the Best each on its own row, or both far', () => {
    expect(flags(126, [pb(128), best(135)])).toEqual([[], [], [], ['PB'], [], [], ['Best far']]);
    expect(flags(121, [pb(128), best(135)])[6]).toEqual(['PB far', 'Best far']);
  });
});

describe('Catch 40 target axis', () => {
  const rows = (history: number[], targets = 10) => axisCatch40(61, history, targets).map(r => `${r.t}${r.state === 'cur' ? '*' : ''}${r.note ? ` ${r.note}` : ''}`);

  it('fills the rows with targets ahead at the start', () => {
    expect(rows([])).toEqual(['61*', '62', '63', '64', '65', '66', '67', '68']);
  });

  it('keeps the current target with two ahead once the history is long', () => {
    expect(rows([3, 2, 0, 3, 1, 2])).toEqual(['62 +2', '63 0', '64 +3', '65 +1', '66 +2', '67*', '68', '69']);
  });

  it('shows more played targets at the end of the game', () => {
    expect(rows([3, 2, 0, 3, 1, 2, 1, 1, 3], 10)).toEqual(['63 0', '64 +3', '65 +1', '66 +2', '67 +1', '68 +1', '69 +3', '70*']);
    expect(rows([3, 2, 1, 1, 0], 5)).toEqual(['61 +3', '62 +2', '63 +1', '64 +1', '65 0']);
  });

  it('marks a missed target as zero', () => {
    expect(axisCatch40(61, [0], 5)[0].state).toBe('zero');
    expect(axisCatch40(61, [2], 5)[0].state).toBe('done');
  });
});

describe('attempt bar', () => {
  const states = (total: number, left: number) => attemptBar(total, left).visits.map(v => v.map(d => d.state[0]).join('')).join(' ');

  it('marks used darts, the one to throw and the free ones, by visit', () => {
    expect(states(9, 9)).toBe('cff fff fff');
    expect(states(9, 4)).toBe('uuu uuc fff');
    expect(states(12, 7)).toBe('uuu uuc fff fff');
  });

  it('has no dart to throw once the attempt is over, and stays on the last visit', () => {
    expect(states(9, 0)).toBe('uuu uuu uuu');
    expect(attemptBar(9, 0).now).toBe(2);
    expect(attemptBar(9, 4).now).toBe(1);
  });

  it('gives each dart its checkout points in Catch 40', () => {
    expect(attemptBar(6, 6, d => (d <= 2 ? 3 : d === 3 ? 2 : 1)).visits.flat().map(d => d.pts)).toEqual([3, 3, 2, 1, 1, 1]);
  });
});

describe('record panel', () => {
  const res = (raw: number, place: number): RecordResult => ({ raw, value: `${raw} darts`, by: 'X', at: 0, place });
  const info = (o: Partial<RecordInfo> = {}): RecordInfo => ({
    label: 'ATC', value: '23 darts', raw: 23, by: 'Ewa', at: 0, better: 'lower', coop: false, personal: [], team: null, top: [], ...o,
  });
  const ann: RosterEntry = { playerId: 1, name: 'Ann' };
  const guest: RosterEntry = { playerId: null, name: 'Guest 1' };
  const now = { label: 'Darts', value: 9 };
  const cells = (r: RecordInfo, roster: RosterEntry[], bound: number | null = null) => recordPanel(r, roster, 0, bound, now).map(c => `${c.label} ${c.value ?? '–'}${c.out ? ' out' : ''}`);

  it('shows this game, then the PB, then the best under its holder', () => {
    expect(cells(info({ personal: [res(31, 4)] }), [ann])).toEqual(['Darts 9', 'PB 31', 'Ewa 23']);
  });

  it('merges the PB into the best for the holder', () => {
    expect(cells(info({ by: 'Ann', personal: [res(23, 1)] }), [ann])).toEqual(['Darts 9', 'Best · PB 23']);
  });

  it('has no PB for a guest, and Team in co-op', () => {
    expect(cells(info(), [guest])).toEqual(['Darts 9', 'Ewa 23']);
    expect(cells(info({ coop: true, team: res(30, 2) }), [ann, { playerId: 2, name: 'Bob' }])).toEqual(['Darts 9', 'Team 30', 'Ewa 23']);
  });

  it('greys out what the game can no longer beat', () => {
    expect(cells(info({ personal: [res(31, 4)] }), [ann], 25)).toEqual(['Darts 9', 'PB 31', 'Ewa 23 out']);
  });
});
