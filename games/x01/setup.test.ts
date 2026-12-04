// Setup darts in the hint (docs/UI.md, Checkout i Setup): from 220 down, when the darts left can't check out.
import { describe, expect, it } from 'vitest';
import { oneTwentyOne } from '../121.ts';
import { catch40 } from '../catch40.ts';
import { parseDart, value } from '../darts.ts';
import type { TurnEvent } from '../turns.ts';
import type { CheckOut } from './rules.ts';
import { lowestFinish } from './rules.ts';
import { hintLines, NO_HINT, SETUP_FROM } from './checkout.ts';

let clock = 0;
const d = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const sum = (route: string) => route.split(' · ').reduce((a, s) => a + value(parseDart(s)!), 0);

describe('setup darts', () => {
  it('sets up 169, which has no checkout: three darts and what they leave', () => {
    const h = hintLines(169, 3, 'double');
    expect(h.checkout).toBeNull();
    expect(h.setup).not.toBeNull();
    expect(h.setup!.leaves).toBe(169 - sum(h.setup!.route));
    expect(h.setup!.then).toBe(hintLines(h.setup!.leaves, 3, 'double').checkout);
  });

  it('takes the engine’s aim: 61 with one dart is T11, leaving 28 on D14', () => {
    expect(hintLines(61, 1, 'double')).toEqual({ checkout: null, setup: { route: 'T11', leaves: 28, then: 'D14' } });
  });

  it('starts at 220 and shows nothing above it', () => {
    expect(hintLines(SETUP_FROM, 3, 'double').setup).not.toBeNull();
    expect(hintLines(SETUP_FROM + 1, 3, 'double')).toEqual(NO_HINT);
    expect(hintLines(501, 3, 'double')).toEqual(NO_HINT);
  });

  it('gives a checkout, not Setup, when the darts left can finish', () => {
    expect(hintLines(170, 3, 'double')).toEqual({ checkout: 'T20 · T20 · Bull', setup: null });
  });

  it('drops Setup when there is no next visit', () => {
    expect(hintLines(169, 3, 'double', 0, [], false)).toEqual(NO_HINT);
    expect(hintLines(170, 3, 'double', 0, [], false).checkout).toBe('T20 · T20 · Bull');
  });

  for (const rule of ['double', 'single', 'master'] as CheckOut[]) {
    it(`never sets up a bust and adds up what it leaves, everywhere up to 220 (${rule} out)`, () => {
      const bad: string[] = [];
      for (let r = lowestFinish(rule); r <= SETUP_FROM; r++) {
        for (const k of [1, 2, 3]) {
          const { setup } = hintLines(r, k, rule);
          if (!setup) continue;
          const left = r - sum(setup.route);
          if (left !== setup.leaves || left < lowestFinish(rule) || setup.route.split(' · ').length > k) bad.push(`${r}/${k}: ${setup.route} leaves ${setup.leaves}`);
        }
      }
      expect(bad).toEqual([]);
    });
  }
});

describe('setup in the attempt games', () => {
  const play121 = (log: TurnEvent[]) => oneTwentyOne.view(log, 1, { ...oneTwentyOne.defaults, visits: 3 });
  const play40 = (log: TurnEvent[]) => catch40.view(log, 1, { ...catch40.defaults, targets: 40 });

  it('121: Setup while the attempt has another visit, none in its last visit', () => {
    // 121 with one dart left can't finish.
    expect(play121([d('M'), d('M')]).setup).not.toBeNull();
    expect(play121([next, next, d('M'), d('M')]).setup).toBeNull();
  });

  it('Catch 40: Setup in the first visit of an attempt only', () => {
    expect(play40([d('M'), d('M')]).setup).toEqual({ route: 'T11', leaves: 28, then: 'D14' });
    expect(play40([next, d('M'), d('M')]).setup).toBeNull();
  });

  it('marks a bust and a checkout on the visit, as X01 does', () => {
    const bust = play40([d('T20')]);
    expect(bust.visit).toMatchObject({ bust: true, checkout: false });
    const out = play40([d('T15'), d('D8')]);
    expect(out.visit).toMatchObject({ bust: false, checkout: true });
  });
});
