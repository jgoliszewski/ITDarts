// Killer: charge up on your own number to become a killer, then take rivals' lives on theirs (docs/GRY.md). Pure, no I/O.
import type { Happening } from './effects.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns } from './turns.ts';
import { m, t as tl, tn } from './i18n.ts';
import { BULL_OFF, choiceLabel, compactTurns, dartSlot, frame, goneAt, isGone, isValidTurnEvent, nextUp, normalizeByDefs, replayTurns, turnHappenings, walk } from './turns.ts';

/** Marks on the own number that make a killer in Target: Any (single 1, double 2, treble 3). */
export const CHARGE = 3;

export interface KillerOptions {
  /** any: every ring counts, 1, 2 or 3. doubles: only doubles, one of them makes a killer or takes one life. */
  target: 'any' | 'doubles';
  lives: number;
  bullOff: BullOff;
}

/** Unique random numbers 1–20, one per player. */
export function drawNumbers(players: number, random = Math.random): number[] {
  const pool = Array.from({ length: 20 }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, players);
}

const numbersOf = (t: Turns, players: number) =>
  t.numbers.length === players && new Set(t.numbers).size === players ? t.numbers : Array.from({ length: players }, (_, i) => i + 1);

const chargeOf = (o: KillerOptions) => (o.target === 'any' ? CHARGE : 1);

interface State extends Turn {
  numbers: number[];
  lives: number[];
  /** Marks on the own number, up to what makes a killer. */
  charge: number[];
  killer: boolean[];
  out: boolean[];
  taken: number[];
  /** Lives taken beyond the first of a dart, so `taken - extra` is the darts that took any. */
  extra: number[];
  /** Darts thrown, and those of them as a killer. */
  darts: number[];
  shots: number[];
  /** Final place from 1 (equal places shared); null for a removed player and in a match ended undecided. */
  places: (number | null)[];
  winners: number[];
}

function play(t: Turns, players: number, o: KillerOptions): State {
  const numbers = numbersOf(t, players);
  const lives = Array(players).fill(o.lives), taken = Array(players).fill(0), extra = Array(players).fill(0), charge = Array(players).fill(0);
  const killer = Array(players).fill(false), out = Array(players).fill(false);
  const darts = Array(players).fill(0), shots = Array(players).fill(0);
  /** Players in the order their last life went; removed players are not in it. */
  const outOrder: number[] = [];
  const goods: boolean[][] = [];
  const fx: Happening[] = [];
  const need = chargeOf(o), any = o.target === 'any';
  let over = false, left = 3;
  // A removed player is out like an eliminated one, with no Wyzwalacz: nobody hits his number any more.
  for (const [vi, v] of t.visits.entries()) {
    for (const q of goneAt(t, vi)) out[q] = true;
    const p = v.player;
    const w = walk(v, (d, di) => {
      if (over || out[p]) return { good: false, end: true };
      if (killer[p]) shots[p]++;
      const q = any || d.m === 2 ? numbers.indexOf(d.n) : -1;
      if (q < 0 || out[q]) return { good: false };
      if (q === p && !killer[p]) {
        charge[p] = Math.min(need, charge[p] + (any ? d.m : 1));
        if (charge[p] === need) {
          killer[p] = true;
          fx.push({ slot: dartSlot(vi, di, 'killer'), fact: { kind: 'game', event: 'becameKiller' } });
        }
        return { good: true };
      }
      if (q !== p && !killer[p]) return { good: false };
      // The own number always costs one life, whatever the ring.
      const take = any && q !== p ? Math.min(d.m, lives[q]) : 1;
      lives[q] -= take;
      if (q !== p) {
        taken[p] += take;
        extra[p] += take - 1;
      }
      fx.push({ slot: dartSlot(vi, di, 'life'), fact: { kind: 'game', event: 'lifeLost' } });
      if (lives[q] === 0) {
        out[q] = true;
        outOrder.push(q);
        fx.push({ slot: dartSlot(vi, di, 'out'), fact: { kind: 'game', event: 'eliminated' } });
      }
      over = out.filter(x => !x).length <= 1;
      return { good: true, end: over || out[p] };
    });
    goods.push(w.good);
    darts[p] += w.used;
    left = w.dartsLeft;
  }
  for (const q of goneAt(t, t.visits.length)) out[q] = true;
  if (over) fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });
  const last = t.visits.at(-1);
  const current = last && !last.closed ? last.player : nextUp(t, q => out[q]);
  // Whoever is still in shares the lead (the winner alone once the game is over); the rest rank by how late they went out.
  const alive = out.filter(x => !x).length;
  const later = outOrder.filter(q => !isGone(t, q)).reverse();
  const places = out.map((x, q) => (isGone(t, q) || (t.ended && !over) ? null : x ? alive + 1 + later.indexOf(q) : 1));
  return {
    over, current, dartsLeft: over ? 0 : last && !last.closed ? left : 3, goods, fx,
    numbers, lives, charge, killer, out, taken, extra, darts, shots, places, winners: over ? out.flatMap((x, i) => (x ? [] : [i])) : [],
  };
}

