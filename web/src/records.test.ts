import { describe, expect, it } from 'vitest';
import type { LobbyRecord, RecordInfo, RecordResult, RosterEntry } from '../../server/protocol.ts';
import { recordPodium, ladderMarks, modalRows, ownRecord, recordPills, splitValue, attemptHint, attemptReady, togglePick, attemptCommand, mosaicLayout, gameTable, variantRow, emptyVariant, isEmptyVariant } from './records.ts';

const res = (raw: number, place: number, by = 'X', at = 0): RecordResult => ({ raw, value: `${raw} darts`, by, at, place });
const info = (o: Partial<RecordInfo> = {}): RecordInfo => ({
  label: 'ATC · Any · Skips', value: '23 darts', raw: 23, by: 'Ewa', at: 0, better: 'lower', coop: false, personal: [], team: null, top: [], ...o,
});
const ann: RosterEntry = { playerId: 1, name: 'Ann' };
const bob: RosterEntry = { playerId: 2, name: 'Bob' };
const guest: RosterEntry = { playerId: null, name: 'Guest 1' };

describe('record pills', () => {
  it('shows Best over the PB', () => {
    expect(recordPills(info({ personal: [res(31, 4)] }), [ann], 0, null)).toEqual([
      { kind: 'best', label: 'Best', value: 23, out: false },
      { kind: 'pb', label: 'PB', value: 31, out: false },
    ]);
  });

  it('merges them when the player holds the office record', () => {
    expect(recordPills(info({ by: 'Ann', personal: [res(23, 1)] }), [ann], 0, null)).toEqual([{ kind: 'both', label: 'Best · PB', value: 23, out: false }]);
  });

  it('does not merge a PB that only ties the record set earlier by someone else', () => {
    expect(recordPills(info({ personal: [res(23, 2)] }), [ann], 0, null).map(p => p.kind)).toEqual(['best', 'pb']);
  });

  it('shows PB – without one, Best – without an office record, and no PB for a guest', () => {
    expect(recordPills(info(), [ann], 0, null).map(p => [p.label, p.value])).toEqual([['Best', 23], ['PB', null]]);
    expect(recordPills(info({ value: null, raw: null, by: null, at: null }), [ann], 0, null).map(p => [p.label, p.value])).toEqual([['Best', null], ['PB', null]]);
    expect(recordPills(info(), [guest], 0, null).map(p => p.label)).toEqual(['Best']);
  });

  it('follows the player throwing', () => {
    const r = info({ personal: [res(23, 1), res(31, 3)] });
    expect(recordPills(r, [ann, bob], 0, null).map(p => p.label)).toEqual(['Best · PB']);
    expect(recordPills(r, [ann, bob], 1, null).map(p => [p.label, p.value])).toEqual([['Best', 23], ['PB', 31]]);
  });

  it('shows the Team best in co-op, merged as Best · Team, and no Team with a guest', () => {
    expect(recordPills(info({ coop: true, team: res(29, 3) }), [ann, bob], 1, null).map(p => [p.label, p.value])).toEqual([['Best', 23], ['Team', 29]]);
    expect(recordPills(info({ coop: true, team: res(23, 1) }), [ann, bob], 0, null).map(p => p.label)).toEqual(['Best · Team']);
    expect(recordPills(info({ coop: true }), [ann, bob], 0, null).map(p => [p.label, p.value])).toEqual([['Best', 23], ['Team', null]]);
    expect(recordPills(info({ coop: true }), [ann, guest], 0, null).map(p => p.label)).toEqual(['Best']);
  });

  it('greys a pill out once the best the game can still reach no longer beats it; a tie does not', () => {
    const r = info({ personal: [res(31, 4)] });
    expect(recordPills(r, [ann], 0, 22).map(p => p.out)).toEqual([false, false]);
    expect(recordPills(r, [ann], 0, 23).map(p => p.out)).toEqual([true, false]);
    expect(recordPills(r, [ann], 0, 31).map(p => p.out)).toEqual([true, true]);
    // More is better in Shanghai: out once the reachable maximum is at or under it.
    const sh = info({ better: 'higher', raw: 126, personal: [res(98, 2)] });
    expect(recordPills(sh, [ann], 0, 127).map(p => p.out)).toEqual([false, false]);
    expect(recordPills(sh, [ann], 0, 126).map(p => p.out)).toEqual([true, false]);
  });

  it('never greys out a missing record', () => {
    expect(recordPills(info({ value: null, raw: null }), [ann], 0, 99).map(p => p.out)).toEqual([false, false]);
  });
});

describe('own record', () => {
  it('is the PB, the Team best in co-op, and none for a guest', () => {
    expect(ownRecord(info({ personal: [res(31, 4)] }), [ann], 0)).toEqual({ label: 'PB', res: res(31, 4) });
    expect(ownRecord(info({ coop: true, team: res(29, 2) }), [ann, bob], 1)).toEqual({ label: 'Team', res: res(29, 2) });
    expect(ownRecord(info(), [guest], 0)).toBeNull();
  });
});

