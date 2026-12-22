// The single source of truth: live match, pilot, board status. Browsers only send commands and get state.
import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { join, resolve } from 'node:path';
import type { WebSocket } from 'ws';
import { isValidDart } from '../games/darts.ts';
import { validCoords } from '../games/turns.ts';
import type { GameId } from '../games/index.ts';
import { GAMES, MAX_PLAYERS, isGameId } from '../games/index.ts';
import type { View121 } from '../games/121.ts';
import { callerLines121 } from '../games/121.ts';
import { drawNumbers } from '../games/killer.ts';
import type { RcView } from '../games/randomco.ts';
import { callerLinesFreethrow } from '../games/freethrow.ts';
import { callerLinesGotcha } from '../games/gotcha.ts';
import type { Catch40View } from '../games/catch40.ts';
import { callerLinesRc } from '../games/randomco.ts';
import type { MiniView } from '../games/turns.ts';
import type { Removed } from '../games/turns.ts';
import { setLang, t, tn } from '../games/i18n.ts';
import { dartCue, newSeed, removeBlock } from '../games/turns.ts';
import { MIN_TEAM_PLAYERS, TEAM_GAMES, matchTeams, perPlayer, relabelTeams, rotateTeams, sidesOf, teamsWithout } from '../games/teams.ts';
import type { X01View } from '../games/x01/index.ts';
import { callerLines } from '../games/x01/index.ts';
import type { Change, Fact, Happening } from '../games/effects.ts';
import { changes } from '../games/effects.ts';
import type { MatchReport } from '../games/report.ts';
import { matchReport } from '../games/report.ts';
import { QUICK_SLOTS, normalizeQuickGames, normalizeSlot } from '../games/quick.ts';
import type { Result } from '../games/tournament.ts';
import { LIMITS, advanceNote, readyMatches, roundName, tournamentView } from '../games/tournament.ts';
import type { Board } from './board.ts';
import type { Config } from './config.ts';
import type { Db, LiveRecord, TournamentRow } from './db.ts';
import { UserError, cleanName } from './db.ts';
import { builtinId } from './effects/builtin.ts';
import type { Effects, Fx } from './effects/index.ts';
import { rotateBoardDue } from './rotate.ts';
import type {
  ClientMessage, ClientState, Command, LiveMatch, PlayerCommand, RecordInfo, RecordResult, RosterEntry, ServerMessage, TournamentInfo,
} from './protocol.ts';

interface Client {
  clientId: string;
  deviceName: string;
  isLocal: boolean;
}

interface Live {
  rec: LiveRecord;
  view: X01View | MiniView;
  resumed: boolean;
  lastFix: LiveMatch['lastFix'];
  record: RecordInfo | null;
  intro: boolean;
  newRecord: LiveMatch['newRecord'];
  turnPass: number;
  /** Wyzwalacz occurrences as of the last event, to tell what the next one adds. */
  happenings: Happening[];
  /** A tournament match: its round and what the result decides, `won` once it decides the tournament (docs/TURNIEJE.md). */
  tournament: (Omit<NonNullable<LiveMatch['tournament']>, 'id' | 'slot'> & { won: boolean }) | null;
}

const QR_TIMEOUT_MS = 60_000;
/** A forgotten Test board would swallow every dart of the match. */
const TEST_TIMEOUT_MS = 10 * 60_000;
const INTRO_MS = 4_000;
const BUGS_DIR = resolve('bugs');
/** The app's version in a bug report; "-dirty" when local changes were running. */
const COMMIT = (() => {
  try {
    const head = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
    return execSync('git status --porcelain --untracked-files=no', { encoding: 'utf8' }).trim() ? `${head}-dirty` : head;
  } catch {
    return null;
  }
})();

// Phones reach the laptop over Wi-Fi, so typical LAN ranges go first. VPNs (Tailscale's 100.64/10) and
// link-local addresses are unreachable from the phone and get dropped.
function lanRank(ip: string): number {
  if (ip.startsWith('192.168.')) return 0;
  if (ip.startsWith('10.')) return 1;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return 2;
  if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip) || ip.startsWith('169.254.')) return -1;
  return 3;
}

export function lanUrls(port: number): string[] {
  const ips: string[] = [];
  for (const list of Object.values(networkInterfaces())) {
    for (const a of list ?? []) if (a.family === 'IPv4' && !a.internal && lanRank(a.address) >= 0) ips.push(a.address);
  }
  return ips.sort((a, b) => lanRank(a) - lanRank(b)).map(ip => `http://${ip}:${port}/`);
}

const beats = (better: 'lower' | 'higher', v: number, best: number) => (better === 'lower' ? v < best : v > best);
/** The New record Wyzwalacz goes with an office record or a PB; a Team best only shows on the end screen. */
const firesRecord = (n: Live['newRecord']) => !!n && (n.office || n.personal.length > 0);

export class Hub {
  private clients = new Map<WebSocket, Client>();
  /** A local Pilot is every browser on the laptop, whatever its profile; a phone is the Pilot only by its clientId. */
  private pilot: Client = { clientId: '', deviceName: 'Laptop', isLocal: true };
  private live: Live | null = null;
  private showQr = false;
  private qrTimer: NodeJS.Timeout | null = null;
  private boardTest: number | null = null;
  private testTimer: NodeJS.Timeout | null = null;
  private introTimer: NodeJS.Timeout | null = null;
  private howTo: ClientState['howTo'] = null;
  /** The summary of the match just saved, up until the pilot moves on (docs/UI.md, Podsumowanie meczu). Lost on restart. */
  private summary: MatchReport | null = null;
  private buildSummary: (() => MatchReport) | null = null;
  /** A bull-off dart is in the board: the next dart counts only after the takeout. */
  private bullOut = false;
  /** What the Pilot put on every screen instead of the lobby, like the summary (docs/TURNIEJE.md, Ekrany). */
  private shownTournament: number | 'list' | null = null;
  /** The summary on screen is of a match of this tournament. */
  private summaryTournament: ClientState['summaryTournament'] = null;
  private urls: string[];

