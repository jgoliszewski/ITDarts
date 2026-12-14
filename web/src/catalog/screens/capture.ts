// Plays sample matches on a real hub (temp database, stub board) and saves the kiosk's state at each moment to
// states.ts for the catalog's Screens tab; typecheck then tells when a saved state no longer fits ClientState. Run again after the protocol or a game's view changes: npm run catalog:screens
import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Coords, Dart } from '../../../../games/darts.ts';
import { BOARD_ORDER, BOARD_RADIUS_MM, parseDart } from '../../../../games/darts.ts';
import type { GameId } from '../../../../games/index.ts';
import { GAMES, GAME_IDS } from '../../../../games/index.ts';
import { R, pt, spotCoords } from '../../components/Dartboard.tsx';
import type { Board } from '../../../../server/board.ts';
import type { Config } from '../../../../server/config.ts';
import type { AvatarSpec, Fig } from '../../../../server/avatar.ts';
import { DEFAULT_FIG } from '../../../../server/avatar.ts';
import { Db } from '../../../../server/db.ts';
import type { Effects } from '../../../../server/effects/index.ts';
import { Hub } from '../../../../server/hub.ts';
import { Stats } from '../../../../server/stats.ts';
import type { BoardStatus, ClientState, Command, RosterEntry, ServerMessage } from '../../../../server/protocol.ts';

const dir = mkdtempSync(join(tmpdir(), 'itdarts-screens-'));
const db = new Db(dir);
const board = Object.assign(new EventEmitter(), {
  status: {
    address: '192.168.1.50:3180', fake: false, connected: true, version: '0.27.0', detecting: true, lastEvent: null, log: [],
    frameAt: null, raw: null, takeout: { active: false, since: null }, busy: null,
  } satisfies BoardStatus,
  prepare: async () => undefined, action: async () => undefined, takeoutDone: async () => undefined,
});
const settings = { sounds: true, caller: true, leds: true, master: 80, muted: false, volume: 80 };
const effects = { fire: () => undefined, setBase: () => undefined, applyBase: () => undefined, store: { settings: () => settings, rev: 0 } };
const hub = new Hub(db, board as unknown as Board, { dataDir: dir, extraBackupDir: null, ocheMeters: 2.37, port: 3000 } as Config, effects as unknown as Effects, () => undefined, () => undefined);

let state: ClientState | null = null;
const ws = Object.assign(new EventEmitter(), {
  OPEN: 1, readyState: 1,
  send: (s: string) => {
    const m = JSON.parse(s) as ServerMessage;
    if (m.type === 'state') state = m.state;
    ws.emit('out', m);
  },
});
hub.connect(ws as never, true);
ws.emit('message', JSON.stringify({ type: 'hello', clientId: 'kiosk', deviceName: 'Laptop' }));

let id = 0;
async function cmd(c: Command) {
  const r = await new Promise<Extract<ServerMessage, { type: 'result' }>>(resolve => {
    const mine = ++id;
    // The hub sends the result first and the new state after it.
    let result: Extract<ServerMessage, { type: 'result' }> | null = null;
    const on = (m: ServerMessage) => {
      if (m.type === 'result' && m.id === mine) result = m;
      else if (m.type === 'state' && result) { ws.off('out', on); resolve(result); }
    };
    ws.on('out', on);
    ws.emit('message', JSON.stringify({ type: 'cmd', id: mine, cmd: c }));
  });
  if (!r.ok) throw new Error(`${JSON.stringify(c)}: ${r.error}`);
  return r;
}
// A fixed seed, so a new capture changes only what the code changed.
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a: number, b: number) => a + (b - a) * (0.15 + 0.7 * random());

/** Where a dart stuck, as Board Manager sends it: somewhere in its field, so the summary's heatmap has positions. */
function landing({ n, m }: Dart): Coords {
  if (n === 0) return spotCoords(...pt(between(R[5] + 20, 370), random() * 360));
  if (n === 25) return spotCoords(...pt(m === 2 ? between(0, R[0]) : between(R[0], R[1]), random() * 360));
  const [r1, r2] = m === 3 ? [R[2], R[3]] : m === 2 ? [R[4], R[5]] : random() < 0.5 ? [R[1], R[2]] : [R[3], R[4]];
  return spotCoords(...pt(between(r1, r2), BOARD_ORDER.indexOf(n) * 18 + between(-9, 9)));
}

