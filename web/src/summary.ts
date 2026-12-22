// Match summary figures of the minigames, in the order Result, Efficiency, Best moment, Volume (docs/STATYSTYKI.md, Stats v3). Pure.
import { MARK_ROWS } from '../../games/cricket.ts';
import type { GameId } from '../../games/index.ts';
import type { Row } from './components/Compare.tsx';
import type { Key } from './i18n.ts';
import { getLang, t as tl } from './i18n.ts';

type T = Record<string, number>;
/** A value with its small print, e.g. a percentage and its counts. */
type Val = string | [value: string, sub: string];
/** A row's value from one player's totals; null when the match has no data for it, so the row can go. */
type Def = [label: Key, value: (t: T) => Val | null, better?: 'higher' | 'lower', unless?: string];

const has = (v: number | undefined): v is number => v !== undefined && Number.isFinite(v);
const num = (k: string) => (t: T) => (has(t[k]) ? String(t[k]) : null);
/** A percentage always with its counts: “25%” and “1 / 4”. */
export const rate = (a: number | undefined, b: number | undefined): Val | null =>
  (has(b) && b > 0 ? [`${Math.round(((a ?? 0) / b) * 1000) / 10}%`, `${a ?? 0} / ${b}`] : null);
const ratio = (a: number | undefined, b: number | undefined, digits: number) => (has(a) && has(b) && b > 0 ? (a / b).toFixed(digits) : null);
export const ordinal = (n: number) => (getLang() === 'pl' ? `${n}.` : `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`);

const DARTS: Def = ['Darts', num('darts')];
const HIT_RATE: Def = ['Hit rate', t => rate(t.hits, t.darts), 'higher'];
const PLACE: Def = ['Place', t => (has(t.place) ? ordinal(t.place) : null), 'lower'];
const HIGH_VISIT: Def = ['Highest visit', num('best'), 'higher'];
const HIGH_CHECKOUT: Def = ['Highest checkout', num('best'), 'higher'];
const PER_CHECKOUT: Def = ['Darts per checkout', t => ratio(t.checkoutDarts, t.checkouts, 1), 'lower'];
const AVG_VISIT: Def = ['Average visit', t => ratio(t.points, t.visits, 1), 'higher'];
const band = (label: Key, key: string): Def => [label, t => rate(t[key], t.visits), 'higher'];
/** Bob's 27 rounds: D1–D20, then the bull. */
const bobRound = (n: number) => (n > 20 ? 'Bull' : `D${n}`);

const RACE: Def[] = [
  ['Darts to finish', num('finish'), 'lower'],
  HIT_RATE,
  ['Longest hit streak', num('bestStreak'), 'higher'],
  // Everyone finished: the darts are “Darts to finish” already.
  ['Darts', num('darts'), undefined, 'finish'],
];

