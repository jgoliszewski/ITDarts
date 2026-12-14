import { describe, expect, it } from 'vitest';
import { rematchSetup } from './hub.ts';
import type { RosterEntry } from './protocol.ts';

const roster: RosterEntry[] = ['A', 'B', 'C'].map(name => ({ playerId: null, name }));
const names = (r: RosterEntry[]) => r.map(p => p.name).join('');

describe('rematch', () => {
  it('with a bull-off on keeps the options and the setup order, so a new bull-off decides', () => {
    for (const bullOff of ['closest', 'pdc']) {
      const [o, r] = rematchSetup({ startScore: 501, bullOff }, roster);
      expect(o).toMatchObject({ bullOff });
      expect(names(r)).toBe('ABC');
    }
  });

  it('with the bull-off off, the next player in the setup order starts', () => {
    const [o, r] = rematchSetup({ bullOff: 'off' }, roster);
    expect(o).toMatchObject({ bullOff: 'off' });
    expect(names(r)).toBe('BCA');
    expect(names(rematchSetup({}, roster)[1])).toBe('BCA');
  });

  it('starts without the players removed from the match', () => {
    expect(names(rematchSetup({ bullOff: 'off' }, roster, ['match', null, null])[1])).toBe('BC');
    expect(names(rematchSetup({ bullOff: 'closest' }, roster, [null, 'match', 'leg'])[1])).toBe('AC');
  });
});

describe('rematch of a team match', () => {
  const four: RosterEntry[] = ['A', 'B', 'C', 'D'].map(name => ({ playerId: null, name }));

  it('keeps the teams and lets the next team start', () => {
    const [o, r] = rematchSetup({ bullOff: 'off', teams: [0, 1, 0, 1] }, four);
    expect(o).toMatchObject({ teams: [1, 0, 1, 0] });
    expect(names(r)).toBe('ABCD');
    expect(rematchSetup({ bullOff: 'closest', teams: [0, 1, 0, 1] }, four)[0]).toMatchObject({ teams: [0, 1, 0, 1] });
  });

  it('drops removed players from their teams, and the teams once fewer than two are left', () => {
    const [o, r] = rematchSetup({ bullOff: 'closest', teams: [0, 1, 2, 1] }, four, [null, null, 'match', null]);
    expect(o).toMatchObject({ teams: [0, 1, 1] });
    expect(names(r)).toBe('ABD');
    const [o2, r2] = rematchSetup({ bullOff: 'off', teams: [0, 1, 0, 1] }, four, [null, 'match', null, 'match']);
    expect(o2).not.toHaveProperty('teams');
    expect(names(r2)).toBe('CA');
  });
});