  constructor(
    private db: Db,
    private board: Board,
    private cfg: Config,
    private effects: Effects,
    private closeApp: () => void,
    private useFakeBoard: (on: boolean) => void,
  ) {
    this.urls = lanUrls(cfg.port);
    setLang(db.lang());
    const rec = db.loadLive();
    if (rec) {
      const view = this.compute(rec);
      this.live = {
        rec, view, resumed: true, lastFix: null, record: this.recordInfo(rec, view.removed), intro: false, newRecord: null, turnPass: 0,
        happenings: GAMES[rec.game].happenings(rec.events, rec.roster.length, rec.options), tournament: null,
      };
      this.live.newRecord = this.newRecords(this.live);
      this.live.tournament = this.tournamentLine(this.live);
    }

    // Darts in the board during a visit are already in the match; later ones are new.
    board.countedOnBoard = () => {
      const v = this.live?.view;
      return v && v.phase === 'throwing' ? v.visit.darts.length : Infinity;
    };
    let online = board.status.connected;
    board.on('status', () => {
      if (board.status.connected !== online) {
        online = board.status.connected;
        this.hubFx({ kind: online ? 'boardOnline' : 'boardOffline' });
      }
      this.broadcast();
    });
    // Board events come from the Board Manager socket: an error in the match must not escape and take the server down.
    const safe = <A extends unknown[]>(what: string, f: (...a: A) => void) => (...a: A) => {
      try {
        f(...a);
      } catch (e) {
        console.error(`Board ${what} failed`, e);
        this.broadcast();
      }
    };
    board.on('throw', safe('throw', (dart, coords) => {
      let v = this.live?.view;
      if (!v || this.bullOut || this.boardTest) return;
      if (v.phase === 'bulloff') {
        this.bullOut = true;
        this.apply({ t: 'bull', dart, coords, at: Date.now() });
        return;
      }
      // A leg won on the round limit leaves no darts to take out: the next leg starts with its first dart (docs/UI.md#limit-tur).
      const l = this.live!;
      if (v.phase === 'legWon' && l.rec.game === 'x01' && l.rec.options.matchMode.kind !== 'off' && 'lastLeg' in v && v.lastLeg?.checkout === null) {
        this.apply({ t: 'next', at: Date.now() });
        v = this.live!.view;
      }
      if (v.phase !== 'throwing' || v.visit.dartsLeft === 0) return;
      this.apply({ t: 'dart', dart, coords, at: Date.now() });
    }));
    board.on('takeoutStarted', () => {
      this.broadcast();
      if (this.boardTest) return;
      this.hubFx({ kind: 'takeoutStart' });
    });
    board.on('takeoutFinished', safe('takeout', () => {
      if (this.boardTest) return this.broadcast();
      this.hubFx({ kind: 'takeoutEnd' });
      if (this.bullOut) {
        this.bullOut = false;
        this.broadcast();
        return;
      }
      const l = this.live;
      const v = l?.view;
      const nextLeg = v?.phase === 'legWon' && l!.rec.game === 'x01' && l!.rec.options.matchMode.kind !== 'off';
      if (v && ((v.phase === 'throwing' && v.visit.darts.length > 0) || nextLeg)) {
        this.apply({ t: 'next', at: Date.now() });
      } else this.broadcast();
    }));
  }

  // ---------- connections ----------

