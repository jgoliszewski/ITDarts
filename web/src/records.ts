// What the records show during a game: the hero's record pills, the 121 ladder flags, the record screen and the records
// modal (docs/GRY.md#rekordy-i-ekran-rekordu). Pure, so it can be tested without a DOM.
import type { GameId } from '../../games/index.ts';
import { t, tn } from './i18n.ts';
import type { Command, LobbyRecord, PlayerInfo, RecordInfo, RecordResult, RosterEntry } from '../../server/protocol.ts';

export type RecordKind = 'best' | 'pb' | 'both';

export interface Pill {
  kind: RecordKind;
  label: string;
  /** null shows as “–”. */
  value: number | null;
  /** The game can no longer beat it. */
  out: boolean;
}

/** The player's own record next to the office one: the PB, in co-op the Team best. Null for a guest, and in co-op with one, who keep none. */
export function ownRecord(r: RecordInfo, roster: RosterEntry[], player: number): { label: 'PB' | 'Team'; res: RecordResult | null } | null {
  if (r.coop) return roster.some(p => p.playerId === null) ? null : { label: 'Team', res: r.team };
  return roster[player]?.playerId == null ? null : { label: 'PB', res: r.personal[player] ?? null };
}

/** The pill's name for the own record: PB, or Team for the lineup's. */
const ownLabel = (l: 'PB' | 'Team') => (l === 'Team' ? t('Team') : l);

/** Their own best is the office record itself (a tie set later is not). */
const holds = (res: RecordResult | null | undefined) => res?.place === 1;

/** Best over PB (Team), or one merged pill; `bound` is the best the game can still reach, null when the game does not tell. */
export function recordPills(r: RecordInfo, roster: RosterEntry[], player: number, bound: number | null): Pill[] {
  // A tie beats nothing, as at the end of the game.
  const out = (v: number | null) => v !== null && bound !== null && (r.better === 'lower' ? bound >= v : bound <= v);
  const own = ownRecord(r, roster, player);
  if (own && holds(own.res)) return [{ kind: 'both', label: `${t('Best')} · ${ownLabel(own.label)}`, value: r.raw, out: out(r.raw) }];
  const pills: Pill[] = [{ kind: 'best', label: t('Best'), value: r.raw, out: out(r.raw) }];
  if (own) pills.push({ kind: 'pb', label: ownLabel(own.label), value: own.res?.raw ?? null, out: out(own.res?.raw ?? null) });
  return pills;
}

export interface LadderMark {
  value: number;
  kind: RecordKind;
  label: string;
}

/** 121: the targets the ladder flags, the PB (Team) first; only those that exist. */
export function ladderMarks(r: RecordInfo | null, roster: RosterEntry[]): LadderMark[] {
  if (!r || r.raw === null) return [];
  const own = ownRecord(r, roster, 0);
  if (own && holds(own.res)) return [{ value: r.raw, kind: 'both', label: `${t('Best')} · ${ownLabel(own.label)}` }];
  return [...(own?.res ? [{ value: own.res.raw, kind: 'pb' as const, label: ownLabel(own.label) }] : []), { value: r.raw, kind: 'best', label: t('Best') }];
}

/** A cell of the record panel (docs/UI.md, Panel rekordu): this game's number, the PB (co-op: Team), the office best. */
export interface PanelCell {
  kind: 'now' | RecordKind;
  label: string;
  value: number | null;
  out: boolean;
}

/**
 * The record panel in the left column: this game's number first, then the PB (Team) and the office best under its holder's
 * name, or one merged "Best · PB" cell for the holder. Guests have no PB cell. A record the game can no longer beat is out.
 */
export function recordPanel(r: RecordInfo, roster: RosterEntry[], player: number, bound: number | null, now: { label: string; value: number | null }): PanelCell[] {
  const pills = recordPills(r, roster, player, bound);
  const own = pills.filter(p => p.kind === 'pb');
  const best = pills.filter(p => p.kind !== 'pb').map(p => (p.kind === 'best' ? { ...p, label: r.by ?? t('Best') } : p));
  return [{ kind: 'now', label: now.label, value: now.value, out: false }, ...own, ...best];
}

