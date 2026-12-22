// What the pilot can do right now, shared by the laptop bar and the phone pilot.
import { dartPoints, label, value } from '../../games/darts.ts';
import { MAX_PLAYERS } from '../../games/index.ts';
import type { GameModule } from '../../games/index.ts';
import { signed } from '../../games/turns.ts';
import { holValue } from '../../games/hol.ts';
import { rotateTeams, teamName } from '../../games/teams.ts';
import type { DartRec } from '../../games/x01/engine.ts';
import type { ClientState, Command, LiveMatch } from '../../server/protocol.ts';
import { t, tn } from './i18n.ts';
import type { AvatarSpec } from '../../server/avatar.ts';
import { freeColor } from '../../server/avatar.ts';

export type X01Match = Extract<LiveMatch, { game: 'x01' }>;
export type MiniMatch = Exclude<LiveMatch, { game: 'x01' }>;

export const isX01 = (m: LiveMatch): m is X01Match => m.game === 'x01';

/** Note on a removed player's row (docs/UI.md#wycofanie-gracza), or null. */
export const removedNote = (m: LiveMatch, i: number): string | null =>
  m.view.removed[i] === 'match' ? t('Left') : m.view.removed[i] === 'leg' ? t('Back next leg') : null;

/** Drużyny of the match (docs/DRUZYNY.md): the players of each team in throwing order, or null without teams. */
export const teamsOf = (m: LiveMatch): number[][] | null => (m.view as { teams?: number[][] | null }).teams ?? null;

/** Who throws now (roster index): in a team match one player of the team on turn (`view.current`). */
export const throwing = (m: LiveMatch): number => (m.view as { thrower?: number }).thrower ?? m.view.current;

/** Side `s` (a team in a team match, otherwise a player) by name: “Ania, Ola & Ewa”. */
export const sideName = (m: LiveMatch, s: number): string => {
  const teams = teamsOf(m);
  return teams ? teamName(teams[s].map(p => m.roster[p].name)) : m.roster[s].name;
};

/** The removal note of side `s`: a team is out only when all its players are. */
export const sideRemovedNote = (m: LiveMatch, s: number): string | null => {
  const teams = teamsOf(m);
  if (!teams) return removedNote(m, s);
  const r = teams[s].map(p => m.view.removed[p]);
  return r.every(x => x === 'match') ? t('Left') : r.every(Boolean) ? t('Back next leg') : null;
};

/** Props that make a player row open the removal dialog; only the pilot gets them. */
export const pickProps = (onPick: ((i: number) => void) | undefined, i: number, name: string) =>
  onPick ? { role: 'button', tabIndex: 0, 'aria-label': t('{name}: remove', { name }), onClick: () => onPick(i), onKeyDown: (e: { key: string }) => e.key === 'Enter' && onPick(i) } : {};

/** Players in the playing order (from the bull-off or the pilot's pick); setup order until it is known. */
export const playOrder = (m: LiveMatch): number[] => m.view.order ?? m.roster.map((_, i) => i);

export interface Controls {
  hint: string;
  primary: { label: string; cmd: Command } | null;
  /** “End match” next to “Next leg” when match mode is off. */
  endInstead: boolean;
  /** “Finish” in Free throw: ends the game with Save, no question (docs/GRY.md#free-throw). */
  finish: boolean;
  canUndo: boolean;
}

export function controls(s: ClientState): Controls {
  const c = baseControls(s);
  return { ...c, finish: s.match?.game === 'freethrow' && s.match.view.phase === 'throwing' && !s.match.intro };
}

