import { describe, expect, it } from 'vitest';
import { parseRoute } from './route.ts';

describe('effects route', () => {
  it('opens Rules on /effects', () => {
    expect(parseRoute('/effects')).toEqual({ tab: 'rules', rule: null });
  });
  it('opens the Caller page', () => {
    expect(parseRoute('/effects/caller')).toEqual({ tab: 'caller', rule: null });
  });
  it('opens Rules for the Playback address that is gone', () => {
    expect(parseRoute('/effects/playback')).toEqual({ tab: 'rules', rule: null });
  });
  it('opens a rule, or a new one, in Rules only', () => {
    expect(parseRoute('/effects/rules/12')).toEqual({ tab: 'rules', rule: '12' });
    expect(parseRoute('/effects/rules/new')).toEqual({ tab: 'rules', rule: 'new' });
    expect(parseRoute('/effects/sounds/12')).toEqual({ tab: 'sounds', rule: null });
  });
});