/** A row of the target axis (docs/UI.md, Oś celów): a target, how it went, and its flags or points. */
export interface AxisRow {
  /** null: an empty row before the first target. */
  t: number | null;
  state: 'done' | 'zero' | 'cur' | 'next';
  /** Catch 40: the points the target gave ("+3", "0"). */
  note: string | null;
  flags: { kind: RecordKind; label: string; beaten: boolean; far: boolean }[];
}

/** Targets ahead of the current one on the 121 axis. */
export const AXIS_AHEAD = 5;

/**
 * 121: the last target cleared, the current one and five ahead. At the start the target before the first one stands in for
 * the last cleared (green, so the axis starts at the left edge rather than with an empty column). A record flag sits on its
 * target, hangs on the last row with an arrow while the record is further, and is ticked once the game has cleared it (then
 * it leaves with its row).
 */
export function axis121(target: number, marks: LadderMark[], start: number): AxisRow[] {
  const rows: AxisRow[] = [];
  for (let t = target - 1; t <= target + AXIS_AHEAD; t++) {
    const shown = t >= start - 1;
    const flags = t >= start ? marks.filter(m => m.value === t).map(m => ({ kind: m.kind, label: m.label, beaten: t < target, far: false })) : [];
    rows.push({ t: shown ? t : null, state: t < target ? 'done' : t === target ? 'cur' : 'next', note: null, flags });
  }
  rows[rows.length - 1].flags.push(...marks.filter(m => m.value > target + AXIS_AHEAD).map(m => ({ kind: m.kind, label: m.label, beaten: false, far: true })));
  return rows;
}

/** Rows on the Catch 40 axis. */
export const AXIS_ROWS = 8;

/**
 * Catch 40: the targets played with the points each gave, the current one and the next two, `AXIS_ROWS` in all; at the start
 * more targets ahead fill the rows, at the end more played ones. `target` past the last one (all played) has no current row.
 */
export function axisCatch40(first: number, history: number[], targets: number): AxisRow[] {
  const target = first + history.length;
  const last = first + targets - 1;
  const rows: AxisRow[] = history.map((p, k) => ({ t: first + k, state: p ? 'done' : 'zero', note: p ? `+${p}` : '0', flags: [] }));
  for (let t = target; t <= last; t++) rows.push({ t, state: t === target ? 'cur' : 'next', note: null, flags: [] });
  const cur = Math.min(history.length, rows.length - 1);
  const from = Math.max(0, Math.min(cur - (AXIS_ROWS - 3), rows.length - AXIS_ROWS));
  return rows.slice(from, from + AXIS_ROWS);
}

/** One dart of the attempt bar (docs/UI.md, Pasek podejścia). */
export interface AttemptDart {
  state: 'used' | 'cur' | 'free';
  /** Catch 40: the points a checkout with this dart gives. */
  pts: number | null;
}

/**
 * The darts of a 121 or Catch 40 attempt in visits of three: used, the one to throw (none once the attempt is over) and free;
 * `now` is the visit the dart to throw is in. `points` gives each dart the points a checkout with it would give.
 */
export function attemptBar(total: number, left: number, points?: (dart: number) => number): { visits: AttemptDart[][]; now: number } {
  const used = total - left;
  const darts = Array.from({ length: total }, (_, k): AttemptDart => ({
    state: k < used ? 'used' : k === used ? 'cur' : 'free',
    pts: points ? points(k + 1) : null,
  }));
  return { visits: Array.from({ length: Math.ceil(total / 3) }, (_, v) => darts.slice(v * 3, v * 3 + 3)), now: Math.min(Math.floor(used / 3), Math.ceil(total / 3) - 1) };
}

/** The record screen's row for a player (co-op: the lineup) off the podium. */
export interface PbRow {
  label: 'PB' | 'Team';
  who: string;
  /** The number and its unit, null for no result yet. */
  num: string | null;
  unit: string;
  place: number | null;
  /** The date, 'first' for no result yet, null for none shown. */
  when: number | 'first' | null;
}

function pbRow(label: PbRow['label'], who: string, res: RecordResult | null | undefined, dated: boolean): PbRow {
  const [num, unit] = res ? splitValue(res.value) : [null, ''];
  return { label, who, num, unit, place: res?.place ?? null, when: !res ? 'first' : dated ? res.at : null };
}

