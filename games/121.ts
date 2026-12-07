// 121: check out a target within a few visits, then the next one up (docs/GRY.md). Solo or co-op. Pure, no I/O.
import { attemptVisit } from './attempt.ts';
import type { Setup } from './x01/checkout.ts';
import { hintLines, NO_HINT } from './x01/checkout.ts';
import type { Change, Happening } from './effects.ts';
import { m, t, tn } from './i18n.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns } from './turns.ts';
import { BULL_OFF, ON_OFF, compactTurns, frame, isGone, isValidTurnEvent, nextIn, nextUp, normalizeByDefs, replayTurns, turnHappenings } from './turns.ts';

export interface O121 {
  visits: 3 | 4;
  refill: boolean;
  bullOff: BullOff;
}

export const START_TARGET = 121;
export const LIVES = 3;

interface State extends Turn {
  target: number;
  remaining: number;
  lives: number;
  /** Darts left in the current attempt. */
  attemptLeft: number;
  /** Highest target checked out. */
  best: number | null;
  /** Of the whole game, solo or the lineup (Co-op: everyone's attempts together). */
  attempts: number;
  checkouts: number;
  /** Darts of the attempts that ended in a checkout (a visit that busted counts as 3, like in Catch 40). */
  checkoutDarts: number;
  /** Highest checkout of one visit, per player and of the lineup. */
  bestOut: (number | null)[];
  bestOutAll: number | null;
  /** Darts thrown and checkouts closed, per player. */
  darts: number[];
  closed: number[];
  /** Points scored so far in the open visit. */
  scored: number;
}

function play(t: Turns, players: number, o: O121): State {
  let target = START_TARGET, remaining = target, lives = LIVES, used = 0, best: number | null = null;
  let over = false, left = 3, visitStart = remaining;
  /** Who threw the first visit of the latest attempt. */
  let starter: number | null = null;
  let attempts = 0, checkouts = 0, checkoutDarts = 0, attemptDarts = 0, bestOutAll: number | null = null;
  const darts: number[] = Array(players).fill(0), closed: number[] = Array(players).fill(0);
  const bestOut: (number | null)[] = Array(players).fill(null);
  const goods: boolean[][] = [];
  const fx: Happening[] = [];
  /** What the screen keeps until the takeout, while the finished visit is still open. */
  let held: Pick<State, 'target' | 'remaining' | 'lives' | 'attemptLeft'> | null = null;
  for (const [vi, v] of t.visits.entries()) {
    if (used === 0) starter = v.player;
    const start = (visitStart = remaining);
    const lastVisit = used + 1 >= o.visits;
    const { w, bust, out, remaining: after } = attemptVisit(v, remaining, lastVisit, over);
    remaining = after;
    goods.push(w.good);
    left = w.dartsLeft;
    if (over) continue;
    darts[v.player] += w.used;
    if (!w.complete) continue;
    attemptDarts += bust ? 3 : w.used;
    const V = `V${vi + 1}`;
    if (bust) fx.push({ slot: `${V}:bust`, fact: { kind: 'bust' } });
    else fx.push({ slot: `${V}:total`, fact: { kind: 'calledTotal', total: start - remaining } });
    if (out) fx.push({ slot: `${V}:checkout`, fact: { kind: 'checkout' } });
    else if (lastVisit) fx.push({ slot: `${V}:failed`, fact: { kind: 'game', event: 'attemptFailed' } });
    if (!v.closed) held = { target, remaining, lives, attemptLeft: out ? 0 : (o.visits - used - 1) * 3 };
    if (out) {
      attempts++;
      checkouts++;
      closed[v.player]++;
      checkoutDarts += attemptDarts;
      bestOut[v.player] = Math.max(bestOut[v.player] ?? 0, start);
      bestOutAll = Math.max(bestOutAll ?? 0, start);
      attemptDarts = 0;
      // The rest of the attempt's darts are gone; the next target starts with a fresh attempt.
      best = target;
      target++;
      if (o.refill) lives = LIVES;
      remaining = target;
      used = 0;
    } else if (++used >= o.visits) {
      attempts++;
      attemptDarts = 0;
      lives--;
      remaining = target;
      used = 0;
      if (lives === 0) over = true;
    }
  }
  const last = t.visits.at(-1);
  const open = last && !last.closed ? last : null;
  // In Co-op attempts start with the players in turn; inside one the visits go round as usual (docs/GRY.md#121).
  const fresh = used === 0 && starter !== null;
  const current = open ? open.player : fresh ? nextIn(starter!, t.order ?? [0], q => isGone(t, q)) : nextUp(t);
  const dartsLeft = over ? 0 : open ? left : 3;
  const usedNow = open && left > 0 ? open.darts.length : 0;
  const shown = held && !over ? held : { target, remaining, lives, attemptLeft: (o.visits - used) * 3 - usedNow };
  return { over, current, dartsLeft, goods, fx, ...shown, best, attempts, checkouts, checkoutDarts, bestOut, bestOutAll, darts, closed, scored: open && left > 0 ? visitStart - remaining : 0 };
}

export interface View121 extends MiniView {
  target: number;
  remaining: number;
  lives: number;
  attemptLeft: number;
  /** Darts in a whole attempt. */
  attemptDarts: number;
  checkout: string | null;
  /** Setup darts, only while the attempt has another visit. */
  setup: Setup | null;
  coop: boolean;
}

