// Survivor: every round the board is split into wedges, one per player; own wedge scores, a rival's wedge takes from him (docs/GRY.md#survivor). Pure, no I/O.
import type { Dart } from './darts.ts';
import { BOARD_ORDER } from './darts.ts';
import type { Happening } from './effects.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns } from './turns.ts';
import { m, t as tl, tn } from './i18n.ts';
import { BULL_OFF, compactTurns, cutShort, dartSlot, frame, goneAt, isGone, isValidTurnEvent, normalizeByDefs, placesBy, replayTurns, seeded, turnHappenings, walk } from './turns.ts';

export { BOARD_ORDER };

export interface SurvivorOptions {
  rounds: number;
  bullOff: BullOff;
}

export interface DartEffect {
  /** Change of `player`'s score: what the dart really did (a rival at 0 loses nothing). */
  delta: number;
  /** Whose score it changed: the thrower (own wedge, bull), the rival (sabotage), null for a miss. */
  player: number | null;
}

/** Owner of each sector 1..20 for one round (index 0 unused). */
type Owner = (number | null)[];

/** Splits the board among `who`: a random start in the board order, a random order of players, 20 / n numbers each and the rest to the first ones. */
export function deal(rnd: () => number, who: number[]): Owner {
  const owner: Owner = Array(21).fill(null);
  const start = Math.floor(rnd() * 20);
  const order = [...who];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  let at = start;
  order.forEach((p, k) => {
    for (let c = Math.floor(20 / order.length) + (k < 20 % order.length ? 1 : 0); c > 0; c--) owner[BOARD_ORDER[at++ % 20]] = p;
  });
  return owner;
}

interface State extends Turn {
  scores: number[];
  taken: number[];
  darts: number[];
  /** Round and wedges on screen: the visit's while it is open (or the game is over), else the upcoming round's. */
  round: number;
  owner: Owner;
  effects: DartEffect[];
  winners: number[];
}

function play(t: Turns, players: number, o: SurvivorOptions): State {
  // One generator for the whole replay, one draw per round in order, so undo and fixes give the same wedges.
  const rnd = seeded(t.seed);
  const scores = Array(players).fill(0), taken = Array(players).fill(0), darts = Array(players).fill(0);
  const goods: boolean[][] = [];
  const fx: Happening[] = [];
  const visitRound: number[] = [], visitOwner: Owner[] = [], visitFx: DartEffect[][] = [];
  let round = 1, queue: number[] = [], pos = 0, left = 3, over = false;
  let owner: Owner | null = null;

  // A round is dealt when it starts: those still in the game, at that point of the log.
  const ensureDealt = (vi: number) => {
    if (owner) return;
    const who = [...Array(players).keys()].filter(p => !isGone(t, p, vi));
    owner = deal(rnd, who);
    queue = (t.order ?? []).filter(p => who.includes(p));
    pos = 0;
  };
  const endRound = () => {
    owner = null;
    if (++round > o.rounds) over = true;
  };
  // A removed player leaves the round in progress (his wedge stays until it ends) and every round after.
  const leave = (vi: number) => {
    for (const q of goneAt(t, vi)) {
      const i = queue.indexOf(q);
      if (!owner || i < 0 || over) continue;
      queue.splice(i, 1);
      if (i < pos) pos--;
      if (pos > 0 && pos >= queue.length) endRound();
    }
  };

  for (const [vi, v] of t.visits.entries()) {
    leave(vi);
    if (over) break;
    ensureDealt(vi);
    const wedges = owner!, p = v.player, effects: DartEffect[] = [];
    // Misses filled in when the visit was closed early were never thrown.
    const thrown = v.darts.length - v.filled;
    const w = walk(v, (d: Dart, di) => {
      const own = d.n === 25 ? p : d.n >= 1 ? wedges[d.n] : null;
      let e: DartEffect = { delta: 0, player: null };
      if (own === p) {
        scores[p] += d.n === 25 ? 3 : d.m;
        e = { delta: d.n === 25 ? 3 : d.m, player: p };
      } else if (own !== null) {
        const take = Math.min(d.m, scores[own]);
        scores[own] -= take;
        taken[p] += take;
        e = { delta: 0 - take, player: own };
        if (d.m === 3) fx.push({ slot: dartSlot(vi, di, 'sabotage'), fact: { kind: 'game', event: 'sabotage' } });
      }
      effects.push(e);
      return { good: d.n !== 0 };
    });
    goods.push(w.good);
    darts[p] += Math.min(w.used, thrown);
    visitRound.push(round);
    visitOwner.push(wedges);
    visitFx.push(effects);
    left = w.dartsLeft;
    if (!w.complete || cutShort(t, vi)) continue;
    if (++pos >= queue.length) endRound();
  }
  leave(t.visits.length);
  const inGame = (i: number) => !isGone(t, i);
  const last = t.visits.at(-1);
  // End match with Save: highest wins as after the last round, nobody before a single dart.
  if (!over && t.ended) over = true;
  const best = Math.max(...scores.filter((_, i) => inGame(i)));
  const winners = over && last ? scores.flatMap((x, i) => (x === best && inGame(i) ? [i] : [])) : [];
  if (winners.length) fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });
  if (!over) ensureDealt(t.visits.length);

  const open = last && !last.closed ? last : null;
  const onScreen = !!last && (!last.closed || over);
  return {
    over,
    current: open ? open.player : over && last ? last.player : queue[pos] ?? 0,
    dartsLeft: over ? 0 : open ? left : 3,
    goods, fx, scores, taken, darts,
    round: Math.min(onScreen ? visitRound.at(-1)! : round, o.rounds),
    owner: onScreen ? visitOwner.at(-1)! : owner ?? Array(21).fill(null),
    effects: onScreen ? visitFx.at(-1)! : [],
    winners,
  };
}

