import { describe, expect, it } from 'vitest';
import { parseDart } from './darts.ts';
import { drawBoard, snakes } from './snakes.ts';
import type { TurnEvent } from './turns.ts';
import { seeded } from './turns.ts';

let clock = 0;
const d = (s: string): TurnEvent => ({ t: 'dart', dart: parseDart(s)!, at: ++clock });
const next: TurnEvent = { t: 'next', at: 0 };
const visit = (...s: string[]): TurnEvent[] => [...s.map(d), next];
const SEED = 26;
const seed: TurnEvent = { t: 'seed', seed: SEED };
const o = snakes.defaults;
const board = drawBoard(seeded(SEED));
const play = (...log: TurnEvent[]) => snakes.view([seed, ...log], 2, o);
/** Cells a pawn can stand on after a move: not the start of a ladder or snake. */
const starts = new Set([...board.ladders, ...board.snakes].map(([a]) => a));

describe('snakes and ladders board', () => {
  it('follows the generator rules for any seed', () => {
    // Seed 152819005 gets stuck on its first try and draws the board again.
    for (const s of [...Array.from({ length: 500 }, (_, i) => i + 1), 152819005]) {
      const b = drawBoard(seeded(s));
      expect(b.ladders).toHaveLength(7);
      expect(b.snakes).toHaveLength(7);
      const all = [...b.ladders, ...b.snakes];
      expect(new Set(all.flat()).size, `seed ${s}: a cell starts or ends two things`).toBe(28);
      for (const [a, z] of all) {
        const [ca, ra] = colRow(a), [cz, rz] = colRow(z);
        expect(Math.abs(ra - rz), `seed ${s}: ${a}-${z} rows`).toBeGreaterThanOrEqual(1);
        expect(Math.abs(ra - rz), `seed ${s}: ${a}-${z} rows`).toBeLessThanOrEqual(4);
        expect(Math.abs(ca - cz), `seed ${s}: ${a}-${z} columns`).toBeLessThanOrEqual(3);
      }
      const over = all.flatMap(x => all.flatMap(y => (x === y ? [] : y.filter(end => away(x, end) < 0.6 - 1e-9).map(end => `${x} over ${end}`))));
      expect(over, `seed ${s}: runs over an end`).toEqual([]);
      const pairs = all.flatMap((x, i) => all.slice(i + 1).filter(y => crosses(x, y)).map(y => [x, y]));
      expect(pairs.length, `seed ${s}: crossings`).toBeLessThanOrEqual(4);
      expect(new Set(pairs.flat()).size, `seed ${s}: one thing crosses two`).toBe(pairs.length * 2);
      for (const [a, z] of b.ladders) {
        expect(z - a).toBeGreaterThanOrEqual(8);
        expect(a).toBeGreaterThanOrEqual(2);
        expect(z).toBeLessThan(100);
      }
      for (const [a, z] of b.snakes) {
        expect(a - z).toBeGreaterThanOrEqual(8);
        expect(a).toBeLessThan(100);
        expect(z).toBeGreaterThan(1);
      }
      expect(b.snakes.some(([a]) => a >= 91)).toBe(true);
    }
  });

  it('draws the same board from the same seed and another from another', () => {
    expect(drawBoard(seeded(3))).toEqual(drawBoard(seeded(3)));
    expect(drawBoard(seeded(3))).not.toEqual(drawBoard(seeded(4)));
  });
});