/** Solo: everything on the player. Co-op: a player keeps what he threw and closed himself, the lineup the rest (docs/STATYSTYKI.md, Gra wspólna). `p` null: the lineup. */
function stats(s: State, players: number, p: number | null): Record<string, number> {
  const solo = players === 1;
  const best = p === null ? s.bestOutAll : s.bestOut[p];
  return {
    darts: p === null ? s.darts.reduce((a, b) => a + b, 0) : s.darts[p],
    // A co-op player's own checkouts go under their own key: `checkouts` always comes with `attempts`.
    ...(p === null || solo ? { checkouts: s.checkouts } : { ownCheckouts: s.closed[p] }),
    ...(best !== null && { best }),
    ...((solo || p === null) && { attempts: s.attempts, checkoutDarts: s.checkoutDarts, ...(s.best !== null && { target: s.best }) }),
  };
}

function view(events: TurnEvent[], players: number, o: O121): View121 {
  const turns = replayTurns(events, players, o.bullOff, x => play(x, players, o));
  const s = play(turns, players, o);
  const f = frame(turns, s);
  const hints = f.visit.dartsLeft === 0 ? NO_HINT : hintLines(s.remaining, f.visit.dartsLeft, 'double', s.scored, f.visit.darts.map(d => d.dart), s.attemptLeft > f.visit.dartsLeft);
  return {
    ...f,
    winners: [],
    hero: { big: String(s.remaining), caption: t('Target {n}', { n: s.target }), note: '' },
    rows: s.closed.map(c => ({ value: String(c), meta: `${tn(c, '{n} checkout', '{n} checkouts')} · ${tn(s.attempts, '{n} attempt', '{n} attempts')}`, out: false })),
    result: s.best === null ? t('No target checked out') : t('Highest target {n}', { n: s.best }),
    scores: s.closed.map(() => s.best),
    stats: s.closed.map((_, i) => stats(s, players, i)),
    ...(players > 1 && { team: stats(s, players, null) }),
    target: s.target,
    remaining: s.remaining,
    lives: s.lives,
    attemptLeft: s.attemptLeft,
    attemptDarts: o.visits * 3,
    ...hints,
    coop: players > 1,
  };
}

/**
 * The caller in 121 and Random Checkouts (docs/EFEKTY.md#caller): like X01, but a checkout is called as its score, with no
 * game shot. `reach`: a checkout is on, so a visit starts with “you require”.
 */
export function callerLines121(cs: Change[], view: Pick<View121, 'phase' | 'visit' | 'remaining' | 'checkout'>, turnStart: boolean, reach = view.checkout !== null): string[] {
  const out: string[] = [];
  if (cs.some(c => c.fact.kind === 'legStart' && !c.before)) out.push('gameon');
  for (const { fact } of cs) {
    if (fact.kind === 'calledTotal') out.push(fact.total > 0 ? String(fact.total) : 'busted');
    if (fact.kind === 'bust') out.push('busted');
  }
  if (turnStart && view.phase === 'throwing' && view.visit.darts.length === 0 && reach) {
    out.push(`require_${view.remaining}`);
  }
  return out;
}

const OPTIONS: OptionDef<O121>[] = [
  {
    key: 'visits',
    label: m('Visits per target'),
    info: m('Visits you get to check out each target: 3 visits is 9 darts, 4 is 12.'),
    choices: [[3, '3'], [4, '4']],
  },
  {
    key: 'refill',
    label: m('Refill lives on checkout'),
    info: m('A checkout gives back all 3 lives. Off: 3 lives for the whole game.'),
    choices: ON_OFF,
  },
  BULL_OFF as OptionDef<O121>,
];

const DEFAULTS: O121 = { visits: 3, refill: true, bullOff: 'off' };

const describe = (o: O121, players: number) =>
  ['121', tn(o.visits, '{n} visit', '{n} visits'), o.refill ? t('Refill lives') : t('No refill'), ...(players > 1 ? ['Co-op'] : [])].join(' · ');

export const oneTwentyOne: GameModule<O121, View121> = {
  id: '121',
  name: '121',
  blurb: m('Check out 121, then 122, and on. Solo or together.'),
  group: 'practice',
  minPlayers: 1,
  defaults: DEFAULTS,
  options: OPTIONS,
  howTo: {
    goal: m('Check out 121 with a double, then 122, 123 and up. How high can you go?'),
    turn: m('Each target gets 3 or 4 visits. With more players you play together: everyone throws a visit in turn at the same target.'),
    counts: m('Like X01 with double out. A bust puts the score back to where the visit started, and the attempt goes on while darts are left.'),
    win: m('Check out and the target goes up by one. Run out of darts and you lose a life on the same target. The game ends with the last life; your result is the highest target checked out.'),
  },
  record: {
    variant: (o, players) => ({
      key: ['121', `v${o.visits}`, o.refill ? 'refill' : 'norefill', players > 1 ? 'coop' : 'solo'].join(':'),
      label: describe(o, players),
    }),
    better: 'higher',
    format: v => t('Target {n}', { n: v }),
  },
  normalizeOptions: input => normalizeByDefs(OPTIONS, DEFAULTS, input),
  describe,
  view,
  compact: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
    return compactTurns(t, play(t, players, o), players, null);
  },
  happenings: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
    return turnHappenings(t, play(t, players, o));
  },
  isValidEvent: isValidTurnEvent,
};
