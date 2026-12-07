// What the route block shows after each dart and why it changed (docs/UI.md, Checkout i Setup). Pure: RouteHint keeps the
// previous result and routeAnim.ts turns the change into motion.
import type { Setup } from '../../../games/x01/checkout.ts';
import { t } from '../i18n.ts';

export type RouteMode = 'checkout' | 'setup' | 'done' | 'bust' | 'none';

/** What the game view says now. `thrown`: labels of the darts of the visit on screen ("T20", "S5", "Miss"). */
export interface RouteInput {
  checkout: string | null;
  setup: Setup | null;
  alt: string | null;
  thrown: string[];
  bust: boolean;
  done: boolean;
}

export type RouteSub = { kind: 'alt'; route: string } | { kind: 'leaves'; leaves: number };

export interface RouteShow {
  mode: RouteMode;
  caps: string;
  /** Darts hit on the planned route in a row: they stay, green, in front of the darts still to throw. */
  kept: string[];
  toks: string[];
  sub: RouteSub | null;
  thrown: string[];
}

/**
 * enter: a new visit. hit: a dart on the route, which turns green. reroute, toSetup, toCheckout: a dart off the route
 * changed it. checkout, bust, end (darts gone, no finish) and undo as they say.
 */
export type RouteEvent = 'enter' | 'hit' | 'reroute' | 'toSetup' | 'toCheckout' | 'checkout' | 'bust' | 'end' | 'undo';

// Checkout, Setup and Bust are darts jargon and stay English; a function, so the language is read when it is called.
const caps = (mode: RouteMode): string => ({ checkout: 'Checkout', setup: 'Setup', done: t('Checked out'), bust: 'Bust', none: '' })[mode];
const split = (route: string) => route.split(' · ');
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export function nextRoute(prev: RouteShow | null, i: RouteInput): { show: RouteShow; ev: RouteEvent; missed: boolean } {
  const n = i.thrown.length, pn = prev?.thrown.length ?? 0, last = i.thrown.at(-1);
  const mode: RouteMode = i.bust ? 'bust' : i.done ? 'done' : i.checkout ? 'checkout' : i.setup ? 'setup' : 'none';
  let toks = i.checkout ? split(i.checkout) : i.setup ? split(i.setup.route) : [];
  const sub: RouteSub | null = i.checkout ? (i.alt ? { kind: 'alt', route: i.alt } : null) : i.setup ? { kind: 'leaves', leaves: i.setup.leaves } : null;
  const live = (m: RouteMode | undefined) => m === 'checkout' || m === 'setup';

  let ev: RouteEvent, kept: string[] = [];
  if (!prev || (n === 0 && pn > 0 && (pn > 1 || !live(prev.mode)))) ev = 'enter';
  else if (n < pn) {
    ev = 'undo';
    // Undoing a hit gives its dart back to the route; the hits before it stay green.
    kept = prev.kept.slice(0, Math.max(0, prev.kept.length - (pn - n)));
    if (!same(prev.kept.slice(0, kept.length), kept)) kept = [];
  } else if (mode === 'bust') {
    ev = 'bust';
    kept = prev.kept;
    toks = prev.toks;
  } else if (mode === 'done') {
    ev = 'checkout';
    kept = live(prev.mode) && prev.toks[0] === last ? prev.kept : [];
    toks = last ? [last] : [];
  } else if (mode === 'none') ev = 'end';
  else if (n === pn + 1 && prev.mode === mode && prev.toks[0] === last && same(toks, prev.toks.slice(1))) {
    ev = 'hit';
    kept = [...prev.kept, last!];
  } else ev = mode === 'setup' && prev.mode !== 'setup' ? 'toSetup' : mode === 'checkout' && prev.mode !== 'checkout' ? 'toCheckout' : 'reroute';

  // Only a dart of the planned route can be missed: not after the visit started with nothing to show.
  const missed = (ev === 'reroute' || ev === 'toSetup' || ev === 'toCheckout') && n === pn + 1 && live(prev?.mode);
  return { show: { mode, caps: caps(mode), kept, toks, sub: mode === 'checkout' || mode === 'setup' ? sub : null, thrown: i.thrown }, ev, missed };
}

/** Same picture: nothing to animate. */
export const sameShow = (a: RouteShow, b: RouteShow) =>
  a.mode === b.mode && same(a.kept, b.kept) && same(a.toks, b.toks) && same(a.thrown, b.thrown) && JSON.stringify(a.sub) === JSON.stringify(b.sub);
