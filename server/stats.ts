// Read-only statistics over stored history (docs/STATYSTYKI.md). Computed on demand, no cache.
import type { Dart } from '../games/darts.ts';
import { t, tn } from '../games/i18n.ts';
import type { GameId } from '../games/index.ts';
import { GAMES, GAME_GROUPS, MAX_PLAYERS } from '../games/index.ts';
import type { X01Options, X01Stats } from '../games/x01/index.ts';
import { x01Stats } from '../games/x01/index.ts';
import type { Db } from './db.ts';
import type { ReportView } from '../games/report.ts';
import { matchReport, walked } from '../games/report.ts';
import type { LegRecord } from '../games/x01/engine.ts';
import type { Removed } from '../games/turns.ts';
import type { GameStatsResponse, GameTotals, GameWindow, H2HResponse, HeatResponse, HomeHighlights, LobbyRecord, MatchDetails, MonthHighlights, PlayerListItem, PlayerStatsResponse, RecentMatch, RecordTable, StatsWindow } from './protocol.ts';
import { resultValue } from './db.ts';
import { matchTeams, sidesOf, teamName } from '../games/teams.ts';

export const WINDOWS: StatsWindow[] = ['7d', '30d', '90d', '365d', 'all', 'l10', 'l100'];

const DAY = 24 * 60 * 60 * 1000;

export const parseWindow = (w: unknown): StatsWindow => (WINDOWS.includes(w as StatsWindow) ? (w as StatsWindow) : '30d');

function since(w: StatsWindow, now: number): number {
  const days = { '7d': 7, '30d': 30, '90d': 90, '365d': 365 }[w as '7d'];
  return days ? now - days * DAY : 0;
}

/** Time bounds of the window, or of the period of the same length right before it (`[now - 2d, now - d)`). */
function bounds(w: StatsWindow, now: number, prev: boolean): { from: number; to: number | null } {
  const from = since(w, now);
  return prev && from ? { from: now - 2 * (now - from), to: from } : { from, to: null };
}

/** A previous Okno needs this many legs (minigames: matches) to be worth comparing with. */
const MIN_PREVIOUS = 3;
/** Checkout % is compared only when both Okna have this many checkout attempts: one hit out of one is no 100%. */
const MIN_CHECKOUT_ATTEMPTS = 10;

const legLimit = (w: StatsWindow) => (w === 'l10' ? 10 : w === 'l100' ? 100 : null);

interface VisitRow {
  id: number;
  leg_id: number;
  match_id: number;
  ended_at: number;
  finished: number;
  won: number;
  visit_no: number;
  score_before: number;
  scored: number;
  bust: number;
  checkout: number;
  darts_count: number;
  options: string;
}

/** Variants by label, numbers as numbers: 5, 10, 20, 40 targets, 7 before 20 rounds. */
const byLabel = (a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label, undefined, { numeric: true });

export class Stats {
  constructor(private db: Db, private now = () => Date.now(), private ocheMeters = 2.37) {}

  /** Leg ids in the window for one player (null means: no leg limit). Minigames have one leg per match. */
  private legIds(playerId: number, w: StatsWindow, game: GameId = 'x01', prev = false): number[] | null {
    const n = legLimit(w);
    if (n === null) return null;
    return (this.db.sql.prepare(`
      SELECT v.leg_id AS id FROM visits v JOIN legs l ON l.id = v.leg_id JOIN matches m ON m.id = l.match_id
      WHERE v.player_id = ? AND m.game = ?
      GROUP BY v.leg_id ORDER BY MAX(v.at) DESC LIMIT ? OFFSET ?`).all(playerId, game, n, prev ? n : 0) as { id: number }[]).map(r => r.id);
  }

  /** Where each player's darts landed in one game, and how far they walked (docs/UI.md, Heatmapa). */
  heat(ids: number[], game: GameId, w: StatsWindow): HeatResponse {
    return ids.flatMap(id => {
      const player = this.db.player(id);
      if (!player) return [];
      const legs = this.legIds(id, w, game);
      const where = ['v.player_id = ?', 'm.game = ?'];
      const args: (number | string)[] = [id, game];
      if (legs) where.push(`v.leg_id IN (${legs.map(() => '?').join(',') || 'NULL'})`), args.push(...legs);
      else if (since(w, this.now())) where.push('v.at >= ?'), args.push(since(w, this.now()));
      const from = `FROM visits v JOIN legs l ON l.id = v.leg_id JOIN matches m ON m.id = l.match_id WHERE ${where.join(' AND ')}`;
      const visits = (this.db.sql.prepare(`SELECT COUNT(*) AS n ${from}`).get(...args) as { n: number }).n;
      const rows = this.db.sql.prepare(`SELECT d.x, d.y FROM darts d WHERE d.visit_id IN (SELECT v.id ${from})`).all(...args) as { x: number | null; y: number | null }[];
      const darts = rows.filter(r => r.x !== null && r.y !== null).map(r => [r.x, r.y] as [number, number]);
      return [{ player, heat: { darts, noPos: rows.length - darts.length, visits }, distance: walked(visits, this.ocheMeters) }];
    });
  }

