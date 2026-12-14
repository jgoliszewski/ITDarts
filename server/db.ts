// SQLite storage: players, the live match event log and compacted history (ADR 0004).
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { roundName } from '../games/bobs27.ts';
import { label } from '../games/darts.ts';
import { t } from '../games/i18n.ts';
import type { GameId } from '../games/index.ts';
import { GAMES } from '../games/index.ts';
import type { LegRecord } from '../games/x01/index.ts';
import type { Removed } from '../games/turns.ts';
import type { MatchSummary, PlayerInfo, RosterEntry } from './protocol.ts';
import { matchTeams, sidesOf } from '../games/teams.ts';
import type { Format, Result } from '../games/tournament.ts';
import { DEFAULT_AVATAR, cleanAvatar, cleanColor } from './avatar.ts';

type PlayerRow = { id: number; name: string; archived: number; avatar: string | null };
const playerInfo = (p: PlayerRow): PlayerInfo => ({ id: p.id, name: p.name, archived: !!p.archived, avatar: p.avatar ? cleanAvatar(JSON.parse(p.avatar)) : DEFAULT_AVATAR });

// Each entry moves the schema one version up. Never edit a shipped entry; add a new one.
const MIGRATIONS = [
  `
  CREATE TABLE players (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    name_key TEXT NOT NULL UNIQUE,
    archived INTEGER NOT NULL DEFAULT 0,
    anonymized INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE live_match (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    match_key TEXT NOT NULL,
    game TEXT NOT NULL,
    options TEXT NOT NULL,
    roster TEXT NOT NULL,
    started_at INTEGER NOT NULL
  );
  CREATE TABLE live_events (
    seq INTEGER PRIMARY KEY,
    event TEXT NOT NULL
  );
  CREATE TABLE matches (
    id INTEGER PRIMARY KEY,
    game TEXT NOT NULL,
    options TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    ended_at INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('finished', 'ended')),
    winner_position INTEGER,
    counts_results INTEGER NOT NULL
  );
  CREATE TABLE match_players (
    match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    player_id INTEGER REFERENCES players(id),
    guest_name TEXT,
    legs_won INTEGER NOT NULL,
    sets_won INTEGER NOT NULL,
    PRIMARY KEY (match_id, position)
  );
  CREATE TABLE legs (
    id INTEGER PRIMARY KEY,
    match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    set_no INTEGER NOT NULL,
    leg_no INTEGER NOT NULL,
    starter_position INTEGER NOT NULL,
    winner_position INTEGER
  );
  CREATE TABLE visits (
    id INTEGER PRIMARY KEY,
    leg_id INTEGER NOT NULL REFERENCES legs(id) ON DELETE CASCADE,
    player_id INTEGER NOT NULL REFERENCES players(id),
    visit_no INTEGER NOT NULL,
    score_before INTEGER NOT NULL,
    scored INTEGER NOT NULL,
    bust INTEGER NOT NULL,
    checkout INTEGER NOT NULL,
    darts_count INTEGER NOT NULL,
    at INTEGER NOT NULL
  );
  CREATE TABLE darts (
    visit_id INTEGER NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
    idx INTEGER NOT NULL,
    n INTEGER NOT NULL,
    m INTEGER NOT NULL,
    x REAL,
    y REAL,
    at INTEGER NOT NULL,
    PRIMARY KEY (visit_id, idx)
  );
  CREATE INDEX visits_player_at ON visits(player_id, at);
  CREATE INDEX visits_leg ON visits(leg_id);
  CREATE INDEX legs_match ON legs(match_id);
  CREATE INDEX match_players_player ON match_players(player_id);
  `,
  // Minigames: the record variant of the match, and per player the record value and the game's own totals (JSON).
  `
  ALTER TABLE matches ADD COLUMN variant TEXT;
  ALTER TABLE match_players ADD COLUMN score REAL;
  ALTER TABLE match_players ADD COLUMN stats TEXT;
  CREATE INDEX matches_variant ON matches(variant);
  CREATE INDEX matches_game ON matches(game, ended_at);
  `,
  // Effects (docs/EFEKTY.md): settings as JSON per key, the sound library and the rules. Triggers and sound ids are JSON.
  `
  CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE sounds (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    file TEXT NOT NULL UNIQUE,
    volume INTEGER NOT NULL DEFAULT 100,
    duration_ms INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE effect_rules (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL DEFAULT '',
    enabled INTEGER NOT NULL DEFAULT 1,
    triggers TEXT NOT NULL,
    sounds TEXT NOT NULL,
    led_preset INTEGER,
    led_seconds REAL NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );
  `,
  // Ties in ATC and Full Board have several winners (docs/GRY.md), which winner_position cannot hold.
  `
  ALTER TABLE match_players ADD COLUMN won INTEGER NOT NULL DEFAULT 0;
  UPDATE match_players SET won = 1 WHERE (match_id, position) IN (SELECT id, winner_position FROM matches);
  `,
  // Wycofanie z meczu (docs/UI.md#wycofanie-gracza): his darts count, the match does not count as played for him.
  `
  ALTER TABLE match_players ADD COLUMN removed INTEGER NOT NULL DEFAULT 0;
  `,
  // Own avatars (docs/UI.md, Własne awatary): the avatar as JSON with the player's colour; NULL is grey initials.
  `
  ALTER TABLE players ADD COLUMN avatar TEXT;
  `,
  // Tournaments (docs/TURNIEJE.md, ADR 0007): the tournament and its entrants; the bracket and the table are counted from the matches.
  `
  CREATE TABLE tournaments (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    format TEXT NOT NULL CHECK (format IN ('cup', 'league')),
    game TEXT NOT NULL,
    options TEXT NOT NULL,
    final_options TEXT,
    status TEXT NOT NULL CHECK (status IN ('active', 'finished', 'ended')),
    created_at INTEGER NOT NULL,
    ended_at INTEGER
  );
  CREATE TABLE tournament_players (
    tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
    seed INTEGER NOT NULL,
    player_id INTEGER REFERENCES players(id),
    guest_name TEXT,
    withdrawn_at INTEGER,
    won INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (tournament_id, seed)
  );
  CREATE INDEX tournament_players_player ON tournament_players(player_id);
  ALTER TABLE matches ADD COLUMN tournament_id INTEGER REFERENCES tournaments(id) ON DELETE SET NULL;
  ALTER TABLE matches ADD COLUMN tournament_slot TEXT;
  CREATE INDEX matches_tournament ON matches(tournament_id);
  ALTER TABLE live_match ADD COLUMN tournament_id INTEGER;
  ALTER TABLE live_match ADD COLUMN tournament_slot TEXT;
  `,
];