const DEFS: Partial<Record<GameId, Def[]>> = {
  '121': [
    ['Highest target', num('target'), 'higher'],
    ['Attempts won', t => rate(t.checkouts, t.attempts), 'higher'],
    // Co-op, a player's share: the checkouts they closed themselves.
    ['Checkouts', num('ownCheckouts'), 'higher'],
    PER_CHECKOUT,
    HIGH_CHECKOUT,
    DARTS,
  ],
  catch40: [
    ['Points', num('points'), 'higher'],
    ['Points per target', t => ratio(t.points, t.attempts, 2), 'higher'],
    ['Checkout %', t => rate(t.checkouts, t.attempts), 'higher'],
    PER_CHECKOUT,
    HIGH_CHECKOUT,
    ['3-point targets', num('threes'), 'higher'],
    DARTS,
  ],
  randomco: [
    ['Checkouts', t => num('checkouts')(t) ?? num('ownCheckouts')(t), 'higher'],
    PER_CHECKOUT,
    ['First visit', t => (has(t.firstVisit) ? rate(t.firstVisit, t.checkouts) : null), 'higher'],
    HIGH_CHECKOUT,
    DARTS,
  ],
  atc: RACE,
  fullboard: RACE,
  shanghai: [['Points', num('points'), 'higher'], HIT_RATE, ['Shanghais', num('shanghais'), 'higher'], ['Best round', num('bestRound'), 'higher'], DARTS],
  cricket: [
    ['Points', num('points'), 'higher'],
    ['Sectors closed', num('closed'), 'higher'],
    ['MPR', t => ratio((t.marks ?? 0) * 3, t.darts, 2), 'higher'],
    ['Best visit (marks)', num('bestVisit'), 'higher'],
    // Visits by marks and White Horses, zeros included (docs/STATYSTYKI.md#cricket-tury-według-marks-i-white-horse).
    ...MARK_ROWS.map(([label, key]): Def => [label, num(key), 'higher']),
    ['White Horse', num('whiteHorses'), 'higher'],
    DARTS,
  ],
  bobs27: [
    ['Score', num('points'), 'higher'],
    ['Finish', t => (t.completed ? tl('Completed') : t.outAt ? tl('Out at {round}', { round: bobRound(t.outAt) }) : null)],
    HIT_RATE,
    ['Longest streak (rounds)', num('bestStreak'), 'higher'],
    DARTS,
  ],
  killer: [PLACE, ['Hit rate as killer', t => rate((t.taken ?? 0) - (t.extra ?? 0), t.shots), 'higher'], ['Lives taken', num('taken'), 'higher'], DARTS],
  knockout: [PLACE, AVG_VISIT, HIGH_VISIT, ['Visits', num('visits')]],
  hol: [PLACE, ['Visits survived', t => rate(t.survived, t.visits), 'higher'], HIGH_VISIT, ['Visits', num('visits')]],
  gotcha: [PLACE, AVG_VISIT, ['Gotchas', num('gotchas'), 'higher'], HIGH_VISIT, DARTS],
  tictactoe: [PLACE, ['Squares taken', num('squares'), 'higher'], ['Squares stolen', num('steals'), 'higher'], DARTS],
  snakes: [PLACE, ['Ladders', num('ladders'), 'higher'], ['Snakes', num('snakes'), 'lower'], DARTS],
  glass: [PLACE, ['Overflows', num('overflows'), 'lower'], DARTS],
  closest: [PLACE, ['Best dart (mm)', num('minMm'), 'lower'], DARTS],
  halveit: [PLACE, ['Halved|stat', num('halved'), 'lower'], DARTS],
  survivor: [PLACE, ['Points taken', num('taken'), 'higher'], DARTS],
  football: [
    ['Goals', num('goals'), 'higher'],
    ['Darts per goal', t => ratio(t.darts, t.goals, 1), 'lower'],
    ['Fastest goal (darts)', num('minGoalDarts'), 'lower'],
    DARTS,
  ],
  bullseye: [['Points', num('points'), 'higher'], ['Bull hit rate', t => rate(t.bulls, t.darts), 'higher'], ['Best visit', num('bestVisit'), 'higher'], DARTS],
  freethrow: [
    ['Average', t => ratio((t.points ?? 0) * 3, t.darts, 1), 'higher'],
    band('60+', 'v60'),
    band('80+', 'v80'),
    band('100+', 'v100'),
    HIGH_VISIT,
    DARTS,
  ],
  hare: [
    ['Role', t => (has(t.hare) ? (t.hare ? tl('Hare') : tl('Hound')) : null)],
    HIT_RATE,
    ['Closest gap', num('minGap')],
    ['Final gap', num('endGap')],
    DARTS,
  ],
};

/** `blank` players, as in the rows' columns, have no data: “–” and no bar (a guest in X01 from history, whose darts are not saved). */
export function blankColumns(rows: Row[], blank: boolean[]): Row[] {
  return rows.map(r => ({
    ...r,
    values: r.values.map((v, i) => (blank[i] ? '–' : v)),
    ...(r.nums ? { nums: r.nums.map((v, i) => (blank[i] ? null : v)) } : {}),
    ...(r.subs ? { subs: r.subs.map((v, i) => (blank[i] ? null : v)) } : {}),
  }));
}

/** The keys a row reads from a player's totals. */
function reads(value: Def[1]): string[] {
  const seen = new Set<string>();
  value(new Proxy({}, { get: (_, k) => (typeof k === 'string' && seen.add(k), undefined) }));
  return [...seen];
}

/**
 * One row per figure, a value per player; a row nobody has data for is left out, a player without it shows “–”.
 * `missing`: keys an older match from history was saved without (docs/STATYSTYKI.md#szczegóły-meczu-z-historii); a row on
 * them stays, all “–”, so the gap shows.
 */
export function summaryRows(game: GameId, totals: T[], missing: readonly string[] = []): Row[] {
  return (DEFS[game] ?? []).flatMap(([label, value, better, unless]) => {
    const all = totals.map(value);
    const gap = missing.length > 0 && reads(value).some(k => missing.includes(k));
    if ((all.every(v => v === null) && !gap) || (unless && totals.every(t => has(t[unless])))) return [];
    const vals = all.map(v => (Array.isArray(v) ? v[0] : v));
    const subs = all.map(v => (Array.isArray(v) ? v[1] : null));
    const nums = vals.map(v => (v !== null && Number.isFinite(parseFloat(v)) ? parseFloat(v) : null));
    return [{ label, values: vals.map(v => v ?? '–'), ...(subs.some(Boolean) ? { subs } : {}), ...(better ? { nums, better } : {}) }];
  });
}