  private visits(playerId: number, w: StatsWindow, matchIds?: number[], prev = false): VisitRow[] {
    const legs = this.legIds(playerId, w, 'x01', prev);
    const where = ['v.player_id = ?', "m.game = 'x01'"];
    const args: (number | string)[] = [playerId];
    const { from, to } = bounds(w, this.now(), prev);
    if (legs) where.push(`v.leg_id IN (${legs.map(() => '?').join(',') || 'NULL'})`), args.push(...legs);
    else if (from) where.push('v.at >= ?'), args.push(from);
    if (!legs && to) where.push('v.at < ?'), args.push(to);
    if (matchIds) where.push(`m.id IN (${matchIds.map(() => '?').join(',') || 'NULL'})`), args.push(...matchIds);
    return this.db.sql.prepare(`
      SELECT v.id, v.leg_id, l.match_id, m.ended_at, (l.winner_position IS NOT NULL) AS finished,
        EXISTS (SELECT 1 FROM match_players mp WHERE mp.match_id = l.match_id AND mp.position = l.winner_position AND mp.player_id = v.player_id) AS won, v.visit_no, v.score_before, v.scored,
        v.bust, v.checkout, v.darts_count, m.options
      FROM visits v JOIN legs l ON l.id = v.leg_id JOIN matches m ON m.id = l.match_id
      WHERE ${where.join(' AND ')} ORDER BY v.id`).all(...args) as unknown as VisitRow[];
  }

  private dartsFor(visitIds: number[]): Map<number, Dart[]> {
    const map = new Map<number, Dart[]>();
    if (visitIds.length === 0) return map;
    // Chunked to stay below SQLite's parameter limit.
    for (let i = 0; i < visitIds.length; i += 500) {
      const chunk = visitIds.slice(i, i + 500);
      const rows = this.db.sql.prepare(`SELECT visit_id, n, m FROM darts WHERE visit_id IN (${chunk.map(() => '?').join(',')}) ORDER BY visit_id, idx`)
        .all(...chunk) as { visit_id: number; n: number; m: 1 | 2 | 3 }[];
      for (const r of rows) {
        const list = map.get(r.visit_id) ?? [];
        list.push({ n: r.n, m: r.m });
        map.set(r.visit_id, list);
      }
    }
    return map;
  }

  private statVisits(playerId: number, w: StatsWindow, matchIds?: number[], prev = false) {
    const rows = this.visits(playerId, w, matchIds, prev);
    const darts = this.dartsFor(rows.map(r => r.id));
    const opts = new Map<string, X01Options>();
    return rows.map(r => {
      if (!opts.has(r.options)) opts.set(r.options, JSON.parse(r.options));
      return {
        matchId: r.match_id,
        endedAt: r.ended_at,
        legId: r.leg_id,
        legFinished: !!r.finished,
        legWon: !!r.won,
        startScore: opts.get(r.options)!.startScore,
        visitNo: r.visit_no,
        start: r.score_before,
        scored: r.scored,
        bust: !!r.bust,
        checkout: !!r.checkout,
        dartsCount: r.darts_count,
        darts: darts.get(r.id) ?? [],
        checkOut: opts.get(r.options)!.checkOut,
        team: Array.isArray(opts.get(r.options)!.teams),
      };
    });
  }

  private x01(playerId: number, w: StatsWindow, matchIds?: number[]) {
    const visits = this.statVisits(playerId, w, matchIds);
    return { stats: x01Stats(visits), matchIds: [...new Set(visits.map(v => v.matchId))], visits };
  }

  /**
   * Average, First 9 and Checkout % of the Okno before this one; null for All time, for an Okno with no leg of its own,
   * and for fewer than 3 legs there. Checkout % alone is null with fewer than 10 checkout attempts in either Okno.
   */
  private previousX01(playerId: number, w: StatsWindow, current: X01Stats): PlayerStatsResponse['previous'] {
    if (w === 'all' || !current.legs) return null;
    const p = x01Stats(this.statVisits(playerId, w, undefined, true));
    if (p.legs < MIN_PREVIOUS) return null;
    const enough = Math.min(p.checkoutAttempts, current.checkoutAttempts) >= MIN_CHECKOUT_ATTEMPTS;
    return { avg: p.avg, first9: p.first9, checkoutPct: enough ? p.checkoutPct : null };
  }

  /**
   * The player's Average in every X01 match of the Okno, oldest first. A match cut by the edge of the Okno counts
   * with the visits inside it only, like the figures above the chart (docs/STATYSTYKI.md, Progres).
   */
  private trend(visits: ReturnType<Stats['statVisits']>): PlayerStatsResponse['trend'] {
    const byMatch = new Map<number, typeof visits>();
    for (const v of visits) byMatch.set(v.matchId, [...(byMatch.get(v.matchId) ?? []), v]);
    return [...byMatch].flatMap(([matchId, vs]) => {
      const a = x01Stats(vs).avg;
      return a === null ? [] : [{ matchId, endedAt: vs[0].endedAt, avg: a }];
    }).sort((a, b) => a.endedAt - b.endedAt || a.matchId - b.matchId);
  }

