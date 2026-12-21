// A match from history (docs/STATYSTYKI.md#szczegóły-meczu-z-historii): the summary rebuilt from what the database keeps.
import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseDart } from '../games/darts.ts';
import type { Board } from './board.ts';
import type { Config } from './config.ts';
import { Db } from './db.ts';
import type { Effects } from './effects/index.ts';
import { Hub } from './hub.ts';
import type { ClientState, Command, ServerMessage } from './protocol.ts';
import { Stats } from './stats.ts';

let dir: string;
let db: Db;
let hub: Hub;
let stats: Stats;
let ann: number, bob: number;

function client() {
  const ws = Object.assign(new EventEmitter(), { OPEN: 1, readyState: 1, send: (s: string) => ws.emit('out', JSON.parse(s)) });
  let state: ClientState | undefined;
  ws.on('out', (m: ServerMessage) => m.type === 'state' && (state = m.state));
  hub.connect(ws as never, true);
  let id = 0;
  ws.emit('message', JSON.stringify({ type: 'hello', clientId: 'laptop', deviceName: 'test' }));
  const send = (cmd: Command) => new Promise<Extract<ServerMessage, { type: 'result' }>>(resolve => {
    const mine = ++id;
    const on = (m: ServerMessage) => {
      if (m.type === 'result' && m.id === mine) {
        ws.off('out', on);
        resolve(m);
      }
    };
    ws.on('out', on);
    ws.emit('message', JSON.stringify({ type: 'cmd', id: mine, cmd }));
  });
  return { send, state: async () => { await new Promise(r => setImmediate(r)); return state!; } };
}

/** Throws visits of up to three darts, a Next after each. */
async function visits(send: ReturnType<typeof client>['send'], ...vs: string[][]) {
  for (const v of vs) {
    for (const d of v) await send({ type: 'dart', dart: parseDart(d)! });
    await send({ type: 'next' });
  }
}

const lastId = () => (db.sql.prepare('SELECT MAX(id) AS id FROM matches').get() as { id: number }).id;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'itdarts-history-'));
  db = new Db(dir);
  const board = Object.assign(new EventEmitter(), {
    status: { connected: true, takeout: { active: false, since: null } },
    prepare: async () => undefined, action: async () => undefined, takeoutDone: async () => undefined,
  });
  const effects = { fire: () => undefined, setBase: () => undefined, applyBase: () => undefined, store: { settings: () => ({}), rev: 0 } };
  hub = new Hub(db, board as unknown as Board, { dataDir: dir, extraBackupDir: null, ocheMeters: 2.37, port: 0 } as Config, effects as unknown as Effects, () => undefined, () => undefined);
  stats = new Stats(db);
  ann = db.createPlayer('Ann');
  bob = db.createPlayer('Bob');
});

afterEach(() => {
  hub.close();
  db.close();
  rmSync(dir, { recursive: true, force: true });
});

