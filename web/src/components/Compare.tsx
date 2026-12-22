import type { CSSProperties } from 'react';
import type { GameId } from '../../../games/index.ts';
import type { X01Stats } from '../../../games/x01/stats.ts';
import type { AvatarSpec } from '../../../server/avatar.ts';
import { Avatar } from './Avatar.tsx';
import type { GameStatsResponse } from '../../../server/protocol.ts';
import { m, t, tn, tr } from '../i18n.ts';
import { BAND_BETTER, METRICS, X01_BANDS, X01_METRICS, dartsOf, fmtPct, metricValue, sharedBestLeg, soloGaps, visitShare } from '../stats.ts';

/** Fixed player colours by place in the match or comparison (docs/UI.md, Podsumowanie meczu): the --p1…--p4 tokens. */
export const playerColor = (i: number) => `var(--p${(i % 4) + 1})`;

const pct = (a: number | undefined, b: number | undefined) => (b ? `${Math.round(((a ?? 0) / b) * 1000) / 10}%` : '–');

/** The game's own numbers on the live card, from the totals the module keeps per match. */
export function gameStats(game: GameId, v: Record<string, number>): [string, string, string?][] {
  switch (game) {
    case 'atc':
    case 'fullboard': return [[m('Hit rate'), pct(v.hits, v.darts), dartsOf(v)], [m('Darts'), String(v.darts ?? 0)]];
    case 'gotcha': return [[m('Gotchas'), String(v.gotchas ?? 0), t('rivals sent back to 0')]];
    case 'knockout': return [[m('Average visit'), v.visits ? (v.points / v.visits).toFixed(1) : '–', tn(v.visits ?? 0, '{n} visit', '{n} visits')]];
    case 'football': return [[m('Goals'), String(v.goals ?? 0)]];
    case 'tictactoe': return [[m('Squares taken'), String(v.squares ?? 0)], [m('Squares stolen'), String(v.steals ?? 0)]];
    case 'snakes': return [[m('Ladders'), String(v.ladders ?? 0)], [m('Snakes'), String(v.snakes ?? 0)]];
    case 'glass': return [[m('Overflows'), String(v.overflows ?? 0)]];
    case 'closest': return [[m('Best dart (mm)'), v.minMm === undefined ? '–' : String(v.minMm)]];
    case 'halveit': return [[m('Halved|stat'), String(v.halved ?? 0)]];
    case 'survivor': return [[m('Points taken'), String(v.taken ?? 0)]];
    case 'freethrow': return [
      [m('Average'), v.darts ? ((v.points / v.darts) * 3).toFixed(1) : '–', t('per 3 darts')],
      [m('Darts'), String(v.darts ?? 0)],
      [m('Highest visit'), String(v.best ?? 0)],
      [m('60+'), String(v.v60 ?? 0)],
      [m('80+'), String(v.v80 ?? 0)],
      [m('100+'), String(v.v100 ?? 0)],
    ];
    case 'bullseye': return [[m('Points'), String(v.points ?? 0)]];
    case 'hare': return [[m('Hits'), String(v.hits ?? 0)], [m('Darts'), String(v.darts ?? 0)], [m('Hit rate'), pct(v.hits, v.darts), dartsOf(v)]];
    case 'catch40': return [
      [m('Points'), String(v.points ?? 0)],
      [m('Checkout %'), pct(v.checkouts, v.attempts), `${v.checkouts ?? 0} / ${v.attempts ?? 0}`],
      [m('Darts per checkout'), v.checkouts ? (v.checkoutDarts / v.checkouts).toFixed(1) : '–'],
    ];
    case 'bobs27': return [[m('Score'), String(v.points ?? 0)], [m('Hit rate'), pct(v.hits, v.darts), dartsOf(v)]];
    case 'shanghai': return [[m('Hit rate'), pct(v.hits, v.darts), dartsOf(v)], [m('Shanghais'), String(v.shanghais ?? 0)]];
    case 'cricket': return [[m('MPR'), v.darts ? ((v.marks / v.darts) * 3).toFixed(2) : '–', t('marks per round')], [m('Darts'), String(v.darts ?? 0)]];
    case '121': return [[m('Attempts won'), pct(v.checkouts, v.attempts), `${v.checkouts ?? 0} / ${v.attempts ?? 0}`]];
    case 'killer': return [[m('Lives taken'), String(v.taken ?? 0)]];
    case 'randomco': return [
      [m('Checkouts'), String(v.checkouts ?? 0)],
      [m('Darts per checkout'), v.checkouts ? (v.checkoutDarts / v.checkouts).toFixed(1) : '–'],
      [m('First visit'), pct(v.firstVisit, v.checkouts), t('checkouts in the first visit')],
    ];
    default: return [];
  }
}

