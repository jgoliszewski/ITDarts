// Knockout: one visit each per round; the lowest visit of the round loses a life (docs/GRY.md). Pure, no I/O.
import type { Happening } from './effects.ts';
import { value } from './darts.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns } from './turns.ts';
import { m, t as tl, tn } from './i18n.ts';
import { BULL_OFF, compactTurns, cutShort, frame, goneAt, isValidTurnEvent, normalizeByDefs, replayTurns, rotate, turnHappenings, walk } from './turns.ts';

export interface KnockoutOptions {
  bullOff: BullOff;
}

export const KNOCKOUT_LIVES = 3;

/** How the last finished round ended: who lost a life, who went out, or nobody because everyone would have. */
export interface RoundEnd {
  losers: number[];
  out: number[];
  replayed: boolean;
}

interface State extends Turn {
  lives: number[];
  out: boolean[];
  /** Visit totals of the round on screen, null for who has not thrown in it. */
  roundTotals: (number | null)[];
  /** Lowest complete visit of that round so far. */
  lowest: number | null;
  /** The last finished round, kept until the next visit's first dart. */
  roundEnd: RoundEnd | null;
  /** Points of the visit on screen. */
  visitScore: number;
  points: number[];
  visits: number[];
  /** Highest complete visit, null before the first. */
  best: (number | null)[];
  /** Final place from 1 (equal places shared); null for a removed player and in a match ended undecided. */
  places: (number | null)[];
  winners: number[];
}

function play(t: Turns, players: number): State {
  const lives = Array(players).fill(KNOCKOUT_LIVES), points = Array(players).fill(0), visits = Array(players).fill(0);
  const best: (number | null)[] = Array(players).fill(null);
  /** The round each player lost his last life in; those still in stay at Infinity. */
  const outRound: number[] = Array(players).fill(Infinity);
  const goods: boolean[][] = [];
  const fx: Happening[] = [];
  const gone = Array(players).fill(false);
  let round = 0, queue: number[] = [], pos = 0, totals: (number | null)[] = [];
  let over = false, left = 3, visitScore = 0, roundEnd: RoundEnd | null = null;
  /** The finished round the screen keeps until the takeout, while its last visit is still open. */
  let held: Pick<State, 'roundTotals' | 'lowest'> | null = null;

  // A round: everyone still in throws once, starting one place further on each round.
  const newRound = () => {
    queue = rotate(t.order ?? [], round).filter(q => lives[q] > 0 && !gone[q]);
    pos = 0;
    totals = Array(players).fill(null);
  };
  const lowestOf = (xs: (number | null)[]) => {
    const done = xs.filter(x => x !== null);
    return done.length ? Math.min(...done) : null;
  };
  newRound();

  // End of the round: the lowest total loses a life, ties included, unless that would put everyone out.
  // Only the player who just threw (`p`) hears about it; the others heard it when their visit was the lowest.
  const endRound = (vi: number, p: number | null, closed: boolean) => {
    const lowest = lowestOf(totals)!;
    const losers = queue.filter(q => totals[q] === lowest);
    const replayed = losers.length === queue.length && losers.every(q => lives[q] === 1);
    if (!closed) held = { roundTotals: totals, lowest };
    roundEnd = { losers: replayed ? [] : losers, out: [], replayed };
    if (!replayed) {
      for (const q of losers) {
        lives[q]--;
        if (q === p) fx.push({ slot: `V${vi + 1}:life`, fact: { kind: 'game', event: 'lifeLost' } });
        if (lives[q] === 0) {
          roundEnd.out.push(q);
          outRound[q] = round;
          if (q === p) fx.push({ slot: `V${vi + 1}:out`, fact: { kind: 'game', event: 'eliminated' } });
        }
      }
    }
    if (lives.filter((l, q) => l > 0 && !gone[q]).length <= 1) {
      over = true;
      fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });
      return;
    }
    round++;
    newRound();
  };
  // A removed player leaves the round in progress as if he had never been in it (docs/UI.md#wycofanie-gracza).
  const leave = (vi: number) => {
    for (const q of goneAt(t, vi)) {
      gone[q] = true;
      const i = queue.indexOf(q);
      if (i < 0 || over) continue;
      queue.splice(i, 1);
      if (i < pos) pos--;
      totals[q] = null;
      // The last visit may still wait for the takeout: the round result stays on screen till then.
      if (pos > 0 && pos >= queue.length) endRound(vi - 1, null, t.visits[vi - 1]?.closed ?? true);
    }
  };

  for (const [vi, v] of t.visits.entries()) {
    leave(vi);
    let total = 0;
    const w = walk(v, d => {
      if (over) return { good: false, end: true };
      total += value(d);
      return { good: value(d) > 0 };
    });
    goods.push(w.good);
    left = w.dartsLeft;
    visitScore = total;
    if (v.darts.length) roundEnd = null;
    if (!w.complete || over) continue;

    const p = v.player;
    points[p] += total;
    visits[p]++;
    best[p] = Math.max(best[p] ?? 0, total);
    // A visit cut short by its thrower's removal stays out of the round.
    if (cutShort(t, vi)) continue;
    // Lowest so far in the round, ties included, is bad news at once; the first visit of a round has nothing to be below.
    const before = lowestOf(totals);
    if (before !== null && total <= before) fx.push({ slot: `V${vi + 1}:lowest`, fact: { kind: 'game', event: 'lowest' } });
    totals[p] = total;
    fx.push({ slot: `V${vi + 1}:total`, fact: { kind: 'calledTotal', total } });
    if (++pos >= queue.length) endRound(vi, p, v.closed);
  }
  leave(t.visits.length);

  const last = t.visits.at(-1);
  const open = last && !last.closed ? last : null;
  const shown = held && open ? held : { roundTotals: totals, lowest: lowestOf(totals) };
  // Whoever is still in shares the lead; the rest rank by the round they went out in, those out together share a place.
  const places = outRound.map((r, q) => (gone[q] || (t.ended && !over) ? null : 1 + outRound.filter((r2, q2) => !gone[q2] && r2 > r).length));
  return {
    over,
    current: open ? open.player : over ? last!.player : queue[pos],
    dartsLeft: over ? 0 : open ? left : 3,
    goods, fx, lives, out: lives.map(l => l === 0), ...shown, roundEnd,
    visitScore: open || over ? visitScore : 0,
    points, visits, best, places,
    winners: over ? lives.flatMap((l, i) => (l > 0 && !gone[i] ? [i] : [])) : [],
  };
}

