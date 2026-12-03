// The Players page (docs/STATYSTYKI.md, Nowy wygląd): which side wins a Compare row, and what the avatar editor saves.
import { describe, expect, it } from 'vitest';
import { DEFAULT_FIG } from '../../../server/avatar.ts';
import { toSpec } from '../components/AvatarEditor.tsx';
import { winner } from './Stats.tsx';

describe('Compare row', () => {
  it('gives the row to the higher value, or the lower one where less is better', () => {
    expect(winner({ label: 'Average', values: [], nums: [60, 50], better: 'higher' })).toBe(-1);
    expect(winner({ label: 'Best leg', values: [], nums: [12, 18], better: 'lower' })).toBe(-1);
    expect(winner({ label: 'Bust rate', values: [], nums: [5, 3], better: 'lower' })).toBe(1);
  });

  it('gives it to nobody on a tie, a missing value or a row without a better side', () => {
    expect(winner({ label: 'Highest visit', values: [], nums: [180, 180], better: 'higher' })).toBe(0);
    expect(winner({ label: 'Average', values: [], nums: [null, 50], better: 'higher' })).toBe(0);
    expect(winner({ label: 'Distance walked', values: [] })).toBe(0);
  });
});

describe('avatar editor', () => {
  const d = { kind: 'initials' as const, color: '#E0325F', icon: 'dart' as const, fig: DEFAULT_FIG, text: '' };

  it('does not store letters that are the default, so they stay unique in a lineup', () => {
    expect(toSpec({ ...d, text: 'AN' }, 'Anna')).toEqual({ kind: 'initials', color: '#E0325F' });
    expect(toSpec({ ...d, text: '' }, 'Anna')).toEqual({ kind: 'initials', color: '#E0325F' });
  });

  it('stores letters the player typed', () => {
    expect(toSpec({ ...d, text: 'a1' }, 'Anna')).toEqual({ kind: 'initials', color: '#E0325F', text: 'A1' });
  });

  it('keeps only the parts of the kind picked', () => {
    expect(toSpec({ ...d, kind: 'icon', icon: 'crown', text: 'XX' }, 'Anna')).toEqual({ kind: 'icon', color: '#E0325F', icon: 'crown' });
  });
});