describe('121 ladder marks', () => {
  const r121 = (o: Partial<RecordInfo>) => info({ better: 'higher', raw: 135, ...o });

  it('gives the PB and the Best, PB first', () => {
    expect(ladderMarks(r121({ personal: [res(128, 2)] }), [ann])).toEqual([
      { value: 128, kind: 'pb', label: 'PB' },
      { value: 135, kind: 'best', label: 'Best' },
    ]);
  });

  it('merges them when the player holds the record, and gives Team in co-op', () => {
    expect(ladderMarks(r121({ raw: 128, personal: [res(128, 1)] }), [ann])).toEqual([{ value: 128, kind: 'both', label: 'Best · PB' }]);
    expect(ladderMarks(r121({ coop: true, team: res(128, 2) }), [ann, bob])).toEqual([
      { value: 128, kind: 'pb', label: 'Team' },
      { value: 135, kind: 'best', label: 'Best' },
    ]);
  });

  it('leaves out what there is none of', () => {
    expect(ladderMarks(r121({}), [ann])).toEqual([{ value: 135, kind: 'best', label: 'Best' }]);
    expect(ladderMarks(r121({ raw: null }), [ann])).toEqual([]);
    expect(ladderMarks(null, [ann])).toEqual([]);
  });
});

describe('record screen podium', () => {
  const top = [res(23, 1, 'Ewa', 1), res(27, 2, 'Bob', 2), res(31, 3, 'Cid', 3), res(35, 4, 'Ann', 4)];

  it('stands the office top 3 on the podium with the unit split off', () => {
    expect(recordPodium(info({ top }), [guest]).steps).toEqual([
      { place: 1, num: '23', unit: 'darts', by: 'Ewa', mine: false },
      { place: 2, num: '27', unit: 'darts', by: 'Bob', mine: false },
      { place: 3, num: '31', unit: 'darts', by: 'Cid', mine: false },
    ]);
  });

  it('marks a player on the podium and gives no PB pill', () => {
    const p = recordPodium(info({ top, personal: [res(27, 2, 'Bob')] }), [bob]);
    expect(p.steps.map(s => s.mine)).toEqual([false, true, false]);
    expect(p.pills).toEqual([]);
    expect(recordPodium(info({ top, personal: [res(31, 3, 'Ann')] }), [ann]).pills).toEqual([]);
  });

  it('gives a solo player off the podium one dated PB pill, or First game', () => {
    expect(recordPodium(info({ top, personal: [res(35, 4, 'Ann', 5)] }), [ann]).pills).toEqual([{ label: 'PB', who: 'Ann', num: '35', unit: 'darts', place: 4, when: 5 }]);
    expect(recordPodium(info({ top }), [ann]).pills).toEqual([{ label: 'PB', who: 'Ann', num: null, unit: '', place: null, when: 'first' }]);
  });

  it('gives pills only to players off the podium, without dates, guests left out, two columns from 5', () => {
    const p = recordPodium(info({ top, personal: [res(35, 4), res(27, 2), null] }), [ann, bob, guest]);
    expect(p.pills.map(x => [x.who, x.num, x.place, x.when])).toEqual([['Ann', '35', 4, null]]);
    expect(recordPodium(info({ top, personal: [null, null] }), [ann, bob]).pills.map(x => x.when)).toEqual(['first', 'first']);
    const five = [1, 2, 3, 4, 5].map(i => ({ playerId: i, name: `P${i}` }));
    expect(recordPodium(info({ top }), five).two).toBe(true);
    expect(recordPodium(info({ top }), five.slice(0, 4)).two).toBe(false);
  });

  it('marks the co-op lineup on the podium, or shows its Team best, and nothing with a guest', () => {
    expect(recordPodium(info({ coop: true, top, team: res(27, 2, 'Ann & Bob') }), [ann, bob])).toMatchObject({ pills: [] });
    expect(recordPodium(info({ coop: true, top, team: res(27, 2, 'Ann & Bob') }), [ann, bob]).steps[1].mine).toBe(true);
    expect(recordPodium(info({ coop: true, top, team: res(35, 4, 'Ann & Bob', 7) }), [ann, bob]).pills).toEqual([{ label: 'Team', who: 'Ann & Bob', num: '35', unit: 'darts', place: 4, when: 7 }]);
    expect(recordPodium(info({ coop: true, top }), [ann, bob]).pills).toEqual([{ label: 'Team', who: 'Ann & Bob', num: null, unit: '', place: null, when: 'first' }]);
    expect(recordPodium(info({ coop: true, top }), [ann, guest]).pills).toEqual([]);
  });

  it('shows nothing while the variant has no record at all', () => {
    expect(recordPodium(info({ value: null, raw: null }), [ann])).toEqual({ steps: [], pills: [], two: false });
  });
});