function baseControls(s: ClientState): Omit<Controls, 'finish'> {
  const m = s.match;
  if (!m) return { hint: '', primary: null, endInstead: false, canUndo: false };
  const v = m.view;
  const off = isX01(m) && m.options.matchMode.kind === 'off';
  const takeout = s.board.takeout.active;
  if (m.intro) return { hint: t('Record screen'), primary: { label: t('Skip'), cmd: { type: 'skipIntro' } }, endInstead: false, canUndo: false };
  if (m.bullTakeout) return { hint: t('Take out the bull-off dart'), primary: { label: t('Takeout done'), cmd: { type: 'next' } }, endInstead: false, canUndo: true };
  switch (v.phase) {
    case 'bulloff':
      // A leg's tie-break can undo back into the leg (docs/UI.md#limit-tur).
      return { hint: t('Bull-off: one dart each at the bull'), primary: null, endInstead: false, canUndo: !!v.bullOff?.throws.length || !!v.bullOff?.leg };
    case 'matchWon':
      // Random Checkouts ends only by End match: an undo there takes the end back and play goes on.
      return { hint: m.game === 'randomco' || m.game === 'freethrow' ? t('Game over. Undo plays on.') : isX01(m) ? t('Match over. Undo fixes the last dart.') : t('Game over. Undo fixes the last dart.'), primary: null, endInstead: false, canUndo: true };
    case 'legWon':
      if (takeout) return { hint: t('Board stuck? End the takeout by hand'), primary: { label: t('Takeout done'), cmd: { type: 'next' } }, endInstead: false, canUndo: true };
      return off
        ? { hint: t('Match mode is off'), primary: { label: t('Next leg'), cmd: { type: 'nextLeg' } }, endInstead: true, canUndo: true }
        : { hint: isX01(m) && m.view.lastLeg?.checkout === null ? t('Next leg starts with the first dart') : t('Next leg starts after the takeout'), primary: { label: t('Next leg'), cmd: { type: 'next' } }, endInstead: false, canUndo: true };
    case 'throwing': {
      if (takeout) return { hint: t('Board stuck? End the takeout by hand'), primary: { label: t('Takeout done'), cmd: { type: 'next' } }, endInstead: false, canUndo: true };
      const bust = isX01(m) && m.view.visit.bust;
      const hint = !s.board.connected ? t('Board offline: tap a dart to enter it')
        : bust ? t('Bust. Next player once the darts are out')
        : v.visit.darts.length ? t('Tap a dart to fix it before pulling them out')
        : t('Throw, or tap an empty dart to add it by hand');
      return { hint, primary: { label: t('Next player'), cmd: { type: 'next' } }, endInstead: false, canUndo: true };
    }
  }
}

/** Is ending now the normal end of the match (no save/discard question)? */
export const endsNormally = (m: LiveMatch) =>
  m.view.phase === 'matchWon' || (isX01(m) && m.view.phase === 'legWon' && m.options.matchMode.kind === 'off');

/** Points a dart shows on its tile; in Higher or Lower T1 is worth zero, in Bullseye the dart's points (+2 … −1). */
export const dartValue = (m: LiveMatch, rec: DartRec): string | number =>
  m.game === 'bullseye' ? signed(dartPoints(rec), true) : m.game === 'hol' ? holValue(rec.dart) : value(rec.dart);

/** Snakes and Ladders: the move of dart `i` of the visit on screen; none for a miss filled in at the takeout. */
const moveOf = (m: LiveMatch, i?: number) => (m.game === 'snakes' && i !== undefined ? m.view.moves[i] : undefined);

/** Glass, Closest, Halve-It and Survivor: what dart `i` of the visit on screen did (docs/GRY.md); null for other games. */
function partyFace(m: LiveMatch, rec: DartRec, i: number): ReturnType<typeof dartFace> | null {
  switch (m.game) {
    case 'glass': {
      const p = m.view.pours[i];
      if (!p) return { field: label(rec.dart), value: t('{n} ml', { n: 0 }) };
      return { field: p.splash ? String(p.ml) : label(rec.dart), value: t('+{n} ml', { n: p.ml }), luck: p.splash ? 'drop' : undefined };
    }
    case 'closest': {
      const d = m.view.darts[i];
      return d ? { field: String(d.points), value: t('{mm} mm', { mm: `${d.estimated ? '~' : ''}${d.mm}` }) } : null;
    }
    case 'halveit': {
      const d = m.view.darts[i];
      return d ? { field: label(rec.dart), value: d.inZone ? `+${d.points}` : t('off target') } : null;
    }
    case 'survivor': {
      const d = m.view.darts[i];
      if (!d) return null;
      const rival = d.player !== null && d.player !== m.view.visit.player;
      return { field: label(rec.dart), value: rival ? `${m.roster[d.player!].name} ${signed(d.delta, true)}` : signed(d.delta, true) };
    }
    default: return null;
  }
}

