// What /stats shows and how: the figures of each game, which direction is better, and the change against the previous Okno. Pure.
import { MARK_ROWS } from '../../games/cricket.ts';
import type { GameId } from '../../games/index.ts';
import type { BestLegAt, X01Stats } from '../../games/x01/stats.ts';
import type { Key } from '../../games/i18n.ts';
import { m, t, tn } from './i18n.ts';
import type { GameStatsResponse, GameTotals, GameWindow, PlayerStatsResponse, StatsWindow } from '../../server/protocol.ts';

export type Better = 'higher' | 'lower';

/** `part` as a percentage of `whole`, one decimal; null without a whole. */
export const percent = (part: number | undefined, whole: number | undefined): number | null =>
  whole ? Math.round(((part ?? 0) / whole) * 1000) / 10 : null;

/** The average of a total over matches, one decimal; null without matches. */
export const perMatch = (total: number | undefined, matches: number): number | null =>
  matches > 0 ? Math.round(((total ?? 0) / matches) * 10) / 10 : null;

export const fmtPct = (n: number | null) => (n === null ? '–' : `${n}%`);
export const fmtFixed = (digits: number) => (n: number | null) => (n === null ? '–' : n.toFixed(digits));

export interface Delta {
  /** “▲ 2.4”, “▼ 1.3”, “= 0.0”; a percentage moves in points: “▲ 2.4 pp”. */
  text: string;
  tone: 'good' | 'bad' | 'flat';
}

/** The change from `prev` to `cur`; green when it moved the better way. Null when either side is missing. */
export function delta(cur: number | null | undefined, prev: number | null | undefined, better: Better, digits = 1, unit = ''): Delta | null {
  if (cur == null || prev == null) return null;
  const scale = 10 ** digits;
  const d = Math.round((cur - prev) * scale) / scale;
  const u = unit ? ` ${unit}` : '';
  if (d === 0) return { text: `= ${(0).toFixed(digits)}${u}`, tone: 'flat' };
  const good = better === 'higher' ? d > 0 : d < 0;
  return { text: `${d > 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(digits)}${u}`, tone: good ? 'good' : 'bad' };
}

// ---------- Okna ----------

/** Why a headline has no change: All time has nothing before it; otherwise the previous Okno was too thin (docs/STATYSTYKI.md, Progres). */
export const noTrendNote = (w: StatsWindow, unit: 'legs' | 'matches' = 'legs'): string =>
  w === 'all' ? t('No trend for All time') : unit === 'legs' ? t('No trend · fewer than 3 legs before') : t('No trend · fewer than 3 matches before');

/** “the last 30 days”: the Okno in a sentence; leg Okna and All time have no end before which nothing was played. */
export const windowPhrase = (w: StatsWindow): string | null =>
  ({ '7d': t('the last 7 days'), '30d': t('the last 30 days'), '90d': t('the last 3 months'), '365d': t('the last year') } as Partial<Record<StatsWindow, string>>)[w] ?? null;

/** The Okna in picker order; `SHOWN` always, the rest under More (docs/STATYSTYKI.md, Okna). */
export const WINDOWS: StatsWindow[] = ['7d', '30d', '90d', '365d', 'all', 'l10', 'l100'];
const SHOWN: StatsWindow[] = ['30d', '90d', 'all', 'l10'];

/** The Okna the picker shows: the four everyday ones, all of them once More is open or the current one is hidden. */
export const windowsShown = (more: boolean, current: StatsWindow): StatsWindow[] =>
  more || !SHOWN.includes(current) ? WINDOWS : SHOWN;

/** “30D”, “All”, “Last 10 legs”; minigames count matches where X01 counts legs. */
export function windowLabel(w: StatsWindow, unit: 'legs' | 'matches' = 'legs'): string {
  const legs = unit === 'legs';
  return { '7d': t('7D'), '30d': t('30D'), '90d': t('3M'), '365d': t('1Y'), all: t('All'),
    l10: legs ? t('Last 10 legs') : t('Last 10 matches'), l100: legs ? t('Last 100 legs') : t('Last 100 matches') }[w];
}