/** Darts as "T20 T20 M"; `|` ends a short visit (Next), a full one ends by itself. */
async function play(darts: string) {
  for (const t of darts.split(/\s+/).filter(Boolean)) {
    const v = state?.match?.view;
    if (t === '|' || (v?.phase === 'throwing' && v.visit.dartsLeft === 0)) await cmd({ type: 'next' });
    if (t === '|') continue;
    const dart: Dart = t === 'M' ? { n: 0, m: 1 } : parseDart(t)!;
    await cmd({ type: 'dart', dart, coords: landing(dart) });
  }
}
const start = (game: GameId, options: unknown, roster: RosterEntry[]) => cmd({ type: 'startMatch', game, options, roster });
const skip = () => cmd({ type: 'skipIntro' });
const save = async () => { await cmd({ type: 'closeMatch', then: 'summary' }); await cmd({ type: 'closeSummary' }); };
const discard = async () => { await cmd({ type: 'endMatch', save: false }); if (state?.summary) await cmd({ type: 'closeSummary' }); };

const screens: { id: string; label: string; state: ClientState }[] = [];
const keep = (sid: string, label: string) => screens.push({ id: sid, label, state: structuredClone(state!) });

const fig = (p: Partial<Fig>): Fig => ({ ...DEFAULT_FIG, ...p });
/** Avatars the players picked; Zosia kept her initials, Ewa is from before avatars (grey). */
const AVATARS: Record<string, AvatarSpec> = {
  Ania: { kind: 'figure', color: '#E0325F', fig: fig({ skin: '#EBC2A4', hair: 'long', hairColor: '#8a4b2a', top: 'vneck' }) },
  Bartek: { kind: 'figure', color: '#16B2C9', fig: fig({ hair: 'quiff', hairColor: '#3a2a22', beard: 'short', top: 'hoodie' }) },
  Kuba: { kind: 'icon', color: '#F5D63D', icon: 'crown' },
  Ola: { kind: 'figure', color: '#4F8CFF', fig: fig({ skin: '#F6DCC6', hair: 'bun', hairColor: '#e0c27a', glasses: 'round', top: 'collar', topColor: '#2B2B33' }) },
  'Maksymilian Wierzbicki': { kind: 'figure', color: '#3CCB7F', fig: fig({ skin: '#7B4D33', hair: 'afro', hairColor: '#1b1b1f', hat: 'headphones', top: 'jersey' }) },
  Zosia: { kind: 'initials', color: '#F472B6' },
  Tomek: { kind: 'icon', color: '#FF7A59', icon: 'flame' },
};
const players: Record<string, RosterEntry> = {};
for (const name of ['Ania', 'Bartek', 'Kuba', 'Ola', 'Maksymilian Wierzbicki', 'Ewa', 'Tomek', 'Zosia']) {
  const r = await cmd({ type: 'player', cmd: { action: 'create', name } });
  if (AVATARS[name]) await cmd({ type: 'player', cmd: { action: 'avatar', id: r.playerId!, avatar: AVATARS[name] } });
  players[name] = { playerId: r.playerId!, name };
}
const { Ania, Bartek, Kuba, Ola } = players;
await cmd({ type: 'boardRotated' });
const Maks = players['Maksymilian Wierzbicki'];
const x01 = (firstTo: number) => ({ startScore: 501, checkIn: 'straight', checkOut: 'double', matchMode: { kind: 'legs', firstTo }, bullOff: 'off' });

/** A plausible result for a record variant: the best for place 0, a little worse for 1 and 2. */
function result(game: GameId, key: string, place: number): number {
  const step = [0, 3, 7][place], coop = key.includes('coop');
  switch (game) {
    case 'atc': return (key.includes('doubles') ? 58 : key.includes('trebles') ? 66 : key.includes('noskips') ? 34 : 24) - (coop ? 4 : 0) + step;
    case 'fullboard': return (key.includes('doubles') ? 92 : key.includes('trebles') ? 104 : 48) - (coop ? 6 : 0) + step;
    case '121': return (key.includes('v4') ? 146 : 139) + (key.includes('norefill') ? -7 : 0) + (coop ? 5 : 0) - step;
    case 'bobs27': return (key.includes('singles') ? 412 : 186) - step * 9;
    case 'catch40': return Math.round((Number(key.split(':')[1] ?? 40)) * 2.2) - step;
    case 'cricket': return (key.includes('random') ? 44 : 38) + step;
    case 'shanghai': return key.endsWith(':20') ? 418 - step * 5 : 112 - step * 2;
    default: return 0;
  }
}

