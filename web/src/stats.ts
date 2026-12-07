// What /stats shows and how: the figures of each game, which direction is better, and the change against the previous Okno. Pure.
import type { GameId } from '../../games/index.ts';
import type { BestLegAt, X01Stats } from '../../games/x01/stats.ts';
import type { Key } from '../../games/i18n.ts';
import { m, t, tn } from './i18n.ts';
import type { GameStatsResponse, PlayerStatsResponse, StatsWindow } from '../../server/protocol.ts';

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

/** One figure of a minigame, from the totals of its matches and the number of those matches. */
export interface Metric {
  label: Key;
  /** Which way is better; none for plain counts (Darts). */
  better?: Better;
  value: (totals: Record<string, number>, matches: number) => number | null;
  fmt: (n: number | null) => string;
  /** Small print under the value. */
  sub?: (totals: Record<string, number>, matches: number) => string | undefined;
  /** The game's headline: the big tile with the arrow. */
  main?: boolean;
  /** Decimals of the arrow's difference. */
  digits?: number;
  /** Average over matches: Compare says “/ match”. */
  perMatch?: boolean;
}

const f1 = fmtFixed(1);
const fmtCount = (n: number | null) => (n === null ? '–' : String(n));
/** “3 / 12 darts”: hits of the darts thrown. */
export const dartsOf = (v: Record<string, number>) => tn(v.darts ?? 0, '{hits} / {n} dart', '{hits} / {n} darts', { hits: v.hits ?? 0 });

/** A counter shown as its average per match, the total in small print. */
const counter = (label: Key, key: string, main = false): Metric => ({
  label, better: 'higher', main, perMatch: true, fmt: f1,
  value: (v, n) => perMatch(v[key], n),
  sub: v => t('{n} in total', { n: v[key] ?? 0 }),
});

const hitRate = (): Metric => ({
  label: m('Hit rate'), better: 'higher', main: true, fmt: fmtPct,
  value: v => percent(v.hits, v.darts),
  sub: dartsOf,
});

const darts = (): Metric => ({ label: m('Darts'), fmt: fmtCount, value: v => v.darts ?? 0 });

/** A counter as its sum over the Okno (Hare and Hounds wins by role: an average per match would read as a share). */
const total = (label: Key, key: string): Metric => ({ label, fmt: fmtCount, value: v => v[key] ?? 0 });

/** Free throw's 60+, 80+ and 100+ as the share of visits. */
const band = (label: Key, key: string): Metric => ({
  label, better: 'higher', fmt: fmtPct, value: v => percent(v[key], v.visits),
  sub: v => tn(v.visits ?? 0, '{c} of {n} visit', '{c} of {n} visits', { c: v[key] ?? 0 }),
});

const perCheckout = (): Metric => ({ label: m('Darts per checkout'), better: 'lower', fmt: f1, value: v => (v.checkouts ? Math.round((v.checkoutDarts / v.checkouts) * 10) / 10 : null) });