describe('records modal', () => {
  const top = [res(23, 1, 'Ewa'), res(25, 2, 'Tom'), res(27, 3, 'Kasia'), res(29, 4, 'Piotr'), res(30, 5, 'Marek')];

  it('marks the throwing player’s row in the top 5', () => {
    const r = info({ top, personal: [res(27, 3, 'Kasia')] });
    expect(modalRows(r, [{ playerId: 3, name: 'Kasia' }], 0).map(t => t !== 'gap' && [t.place, t.me])).toEqual([[1, false], [2, false], [3, true], [4, false], [5, false]]);
  });

  it('adds the player’s place under a gap when it is below the top 5', () => {
    const r = info({ top, personal: [res(31, 7, 'Ann')] });
    const rows = modalRows(r, [ann], 0);
    expect(rows.slice(5)).toEqual(['gap', { ...res(31, 7, 'Ann'), me: true }]);
  });

  it('marks the lineup in co-op and nothing for a guest', () => {
    expect(modalRows(info({ top, coop: true, team: res(25, 2) }), [ann, bob], 0).filter(t => t !== 'gap' && t.me).map(t => t !== 'gap' && t.place)).toEqual([2]);
    expect(modalRows(info({ top }), [guest], 0).some(t => t !== 'gap' && t.me)).toBe(false);
  });
});

describe('value and unit', () => {
  it('splits a formatted record into the number and its unit', () => {
    expect(splitValue('23 darts')).toEqual(['23', 'darts']);
    expect(splitValue('1 point')).toEqual(['1', 'point']);
    expect(splitValue('Target 128')).toEqual(['128', '']);
  });
});

describe('record attempt players', () => {
  const solo = { coop: false, minPlayers: 1, maxPlayers: 1 };
  const coop = { coop: true, minPlayers: 2, maxPlayers: 4 };

  it('hints the count', () => {
    expect(attemptHint(solo)).toBe('Pick 1 player');
    expect(attemptHint(coop)).toBe('Pick 2 or more players');
  });

  it('starts solo with exactly one player', () => {
    expect([0, 1, 2].map(n => attemptReady(solo, n))).toEqual([false, true, false]);
  });

  it('starts co-op with two up to the limit', () => {
    expect([0, 1, 2, 4, 5].map(n => attemptReady(coop, n))).toEqual([false, false, true, true, false]);
  });

  it('swaps the one solo player instead of adding', () => {
    expect(togglePick(solo, [], 3)).toEqual([3]);
    expect(togglePick(solo, [3], 5)).toEqual([5]);
    expect(togglePick(solo, [3], 3)).toEqual([]);
  });

  it('toggles co-op players in the order picked and stops at the limit', () => {
    expect(togglePick(coop, [2], 1)).toEqual([2, 1]);
    expect(togglePick(coop, [2, 1], 2)).toEqual([1]);
    expect(togglePick(coop, [1, 2, 3, 4], 5)).toEqual([1, 2, 3, 4]);
  });
});

describe('record attempt command', () => {
  const players = [{ id: 1, name: 'Ann' }, { id: 2, name: 'Bob' }, { id: 3, name: 'Cy' }];
  const rec = (o: Partial<LobbyRecord>): LobbyRecord => ({
    game: 'atc', key: 'atc:any:skips', label: 'ATC', title: 'ATC', sub: '', value: '23 darts', who: 'Ewa', at: 0, options: { order: 'clockwise', target: 'any', skips: true, coop: false }, chase: [],
    coop: false, minPlayers: 1, maxPlayers: 1, ...o,
  });

  it('starts a solo ATC with the record match order and the picked player', () => {
    expect(attemptCommand(rec({}), [2], players)).toEqual({
      type: 'startMatch', game: 'atc', options: { order: 'clockwise', target: 'any', skips: true, coop: false }, roster: [{ playerId: 2, name: 'Bob' }],
    });
  });

  it('plays a co-op record as co-op, in the order picked', () => {
    const r = rec({ key: 'atc:any:skips:coop', options: { order: 'random', skips: true, coop: false }, coop: true, minPlayers: 2, maxPlayers: 8 });
    const cmd = attemptCommand(r, [3, 1], players)!;
    expect(cmd.options).toEqual({ order: 'random', skips: true, coop: true });
    expect(cmd.roster).toEqual([{ playerId: 3, name: 'Cy' }, { playerId: 1, name: 'Ann' }]);
  });

  it('leaves the options alone where a game has no co-op flag', () => {
    const r = rec({ game: '121', options: { visits: 3 }, coop: true, minPlayers: 2, maxPlayers: 8 });
    expect(attemptCommand(r, [1, 2], players)!.options).toEqual({ visits: 3 });
  });

  it('drops a picked player who left the list, and refuses when the count no longer fits', () => {
    const r = rec({ coop: true, minPlayers: 2, maxPlayers: 8 });
    expect(attemptCommand(r, [1, 2, 9], players)!.roster.map(p => p.playerId)).toEqual([1, 2]);
    expect(attemptCommand(r, [1, 9], players)).toBeNull();
    expect(attemptCommand(rec({}), [], players)).toBeNull();
    expect(attemptCommand(rec({}), [1, 2], players)).toBeNull();
  });
});