  connect(ws: WebSocket, isLocal: boolean) {
    ws.on('message', raw => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      if (msg.type === 'hello') {
        const deviceName = String(msg.deviceName || (isLocal ? 'Laptop' : 'Phone')).slice(0, 40);
        this.clients.set(ws, { clientId: String(msg.clientId).slice(0, 64), deviceName, isLocal });
        this.broadcast();
      } else if (msg.type === 'cmd') {
        const client = this.clients.get(ws);
        if (!client) return;
        this.run(client, msg.cmd)
          .then(extra => this.send(ws, { type: 'result', id: msg.id, ok: true, ...extra }))
          .catch((e: unknown) => {
            const error = e instanceof UserError ? e.message : t('Something went wrong');
            if (!(e instanceof UserError)) console.error(e);
            this.send(ws, { type: 'result', id: msg.id, ok: false, error });
          })
          .finally(() => this.broadcast());
      }
    });
    ws.on('close', () => {
      this.clients.delete(ws);
      this.broadcast();
    });
  }

  private isPilot(c: Client) {
    return this.pilot.isLocal ? c.isLocal : this.pilot.clientId === c.clientId;
  }

  private send(ws: WebSocket, msg: ServerMessage) {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
  }

  broadcast() {
    const base = this.baseState();
    for (const [ws, c] of this.clients) {
      this.send(ws, {
        type: 'state',
        state: { ...base, you: { clientId: c.clientId, isPilot: this.isPilot(c), isLocal: c.isLocal } },
      });
    }
    const b = this.board.status;
    this.effects.setBase(!b.connected ? 'offline' : b.takeout.active ? 'takeout' : this.live ? 'match' : 'lobby');
  }

  /** Every browser gets the effect; only the kiosk plays the sound and only the scoreboard animates. */
  sendFx(fx: Fx) {
    for (const ws of this.clients.keys()) this.send(ws, { type: 'fx', fx });
  }

  /** A Wyzwalacz that comes from the hub, not from the match log. */
  private hubFx(fact: Fact) {
    this.effects.fire([{ fact, before: null }]);
  }

  private baseState(): Omit<ClientState, 'you'> {
    const pilotConnected = [...this.clients.values()].some(c => this.isPilot(c));
    const l = this.live;
    return {
      pilot: { clientId: this.pilot.clientId, deviceName: this.pilot.deviceName, connected: pilotConnected },
      board: this.board.status,
      match: l && ({
        key: l.rec.key,
        game: l.rec.game,
        options: l.rec.options,
        description: GAMES[l.rec.game].describe(l.rec.options, l.rec.roster.length),
        roster: l.rec.roster,
        startedAt: l.rec.startedAt,
        view: l.view,
        resumed: l.resumed,
        lastFix: l.lastFix,
        record: l.record,
        intro: l.intro,
        newRecord: l.newRecord,
        bullTakeout: this.bullOut,
        turnPass: l.turnPass,
        tournament: l.rec.tournament && l.tournament && { id: l.rec.tournament.id, slot: l.rec.tournament.slot, name: l.tournament.name, round: l.tournament.round, note: l.tournament.note },
      } as LiveMatch),
      lastMatch: this.db.lastMatch(),
      summary: this.summary,
      players: this.db.players(),
      recentPlayerIds: this.db.recentPlayerIds(),
      urls: this.urls,
      showQr: this.showQr,
      // ponytail: computed on each broadcast, so a server idle for days shows it only after the next state change.
      rotateBoardDue: rotateBoardDue(this.db.boardRotatedAt(), new Date()),
      boardTest: this.boardTest,
      howTo: this.howTo,
      effects: { ...(({ sounds, caller, leds, master, muted, volume }) => ({ sounds, caller, leds, master, muted, volume }))(this.effects.store.settings()), rev: this.effects.store.rev },
      quickGames: normalizeQuickGames(this.db.quickGames()),
      lang: this.db.lang(),
      ...this.tournamentState(),
    };
  }

  // ponytail: tournaments are counted from the database on each broadcast; a cache keyed by the last saved match if a dart ever feels slow.
  private tournamentState(): Pick<ClientState, 'tournaments' | 'tournamentHistory' | 'shownTournament' | 'summaryTournament'> {
    const tournaments = this.db.tournaments('active').map(r => this.tournamentInfo(r));
    const s = this.shownTournament;
    const row = typeof s === 'number' ? this.db.tournament(s) : null;
    const shown = typeof s !== 'number' ? s : row && (tournaments.find(x => x.id === s) ?? this.tournamentInfo(row));
    return {
      tournaments,
      tournamentHistory: this.db.tournaments('done', HISTORY).map(r => ({
        id: r.id, name: r.name, format: r.format, game: r.game as 'x01' | 'cricket', status: r.status as 'finished' | 'ended', endedAt: r.endedAt ?? r.createdAt,
        winners: this.db.entrants(r.id).filter(e => e.won).map(e => e.name),
      })),
      shownTournament: shown ?? null,
      summaryTournament: this.summaryTournament,
    };
  }

  /** The tournament with its bracket or table counted from the saved results (ADR 0007); `extra`: one more result, the live match's. */
  private tournamentInfo(row: TournamentRow, extra?: Result): TournamentInfo {
    const entrants = this.db.entrants(row.id);
    const results = this.db.tournamentResults(row.id, entrants);
    // A finished League keeps the Pilot's call on a tie in the entrants' `won`.
    const pick = row.status === 'finished' ? entrants.filter(e => e.won).map(e => e.seed) : null;
    const view = tournamentView(row.format, entrants.map(e => ({ seed: e.seed, withdrawn: e.withdrawn, withdrawnAt: e.withdrawnAt })), extra ? [...results, extra] : results, pick);
    return {
      id: row.id, name: row.name, format: row.format, game: row.game as 'x01' | 'cricket', options: row.options, finalOptions: row.finalOptions,
      description: GAMES[row.game].describe(row.options, 2), status: row.status, createdAt: row.createdAt, endedAt: row.endedAt,
      entrants, view, played: view.matches.filter(m => m.state === 'played').length,
    };
  }

  private activeTournament(id: unknown): TournamentRow {
    const row = Number.isInteger(id) ? this.db.tournament(id as number) : null;
    if (!row) throw new UserError(t('Unknown tournament'));
    if (row.status !== 'active') throw new UserError(t('This tournament is over'));
    return row;
  }

  /** Round and note of a live tournament match; the note and `won` count the match as if saved now. */
  private tournamentLine(l: Live): Live['tournament'] {
    const tm = l.rec.tournament;
    const row = tm ? this.db.tournament(tm.id) : null;
    if (!tm || !row) return null;
    let info = this.tournamentInfo(row);
    const m = info.view.matches.find(x => x.slot === tm.slot);
    const round = row.format === 'league' ? t('League') : m ? roundName(m.round, info.view.rounds) : '';
    const { status, winners } = outcome(l.rec, l.view);
    if (status !== 'finished' || winners.length !== 1 || l.rec.roster.length !== 2) return { name: row.name, round, note: null, won: false };
    const seeds = l.rec.roster.map(r => info.entrants.find(e => (r.playerId !== null ? e.playerId === r.playerId : e.playerId === null && e.name === r.name))?.seed);
    const legs = legsWon(l.rec, l.view);
    const w = winners[0], lo = 1 - w;
    if (seeds[w] === undefined || seeds[lo] === undefined) return { name: row.name, round, note: null, won: false };
    info = this.tournamentInfo(row, { slot: tm.slot, winner: seeds[w], loser: seeds[lo], winnerLegs: legs[w] ?? 0, loserLegs: legs[lo] ?? 0 });
    return { name: row.name, round, note: advanceNote(info.view, tm.slot, info.entrants.map(e => e.name)), won: !!info.view.winners?.length };
  }

  /** Closes the tournament once its last result is in; a League tie waits for the Pilot. */
  private settleTournament(id: number) {
    const row = this.db.tournament(id);
    if (!row || row.status !== 'active') return;
    const { view } = this.tournamentInfo(row);
    if (view.done && view.winners) this.db.closeTournament(id, 'finished', view.winners, Date.now());
  }

  // ---------- match ----------

  private compute(rec: LiveRecord): X01View | MiniView {
    return GAMES[rec.game].view(rec.events, rec.roster.length, rec.options);
  }

  private apply(e: { t: string; [k: string]: unknown }) {
    const l = this.live;
    if (!l) throw new UserError(t('No match in progress'));
    if (!GAMES[l.rec.game].isValidEvent(e)) throw new UserError(t('Invalid input'));
    const before = l.view.phase;
    const dartsBefore = 'visit' in l.view ? l.view.visit.darts.length : 0;
    const oldView = l.view;
    l.rec.events.push(e);
    // Everything the event changes is computed first: an event the match can't compute stays out of the log
    // and the database, with the view as it was and no effects, so the screen and the log agree.
    let newRecord: Live['newRecord'], happenings: Happening[];
    try {
      l.view = this.compute(l.rec);
      newRecord = this.newRecords(l);
      happenings = GAMES[l.rec.game].happenings(l.rec.events, l.rec.roster.length, l.rec.options);
    } catch (err) {
      l.rec.events.pop();
      l.view = oldView;
      throw err;
    }
    this.db.appendLive(e);
    // A player leaving (or coming back on undo) changes the co-op lineup, so its Team best.
    if (e.t === 'remove' || e.t === 'undo') l.record = this.recordInfo(l.rec, l.view.removed);
    // The visit went to the next player, or the next leg started: not the end of the match.
    const passed = (e.t === 'next' || e.t === 'nextLeg') && (before === 'throwing' || before === 'legWon') && l.view.phase === 'throwing';
    if (passed) l.turnPass++;
    const hadRecord = firesRecord(l.newRecord);
    l.newRecord = newRecord;
    if (e.t !== 'fix') l.lastFix = null;
    // The first dart closes the record screen and “How to play”.
    if (e.t === 'dart' || e.t === 'bull') {
      this.endIntro();
      this.howTo = null;
    }
    // A removal is silent: no Moment, sound or LEDs, even when it ends a round (docs/UI.md#wycofanie-gracza).
    const cs = changes(l.happenings, happenings, e.t === 'fix' ? 'fix' : e.t === 'undo' || e.t === 'remove' ? 'undo' : 'other');
    l.happenings = happenings;
    if (firesRecord(l.newRecord) && !hadRecord && e.t !== 'undo' && e.t !== 'remove') cs.push({ fact: { kind: 'game', event: 'newRecord' }, before: null });
    const wonBefore = !!l.tournament?.won;
    l.tournament = this.tournamentLine(l);
    if (l.tournament?.won && !wonBefore && e.t !== 'undo' && e.t !== 'remove') cs.push({ fact: { kind: 'tournamentWon' }, before: null });
    // Hit and Miss come from a fresh dart only, like the dart triggers.
    const cue = e.t === 'dart' ? dartCue(l.rec.game, l.view as MiniView, dartsBefore) : null;
    if (cue) cs.push({ fact: { kind: cue }, before: null });
    // State first, so the scoreboard animates the visit it already shows.
    this.broadcast();
    this.effects.fire(cs, this.caller(l, cs, e.t === 'next' || e.t === 'nextLeg' || e.t === 'start'));
    // Next player plays on its own, so a visit rule that comes with the same event does not drown it.
    if (passed) this.effects.fire([{ fact: { kind: 'nextPlayer' }, before: null }]);
  }

  /** The caller speaks in X01, 121, Catch 40, Random Checkouts, Free throw, Gotcha and Knockout only (docs/EFEKTY.md#caller). */
  private caller(l: Live, cs: Change[], turnStart: boolean): string[] {
    if (l.rec.game === 'x01') return callerLines(cs, l.view as X01View, turnStart);
    if (l.rec.game === 'randomco') return callerLinesRc(cs, l.view as RcView, turnStart);
    if (l.rec.game === 'gotcha' || l.rec.game === 'knockout') return callerLinesGotcha(cs);
    if (l.rec.game === 'freethrow') return callerLinesFreethrow(cs);
    if (l.rec.game === 'catch40') return callerLines121(cs, l.view as Catch40View, turnStart);
    return l.rec.game === '121' ? callerLines121(cs, l.view as View121, turnStart) : [];
  }

  /** Stops the timers before the database closes, so none of them broadcasts from a closed database. */
  close() {
    for (const t of [this.introTimer, this.qrTimer, this.testTimer]) if (t) clearTimeout(t);
    this.introTimer = this.qrTimer = this.testTimer = null;
  }

  private endIntro() {
    if (this.introTimer) clearTimeout(this.introTimer);
    this.introTimer = null;
    if (this.live) this.live.intro = false;
  }

  private variant(rec: LiveRecord) {
    const game = GAMES[rec.game];
    const v = game.record?.variant(rec.options, rec.roster.length);
    return v && game.record ? { ...v, ...game.record } : null;
  }

  /** The records of the variant for this roster (docs/GRY.md#rekordy-i-ekran-rekordu); `removed` leaves players out of the co-op lineup. */
  private recordInfo(rec: LiveRecord, removed: Removed[] = []): RecordInfo | null {
    const v = this.variant(rec);
    if (!v) return null;
    const coop = v.key.endsWith(':coop');
    // One result per player (co-op: per lineup), the best of each, so a place counts people, not matches.
    const rows = this.db.rankedRecords(v.key, v.better);
    const lineups = rows.map(r => r.lineup);
    const ranked: RecordResult[] = rows.map((r, i) => ({ raw: r.value, value: v.format(r.value), by: r.who, at: r.at, place: i + 1 }));
    const find = (lineup: string) => ranked[lineups.indexOf(lineup)] ?? null;
    const best = ranked[0];
    const ids = rec.roster.filter((_, i) => removed[i] !== 'match').map(r => r.playerId);
    return {
      label: v.label, value: best?.value ?? null, raw: best?.raw ?? null, by: best?.by ?? null, at: best?.at ?? null,
      better: v.better,
      coop,
      personal: rec.roster.map(r => (coop || r.playerId === null ? null : find(String(r.playerId)))),
      team: coop && !ids.includes(null) ? find((ids as number[]).sort((a, b) => a - b).join(',')) : null,
      top: ranked.slice(0, 5),
    };
  }

  /** Scores that count for records: finished games only, registered players only, and no co-op with guests. */
  private recordScores(l: Live): (number | null)[] | null {
    const v = this.variant(l.rec);
    if (!v || l.view.phase !== 'matchWon' || !('scores' in l.view)) return null;
    if (v.key.endsWith(':coop') && l.rec.roster.some(r => r.playerId === null)) return null;
    return l.view.scores.map((s, i) => (l.rec.roster[i].playerId === null || l.view.removed[i] === 'match' ? null : s));
  }

  /** New office or personal records, checked against history at the end of the game. */
  private newRecords(l: Live): Live['newRecord'] {
    const v = this.variant(l.rec);
    const scores = this.recordScores(l);
    if (!v || !scores) return null;
    const mine = scores.flatMap(s => (s === null ? [] : [s]));
    if (mine.length === 0) return null;
    const top = mine.reduce((a, b) => (beats(v.better, b, a) ? b : a));
    const office = this.db.records(v.key, v.better, 1)[0];
    const coop = v.key.endsWith(':coop');
    const personal = coop ? [] : l.rec.roster.flatMap((r, i) => {
      const s = scores[i];
      if (s === null || r.playerId === null) return [];
      const best = this.db.records(v.key, v.better, 1, r.playerId)[0];
      return !best || beats(v.better, s, best.value) ? [r.name] : [];
    });
    // Co-op scores come only without guests; a player who left has none and is not in the lineup.
    const lineup = l.rec.roster.flatMap((r, i) => (scores[i] === null ? [] : [r.playerId!]));
    const teamBest = coop ? this.db.records(v.key, v.better, 1, lineup)[0] : undefined;
    const team = coop && (!teamBest || beats(v.better, top, teamBest.value));
    const isOffice = !office || beats(v.better, top, office.value);
    return isOffice || personal.length || team ? { office: isOffice, personal, team } : null;
  }

  private checkRoster(input: unknown, max = MAX_PLAYERS, twice = (name: string) => t('{name} is in the match twice', { name })): RosterEntry[] {
    if (!Array.isArray(input) || input.length < 1) throw new UserError(t('Add at least one player'));
    if (input.length > max) throw new UserError(tn(max, 'At most {n} player', 'At most {n} players'));
    const seen = new Set<number>();
    return input.map((r: RosterEntry) => {
      if (r.playerId === null) return { playerId: null, name: cleanName(r.name) };
      const p = this.db.player(Number(r.playerId));
      if (!p) throw new UserError(t('Unknown player'));
      if (seen.has(p.id)) throw new UserError(twice(p.name));
      seen.add(p.id);
      return { playerId: p.id, name: p.name };
    });
  }

  private startMatch(gameId: unknown, options: unknown, rosterInput: unknown, tournament: LiveRecord['tournament'] = null) {
    if (this.live) throw new UserError(t('A match is already in progress'));
    if (!isGameId(gameId)) throw new UserError(t('Unknown game'));
    const game = GAMES[gameId];
    const roster = this.checkRoster(rosterInput);
    if (roster.length < game.minPlayers) throw new UserError(game.maxPlayers === game.minPlayers ? tn(game.minPlayers, '{game} is for {n} player', '{game} is for {n} players', { game: game.name }) : t('{game} needs {n} or more players', { game: game.name, n: game.minPlayers }));
    if (game.maxPlayers !== undefined && roster.length > game.maxPlayers) throw new UserError(tn(game.maxPlayers, '{game} is for {n} player', '{game} is for {n} players', { game: game.name }));
    this.summary = this.buildSummary = null;
    this.shownTournament = this.summaryTournament = null;
    // Alone there is nobody to bull off against, whatever the setup says.
    const opts = { ...game.normalizeOptions(options), ...(roster.length === 1 && { bullOff: 'off' }) };
    // Drużyny only in their games and with a split that fits the roster (docs/DRUZYNY.md).
    if ('teams' in opts && (!TEAM_GAMES.includes(gameId) || roster.length < MIN_TEAM_PLAYERS || !sidesOf(opts.teams as number[], roster.length).teams)) delete opts.teams;
    // With a bull-off the throwing order of the bull-off itself is drawn (docs/UI.md#bull-off-z-tarczy); the saved roster is already shuffled, so replay stays deterministic.
    // Teams draw the order of the teams and keep their players' order.
    if (opts.bullOff === 'closest' || opts.bullOff === 'pdc') {
      if ('teams' in opts && opts.teams) {
        const perm = Array.from({ length: Math.max(...(opts.teams as number[])) + 1 }, (_, i) => i);
        shuffle(perm);
        opts.teams = relabelTeams(opts.teams as number[], perm);
      } else shuffle(roster);
    }
    const rec: LiveRecord = { key: randomUUID(), game: gameId, options: opts, roster, startedAt: Date.now(), events: [], tournament };
    this.db.startLive(rec);
    if (gameId === 'killer') {
      const e = { t: 'numbers', numbers: drawNumbers(roster.length) };
      rec.events.push(e);
      this.db.appendLive(e);
    }
    // Random draws come from a logged seed, so undo and fixes replay the same numbers; a rematch draws a new one.
    if (gameId === 'randomco' || (gameId === 'atc' && opts.order === 'random') || (gameId === 'cricket' && opts.sectors === 'random') || (gameId === 'football' && opts.goalsOn === 'singles') || gameId === 'snakes' || gameId === 'tictactoe' || gameId === 'glass' || gameId === 'halveit' || gameId === 'survivor') {
      const e = { t: 'seed', seed: newSeed() };
      rec.events.push(e);
      this.db.appendLive(e);
    }
    const record = this.recordInfo(rec);
    const happenings = game.happenings(rec.events, roster.length, rec.options);
    this.live = { rec, view: this.compute(rec), resumed: false, lastFix: null, record, intro: !!record, newRecord: null, turnPass: 0, happenings, tournament: null };
    this.live.tournament = this.tournamentLine(this.live);
    const cs = changes([], happenings, 'other');
    this.effects.fire([{ fact: { kind: 'matchStart' }, before: null }, ...cs], this.caller(this.live, cs, true));
    this.howTo = null;
    this.bullOut = false;
    if (record) {
      this.introTimer = setTimeout(() => {
        this.endIntro();
        this.broadcast();
      }, INTRO_MS);
    }
    // Detection on, and darts still sitting in the board belong to no one.
    void this.board.prepare().catch(() => undefined);
  }

  /** Saves or drops the live match, with `report` also keeping its summary on screen. Returns the saved setup for a rematch. */
  private finish(save: boolean, report = false) {
    const l = this.live;
    if (!l) throw new UserError(t('No match in progress'));
    const { rec, view } = l;
    const game = GAMES[rec.game];
    const n = rec.roster.length;
    const { status, winners } = outcome(rec, view);
    if (status === 'finished' || save) {
      const mini = 'winners' in view ? view : null;
      const scores = this.recordScores(l);
      const legs = game.compact(rec.events, n, rec.options);
      if (report) {
        // Built again when the language changes: the report holds the game's sentences.
        this.buildSummary = () => matchReport({
          game: rec.game, description: game.describe(rec.options, n), names: rec.roster.map(r => r.name), ids: rec.roster.map(r => r.playerId), legs, view: this.compute(rec),
          checkOut: rec.game === 'x01' ? rec.options.checkOut : null, startScore: rec.game === 'x01' ? rec.options.startScore : undefined, ended: status === 'ended',
        });
        this.summary = this.buildSummary();
      }
      this.db.saveMatch({
        game: rec.game, options: savedOptions(rec), roster: rec.roster, startedAt: rec.startedAt, endedAt: Date.now(),
        status, winners, sets: 'sets' in view ? perPlayer(view.sets, sides(rec)) : [], legs,
        legsWon: legsWon(rec, view),
        variant: scores ? this.variant(rec)!.key : null,
        scores: scores ?? undefined,
        stats: mini?.stats,
        removed: view.removed.map(r => r === 'match'),
        tournament: rec.tournament,
      });
      if (rec.tournament) {
        this.settleTournament(rec.tournament.id);
        if (report) this.summaryTournament = { id: rec.tournament.id, note: l.tournament?.note ?? null };
      }
      this.backup();
    } else {
      this.db.clearLive();
    }
    this.endIntro();
    this.live = null;
    this.bullOut = false;
    return rec;
  }

  backup() {
    try {
      const dirs = [`${this.cfg.dataDir}/backups`, ...(this.cfg.extraBackupDir ? [this.cfg.extraBackupDir] : [])];
      // Effects live in the repo; git keeps their history (docs/EFEKTY.md).
      this.db.backup(dirs);
    } catch (e) {
      console.error('Backup failed', e);
    }
  }

  /** One file per bug report in bugs/, under git; the fix commit deletes it (docs/UI.md#zgłaszanie-błędów). */
  private report(client: Client, cmd: Extract<Command, { type: 'report' }>) {
    const text = String(cmd.text ?? '').trim().slice(0, 4000);
    if (!text) throw new UserError(t('Describe the bug first'));
    const at = new Date().toISOString();
    mkdirSync(BUGS_DIR, { recursive: true });
    writeFileSync(join(BUGS_DIR, `${at.replace(/[:.]/g, '-')}.json`), JSON.stringify({
      text, at, commit: COMMIT, lang: this.db.lang(),
      device: { name: client.deviceName, isLocal: client.isLocal, isPilot: this.isPilot(client) },
      where: String(cmd.where ?? '').slice(0, 200),
      userAgent: String(cmd.userAgent ?? '').slice(0, 300),
      // The event log replays the match, so a test can rebuild the exact moment.
      match: this.live?.rec ?? null,
    }, null, 2) + '\n');
  }

  /** `starter`: who threw first in the match (roster index), null when unknown. */
  private rematch(game: GameId, options: LiveRecord['options'], roster: RosterEntry[], removed: Removed[] = [], starter: number | null = null) {
    this.startMatch(game, ...(game === 'hare' ? hareRematch(options, roster, starter) : rematchSetup(options, roster, removed)));
  }

  private setQuickGame(cmd: Extract<Command, { type: 'setQuickGame' }>) {
    if ((cmd.set !== 'solo' && cmd.set !== 'multi') || !Number.isInteger(cmd.index) || cmd.index < 0 || cmd.index >= QUICK_SLOTS) throw new UserError(t('Invalid input'));
    let slot = null;
    if (cmd.slot !== null) {
      if (!isGameId(cmd.slot?.game)) throw new UserError(t('Unknown game'));
      slot = normalizeSlot(cmd.slot, cmd.set);
      if (!slot) throw new UserError(cmd.set === 'solo' ? t('{game} needs {n} or more players', { game: GAMES[cmd.slot.game].name, n: GAMES[cmd.slot.game].minPlayers }) : tn(1, '{game} is for {n} player', '{game} is for {n} players', { game: GAMES[cmd.slot.game].name }));
    }
    const q = normalizeQuickGames(this.db.quickGames());
    this.db.setQuickGames({ ...q, [cmd.set]: q[cmd.set].map((s, i) => (i === cmd.index ? slot : s)) });
  }

  private player(c: PlayerCommand): { playerId?: number } {
    switch (c.action) {
      case 'create': return { playerId: this.db.createPlayer(c.name, c.color ?? null) };
      case 'avatar': this.db.setAvatar(c.id, c.avatar); return {};
      case 'rename': this.db.renamePlayer(c.id, c.name); return {};
      case 'merge': this.db.mergePlayers(c.from, c.into); return {};
      case 'archive': this.db.archivePlayer(c.id, c.archived); return {};
      case 'anonymize': this.db.anonymizePlayer(c.id); return {};
    }
  }

  // ---------- tournaments ----------

  private createTournament(cmd: Extract<Command, { type: 'createTournament' }>): number {
    const name = String(cmd.name ?? '').trim().slice(0, 40);
    if (!name) throw new UserError(t('Name the tournament'));
    if (cmd.format !== 'cup' && cmd.format !== 'league') throw new UserError(t('Invalid input'));
    if (cmd.game !== 'x01' && cmd.game !== 'cricket') throw new UserError(t('Unknown game'));
    const { min, max } = LIMITS[cmd.format];
    const n = Array.isArray(cmd.entrants) ? cmd.entrants.length : 0;
    if (n < min || n > max) throw new UserError(cmd.format === 'cup' ? t('A Bracket is for {min} to {max} players', { min, max }) : t('A League is for {min} to {max} players', { min, max }));
    const twice = (name: string) => t('{name} is in the tournament twice', { name });
    const entrants = this.checkRoster(cmd.entrants, max, twice);
    // Guests are told apart by name in the results (ADR 0007).
    const guests = new Set<string>();
    for (const e of entrants) {
      if (e.playerId !== null) continue;
      if (guests.has(e.name.toLowerCase())) throw new UserError(twice(e.name));
      guests.add(e.name.toLowerCase());
    }
    const game = GAMES[cmd.game];
    const options = game.normalizeOptions(cmd.options);
    // Only a Bracket in X01 has a final of its own First to (docs/TURNIEJE.md); Cricket has no legs.
    const finalOptions = cmd.format === 'cup' && cmd.game === 'x01' && cmd.finalOptions ? game.normalizeOptions(cmd.finalOptions) : null;
    // Match mode Off never finishes a match by itself, and only a finished match gives a result (ADR 0007).
    if ([options, finalOptions].some(o => (o as { matchMode?: { kind: string } } | null)?.matchMode?.kind === 'off')) throw new UserError(t('A tournament match needs a winner: pick Legs or Sets.'));
    return this.db.createTournament({ name, format: cmd.format, game: cmd.game, options, finalOptions, createdAt: Date.now() }, entrants);
  }

  private startTournamentMatch(id: unknown, slot: unknown) {
    const row = this.activeTournament(id);
    const info = this.tournamentInfo(row);
    const m = readyMatches(info.view).find(x => x.slot === slot);
    if (!m || m.a === null || m.b === null) throw new UserError(t('This match is not ready to play'));
    const roster = [m.a, m.b].map(s => info.entrants[s - 1]).map(e => ({ playerId: e.playerId, name: e.name }));
    // Who throws first comes from a bull-off in every tournament match (docs/TURNIEJE.md).
    const options = { ...(m.final && row.finalOptions ? row.finalOptions : row.options), bullOff: 'closest' };
    this.startMatch(row.game, options, roster, { id: row.id, slot: m.slot });
  }

  private checkNotPlaying(id: number) {
    if (this.live?.rec.tournament?.id === id) throw new UserError(t('A match of this tournament is in progress'));
  }

  // ---------- commands ----------

  /** Ends a takeout by hand (Board Manager reset); Board Manager sends no takeoutFinished then, so the effect fires here. */
  private async endTakeout() {
    await this.board.takeoutDone();
    this.hubFx({ kind: 'takeoutEnd' });
  }

  private async run(client: Client, cmd: Command): Promise<{ playerId?: number; tournamentId?: number }> {
    if (cmd.type === 'takeControl') {
      this.pilot = { ...client };
      return {};
    }
    // Anyone who sees a bug can report it, not only the Pilot.
    if (cmd.type === 'report') {
      this.report(client, cmd);
      return {};
    }
    if (!this.isPilot(client)) throw new UserError(t('Take control first'));
    const v = this.live?.view;

    switch (cmd.type) {
      case 'startMatch':
        this.startMatch(cmd.game, cmd.options, cmd.roster);
        return {};
      case 'rematch': {
        const last = this.db.lastMatchSetup();
        if (!last) throw new UserError(t('No match to repeat'));
        this.rematch(last.game, last.options, last.roster, last.removed, last.starter);
        return {};
      }
      case 'skipIntro':
        this.endIntro();
        return {};
      case 'reroll':
        if (!v || !('canReroll' in v) || !v.canReroll) throw new UserError(t('Numbers are fixed once the first dart is in'));
        this.apply({ t: 'numbers', numbers: drawNumbers(this.live!.rec.roster.length) });
        return {};
      case 'showHowTo':
        this.howTo = isGameId(cmd.game) ? { game: cmd.game, options: cmd.options ?? this.live?.rec.options ?? null } : null;
        return {};
      case 'bullOff':
        if (v?.phase !== 'bulloff') throw new UserError(t('Bull-off is over'));
        this.bullOut = false;
        this.apply({ t: 'start', starter: cmd.starter });
        void this.board.action('reset').catch(() => undefined);
        return {};
      case 'dart':
        if (!isValidDart(cmd.dart)) throw new UserError(t('Invalid dart'));
        if (cmd.coords !== undefined && !validCoords(cmd.coords)) throw new UserError(t('Invalid input'));
        if (v?.phase !== 'throwing' || v.visit.dartsLeft === 0) throw new UserError(t('This visit is complete'));
        this.apply({ t: 'dart', dart: cmd.dart, at: Date.now(), ...(cmd.coords && { coords: cmd.coords }) });
        return {};
      case 'fix':
        // One check for every game, X01 included: its engine drops the coords, but they must not reach the log.
        if (cmd.coords !== undefined && !validCoords(cmd.coords)) throw new UserError(t('Invalid input'));
        this.apply({ t: 'fix', index: cmd.index, dart: cmd.dart, ...(cmd.coords && { coords: cmd.coords }) });
        this.live!.lastFix = { index: cmd.index, at: Date.now() };
        return {};
      case 'undo':
        // An undone bull-off dart was a bad detection; don't wait for its takeout.
        if (v?.phase === 'bulloff') this.bullOut = false;
        this.apply({ t: 'undo' });
        return {};
      case 'endTakeout':
        if (this.board.status.takeout.active) await this.endTakeout();
        return {};
      case 'next':
        // Nobody has thrown yet: the takeout is a stray one (a hand at the board), and the player keeps the turn.
        if (this.board.status.takeout.active && !this.bullOut && v?.phase === 'throwing' && v.visit.darts.length === 0) {
          await this.endTakeout();
          return {};
        }
        if (this.board.status.takeout.active || this.bullOut) await this.endTakeout();
        if (this.bullOut) {
          this.bullOut = false;
          return {};
        }
        this.apply({ t: 'next', at: Date.now() });
        return {};
      case 'nextLeg':
        this.apply({ t: 'nextLeg' });
        return {};
      case 'remove': {
        if (!this.live || !v) throw new UserError(t('No match in progress'));
        const why = removeBlock(this.live.rec.game, v, cmd.player, cmd.scope);
        if (why) throw new UserError(why);
        this.apply({ t: 'remove', player: cmd.player, scope: cmd.scope });
        return {};
      }
      case 'endMatch':
        // Random Checkouts has no end of its own, and Football, Bullseye and Catch 40 count points: Save ends them as won, with the win screen first
        // (Free throw and Hare and Hounds: with no winner).
        if (cmd.save && this.live && SAVE_ENDS.includes(this.live.rec.game) && v?.phase === 'throwing') {
          this.apply({ t: 'end' });
          return {};
        }
        this.finish(cmd.save, cmd.save);
        return {};
      case 'closeMatch': {
        // A tournament match has no rematch: the next one comes from the bracket or the table.
        if (cmd.then === 'rematch' && this.live?.rec.tournament) throw new UserError(t('Invalid input'));
        const removed = this.live?.view.removed ?? [];
        const starter = this.live?.view.order?.[0] ?? null;
        const rec = this.finish(true, cmd.then === 'summary');
        if (cmd.then === 'rematch') this.rematch(rec.game, rec.options, rec.roster, removed, starter);
        return {};
      }
      case 'closeSummary':
        this.summary = this.buildSummary = null;
        this.summaryTournament = null;
        return {};
      case 'createTournament': {
        const tournamentId = this.createTournament(cmd);
        this.summary = this.buildSummary = null;
        this.summaryTournament = null;
        this.shownTournament = tournamentId;
        return { tournamentId };
      }
      case 'startTournamentMatch':
        this.startTournamentMatch(cmd.id, cmd.slot);
        return {};
      case 'withdrawEntrant': {
        const row = this.activeTournament(cmd.id);
        const e = this.db.entrants(row.id).find(x => x.seed === cmd.seed);
        if (!e || e.withdrawn) throw new UserError(t('Invalid input'));
        // Out of a Bracket already: nothing left to withdraw from (the tournament page offers only players still in).
        const lost = this.tournamentInfo(row).view.matches.some(m => (m.a === e.seed || m.b === e.seed) && m.winner !== null && m.winner !== e.seed);
        if (row.format === 'cup' && lost) throw new UserError(t('Invalid input'));
        const tm = this.live?.rec.tournament;
        if (tm?.id === row.id && this.live!.rec.roster.some(r => (r.playerId !== null ? r.playerId === e.playerId : e.playerId === null && r.name === e.name))) {
          throw new UserError(t('{name} is playing now: end the match first', { name: e.name }));
        }
        this.db.withdrawEntrant(row.id, e.seed, Date.now());
        // A walkover can decide the tournament.
        this.settleTournament(row.id);
        return {};
      }
      case 'pickTournamentWinner': {
        const row = this.activeTournament(cmd.id);
        const tie = this.tournamentInfo(row).view.tie;
        const seeds = Array.isArray(cmd.seeds) ? [...new Set(cmd.seeds)] : [];
        // One winner after a bull-off, or all the tied ones (Shared), as the tournament page offers (docs/TURNIEJE.md).
        if (!tie || (seeds.length !== 1 && seeds.length !== tie.length) || !seeds.every(s => tie.includes(s))) throw new UserError(t('Invalid input'));
        this.db.closeTournament(row.id, 'finished', seeds, Date.now());
        return {};
      }
      case 'endTournament': {
        const row = this.activeTournament(cmd.id);
        this.checkNotPlaying(row.id);
        this.db.closeTournament(row.id, 'ended', [], Date.now());
        return {};
      }
      case 'deleteTournament': {
        if (!Number.isInteger(cmd.id) || !this.db.tournament(cmd.id)) throw new UserError(t('Unknown tournament'));
        this.checkNotPlaying(cmd.id);
        this.db.deleteTournament(cmd.id);
        if (this.shownTournament === cmd.id) this.shownTournament = 'list';
        if (this.summaryTournament?.id === cmd.id) this.summaryTournament = null;
        return {};
      }
      case 'showTournament':
        if (cmd.id !== null && cmd.id !== 'list' && !(Number.isInteger(cmd.id) && this.db.tournament(cmd.id))) throw new UserError(t('Unknown tournament'));
        // Back to tournament closes the summary.
        this.summary = this.buildSummary = null;
        this.summaryTournament = null;
        this.shownTournament = cmd.id;
        return {};
      case 'dismissResumed':
        if (this.live) this.live.resumed = false;
        return {};
      case 'board':
        if (!['reset', 'start', 'stop', 'calibrate', 'restart'].includes(cmd.action)) throw new UserError(t('Unknown action'));
        if (!this.board.status.connected) throw new UserError(t('Board is offline'));
        try {
          await this.board.action(cmd.action);
        } catch (e) {
          throw new UserError(e instanceof Error ? e.message : t('Board Manager did not answer'));
        }
        return {};
      case 'fakeBoard':
        this.useFakeBoard(!!cmd.on);
        return {};
      case 'boardTest':
        this.boardTest = cmd.on ? Date.now() : null;
        if (this.testTimer) clearTimeout(this.testTimer);
        if (cmd.on) this.testTimer = setTimeout(() => ((this.boardTest = null), this.broadcast()), TEST_TIMEOUT_MS);
        return {};
      case 'showQr':
        this.showQr = !!cmd.show;
        if (this.qrTimer) clearTimeout(this.qrTimer);
        if (this.showQr) this.qrTimer = setTimeout(() => ((this.showQr = false), this.broadcast()), QR_TIMEOUT_MS);
        return {};
      case 'boardRotated':
        this.db.setBoardRotatedAt(new Date().toISOString());
        return {};
      case 'lang':
        if (cmd.lang !== 'en' && cmd.lang !== 'pl') throw new UserError(t('Invalid input'));
        this.db.setLang(cmd.lang);
        setLang(cmd.lang);
        // The view and the record line hold sentences the game built in the old language.
        if (this.live) {
          this.live.view = this.compute(this.live.rec);
          this.live.record = this.recordInfo(this.live.rec, this.live.view.removed);
        }
        if (this.buildSummary) this.summary = this.buildSummary();
        if (this.live) this.live.tournament = this.tournamentLine(this.live);
        return {};
      case 'setQuickGame':
        this.setQuickGame(cmd);
        return {};
      case 'player':
        return this.player(cmd.cmd);
      case 'effects': {
        const leds = this.effects.store.settings().leds;
        this.effects.store.updateSettings({
          ...(cmd.sounds !== undefined && { sounds: cmd.sounds }),
          ...(cmd.caller !== undefined && { caller: cmd.caller }),
          ...(cmd.leds !== undefined && { leds: cmd.leds }),
          ...(cmd.master !== undefined && { master: cmd.master }),
          ...(cmd.muted !== undefined && { muted: cmd.muted }),
        });
        if (this.effects.store.settings().leds !== leds) this.effects.applyBase();
        // A new level plays the Next player sound on the kiosk, also when a phone is the Pilot; not with Sounds off or Mute. It goes out after the
        // state with the level (the command's broadcast), so the kiosk plays it through the new master.
        const s = this.effects.store.settings();
        const turn = this.effects.store.sound(builtinId('turn'));
        if (cmd.master !== undefined && s.sounds && !s.muted && turn) {
          setImmediate(() => this.sendFx({ sound: { url: turn.url, gain: (s.volume / 100) * (turn.volume / 100) }, anim: null, caller: null }));
        }
        return {};
      }
      case 'ledsWhite':
        if (!this.effects.wled.configured) throw new UserError(t('Set the WLED address first'));
        this.effects.ledsWhite();
        return {};
      case 'closeApp':
        setTimeout(() => this.closeApp(), 300);
        return {};
    }
  }
}