/** One line of the comparison: a value per player, and which of them is best ('higher', 'lower' or not compared). */
export interface Row {
  label: string;
  values: string[];
  /** Small print beside a value: the counts behind a percentage. */
  subs?: (string | null)[];
  nums?: (number | null)[];
  better?: 'higher' | 'lower';
}

const metricRow = (xs: X01Stats[], key: keyof typeof X01_METRICS): Row => {
  const m = X01_METRICS[key];
  const nums = xs.map(m.value);
  return { label: m.label, values: nums.map(m.fmt), nums, better: m.better };
};

const COMMON = ['avg', 'first9', 'checkoutPct', 'bustRate', 'highestVisit', 'highestCheckout'] as const;
const dartsRow = (xs: X01Stats[]): Row => ({ label: m('Darts'), values: xs.map(x => String(x.darts)) });

/** One match (podsumowanie): the bands are counts and Best leg has no start score, a match has one. */
export const x01Rows = (xs: X01Stats[]): Row[] => [
  ...COMMON.map(k => metricRow(xs, k)),
  metricRow(xs, 'bestLeg'),
  ...X01_BANDS.map(({ label, key }) => ({ label, values: xs.map(x => String(x[key])), nums: xs.map(x => x[key]), better: BAND_BETTER })),
  dartsRow(xs),
];

/**
 * Compare: frequencies, not counts, and Best leg at the start score both played most. `between` goes before Darts
 * (the profile's Winrate), which stays at the bottom with Distance walked.
 */
export function x01CompareRows(xs: X01Stats[], between: Row[] = []): Row[] {
  const shared = sharedBestLeg(xs);
  const bestNums = shared?.best ?? xs.map(() => null);
  return [
    ...COMMON.map(k => metricRow(xs, k)),
    { label: shared ? `${tr(X01_METRICS.bestLeg.label)} · ${shared.startScore}` : X01_METRICS.bestLeg.label, values: bestNums.map(X01_METRICS.bestLeg.fmt), nums: bestNums, better: X01_METRICS.bestLeg.better },
    ...X01_BANDS.map(({ label, key }) => {
      const nums = xs.map(x => visitShare(x[key], x));
      return { label: t('{label} (% of visits)', { label: tr(label) }), values: nums.map(fmtPct), nums, better: BAND_BETTER };
    }),
    ...between,
    dartsRow(xs),
  ];
}

/** Minigame rows for Compare: the profile's figures, the direction of each from its definition; without those of `soloGaps`. */
export function gameCompareRows(game: GameId, gs: Pick<GameStatsResponse, 'totals' | 'matches' | 'having' | 'played' | 'versus'>[]): Row[] {
  const gaps = soloGaps(game, gs);
  const metrics = (METRICS[game] ?? []).filter(x => !gaps.includes(x)).map(x => {
    const nums = gs.map(g => metricValue(x, g));
    return { label: x.perMatch ? t('{label} / match', { label: tr(x.label) }) : x.label, values: nums.map(x.fmt), nums, better: x.better };
  });
  const winrate = gs.map(g => g.versus.winrate);
  return [
    ...metrics,
    { label: m('Played'), values: gs.map(g => String(g.played)) },
    // Winrate only when somebody has versus matches; a game with solo matches only has none.
    ...(gs.some(g => g.versus.played > 0) ? [{ label: m('Winrate'), values: winrate.map(fmtPct), nums: winrate, better: 'higher' as const }] : []),
  ];
}

export const fmtDistance = (metres: number) => (metres >= 1000 ? `${(metres / 1000).toFixed(2)} km` : `${Math.round(metres)} m`);