export interface KillerView extends MiniView {
  numbers: number[];
  lives: number[];
  /** Marks on the own number, up to CHARGE in Target: Any and 1 in Doubles. */
  charge: number[];
  killer: boolean[];
  /** Numbers can still be drawn again: nobody has thrown. */
  canReroll: boolean;
}

const hearts = (n: number) => '♡'.repeat(Math.max(0, n));

function view(events: TurnEvent[], players: number, o: KillerOptions): KillerView {
  const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
  const s = play(t, players, o);
  const f = frame(t, s);
  const p = f.current, any = o.target === 'any';
  return {
    ...f,
    winners: s.winners,
    hero: {
      big: String(s.numbers[p]),
      caption: s.killer[p] ? 'Killer' : any ? tl('Your number') : tl('Your double'),
      note: `${hearts(s.lives[p])} · ${s.killer[p] ? (any ? tl('hit a rival number') : tl('hit a rival double')) : any ? tl('{n} / {total} to become a killer', { n: s.charge[p], total: CHARGE }) : tl('hit your double to become a killer')}`,
    },
    rows: s.numbers.map((n, i) => ({
      value: String(n),
      meta: s.out[i] ? tl('Out|elimination') : `${hearts(s.lives[i])}${s.killer[i] ? ' · KILLER' : any ? ` · ${s.charge[i]} / ${CHARGE}` : ''}`,
      out: s.out[i],
    })),
    result: s.winners.length ? tn(s.lives[s.winners[0]], '{n} life left', '{n} lives left') : '',
    scores: s.numbers.map(() => null),
    stats: s.taken.map((x, i) => ({ taken: x, extra: s.extra[i], ...(s.places[i] !== null && { place: s.places[i] }), darts: s.darts[i], shots: s.shots[i] })),
    numbers: s.numbers,
    lives: s.lives,
    charge: s.charge,
    killer: s.killer,
    canReroll: t.visits.length === 0,
  };
}

const OPTIONS: OptionDef<KillerOptions>[] = [
  {
    key: 'target',
    label: m('Target'),
    info: m('Any: every ring of a number counts, a single 1, a double 2, a treble 3. Doubles: only doubles count, and one is enough to become a killer. Harder.'),
    choices: [['any', m('Any')], ['doubles', m('Doubles')]],
  },
  {
    key: 'lives',
    label: m('Lives'),
    info: m('Lives each player starts with.'),
    choices: [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']],
  },
  BULL_OFF as OptionDef<KillerOptions>,
];

const DEFAULTS: KillerOptions = { target: 'any', lives: 5, bullOff: 'off' };

export const killer: GameModule<KillerOptions, KillerView> = {
  id: 'killer',
  name: 'Killer',
  blurb: m('Become a killer on your number, then take lives.'),
  group: 'versus',
  minPlayers: 2,
  defaults: DEFAULTS,
  options: OPTIONS,
  howTo: {
    goal: m('Be the last player with lives left.'),
    turn: m('Everyone gets a random number from 1 to 20. Three darts per visit.'),
    counts: m('A single is 1, a double 2, a treble 3. Collect 3 on your own number to become a killer for the rest of the game. As a killer, a hit on a rival’s number takes 1, 2 or 3 of their lives, and a hit on your own costs you one. With Target on Doubles only doubles count: one makes you a killer, and each takes one life.'),
    win: m('A player with no lives is out at once, even mid-visit. The last one standing wins.'),
  },
  // Options saved before Target existed (history, a match in progress) played Doubles, not the new default.
  normalizeOptions: input => normalizeByDefs(OPTIONS, { ...DEFAULTS, target: 'doubles' }, input),
  describe: o => `Killer · ${o.target === 'doubles' ? `${choiceLabel(OPTIONS, o, 'target')} · ` : ''}${tn(o.lives, '{n} life', '{n} lives')}`,
  view,
  compact: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
    const s = play(t, players, o);
    return compactTurns(t, s, players, s.winners[0] ?? null);
  },
  happenings: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
    return turnHappenings(t, play(t, players, o));
  },
  isValidEvent: isValidTurnEvent,
};