/** Tournaments in the history on the tournament list. */
const HISTORY = 20;

/** Status and winners (roster indexes) the match is saved with when it ends now. */
/** The sides of the match: its Drużyny, or every player on his own (games/teams.ts). */
const sides = (rec: LiveRecord) => sidesOf(matchTeams(rec.game, rec.options, rec.roster.length), rec.roster.length);

/** Status and winners (roster indexes) the match is saved with when it ends now. A team wins for all its players. */
function outcome(rec: LiveRecord, view: X01View | MiniView): { status: 'finished' | 'ended'; winners: number[] } {
  const S = sides(rec);
  const players = (won: number[]) => won.flatMap(s => S.members[s]);
  if (view.phase === 'matchWon') {
    return { status: 'finished', winners: players('winners' in view ? view.winners : view.matchWinner === null ? [] : [view.matchWinner]) };
  }
  if (view.phase === 'legWon' && rec.game === 'x01' && rec.options.matchMode.kind === 'off') {
    // Without match mode, ending after a leg is the normal end; most legs wins. A side removed from the match has no place in it.
    const legs = (view as X01View).legs.map((x, s) => (S.members[s].every(p => view.removed[p] === 'match') ? -1 : x));
    const best = Math.max(...legs);
    return { status: 'finished', winners: legs.filter(x => x === best).length === 1 ? players([legs.indexOf(best)]) : [] };
  }
  return { status: 'ended', winners: [] };
}

