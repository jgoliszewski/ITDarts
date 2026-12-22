// Match summary (docs/UI.md, Podsumowanie meczu): numbers and dart positions of one match, guests included. Pure.
import { t } from './i18n.ts';
import { MARK_BUCKETS } from './cricket.ts';
import type { CheckoutRow, RcView } from './randomco.ts';
import type { GameId, Removed } from './turns.ts';
import type { LegRecord } from './x01/engine.ts';
import type { CheckOut } from './x01/rules.ts';
import type { X01Stats } from './x01/stats.ts';
import { x01Stats } from './x01/stats.ts';
import { teamName } from './teams.ts';

/** The keys a team's players add up: Cricket's darts, marks, visits by marks and White Horses. */
const SUMMED = ['darts', 'marks', ...MARK_BUCKETS.map(n => `marks${n}`), 'whiteHorses'];

/** Where one player's darts landed: board coords (1 = 170 mm, y up), darts without a position, and visits thrown. */
export interface PlayerHeat {
  darts: [number, number][];
  noPos: number;
  visits: number;
}

export interface MatchReport {
  game: GameId;
  description: string;
  kicker: string;
  title: string;
  line: string;
  /** Players in the comparison: those removed from the match last (docs/UI.md#wycofanie-gracza). */
  names: string[];
  /** Player ids as in `names`, null for a guest: a solo summary compares with the player's own history. */
  ids: (number | null)[];
  /** Per player, as in `names`: removed from the match, shown greyed with “Left” and no place. */
  left: boolean[];
  heat: PlayerHeat[];
  x01: X01Stats[] | null;
  /** The minigame's own per-player totals, as kept in history. */
  totals: Record<string, number>[] | null;
  /** Co-op: the lineup's numbers, shown above the players' own share; null in other matches. */
  team: Record<string, number> | null;
  /** Random Checkouts: every number drawn, `closer` as an index into `names`; null in other games. */
  checkouts: CheckoutRow[] | null;
  /** A team match (docs/DRUZYNY.md): the teams by name and their X01 numbers, above the players' own share; null otherwise. */
  teams: { names: string[]; x01: X01Stats[] | null; totals: Record<string, number>[] | null } | null;
}

/**
 * What the report reads of the match: a minigame's or X01's view as it is live, or the same rebuilt from history
 * (server/stats.ts, `match`), where the result sentence, the co-op lineup's numbers and Random Checkouts' list are not kept.
 */
export type ReportView =
  | { winners: number[]; result: string; stats: Record<string, number>[] | null; team?: Record<string, number> | null; removed: Removed[]; teams?: number[][] | null; history?: RcView['history'] }
  | { sets: number[]; legs: number[]; matchWinner: number | null; removed: Removed[]; teams: number[][] | null };

/** Each visit is a walk to the board and back. */
export const walked = (visits: number, ocheMeters: number) => Math.round(visits * 2 * ocheMeters * 10) / 10;

export function heatOf(legs: LegRecord[], players: number): PlayerHeat[] {
  const out = Array.from({ length: players }, (): PlayerHeat => ({ darts: [], noPos: 0, visits: 0 }));
  for (const leg of legs) for (const v of leg.visits) {
    const h = out[v.player];
    h.visits++;
    for (const d of v.darts) {
      if (d.coords) h.darts.push([Math.round(d.coords.x * 1e4) / 1e4, Math.round(d.coords.y * 1e4) / 1e4]);
      else h.noPos++;
    }
  }
  return out;
}

/** X01 numbers per player; with `sideOf` (a team match) a leg is won by the team, and First 9 and Best leg are left out. */
export function x01Of(legs: LegRecord[], players: number, checkOut: CheckOut, startScore: number, sideOf?: number[]): X01Stats[] {
  const same = (a: number | null, p: number) => a !== null && (sideOf ? sideOf[a] === sideOf[p] : a === p);
  return Array.from({ length: players }, (_, p) => x01Stats(legs.flatMap((leg, legId) => leg.visits.filter(v => v.player === p).map(v => ({
    legId,
    legFinished: leg.winner !== null,
    legWon: same(leg.winner, p),
    team: !!sideOf,
    startScore,
    visitNo: v.visitNo,
    start: v.start,
    scored: v.scored,
    bust: v.bust,
    checkout: v.checkout,
    dartsCount: v.dartsCount,
    darts: v.darts.map(d => d.dart),
    checkOut,
  })))));
}