/** A step of the record screen's podium: the office top 3, with the players of this match on it marked. */
export interface PodiumStep { place: number; num: string; unit: string; by: string; mine: boolean }

/**
 * The record screen (docs/UI.md#rekordy-w-trakcie-gry): the office top 3 as a podium and a PB pill (co-op: Team) only for
 * players not on it, dated for a solo player. Guests have none. Nothing while the variant has no record at all.
 */
export function recordPodium(r: RecordInfo, roster: RosterEntry[]): { steps: PodiumStep[]; pills: PbRow[]; two: boolean } {
  if (r.raw === null) return { steps: [], pills: [], two: false };
  const onPodium = (res: RecordResult | null | undefined) => !!res && res.place <= 3;
  const mine = new Set(r.coop ? [r.team?.place] : roster.map((p, i) => (p.playerId === null ? undefined : r.personal[i]?.place)));
  const steps = r.top.filter(t => t.place <= 3).map(t => {
    const [num, unit] = splitValue(t.value);
    return { place: t.place, num, unit, by: t.by, mine: mine.has(t.place) };
  });
  if (r.coop) {
    const own = ownRecord(r, roster, 0);
    const pills = own && !onPodium(own.res) ? [pbRow('Team', own.res?.by ?? roster.map(p => p.name).join(' & '), own.res, true)] : [];
    return { steps, pills, two: false };
  }
  const solo = roster.length === 1;
  const pills = roster.flatMap((p, i): PbRow[] => {
    const res = r.personal[i];
    return p.playerId === null || onPodium(res) ? [] : [pbRow('PB', p.name, res, solo)];
  });
  return { steps, pills, two: pills.length >= 5 };
}

export type TopRow = (RecordResult & { me: boolean }) | 'gap';

/** The office top 5 with the throwing player's (co-op: the lineup's) row marked, and that row under a gap when it is lower. */
export function modalRows(r: RecordInfo, roster: RosterEntry[], player: number): TopRow[] {
  const mine = ownRecord(r, roster, player)?.res ?? null;
  const rows: TopRow[] = r.top.map(t => ({ ...t, me: t.place === mine?.place }));
  return mine && mine.place > r.top.length ? [...rows, 'gap', { ...mine, me: true }] : rows;
}

/** “23 darts” → ['23', 'darts']; a value with its word first (121's “Target 128”) keeps only the number. */
export function splitValue(value: string): [string, string] {
  const m = /^(\d+)\s*(.*)$/.exec(value);
  return m ? [m[1], m[2]] : [value.replace(/^\D+/, ''), ''];
}

/** Tiles on a kiosk page: 4 columns, 2 rows. */
export const PAGE_COLS = 4;
export const PAGE_TILES = 8;

/** The records of one game on a page. `cont` marks a game that goes on from an earlier page. */
export interface RecordGroup {
  game: GameId;
  title: string;
  cont: boolean;
  items: LobbyRecord[];
  /** The place on the page's grid: row index and first column (0-based); the group spans `items.length` columns. */
  row: number;
  col: number;
}

/** A page: always the 4×2 grid (a lone group of 5–8 records fills it, small groups share its two rows); only 1–4 records in all get 1 / 2×1 / 2×2. */
export interface RecordPage { cols: number; rows: number; groups: RecordGroup[] }

export const groupTitle = (g: Pick<RecordGroup, 'title' | 'cont'>) => (g.cont ? t('{game} (cont.)', { game: g.title }) : g.title);

/** The grid cells a group takes on its page: as many columns as tiles (up to the page's), and a second row only when its tiles wrap. */
export function groupSpan(g: Pick<RecordGroup, 'items'>, page: Pick<RecordPage, 'cols'>): { cols: number; rows: number } {
  const cols = Math.min(g.items.length, page.cols);
  return { cols, rows: Math.ceil(g.items.length / cols) };
}

/** The records by game, the games in the order of their first record (the phone lists them so, under a heading each). */
export function groupByGame(records: LobbyRecord[]): Map<GameId, LobbyRecord[]> {
  const games = new Map<GameId, LobbyRecord[]>();
  for (const r of records) games.set(r.game, [...(games.get(r.game) ?? []), r]);
  return games;
}