const rec = (o: Partial<LobbyRecord> = {}): LobbyRecord => ({
  game: '121', key: 'k', label: '121', title: '121', sub: '', value: '133', who: 'Kuba', at: 0,
  options: {}, chase: [], coop: false, minPlayers: 1, maxPlayers: 1, ...o,
});

describe('records mosaic', () => {
  const show = (n: number) => { const l = mosaicLayout(n); return `${l.cols}x${l.rows} ${l.spans.filter(Boolean).join('+')}`; };

  it('puts 1 or 2 games side by side', () => {
    expect([0, 1, 2].map(show)).toEqual(['1x1 ', '1x1 ', '2x1 ']);
  });

  it('gives the most played game 2×2 and the next two columns, in the layout with the fewest holes', () => {
    expect([3, 4, 5, 6, 7, 8, 9].map(show)).toEqual(['4x2 big+wide', '4x2 big+wide', '4x2 big', '4x3 big+wide', '4x3 big+wide', '4x3 big+wide', '4x3 big']);
  });

  it('drops the big tiles before it adds a fourth row', () => {
    expect([10, 11, 12].map(show)).toEqual(['4x3 ', '4x3 ', '4x3 ']);
  });

  it('adds rows only when 3 do not hold all games', () => {
    expect(show(13)).toBe('4x4 big');
    expect(show(17)).toBe('4x5 big');
  });
});

describe('records of an open game', () => {
  const v = (sub: string, coop = false) => rec({ key: `${sub}:${coop}`, sub: coop ? `${sub} · Co-op` : sub, coop });

  it('makes a row per set of options and a Solo and a Co-op column, a missing record null', () => {
    const t = gameTable([v('4 visits · Refill lives'), v('4 visits · Refill lives', true), v('3 visits · No refill')]);
    expect(t.cols).toEqual([false, true]);
    expect(t.rows.map(r => [r.label, ...r.cells.map(c => c?.key ?? null)])).toEqual([
      ['4 visits · Refill lives', '4 visits · Refill lives:false', '4 visits · Refill lives:true'],
      ['3 visits · No refill', '3 visits · No refill:false', null],
    ]);
  });

  it('has only the Solo column for a game without co-op records', () => {
    expect(gameTable([v('40 targets'), v('10 targets')]).cols).toEqual([false]);
  });

  it('keeps the Co-op word of a solo record, as Cricket\'s Solo stays', () => {
    expect(variantRow(rec({ sub: 'Solo · Random' }))).toBe('Solo · Random');
    expect(variantRow(rec({ sub: 'Any · Co-op', coop: true }))).toBe('Any');
  });
});

describe('a cell without a record', () => {
  const solo = rec({ key: 'v4', sub: '4 visits · Refill lives', options: { visits: 4, coop: false }, chase: [{ who: 'Ola', value: '120' }] });

  it('is the record next to it played co-op, nobody on it', () => {
    const r = emptyVariant(solo, true, 8);
    expect(r).toMatchObject({ sub: '4 visits · Refill lives · Co-op', coop: true, minPlayers: 2, maxPlayers: 8, who: '', chase: [], options: { visits: 4, coop: true } });
    expect(isEmptyVariant(r)).toBe(true);
    expect(isEmptyVariant(solo)).toBe(false);
    expect(r.key).not.toBe(solo.key);
  });

  it('is the co-op record played solo, without “Co-op” in its options', () => {
    const r = emptyVariant(rec({ sub: '3 visits · Co-op', options: { visits: 3, coop: true }, coop: true, minPlayers: 2, maxPlayers: 8 }), false, 8);
    expect(r).toMatchObject({ sub: '3 visits', coop: false, minPlayers: 1, maxPlayers: 1, options: { visits: 3, coop: false } });
  });

  it('starts an attempt with those options', () => {
    expect(attemptCommand(emptyVariant(solo, false, 8), [1], [{ id: 1, name: 'Ola' }])?.options).toEqual({ visits: 4, coop: false });
    expect(attemptCommand(emptyVariant(solo, true, 8), [1, 2], [{ id: 1, name: 'Ola' }, { id: 2, name: 'Ewa' }])?.options).toEqual({ visits: 4, coop: true });
  });
});
