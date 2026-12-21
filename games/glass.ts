// Glass: every dart pours into one shared glass; whoever pushes it over its hidden capacity loses a life (docs/GRY.md#glass). Pure, no I/O.
import type { Happening } from './effects.ts';
import { value } from './darts.ts';
import type { BullOff } from './x01/rules.ts';
import type { GameModule, MiniView, OptionDef, Turn, TurnEvent, Turns, Verdict } from './turns.ts';
import { m, t as tl, tn } from './i18n.ts';
import { BULL_OFF, compactTurns, dartSlot, frame, isGone, isValidTurnEvent, livesLabel, nextUp, normalizeByDefs, replayTurns, seeded, turnHappenings, walk } from './turns.ts';

export interface GlassOptions {
  lives: number;
  bullOff: BullOff;
}

const CAP_MIN = 150, CAP_MAX = 350;
const SPLASH_MIN = 5, SPLASH_MAX = 30;
/** Chance that a visit must throw all 3 darts. */
const ALL3 = 0.2;

const int = (rnd: () => number, lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));

interface Layer {
  player: number;
  visit: number;
  ml: number;
}

interface State extends Turn {
  lives: number[];
  glass: number;
  poured: number;
  cap: number;
  layers: Layer[];
  /** Per visit: did it have to throw 3? */
  all3: boolean[];
  /** The flag drawn for the visit that comes next. */
  nextAll3: boolean;
  /** Per visit, the pour of each dart that took effect. */
  pours: { ml: number; splash: boolean }[][];
  /** Per visit, the overflow that ended it. */
  overflowed: ({ player: number; glass: number } | null)[];
  overflows: number[];
  darts: number[];
  places: (number | null)[];
  winners: number[];
}

function play(t: Turns, players: number, startLives: number): State {
  // One generator for the whole replay, drawn in a fixed order: a glass's capacity, then the next visit's All 3 flag,
  // and a splash for every miss (and every dart filled in on an All 3 visit) as it comes. Undo and Fix draw the same.
  const rnd = seeded(t.seed);
  const lives = Array(players).fill(startLives), overflows = Array(players).fill(0), darts = Array(players).fill(0);
  const eliminatedAt: number[] = Array(players).fill(0);
  const goods: boolean[][] = [], pours: State['pours'] = [], overflowed: State['overflowed'] = [], all3: boolean[] = [];
  const fx: Happening[] = [];
  let glass = 1, poured = 0, layers: Layer[] = [], over = false, left = 3, outs = 0;
  const newCap = () => int(rnd, CAP_MIN, CAP_MAX);
  let cap = newCap();
  let nextAll3 = rnd() < ALL3;
  const alive = () => lives.flatMap((l, i) => (l > 0 && !isGone(t, i) ? [i] : []));

  for (const [vi, v] of t.visits.entries()) {
    const p = v.player;
    const must3 = nextAll3;
    all3.push(must3);
    const mine: State['pours'][number] = [];
    let hit: State['overflowed'][number] = null;
    // Misses filled in by an early Takeout were never thrown: they pour nothing, except on an All 3 visit and the first
    // dart of a visit with none thrown (a visit has at least one dart, docs/GRY.md#glass).
    const thrown = v.darts.length - v.filled;
    const w = walk(v, (d, di) => {
      if (over) return { good: false, end: true };
      const filled = di >= thrown;
      if (filled && !must3 && !(thrown === 0 && di === 0)) {
        mine.push({ ml: 0, splash: false });
        return { good: false };
      }
      const splash = d.n === 0 || filled;
      const ml = splash ? int(rnd, SPLASH_MIN, SPLASH_MAX) : value(d);
      mine.push({ ml, splash });
      poured += ml;
      const last = layers.at(-1);
      if (last && last.visit === vi) last.ml += ml;
      else layers.push({ player: p, visit: vi, ml });
      if (poured <= cap) return { good: !splash };
      // Overflow: the visit ends, a life goes, a fresh glass starts.
      hit = { player: p, glass };
      overflows[p]++;
      lives[p]--;
      fx.push({ slot: dartSlot(vi, di, 'overflow'), fact: { kind: 'game', event: 'overflow' } });
      fx.push({ slot: dartSlot(vi, di, 'life'), fact: { kind: 'game', event: 'lifeLost' } });
      if (lives[p] === 0) {
        eliminatedAt[p] = ++outs;
        fx.push({ slot: dartSlot(vi, di, 'out'), fact: { kind: 'game', event: 'eliminated' } });
      }
      if (alive().length <= 1) {
        over = true;
        fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });
      }
      glass++;
      poured = 0;
      layers = [];
      cap = newCap();
      return { good: false, end: true };
    });
    goods.push(w.good);
    pours.push(mine);
    overflowed.push(hit);
    darts[p] += Math.min(w.used, thrown);
    left = w.dartsLeft;
    if (!w.complete) continue;
    nextAll3 = rnd() < ALL3;
    // Close call: the visit ended without overflowing at 7/10 of the capacity or more.
    if (!hit && poured * 10 >= cap * 7) fx.push({ slot: `V${vi + 1}:close`, fact: { kind: 'game', event: 'closeCall' } });
  }
  // A player removed from the match can leave one with lives: he wins without another overflow.
  if (!over && t.removed.length && t.visits.length && alive().length <= 1) {
    over = true;
    fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });
  }
  // End match with Save: most lives win, ties share.
  let winners = over ? alive() : [];
  if (!over && t.ended) {
    over = true;
    const inGame = lives.flatMap((_l, i) => (isGone(t, i) ? [] : [i]));
    const most = Math.max(...inGame.map(i => lives[i]));
    winners = inGame.filter(i => lives[i] === most);
    if (winners.length) fx.push({ slot: 'match:won', fact: { kind: 'matchWon' } });
  }
  // Place: those still in by their lives, then those out by who went out last.
  const rank = (i: number) => (lives[i] > 0 ? 1000 + lives[i] : eliminatedAt[i]);
  const places = lives.map((_l, i) => (isGone(t, i) ? null : 1 + lives.filter((_l, j) => !isGone(t, j) && rank(j) > rank(i)).length));

  const last = t.visits.at(-1);
  const open = last && !last.closed ? last : null;
  const current = open ? open.player : over && last ? last.player : nextUp(t, q => lives[q] === 0);
  return {
    over, current, dartsLeft: over ? 0 : open ? left : 3, goods, fx,
    lives, glass, poured, cap, layers, all3, nextAll3, pours, overflowed, overflows, darts, places, winners,
  };
}

