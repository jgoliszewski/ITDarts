// What /stats shows and how: the figures of each game, which direction is better, and the change against the previous Okno. Pure.
import type { GameId } from '../../games/index.ts';
import type { BestLegAt, X01Stats } from '../../games/x01/stats.ts';
import { plural } from '../../games/turns.ts';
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
  w === 'all' ? 'No trend for All time' : `No trend · fewer than 3 ${unit} before`;

/** “the last 30 days”: the Okno in a sentence; leg Okna and All time have no end before which nothing was played. */
export const windowPhrase = (w: StatsWindow): string | null =>
  ({ '7d': 'the last 7 days', '30d': 'the last 30 days', '90d': 'the last 3 months', '365d': 'the last year' } as Partial<Record<StatsWindow, string>>)[w] ?? null;

/** The Okna in picker order; `SHOWN` always, the rest under More (docs/STATYSTYKI.md, Okna). */
export const WINDOWS: StatsWindow[] = ['7d', '30d', '90d', '365d', 'all', 'l10', 'l100'];
const SHOWN: StatsWindow[] = ['30d', '90d', 'all', 'l10'];

/** The Okna the picker shows: the four everyday ones, all of them once More is open or the current one is hidden. */
export const windowsShown = (more: boolean, current: StatsWindow): StatsWindow[] =>
  more || !SHOWN.includes(current) ? WINDOWS : SHOWN;

/** “30D”, “All”, “Last 10 legs”; minigames count matches where X01 counts legs. */
export function windowLabel(w: StatsWindow, unit: 'legs' | 'matches' = 'legs'): string {
  return { '7d': '7D', '30d': '30D', '90d': '3M', '365d': '1Y', all: 'All', l10: `Last 10 ${unit}`, l100: `Last 100 ${unit}` }[w];
}

/** “vs previous 30 days”; minigames count matches where X01 counts legs. */
export function previousLabel(w: StatsWindow, unit: 'legs' | 'matches' = 'legs'): string {
  const n = { '7d': '7 days', '30d': '30 days', '90d': '90 days', '365d': '365 days', l10: `10 ${unit}`, l100: `100 ${unit}` }[w as '7d'];
  return n ? `vs previous ${n}` : '';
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
  avg: { label: 'Average', better: 'higher', value: x => x.avg, fmt: fmtFixed(1) },
  first9: { label: 'First 9', better: 'higher', value: x => x.first9, fmt: fmtFixed(1) },
  // Always one decimal (8.0, not 8): `fmt` for Compare and the summary, `plain` (no %) for the profile tile.
  checkoutPct: { label: 'Checkout %', better: 'higher', value: x => x.checkoutPct, fmt: n => (n === null ? '–' : `${n.toFixed(1)}%`), plain: fmtFixed(1) },
  bustRate: { label: 'Bust rate', better: 'lower', value: x => x.bustRate, fmt: fmtPct },
  highestVisit: { label: 'Highest visit', better: 'higher', value: x => x.highestVisit, fmt: fmtInt },
  highestCheckout: { label: 'Highest checkout', better: 'higher', value: x => x.highestCheckout, fmt: fmtInt },
  bestLeg: { label: 'Best leg', better: 'lower', value: x => x.bestLeg, fmt: fmtInt },
} satisfies Record<string, X01Metric>;

/** 60+, 80+ and 100+: more is better, whether shown as counts (one match) or as a share of visits. */
export const X01_BANDS: { label: string; key: 'c60' | 'c80' | 'c100' }[] = [
  { label: '60+', key: 'c60' }, { label: '80+', key: 'c80' }, { label: '100+', key: 'c100' },
];
export const BAND_BETTER: Better = 'higher';