export interface KnockoutView extends MiniView {
  lives: number[];
  roundTotals: (number | null)[];
  lowest: number | null;
  roundEnd: RoundEnd | null;
  visitScore: number;
}

/** What the last round did, in words, for the turn card and the hero (docs/GRY.md). */
export function roundEndText(e: RoundEnd, names: string[]): string {
  if (e.replayed) return tl('Round replayed: everyone would be out');
  const list = (xs: number[]) => xs.map(i => names[i]).join(', ');
  const kept = e.losers.filter(q => !e.out.includes(q));
  const parts = [];
  if (kept.length) parts.push(tn(kept.length, '{names} loses a life', '{names} lose a life', { names: list(kept) }));
  if (e.out.length) parts.push(tn(e.out.length, '{names} is out', '{names} are out', { names: list(e.out) }));
  return parts.join(' · ');
}

const hearts = (n: number) => '♡'.repeat(Math.max(0, n));

function view(events: TurnEvent[], players: number, o: KnockoutOptions): KnockoutView {
  const t = replayTurns(events, players, o.bullOff, x => play(x, players));
  const s = play(t, players);
  const f = frame(t, s);
  return {
    ...f,
    winners: s.winners,
    // The score to beat is a tile next to the visit (web/src/screens/MiniBoard.tsx), so the note stays free for the round's end.
    hero: { big: String(s.visitScore), caption: tl('Visit'), note: '' },
    rows: s.lives.map((l, i) => ({
      value: s.roundTotals[i] === null ? '–' : String(s.roundTotals[i]),
      meta: s.out[i] ? tl('Out|elimination') : hearts(l),
      out: s.out[i],
    })),
    result: s.winners.length ? tn(s.lives[s.winners[0]], '{n} life left', '{n} lives left') : '',
    scores: s.lives.map(() => null),
    stats: s.points.map((p, i) => ({ points: p, visits: s.visits[i], ...(s.places[i] !== null && { place: s.places[i] }), ...(s.best[i] !== null && { best: s.best[i] }) })),
    lives: s.lives,
    roundTotals: s.roundTotals,
    lowest: s.lowest,
    roundEnd: s.roundEnd,
    visitScore: s.visitScore,
  };
}

const OPTIONS: OptionDef<KnockoutOptions>[] = [BULL_OFF as OptionDef<KnockoutOptions>];

const DEFAULTS: KnockoutOptions = { bullOff: 'off' };

export const knockout: GameModule<KnockoutOptions, KnockoutView> = {
  id: 'knockout',
  name: 'Knockout',
  blurb: m('Lowest visit each round loses a life. Last one standing wins.'),
  group: 'versus',
  minPlayers: 2,
  defaults: DEFAULTS,
  options: OPTIONS,
  howTo: {
    goal: m('Don’t throw the lowest visit. Last one standing wins.'),
    turn: m('Everyone throws one visit per round. The starter moves on by one each round.'),
    counts: m('The total of your three darts, as in X01. A miss scores 0.'),
    win: m('The lowest visit of the round loses a life, ties included. Three lives each; lose the last and you’re out. If everyone left would go out together, the round doesn’t count.'),
  },
  normalizeOptions: input => normalizeByDefs(OPTIONS, DEFAULTS, input),
  describe: () => `Knockout · ${tn(KNOCKOUT_LIVES, '{n} life', '{n} lives')}`,
  view,
  compact: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players));
    const s = play(t, players);
    return compactTurns(t, s, players, s.winners[0] ?? null);
  },
  happenings: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players));
    return turnHappenings(t, play(t, players));
  },
  isValidEvent: isValidTurnEvent,
};