// Options and events are whatever the game module takes; the module checks them.
export interface LiveRecord {
  key: string;
  game: GameId;
  options: any;
  roster: RosterEntry[];
  startedAt: number;
  events: any[];
  /** A tournament match: its tournament and slot (ADR 0007), so it still knows them after a restart. */
  tournament?: { id: number; slot: string } | null;
}

export interface SaveMatch {
  game: GameId;
  options: unknown;
  roster: RosterEntry[];
  startedAt: number;
  endedAt: number;
  status: 'finished' | 'ended';
  /** Everyone who won; several on a tie. */
  winners: number[];
  sets: number[];
  legs: LegRecord[];
  /** Legs won per player; counted from `legs` when missing. Higher or Lower stores its games here. */
  legsWon?: number[];
  variant?: string | null;
  scores?: (number | null)[];
  stats?: Record<string, number>[];
  /** Per player: removed from the match. */
  removed?: boolean[];
  tournament?: { id: number; slot: string } | null;
}

/** A tournament as stored; its bracket or table comes from games/tournament.ts. */
export interface TournamentRow {
  id: number;
  name: string;
  format: Format;
  game: GameId;
  options: any;
  /** The final's options in a Bracket with its own First to; null when the final plays like the rest. */
  finalOptions: any | null;
  status: 'active' | 'finished' | 'ended';
  createdAt: number;
  endedAt: number | null;
}

/** An entrant by seed: a player (with the current name) or a guest. */
export interface EntrantRow {
  seed: number;
  playerId: number | null;
  name: string;
  withdrawn: boolean;
  withdrawnAt: number | null;
  won: boolean;
}

type TournamentSql = { id: number; name: string; format: Format; game: GameId; options: string; final_options: string | null; status: TournamentRow['status']; created_at: number; ended_at: number | null };

export interface RecordRow {
  value: number;
  who: string;
  at: number;
  /** The record match's options (JSON), to set the same game up again. */
  options: string;
  /** Who played it: the player's id, or in co-op the lineup's ids ascending, comma-separated. */
  lineup: string;
}

export class UserError extends Error {}

/**
 * A player's result in one minigame match, as the lobby and Recent matches show it: the record value, the games won
 * when the game counts them, Free throw's average of 3 darts, Catch 40's points, or "Won".
 */
