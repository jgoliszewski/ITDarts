// What the three-column game screen shows for each game (docs/UI.md, Ekran wyników): the player tile's cells, key value and
// progress bar, the left column's label, big number and stats, This turn and the record panel's current value. Pure, tested
// without a DOM; the components only draw it.
import { LIVES, START_TARGET } from '../../games/121.ts';
import { ROUNDS as BOBS_ROUNDS } from '../../games/bobs27.ts';
import { CHARGE } from '../../games/killer.ts';
import { KNOCKOUT_LIVES } from '../../games/knockout.ts';
import { signed } from '../../games/turns.ts';
import type { LiveMatch } from '../../server/protocol.ts';
import { gameStats } from './components/Compare.tsx';
import { t, tr } from './i18n.ts';
import type { MiniMatch, X01Match } from './match.ts';
import { isX01, legTarget, playOrder, sideRemovedNote, throwing, visitScored } from './match.ts';
import { boardCaption, boardProgress, boardStats } from './screens/boardHero.ts';
import { fmtAvg } from './util.ts';

/** A cell of the player tile, a key value of the one-line tile, or a stat: a label over text, dots or hearts. */
export interface Cell {
  label: string;
  text?: string;
  dots?: { won: number; of: number };
  hearts?: { lives: number; max: number };
}

const text = (label: string, value: string | number): Cell => ({ label, text: String(value) });

/** Dots up to 7, a number beyond (a dot row longer than that does not fit the tile). */
const dotsOrNumber = (label: string, won: number, of: number | null): Cell =>
  of !== null && of <= 7 ? { label, dots: { won, of } } : text(label, won);

/** X01: Sets (in sets mode), Legs and the match average. */
function x01Cells(m: X01Match, i: number): Cell[] {
  const v = m.view, mm = m.options.matchMode;
  const legs = dotsOrNumber(t('Legs'), v.legs[i], legTarget(m));
  const avg = text(t('Avg'), fmtAvg(v.teams ? v.teamStats[i].matchAvg : v.stats[i].matchAvg));
  return mm.kind === 'sets' ? [dotsOrNumber(t('Sets'), v.sets[i], mm.firstTo), legs, avg] : [legs, avg];
}

/** The lives of player `i` in the games that have them, or null. */
export function livesOf(m: LiveMatch, i: number): { lives: number; max: number } | null {
  switch (m.game) {
    case '121': return { lives: m.view.lives, max: LIVES };
    case 'knockout': return { lives: m.view.lives[i], max: KNOCKOUT_LIVES };
    case 'hol': return { lives: m.view.lives[i], max: m.view.maxLives };
    case 'killer': return { lives: m.view.lives[i], max: m.options.lives };
    case 'glass': return { lives: m.view.lives[i], max: m.view.livesMax };
    default: return null;
  }
}

/** Catch 40: the target player `i` is on, or Done; the row keeps the target a held visit was played on. */
const catch40Target = (m: Extract<MiniMatch, { game: 'catch40' }>, i: number) => {
  const meta = m.view.rows[i].meta;
  // The engine writes “Target 40” in the language of the match: the number tells it from “Finished”.
  return /\d+$/.exec(meta)?.[0] ?? t('Done|target');
};

/** Gotcha and Higher or Lower with First to over 1: games won as dots, first like Legs in X01 (docs/GRY.md, Opcja „First to”). */
const pointsCell = (m: LiveMatch, i: number): Cell[] =>
  (m.game === 'gotcha' || m.game === 'hol') && m.options.firstTo > 1 ? [dotsOrNumber(t('Points'), m.view.points[i], m.options.firstTo)] : [];

const stat = (m: LiveMatch, i: number, key: string) => (m.view.stats[i] as Record<string, number> | undefined)?.[key] ?? 0;