  /**
   * Adds the Okno as a condition on matches `m`: a time Okno is the matches ended inside it, a leg Okno the X01
   * matches of those legs (`x01MatchIds`), or no condition when null (a minigame plays one leg per match).
   */
  private inWindow(w: StatsWindow, x01MatchIds: number[] | null, where: string[], args: (number | string)[]) {
    if (legLimit(w)) {
      if (x01MatchIds) where.push(`m.id IN (${x01MatchIds.map(() => '?').join(',') || 'NULL'})`), args.push(...x01MatchIds);
    } else if (since(w, this.now())) where.push('m.ended_at >= ?'), args.push(since(w, this.now()));
  }

  /** Matches that count for winrate and head-to-head, within the window. */
  private resultMatches(playerId: number, w: StatsWindow, x01MatchIds: number[]) {
    const where = ['mp.player_id = ?', 'mp.removed = 0', 'm.counts_results = 1', "m.game = 'x01'"];
    const args: number[] = [playerId];
    this.inWindow(w, x01MatchIds, where, args);
    return this.db.sql.prepare(`
      SELECT m.id, (m.winner_position = mp.position) AS won FROM matches m JOIN match_players mp ON mp.match_id = m.id
      WHERE ${where.join(' AND ')}`).all(...args) as { id: number; won: number }[];
  }

  player(playerId: number, w: StatsWindow): PlayerStatsResponse | null {
    const player = this.db.player(playerId);
    if (!player) return null;
    const { stats, matchIds, visits } = this.x01(playerId, w);
    const results = this.resultMatches(playerId, w, matchIds);
    const won = results.filter(r => r.won).length;

    const recent = this.recent(playerId, 'x01', w, matchIds);

    const ids = results.map(r => r.id);
    const opponents = ids.length === 0 ? [] : (this.db.sql.prepare(`
      SELECT p.id, p.name, COUNT(*) AS played, SUM(m.winner_position = me.position) AS won
      FROM matches m JOIN match_players me ON me.match_id = m.id AND me.player_id = ?
      JOIN match_players o ON o.match_id = m.id AND o.position != me.position AND o.removed = 0 JOIN players p ON p.id = o.player_id
      WHERE m.id IN (${ids.map(() => '?').join(',')})
      GROUP BY p.id ORDER BY played DESC`).all(playerId, ...ids) as { id: number; name: string; played: number; won: number }[]);

    return {
      player,
      window: w,
      x01: stats,
      previous: this.previousX01(playerId, w, stats),
      trend: this.trend(visits),
      results: { played: results.length, won, winrate: results.length ? Math.round((won / results.length) * 1000) / 10 : null },
      recent,
      opponents,
    };
  }

  /**
   * The player's last 10 matches of one game in the Okno, newest first. A leg Okno is the X01 matches of those legs
   * (`x01MatchIds`); in a minigame, one leg per match, simply the last matches. Opponents in their playing order, null
   * when solo; the score from the player's side: own legs first in X01, the result in minigames.
   */
  private recent(playerId: number, game: GameId, w: StatsWindow, x01MatchIds: number[] = []): RecentMatch[] {
    const where = ['mp.player_id = ?', 'm.game = ?'];
    const args: (number | string)[] = [playerId, game];
    this.inWindow(w, game === 'x01' ? x01MatchIds : null, where, args);
    const rows = this.db.sql.prepare(`
      SELECT m.id, m.ended_at, m.options, m.status, m.winner_position, mp.position, mp.won, mp.removed, mp.score, mp.legs_won, mp.stats,
        (SELECT COUNT(*) FROM match_players c WHERE c.match_id = m.id) AS players,
        (SELECT GROUP_CONCAT(COALESCE(p2.name, o.guest_name), ', ' ORDER BY o.position) FROM match_players o LEFT JOIN players p2 ON p2.id = o.player_id
          WHERE o.match_id = m.id AND o.position != mp.position) AS opponents,
        (SELECT GROUP_CONCAT(o.legs_won, '–' ORDER BY o.position != mp.position, o.position) FROM match_players o WHERE o.match_id = m.id) AS legs
      FROM matches m JOIN match_players mp ON mp.match_id = m.id
      WHERE ${where.join(' AND ')} ORDER BY m.ended_at DESC LIMIT 10`).all(...args) as
      { id: number; ended_at: number; options: string; status: string; winner_position: number | null; position: number; won: number | null; removed: number; score: number | null; legs_won: number; stats: string | null; players: number; opponents: string | null; legs: string }[];
    const g = GAMES[game];
    return rows.map(r => {
      const options = g.normalizeOptions(JSON.parse(r.options));
      const teams = this.teamLine(r.id, matchTeams(game, options, r.players), r.players, r.position);
      return {
        id: r.id,
        endedAt: r.ended_at,
        description: g.describe(options, r.players),
        opponents: teams?.opponents ?? r.opponents,
        result: r.removed ? 'left' : r.status === 'ended' ? 'saved' : r.won ? 'won' : r.winner_position === null && !teams?.decided ? 'played' : 'lost',
        score: game === 'x01' ? teams?.legs ?? r.legs : resultValue(game, options, r),
      };
    });
  }

