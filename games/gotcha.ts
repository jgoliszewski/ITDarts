// Gotcha: race to an exact score; landing on a rival's score sends them back to zero (docs/GRY.md). Pure, no I/O.
import type { Change, Happening } from './effects.ts';
import { value } from './darts.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns } from './turns.ts';
import { m, t as tl, tn } from './i18n.ts';
import { BULL_OFF, compactTurns, dartSlot, frame, isGone, isGoneAtDart, isValidTurnEvent, nextUp, normalizeByDefs, replayTurns, rotate, turnHappenings, walk } from './turns.ts';

export interface GotchaOptions {
  target: 101 | 201 | 301;
  firstTo: number;
  bullOff: BullOff;
}

interface State extends Turn {
  totals: number[];
  gotchas: number[];
  /** Players sent to zero by the last visit. */
  zeroed: number[];
  /** Points of the visit on screen, 0 before its first dart or after a bust. */
  visitScore: number;
  winners: number[];
  points: number[];
  /** Per player: visit points summed (a bust scores 0), finished visits, highest visit (null before the first) and darts thrown. */
  visitPoints: number[];
  visitCount: number[];
  best: (number | null)[];
  darts: number[];
  /** Final place from 1 by games won (equal places shared); null for a removed player and in a match ended undecided. */
  places: (number | null)[];
  game: number;
  /** The finished visit on screen won a game (not the match); the game's scores stay until the takeout. */
  gameWon: boolean;
}

function play(t: Turns, players: number, o: GotchaOptions): State {
  const totals = Array(players).fill(0), gotchas = Array(players).fill(0);
  const goods: boolean[][] = [];
  const fx: Happening[] = [];
  const points = Array(players).fill(0);
  const visitPoints = Array(players).fill(0), visitCount = Array(players).fill(0), darts = Array(players).fill(0);
  const best: (number | null)[] = Array(players).fill(null);
  let over = false, winner: number | null = null, left = 3, zeroed: number[] = [], visitScore = 0;
  let game = 0, gameEnd = -1;
  /** The finished game's scores, shown while its winning visit is still open. */
  let held: number[] = [];

  for (const [vi, v] of t.visits.entries()) {
    const p = v.player, start = totals[p];
    let bust = false, won = false;
    const sent: number[] = [];
    const w = walk(v, (d, i) => {
      if (over) return { good: false, end: true };
      const sum = totals[p] + value(d);
      if (sum > o.target) {
        bust = true;
        return { good: false, end: true };
      }
      totals[p] = sum;
      won = sum === o.target;
      // Checked after every dart: a rival on the new score goes back to zero at once, and a later bust does not bring them back.
      // Players removed before this dart, also in the middle of this visit, are left alone.
      const hit = value(d) === 0 ? [] : totals.flatMap((x, q) => (q !== p && x === sum && !isGoneAtDart(t, q, vi, i) ? [q] : []));
      if (hit.length) {
        for (const q of hit) totals[q] = 0;
        sent.push(...hit);
        gotchas[p] += hit.length;
        fx.push({ slot: dartSlot(vi, i, 'gotcha'), fact: { kind: 'game', event: 'gotcha' } });
      }
      // As in X01: the score left after a dart that scored, not the one that wins.
      if (value(d) > 0 && !won) fx.push({ slot: dartSlot(vi, i, 'left'), fact: { kind: 'left', score: o.target - sum } });
      return { good: true, end: won };
    });
    if (bust) totals[p] = start;
    goods.push(w.good);
    left = w.dartsLeft;
    zeroed = sent;
    visitScore = bust ? 0 : totals[p] - start;
    darts[p] += w.used;
    if (!w.complete || over) continue;
    visitPoints[p] += visitScore;
    visitCount[p]++;
    best[p] = Math.max(best[p] ?? 0, visitScore);

    const V = `V${vi + 1}`;
    if (bust) fx.push({ slot: `${V}:bust`, fact: { kind: 'bust' } });
    else {
      // The same fact as an X01 visit without a bust; the darts that went in, not the bust dart or the misses filled in by Next player.
      const thrown = v.darts.slice(0, Math.min(w.used, v.darts.length - v.filled)).map(r => r.dart);
      fx.push({ slot: `${V}:total`, fact: { kind: 'visit', total: totals[p] - start, darts: thrown, checkout: won } });
    }
    if (won) {
      points[p]++;
      fx.push({ slot: `G${game + 1}:won`, fact: { kind: 'checkout' } });
      if (points[p] >= o.firstTo) {
        over = true;
        winner = p;
        continue;
      }
      // Next game: everyone back to zero, the starter moves on one place in the playing order.
      held = [...totals];
      totals.fill(0);
      game++;
      gameEnd = vi;
      fx.push({ slot: `G${game + 1}:start`, fact: { kind: 'legStart' } });
      continue;
    }
  }
  if (over) fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });

  const last = t.visits.at(-1);
  const open = last && !last.closed ? last : null;
  const gameEnded = gameEnd >= 0 && gameEnd === t.visits.length - 1;
  const starter = gameEnded ? rotate(t.order!, game).find(q => !isGone(t, q)) : undefined;
  const current = open ? open.player : over ? last!.player : starter ?? nextUp(t);
  const gameWon = gameEnded && !!open;
  // `zeroed` is the last visit's, also after its Takeout, until the next visit's first dart: a visit cut short by Next player
  // is only decided then. The visit's points stay on screen only while the visit does.
  const shown = !!last && (!last.closed || over);
  const places = points.map((x, q) => (isGone(t, q) || (t.ended && !over) ? null : 1 + points.filter((y, r) => !isGone(t, r) && y > x).length));
  return { over, current, dartsLeft: over ? 0 : open ? left : 3, goods, fx, totals: gameWon ? held : totals, gotchas, zeroed, visitScore: shown ? visitScore : 0, winners: winner === null ? [] : [winner], points, visitPoints, visitCount, best, darts, places, game, gameWon };
}