/** The best value's players; those in `skip` (removed from the match) have no place. */
function bestOf(r: Row, skip: boolean[] = []): Set<number> {
  if (!r.better || !r.nums) return new Set();
  const ok = r.nums.filter((n, i): n is number => n !== null && !skip[i]);
  if (ok.length < 2 || ok.every(n => n === ok[0])) return new Set();
  const best = r.better === 'higher' ? Math.max(...ok) : Math.min(...ok);
  return new Set(r.nums.flatMap((n, i) => (n === best && !skip[i] ? [i] : [])));
}

/**
 * How full a value's bar is: its share of all players' values, like Autodarts; for 'lower' rows the share of 1/value.
 * No bar when there is nothing to compare with: fewer than two values.
 */
export function fill(r: Row, i: number): number | null {
  const v = r.nums?.[i];
  if (!r.better || v == null) return null;
  if (r.nums!.filter(n => n !== null).length < 2) return null;
  const score = (n: number) => (r.better === 'lower' ? (n > 0 ? 1 / n : 0) : n);
  const sum = r.nums!.reduce<number>((t, n) => t + (n === null ? 0 : score(n)), 0);
  return sum > 0 ? score(v) / sum : 0;
}

/**
 * Players side by side like Autodarts: per row the label in the middle, values on the sides with the best one
 * in a pill of its player's colour, and bars under them. Two players mirror around the middle; more get a column each.
 * `hideNames` when the screen names the players already (Compare's pickers).
 */
export function CompareTable({ names, rows, left = [], hideNames = false, faces = [] }: { names: string[]; rows: Row[]; left?: boolean[]; hideNames?: boolean; faces?: AvatarSpec[] }) {
  const two = names.length === 2;
  const value = (r: Row, best: Set<number>, i: number) => (
    <span className={`cmp-val ${best.has(i) ? 'best' : ''}`} style={best.has(i) ? { background: playerColor(i) } : undefined}>{r.values[i]}{r.subs?.[i] && <small>{r.subs[i]}</small>}</span>
  );
  const bar = (r: Row, i: number) => {
    const f = fill(r, i);
    return <div className="cmp-track">{f !== null && <i style={{ width: `${f * 100}%`, background: left[i] ? 'var(--off)' : playerColor(i) }} />}</div>;
  };
  return (
    <div className={`cmp ${two ? 'two' : ''}`} style={{ '--n': names.length } as CSSProperties}>
      {!hideNames && (names.length < 3
        // Two players: big avatars over bigger names (docs/UI.md, Własne awatary).
        ? <div className={`cmp-names ${faces.length ? 'faces' : ''}`}>{names.map((n, i) => (
          <span key={i} className={left[i] ? 'left' : ''} style={left[i] ? undefined : { color: playerColor(i) }}>
            {faces[i] && <Avatar a={faces[i]} name={n} left={left[i]} size="var(--cmp-av-big)" decorative />}
            <span className="nm">{n}</span>{left[i] && <small>{t('Left')}</small>}
          </span>))}</div>
        // From 3 players a column is narrow: the avatar over the name, the name in one line with an ellipsis.
        : <div className="cmp-names avatars">{names.map((n, i) => (
          <span key={i} className={left[i] ? 'left' : ''} style={left[i] ? undefined : { color: playerColor(i) }} title={n}>
            {faces[i] && <Avatar a={faces[i]} name={n} left={left[i]} size="var(--cmp-av)" decorative />}
            <span className="nm">{n}</span>{left[i] && <small>{t('Left')}</small>}
          </span>))}</div>)}
      {rows.map(r => {
        const best = bestOf(r, left);
        // One player has nothing to measure against: no bars at all.
        const bars = !!r.better && !!r.nums && names.length > 1;
        return two ? (
          <div key={r.label} className="cmp-row">
            <div className="cmp-line">{value(r, best, 0)}<span className="cmp-label">{tr(r.label)}</span>{value(r, best, 1)}</div>
            {bars && <div className="cmp-bars">{bar(r, 0)}{bar(r, 1)}</div>}
          </div>
        ) : (
          <div key={r.label} className="cmp-row">
            <span className="cmp-label">{tr(r.label)}</span>
            <div className="cmp-cols">{names.map((_, i) => <div key={i} className={left[i] ? 'left' : ''}>{value(r, best, i)}{bars && bar(r, i)}</div>)}</div>
          </div>
        );
      })}
    </div>
  );
}