  /**
   * One saved match as the summary shown after it (docs/STATYSTYKI.md#szczegóły-meczu-z-historii), from what the database
   * keeps: no replay. The minigames' line is each player's result as the lobby shows it, since the game's sentence is not stored.
   */
  match(id: number): MatchDetails | null {
    const m = this.db.sql.prepare('SELECT id, game, options, ended_at, status FROM matches WHERE id = ?').get(id) as
      { id: number; game: GameId; options: string; ended_at: number; status: 'finished' | 'ended' } | undefined;
    if (!m || !(m.game in GAMES)) return null;
    const game = GAMES[m.game];
    const options = game.normalizeOptions(JSON.parse(m.options));
    const players = this.db.sql.prepare(`
      SELECT mp.player_id AS playerId, COALESCE(p.name, mp.guest_name) AS name, mp.won, mp.legs_won, mp.sets_won, mp.score, mp.removed, mp.stats
      FROM match_players mp LEFT JOIN players p ON p.id = mp.player_id WHERE mp.match_id = ? ORDER BY mp.position`).all(id) as
      { playerId: number | null; name: string; won: number; legs_won: number; sets_won: number; score: number | null; removed: number; stats: string | null }[];
    const n = players.length;
    const S = sidesOf(matchTeams(m.game, options, n), n);
    const teams = S.teams ? S.members : null;
    const removed = players.map((p): Removed => (p.removed ? 'match' : null));
    // Per side: a team's players all carry its legs, sets and win.
    const bySide = (x: number[]) => S.members.map(ps => x[ps[0]]);
    const won = S.members.flatMap((ps, s) => (ps.some(p => players[p].won) ? [s] : []));
    const x01 = m.game === 'x01';
    let view: ReportView, missing: string[] = [];
    if (x01) {
      view = { sets: bySide(players.map(p => p.sets_won)), legs: bySide(players.map(p => p.legs_won)), matchWinner: won.length === 1 ? won[0] : null, removed, teams };
    } else {
      const stats = players.map(p => (p.stats ? (JSON.parse(p.stats) as Record<string, number>) : {}));
      // The keys the game writes from the first dart; `place` is missing too from a match ended undecided.
      const kept = Object.keys(game.view([], n, options as never).stats?.[0] ?? {}).filter(k => k !== 'place');
      missing = kept.filter(k => stats.every(x => !(k in x)));
      // In the order of the report: players who left last.
      const at = [...players.keys()].sort((a, b) => players[a].removed - players[b].removed);
      // Cricket keeps no result of its own for the lobby: its points are the result.
      const value = (i: number) => (m.game === 'cricket' && stats[i].points !== undefined ? String(stats[i].points) : resultValue(m.game, options, players[i]));
      const results = at.map(i => ({ name: players[i].name, value: value(i) })).filter(r => r.value && r.value !== t('Won'));
      const result = n === 1 ? results[0]?.value ?? '' : results.map(r => `${r.name} ${r.value}`).join(' · ');
      view = { winners: won, result, stats, removed, teams };
    }
    const report = matchReport({
      game: m.game, description: game.describe(options as never, n), names: players.map(p => p.name), ids: players.map(p => p.playerId),
      legs: this.legsOf(id, players.map(p => p.playerId)), view, ended: m.status === 'ended',
      checkOut: x01 ? (options as X01Options).checkOut : null, startScore: x01 ? (options as X01Options).startScore : undefined,
    });
    return { id, endedAt: m.ended_at, report, missing, guests: x01 && players.some(p => p.playerId === null) };
  }

  /** The stored legs of a match with their visits and darts; a visit's player is his roster index, guests have none. */
  private legsOf(matchId: number, ids: (number | null)[]): LegRecord[] {
    const legs = this.db.sql.prepare('SELECT id, set_no, leg_no, starter_position, winner_position FROM legs WHERE match_id = ? ORDER BY id').all(matchId) as
      { id: number; set_no: number; leg_no: number; starter_position: number; winner_position: number | null }[];
    const visits = this.db.sql.prepare(`
      SELECT v.id, v.leg_id, v.player_id, v.visit_no, v.score_before, v.scored, v.bust, v.checkout, v.darts_count
      FROM visits v JOIN legs l ON l.id = v.leg_id WHERE l.match_id = ? ORDER BY v.id`).all(matchId) as
      { id: number; leg_id: number; player_id: number; visit_no: number; score_before: number; scored: number; bust: number; checkout: number; darts_count: number }[];
    const darts = this.db.sql.prepare(`
      SELECT d.visit_id, d.n, d.m, d.x, d.y, d.at FROM darts d JOIN visits v ON v.id = d.visit_id JOIN legs l ON l.id = v.leg_id
      WHERE l.match_id = ? ORDER BY d.visit_id, d.idx`).all(matchId) as { visit_id: number; n: number; m: 1 | 2 | 3; x: number | null; y: number | null; at: number }[];
    const byVisit = new Map<number, LegRecord['visits'][number]['darts']>();
    for (const d of darts) {
      const list = byVisit.get(d.visit_id) ?? [];
      list.push({ dart: { n: d.n, m: d.m }, ...(d.x === null || d.y === null ? {} : { coords: { x: d.x, y: d.y } }), at: d.at });
      byVisit.set(d.visit_id, list);
    }
    return legs.map(l => ({
      set: l.set_no, legNo: l.leg_no, starter: l.starter_position, winner: l.winner_position,
      visits: visits.filter(v => v.leg_id === l.id).map(v => ({
        player: ids.indexOf(v.player_id), visitNo: v.visit_no, start: v.score_before, scored: v.scored, bust: !!v.bust, checkout: !!v.checkout,
        dartsCount: v.darts_count, darts: byVisit.get(v.id) ?? [],
      })),
    }));
  }