/**
 * The kiosk's pages (docs/UI.md, Lobby i QR). The records come game after game; a game with more than 4 records gets pages of
 * its own, 8 each (a game over 8 goes on as “<Game> (cont.)”). What is left, at most 4 per game, is packed first-fit into
 * rows of 4 tiles (a small group fills the first row that has room, so there are no holes) and two rows make a page.
 * Pages of big groups come first. Nothing is cut. Every page is the same 4×2 grid, so a tile is as big on each page (empty
 * places stay empty); only when there are 4 records or fewer in all they get bigger: 1, 2 side by side, or 2×2.
 */
export function recordPages(records: LobbyRecord[]): RecordPage[] {
  const games = groupByGame(records);
  const big: RecordGroup[] = [];
  const small: RecordGroup[] = [];
  for (const [game, all] of games) {
    let rest = all, cont = false;
    while (rest.length > 0) {
      const take = rest.length > PAGE_COLS ? Math.min(PAGE_TILES, rest.length) : rest.length;
      (take > PAGE_COLS ? big : small).push({ game, title: all[0].title, cont, items: rest.slice(0, take), row: 0, col: 0 });
      rest = rest.slice(take);
      cont = true;
    }
  }
  const pages: RecordPage[] = big.map(g => ({ cols: PAGE_COLS, rows: 2, groups: [g] }));
  const rows = packRows(small, PAGE_COLS);
  for (let i = 0; i < rows.length; i += 2) pages.push({ cols: PAGE_COLS, rows: 2, groups: placeRows(rows.slice(i, i + 2)) });
  return records.length <= PAGE_COLS && pages.length === 1 ? [compactPage(pages[0].groups, records.length) ?? pages[0]] : pages;
}

const size = (r: RecordGroup[]) => r.reduce((n, g) => n + g.items.length, 0);

/** First-fit: each group goes into the first row that still has room for it, so no row has a hole a later group would fit. */
function packRows(groups: RecordGroup[], width: number): RecordGroup[][] {
  const rows: RecordGroup[][] = [];
  for (const g of groups) {
    const row = rows.find(r => size(r) + g.items.length <= width);
    if (row) row.push(g); else rows.push([g]);
  }
  return rows;
}

const placeRows = (rows: RecordGroup[][]) => rows.flatMap((r, row) => r.map((g, k) => ({ ...g, row, col: size(r.slice(0, k)) })));

/** 1 to 4 records in all: 1 tile, 2 side by side, or 2×2, when the groups fit that; null when they do not (3 and 1 of two games). */
function compactPage(groups: RecordGroup[], total: number): RecordPage | null {
  const cols = total <= 1 ? 1 : 2;
  if (groups.length === 1) return { cols, rows: total <= 2 ? 1 : 2, groups };
  const rows = packRows(groups.map(g => ({ ...g, row: 0, col: 0 })), cols);
  return groups.every(g => g.items.length <= cols) && rows.length <= 2 ? { cols, rows: rows.length, groups: placeRows(rows) } : null;
}

/** A touch moves the page only after it went this far (hysteresis); until then it is a tap. */
export const AXIS_LOCK = 10;
/** The page-change spring: critically damped, so it never overshoots. Its response is the time it takes to settle, about. */
export const SWIPE_RESPONSE = 0.35;
export const ROTATE_RESPONSE = 0.45;
/** iOS's deceleration rate per ms, for the momentum projection. */
const DECELERATION = 0.998;
/** The rubber band's stiffness (iOS's 0.55): the pull never reaches the page width. */
export const RUBBER_COEFF = 0.55;

/** Which way a touch goes once it is far enough: null while it is still a tap, then the axis it keeps (sideways = the pages, vertical = nothing). */
export function lockAxis(dx: number, dy: number): 'x' | 'y' | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < AXIS_LOCK) return null;
  return Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
}

/** The rubber band past an end: `offset` px of finger travel beyond it gives a pull that slows down and stays under `dimension` (iOS). */
export const rubberBand = (offset: number, dimension: number) =>
  (offset * dimension * RUBBER_COEFF) / (dimension + RUBBER_COEFF * Math.abs(offset));

/** Where the strip is while a finger holds it: `start` less the finger's travel, with the ends pulled back by the rubber band. */
export function holdPosition(start: number, travel: number, max: number, width: number): number {
  const x = start - travel;
  if (x < 0) return -rubberBand(-x, width);
  if (x > max) return max + rubberBand(x - max, width);
  return x;
}