/** The arrow of an X01 figure against the previous Okno; its colour follows the figure's direction. */
export function x01Delta(key: 'avg' | 'first9' | 'checkoutPct', x: X01Stats, prev: PlayerStatsResponse['previous']): Delta | null {
  return delta(X01_METRICS[key].value(x), prev?.[key], X01_METRICS[key].better, 1, key === 'checkoutPct' ? 'pp' : '');
}

export const doubleName = (double: number) => (double === 25 ? 'Bull' : `D${double}`);

// ---------- minigames ----------

type T = Record<string, number>;

/** One figure of a minigame, from the totals of its matches and the number of those matches. */
export interface Metric {
  label: string;
  /** Which way is better; none for plain counts. */
  better?: Better;
  value: (t: T, matches: number) => number | null;
  fmt: (n: number | null) => string;
  /** Small print under the value. */
  sub?: (t: T, matches: number) => string | undefined;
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
}

const f1 = fmtFixed(1);
const round1 = (n: number) => Math.round(n * 10) / 10;

/** A counter shown as its average per match, the total in small print. */
const counter = (label: string, key: string, main = false): Metric => ({
  label, better: 'higher', main, perMatch: true, fmt: f1, since: key,
  value: (t, m) => perMatch(t[key], m),
  sub: t => `${t[key] ?? 0} in total`,
});

const hitRate = (main = true): Metric => ({
  label: 'Hit rate', better: 'higher', main, fmt: fmtPct,
  value: t => percent(t.hits, t.darts),
  sub: t => `${t.hits ?? 0} / ${t.darts ?? 0} darts`,
});

/** A counter as its sum over the Okno (Hare and Hounds wins by role: an average per match would read as a share). */
const total = (label: string, key: string): Metric => ({ label, fmt: fmtInt, value: t => t[key] ?? 0 });

/** The best of the Okno: the engines keep it under a `best…` or `min…` key, the server takes the maximum or minimum. */
const best = (label: string, key = 'best', better: Better = 'higher'): Metric => ({ label, better, since: key, fmt: fmtInt, value: t => t[key] ?? null });

/** A result as its average over the matches that have one. */
const average = (label: string, key: string, better: Better, more: Partial<Metric> = {}): Metric => ({
  label, better, since: key, fmt: f1, value: (t, m) => perMatch(t[key], m), sub: () => 'average', ...more,
});
const place = () => average('Average place', 'place', 'lower');

const perCheckout = (more: Partial<Metric> = {}): Metric => ({
  label: 'Darts per checkout', better: 'lower', fmt: f1, since: 'checkoutDarts',
  value: t => (t.checkouts ? round1(t.checkoutDarts / t.checkouts) : null), ...more,
});

const averageVisit = (more: Partial<Metric> = {}): Metric => ({
  label: 'Average visit', better: 'higher', fmt: f1, since: 'visits',
  value: t => (t.visits ? round1(t.points / t.visits) : null), sub: t => `${t.visits ?? 0} visits`, ...more,
});

/** Free throw's 60+, 80+ and 100+ as the share of visits. */
const band = (label: string, key: string): Metric => ({
  label, better: 'higher', fmt: fmtPct, value: t => percent(t[key], t.visits), sub: t => `${t[key] ?? 0} of ${t.visits ?? 0} visits`,
});

const RACE: Metric[] = [
  average('Darts to finish', 'finish', 'lower', { main: true, solo: true }),
  hitRate(false),
  best('Longest hit streak', 'bestStreak'),
];