  /** A team match from one player's side (docs/DRUZYNY.md#historia-i-lobby): the other teams by name, the legs of his team first. */
  private teamLine(matchId: number, teams: number[] | undefined, players: number, position: number) {
    const S = sidesOf(teams, players);
    if (!S.teams) return null;
    const rows = this.db.sql.prepare(`
      SELECT COALESCE(p.name, mp.guest_name) AS name, mp.legs_won, mp.won FROM match_players mp LEFT JOIN players p ON p.id = mp.player_id
      WHERE mp.match_id = ? ORDER BY mp.position`).all(matchId) as { name: string; legs_won: number; won: number }[];
    const mine = S.sideOf[position];
    const others = S.members.map((_, s) => s).filter(s => s !== mine);
    return {
      opponents: others.map(s => teamName(S.members[s].map(p => rows[p].name))).join(' · '),
      legs: [mine, ...others].map(s => rows[S.members[s][0]].legs_won).join('–'),
      decided: rows.some(r => r.won),
    };
  }

  h2h(a: number, b: number, w: StatsWindow): H2HResponse | null {
    const pa = this.db.player(a), pb = this.db.player(b);
    if (!pa || !pb || a === b) return null;
    const args: number[] = [a, b];
    let extra = '';
    if (since(w, this.now())) (extra = 'AND m.ended_at >= ?'), args.push(since(w, this.now()));
    const rows = this.db.sql.prepare(`
      SELECT m.id, m.winner_position AS winner, x.position AS pa, y.position AS pb
      FROM matches m JOIN match_players x ON x.match_id = m.id AND x.player_id = ? AND x.removed = 0
      JOIN match_players y ON y.match_id = m.id AND y.player_id = ? AND y.removed = 0
      WHERE m.counts_results = 1 AND m.game = 'x01' ${extra} ORDER BY m.ended_at DESC`).all(...args) as { id: number; winner: number; pa: number; pb: number }[];
    // Leg windows mean "the last N meetings" here.
    const limited = legLimit(w) ? rows.slice(0, legLimit(w)!) : rows;
    const ids = limited.map(r => r.id);
    const avgOf = (p: number) => (ids.length ? this.x01(p, 'all', ids).stats.avg : null);
    return {
      window: w,
      players: [pa, pb],
      played: limited.length,
      wins: [limited.filter(r => r.winner === r.pa).length, limited.filter(r => r.winner === r.pb).length],
      avg: [avgOf(a), avgOf(b)],
    };
  }

  /** One player's rows of one minigame in the Okno, or in the one before it. Leg windows mean "the last N matches": these games have one leg per match. */
  private gameRows(playerId: number, game: GameId, w: StatsWindow, prev = false) {
    const where = ['mp.player_id = ?', 'm.game = ?'];
    const args: (number | string)[] = [playerId, game];
    const n = legLimit(w);
    const { from, to } = bounds(w, this.now(), prev);
    if (!n && from) where.push('m.ended_at >= ?'), args.push(from);
    if (!n && to) where.push('m.ended_at < ?'), args.push(to);
    return this.db.sql.prepare(`
      SELECT mp.stats, m.status, m.counts_results, mp.won, mp.removed, m.variant FROM matches m JOIN match_players mp ON mp.match_id = m.id
      WHERE ${where.join(' AND ')} ORDER BY m.ended_at DESC ${n ? `LIMIT ${n} OFFSET ${prev ? n : 0}` : ''}`).all(...args) as
      { stats: string | null; status: string; counts_results: number; won: number | null; removed: number; variant: string | null }[];
  }

  /**
   * The game's own per-player stats over matches: a key from `best` is a maximum, from `min` a minimum, all others are sums.
   * `having[key]` is the same over the matches that hold the key (docs/STATYSTYKI.md, Skąd są liczby).
   */
  private static totals(rows: { stats: string | null }[]): GameWindow {
    const all = rows.map(r => JSON.parse(r.stats ?? '{}') as Record<string, number>);
    const over = (ms: Record<string, number>[]): GameTotals => {
      const totals: Record<string, number> = {};
      for (const m of ms) for (const [k, v] of Object.entries(m)) {
        totals[k] = !(k in totals) ? v : k.startsWith('best') ? Math.max(totals[k], v) : k.startsWith('min') ? Math.min(totals[k], v) : totals[k] + v;
      }
      return { matches: ms.length, totals };
    };
    const keys = new Set(all.flatMap(m => Object.keys(m)));
    return { ...over(all), having: Object.fromEntries([...keys].map(k => [k, over(all.filter(m => k in m))])) };
  }