export function resultValue(gameId: GameId, options: unknown, p: { score: number | null; legs_won: number; stats: string | null; won: number | null }): string {
  const game = GAMES[gameId];
  if (p.score !== null && game.record) return game.record.format(p.score);
  if (game.points?.show(options)) return String(p.legs_won);
  if (gameId === 'freethrow') {
    // Free throw has no result of its own: its line is the average of 3 darts, as on the scoreboard.
    const s = p.stats ? (JSON.parse(p.stats) as { darts?: number; points?: number }) : null;
    return s?.darts ? (((s.points ?? 0) / s.darts) * 3).toFixed(1) : '';
  }
  // Catch 40 ended early keeps no record score, but its points are still the result.
  if (gameId === 'catch40' && p.stats) return game.record!.format((JSON.parse(p.stats) as { points?: number }).points ?? 0);
  // Bob's 27 keeps a record score only from a finished game: a player who went out shows where, the rest their final points.
  if (gameId === 'bobs27' && p.stats) {
    const s = JSON.parse(p.stats) as { points?: number; outAt?: number };
    return s.outAt ? t('Out at {round}', { round: roundName(s.outAt, (options as { target?: string } | null)?.target === 'singles') }) : game.record!.format(s.points ?? 0);
  }
  return p.won ? t('Won') : '';
}

const nameKey = (name: string) => name.trim().toLocaleLowerCase('en');

export function cleanName(name: unknown): string {
  const n = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
  if (!n) throw new UserError(t('Name is empty'));
  if (n.length > 24) throw new UserError(t('Name is too long (max {n})', { n: 24 }));
  return n;
}

export class Db {
  readonly sql: DatabaseSync;
  readonly file: string;

  constructor(readonly dir: string) {
    mkdirSync(dir, { recursive: true });
    this.file = join(dir, 'itdarts.db');
    this.sql = new DatabaseSync(this.file);
    this.sql.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA synchronous = NORMAL;');
    this.migrate();
  }

  private migrate() {
    const { user_version: version } = this.sql.prepare('PRAGMA user_version').get() as { user_version: number };
    for (let v = version; v < MIGRATIONS.length; v++) {
      this.tx(() => {
        this.sql.exec(MIGRATIONS[v]);
        this.sql.exec(`PRAGMA user_version = ${v + 1}`);
      });
    }
  }

  tx<T>(fn: () => T): T {
    this.sql.exec('BEGIN');
    try {
      const r = fn();
      this.sql.exec('COMMIT');
      return r;
    } catch (e) {
      this.sql.exec('ROLLBACK');
      throw e;
    }
  }

  // ---------- board rotation ----------

  boardRotatedAt(): string | null {
    const r = this.sql.prepare("SELECT value FROM settings WHERE key = 'boardRotatedAt'").get() as { value: string } | undefined;
    return r?.value ?? null;
  }