describe('a match from history', () => {
  it('is the summary shown after the match, with the scores as the lobby shows them', async () => {
    const c = client();
    await c.send({ type: 'takeControl' });
    await c.send({ type: 'startMatch', game: 'cricket', options: { bullOff: 'off' }, roster: [{ playerId: ann, name: 'Ann' }, { playerId: bob, name: 'Bob' }] });
    await c.send({ type: 'skipIntro' });
    await visits(c.send, ['T20', 'T19', 'T18'], ['S1', 'S1', 'S1'], ['T17', 'T16', 'T15'], ['S1', 'S1', 'S1']);
    // Save shows the summary right away.
    await c.send({ type: 'endMatch', save: true });
    const live = (await c.state()).summary!;
    const m = stats.match(lastId())!;
    // The line is the one thing that differs: the game's sentence is not stored.
    expect({ ...m.report, line: '' }).toEqual({ ...live, line: '' });
    expect(m.missing).toEqual([]);
    expect(m.guests).toBe(false);
  });

  it('has the teams of a team match, as after it', async () => {
    const cy = db.createPlayer('Cy');
    const c = client();
    await c.send({ type: 'takeControl' });
    await c.send({ type: 'startMatch', game: 'cricket', options: { bullOff: 'off', teams: [0, 1, 0] }, roster: [{ playerId: ann, name: 'Ann' }, { playerId: bob, name: 'Bob' }, { playerId: cy, name: 'Cy' }] });
    await c.send({ type: 'skipIntro' });
    await visits(c.send, ['T20', 'T19', 'T18'], ['S1', 'S1', 'S1'], ['T17', 'T16', 'S20']);
    await c.send({ type: 'endMatch', save: true });
    const live = (await c.state()).summary!;
    expect(live.teams).not.toBeNull();
    expect({ ...stats.match(lastId())!.report, line: '' }).toEqual({ ...live, line: '' });
  });

  it('shows the minigame scores by name in the line', async () => {
    const c = client();
    await c.send({ type: 'takeControl' });
    await c.send({ type: 'startMatch', game: 'cricket', options: { bullOff: 'off' }, roster: [{ playerId: ann, name: 'Ann' }, { playerId: bob, name: 'Bob' }] });
    await c.send({ type: 'skipIntro' });
    await visits(c.send, ['T20', 'T20', 'S1'], ['S1', 'S1', 'S1']);
    await c.send({ type: 'endMatch', save: true });
    expect(stats.match(lastId())!.report.line).toBe('Ann 60 · Bob 0');
  });

  it('rebuilds X01 from the stored visits; a guest has no darts and the note says so', async () => {
    const c = client();
    await c.send({ type: 'takeControl' });
    await c.send({ type: 'startMatch', game: 'x01', options: { startScore: 101, checkOut: 'double', matchMode: { kind: 'legs', firstTo: 1 }, bullOff: 'off' }, roster: [{ playerId: ann, name: 'Ann' }, { playerId: null, name: 'Gus' }] });
    await c.send({ type: 'skipIntro' });
    await visits(c.send, ['S20', 'S20', 'S20'], ['T20', 'T20', 'S20'], ['S1', 'D20']);
    await c.send({ type: 'closeMatch', then: 'summary' });
    const live = (await c.state()).summary!;
    const m = stats.match(lastId())!;
    expect(m.guests).toBe(true);
    expect(live).toMatchObject({ kicker: 'WINNER', title: 'Ann', line: '1–0' });
    expect(m.report).toMatchObject({ kicker: live.kicker, title: live.title, line: live.line, names: ['Ann', 'Gus'], ids: [ann, null] });
    expect(m.report.x01![0]).toEqual(live.x01![0]);
    expect(m.report.heat[0]).toEqual(live.heat[0]);
    expect(m.report.heat[1]).toEqual({ darts: [], noPos: 0, visits: 0 });
  });

  it('keeps the keys an older match was saved without', () => {
    // Saved before visits by marks: the stats have no marks3 … whiteHorses.
    const id = db.saveMatch({
      game: 'cricket', options: { bullOff: 'off' }, roster: [{ playerId: ann, name: 'Ann' }, { playerId: bob, name: 'Bob' }],
      startedAt: 1000, endedAt: 2000, status: 'finished', winners: [0], sets: [], legs: [], legsWon: [40, 0],
      stats: [{ darts: 30, marks: 21, points: 40, closed: 7 }, { darts: 27, marks: 12, points: 0, closed: 4 }],
    });
    const m = stats.match(id)!;
    expect(m.missing).toEqual(['marks3', 'marks4', 'marks5', 'marks6', 'marks7', 'marks8', 'marks9', 'whiteHorses']);
    expect(m.report.totals).toEqual([{ darts: 30, marks: 21, points: 40, closed: 7 }, { darts: 27, marks: 12, points: 0, closed: 4 }]);
    expect(m.report).toMatchObject({ kicker: 'WINNER', title: 'Ann', line: 'Ann 40 · Bob 0' });
    expect(m.endedAt).toBe(2000);
  });

  it('puts a player who left last, greyed', () => {
    const id = db.saveMatch({
      game: 'cricket', options: { bullOff: 'off' }, roster: [{ playerId: ann, name: 'Ann' }, { playerId: bob, name: 'Bob' }],
      startedAt: 1000, endedAt: 2000, status: 'finished', winners: [1], sets: [], legs: [], legsWon: [0, 0], removed: [true, false],
      stats: [{ darts: 3 }, { darts: 9 }],
    });
    expect(stats.match(id)!.report).toMatchObject({ names: ['Bob', 'Ann'], left: [false, true], totals: [{ darts: 9 }, { darts: 3 }] });
  });

  it('has no match for an unknown id', () => {
    expect(stats.match(999)).toBeNull();
  });
});