export interface SurvivorView extends MiniView {
  scores: number[];
  /** 1-based round being played (`rounds` when over). */
  round: number;
  rounds: number;
  /** Index = sector 1..20: who owns it in the round on screen; [0] is null. */
  owner: (number | null)[];
  /** The visit on screen: the effect of each dart. */
  darts: DartEffect[];
  taken: number[];
}

function view(events: TurnEvent[], players: number, o: SurvivorOptions): SurvivorView {
  const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
  const s = play(t, players, o);
  const f = frame(t, s);
  const winner = s.winners[0];
  const places = s.over ? placesBy(t, s.scores) : s.scores.map(() => null);
  return {
    ...f,
    winners: s.winners,
    hero: { big: String(s.scores[f.current]), caption: tl('Round {n} / {total}', { n: s.round, total: o.rounds }), note: tl('{n} taken', { n: s.taken[f.current] }) },
    rows: s.scores.map((x, i) => ({ value: String(x), meta: tl('{n} taken', { n: s.taken[i] }), out: false })),
    result: winner === undefined ? '' : tn(s.scores[winner], '{n} point', '{n} points'),
    scores: s.scores,
    stats: s.scores.map((_, i) => ({ taken: s.taken[i], darts: s.darts[i], ...(places[i] !== null && { place: places[i]! }) })),
    rounds: o.rounds,
    round: s.round,
    owner: s.owner,
    darts: s.effects,
    taken: s.taken,
  };
}

const OPTIONS: OptionDef<SurvivorOptions>[] = [
  {
    key: 'rounds',
    label: m('Rounds'),
    info: m('A round is one visit for everyone. The board is split anew every round.'),
    choices: [[5, '5'], [10, '10']],
  },
  BULL_OFF as OptionDef<SurvivorOptions>,
];

const DEFAULTS: SurvivorOptions = { rounds: 5, bullOff: 'off' };

export const survivor: GameModule<SurvivorOptions, SurvivorView> = {
  id: 'survivor',
  name: 'Survivor',
  blurb: m('Hit your own part of the board to score, a rival\'s part to take points from him.'),
  group: 'party',
  minPlayers: 2,
  maxPlayers: 8,
  defaults: DEFAULTS,
  options: OPTIONS,
  howTo: {
    goal: m('Have the highest score after the last round.'),
    turn: m('Every round the board is split into wedges of neighbouring numbers, one per player, drawn anew each round. Everyone throws three darts per round.'),
    counts: m('A dart in your own wedge scores 1, 2 or 3 (single, double, treble). A dart in a rival\'s wedge takes that much from him, never below 0. A bull scores 3 for you. A miss does nothing.'),
    win: m('The highest score after the last round wins. A tie is a shared win.'),
  },
  normalizeOptions: input => normalizeByDefs(OPTIONS, DEFAULTS, input),
  describe: o => `Survivor · ${tn(o.rounds, '{n} round', '{n} rounds')}`,
  view,
  compact: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
    const s = play(t, players, o);
    return compactTurns(t, s, players, s.winners.length === 1 ? s.winners[0] : null);
  },
  happenings: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
    return turnHappenings(t, play(t, players, o));
  },
  isValidEvent: isValidTurnEvent,
};