export function matchReport(m: {
  game: GameId;
  description: string;
  names: string[];
  /** Player ids in roster order, null for a guest; unknown ids count as guests. */
  ids?: (number | null)[];
  legs: LegRecord[];
  view: ReportView;
  checkOut: CheckOut | null;
  /** The X01 start score; ignored without `checkOut`. */
  startScore?: number;
  ended: boolean;
}): MatchReport {
  const n = m.names.length;
  const heat = heatOf(m.legs, n);
  let kicker: string, title: string, line: string;
  if ('winners' in m.view) {
    const w = m.view.winners;
    kicker = m.ended ? t('MATCH ENDED') : w.length > 1 ? t('SHARED WIN') : w.length === 1 ? t('WINNER') : t('GAME OVER');
    const v = m.view;
    title = w.length ? w.map(i => (v.teams ? teamName(v.teams[i].map(p => m.names[p])) : m.names[i])).join(' & ') : n > 1 ? t('Team') : m.names[0];
    line = m.view.result;
  } else {
    const v = m.view;
    const sets = v.sets.some(s => s > 0);
    const won = sets ? v.sets : v.legs;
    // An ended match with no leg won has no score to show.
    line = won.some(x => x > 0) ? [...won].sort((a, b) => b - a).join('–') : '';
    const best = Math.max(...v.legs);
    const leader = v.matchWinner ?? (v.legs.filter(x => x === best).length === 1 ? v.legs.indexOf(best) : null);
    // The same words as the minigames (docs/UI.md, Start i koniec meczu).
    kicker = m.ended ? t('MATCH ENDED') : t('WINNER');
    const sides = v.teams ? v.teams.map(ps => teamName(ps.map(p => m.names[p]))) : m.names;
    title = !m.ended && leader !== null ? sides[leader] : sides.join(' vs ');
  }
  const gone = (i: number) => m.view.removed[i] === 'match';
  const at = [...m.names.keys()].sort((a, b) => Number(gone(a)) - Number(gone(b)));
  const teams = ('teams' in m.view ? m.view.teams : null) ?? null;
  const sideOf = teams ? m.names.map((_, p) => teams.findIndex(ps => ps.includes(p))) : undefined;
  const x01 = m.checkOut ? x01Of(m.legs, n, m.checkOut, m.startScore ?? 501, sideOf) : null;
  // The teams' own numbers: the legs as if each team were one player.
  const teamLegs = sideOf && m.legs.map(l => ({ ...l, winner: l.winner === null ? null : sideOf[l.winner], visits: l.visits.map(x => ({ ...x, player: sideOf[x.player] })) }));
  const totals = 'winners' in m.view ? m.view.stats : null;
  return {
    game: m.game,
    description: m.description,
    kicker,
    title,
    line,
    names: at.map(i => m.names[i]),
    ids: at.map(i => m.ids?.[i] ?? null),
    left: at.map(gone),
    heat: at.map(i => heat[i]),
    x01: x01 && at.map(i => x01[i]),
    totals: totals && at.map(i => totals[i]),
    team: ('winners' in m.view && m.view.team) || null,
    checkouts: m.game === 'randomco' && 'history' in m.view && m.view.history ? m.view.history.map(c => ({ ...c, closer: c.closer === null ? null : at.indexOf(c.closer) })) : null,
    teams: teams && {
      names: teams.map(ps => teamName(ps.map(p => m.names[p]))),
      x01: m.checkOut && teamLegs ? x01Of(teamLegs, teams.length, m.checkOut, m.startScore ?? 501) : null,
      // Cricket: points and closed sectors are the team's already, darts, marks, visits by marks and White Horses add up,
      // the best visit is its best.
      totals: totals && teams.map(ps => ({
        ...totals[ps[0]],
        ...Object.fromEntries(SUMMED.filter(k => k in totals[ps[0]]).map(k => [k, ps.reduce((a, p) => a + (totals[p][k] ?? 0), 0)])),
        bestVisit: Math.max(...ps.map(p => totals[p].bestVisit ?? 0)),
      })),
    },
  };
}