/** “vs previous 30 days”; minigames count matches where X01 counts legs. */
export function previousLabel(w: StatsWindow, unit: 'legs' | 'matches' = 'legs'): string {
  const legs = unit === 'legs';
  return {
    '7d': t('vs previous 7 days'), '30d': t('vs previous 30 days'), '90d': t('vs previous 90 days'), '365d': t('vs previous 365 days'),
    l10: legs ? t('vs previous 10 legs') : t('vs previous 10 matches'), l100: legs ? t('vs previous 100 legs') : t('vs previous 100 matches'),
  }[w as '7d'] ?? '';
}

// ---------- X01 ----------

/** Share of visits in a band (60+, 80+ or 100+), as a percentage. */
export const visitShare = (count: number, x: Pick<X01Stats, 'visits'>) => percent(count, x.visits);

/**
 * Best leg of the start score the two players played most between them (a tie: the higher one), and each player's row there.
 * Null when nobody has played a leg.
 */
export function sharedBestLeg(xs: Pick<X01Stats, 'bestLegs'>[]): { startScore: number; best: (number | null)[] } | null {
  const legs = new Map<number, number>();
  for (const x of xs) for (const b of x.bestLegs) legs.set(b.startScore, (legs.get(b.startScore) ?? 0) + b.legs);
  const top = [...legs].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
  if (!top) return null;
  const at = (x: { bestLegs: BestLegAt[] }) => x.bestLegs.find(b => b.startScore === top[0])?.best ?? null;
  return { startScore: top[0], best: xs.map(at) };
}

/** One X01 figure: its label, value, format and which way is better. Arrows and Compare both read this. */
export interface X01Metric {
  label: string;
  better: Better;
  value: (x: X01Stats) => number | null;
  fmt: (n: number | null) => string;
  /** The number without its unit, for a tile that prints the unit elsewhere (the profile's Checkout %). */
  plain?: (n: number | null) => string;
}

const fmtInt = (n: number | null) => (n === null ? '–' : String(n));

export const X01_METRICS = {
  avg: { label: m('Average'), better: 'higher', value: x => x.avg, fmt: fmtFixed(1) },
  first9: { label: m('First 9'), better: 'higher', value: x => x.first9, fmt: fmtFixed(1) },
  // Always one decimal (8.0, not 8): `fmt` for Compare and the summary, `plain` (no %) for the profile tile.
  checkoutPct: { label: m('Checkout %'), better: 'higher', value: x => x.checkoutPct, fmt: n => (n === null ? '–' : `${n.toFixed(1)}%`), plain: fmtFixed(1) },
  bustRate: { label: m('Bust rate'), better: 'lower', value: x => x.bustRate, fmt: fmtPct },
  highestVisit: { label: m('Highest visit'), better: 'higher', value: x => x.highestVisit, fmt: fmtInt },
  highestCheckout: { label: m('Highest checkout'), better: 'higher', value: x => x.highestCheckout, fmt: fmtInt },
  bestLeg: { label: m('Best leg'), better: 'lower', value: x => x.bestLeg, fmt: fmtInt },
} satisfies Record<string, X01Metric>;

/** 60+, 80+ and 100+: more is better, whether shown as counts (one match) or as a share of visits. */
export const X01_BANDS: { label: Key; key: 'c60' | 'c80' | 'c100' }[] = [
  { label: m('60+'), key: 'c60' }, { label: m('80+'), key: 'c80' }, { label: m('100+'), key: 'c100' },
];
export const BAND_BETTER: Better = 'higher';

/** The arrow of an X01 figure against the previous Okno; its colour follows the figure's direction. */
export function x01Delta(key: 'avg' | 'first9' | 'checkoutPct', x: X01Stats, prev: PlayerStatsResponse['previous']): Delta | null {
  return delta(X01_METRICS[key].value(x), prev?.[key], X01_METRICS[key].better, 1, key === 'checkoutPct' ? 'pp' : '');
}

export const doubleName = (double: number) => (double === 25 ? 'Bull' : `D${double}`); // darts jargon, stays English