/** A miss that drew luck shows the dice with the number drawn (docs/GRY.md#pudło--los). */
export function dartFace(m: LiveMatch, rec: DartRec, i?: number): { field: string; value: string | number; luck?: boolean | 'drop'; fieldFirst?: boolean } {
  const party = i === undefined ? null : partyFace(m, rec, i);
  if (party) return party;
  if (m.game === 'tictactoe' && i !== undefined && m.view.marks[i]) {
    const mk = m.view.marks[i];
    const what = mk.kind === 'take' ? t('Taken|square') : mk.kind === 'steal' ? t('Stolen') : mk.kind === 'off' ? t('not on grid') : t('No effect');
    return { field: label(rec.dart), value: what, fieldFirst: true };
  }
  const mv = moveOf(m, i);
  if (mv) return { field: mv.luck ? String(mv.luck) : label(rec.dart), value: `+${mv.steps}`, luck: !!mv.luck };
  return { field: label(rec.dart), value: dartValue(m, rec) };
}

/**
 * Tile colour for a minigame dart: games counted in hits show green or red; scoring games dim the darts that did nothing.
 * Bullseye colours by the dart's points: green for a gain, red for −1, grey for 0.
 */
export const dartTone = (m: MiniMatch, good: boolean, rec?: DartRec, i?: number): 'hit' | 'miss' | '' | 'dead' =>
  m.game === 'glass' ? (i !== undefined && m.view.pours[i] ? '' : 'dead')
  : m.game === 'closest' ? (i === m.view.best ? 'hit' : '')
  : m.game === 'halveit' ? (i !== undefined && m.view.darts[i]?.inZone ? 'hit' : 'miss')
  : m.game === 'survivor' ? (i !== undefined && m.view.darts[i]?.delta ? 'hit' : 'dead')
  : m.game === 'tictactoe' ? (i !== undefined && (m.view.marks[i]?.kind === 'take' || m.view.marks[i]?.kind === 'steal') ? 'hit' : 'dead')
  : m.game === 'snakes' ? (moveOf(m, i)?.via === 'ladder' ? 'hit' : moveOf(m, i)?.via === 'snake' ? 'miss' : moveOf(m, i) ? '' : 'dead')
  : m.game === 'bullseye' && rec ? (dartPoints(rec) > 0 ? 'hit' : dartPoints(rec) < 0 ? 'miss' : 'dead')
  : m.game === 'hol' || m.game === '121' || m.game === 'catch40' || m.game === 'randomco' || m.game === 'gotcha' || m.game === 'knockout' || m.game === 'freethrow' ? (good ? '' : 'dead') : good ? 'hit' : 'miss';

/** Pips for legs won toward the current set or match, or null when there is no target. */
export function legTarget(m: X01Match): number | null {
  const mm = m.options.matchMode;
  if (mm.kind === 'legs') return mm.firstTo <= 7 ? mm.firstTo : null;
  if (mm.kind === 'sets') return mm.legsPerSet <= 7 ? mm.legsPerSet : null;
  return null;
}

export function shortDescription(m: LiveMatch): string {
  if (!isX01(m)) return m.description;
  const mm = m.options.matchMode;
  const target = mm.kind === 'legs' ? t('First to {n}', { n: mm.firstTo }) : mm.kind === 'sets' ? t('Set {set} · First to {n} sets', { set: m.view.set, n: mm.firstTo }) : t('Match mode off');
  return `${m.options.startScore} · Leg ${m.view.legNo} · ${target}`;
}

/** A tournament match's header line ends with its round and tournament (“501 · Leg 2 · Semi-final · Friday”). */
export const withTournament = (m: LiveMatch, line: string) => (m.tournament ? `${line} · ${m.tournament.round} · ${m.tournament.name}` : line);

/** Names of the winners, for end screens. */
export function winnersOf(m: MiniMatch): string {
  const names = m.view.winners.map(i => sideName(m, i));
  return names.length ? names.join(' & ') : m.roster.length > 1 ? t('Team') : m.roster[0].name;
}

/**
 * The X01 hero's corner pill (variant D, DECISIONS.md): green once checked out, amber while a double is needed to start.
 * A bust has no pill: the big BUST next to the score says it.
 */