/** The figures of each game in the order of the summary: result, efficiency, best moment (docs/STATYSTYKI.md, Stats v3). Darts are a fun fact. */
export const METRICS: Partial<Record<GameId, Metric[]>> = {
  atc: RACE,
  fullboard: RACE,
  shanghai: [hitRate(), counter('Points', 'points'), counter('Shanghais', 'shanghais'), best('Best round', 'bestRound')],
  cricket: [
    { label: 'MPR', better: 'higher', main: true, digits: 2, fmt: fmtFixed(2), value: t => (t.darts ? Math.round((t.marks / t.darts) * 300) / 100 : null), sub: () => 'marks per round' },
    counter('Points', 'points'),
    counter('Sectors closed', 'closed'),
    best('Best visit (marks)', 'bestVisit'),
  ],
  '121': [
    average('Highest target', 'target', 'higher', { main: true, solo: true }),
    { label: 'Attempts won', better: 'higher', solo: true, since: 'attempts', fmt: fmtPct, value: t => percent(t.checkouts, t.attempts), sub: t => `${t.checkouts ?? 0} / ${t.attempts ?? 0}` },
    perCheckout({ solo: true }),
    best('Highest checkout'),
  ],
  randomco: [
    perCheckout({ main: true, solo: true }),
    // Co-op too: there a player has the checkouts they closed themselves, and every match holds one of the two keys.
    { label: 'Checkouts', better: 'higher', perMatch: true, fmt: f1, value: (t, m) => perMatch((t.checkouts ?? 0) + (t.ownCheckouts ?? 0), m), sub: t => `${(t.checkouts ?? 0) + (t.ownCheckouts ?? 0)} in total` },
    { label: 'First visit', better: 'higher', solo: true, since: 'firstVisit', fmt: fmtPct, value: t => percent(t.firstVisit, t.checkouts), sub: () => 'checkouts in the first visit' },
    best('Highest checkout'),
  ],
  knockout: [averageVisit({ main: true }), place(), best('Highest visit')],
  killer: [
    counter('Lives taken', 'taken', true),
    place(),
    { label: 'Hit rate as killer', better: 'higher', since: 'shots', fmt: fmtPct, value: t => percent(t.taken, t.shots), sub: t => `${t.taken ?? 0} / ${t.shots ?? 0} darts` },
  ],
  football: [
    counter('Goals', 'goals', true),
    { label: 'Darts per goal', better: 'lower', since: 'darts', fmt: f1, value: t => (t.goals ? round1(t.darts / t.goals) : null) },
    best('Fastest goal (darts)', 'minGoalDarts', 'lower'),
  ],
  gotcha: [counter('Gotchas', 'gotchas', true), place(), averageVisit(), best('Highest visit')],
  bullseye: [
    counter('Points', 'points', true),
    { label: 'Bull hit rate', better: 'higher', since: 'bulls', fmt: fmtPct, value: t => percent(t.bulls, t.darts), sub: t => `${t.bulls ?? 0} / ${t.darts ?? 0} darts` },
    best('Best visit', 'bestVisit'),
  ],
  hare: [hitRate(), total('Wins as hare', 'hareWins'), total('Wins as hound', 'houndWins'), total('Hits', 'hits')],
  catch40: [
    // Matches have different lengths, so the average over targets, not over matches.
    { label: 'Points per target', better: 'higher', main: true, fmt: fmtFixed(2), value: t => (t.attempts ? Math.round((t.points / t.attempts) * 100) / 100 : null), sub: t => `${plural(t.points ?? 0, 'point')} in ${plural(t.attempts ?? 0, 'target')}` },
    total('Points', 'points'),
    { label: 'Checkout %', better: 'higher', fmt: fmtPct, value: t => percent(t.checkouts, t.attempts), sub: t => `${t.checkouts ?? 0} / ${t.attempts ?? 0} targets` },
    perCheckout(),
    best('Highest checkout'),
    counter('3-point targets', 'threes'),
  ],
  bobs27: [
    { label: 'Score', better: 'higher', main: true, perMatch: true, fmt: f1, value: (t, m) => perMatch(t.points, m), sub: () => 'average per game, going out counts as 0' },
    { label: 'Hit rate', better: 'higher', fmt: fmtPct, value: t => percent(t.hits, t.darts), sub: t => `${t.hits ?? 0} / ${t.darts ?? 0} darts` },
    total('Games completed', 'completed'),
    best('Longest streak (rounds)', 'bestStreak'),
  ],
  hol: [
    { label: 'Visits survived', better: 'higher', main: true, since: 'visits', fmt: fmtPct, value: t => percent(t.survived, t.visits), sub: t => `${t.survived ?? 0} / ${t.visits} visits` },
    place(),
    best('Highest visit'),
  ],
  freethrow: [
    { label: 'Average', better: 'higher', main: true, fmt: f1, value: t => (t.darts ? Math.round((t.points / t.darts) * 30) / 10 : null), sub: () => 'per 3 darts' },
    band('60+', 'v60'),
    band('80+', 'v80'),
    band('100+', 'v100'),
    best('Highest visit'),
  ],
};