/** Legs won by each player, as saved with the match (Db.saveMatch); in a team match, the team's. */
function legsWon(rec: LiveRecord, view: X01View | MiniView): number[] {
  const game = GAMES[rec.game];
  const pts = game.points?.of(view as never);
  if (pts) return pts;
  if ('legs' in view && view.teams) return perPlayer(view.legs, sides(rec));
  const legs = game.compact(rec.events, rec.roster.length, rec.options);
  // A leg won by a team counts for each of its players.
  const S = sides(rec);
  return rec.roster.map((_, i) => legs.filter(l => l.winner !== null && S.sideOf[l.winner] === S.sideOf[i]).length);
}

/** Fisher–Yates, in place. */
function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
}

/**
 * The options as stored with a finished match: the setup plus the draw the log holds (`seed`, Killer `numbers` after any reroll), so the saved match
 * keeps what the log loses. `normalizeOptions` drops these keys wherever stored options are read, and a rematch gets them raw but `startMatch` normalizes: the description, the record variant and the next match never see them.
 */
export function savedOptions(rec: LiveRecord): LiveRecord['options'] {
  const seed = rec.events.findLast(e => e.t === 'seed'), numbers = rec.events.findLast(e => e.t === 'numbers');
  return { ...rec.options, ...(seed && { seed: seed.seed }), ...(numbers && { numbers: numbers.numbers }) };
}