export interface GlassView extends MiniView {
  lives: number[];
  livesMax: number;
  out: boolean[];
  /** 1-based number of the current glass. */
  glass: number;
  /** Poured over capacity of the current glass, 0 to 1. The capacity itself stays hidden. */
  level: number;
  /** The current glass bottom-up, consecutive pours of one visit merged; fractions of the capacity. */
  layers: { player: number; fraction: number }[];
  /** The visit on screen (or the one about to start) must throw 3. */
  all3: boolean;
  /** Per dart of the visit on screen; filled darts of an All 3 visit show as splashes. */
  pours: { ml: number; splash: boolean }[];
  /** The visit on screen ended by an overflow. */
  overflow: { player: number; glass: number } | null;
  overflows: number[];
}

const hearts = (n: number) => '♥'.repeat(Math.max(0, n));
/** The fog covers the top 30% of the glass. */
export const FOG = 0.7;
const seen = (x: number) => Math.min(FOG, Math.round(x * 50) / 50);

function view(events: TurnEvent[], players: number, o: GlassOptions): GlassView {
  const run = (x: Turns) => play(x, players, o.lives);
  const t = replayTurns(events, players, o.bullOff, run);
  const s = run(t);
  const f = frame(t, s);
  const shown = f.visit.darts.length > 0;
  const vi = t.visits.length - 1;
  const pours = shown ? s.pours[vi] : [];
  const overflow = shown ? s.overflowed[vi] : null;
  const verdict: Verdict | null = f.visit.verdict ?? (overflow && f.visit.dartsLeft === 0 ? { text: tl('Overflow!'), tone: 'bad' } : null);
  const out = s.lives.map(l => l === 0);
  return {
    ...f,
    visit: { ...f.visit, verdict },
    winners: s.winners,
    hero: { big: String(pours.reduce((a, x) => a + x.ml, 0)), caption: tl('This turn'), note: `${tl('Glass {n}', { n: s.glass })} · ${livesLabel(s.lives[f.visit.player])}` },
    rows: s.lives.map((l, i) => ({ value: hearts(l), meta: out[i] ? tl('Out|elimination') : '', out: out[i] })),
    result: s.winners.length === 1 ? tn(s.lives[s.winners[0]], '{n} life left', '{n} lives left') : '',
    scores: s.lives.map(() => null),
    stats: s.overflows.map((x, i) => ({ overflows: x, darts: s.darts[i], ...(s.places[i] !== null && { place: s.places[i]! }) })),
    lives: s.lives,
    livesMax: o.lives,
    out,
    glass: s.glass,
    // The screen gets the water only up to the fog, in 2% steps: no way to work the capacity out of the view.
    level: seen(s.poured / s.cap),
    layers: s.layers.map((l, i, all) => {
      const below = all.slice(0, i).reduce((a, x) => a + x.ml, 0);
      return { player: l.player, fraction: seen((below + l.ml) / s.cap) - seen(below / s.cap) };
    }),
    all3: shown ? s.all3[vi] : s.nextAll3,
    pours,
    overflow,
    overflows: s.overflows,
  };
}

const OPTIONS: OptionDef<GlassOptions>[] = [
  {
    key: 'lives',
    label: m('Lives'),
    info: m('Lives each player starts with.'),
    choices: [[1, '1'], [2, '2'], [3, '3']],
  },
  BULL_OFF as OptionDef<GlassOptions>,
];

const DEFAULTS: GlassOptions = { lives: 3, bullOff: 'off' };

export const glass: GameModule<GlassOptions, GlassView> = {
  id: 'glass',
  name: 'Glass',
  blurb: m('Every dart pours water. Overflow the glass and lose a life.'),
  group: 'party',
  minPlayers: 2,
  maxPlayers: 8,
  defaults: DEFAULTS,
  options: OPTIONS,
  howTo: {
    goal: m('Don’t be the one who overflows the shared glass. Last player with a life wins.'),
    turn: m('One to three darts per visit, then Takeout. Some visits say “All 3 darts!”: you must throw all three.'),
    counts: m('Each dart pours as many ml as its points: T20 pours 60. A miss splashes 5 to 30 ml. The glass size is secret.'),
    win: m('Push the water over the top and you lose a life; a fresh glass starts and the next player throws. Lose your last life and you’re out.'),
  },
  normalizeOptions: input => normalizeByDefs(OPTIONS, DEFAULTS, input),
  describe: o => `Glass · ${livesLabel(o.lives)}`,
  view,
  compact: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o.lives));
    const s = play(t, players, o.lives);
    return compactTurns(t, s, players, s.winners[0] ?? null);
  },
  happenings: (events, players, o) => {
    const t = replayTurns(events, players, o.bullOff, x => play(x, players, o.lives));
    return turnHappenings(t, play(t, players, o.lives));
  },
  isValidEvent: isValidTurnEvent,
};