export function heroCorner(m: X01Match): { text: string; tone: 'good' | 'warn' } | null {
  const v = m.view;
  if (v.visit.bust) return null;
  if (v.visit.checkout) return { text: t('Checked out'), tone: 'good' };
  return v.checkedIn[v.current] ? null : { text: t('Needs a double to start'), tone: 'warn' };
}

/** What the visit scored, for the hero's This turn and the turn card; null in games counted in hits or marks. */
export function visitScored(m: LiveMatch): number | null {
  if (isX01(m)) return m.view.visit.bust ? 0 : m.view.visit.total;
  switch (m.game) {
    case 'hol': return m.view.sum ?? 0;
    case 'shanghai': return m.view.visitPoints;
    case 'bobs27': return m.view.delta;
    case 'knockout': return m.view.visitScore;
    case 'freethrow': return m.view.visitTotal;
    // Snakes and Ladders: cells the visit moved the pawn, below zero after a snake.
    case 'snakes': { const mv = m.view.moves; return mv.length ? mv[mv.length - 1].to - mv[0].from : 0; }
    case 'glass': return m.view.pours.reduce((a, p) => a + p.ml, 0);
    case 'closest': return m.view.best >= 0 ? m.view.darts[m.view.best].points : 0;
    case 'halveit': return m.view.darts.reduce((a, d) => a + (d.inZone ? d.points : 0), 0);
    // Survivor: what the thrower gained; points taken from rivals show on their tiles.
    case 'survivor': return m.view.darts.reduce((a, d) => a + (d.player === m.view.visit.player ? d.delta : 0), 0);
    case '121': case 'catch40': case 'randomco': case 'gotcha':
      return m.view.visit.darts.reduce((a, d, i) => a + (m.view.visit.good[i] ? value(d.dart) : 0), 0);
    default: return null;
  }
}

/**
 * The phone's This turn line (B#17), like the turn card on the scoreboard: the visit's total in orange (`sum`), BUST or the
 * finished visit's verdict in its colour, and in games counted in hits how many so far (marks in Cricket).
 */
export function turnHead(m: LiveMatch): { text: string; tone: 'sum' | 'count' | 'good' | 'bad' } {
  if (isX01(m)) return m.view.visit.bust ? { text: 'BUST', tone: 'bad' } : { text: String(m.view.visit.total), tone: 'sum' };
  if (m.view.visit.verdict) return { text: m.view.visit.verdict.text.toUpperCase(), tone: m.view.visit.verdict.tone };
  if (m.game === 'bullseye') return { text: signed(m.view.visitPoints, true), tone: 'sum' };
  if (m.game === 'bobs27') return { text: signed(m.view.delta, true), tone: 'sum' };
  if (m.game === 'snakes') return { text: signed(visitScored(m) ?? 0, true), tone: 'sum' };
  const scored = visitScored(m);
  if (scored !== null) return { text: String(scored), tone: 'sum' };
  const text = m.game === 'cricket' ? tn(m.view.visitMarks, '{n} mark', '{n} marks') : tn(m.view.visit.good.filter(Boolean).length, '{n} hit', '{n} hits');
  return { text, tone: 'count' };
}

/** Hare and Hounds on the phone: the sector to throw at in words, the ring too in Doubles and Trebles (null once the game is over). */
export function aimHint(m: LiveMatch): string | null {
  if (m.game !== 'hare' || m.view.phase !== 'throwing') return null;
  const target = m.view.target;
  return m.options.target === 'doubles' ? t('Throw at the double {target}', { target }) : m.options.target === 'trebles' ? t('Throw at the treble {target}', { target }) : t('Throw at {target}', { target });
}

/** The pair a name asks for before collisions: a digit keeps the number (Guest 2 → G2), two words give their first letters, one word its first two. */
function baseInitials(name: string): string {
  // By code points, punctuation skipped: "O'Neil" gives ON, not "O'".
  const t = name.replace(/[^\p{L}\p{N}\s]/gu, '').trim();
  const first = (w: string) => Array.from(w)[0] ?? '';
  if (/\d/.test(t)) return (first(t) + t.replace(/\D/g, '')).toUpperCase();
  const words = t.split(/\s+/).filter(Boolean);
  const pair = (words.length > 1 ? first(words[0]) + first(words[1]) : Array.from(t).slice(0, 2).join('')).toUpperCase();
  // Only emoji or punctuation: the first code point of the name, so the disc is never empty.
  return pair || first(name.trim()) || '?';
}

