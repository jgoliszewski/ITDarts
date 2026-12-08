// Tournament logic (docs/TURNIEJE.md, ADR 0007): the bracket or the table is never stored, it is counted from the
// entrants and the results of finished matches. Pure, no I/O. Entrants are told apart by their `seed` (1..n).
import { t } from './i18n.ts';

export type Format = 'cup' | 'league';
/** `withdrawnAt`: when the entrant withdrew; decides a match of two withdrawn entrants. */
export interface Entrant { seed: number; withdrawn: boolean; withdrawnAt?: number | null }
/** The result of a match with status finished (matches ended early are left out by the hub). */
export interface Result { slot: string; winner: number; loser: number; winnerLegs: number; loserLegs: number }
export type MatchState = 'waiting' | 'ready' | 'played' | 'walkover' | 'bye';
export interface TMatch {
  slot: string;
  /** Cup: 1..rounds; League: 1. */
  round: number;
  /** A seed, or null when not known yet (waits for a winner) or the place is empty. */
  a: number | null;
  b: number | null;
  state: MatchState;
  winner: number | null;
  /** Legs of side a and b; null without a played match (a walkover and a bye too). */
  legs: [number, number] | null;
  final: boolean;
}
export interface Standing { seed: number; place: number; played: number; won: number; lost: number; legsFor: number; legsAgainst: number; withdrawn: boolean }
export interface TournamentView {
  format: Format;
  /** Cup: number of rounds; League: 1. */
  rounds: number;
  /** Cup: round after round, each from the top of the bracket; League: all pairs. */
  matches: TMatch[];
  /** League only (Cup: []), sorted, a shared place on a tie (1, 2, 2, 4). */
  table: Standing[];
  /** Every match is decided (played, walkover or bye). */
  done: boolean;
  /** Winners once decided: one seed or several for "Shared"; null while unknown. */
  winners: number[] | null;
  /** League after the last match: seeds tied for 1st place that the tie-breaks do not separate and the Pilot did not settle; else null. */
  tie: number[] | null;
  /** Groups of seeds [[1st], [2nd], [3rd]] once `winners` is set; the Cup's 3rd place is both semi-final losers. */
  podium: number[][];
}

export const LIMITS: Record<Format, { min: number; max: number }> = { cup: { min: 3, max: 32 }, league: { min: 3, max: 8 } };

/** Seeds in round 1 of a bracket of `size` (a power of 2): every pair of neighbours is a match, 1 and 2 on opposite halves. */
export function bracketOrder(size: number): number[] {
  let order = [1];
  for (let n = 2; n <= size; n *= 2) order = order.flatMap((s) => [s, n + 1 - s]);
  return order;
}

const UNKNOWN = null;
const EMPTY = 0;
/** A side of a match while counting: a seed, EMPTY (nobody comes) or UNKNOWN (waits for a winner). */
type Side = number | typeof UNKNOWN;

const resolved = (s: MatchState) => s === 'played' || s === 'walkover' || s === 'bye';

function decide(slot: string, round: number, final: boolean, a: Side, b: Side, results: Result[], withdrawn: Map<number, number>): TMatch {
  const m: TMatch = { slot, round, a: a || null, b: b || null, state: 'waiting', winner: null, legs: null, final };
  if (a === UNKNOWN || b === UNKNOWN) return m;
  if (a === EMPTY || b === EMPTY) {
    // An empty place: a bye in round 1, a walkover later (the opponent got there, nobody to play).
    const other = a === EMPTY ? b : a;
    m.state = round === 1 ? 'bye' : 'walkover';
    m.winner = other === EMPTY ? null : other;
    return m;
  }
  const r = results.find((x) => x.slot === slot && x.winner !== x.loser && ((x.winner === a && x.loser === b) || (x.winner === b && x.loser === a)));
  if (r) {
    m.state = 'played';
    m.winner = r.winner;
    m.legs = r.winner === a ? [r.winnerLegs, r.loserLegs] : [r.loserLegs, r.winnerLegs];
  } else if (withdrawn.has(a) || withdrawn.has(b)) {
    m.state = 'walkover';
    // Both withdrew: the one who left later was still in when the other left, so that walkover stays theirs.
    const wa = withdrawn.get(a), wb = withdrawn.get(b);
    m.winner = wa === undefined ? a : wb === undefined ? b : wa > wb ? a : wb > wa ? b : null;
  } else m.state = 'ready';
  return m;
}

function cup(entrants: Entrant[], results: Result[], withdrawn: Map<number, number>) {
  const n = entrants.length;
  let size = 2;
  while (size < n) size *= 2;
  const rounds = Math.log2(size);
  const order = bracketOrder(size);
  const matches: TMatch[] = [];
  let prev: TMatch[] = [];
  for (let r = 1; r <= rounds; r++) {
    const cur: TMatch[] = [];
    for (let i = 1; i <= size / 2 ** r; i++) {
      let a: Side, b: Side;
      if (r === 1) {
        const sa = order[2 * i - 2], sb = order[2 * i - 1];
        a = sa > n ? EMPTY : sa;
        b = sb > n ? EMPTY : sb;
      } else {
        // The winner of R{r-1}M{j} goes to R{r}M{ceil(j/2)}: a for odd j, b for even j.
        const side = (j: number): Side => {
          const p = prev[j - 1];
          return !resolved(p.state) ? UNKNOWN : p.winner ?? EMPTY;
        };
        a = side(2 * i - 1);
        b = side(2 * i);
      }
      cur.push(decide(`R${r}M${i}`, r, r === rounds, a, b, results, withdrawn));
    }
    matches.push(...cur);
    prev = cur;
  }
  const fin = matches[matches.length - 1];
  const winners = resolved(fin.state) ? (fin.winner === null ? [] : [fin.winner]) : null;
  const podium: number[][] = [];
  if (winners && winners.length) {
    const lost = (m: TMatch) => (m.winner !== null && m.a !== null && m.b !== null ? [m.a === m.winner ? m.b : m.a] : []);
    podium.push(winners, lost(fin), matches.filter((m) => m.round === rounds - 1).flatMap(lost));
  }
  return { rounds, matches, winners, podium };
}