  /** A player's results in one minigame: matches, wins, the game's own totals and best result per record variant. */
  game(playerId: number, game: GameId, w: StatsWindow): GameStatsResponse | null {
    const player = this.db.player(playerId);
    if (!player || game === 'x01' || !(game in GAMES)) return null;
    const rows = this.gameRows(playerId, game, w);
    // No comparison with nothing: an empty Okno has no previous either.
    const before = w === 'all' || rows.length === 0 ? [] : this.gameRows(playerId, game, w, true);
    const rec = GAMES[game].record;
    const variants = (this.db.sql.prepare(`
      SELECT DISTINCT m.variant FROM matches m JOIN match_players mp ON mp.match_id = m.id
      WHERE mp.player_id = ? AND m.game = ? AND m.variant IS NOT NULL AND mp.score IS NOT NULL`).all(playerId, game) as { variant: string }[]).map(r => r.variant);
    // Winrate follows X01: finished, two or more players, all registered, nobody tied (matches.counts_results), and the player stayed.
    const versus = rows.filter(r => r.counts_results && !r.removed);
    const versusWon = versus.filter(r => r.won).length;
    return {
      player,
      game,
      window: w,
      // A removed player's darts count in the totals, the match not (docs/UI.md#wycofanie-gracza).
      played: rows.filter(r => !r.removed).length,
      versus: { played: versus.length, won: versusWon, winrate: versus.length ? Math.round((versusWon / versus.length) * 1000) / 10 : null },
      ...Stats.totals(rows),
      previous: before.length < MIN_PREVIOUS ? null : Stats.totals(before),
      bests: !rec ? [] : variants.map(v => {
        const best = this.db.records(v, rec.better, 1, playerId)[0];
        return { label: this.variantLabel(game, v), value: rec.format(best.value) };
      }).sort(byLabel),
      recent: this.recent(playerId, game, w),
    };
  }

  /**
   * The lobby's records (D6): the best result of every minigame variant played, in the order of the game groups and
   * by label within a game, with the options of the record's match so the lobby can set the same game up again.
   * The phone lists all of them.
   */
  lobbyRecords(): LobbyRecord[] {
    const order = GAME_GROUPS.flatMap(g => g.ids);
    return this.playedVariants().flatMap(p => { const r = this.lobbyRecord(p.game, p.variant); return r ? [{ r, order: order.indexOf(p.game) }] : []; })
      .sort((a, b) => a.order - b.order || byLabel(a.r, b.r)).map(e => e.r);
  }

  /** The variants played that have a record. */
  private playedVariants(): { game: GameId; variant: string }[] {
    return (this.db.sql.prepare('SELECT DISTINCT game, variant FROM matches WHERE variant IS NOT NULL').all() as { game: GameId; variant: string }[])
      .filter(p => GAMES[p.game]?.record);
  }

  /** One lobby tile; the chase is the 2nd and 3rd person (co-op: lineup), not result. */
  private lobbyRecord(game: GameId, variant: string): LobbyRecord | null {
    const g = GAMES[game];
    const rec = g.record!;
    const [best, ...chase] = this.db.rankedRecords(variant, rec.better, 3);
    if (!best) return null;
    const options = g.normalizeOptions(JSON.parse(best.options));
    const [title, ...rest] = [this.variantLabel(game, variant), rec.extra?.(options)].filter(Boolean).join(' · ').split(' · ');
    const label = [title, ...rest].join(' · ');
    const coop = variant.endsWith(':coop');
    return {
      game, key: variant, label, title, sub: rest.join(' · '), value: rec.format(best.value), who: best.who, at: best.at, options,
      chase: chase.map(c => ({ who: c.who, value: rec.format(c.value) })),
      coop, minPlayers: coop ? 2 : 1, maxPlayers: coop ? g.maxPlayers ?? MAX_PLAYERS : 1,
    };
  }

  /** Top 10 of every record variant played so far. */
  records(game: GameId): RecordTable[] {
    if (game === 'x01') return this.x01Records();
    const rec = GAMES[game]?.record;
    if (!rec) return [];
    const variants = (this.db.sql.prepare('SELECT DISTINCT variant FROM matches WHERE game = ? AND variant IS NOT NULL').all(game) as { variant: string }[])
      .map(r => r.variant);
    return variants.map(key => ({
      key,
      label: this.variantLabel(game, key),
      rows: this.db.records(key, rec.better).map(r => ({ value: rec.format(r.value), who: r.who, at: r.at })),
    })).sort(byLabel);
  }