  setBoardRotatedAt(iso: string) {
    this.sql.prepare("INSERT INTO settings (key, value) VALUES ('boardRotatedAt', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(iso);
  }

  // ---------- language ----------

  /** English until the Pilot picks Polish (docs/UI.md, Język). */
  lang(): 'en' | 'pl' {
    const r = this.sql.prepare("SELECT value FROM settings WHERE key = 'lang'").get() as { value: string } | undefined;
    return r?.value === 'pl' ? 'pl' : 'en';
  }

  setLang(lang: 'en' | 'pl') {
    this.sql.prepare("INSERT INTO settings (key, value) VALUES ('lang', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(lang);
  }

  // ---------- quick games ----------

  /** The stored quick games as JSON, or null before the first change (the hub gives the starting set). */
  quickGames(): unknown {
    const r = this.sql.prepare("SELECT value FROM settings WHERE key = 'quickGames'").get() as { value: string } | undefined;
    try {
      return r ? JSON.parse(r.value) : null;
    } catch {
      return null;
    }
  }

  setQuickGames(q: unknown) {
    this.sql.prepare("INSERT INTO settings (key, value) VALUES ('quickGames', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(JSON.stringify(q));
  }

  // ---------- players ----------

  players(): PlayerInfo[] {
    return (this.sql.prepare('SELECT id, name, archived, avatar FROM players ORDER BY name_key').all() as PlayerRow[]).map(playerInfo);
  }

  player(id: number): PlayerInfo | null {
    const p = this.sql.prepare('SELECT id, name, archived, avatar FROM players WHERE id = ?').get(id) as PlayerRow | undefined;
    return p ? playerInfo(p) : null;
  }

  /** No two players share a colour; grey (null) anyone can have. Deleted players keep none. */
  private assertColorFree(color: string | null, except: number | null = null) {
    if (color === null) return;
    const row = this.sql.prepare("SELECT id FROM players WHERE anonymized = 0 AND json_extract(avatar, '$.color') = ? AND id IS NOT ?").get(color, except);
    if (row) throw new UserError(t('That colour is taken'));
  }

  /** The configurator's save: avatar and colour together. */
  setAvatar(id: number, raw: unknown) {
    const a = cleanAvatar(raw);
    this.assertColorFree(a.color, id);
    if (!this.sql.prepare('UPDATE players SET avatar = ? WHERE id = ? AND anonymized = 0').run(JSON.stringify(a), id).changes) throw new UserError(t('No such player'));
  }

  private assertFree(name: string, except?: number) {
    const row = this.sql.prepare('SELECT id FROM players WHERE name_key = ?').get(nameKey(name)) as { id: number } | undefined;
    if (row && row.id !== except) throw new UserError(t('“{name}” already exists', { name }));
  }

  /** `color` one of the 18 or null for grey; a taken colour is refused. */
  createPlayer(raw: string, rawColor: unknown = null): number {
    const name = cleanName(raw);
    const color = cleanColor(rawColor);
    this.assertFree(name);
    this.assertColorFree(color);
    const avatar = color === null ? null : JSON.stringify({ ...DEFAULT_AVATAR, color });
    const r = this.sql.prepare('INSERT INTO players (name, name_key, created_at, avatar) VALUES (?, ?, ?, ?)').run(name, nameKey(name), Date.now(), avatar);
    return Number(r.lastInsertRowid);
  }

  renamePlayer(id: number, raw: string) {
    const name = cleanName(raw);
    this.assertFree(name, id);
    if (!this.sql.prepare('UPDATE players SET name = ?, name_key = ? WHERE id = ?').run(name, nameKey(name), id).changes) throw new UserError(t('No such player'));
  }

  archivePlayer(id: number, archived: boolean) {
    this.sql.prepare('UPDATE players SET archived = ? WHERE id = ?').run(archived ? 1 : 0, id);
  }

  /** Keeps the matches, drops the name. */
  anonymizePlayer(id: number) {
    this.sql.prepare("UPDATE players SET name = 'Deleted player', name_key = 'deleted#' || id, anonymized = 1, archived = 1, avatar = NULL WHERE id = ?").run(id);
  }

  /** Moves all history of `from` to `into` and removes `from`. */
  mergePlayers(from: number, into: number) {
    if (from === into) throw new UserError(t('Pick two different players'));
    if (!this.player(from) || !this.player(into)) throw new UserError(t('No such player'));
    this.tx(() => {
      this.sql.prepare('UPDATE visits SET player_id = ? WHERE player_id = ?').run(into, from);
      this.sql.prepare('UPDATE match_players SET player_id = ? WHERE player_id = ?').run(into, from);
      this.sql.prepare('UPDATE tournament_players SET player_id = ? WHERE player_id = ?').run(into, from);
      this.sql.prepare('DELETE FROM players WHERE id = ?').run(from);
    });
  }

  recentPlayerIds(limit = 8): number[] {
    return (this.sql.prepare(`
      SELECT mp.player_id AS id FROM match_players mp JOIN matches m ON m.id = mp.match_id
      JOIN players p ON p.id = mp.player_id
      WHERE p.archived = 0
      GROUP BY mp.player_id ORDER BY MAX(m.ended_at) DESC LIMIT ?`).all(limit) as { id: number }[]).map(r => r.id);
  }

  // ---------- live match ----------

  startLive(rec: Omit<LiveRecord, 'events'>) {
    this.tx(() => {
      this.sql.exec('DELETE FROM live_match; DELETE FROM live_events;');
      this.sql.prepare('INSERT INTO live_match (id, match_key, game, options, roster, started_at, tournament_id, tournament_slot) VALUES (1, ?, ?, ?, ?, ?, ?, ?)')
        .run(rec.key, rec.game, JSON.stringify(rec.options), JSON.stringify(rec.roster), rec.startedAt, rec.tournament?.id ?? null, rec.tournament?.slot ?? null);
    });
  }

  appendLive(event: unknown) {
    this.sql.prepare('INSERT INTO live_events (event) VALUES (?)').run(JSON.stringify(event));
  }

  clearLive() {
    this.sql.exec('DELETE FROM live_match; DELETE FROM live_events;');
  }

  loadLive(): LiveRecord | null {
    const m = this.sql.prepare('SELECT * FROM live_match WHERE id = 1').get() as
      { match_key: string; game: GameId; options: string; roster: string; started_at: number; tournament_id: number | null; tournament_slot: string | null } | undefined;
    if (!m || !(m.game in GAMES)) return null;
    const events = (this.sql.prepare('SELECT event FROM live_events ORDER BY seq').all() as { event: string }[]).map(r => JSON.parse(r.event));
    // Options saved before a game got a new option load with its default (e.g. Higher or Lower lives).
    return { key: m.match_key, game: m.game, options: GAMES[m.game].normalizeOptions(JSON.parse(m.options)), roster: JSON.parse(m.roster), startedAt: m.started_at, events,
      tournament: m.tournament_id !== null && m.tournament_slot !== null ? { id: m.tournament_id, slot: m.tournament_slot } : null };
  }

  // ---------- history ----------

  saveMatch(s: SaveMatch): number {
    const registered = s.roster.every(r => r.playerId !== null);
    const winner = s.winners.length === 1 ? s.winners[0] : null;
    // A team match counts for no winrate or head-to-head (docs/DRUZYNY.md#statystyki).
    const teams = !!matchTeams(s.game, s.options, s.roster.length);
    const counts = s.status === 'finished' && winner !== null && s.roster.length >= 2 && registered && !teams;
    const legsWon = s.legsWon ?? s.roster.map((_, i) => s.legs.filter(l => l.winner === i).length);
    return this.tx(() => {
      const matchId = Number(this.sql.prepare(
        'INSERT INTO matches (game, options, started_at, ended_at, status, winner_position, counts_results, variant, tournament_id, tournament_slot) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      ).run(s.game, JSON.stringify(s.options), s.startedAt, s.endedAt, s.status, winner, counts ? 1 : 0, s.variant ?? null, s.tournament?.id ?? null, s.tournament?.slot ?? null).lastInsertRowid);
      const mp = this.sql.prepare(
        'INSERT INTO match_players (match_id, position, player_id, guest_name, legs_won, sets_won, score, stats, won, removed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
      s.roster.forEach((r, i) => mp.run(matchId, i, r.playerId, r.playerId === null ? r.name : null, legsWon[i], s.sets[i] ?? 0,
        r.playerId === null ? null : (s.scores?.[i] ?? null), s.stats?.[i] ? JSON.stringify(s.stats[i]) : null,
        s.winners.includes(i) ? 1 : 0, s.removed?.[i] ? 1 : 0));
      const legIns = this.sql.prepare('INSERT INTO legs (match_id, set_no, leg_no, starter_position, winner_position) VALUES (?, ?, ?, ?, ?)');
      const visitIns = this.sql.prepare(
        'INSERT INTO visits (leg_id, player_id, visit_no, score_before, scored, bust, checkout, darts_count, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
      const dartIns = this.sql.prepare('INSERT INTO darts (visit_id, idx, n, m, x, y, at) VALUES (?, ?, ?, ?, ?, ?, ?)');
      for (const leg of s.legs) {
        const legId = Number(legIns.run(matchId, leg.set, leg.legNo, leg.starter, leg.winner).lastInsertRowid);
        for (const v of leg.visits) {
          const playerId = s.roster[v.player].playerId;
          if (playerId === null) continue; // guests leave no statistics
          const at = v.darts.at(-1)?.at ?? s.endedAt;
          const visitId = Number(visitIns.run(legId, playerId, v.visitNo, v.start, v.scored, v.bust ? 1 : 0, v.checkout ? 1 : 0, v.dartsCount, at).lastInsertRowid);
          v.darts.forEach((d, i) => dartIns.run(visitId, i, d.dart.n, d.dart.m, d.coords?.x ?? null, d.coords?.y ?? null, d.at));
        }
      }
      this.sql.exec('DELETE FROM live_match; DELETE FROM live_events;');
      return matchId;
    });
  }

  /** The last match's full roster with who left it; the hub's rematchSetup turns it into the rematch. */
  /** `starter`: who threw first (roster index), from the first stored leg; null when the match has no visits. */
  lastMatchSetup(): { game: GameId; options: unknown; roster: RosterEntry[]; removed: Removed[]; starter: number | null } | null {
    const m = this.sql.prepare('SELECT id, game, options, tournament_id FROM matches ORDER BY ended_at DESC, id DESC LIMIT 1').get() as { id: number; game: GameId; options: string; tournament_id: number | null } | undefined;
    if (!m || !(m.game in GAMES) || m.tournament_id !== null) return null;
    const rows = this.sql.prepare(`
      SELECT mp.player_id AS playerId, COALESCE(p.name, mp.guest_name) AS name, mp.removed FROM match_players mp
      LEFT JOIN players p ON p.id = mp.player_id WHERE mp.match_id = ? ORDER BY mp.position`).all(m.id) as unknown as (RosterEntry & { removed: number })[];
    return {
      game: m.game,
      options: JSON.parse(m.options),
      roster: rows.map(({ playerId, name }) => ({ playerId, name })),
      removed: rows.map(r => (r.removed ? 'match' : null)),
      starter: (this.sql.prepare('SELECT starter_position AS s FROM legs WHERE match_id = ? ORDER BY id LIMIT 1').get(m.id) as { s: number } | undefined)?.s ?? null,
    };
  }

  lastMatch(): MatchSummary | null {
    const m = this.sql.prepare('SELECT * FROM matches ORDER BY ended_at DESC, id DESC LIMIT 1').get() as
      { id: number; game: GameId; options: string; ended_at: number; status: 'finished' | 'ended'; winner_position: number | null; tournament_id: number | null } | undefined;
    if (!m || !(m.game in GAMES)) return null;
    const game = GAMES[m.game];
    const players = this.sql.prepare(`
      SELECT mp.position, mp.player_id AS playerId, COALESCE(p.name, mp.guest_name) AS name, mp.won, mp.legs_won, mp.sets_won, mp.score, mp.removed, mp.stats,
        (SELECT SUM(v.scored) * 3.0 / NULLIF(SUM(v.darts_count), 0) FROM visits v JOIN legs l ON l.id = v.leg_id
          WHERE l.match_id = mp.match_id AND v.player_id = mp.player_id) AS avg
      FROM match_players mp LEFT JOIN players p ON p.id = mp.player_id
      WHERE mp.match_id = ? ORDER BY mp.position`).all(m.id) as { position: number; playerId: number | null; name: string; won: number; legs_won: number; sets_won: number; score: number | null; removed: number; stats: string | null; avg: number | null }[];
    const options = game.normalizeOptions(JSON.parse(m.options));
    const x01 = m.game === 'x01';
    const sets = players.some(p => p.sets_won > 0);
    const value = (p: (typeof players)[number]) => (x01 ? String(sets ? p.sets_won : p.legs_won) : resultValue(m.game, options, p));
    const last = this.sql.prepare(`
      SELECT d.n, d.m FROM legs l JOIN visits v ON v.leg_id = l.id AND v.checkout = 1
      JOIN darts d ON d.visit_id = v.id WHERE l.match_id = ? ORDER BY l.id DESC, d.idx DESC LIMIT 1`).get(m.id) as { n: number; m: 1 | 2 | 3 } | undefined;
    return {
      id: m.id,
      game: m.game,
      description: game.describe(options, players.length),
      endedAt: m.ended_at,
      status: m.status,
      tournament: m.tournament_id !== null,
      players: players.map(p => ({
        playerId: p.playerId,
        name: p.name,
        value: value(p),
        avg: !x01 || p.avg === null ? null : Math.round(p.avg * 100) / 100,
        winner: !!p.won,
        left: !!p.removed,
      })),
      checkout: x01 && last ? label(last) : null,
      teams: (S => (S.teams ? S.members : null))(sidesOf(matchTeams(m.game, options, players.length), players.length)),
    };
  }

  // ---------- records ----------

  /**
   * Best results of a record variant, best first. Co-op variants give one row per match with the whole lineup,
   * the others one row per player and match. A player id narrows it to the results of one player, a list of ids
   * (co-op) to the matches of exactly that lineup, in any order; a player removed from a match is not in its lineup.
   * A negative `limit` returns every row.
   */
  records(variant: string, better: 'lower' | 'higher', limit = 10, who?: number | number[]): RecordRow[] {
    const dir = better === 'lower' ? 'ASC' : 'DESC';
    const one = typeof who === 'number';
    const team = Array.isArray(who) ? [...who].sort((a, b) => a - b).join(',') : null;
    const mine = one ? 'AND mp.player_id = ?' : '';
    const args = [variant, ...(one ? [who] : []), ...(team !== null ? [team] : []), limit];
    if (variant.endsWith(':coop')) {
      return this.sql.prepare(`
        SELECT MAX(mp.score) AS value, m.ended_at AS at, m.options AS options,
          (SELECT GROUP_CONCAT(name, ' & ') FROM (SELECT p2.name FROM match_players o JOIN players p2 ON p2.id = o.player_id
            WHERE o.match_id = m.id AND o.removed = 0 ORDER BY o.position)) AS who,
          (SELECT GROUP_CONCAT(player_id) FROM (SELECT o.player_id FROM match_players o
            WHERE o.match_id = m.id AND o.removed = 0 ORDER BY o.player_id)) AS lineup
        FROM matches m JOIN match_players mp ON mp.match_id = m.id
        WHERE m.variant = ? AND mp.score IS NOT NULL ${mine}
        GROUP BY m.id ${team !== null ? 'HAVING lineup = ?' : ''} ORDER BY value ${dir}, at ASC LIMIT ?`).all(...args) as unknown as RecordRow[];
    }
    return this.sql.prepare(`
      SELECT mp.score AS value, m.ended_at AS at, p.name AS who, m.options AS options, CAST(mp.player_id AS TEXT) AS lineup
      FROM matches m JOIN match_players mp ON mp.match_id = m.id JOIN players p ON p.id = mp.player_id
      WHERE m.variant = ? AND mp.score IS NOT NULL ${mine}
      ORDER BY value ${dir}, at ASC LIMIT ?`).all(...args) as unknown as RecordRow[];
  }

  /**
   * `records`, one row per player (co-op: per lineup): the best of each, so a place counts people, not matches.
   * The Ekran rekordu and the lobby's chase share it. Reads every result of the variant (an office has hundreds, not millions).
   */
  rankedRecords(variant: string, better: 'lower' | 'higher', limit = -1): RecordRow[] {
    const seen = new Set<string>();
    const ranked: RecordRow[] = [];
    for (const r of this.records(variant, better, -1)) {
      if (seen.has(r.lineup)) continue;
      seen.add(r.lineup);
      ranked.push(r);
      if (ranked.length === limit) break;
    }
    return ranked;
  }

  // ---------- tournaments ----------

  /** `entrants` in seed order (seed 1 first). */
  createTournament(t: Omit<TournamentRow, 'id' | 'status' | 'endedAt'>, entrants: RosterEntry[]): number {
    return this.tx(() => {
      const id = Number(this.sql.prepare('INSERT INTO tournaments (name, format, game, options, final_options, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(t.name, t.format, t.game, JSON.stringify(t.options), t.finalOptions === null ? null : JSON.stringify(t.finalOptions), 'active', t.createdAt).lastInsertRowid);
      const ins = this.sql.prepare('INSERT INTO tournament_players (tournament_id, seed, player_id, guest_name) VALUES (?, ?, ?, ?)');
      entrants.forEach((e, i) => ins.run(id, i + 1, e.playerId, e.playerId === null ? e.name : null));
      return id;
    });
  }

  private tournamentRow = (r: TournamentSql): TournamentRow => ({
    id: r.id, name: r.name, format: r.format, game: r.game, options: GAMES[r.game].normalizeOptions(JSON.parse(r.options)),
    finalOptions: r.final_options === null ? null : GAMES[r.game].normalizeOptions(JSON.parse(r.final_options)),
    status: r.status, createdAt: r.created_at, endedAt: r.ended_at,
  });

  tournament(id: number): TournamentRow | null {
    const r = this.sql.prepare('SELECT * FROM tournaments WHERE id = ?').get(id) as TournamentSql | undefined;
    return r && r.game in GAMES ? this.tournamentRow(r) : null;
  }

  /** Active ones oldest first; finished and ended ones newest first, `limit` of them (negative: all). */
  tournaments(which: 'active' | 'done', limit = -1): TournamentRow[] {
    const rows = (which === 'active'
      ? this.sql.prepare("SELECT * FROM tournaments WHERE status = 'active' ORDER BY created_at, id").all()
      : this.sql.prepare("SELECT * FROM tournaments WHERE status != 'active' ORDER BY ended_at DESC, id DESC LIMIT ?").all(limit)) as TournamentSql[];
    return rows.filter(r => r.game in GAMES).map(this.tournamentRow);
  }

  entrants(tournamentId: number): EntrantRow[] {
    return (this.sql.prepare(`
      SELECT tp.seed, tp.player_id AS playerId, COALESCE(p.name, tp.guest_name) AS name, tp.withdrawn_at, tp.won
      FROM tournament_players tp LEFT JOIN players p ON p.id = tp.player_id WHERE tp.tournament_id = ? ORDER BY tp.seed`).all(tournamentId) as
      { seed: number; playerId: number | null; name: string; withdrawn_at: number | null; won: number }[])
      .map(r => ({ seed: r.seed, playerId: r.playerId, name: r.name, withdrawn: r.withdrawn_at !== null, withdrawnAt: r.withdrawn_at, won: !!r.won }));
  }

  /**
   * Results of the tournament's matches with one winner and status finished (ADR 0007: a match ended early gives none),
   * oldest first. Players are matched to seeds by player id, guests by name: the bull-off reorders the roster.
   */
  tournamentResults(tournamentId: number, entrants: EntrantRow[]): Result[] {
    const rows = this.sql.prepare(`
      SELECT m.id, m.tournament_slot AS slot, mp.player_id AS playerId, mp.guest_name AS guest, mp.won, mp.legs_won AS legs
      FROM matches m JOIN match_players mp ON mp.match_id = m.id
      WHERE m.tournament_id = ? AND m.status = 'finished' AND m.tournament_slot IS NOT NULL ORDER BY m.ended_at, m.id, mp.position`).all(tournamentId) as
      { id: number; slot: string; playerId: number | null; guest: string | null; won: number; legs: number }[];
    const seedOf = (r: (typeof rows)[number]) => entrants.find(e => (r.playerId !== null ? e.playerId === r.playerId : e.playerId === null && e.name === r.guest))?.seed;
    const out: Result[] = [];
    for (const id of new Set(rows.map(r => r.id))) {
      const ps = rows.filter(r => r.id === id);
      const w = ps.filter(p => p.won), l = ps.filter(p => !p.won);
      if (ps.length !== 2 || w.length !== 1) continue;
      const winner = seedOf(w[0]), loser = seedOf(l[0]);
      if (winner === undefined || loser === undefined) continue;
      out.push({ slot: ps[0].slot, winner, loser, winnerLegs: w[0].legs, loserLegs: l[0].legs });
    }
    return out;
  }

  withdrawEntrant(tournamentId: number, seed: number, at: number) {
    this.sql.prepare('UPDATE tournament_players SET withdrawn_at = ? WHERE tournament_id = ? AND seed = ? AND withdrawn_at IS NULL').run(at, tournamentId, seed);
  }

  /** Closes an active tournament: finished with its winners, or ended early without any. */
  closeTournament(id: number, status: 'finished' | 'ended', winners: number[], at: number) {
    this.tx(() => {
      if (!this.sql.prepare("UPDATE tournaments SET status = ?, ended_at = ? WHERE id = ? AND status = 'active'").run(status, at, id).changes) return;
      const won = this.sql.prepare('UPDATE tournament_players SET won = 1 WHERE tournament_id = ? AND seed = ?');
      for (const seed of winners) won.run(id, seed);
    });
  }

  /** The tournament goes; its matches stay in the stats as ordinary ones (ADR 0007). */
  deleteTournament(id: number) {
    this.tx(() => {
      this.sql.prepare('UPDATE matches SET tournament_id = NULL, tournament_slot = NULL WHERE tournament_id = ?').run(id);
      this.sql.prepare('DELETE FROM tournaments WHERE id = ?').run(id);
    });
  }

  /** Tournaments the player won, ex aequo ones too (docs/TURNIEJE.md). */
  tournamentsWon(playerId: number): number {
    return (this.sql.prepare("SELECT COUNT(*) AS n FROM tournament_players tp JOIN tournaments t ON t.id = tp.tournament_id WHERE tp.player_id = ? AND tp.won = 1 AND t.status = 'finished'").get(playerId) as { n: number }).n;
  }

  // ---------- backup ----------

  /** Copies the database with VACUUM INTO and keeps the newest `keep` copies in each folder. */
  backup(dirs: string[], keep = 30): string[] {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
    const written: string[] = [];
    for (const dir of dirs) {
      mkdirSync(dir, { recursive: true });
      const file = join(dir, `itdarts-${stamp}.db`);
      rmSync(file, { force: true });
      this.sql.exec(`VACUUM INTO '${file.replaceAll("'", "''")}'`);
      written.push(file);
      const old = readdirSync(dir).filter(f => /^itdarts-\d{8}-\d{6}\.db$/.test(f)).sort().reverse().slice(keep);
      for (const f of old) rmSync(join(dir, f), { force: true });
    }
    return written;
  }

  close() {
    this.sql.close();
  }
}