export interface GotchaView extends MiniView {
  target: number;
  totals: number[];
  /** Players sent to zero by the last visit, kept until the next visit's first dart. */
  zeroed: number[];
  visitScore: number;
  points: number[];
  game: number;
}

function view(events: TurnEvent[], players: number, o: GotchaOptions): GotchaView {
  const t = replayTurns(events, players, o.bullOff, x => play(x, players, o));
  const s = play(t, players, o);
  const f = frame(t, s);
  const left = (i: number) => o.target - s.totals[i];
  const multi = o.firstTo > 1;
  return {
    ...f,
    visit: { ...f.visit, verdict: f.visit.verdict ?? (s.gameWon ? { text: tl('Game won'), tone: 'good' } : null) },
    winners: s.winners,
    hero: { big: String(s.totals[f.current]), caption: tl('Score'), note: `${multi ? `${tl('Game {n}', { n: s.gameWon ? s.game : s.game + 1 })} · ` : ''}${tl('Left {n}', { n: left(f.current) })}` },
    rows: s.totals.map((x, i) => ({ value: String(x), meta: `${tl('Left {n}', { n: left(i) })}${multi ? ` · ${tn(s.points[i], '{n} point', '{n} points')}` : ''}`, out: false })),
    result: !s.over ? '' : multi ? tl('Points {scores}', { scores: [...s.points].sort((a, b) => b - a).join('–') }) : tl('Hit {target} exactly', { target: o.target }),
    scores: s.totals.map(() => null),
    stats: s.gotchas.map((g, i) => ({ gotchas: g, ...(s.places[i] !== null && { place: s.places[i] }), points: s.visitPoints[i], visits: s.visitCount[i], ...(s.best[i] !== null && { best: s.best[i] }), darts: s.darts[i] })),
    target: o.target,
    totals: s.totals,
    zeroed: s.zeroed,
    visitScore: s.visitScore,
    points: s.points,
    game: s.game + 1,
  };
}

/** The caller in Gotcha and Knockout: the visit's score as in X01, busted, and nothing else (no “you require”, no game shot). Gotcha reports `visit`, Knockout `calledTotal`. */
export const callerLinesGotcha = (cs: Change[]): string[] =>
  cs.flatMap(({ fact, before }) => {
    if (fact.kind === 'legStart' && !before) return ['gameon'];
    if (fact.kind === 'calledTotal' || fact.kind === 'visit') return [fact.total > 0 ? String(fact.total) : 'busted'];
    return fact.kind === 'bust' ? ['busted'] : [];
  });

const OPTIONS: OptionDef<GotchaOptions>[] = [
  {
    key: 'target',
    label: m('Target'),
    info: m('The exact score to reach, counting up from 0. No double needed; going over is a bust.'),
    choices: [[101, '101'], [201, '201'], [301, '301']],
  },
  {
    key: 'firstTo',
    label: m('First to'),
    info: m('Games to win the match. Each game starts again from 0 with the same target.'),
    choices: [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']],
  },
  BULL_OFF as OptionDef<GotchaOptions>,
];

const DEFAULTS: GotchaOptions = { target: 201, firstTo: 1, bullOff: 'off' };

export const gotcha: GameModule<GotchaOptions, GotchaView> = {
  id: 'gotcha',
  name: 'Gotcha',
  blurb: m('Race to an exact score. Match a rival to send them back to zero.'),
  group: 'versus',
  minPlayers: 2,
  defaults: DEFAULTS,
  options: OPTIONS,
  howTo: {
    goal: m('Be the first to reach the target score exactly, counting up from 0.'),
    turn: m('Three darts per visit. Your points add to your score.'),
    counts: m('Every dart counts at face value; no double is needed. Going over the target is a bust: your score goes back to where the visit started and the visit ends.'),
    win: m('Hit the target exactly and you win the game at once, even in the middle of a visit; first to the set number of games wins the match. Gotcha: if your visit ends on the same score as a rival, that rival goes back to 0. A bust or a visit that scores nothing zeroes nobody.'),
  },
  points: { of: v => v.points, show: o => o.firstTo > 1 },
  normalizeOptions: input => normalizeByDefs(OPTIONS, DEFAULTS, input),
  describe: o => `Gotcha · ${o.target}${o.firstTo > 1 ? ` · ${tl('First to {n}', { n: o.firstTo })}` : ''}`,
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