/**
 * Round-avatar initials, unique within one list (the match roster, or all Players tiles; docs/UI.md, Awatary graczy).
 * On a collision the later name takes its first letter and the next letter that gives a free pair (Anna AN, Andrzej AD);
 * with none free it keeps the asked pair.
 */
export function initialsOf(names: string[]): string[] {
  const used = new Set<string>();
  return names.map(name => {
    const base = baseInitials(name);
    let pick = base;
    if (used.has(base)) {
      const letters = Array.from(name.trim().replace(/[^\p{L}\p{N}]/gu, '').toUpperCase());
      pick = letters.slice(1).map(c => letters[0] + c).find(p => !used.has(p)) ?? base;
    }
    used.add(pick);
    return pick;
  });
}

/**
 * The avatars of a lineup (docs/UI.md, Własne awatary): a registered player's own avatar; a guest gets initials in a colour
 * nobody in the lineup has, picked from the name so it stays put (grey when none is free). Initials are unique in the
 * lineup unless the player typed their own letters.
 */
export function facesOf(entries: { playerId: number | null; name: string }[], players: { id: number; avatar: AvatarSpec }[]): AvatarSpec[] {
  const own = entries.map(e => (e.playerId === null ? null : players.find(p => p.id === e.playerId)?.avatar ?? null));
  const ini = initialsOf(entries.map(e => e.name));
  const taken = own.map(a => a?.color ?? null);
  return entries.map((e, i): AvatarSpec => {
    const a = own[i];
    if (a) return a.kind === 'initials' ? { ...a, text: a.text || ini[i] } : a;
    // Each guest takes their colour before the next picks, so two guests differ too.
    const color = e.playerId === null ? freeColor(taken, e.name) : null;
    taken.push(color);
    return { kind: 'initials', color, text: ini[i] };
  });
}

/** Cricket column headers: 5+ players always the place number and an avatar; up to 4 the names, or avatars for all once any name overflows. */
export const cricketHeaders = (players: number, overflow: boolean): 'names' | 'avatars' | 'numbers' => (players > 4 ? 'numbers' : overflow ? 'avatars' : 'names');

/**
 * X01 with double in: darts before the opening double don't count, so their tiles are dimmed like a dead dart in 121.
 * The player was already in at the visit's start when they are in now and their score had left the start before it.
 */
export function x01Dead(m: X01Match): boolean[] {
  const v = m.view;
  const darts = v.visit.darts;
  // Check-in and the score are the team's in a team match (docs/DRUZYNY.md#wynik).
  const p = v.teams ? v.teams.findIndex(ps => ps.includes(v.visit.player)) : v.visit.player;
  if (m.options.checkIn === 'straight') return darts.map(() => false);
  let inn = v.checkedIn[p] && v.scores[p] + (v.visit.bust ? 0 : v.visit.total) !== m.options.startScore;
  return darts.map(d => {
    if (!inn && d.dart.m === 2 && d.dart.n > 0) inn = true;
    return !inn;
  });
}

/**
 * The line under "Remove Bob?" (B#8): which ways out there are, or why there is none (`blocked`, from removeBlock).
 */
export function removeIntro(canLeg: boolean, canMatch: boolean, blocked: string | null): string {
  if (canLeg && canMatch) return t('Out for this leg only, or for the rest of the match.');
  if (canLeg) return t('Out for this leg only.');
  if (canMatch) return t('Out for the rest of the match.');
  return blocked ?? '';
}

/**
 * The small line of the Rematch button (B#13): what the match was (“501” from “X01 · 501 · Double out”, “ATC” from
 * “ATC · Any · …”) and up to three names with “vs”; from four on the first two and how many more.
 */
export const rematchLine = (desc: string, names: string[]): string =>
  `${desc.replace(/^X01 · /, '').split(' · ')[0]} · ${names.length <= 3 ? names.join(' vs ') : `${names.slice(0, 2).join(', ')} +${names.length - 2}`}`;