/** Games where End match with Save ends the game itself, with the end screen first (docs/GRY.md). */
const SAVE_ENDS: GameId[] = ['randomco', 'football', 'bullseye', 'freethrow', 'catch40', 'hare', 'bobs27', 'snakes', 'tictactoe', 'glass', 'closest', 'halveit', 'survivor'];

/**
 * Rematch of Hare and Hounds (docs/GRY.md#hare-and-hounds): the roles swap, so last match's hound throws first as the hare.
 * No bull-off, it would draw the roles again. `starter`: last match's hare, the first in the setup order when unknown.
 */
export function hareRematch(options: LiveRecord['options'], roster: RosterEntry[], starter: number | null): [LiveRecord['options'], RosterEntry[]] {
  const hare = starter ?? 0;
  return [{ ...(options as object), bullOff: 'off' } as LiveRecord['options'], [roster[1 - hare], roster[hare]]];
}

/**
 * Setup of a rematch (docs/UI.md, Podsumowanie meczu): with a bull-off on, the same setup and a new bull-off decides
 * the order; with it off, the next player in the setup order starts. `removed` comes from the match's view.
 */
export function rematchSetup(options: LiveRecord['options'], roster: RosterEntry[], removed: Removed[] = []): [LiveRecord['options'], RosterEntry[]] {
  // Players removed from the match stay out of the rematch (docs/UI.md#wycofanie-gracza).
  const stays = (_: RosterEntry, i: number) => removed[i] !== 'match';
  const bullOff = (options as { bullOff?: string } | null)?.bullOff;
  // Teams stay as they were, without those removed; with Random the next team starts (docs/DRUZYNY.md#rematch-i-pamięć-ustawień).
  const was = (options as { teams?: number[] } | null)?.teams;
  if (was) {
    const { teams: _, ...rest } = options as { teams?: number[] };
    const teams = teamsWithout(was, i => removed[i] === 'match');
    if (teams) {
      const next = bullOff === 'closest' || bullOff === 'pdc' ? teams : rotateTeams(teams, 1);
      return [{ ...rest, teams: next } as LiveRecord['options'], roster.filter(stays)];
    }
    options = rest as LiveRecord['options'];
  }
  if (bullOff === 'closest' || bullOff === 'pdc') return [options, roster.filter(stays)];
  const kept = roster.map((r, i) => (stays(r, i) ? r : null));
  return [options, [...kept.slice(1), kept[0]].filter(r => r !== null)];
}
