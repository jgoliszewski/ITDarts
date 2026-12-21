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

/** The records by game, the games in the order of their first record (the phone lists them so, under a heading each). */
export function groupByGame(records: LobbyRecord[]): Map<GameId, LobbyRecord[]> {
  const games = new Map<GameId, LobbyRecord[]>();
  for (const r of records) games.set(r.game, [...(games.get(r.game) ?? []), r]);
  return games;
}

/** Where a game's tile sits on the kiosk mosaic: 2×2, two columns wide, or one cell. */
export type MosaicSpan = 'big' | 'wide' | null;

/**
 * The kiosk's mosaic of games (docs/UI.md, Lobby i QR): one tile per game, in the order of the list (most played first).
 * Up to 2 games side by side; from 3 a grid of 4 columns where the first game may take 2×2 and the second two columns.
 * Of those layouts the one with the fewest empty cells wins, then the one with bigger tiles; at least 2 rows, and more
 * than 3 only when no layout fits 3.
 */
export function mosaicLayout(n: number): { cols: number; rows: number; spans: MosaicSpan[] } {
  if (n <= 2) return { cols: Math.max(1, n), rows: 1, spans: Array(n).fill(null) };
  const fits = ([['big', 'wide'], ['big'], []] as MosaicSpan[][]).map(head => {
    const spans = [...head, ...Array(n - head.length).fill(null)];
    const cells = spans.reduce((c, s) => c + (s === 'big' ? 4 : s === 'wide' ? 2 : 1), 0);
    const rows = Math.max(2, Math.ceil(cells / 4));
    return { cols: 4, rows, spans, holes: rows * 4 - cells };
  });
  const pool = fits.some(f => f.rows <= 3) ? fits.filter(f => f.rows <= 3) : fits;
  const { cols, rows, spans } = pool.reduce((a, b) => (b.holes < a.holes ? b : a));
  return { cols, rows, spans };
}

/** The options of a record without the Co-op its column already says; '' for a game's only variant. */
export const variantRow = (r: Pick<LobbyRecord, 'sub' | 'coop'>) => (r.coop ? r.sub.split(' · ').filter(s => s !== 'Co-op').join(' · ') : r.sub);

/**
 * A game opened from the mosaic: a row per set of options (in the order of the list), a column for Solo and one for Co-op,
 * each only when the game has such records. A cell without a record is null.
 */
export function gameTable(items: LobbyRecord[]): { cols: boolean[]; rows: { label: string; cells: (LobbyRecord | null)[] }[] } {
  const cols = [false, true].filter(coop => items.some(r => r.coop === coop));
  const labels = [...new Set(items.map(variantRow))];
  return { cols, rows: labels.map(label => ({ label, cells: cols.map(coop => items.find(r => r.coop === coop && variantRow(r) === label) ?? null) })) };
}

/**
 * A cell of an open game without a record yet: the options of the record next to it, played the other way (solo or
 * co-op), nobody on it. A tap starts an attempt like at any record; the first result sets it.
 */
export function emptyVariant(sibling: LobbyRecord, coop: boolean, maxPlayers: number): LobbyRecord {
  const sub = [variantRow(sibling), ...(coop ? ['Co-op'] : [])].filter(Boolean).join(' · ');
  const options = sibling.options && typeof sibling.options === 'object' && 'coop' in sibling.options ? { ...sibling.options, coop } : sibling.options;
  return {
    ...sibling, key: `${sibling.key}>${coop ? 'coop' : 'solo'}`, label: [sibling.title, sub].filter(Boolean).join(' · '), sub,
    value: '', who: '', at: 0, options, chase: [], coop, minPlayers: coop ? 2 : 1, maxPlayers: coop ? maxPlayers : 1,
  };
}

/** A record nobody has set yet (`emptyVariant`). */
export const isEmptyVariant = (r: Pick<LobbyRecord, 'who'>) => r.who === '';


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