export const METRICS: Partial<Record<GameId, Metric[]>> = {
  atc: [hitRate(), darts()],
  fullboard: [hitRate(), darts()],
  shanghai: [hitRate(), counter('Shanghais', 'shanghais')],
  cricket: [
    { label: m('MPR'), better: 'higher', main: true, digits: 2, fmt: fmtFixed(2), value: v => (v.darts ? Math.round((v.marks / v.darts) * 300) / 100 : null), sub: () => t('marks per round') },
    darts(),
  ],
  '121': [{ label: m('Attempts won'), better: 'higher', main: true, fmt: fmtPct, value: v => percent(v.checkouts, v.attempts), sub: v => `${v.checkouts ?? 0} / ${v.attempts ?? 0}` }],
  randomco: [
    { ...perCheckout(), main: true },
    counter('Checkouts', 'checkouts'),
    { label: m('First visit'), better: 'higher', fmt: fmtPct, value: v => percent(v.firstVisit, v.checkouts), sub: () => t('checkouts in the first visit') },
  ],
  knockout: [{ label: m('Average visit'), better: 'higher', main: true, fmt: f1, value: v => (v.visits ? Math.round((v.points / v.visits) * 10) / 10 : null), sub: v => tn(v.visits ?? 0, '{n} visit', '{n} visits') }],
  killer: [counter('Lives taken', 'taken', true)],
  football: [counter('Goals', 'goals', true)],
  gotcha: [counter('Gotchas', 'gotchas', true)],
  bullseye: [counter('Points', 'points', true)],
  hare: [hitRate(), total('Wins as hare', 'hareWins'), total('Wins as hound', 'houndWins'), total('Hits', 'hits'), darts()],
  catch40: [
    // Matches have different lengths, so the average over targets, not over matches.
    {
      label: m('Points per target'), better: 'higher', main: true, fmt: fmtFixed(2), value: v => (v.attempts ? Math.round((v.points / v.attempts) * 100) / 100 : null),
      sub: v => t('{points} in {targets}', { points: tn(v.points ?? 0, '{n} point', '{n} points'), targets: tn(v.attempts ?? 0, '{n} target', '{n} targets') }),
    },
    total('Points', 'points'),
    { label: m('Checkout %'), better: 'higher', fmt: fmtPct, value: v => percent(v.checkouts, v.attempts), sub: v => tn(v.attempts ?? 0, '{hits} / {n} target', '{hits} / {n} targets', { hits: v.checkouts ?? 0 }) },
    perCheckout(),
  ],
  bobs27: [
    { label: m('Score'), better: 'higher', main: true, perMatch: true, fmt: f1, value: (v, n) => perMatch(v.points, n), sub: () => t('average per game, going out counts as 0') },
    { label: m('Hit rate'), better: 'higher', fmt: fmtPct, value: v => percent(v.hits, v.darts), sub: dartsOf },
    total('Games completed', 'completed'),
  ],
  hol: [{
    label: m('Visits survived'), better: 'higher', main: true, fmt: fmtPct,
    // Matches saved before the figure existed have no visits: no data, not zero.
    value: v => (v.visits ? percent(v.survived, v.visits) : null),
    sub: v => (v.visits ? tn(v.visits, '{survived} / {n} visit', '{survived} / {n} visits', { survived: v.survived ?? 0 }) : t('no data yet')),
  }],
  freethrow: [
    { label: m('Average'), better: 'higher', main: true, fmt: f1, value: v => (v.darts ? Math.round((v.points / v.darts) * 30) / 10 : null), sub: () => t('per 3 darts') },
    darts(),
    { label: m('Highest visit'), better: 'higher', fmt: fmtCount, value: v => v.best ?? 0 },
    band(m('60+'), 'v60'),
    band(m('80+'), 'v80'),
    band(m('100+'), 'v100'),
  ],
};

export interface Shown {
  label: Key;
  value: string;
  sub?: string;
  delta: Delta | null;
  main: boolean;
}

/** The figures of a game for the profile; the headline carries the change against the previous Okno. */
export function profileMetrics(game: GameId, g: Pick<GameStatsResponse, 'totals' | 'matches' | 'previous'>): Shown[] {
  return (METRICS[game] ?? []).map(m => {
    const cur = m.value(g.totals, g.matches);
    const prev = g.previous ? m.value(g.previous.totals, g.previous.matches) : null;
    return {
      label: m.label,
      value: m.fmt(cur),
      sub: m.sub?.(g.totals, g.matches),
      delta: m.main && m.better ? delta(cur, prev, m.better, m.digits, m.fmt === fmtPct ? 'pp' : '') : null,
      main: !!m.main,
    };
  });
}

/**
 * The solo summary's line: the game's headline figure of this match against the player's average over the Okno
 * (X01: the Average). The match is saved before the summary shows, so it is taken out of the Okno first: the
 * average is the player's other matches. Null without a headline, without the match figure or with no other match.
 */
export function versusAverage(game: GameId, match: { x01?: X01Stats; totals?: Record<string, number> }, avg: PlayerStatsResponse | GameStatsResponse): Delta | null {
  if (game === 'x01') {
    if (!match.x01 || !('x01' in avg)) return null;
    const m = match.x01, w = avg.x01;
    // Average is points per 3 darts, so the points come back as avg × darts / 3.
    const darts = w.darts - m.darts;
    if (m.avg === null || w.avg === null || darts <= 0) return null;
    return delta(m.avg, Math.round(((w.avg * w.darts - m.avg * m.darts) / darts) * 100) / 100, 'higher');
  }
  const m = METRICS[game]?.find(x => x.main && x.better);
  if (!m || !match.totals || !('totals' in avg) || avg.matches <= 1) return null;
  const others = Object.fromEntries(Object.entries(avg.totals).map(([k, v]) => [k, v - (match.totals![k] ?? 0)]));
  return delta(m.value(match.totals, 1), m.value(others, avg.matches - 1), m.better!, m.digits, m.fmt === fmtPct ? 'pp' : '');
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