  /**
   * Office records of X01, all time, players only (guests leave no visits): Highest visit, Highest checkout (finished legs)
   * and Best leg per start score. Same conventions as `Db.records`: one row per player and match, best first, earlier first on a tie.
   */
  private x01Records(): RecordTable[] {
    type Row = { value: number; at: number; who: string; start: number };
    const visits = (select: string, extra: string) => this.db.sql.prepare(`
      SELECT ${select} AS value, m.ended_at AS at, p.name AS who
      FROM visits v JOIN legs l ON l.id = v.leg_id JOIN matches m ON m.id = l.match_id JOIN players p ON p.id = v.player_id
      WHERE m.game = 'x01' ${extra} GROUP BY m.id, v.player_id`).all() as unknown as Row[];
    const top = (list: Row[], dir: 1 | -1) =>
      list.filter(r => r.value > 0).sort((a, b) => (a.value - b.value) * dir || a.at - b.at).slice(0, 10).map(r => ({ value: String(r.value), who: r.who, at: r.at }));
    // A leg's darts are its winner's visits in it; the best leg of each match and player counts.
    const legs = this.db.sql.prepare(`
      SELECT MIN(t.darts) AS value, m.ended_at AS at, p.name AS who, json_extract(m.options, '$.startScore') AS start
      FROM (SELECT v.leg_id, v.player_id, SUM(v.darts_count) AS darts FROM visits v GROUP BY v.leg_id, v.player_id HAVING MAX(v.checkout) = 1) t
      JOIN legs l ON l.id = t.leg_id AND l.winner_position IS NOT NULL JOIN matches m ON m.id = l.match_id JOIN players p ON p.id = t.player_id
      WHERE m.game = 'x01' AND json_extract(m.options, '$.teams') IS NULL GROUP BY m.id, t.player_id`).all() as unknown as Row[];
    const starts = [...new Set(legs.map(r => r.start))].sort((a, b) => a - b);
    return [
      { key: 'visit', label: t('Highest visit'), rows: top(visits('MAX(v.scored)', ''), -1) },
      { key: 'checkout', label: t('Highest checkout'), rows: top(visits('MAX(v.score_before)', 'AND v.checkout = 1 AND l.winner_position IS NOT NULL'), -1) },
      ...starts.map(st => ({
        key: `leg:${st}`,
        label: t('Best leg · {start}', { start: st }),
        rows: top(legs.filter(r => r.start === st), 1).map(r => ({ ...r, value: tn(Number(r.value), '{n} dart', '{n} darts') })),
      })),
    ].filter(x => x.rows.length > 0);
  }

  /** The label of a stored variant, taken from the options of its latest match. */
  private variantLabel(game: GameId, key: string): string {
    const m = this.db.sql.prepare(`
      SELECT m.options, (SELECT COUNT(*) FROM match_players c WHERE c.match_id = m.id) AS players
      FROM matches m WHERE m.variant = ? ORDER BY m.ended_at DESC LIMIT 1`).get(key) as { options: string; players: number } | undefined;
    const g = GAMES[game];
    return (m && g.record?.variant(g.normalizeOptions(JSON.parse(m.options)), m.players)?.label) ?? key;
  }

  /** Every office record's holder now (place 1): X01's tables and each minigame variant, as a pill label. */
  private holders(): { who: string; label: string; value: string; at: number }[] {
    const x01 = this.x01Records().map(t => ({ who: t.rows[0].who, label: t.label, value: t.rows[0].value, at: t.rows[0].at }));
    const games = this.lobbyRecords().map(r => ({ who: r.who, label: r.title, value: r.value, at: r.at }));
    return [...x01, ...games];
  }

  /** The highest X01 Average of matches ended in [from, to) with 3 or more of them; of `player` alone when given. */
  private bestForm(from: number, to: number, player: number | null = null): { id: number; avg: number; matches: number } | null {
    const r = this.db.sql.prepare(`
      SELECT v.player_id AS id, SUM(v.scored) * 3.0 / NULLIF(SUM(v.darts_count), 0) AS avg, COUNT(DISTINCT m.id) AS n
      FROM visits v JOIN legs l ON l.id = v.leg_id JOIN matches m ON m.id = l.match_id JOIN players p ON p.id = v.player_id
      WHERE m.game = 'x01' AND m.ended_at >= ? AND m.ended_at < ? AND p.anonymized = 0 AND (? IS NULL OR v.player_id = ?)
      GROUP BY v.player_id HAVING n >= 3 AND avg IS NOT NULL ORDER BY avg DESC, v.player_id LIMIT 1`).get(from, to, player, player) as { id: number; avg: number; n: number } | undefined;
    return r ? { id: r.id, avg: Math.round(r.avg * 100) / 100, matches: r.n } : null;
  }

  /** The kiosk lobby's tiles (docs/UI.md, Lobby i QR). Days and months are the server's calendar ones. */
  home(): HomeHighlights {
    const d = new Date(this.now());
    const month = (back: number) => new Date(d.getFullYear(), d.getMonth() - back, 1).getTime();
    const day = (back: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - back).getTime();
    // Until someone has 3 X01 matches this month, last month's winner stays.
    const back = this.bestForm(month(0), Number.MAX_SAFE_INTEGER) ? 0 : 1;
    const best = this.bestForm(month(back), back ? month(0) : Number.MAX_SAFE_INTEGER);
    const before = best && this.bestForm(month(back + 1), month(back), best.id);
    const count = this.db.sql.prepare('SELECT COUNT(*) AS n FROM matches WHERE ended_at >= ? AND ended_at < ?');
    return {
      player: best && { ...best, month: month(back), change: before ? Math.round((best.avg - before.avg) * 10) / 10 : null },
      streak: this.month().streak,
      week: [6, 5, 4, 3, 2, 1, 0].map(b => ({ at: day(b), matches: (count.get(day(b), day(b - 1)) as { n: number }).n })),
    };
  }