// ---------- minigames ----------

type T = Record<string, number>;

/** One figure of a minigame, from the totals of its matches and the number of those matches. */
export interface Metric {
  label: Key;
  /** Which way is better; none for plain counts. */
  better?: Better;
  value: (totals: T, matches: number) => number | null;
  fmt: (n: number | null) => string;
  /** Small print under the value. */
  sub?: (totals: T, matches: number) => string | undefined;
  /** The game's headline: the big tile with the arrow. */
  main?: boolean;
  /** Decimals of the arrow's difference. */
  digits?: number;
  /** Average over matches: Compare says “/ match”. */
  perMatch?: boolean;
  /** Counted only from the matches whose stats hold this key (`having`): a match without it has no data, not zero. */
  since?: string;
  /** A figure of the whole attempt: co-op matches do not have it, and Compare drops it unless both players do. */
  solo?: boolean;
  /** Shown in the profile as a row of its own table, not as a tile; Compare keeps it as a row. */
  table?: boolean;
}

const f1 = fmtFixed(1);
const fmtCount = (n: number | null) => (n === null ? '–' : String(n));
const round1 = (n: number) => Math.round(n * 10) / 10;
/** Darts that took a life: one can take up to three (`extra`; matches from before Target Any have none). */
const killerHits = (v: T) => (v.taken ?? 0) - (v.extra ?? 0);
/** “3 / 12 darts”: hits of the darts thrown. */
export const dartsOf = (v: T) => tn(v.darts ?? 0, '{hits} / {n} dart', '{hits} / {n} darts', { hits: v.hits ?? 0 });
/** “from 2 of 3 matches”: a figure counted from fewer matches than the Okno has. */
const fromMatches = (c: number, n: number) => tn(n, 'from {c} of {n} match', 'from {c} of {n} matches', { c });

/** A counter shown as its average per match, the total in small print. */
const counter = (label: Key, key: string, main = false): Metric => ({
  label, better: 'higher', main, perMatch: true, fmt: f1, since: key,
  value: (v, n) => perMatch(v[key], n),
  sub: v => t('{n} in total', { n: v[key] ?? 0 }),
});

const hitRate = (main = true): Metric => ({
  label: m('Hit rate'), better: 'higher', main, fmt: fmtPct,
  value: v => percent(v.hits, v.darts),
  sub: dartsOf,
});

/** A counter as its sum over the Okno (Hare and Hounds wins by role: an average per match would read as a share). */
const total = (label: Key, key: string): Metric => ({ label, fmt: fmtCount, value: v => v[key] ?? 0 });

/** The rows of the profile's Cricket table: visits by marks, then White Horses. */
const CRICKET_TABLE: readonly (readonly [Key, string])[] = [...MARK_ROWS, [m('White Horse'), 'whiteHorses']];

/** A counter of the profile's Cricket table, as its sum over the Okno; only from the matches that hold the key. */
const inTable = (label: Key, key: string): Metric => ({ label, better: 'higher', since: key, fmt: fmtCount, value: v => v[key] ?? 0, table: true });

/** The best of the Okno: the engines keep it under a `best…` or `min…` key, the server takes the maximum or minimum. */
const best = (label: Key, key = 'best', better: Better = 'higher'): Metric => ({ label, better, since: key, fmt: fmtCount, value: v => v[key] ?? null });

/** A result as its average over the matches that have one. */
const average = (label: Key, key: string, better: Better, more: Partial<Metric> = {}): Metric => ({
  label, better, since: key, fmt: f1, value: (v, n) => perMatch(v[key], n), sub: () => t('average'), ...more,
});
const place = () => average(m('Average place'), 'place', 'lower');

const perCheckout = (more: Partial<Metric> = {}): Metric => ({
  label: m('Darts per checkout'), better: 'lower', fmt: f1, since: 'checkoutDarts',
  value: v => (v.checkouts ? round1(v.checkoutDarts / v.checkouts) : null), ...more,
});