/** The cells under the name in the player tile A (up to 4 players). */
export function tileCells(m: LiveMatch, i: number): Cell[] {
  const note = sideRemovedNote(m, i);
  if (note) return [text('', note)];
  if (isX01(m)) return x01Cells(m, i);
  const lives = livesOf(m, i);
  const hearts: Cell[] = lives ? [{ label: t('Lives'), hearts: lives }] : [];
  switch (m.game) {
    // Co-op: the checkouts this player closed; the lineup's are in the left column.
    case '121': return [text(t('Target'), m.view.target), ...hearts, text(t('Checkouts'), stat(m, i, m.view.coop ? 'ownCheckouts' : 'checkouts'))];
    case 'catch40': return [text(t('Target'), catch40Target(m, i)), text(t('Checkouts'), stat(m, i, 'checkouts'))];
    case 'atc': return [text(t('Done|cleared'), `${Math.min(m.view.progress[i], m.view.targets.length)} / ${m.view.targets.length}`), text(t('Darts'), stat(m, i, 'darts'))];
    case 'fullboard': return [text(t('Done|cleared'), `${m.view.cleared[i].length} / 20`), text(t('Darts'), stat(m, i, 'darts'))];
    case 'shanghai': return [text(t('Hits'), stat(m, i, 'hits')), text(t('Shanghais'), stat(m, i, 'shanghais'))];
    case 'killer': {
      // Target Any: the number is the tile's score, so before the status the cell counts the charge.
      if (m.options.target === 'doubles') return [text(m.view.killer[i] ? t('Killer') : t('Double'), `D${m.view.numbers[i]}`), ...hearts];
      return [m.view.killer[i] ? text(t('Killer'), m.view.numbers[i]) : text(t('Charge'), `${m.view.charge[i]} / ${CHARGE}`), ...hearts];
    }
    case 'knockout': return m.view.rows[i].out ? [text('', t('Out|tile'))] : hearts;
    case 'glass': return [...(m.view.rows[i].out ? [text('', t('Out|tile'))] : []), text(t('Overflows'), m.view.overflows[i])];
    case 'hol': return [...pointsCell(m, i), ...(m.view.rows[i].out ? [text('', t('Out|tile'))] : hearts)];
    case 'gotcha': return [...pointsCell(m, i), text(t('Left|score'), m.options.target - m.view.totals[i])];
    case 'randomco': return [m.view.coop ? text(t('Number'), m.view.number) : text(t('Left|score'), m.view.left[i])];
    default: return m.view.rows[i].meta ? [text('', m.view.rows[i].meta)] : [];
  }
}

/** The key value of the one-line tile (5+ players): X01 set and leg dots, the hearts, Catch 40's target; none in the rest. */
export function tileKey(m: LiveMatch, i: number): Cell[] {
  if (sideRemovedNote(m, i)) return [];
  if (isX01(m)) return x01Cells(m, i).filter(c => c.label !== t('Avg')).map(c => ({ ...c, label: c.label[0] }));
  const lives = livesOf(m, i);
  const points = pointsCell(m, i).map(c => ({ ...c, label: c.label[0] }));
  if (lives) return [...points, ...(m.view.rows[i].out ? [] : [{ label: '', hearts: lives }])];
  if (m.game === 'catch40') return [text(t('Target'), catch40Target(m, i))];
  return points;
}

const clamp = (x: number) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);

/** Has player `i` already thrown in the round on screen? Before the player throwing in the playing order. */
const playedThisRound = (m: LiveMatch, i: number) => {
  const order = playOrder(m);
  return order.indexOf(i) < order.indexOf(m.view.current);
};

/** How far player `i` is towards the end of the game, 0–1, for the bar at the bottom of the tile (docs/UI.md, Pasek postępu). */
export function tileProgress(m: LiveMatch, i: number): number {
  if (isX01(m)) return clamp((m.options.startScore - m.view.scores[i]) / m.options.startScore);
  switch (m.game) {
    // Targets cleared against the office record: empty without one.
    case '121': {
      const raw = m.record?.raw;
      return raw == null ? 0 : clamp((m.view.target - START_TARGET) / (raw - START_TARGET + 1));
    }
    case 'catch40': return clamp(m.view.progress[i] / m.view.targets);
    case 'atc': case 'fullboard': case 'football': case 'hare': return clamp(boardProgress(m, i) ?? 0);
    case 'shanghai': return clamp((m.view.round - 1 + (playedThisRound(m, i) ? 1 : 0)) / m.options.rounds);
    case 'bobs27': return clamp(m.view.done[i] / BOBS_ROUNDS);
    case 'freethrow': return m.options.visits ? clamp(Math.floor(stat(m, i, 'darts') / 3) / m.options.visits) : 0;
    case 'bullseye': return clamp(m.view.points[i] / m.options.firstTo);
    case 'killer': return m.roster.length > 1 ? clamp(m.view.rows.filter((r, k) => k !== i && r.out).length / (m.roster.length - 1)) : 0;
    case 'gotcha': return clamp(m.view.totals[i] / m.options.target);
    case 'randomco': return clamp((m.view.number - m.view.left[i]) / m.view.number);
    case 'knockout': case 'hol': case 'glass': { const l = livesOf(m, i)!; return clamp(l.lives / l.max); }
    case 'closest': case 'survivor': return clamp((m.view.round - 1 + (playedThisRound(m, i) ? 1 : 0)) / m.view.rounds);
    case 'halveit': return clamp((m.view.round + (playedThisRound(m, i) ? 1 : 0)) / m.view.targets.length);
    case 'cricket': return clamp(m.view.marks[i].filter(n => n >= 3).length / m.view.sectors.length);
    default: return 0;
  }
}