describe('snakes and ladders moves', () => {
  it('moves by the last digit of the number, 10 for 10 and 20, without multipliers', () => {
    const m = (s: string) => snakes.view([seed, d(s)], 2, o).moves[0];
    expect(m('S7').steps).toBe(7);
    expect(m('T7').steps).toBe(7);
    expect(m('D17').steps).toBe(7);
    expect(m('S10').steps).toBe(10);
    expect(m('T20').steps).toBe(10);
  });

  it('moves after every dart, the next dart starting from the new cell', () => {
    const v = play(d('S1'), d('S1'));
    expect(v.moves.map(x => [x.from, x.steps])).toEqual([[0, 1], [v.moves[0].to, 1]]);
  });

  it('climbs a ladder and slides down a snake, with a Happening for each', () => {
    const [foot, top] = board.ladders.find(([a]) => a <= 10)
      ?? (() => { throw new Error('seed 26 needs a ladder within 10'); })();
    const v = play(d(`S${foot}`));
    expect(v.pos[0]).toBe(top);
    expect(v.moves[0]).toMatchObject({ from: 0, to: top, via: 'ladder', at: foot });
    const fx = snakes.happenings([seed, d(`S${foot}`)], 2, o);
    expect(fx).toContainEqual({ slot: 'V1D1:ladder', fact: { kind: 'game', event: 'ladder' } });

    // Walk to a cell just before a snake's head, then land on it.
    const [head, tail] = board.snakes[0];
    const log = walkTo(head);
    const w = snakes.view([seed, ...log], 1, o);
    expect(w.pos[0]).toBe(tail);
    expect(w.moves.at(-1)).toMatchObject({ to: tail, via: 'snake', at: head });
    expect(snakes.happenings([seed, ...log], 1, o).some(h => h.fact.kind === 'game' && h.fact.event === 'snake')).toBe(true);
  });

  it('gives a miss 1–6 from the seed, the same on every replay', () => {
    const v = play(d('MISS'));
    expect(v.moves[0].luck).toBeGreaterThanOrEqual(1);
    expect(v.moves[0].luck).toBeLessThanOrEqual(6);
    expect(v.moves[0].steps).toBe(v.moves[0].luck);
    expect(play(d('MISS'), d('S1'), { t: 'undo' }).moves[0]).toEqual(v.moves[0]);
    expect(play(d('S5'), { t: 'fix', index: 0, dart: parseDart('MISS')! }).moves[0]).toEqual(v.moves[0]);
  });

  it('gives nothing for the misses filled in when a visit is closed early', () => {
    const v = play(...visit('S1'), d('S2'));
    expect(v.pos[0]).toBe(posAfter([1]));
    expect(v.stats[0].darts).toBe(1);
  });

  it('takes a bull to the nearest ladder ahead and up it, or 10 cells with no ladder ahead', () => {
    const first = [...board.ladders].sort((a, b) => a[0] - b[0])[0];
    for (const bull of ['25', 'Bull']) {
      const v = play(d(bull));
      expect(v.moves[0]).toMatchObject({ from: 0, to: first[1], via: 'ladder', at: first[0], bull: true });
    }
    const lastFoot = Math.max(...board.ladders.map(([a]) => a));
    const log = walkTo(freeFrom(lastFoot + 1, 1));
    const v = snakes.view([seed, ...log, d('25')], 1, o);
    const m = v.moves.at(-1)!;
    expect(m.steps).toBe(10);
    expect(m.bull).toBe(true);
  });

  it('bounces back from 100, and the cell after the bounce works', () => {
    const c = freeFrom(96, -1);
    const v = snakes.view([seed, ...walkTo(c), d('S9')], 1, o);
    const m = v.moves.at(-1)!;
    expect(m.from).toBe(c);
    expect(m.bounce).toBe(true);
    const back = 200 - c - 9;
    const snake = board.snakes.find(([a]) => a === back);
    const ladder = board.ladders.find(([a]) => a === back);
    expect(m.to).toBe(snake?.[1] ?? ladder?.[1] ?? back);
  });

  it('wins at once on exactly 100, mid-visit, and places the rest by cell', () => {
    const c = freeFrom(96, -1);
    const log = walkTo(c);
    const v = snakes.view([seed, ...log, d(`S${100 - c}`), d('S1')], 1, o);
    expect(v.phase).toBe('matchWon');
    expect(v.winners).toEqual([0]);
    expect(v.visit.dartsLeft).toBe(0);
    expect(v.moves.at(-1)!.to).toBe(100);

    const two = snakes.view([seed, ...interleave(log), d(`S${100 - c}`)], 2, o);
    expect(two.winners).toEqual([0]);
    expect(two.stats.map(s => s.place)).toEqual([1, 2]);
  });

  it('does not win on 99', () => {
    // Seed 2 leaves 99 free of ladders and snakes.
    const s2: TurnEvent = { t: 'seed', seed: 2 };
    const b2 = drawBoard(seeded(2));
    const log = walkTo(99, s2, new Set([...b2.ladders, ...b2.snakes].map(([a]) => a)));
    const v = snakes.view([s2, ...log], 1, o);
    expect(v.pos[0]).toBe(99);
    expect(v.phase).not.toBe('matchWon');
  });

  it('ends a saved match with the furthest player winning, ties sharing', () => {
    const end: TurnEvent = { t: 'end' };
    const v = play(...visit('S5', 'S1'), ...visit('S3'), end);
    expect(v.phase).toBe('matchWon');
    expect(v.pos).toEqual([6, 3]);
    expect(v.winners).toEqual([0]);
    const tie = play(...visit('S3'), ...visit('S3'), end);
    expect(tie.pos).toEqual([3, 3]);
    expect(tie.winners).toEqual([0, 1]);
    expect(play(end).winners).toEqual([]);
  });

  it('skips a removed player, who never wins', () => {
    const v = play(...visit('S1'), { t: 'remove', player: 1, scope: 'match' }, ...visit('S1'));
    expect(v.current).toBe(0);
    expect(v.removed).toEqual([null, 'match']);
    // Removed while furthest: Save gives the win to the furthest player still in.
    const saved = snakes.view([seed, ...visit('S3'), ...visit('S8'), ...visit('S1'), { t: 'remove', player: 1, scope: 'match' }, { t: 'end' }], 3, o);
    expect(saved.pos).toEqual([3, 8, 1]);
    expect(saved.winners).toEqual([0]);
    expect(saved.stats[1].place).toBeUndefined();
  });

  it('counts ladders, snakes and darts per player', () => {
    const [foot] = board.ladders.find(([a]) => a <= 10)!;
    const v = play(d(`S${foot}`), d('MISS'));
    expect(v.stats[0]).toMatchObject({ ladders: 1, snakes: 0, darts: 2 });
  });

  it('describes itself and shows the cells to go on the tiles', () => {
    expect(snakes.describe(o, 2)).toBe('Snakes and Ladders');
    expect(snakes.group).toBe('party');
    expect(snakes.minPlayers).toBe(2);
    const v = play(d('S2'));
    expect(v.rows[1].value).toBe('0');
  });
});