/** Setup's start button says what starts (B#4). */
export const startLabel = (game: string, players: number): string => t('Start · {game} · {players}', { game, players: tn(players, '{n} player', '{n} players') });

/**
 * A lobby record's game and options for New match (D6) last only while the pilot has the setup open: any other screen
 * (setup closed, control lost, which sends the screen to main) drops them, so a later New match opens the last game.
 */
export const presetFor = <T>(preset: T | null, screen: string): T | null => (screen === 'setup' ? preset : null);

/** On Next in New match: why the game is not for this lineup (“Solo only”, “2 players”, “2+ players”), or null when it fits. */
const whyNot = (g: Pick<GameModule, 'minPlayers' | 'maxPlayers'>) =>
  g.maxPlayers === 1 ? t('Solo only') : g.maxPlayers === g.minPlayers ? tn(g.minPlayers, '{n} player', '{n} players') : t('{n}+ players', { n: g.minPlayers });
export const fits = (g: Pick<GameModule, 'minPlayers' | 'maxPlayers'>, n: number) => n >= g.minPlayers && n <= (g.maxPlayers ?? MAX_PLAYERS);
/** The reason inside the disabled Next button of the Players step. */
export const lineupBlock = (g: Pick<GameModule, 'minPlayers' | 'maxPlayers'>, n: number) => (n === 0 ? t('Pick players') : fits(g, n) ? null : whyNot(g));

/** How many players the game takes. */
export const maxOf = (g: Pick<GameModule, 'maxPlayers'>) => g.maxPlayers ?? MAX_PLAYERS;

/**
 * A tap on a player tile in New match: a picked one comes out, a 1-player game swaps, a full lineup takes nobody more
 * (its other tiles are locked), otherwise the player joins at the end.
 */
export function tapPlayer<T>(roster: T[], r: T, max: number, same: (a: T, b: T) => boolean): T[] {
  if (roster.some(x => same(x, r))) return roster.filter(x => !same(x, r));
  if (max === 1) return [r];
  return roster.length >= max ? roster : [...roster, r];
}

/** The line over the lineup slots: what is still needed, or what a tap does now. */
export function lineupHint(g: Pick<GameModule, 'minPlayers' | 'maxPlayers'>, n: number): string {
  const max = maxOf(g);
  if (max === 1) return t('Solo · tap another player to swap');
  if (n >= max) return t('Full · tap a slot to free it');
  return n < g.minPlayers ? tn(g.minPlayers - n, '{n} more needed', '{n} more needed') : t('Up to {n} more', { n: max - n });
}

/** The roster as sent to startMatch: Random (bull-off 'off') with 2+ players draws the throwing order here; Closest and PDC keep it, the server draws the bull-off order. */
export const throwOrder = <T,>(roster: T[], bullOff: 'off' | 'closest' | 'pdc', rnd: () => number = Math.random): T[] =>
  bullOff === 'off' && roster.length >= 2 ? shuffled(roster, rnd) : roster;

/**
 * The team of each picked player (docs/DRUZYNY.md#tworzenie-drużyn-krok-players): in pick order 1, 2, … k, 1, 2, …,
 * unless moved (by a tap or Shuffle teams) to another team that still exists.
 */
export const teamSplit = (keys: string[], k: number, moved: Record<string, number>): number[] =>
  keys.map((key, i) => (moved[key] !== undefined && moved[key] < k ? moved[key] : i % k));

/** Shuffle teams: a new draw that keeps the size of every team. */
export const shuffleTeams = (keys: string[], split: number[], rnd: () => number = Math.random): Record<string, number> => {
  const drawn = shuffled(split, rnd);
  return Object.fromEntries(keys.map((key, i) => [key, drawn[i]]));
};

/** The split as sent to startMatch: Random draws the starting team by turning the team numbers; a bull-off keeps them. */
export const teamOrder = (split: number[], bullOff: 'off' | 'closest' | 'pdc', rnd: () => number = Math.random): number[] =>
  bullOff === 'off' ? rotateTeams(split, Math.floor(rnd() * (Math.max(...split) + 1))) : split;

/** Fisher–Yates copy. */
export function shuffled<T>(a: T[], rnd: () => number = Math.random): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