/** The speed in px/s over the moves of the last 120 ms before `now` ([x, time ms] pairs); holding still before the release is no speed. */
export function swipeSpeed(points: [number, number][], now: number): number {
  const recent = points.filter(p => now - p[1] < 120);
  const a = recent[0], b = recent[recent.length - 1];
  return a && b && b[1] > a[1] ? ((b[0] - a[0]) / (b[1] - a[1])) * 1000 : 0;
}

/**
 * The page a released strip comes to rest on: the one nearest to where its momentum would carry it (`velocity` px/s, the
 * strip's own direction), but at most one page from the one it started on, and within 0..`last`.
 */
export function projectPage(position: number, velocity: number, width: number, from: number, last: number): number {
  const rest = position + (velocity / 1000) * (DECELERATION / (1 - DECELERATION));
  return Math.max(Math.max(0, from - 1), Math.min(Math.min(last, from + 1), Math.round(rest / width)));
}

/** One step of a critically damped spring (no overshoot) of `dt` seconds towards `target`; `response` is its settling time. */
export function springStep(x: number, v: number, target: number, dt: number, response: number): { x: number; v: number } {
  const w = (2 * Math.PI) / response;
  const d = x - target;
  const e = Math.exp(-w * dt);
  const c = v + w * d;
  return { x: target + (d + c * dt) * e, v: (v - w * c * dt) * e };
}

/** How much dot `i` of `n` is the current one for the strip at page position `at` (0..n, n being the first page again): 1 on it, 0 a page away, between while it moves. */
export function dotWeight(at: number, i: number, n: number): number {
  const d = Math.abs(((at - i) % n + n) % n);
  return Math.max(0, 1 - Math.min(d, n - d));
}

/** The auto-rotation's next page; after the last the first, and `wrap` tells the strip to slide on instead of back. */
export const nextPage = (page: number, pages: number) => ({ page: (page + 1) % pages, wrap: page === pages - 1 });

/** A pointer event as the gesture sees it: `x`/`y` in px, `t` in ms; `mouse` and `button` tell a mouse that is not the main button. */
export interface PointerStep { id: number; x: number; y: number; t: number; mouse?: boolean; button?: number }

/** One finger (or the mouse) on the strip: `start` is the strip's place when it went down, `pos` where it is held now. */
export type Touch =
  | { phase: 'idle' }
  | { phase: 'pressed' | 'dragging'; id: number; x: number; y: number; start: number; pos: number; from: number; max: number; axis: 'x' | 'y' | null; pts: [number, number][]; caught: boolean };

/** `block`: the click that follows this gesture is not a tap on a tile (it ended a drag, or caught a moving strip). */
export interface Gesture { touch: Touch; block: boolean }
export const idleGesture: Gesture = { touch: { phase: 'idle' }, block: false };

/** What the strip is to do: stop where it is, be held at `x`, or run on (spring) to page `to` with speed `v` px/s. */
export type StripMove = { kind: 'stop' } | { kind: 'hold'; x: number } | { kind: 'spring'; to: number; v: number };
export interface GestureResult { gesture: Gesture; move: StripMove | null; /** The touch has just become a sideways drag: capture the pointer. */ locked?: boolean }

const ignore = (gesture: Gesture): GestureResult => ({ gesture, move: null });

/**
 * A pointer goes down on the strip (`x` px from the first page, `moving` when it is not at rest on a page; `n` pages). A moving
 * strip is caught and stays where it is. A second pointer while one is down is ignored, so it cannot take over the gesture.
 * The click block of the last gesture ends here.
 */
export function gestureDown(g: Gesture, e: PointerStep, strip: { x: number; moving: boolean }, width: number, n: number): GestureResult {
  if (n < 2 || (e.mouse && e.button !== 0) || g.touch.phase !== 'idle') return ignore(g);
  const caught = strip.moving;
  const touch: Touch = {
    phase: 'pressed', id: e.id, x: e.x, y: e.y, start: strip.x, pos: strip.x, from: Math.round(strip.x / width),
    max: (strip.x > (n - 1) * width ? n : n - 1) * width, axis: null, pts: [[e.x, e.t]], caught,
  };
  return { gesture: { touch, block: caught }, move: caught ? { kind: 'stop' } : null };
}