/** Every option combination a game offers (who throws first aside), for one and for two players. */
function combos(game: GameId): { options: unknown; players: number }[] {
  const defs = GAMES[game].options.filter(d => d.key && d.key !== 'bullOff');
  let all: Record<string, unknown>[] = [{}];
  for (const d of defs) all = all.flatMap(o => d.choices.map(([v]) => ({ ...o, [d.key!]: v })));
  return all.flatMap(o => [1, 2].map(players => ({ options: GAMES[game].normalizeOptions(o), players })));
}

// Every record the lobby can show: each variant of each game with records gets three results, older than the matches played below.
const crew = [['Ewa', 'Tomek'], ['Zosia', 'Kuba'], ['Ola', 'Bartek']].map(t => t.map(n => players[n]));
const DAY = 86_400_000;
let ago = 29;
for (const game of GAME_IDS.filter(g => GAMES[g].record)) {
  const seen = new Set<string>();
  for (const { options, players: n } of combos(game)) {
    const variant = GAMES[game].record!.variant(options, n);
    if (!variant || seen.has(variant.key)) continue;
    seen.add(variant.key);
    crew.forEach((team, place) => {
      const roster = team.slice(0, n), at = Date.now() - (ago -= 0.25) * DAY;
      db.saveMatch({ game, options, roster, startedAt: at - 600_000, endedAt: at, status: 'finished', winners: [], sets: [], legs: [], variant: variant.key, scores: roster.map(() => result(game, variant.key, place)) });
    });
  }
}

const atcRun = (miss: number) => Array.from({ length: 20 }, (_, i) => `${'M '.repeat(i % 7 === 0 ? miss : 0)}S${i + 1}`).join(' ') + ' 25';

// History for the lobby's records and last match.
await start('atc', { bullOff: 'off' }, [Ania]); await skip(); await play(atcRun(0)); await save();
await start('atc', { bullOff: 'off' }, [Bartek]); await skip(); await play(atcRun(1)); await save();
await start('atc', { bullOff: 'off' }, [Ola]); await skip(); await play(atcRun(3)); await save();
// X01, two players: a checkout in sight, then a leg won and the match won.
await start('x01', x01(2), [Ania, Bartek]); await skip();
await play('T20 T20 T20 | S20 S5 S1 | T20 T20 T20 | T20 S20 S20 | T20');
keep('x01-2', 'X01 · 2 players');
await play('T19 D12');
keep('x01-leg', 'X01 · Leg won');
await cmd({ type: 'nextLeg' });
await play('S20 S1 S5 | T20 T20 T20 | M M M | T20 T20 T20 | M M M | T20 T19 D12');
keep('x01-match', 'X01 · Match won');
await cmd({ type: 'closeMatch', then: 'summary' });
keep('summary', 'Match summary');
await cmd({ type: 'closeSummary' });

// X01 with five players, one of them with a long name.
await start('x01', x01(1), [Ania, Bartek, Kuba, Ola, Maks]); await skip();
await play('T20 S20 S20 | S19 S7 T19 | S20 S20 S5 | T20 T20 S1 | S20 S1 S20 | T20 T20 S20 | S19 S19');
keep('x01-5', 'X01 · 5 players');
await discard();