/** A previous Okno needs this many matches to compare with (server: MIN_PREVIOUS). */
const MIN_PREVIOUS = 3;

/** The matches a figure is counted from: all of the Okno, or only those that hold its `since` key; null when none does. */
const part = (m: Metric, w: GameWindow | null): GameTotals | null => (!w || !m.since ? w : w.having[m.since] ?? null);

/** A figure's value for one player's Okno; null without data. */
export const metricValue = (m: Metric, w: GameWindow | null): number | null => {
  const p = part(m, w);
  return p ? m.value(p.totals, p.matches) : null;
};

/** The whole-attempt figures Compare leaves out: not every player has a match that counts for them (co-op does not). */
export const soloGaps = (game: GameId, ws: GameWindow[]): Metric[] =>
  (METRICS[game] ?? []).filter(m => m.solo && ws.some(w => part(m, w)) && ws.some(w => w.matches > 0 && !part(m, w)));

export interface Shown {
  label: string;
  value: string;
  sub?: string;
  delta: Delta | null;
  main: boolean;
}

/** The figures of a game for the profile; the headline carries the change against the previous Okno. */
export function profileMetrics(game: GameId, g: GameWindow & Pick<GameStatsResponse, 'previous'>): Shown[] {
  return (METRICS[game] ?? []).map(m => {
    const at = part(m, g);
    const cur = metricValue(m, g);
    // Progres: the previous Okno needs 3 matches, and for a figure with `since` 3 that hold it.
    const before = part(m, g.previous);
    const prev = before && before.matches >= MIN_PREVIOUS ? m.value(before.totals, before.matches) : null;
    // Fewer matches than the Okno has: say how many the figure comes from.
    const sub = at
      ? [m.sub?.(at.totals, at.matches), at.matches < g.matches ? `from ${at.matches} of ${g.matches} matches` : undefined].filter(Boolean).join(' · ') || undefined
      // Only co-op so far (a player's own checkouts are the trace of it): say what would fill the figure.
      : m.solo && g.having.ownCheckouts ? 'no data yet · play solo for this' : 'no data yet';
    return {
      label: m.label,
      value: m.fmt(cur),
      sub,
      delta: m.main && m.better ? delta(cur, prev, m.better, m.digits, m.fmt === fmtPct ? 'pp' : '') : null,
      main: !!m.main,
    };
  });
}

/** The darts of the Okno for Fun facts, and from how many matches when not every one counted them. */
export function dartsFact(g: GameWindow): { darts: number; sub?: string } | null {
  const d = g.having.darts;
  return d ? { darts: d.totals.darts, ...(d.matches < g.matches ? { sub: `from ${d.matches} of ${g.matches} matches` } : {}) } : null;
}

/** The winrate tile: wins over versus matches; a game with only solo matches shows just how many were played. */
export function winTile(g: Pick<GameStatsResponse, 'played' | 'versus'>): { label: string; value: string; sub?: string } {
  const { versus } = g;
  if (versus.played === 0) return { label: 'Played', value: String(g.played) };
  return {
    label: 'Winrate',
    value: fmtPct(versus.winrate),
    sub: `${versus.won} of ${versus.played} matches${g.played > versus.played ? ` · ${g.played} played` : ''}`,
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