/** The pointer moves: after the hysteresis a sideways move locks the axis, and the strip follows 1:1 from that point. */
export function gestureMove(g: Gesture, e: PointerStep, width: number): GestureResult {
  const t = g.touch;
  if (t.phase === 'idle' || e.id !== t.id) return ignore(g);
  let locked = false, next = t;
  if (t.axis === null) {
    const axis = lockAxis(e.x - t.x, e.y - t.y);
    if (axis === null) return ignore(g);
    // The strip follows from where the finger was when the lock came, so there is no jump at the lock.
    next = axis === 'x' ? { ...t, phase: 'dragging', axis, x: e.x } : { ...t, axis };
    locked = axis === 'x';
  }
  if (next.phase !== 'dragging') return { gesture: { ...g, touch: next }, move: null };
  const pts: [number, number][] = [...next.pts.slice(-5), [e.x, e.t]];
  const pos = holdPosition(next.start, e.x - next.x, next.max, width);
  return { gesture: { touch: { ...next, pts, pos }, block: true }, move: { kind: 'hold', x: pos }, locked };
}

/**
 * The pointer goes up, or the system cancels it (the same). A drag lets the strip run on from the finger's speed to the page its
 * momentum reaches; a caught strip that was not dragged runs on to the page it is nearest to; a plain tap does nothing.
 */
export function gestureEnd(g: Gesture, e: PointerStep, width: number): GestureResult {
  const t = g.touch;
  if (t.phase === 'idle' || e.id !== t.id) return ignore(g);
  const gesture: Gesture = { touch: { phase: 'idle' }, block: g.block };
  if (t.axis === 'x') {
    const v = 0 - swipeSpeed(t.pts, e.t);
    return { gesture, move: { kind: 'spring', to: projectPage(t.pos, v, width, t.from, t.max / width), v } };
  }
  if (t.caught) return { gesture, move: { kind: 'spring', to: Math.max(0, Math.min(t.max / width, Math.round(t.pos / width))), v: 0 } };
  return { gesture, move: null };
}

/** A click arrives: it is swallowed once when it follows a gesture that moved or caught the strip. */
export const gestureClick = (g: Gesture): { gesture: Gesture; blocked: boolean } => ({ gesture: { ...g, block: false }, blocked: g.block });

/** What a record attempt takes (the lobby's “Record attempt” popup): a solo record exactly one player, a co-op one two or more up to the game's limit. */
export interface AttemptRule { coop: boolean; minPlayers: number; maxPlayers: number }

export const attemptHint = (r: AttemptRule) => (r.minPlayers === r.maxPlayers ? tn(r.minPlayers, 'Pick {n} player', 'Pick {n} players') : t('Pick {n} or more players', { n: r.minPlayers }));

/** Start is enabled only for a count the record allows. */
export const attemptReady = (r: AttemptRule, picked: number) => picked >= r.minPlayers && picked <= r.maxPlayers;

/** A tap on a player: solo swaps the choice; co-op toggles, and a full lineup ignores one more. Order of picking is the order of play. */
export function togglePick(r: AttemptRule, picked: number[], id: number): number[] {
  if (picked.includes(id)) return picked.filter(p => p !== id);
  if (r.maxPlayers === 1) return [id];
  return picked.length >= r.maxPlayers ? picked : [...picked, id];
}

/**
 * The Start of a record attempt: the record match's options (a co-op record is played as co-op), the picked players in the
 * order picked. Players who are no longer on the list (archived meanwhile) drop out; null when the count no longer fits.
 */
export function attemptCommand(r: LobbyRecord, picked: number[], players: Pick<PlayerInfo, 'id' | 'name'>[]): Extract<Command, { type: 'startMatch' }> | null {
  const roster: RosterEntry[] = picked.flatMap(id => { const p = players.find(x => x.id === id); return p ? [{ playerId: p.id, name: p.name }] : []; });
  if (!attemptReady(r, roster.length)) return null;
  const options = r.coop && r.options && typeof r.options === 'object' && 'coop' in r.options ? { ...r.options, coop: true } : r.options;
  return { type: 'startMatch', game: r.game, options, roster };
}