/** The tile's score: X01's score left, the game's row value elsewhere; Hare and Hounds' "12 / 20" split for the small total. */
export function tileScore(m: LiveMatch, i: number): { value: string; of: string | null } {
  if (isX01(m)) return { value: String(m.view.scores[i]), of: null };
  const [value, of] = m.view.rows[i].value.split(' / ');
  return { value, of: of ?? null };
}

/** This turn in the strip under the scene: the number only, grey at 0, BUST in red (docs/UI.md, Pasek lotek). */
export function turnValue(m: LiveMatch): { text: string; tone: '' | 'zero' | 'bust' } {
  const n = (x: number, s = String(x)) => ({ text: s, tone: x === 0 ? 'zero' as const : '' as const });
  if (isX01(m)) return m.view.visit.bust ? { text: t('BUST'), tone: 'bust' } : n(m.view.visit.total);
  if (m.game === 'cricket') return n(m.view.visitMarks);
  if (m.game === 'bullseye') return n(m.view.visitPoints, signed(m.view.visitPoints, true));
  if (m.game === 'bobs27') return n(m.view.delta, signed(m.view.delta, true));
  if (m.game === 'snakes' || m.game === 'survivor') { const x = visitScored(m) ?? 0; return n(x, signed(x, true)); }
  if (m.game === 'glass') { const x = visitScored(m) ?? 0; return n(x, t('{n} ml', { n: x })); }
  const scored = visitScored(m);
  return n(scored ?? m.view.visit.good.filter(Boolean).length);
}

/** The left column of the player throwing (docs/UI.md, Lewa kolumna): the label over the big number, and up to 6 stats. */
export interface PlayerPanel {
  label: string | null;
  /** The label speaks of a target: orange. */
  aim: boolean;
  big: string;
  /** Full Board's "of 20" next to the big number. */
  of: string | null;
  stats: [string, string][];
}

export function playerPanel(m: LiveMatch, board: boolean): PlayerPanel {
  const p = m.view.current;
  if (isX01(m)) {
    // In a team match the score is the team's, the figures the thrower's, and the team's average comes first (docs/DRUZYNY.md#ekran-wyników).
    const st = m.view.stats[throwing(m)];
    const first: [string, string] = m.view.teams ? [t('Team avg'), fmtAvg(m.view.teamStats[p].matchAvg)] : [t('Leg avg'), fmtAvg(st.legAvg)];
    return {
      label: t('Left|score'), aim: false, big: String(m.view.scores[p]), of: null,
      stats: [first, [t('Match avg'), fmtAvg(st.matchAvg)], [t('Best visit'), st.bestVisit ? String(st.bestVisit) : '–'], [t('60+'), String(st.c60)], [t('80+'), String(st.c80)], [t('100+'), String(st.c100)]],
    };
  }
  // Co-op: the lineup's figures (121 and Random Checkouts keep the attempts there), a player has only their own darts.
  const stats = (board ? boardStats(m as never) : gameStats(m.game, m.view.team ?? m.view.stats[p] ?? {}).map(([l, v]) => [tr(l), v] as [string, string])).slice(0, 6);
  const v = m.view;
  switch (m.game) {
    case '121': return { label: t('Left of {n}', { n: m.view.target }), aim: true, big: v.hero.big, of: null, stats };
    case 'catch40': return { label: /\d/.test(v.hero.caption) ? t('Left of {n}', { n: m.view.target }) : v.hero.caption, aim: true, big: v.hero.big, of: null, stats };
    case 'fullboard': return { label: boardCaption(m), aim: false, big: String(m.view.cleared[p].length), of: '/ 20', stats };
    case 'hare': return { label: t('Gap'), aim: false, big: String(m.view.gap), of: null, stats };
    default: return { label: board ? boardCaption(m as never) : v.hero.caption || null, aim: false, big: v.hero.big, of: null, stats };
  }
}

/** The record panel's own number (docs/UI.md, Panel rekordu): what this game counts towards its record so far. */
export function recordNow(m: MiniMatch): { label: string; value: number | null } {
  const p = m.view.current;
  switch (m.game) {
    case '121': return { label: t('Cleared'), value: m.view.scores[0] ?? null };
    case 'catch40': case 'shanghai': case 'bobs27': case 'bullseye': return { label: t('Points'), value: m.view.points[p] };
    case 'atc': case 'fullboard': return { label: t('Darts'), value: m.view.teamDarts ?? stat(m, p, 'darts') };
    case 'cricket': return { label: t('Darts'), value: stat(m, p, 'darts') };
    default: return { label: t('Now'), value: m.view.scores[p] ?? null };
  }
}