const averageVisit = (more: Partial<Metric> = {}): Metric => ({
  label: m('Average visit'), better: 'higher', fmt: f1, since: 'visits',
  value: v => (v.visits ? round1(v.points / v.visits) : null), sub: v => tn(v.visits ?? 0, '{n} visit', '{n} visits'), ...more,
});

/** Free throw's 60+, 80+ and 100+ as the share of visits. */
const band = (label: Key, key: string): Metric => ({
  label, better: 'higher', fmt: fmtPct, value: v => percent(v[key], v.visits),
  sub: v => tn(v.visits ?? 0, '{c} of {n} visit', '{c} of {n} visits', { c: v[key] ?? 0 }),
});

const RACE: Metric[] = [
  average(m('Darts to finish'), 'finish', 'lower', { main: true, solo: true }),
  hitRate(false),
  best(m('Longest hit streak'), 'bestStreak'),
];

/** The figures of each game in the order of the summary: result, efficiency, best moment (docs/STATYSTYKI.md, Stats v3). Darts are a fun fact. */
export const METRICS: Partial<Record<GameId, Metric[]>> = {
  atc: RACE,
  fullboard: RACE,
  shanghai: [hitRate(), counter('Points', 'points'), counter('Shanghais', 'shanghais'), best(m('Best round'), 'bestRound')],
  cricket: [
    { label: m('MPR'), better: 'higher', main: true, digits: 2, fmt: fmtFixed(2), value: v => (v.darts ? Math.round((v.marks / v.darts) * 300) / 100 : null), sub: () => t('marks per round') },
    counter('Points', 'points'),
    counter('Sectors closed', 'closed'),
    best(m('Best visit (marks)'), 'bestVisit'),
    // How many times, not per match (docs/STATYSTYKI.md#cricket-tury-według-marks-i-white-horse).
    ...CRICKET_TABLE.map(([label, key]) => inTable(label, key)),
  ],
  '121': [
    average(m('Highest target'), 'target', 'higher', { main: true, solo: true }),
    { label: m('Attempts won'), better: 'higher', solo: true, since: 'attempts', fmt: fmtPct, value: v => percent(v.checkouts, v.attempts), sub: v => `${v.checkouts ?? 0} / ${v.attempts ?? 0}` },
    perCheckout({ solo: true }),
    best(m('Highest checkout')),
  ],
  randomco: [
    perCheckout({ main: true, solo: true }),
    // Co-op too: there a player has the checkouts they closed themselves, and every match holds one of the two keys.
    { label: m('Checkouts'), better: 'higher', perMatch: true, fmt: f1, value: (v, n) => perMatch((v.checkouts ?? 0) + (v.ownCheckouts ?? 0), n), sub: v => t('{n} in total', { n: (v.checkouts ?? 0) + (v.ownCheckouts ?? 0) }) },
    { label: m('First visit'), better: 'higher', solo: true, since: 'firstVisit', fmt: fmtPct, value: v => percent(v.firstVisit, v.checkouts), sub: () => t('checkouts in the first visit') },
    best(m('Highest checkout')),
  ],
  knockout: [averageVisit({ main: true }), place(), best(m('Highest visit'))],
  killer: [
    counter('Lives taken', 'taken', true),
    place(),
    { label: m('Hit rate as killer'), better: 'higher', since: 'shots', fmt: fmtPct, value: v => percent(killerHits(v), v.shots), sub: v => dartsOf({ hits: killerHits(v), darts: v.shots }) },
  ],
  football: [
    counter('Goals', 'goals', true),
    { label: m('Darts per goal'), better: 'lower', since: 'darts', fmt: f1, value: v => (v.goals ? round1(v.darts / v.goals) : null) },
    best(m('Fastest goal (darts)'), 'minGoalDarts', 'lower'),
  ],
  gotcha: [counter('Gotchas', 'gotchas', true), place(), averageVisit(), best(m('Highest visit'))],
  tictactoe: [counter('Squares stolen', 'steals', true), place(), counter('Squares taken', 'squares')],
  snakes: [counter('Ladders', 'ladders', true), place(), { ...counter('Snakes', 'snakes'), better: 'lower' }],
  glass: [place(), { ...counter('Overflows', 'overflows', true), better: 'lower' }],
  closest: [{ ...best(m('Best dart (mm)'), 'minMm', 'lower'), main: true }, place()],
  halveit: [place(), { ...counter('Halved|stat', 'halved', true), better: 'lower' }],
  survivor: [counter('Points taken', 'taken', true), place()],
  bullseye: [
    counter('Points', 'points', true),
    { label: m('Bull hit rate'), better: 'higher', since: 'bulls', fmt: fmtPct, value: v => percent(v.bulls, v.darts), sub: v => dartsOf({ hits: v.bulls, darts: v.darts }) },
    best(m('Best visit'), 'bestVisit'),
  ],
  hare: [hitRate(), total('Wins as hare', 'hareWins'), total('Wins as hound', 'houndWins'), total('Hits', 'hits')],
  catch40: [
    // Matches have different lengths, so the average over targets, not over matches.
    {
      label: m('Points per target'), better: 'higher', main: true, fmt: fmtFixed(2), value: v => (v.attempts ? Math.round((v.points / v.attempts) * 100) / 100 : null),
      sub: v => t('{points} in {targets}', { points: tn(v.points ?? 0, '{n} point', '{n} points'), targets: tn(v.attempts ?? 0, '{n} target', '{n} targets') }),
    },
    total('Points', 'points'),
    { label: m('Checkout %'), better: 'higher', fmt: fmtPct, value: v => percent(v.checkouts, v.attempts), sub: v => tn(v.attempts ?? 0, '{hits} / {n} target', '{hits} / {n} targets', { hits: v.checkouts ?? 0 }) },
    perCheckout(),
    best(m('Highest checkout')),
    counter('3-point targets', 'threes'),
  ],
  bobs27: [
    { label: m('Score'), better: 'higher', main: true, perMatch: true, fmt: f1, value: (v, n) => perMatch(v.points, n), sub: () => t('average per game, going out counts as 0') },
    { label: m('Hit rate'), better: 'higher', fmt: fmtPct, value: v => percent(v.hits, v.darts), sub: dartsOf },
    total('Games completed', 'completed'),
    best(m('Longest streak (rounds)'), 'bestStreak'),
  ],
  hol: [
    {
      label: m('Visits survived'), better: 'higher', main: true, since: 'visits', fmt: fmtPct, value: v => percent(v.survived, v.visits),
      sub: v => tn(v.visits, '{survived} / {n} visit', '{survived} / {n} visits', { survived: v.survived ?? 0 }),
    },
    place(),
    best(m('Highest visit')),
  ],
  freethrow: [
    { label: m('Average'), better: 'higher', main: true, fmt: f1, value: v => (v.darts ? Math.round((v.points / v.darts) * 30) / 10 : null), sub: () => t('per 3 darts') },
    band(m('60+'), 'v60'),
    band(m('80+'), 'v80'),
    band(m('100+'), 'v100'),
    best(m('Highest visit')),
  ],
};