  /** “This month” on Players: form, newest record, most matches and hot streak since the 1st of this month. */
  month(): MonthHighlights {
    const d = new Date(this.now());
    const from = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
    const form = this.bestForm(from, Number.MAX_SAFE_INTEGER);
    const most = this.db.sql.prepare(`
      SELECT mp.player_id AS id, COUNT(*) AS matches FROM match_players mp JOIN matches m ON m.id = mp.match_id JOIN players p ON p.id = mp.player_id
      WHERE m.ended_at >= ? AND mp.removed = 0 AND p.anonymized = 0
      GROUP BY mp.player_id ORDER BY matches DESC, MAX(m.ended_at) DESC LIMIT 1`).get(from) as { id: number; matches: number } | undefined;
    // Matches against someone: a solo game has no one to beat.
    const played = this.db.sql.prepare(`
      SELECT mp.player_id AS id, mp.won FROM match_players mp JOIN matches m ON m.id = mp.match_id JOIN players p ON p.id = mp.player_id
      WHERE m.ended_at >= ? AND mp.removed = 0 AND p.anonymized = 0 AND (SELECT COUNT(*) FROM match_players o WHERE o.match_id = m.id) > 1
      ORDER BY m.ended_at, m.id`).all(from) as { id: number; won: number }[];
    const streak = longestStreak(played);
    const record = this.holders().filter(h => h.at >= from).sort((a, b) => b.at - a.at)[0] ?? null;
    return {
      form: form ? { id: form.id, avg: form.avg } : null,
      record,
      most: most ? { id: most.id, matches: most.matches } : null,
      streak: streak && streak.wins >= 2 ? streak : null,
    };
  }

  list(): PlayerListItem[] {
    const from = this.now() - 30 * DAY, before = from - 30 * DAY;
    // X01 visits in [lo, hi): their Average, and the legs behind it to tell whether the period is worth showing.
    const inPeriod = (select: string) => `(SELECT ${select} FROM visits v JOIN legs l ON l.id = v.leg_id JOIN matches m ON m.id = l.match_id
          WHERE v.player_id = p.id AND v.at >= ? AND v.at < ? AND m.game = 'x01')`;
    const avgIn = inPeriod('SUM(v.scored) * 3.0 / NULLIF(SUM(v.darts_count), 0)');
    const legsIn = inPeriod('COUNT(DISTINCT v.leg_id)');
    const round = (a: number | null) => (a === null ? null : Math.round(a * 100) / 100);
    const rows = (this.db.sql.prepare(`
      SELECT p.id, p.name, ${avgIn} AS avg, ${avgIn} AS avgPrev, ${legsIn} AS legsPrev,
        (SELECT COUNT(*) FROM match_players mp JOIN matches m ON m.id = mp.match_id
          WHERE mp.player_id = p.id AND mp.removed = 0 AND m.ended_at >= ?) AS matches,
        (SELECT MAX(m.ended_at) FROM match_players mp JOIN matches m ON m.id = mp.match_id WHERE mp.player_id = p.id) AS lastPlayed
      FROM players p WHERE p.anonymized = 0 ORDER BY p.name_key`).all(from, Number.MAX_SAFE_INTEGER, before, from, before, from, from) as unknown as (PlayerListItem & { legsPrev: number })[])
      .map(({ legsPrev, ...p }) => ({ ...p, avg: round(p.avg), avgPrev: legsPrev < MIN_PREVIOUS ? null : round(p.avgPrev) }));
    const spark = this.db.sql.prepare(`
      SELECT SUM(v.scored) * 3.0 / NULLIF(SUM(v.darts_count), 0) AS avg FROM visits v JOIN legs l ON l.id = v.leg_id JOIN matches m ON m.id = l.match_id
      WHERE v.player_id = ? AND m.game = 'x01' AND m.ended_at >= ? GROUP BY m.id HAVING avg IS NOT NULL ORDER BY m.ended_at DESC, m.id DESC LIMIT 10`);
    const fav = this.db.sql.prepare(`
      SELECT m.game FROM match_players mp JOIN matches m ON m.id = mp.match_id WHERE mp.player_id = ? AND mp.removed = 0
      GROUP BY m.game ORDER BY COUNT(*) DESC, MAX(m.ended_at) DESC LIMIT 1`);
    const holders = this.holders();
    const info = new Map(this.db.players().map(p => [p.id, p]));
    return rows.map(p => ({
      ...p,
      avatar: info.get(p.id)!.avatar,
      archived: info.get(p.id)!.archived,
      spark: (spark.all(p.id, from) as { avg: number }[]).map(r => Math.round(r.avg * 100) / 100).reverse(),
      records: holders.filter(h => h.who.split(' & ').includes(p.name)).map(h => `${h.label} · ${h.value}`),
      fav: ((fav.get(p.id) as { game: GameId } | undefined)?.game) ?? null,
      tournamentsWon: this.db.tournamentsWon(p.id),
    }));
  }
}

/** The longest run of won matches in a row per player, in the order given; the best player and their run. */
export function longestStreak(matches: { id: number; won: number }[]): { id: number; wins: number } | null {
  const run = new Map<number, number>();
  let best: { id: number; wins: number } | null = null;
  for (const m of matches) {
    const n = m.won ? (run.get(m.id) ?? 0) + 1 : 0;
    run.set(m.id, n);
    if (n > (best?.wins ?? 0)) best = { id: m.id, wins: n };
  }
  return best;
}
