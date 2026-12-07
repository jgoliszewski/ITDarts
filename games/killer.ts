// Killer: hit your own double to become a killer, then take rivals' lives on their doubles (docs/GRY.md). Pure, no I/O.
import type { Happening } from './effects.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns } from './turns.ts';
import { m, t as tl, tn } from './i18n.ts';
import { BULL_OFF, compactTurns, dartSlot, frame, goneAt, isGone, isValidTurnEvent, nextUp, normalizeByDefs, replayTurns, turnHappenings, walk } from './turns.ts';

export interface KillerOptions {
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

interface State extends Turn {
  numbers: number[];
  lives: number[];
  killer: boolean[];
  out: boolean[];
  taken: number[];
  /** Darts thrown, those as a killer, and those of them that hit a living rival's double. */
  darts: number[];
  shots: number[];
  /** Final place from 1 (equal places shared); null for a removed player and in a match ended undecided. */
  places: (number | null)[];
  winners: number[];
}

function play(t: Turns, players: number, o: KillerOptions): State {
  const numbers = numbersOf(t, players);
  const lives = Array(players).fill(o.lives), taken = Array(players).fill(0);
  const killer = Array(players).fill(false), out = Array(players).fill(false);
  const darts = Array(players).fill(0), shots = Array(players).fill(0);
  /** Players in the order their last life went; removed players are not in it. */
  const outOrder: number[] = [];
  const goods: boolean[][] = [];
  const fx: Happening[] = [];
  let over = false, left = 3;
  // A removed player is out like an eliminated one, with no Wyzwalacz: nobody hits his number any more.
  for (const [vi, v] of t.visits.entries()) {
    for (const q of goneAt(t, vi)) out[q] = true;
    const p = v.player;
    const w = walk(v, (d, di) => {
      if (over || out[p]) return { good: false, end: true };
      if (killer[p]) shots[p]++;
      const q = d.m === 2 ? numbers.indexOf(d.n) : -1;
      if (q < 0 || out[q]) return { good: false };
      if (q === p && !killer[p]) {
        killer[p] = true;
        fx.push({ slot: dartSlot(vi, di, 'killer'), fact: { kind: 'game', event: 'becameKiller' } });
        return { good: true };
      }
      if (q !== p && !killer[p]) return { good: false };
      lives[q]--;
      if (q !== p) {
        taken[p]++;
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
    numbers, lives, killer, out, taken, darts, shots, places, winners: over ? out.flatMap((x, i) => (x ? [] : [i])) : [],
  };
}

export interface KillerView extends MiniView {
  numbers: number[];
  lives: number[];
  killer: boolean[];
  /** Numbers can still be drawn again: nobody has thrown. */
  canReroll: boolean;
}

const hearts = (n: number) => '♡'.repeat(Math.max(0, n));

function view(events: TurnEvent[], players: number, o: KillerOptions): KillerView {
  const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
  const s = play(t, players, o);
  const f = frame(t, s);
  const p = f.current;
  return {
    ...f,
    winners: s.winners,
    hero: {
      big: String(s.numbers[p]),
      caption: s.killer[p] ? 'Killer' : tl('Your double'),
      note: `${hearts(s.lives[p])} · ${s.killer[p] ? tl('hit a rival double') : tl('hit your double to become a killer')}`,
    },
    rows: s.numbers.map((n, i) => ({
      value: String(n),
      meta: s.out[i] ? tl('Out|elimination') : `${hearts(s.lives[i])}${s.killer[i] ? ' · KILLER' : ''}`,
      out: s.out[i],
    })),
    result: s.winners.length ? tn(s.lives[s.winners[0]], '{n} life left', '{n} lives left') : '',
    scores: s.numbers.map(() => null),
    stats: s.taken.map((x, i) => ({ taken: x, ...(s.places[i] !== null && { place: s.places[i] }), darts: s.darts[i], shots: s.shots[i] })),
    numbers: s.numbers,
    lives: s.lives,
    killer: s.killer,
    canReroll: t.visits.length === 0,
  };
}

const OPTIONS: OptionDef<KillerOptions>[] = [
  {
    key: 'lives',
    label: m('Lives'),
    info: m('Lives each player starts with.'),
    choices: [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']],
  },
  BULL_OFF as OptionDef<KillerOptions>,
];

const DEFAULTS: KillerOptions = { lives: 3, bullOff: 'off' };

export const killer: GameModule<KillerOptions, KillerView> = {
  id: 'killer',
  name: 'Killer',
  blurb: m('Become a killer on your double, then take lives.'),
  group: 'versus',
  minPlayers: 2,
  defaults: DEFAULTS,
  options: OPTIONS,
  howTo: {
    goal: m('Be the last player with lives left.'),
    turn: m('Everyone gets a random number from 1 to 20. Three darts per visit.'),
    counts: m('Only doubles count. Hit your own double to become a killer for the rest of the game. As a killer, each hit on a rival’s double takes one of their lives, and a hit on your own double costs you one.'),
    win: m('A player with no lives is out at once, even mid-visit. The last one standing wins.'),
  },
  normalizeOptions: input => normalizeByDefs(OPTIONS, DEFAULTS, input),
  describe: o => `Killer · ${tn(o.lives, '{n} life', '{n} lives')}`,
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
