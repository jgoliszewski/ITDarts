// What the route block shows and why it changed, dart by dart (docs/UI.md, Checkout i Setup).
import { describe, expect, it } from 'vitest';
import type { RouteInput, RouteShow } from './route.ts';
import { nextRoute, sameShow } from './route.ts';

const base: RouteInput = { checkout: null, setup: null, alt: null, thrown: [], bust: false, done: false };
const co = (checkout: string, thrown: string[] = [], alt: string | null = null): RouteInput => ({ ...base, checkout, thrown, alt });
const su = (route: string, leaves: number, then: string | null, thrown: string[] = []): RouteInput => ({ ...base, setup: { route, leaves, then }, thrown });

/** Plays inputs one after another; returns every step. */
function run(...inputs: RouteInput[]) {
  let prev: RouteShow | null = null;
  return inputs.map(i => {
    const r = nextRoute(prev, i);
    prev = r.show;
    return r;
  });
}

describe('route block', () => {
  it('enters with a new visit and shows the second route under the checkout', () => {
    const [a] = run(co('T20 · T20 · D5', [], 'T20 · S10 · D20'));
    expect(a.ev).toBe('enter');
    expect(a.show).toMatchObject({ mode: 'checkout', caps: 'Checkout', kept: [], toks: ['T20', 'T20', 'D5'], sub: { kind: 'alt', route: 'T20 · S10 · D20' } });
  });

  it('keeps hit darts green in front of the rest, through to the checkout', () => {
    const s = run(co('T20 · T20 · D5'), co('T20 · D5', ['T20']), co('D5', ['T20', 'T20']), { ...base, done: true, thrown: ['T20', 'T20', 'D5'] });
    expect(s.map(x => x.ev)).toEqual(['enter', 'hit', 'hit', 'checkout']);
    expect(s[2].show).toMatchObject({ kept: ['T20', 'T20'], toks: ['D5'] });
    expect(s[3].show).toMatchObject({ mode: 'done', caps: 'Checked out', kept: ['T20', 'T20'], toks: ['D5'] });
  });

  it('changes the route after a miss, drops the green darts and flags the missed one', () => {
    const s = run(co('T20 · T20 · D5'), co('T20 · D5', ['T20']), co('Bull', ['T20', 'S20']));
    expect(s[2]).toMatchObject({ ev: 'reroute', missed: true });
    expect(s[2].show.kept).toEqual([]);
  });

  it('turns to Setup when the darts left can’t finish, with what Setup leaves', () => {
    const s = run(co('T19 · S10 · D16'), co('T20 · D10', ['S19']), su('T11', 28, 'D14', ['S19', 'S19']));
    expect(s[2]).toMatchObject({ ev: 'toSetup', missed: true });
    expect(s[2].show).toMatchObject({ mode: 'setup', caps: 'Setup', toks: ['T11'], sub: { kind: 'leaves', leaves: 28, then: 'D14' } });
  });

  it('does not flag a miss when the visit started with nothing to show (above 220)', () => {
    const s = run(base, su('T20 · T20', 80, 'T20 · D10', ['T20']));
    expect(s[1]).toMatchObject({ ev: 'toSetup', missed: false });
  });

  it('back from Setup to a checkout', () => {
    const s = run(su('T20 · T20 · T19', 24, 'D12'), co('T20 · D20', ['S20']));
    expect(s[1]).toMatchObject({ ev: 'toCheckout', missed: true });
  });

  it('holds the route red on a bust, hits too, until the next visit enters', () => {
    const s = run(co('D16'), co('D8', ['S16']), { ...base, bust: true, thrown: ['S16', 'S8'] }, co('D16'));
    expect(s[2].ev).toBe('bust');
    expect(s[2].show).toMatchObject({ mode: 'bust', caps: 'Bust', toks: ['D8'] });
    expect(s[3].ev).toBe('enter');
    const g = run(co('T20 · D20'), co('D20', ['T20']), { ...base, bust: true, thrown: ['T20', 'D19'] });
    expect(g[2].show).toMatchObject({ kept: ['T20'], toks: ['D20'] });
  });

  it('a bust after the first dart is a new visit next, not an undo', () => {
    const s = run(co('D2'), { ...base, bust: true, thrown: ['S2'] }, co('D2'));
    expect(s[2].ev).toBe('enter');
  });

  it('ends when the darts are gone without a finish', () => {
    const s = run(co('T20 · D20'), co('D10', ['S20']), { ...base, thrown: ['S20', 'S10', 'S1'] });
    expect(s[2].ev).toBe('end');
    expect(s[2].show).toMatchObject({ mode: 'none', caps: '', toks: [], sub: null });
  });

  it('gives the undone hit back to the route, the hits before it stay green', () => {
    const s = run(co('T20 · T20 · D5'), co('T20 · D5', ['T20']), co('D5', ['T20', 'T20']), co('T20 · D5', ['T20']));
    expect(s[3].ev).toBe('undo');
    expect(s[3].show).toMatchObject({ kept: ['T20'], toks: ['T20', 'D5'] });
  });

  it('undoing the first dart is an undo, not a new visit', () => {
    const s = run(co('T20 · T20 · D5'), co('T20 · D5', ['T20']), co('T20 · T20 · D5'));
    expect(s[2]).toMatchObject({ ev: 'undo', missed: false });
    expect(s[2].show.kept).toEqual([]);
  });

  it('sees no change when the same view comes again', () => {
    const [a, b] = run(co('T20 · D5', ['T20']), co('T20 · D5', ['T20']));
    expect(sameShow(a.show, b.show)).toBe(true);
  });
});