function league(entrants: Entrant[], results: Result[], withdrawn: Map<number, number>) {
  const n = entrants.length;
  const matches: TMatch[] = [];
  for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) matches.push(decide(`${a}-${b}`, 1, false, a, b, results, withdrawn));
  const rows = new Map<number, Standing>(entrants.map((e) => [e.seed, { seed: e.seed, place: 0, played: 0, won: 0, lost: 0, legsFor: 0, legsAgainst: 0, withdrawn: e.withdrawn }]));
  for (const m of matches) {
    if (m.winner === null || m.a === null || m.b === null) continue;
    const w = rows.get(m.winner)!, l = rows.get(m.winner === m.a ? m.b : m.a)!;
    w.played++; w.won++; l.played++; l.lost++;
    if (m.legs) {
      const [la, lb] = m.legs;
      const [lw, ll] = m.winner === m.a ? [la, lb] : [lb, la];
      w.legsFor += lw; w.legsAgainst += ll; l.legsFor += ll; l.legsAgainst += lw;
    }
  }
  const diff = (s: Standing) => s.legsFor - s.legsAgainst;
  const sorted = [...rows.values()].sort((x, y) => y.won - x.won || diff(y) - diff(x) || x.seed - y.seed);
  const table: Standing[] = [];
  for (let i = 0; i < sorted.length;) {
    let j = i + 1;
    while (j < sorted.length && sorted[j].won === sorted[i].won && diff(sorted[j]) === diff(sorted[i])) j++;
    const group = sorted.slice(i, j);
    // Head to head only splits exactly two players level on wins and leg difference.
    const h2h = group.length === 2 ? matches.find((m) => m.slot === `${Math.min(group[0].seed, group[1].seed)}-${Math.max(group[0].seed, group[1].seed)}`)?.winner : null;
    if (h2h != null) {
      const [w, l] = group[0].seed === h2h ? group : [group[1], group[0]];
      table.push({ ...w, place: i + 1 }, { ...l, place: i + 2 });
    } else table.push(...group.map((s) => ({ ...s, place: i + 1 })));
    i = j;
  }
  return { matches, table };
}

/** `pick`: the Pilot's call on a tie for 1st place in a League (one seed or all the tied = Shared); null/undefined = none. */
export function tournamentView(format: Format, entrants: Entrant[], results: Result[], pick?: number[] | null): TournamentView {
  const withdrawn = new Map(entrants.filter((e) => e.withdrawn).map((e) => [e.seed, e.withdrawnAt ?? 0]));
  if (format === 'cup') {
    const c = cup(entrants, results, withdrawn);
    return { format, rounds: c.rounds, matches: c.matches, table: [], done: c.winners !== null, winners: c.winners, tie: null, podium: c.podium };
  }
  const { matches, table } = league(entrants, results, withdrawn);
  const done = matches.every((m) => resolved(m.state));
  let winners: number[] | null = null;
  let tie: number[] | null = null;
  if (done && table.length) {
    const top = table.filter((s) => s.place === 1).map((s) => s.seed);
    if (top.length === 1) winners = top;
    else if (pick && pick.length && pick.every((s) => top.includes(s))) winners = pick;
    else tie = top;
  }
  const podium: number[][] = [];
  if (winners) {
    podium.push(winners);
    const rest = table.filter((s) => !winners!.includes(s.seed));
    const places = [...new Set(rest.map((s) => s.place))];
    for (const p of places.slice(0, 2)) podium.push(rest.filter((s) => s.place === p).map((s) => s.seed));
    while (podium.length < 3) podium.push([]);
  }
  return { format, rounds: 1, matches, table, done, winners, tie, podium };
}

/** Matches ready to play, in the order of `matches`. */
export const readyMatches = (v: TournamentView): TMatch[] => v.matches.filter((m) => m.state === 'ready');

/** Name of a Cup round for the UI. */
export function roundName(round: number, rounds: number): string {
  const left = rounds - round;
  return left === 0 ? t('Final') : left === 1 ? t('Semi-final') : left === 2 ? t('Quarter-final') : t('Round {n}', { n: round });
}

/** A line for the result card after the match `slot` (`v` already counted with that result); `names[seed - 1]`. */
export function advanceNote(v: TournamentView, slot: string, names: string[]): string | null {
  const m = v.matches.find((x) => x.slot === slot);
  if (!m || m.state !== 'played' || m.winner === null) return null;
  const name = names[m.winner - 1] ?? String(m.winner);
  // Not only the final: a semi-final decides it too when the other finalist withdrew.
  if (v.winners?.includes(m.winner)) return t('{name} wins the tournament', { name });
  if (v.format === 'cup') return m.final ? null : t('{name} → {round}', { name, round: roundName(m.round + 1, v.rounds) });
  const row = v.table.find((s) => s.seed === m.winner);
  return row ? t('{name} · place {n}', { name, n: row.place }) : null;
}