// X01 in teams (docs/DRUZYNY.md): three against two, the shared score, then the team's win and its summary.
await start('x01', { ...x01(1), teams: [0, 1, 0, 1, 0] }, [Ania, Bartek, Kuba, Ola, Maks]); await skip();
await play('T20 T20 T20 | S20 S20 S20 | T20 T20 T20 | S20 S20 S20 | T20');
keep('x01-teams', 'X01 · Teams');
await play('T19 D12');
keep('x01-teams-won', 'X01 · Team won');
await cmd({ type: 'closeMatch', then: 'summary' });
keep('summary-teams', 'Match summary · Teams');
await cmd({ type: 'closeSummary' });
// Cricket in teams: two against two, shared marks.
await start('cricket', { mode: 'standard', bullOff: 'off', sectors: 'classic', teams: [0, 1, 0, 1] }, [Ania, Bartek, Kuba, Ola]); await skip();
await play('T20 S20 S19 | S18 S18 M | S20 S20 T19 | T17 S15 M | S16');
keep('cricket-teams', 'Cricket · Teams');
await discard();

/** A bull-off dart from the board, `mm` from the centre and `deg` round from the 20; Next stands in for the takeout. */
async function bull(mm: number, deg: number) {
  const [x, y] = pt(mm / BOARD_RADIUS_MM, deg);
  const dart: Dart = mm < 6.35 ? { n: 25, m: 2 } : mm < 15.9 ? { n: 25, m: 1 } : { n: BOARD_ORDER[Math.round(deg / 18) % 20], m: 1 };
  board.emit('throw', dart, { x, y });
  await new Promise(r => setTimeout(r));
}
// Bull-off, three players: a takeout, a tie of two, their rethrow and the decision.
await start('x01', { ...x01(1), bullOff: 'closest' }, [Ania, Bartek, Kuba]); await skip();
await bull(12, 40);
keep('bulloff-takeout', 'Bull-off · Take out');
await cmd({ type: 'next' }); await bull(31, 200); await cmd({ type: 'next' });
keep('bulloff', 'Bull-off · Throwing');
await bull(14, 300);
keep('bulloff-tie', 'Bull-off · Tie');
await cmd({ type: 'next' });
keep('bulloff-rethrow', 'Bull-off · Rethrow');
await bull(22, 120); await cmd({ type: 'next' }); await bull(4, 60);
keep('bulloff-won', 'Bull-off · Decided');
await discard();

// Around the Clock: the record screen, then the game.
await start('atc', { bullOff: 'off' }, [Kuba, Ola]);
keep('atc-intro', 'Record screen');
await skip();
await play('S1 S2 M | S1 M S2 | S3 S4 S5 | M S3 M | S6');
keep('atc', 'Around the Clock');
await discard();

await start('cricket', { bullOff: 'off' }, [Ania, Bartek]); await skip();
await play('T20 S20 T19 | S20 S20 M | T18 S17 S17 | T20 S19 M | S16');
keep('cricket', 'Cricket');
await discard();

await start('121', { bullOff: 'off' }, [Kuba]); await skip();
await play('T20 S20 | T20 S1 S20 | S20 S20');
keep('121', '121');
await discard();

await start('catch40', { bullOff: 'off' }, [Ola, Bartek]); await skip();
await play('S20 S20 | T13 S1 | S15 S15 S10 | S20');
keep('catch40', 'Catch 40');
await discard();

await start('shanghai', { bullOff: 'off' }, [Ania, Kuba, Ola]); await skip();
await play('S1 D1 S1 | T1 M M | M M M | S2 D2');
keep('shanghai', 'Shanghai');
await discard();

// The lobby last, with every saved match behind it; it is the first screen in the list.
keep('lobby', 'Lobby');
screens.unshift(screens.pop()!);
const stats = new Stats(db);
// The answers the lobby fetches; the catalog serves them in place of the server.
const api = { '/api/lobby/records': stats.lobbyRecords(), '/api/lobby/records?top=1': stats.lobbyTop() };

hub.close();
db.close();
rmSync(dir, { recursive: true, force: true });
writeFileSync(new URL('./states.ts', import.meta.url), `// Made by capture.ts (npm run catalog:screens); do not edit.
import type { ClientState } from '../../../../server/protocol.ts';

export const SCREENS: { id: string; label: string; state: ClientState }[] = ${JSON.stringify(screens, null, 1)};

/** What the lobby fetches from the server, by address. */
export const API: Record<string, unknown> = ${JSON.stringify(api, null, 1)};
`);
console.log(`${screens.length} screens: ${screens.map(s => s.id).join(', ')}`);