export interface MarksTable {
  rows: { label: Key; count: number; perMatch: string; share: number }[];
  /** “from 4 of 6 matches” when matches saved before the buckets are in the Okno. */
  note?: string;
}

/**
 * Cricket's visits by marks and White Horses for the profile, as the X01 Doubles table (docs/STATYSTYKI.md#cricket-tury-według-marks-i-white-horse):
 * the times in the Okno, per match and the bar against the most frequent row. Null when no match of the Okno holds them.
 */
export function marksTable(g: GameWindow): MarksTable | null {
  // The engine writes every key of the table at once, so one of them stands for all.
  const p = g.having[CRICKET_TABLE[0][1]];
  if (!p) return null;
  const counts = CRICKET_TABLE.map(([, key]) => p.totals[key] ?? 0);
  const max = Math.max(...counts);
  return {
    rows: CRICKET_TABLE.map(([label], i) => ({ label, count: counts[i], perMatch: f1(perMatch(counts[i], p.matches)), share: max ? counts[i] / max : 0 })),
    ...(p.matches < g.matches ? { note: fromMatches(p.matches, g.matches) } : {}),
  };
}

/** A previous Okno needs this many matches to compare with (server: MIN_PREVIOUS). */
const MIN_PREVIOUS = 3;

/** The matches a figure is counted from: all of the Okno, or only those that hold its `since` key; null when none does. */
const part = (x: Metric, w: GameWindow | null): GameTotals | null => (!w || !x.since ? w : w.having[x.since] ?? null);