/** Column and row of a cell, as drawn: rows snake left and right. */
function colRow(n: number): [number, number] {
  const i = n - 1, row = Math.floor(i / 10);
  return [row % 2 ? 9 - (i % 10) : i % 10, row];
}

/** How far, in cells, the straight line of a ladder or snake runs from the centre of a cell. */
function away([a, z]: [number, number], cell: number): number {
  const [[ax, ay], [zx, zy], [cx, cy]] = [colRow(a), colRow(z), colRow(cell)];
  const dx = zx - ax, dy = zy - ay;
  const t = Math.min(1, Math.max(0, ((cx - ax) * dx + (cy - ay) * dy) / (dx ** 2 + dy ** 2)));
  return Math.hypot(cx - ax - t * dx, cy - ay - t * dy);
}

/** Do two ladders or snakes, drawn as straight lines, cross? */
function crosses([a1, z1]: [number, number], [a2, z2]: [number, number]): boolean {
  const [p, q, r, s] = [colRow(a1), colRow(z1), colRow(a2), colRow(z2)];
  const side = (a: number[], b: number[], c: number[]) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  return side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0;
}

/** The nearest cell from `x` going by `dir` that starts no ladder or snake. */
function freeFrom(x: number, dir: 1 | -1): number {
  while (starts.has(x)) x += dir;
  return x;
}

/** The cell after single darts of these numbers from 0, following ladders and snakes. */
function posAfter(ns: number[]): number {
  return snakes.view([seed, ...ns.map(n => d(`S${n}`))], 1, o).pos[0];
}

/** Solo darts that land on `cell`, stepping over starts of ladders and snakes on the way; the next dart can follow at once. */
function walkTo(cell: number, sd = seed, st = starts): TurnEvent[] {
  const log: TurnEvent[] = [];
  let pos = 0, inVisit = 0, landed = 0;
  // Ends once a dart lands on `cell`, also when a snake or ladder then takes the pawn on.
  while (landed !== cell) {
    if (log.length > 60) throw new Error(`walk to ${cell}: too long, at ${pos}`);
    let k = Math.min(9, cell - pos);
    while (k > 1 && st.has(pos + k) && pos + k !== cell) k--;
    if (st.has(pos + k) && pos + k !== cell) throw new Error(`cannot step over ${pos + k}`);
    // A visit takes three darts, then the takeout; the last visit stays open.
    if (inVisit === 3) {
      log.push(next);
      inVisit = 0;
    }
    log.push(d(`S${k}`));
    inVisit++;
    const move = snakes.view([sd, ...log], 1, o).moves.at(-1)!;
    landed = move.at ?? move.to;
    if (landed === pos || landed > cell) throw new Error(`walk to ${cell} stuck or overshot at ${landed}`);
    pos = move.to;
  }
  if (inVisit === 3) log.push(next);
  return log;
}

/** A solo walk turned into a 2-player log: player 1 throws S1 S1 S1 between player 0's visits. */
function interleave(solo: TurnEvent[]): TurnEvent[] {
  const out: TurnEvent[] = [];
  let open: TurnEvent[] = [];
  for (const e of solo) {
    if (e.t === 'next') {
      out.push(...open, next, d('S1'), d('S1'), d('S1'), next);
      open = [];
    } else open.push(e);
  }
  return [...out, ...open];
}