/** A figure's value for one player's Okno; null without data. */
export const metricValue = (x: Metric, w: GameWindow | null): number | null => {
  const p = part(x, w);
  return p ? x.value(p.totals, p.matches) : null;
};

/** The whole-attempt figures Compare leaves out: one player has a match that counts for them, another only matches that do not (co-op). */
export const soloGaps = (game: GameId, ws: GameWindow[]): Metric[] =>
  (METRICS[game] ?? []).filter(x => x.solo && ws.some(w => part(x, w)) && ws.some(w => w.matches > 0 && !part(x, w)));

export interface Shown {
  label: Key;
  value: string;
  sub?: string;
  delta: Delta | null;
  main: boolean;
}

/** The figures of a game for the profile; the headline carries the change against the previous Okno. */
export function profileMetrics(game: GameId, g: GameWindow & Pick<GameStatsResponse, 'previous'>): Shown[] {
  return (METRICS[game] ?? []).filter(x => !x.table).map(x => {
    const at = part(x, g);
    const cur = metricValue(x, g);
    // Progres: the previous Okno needs 3 matches, and for a figure with `since` 3 that hold it.
    const before = part(x, g.previous);
    const prev = before && before.matches >= MIN_PREVIOUS ? x.value(before.totals, before.matches) : null;
    // Fewer matches than the Okno has: say how many the figure comes from.
    const sub = at
      ? [x.sub?.(at.totals, at.matches), at.matches < g.matches ? fromMatches(at.matches, g.matches) : undefined].filter(Boolean).join(' · ') || undefined
      // Only co-op so far (a player's own checkouts are the trace of it): say what would fill the figure.
      : x.solo && g.having.ownCheckouts ? `${t('no data yet')} · ${t('play solo for this')}` : t('no data yet');
    return {
      label: x.label,
      value: x.fmt(cur),
      sub,
      delta: x.main && x.better ? delta(cur, prev, x.better, x.digits, x.fmt === fmtPct ? 'pp' : '') : null,
      main: !!x.main,
    };
  });
}

/** The darts of the Okno for Fun facts, and from how many matches when not every one counted them. */
export function dartsFact(g: GameWindow): { darts: number; sub?: string } | null {
  const d = g.having.darts;
  return d ? { darts: d.totals.darts, ...(d.matches < g.matches ? { sub: fromMatches(d.matches, g.matches) } : {}) } : null;
}

/** The winrate tile: wins over versus matches; a game with only solo matches shows just how many were played. */
export function winTile(g: Pick<GameStatsResponse, 'played' | 'versus'>): { label: Key; value: string; sub?: string } {
  const { versus } = g;
  if (versus.played === 0) return { label: 'Played', value: String(g.played) };
  const of = tn(versus.played, '{won} of {n} match', '{won} of {n} matches', { won: versus.won });
  return {
    label: 'Winrate',
    value: fmtPct(versus.winrate),
    sub: g.played > versus.played ? `${of} · ${t('{n} played', { n: g.played })}` : of,
  };
}

// ---------- Average chart ----------

/** The chart shows from this many matches; fewer make a line that says nothing. */
export const MIN_TREND = 3;

/**
 * Axis of the Average chart: whole steps around the data, never flat, and at most 8 of them, so the labels do not
 * crowd on a phone when one match is far from the rest.
 */
export function chartScale(points: number[]): { lo: number; hi: number; step: number } {
  const min = Math.min(...points), max = Math.max(...points);
  const step = [5, 10, 20, 25, 50].find(s => Math.ceil(max / s) - Math.floor(min / s) <= 8) ?? 100;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  return { lo, hi: hi === lo ? hi + step : hi, step };
}
