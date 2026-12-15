// Drużyny (docs/DRUZYNY.md): who plays for which side of a team match. Pure, no I/O.
import type { GameId } from './turns.ts';

/** Games that can be played in teams. */
export const TEAM_GAMES: GameId[] = ['x01', 'cricket'];
export const MIN_TEAM_PLAYERS = 3;
export const MAX_TEAMS = 4;

/**
 * The sides of a match: in a team match the Drużyny, otherwise every player on his own. Scores, legs and the playing
 * order belong to sides; a side's members throw in their roster order.
 */
export interface Sides {
  count: number;
  /** Roster indexes per side, in throwing order. */
  members: number[][];
  /** Side of each roster index. */
  sideOf: number[];
  /** Is this a team match? */
  teams: boolean;
}

/**
 * The team of each roster index a match plays with: Tic-Tac-Toe's X and O by throwing order from 3 players
 * (docs/GRY.md#tic-tac-toe), otherwise the `teams` option. Saved matches read it the same way.
 */
export function matchTeams(game: GameId, options: unknown, players: number): number[] | undefined {
  if (game === 'tictactoe') return players >= MIN_TEAM_PLAYERS ? Array.from({ length: players }, (_, i) => i % 2) : undefined;
  const t = (options as { teams?: unknown } | null)?.teams;
  return Array.isArray(t) ? t : undefined;
}

/**
 * `teams` from the options: the team of each roster index, 0-based, 2–4 teams with at least one player each.
 * Anything else, or a roster it does not fit, plays without teams.
 */
export function sidesOf(teams: readonly number[] | undefined, players: number): Sides {
  if (teams && teams.length === players && validTeams(teams)) {
    const count = Math.max(...teams) + 1;
    return { count, members: Array.from({ length: count }, (_, s) => teams.flatMap((t, i) => (t === s ? [i] : []))), sideOf: [...teams], teams: true };
  }
  const all = Array.from({ length: players }, (_, i) => i);
  return { count: players, members: all.map(i => [i]), sideOf: all, teams: false };
}

function validTeams(t: readonly unknown[]): t is number[] {
  if (t.length < MIN_TEAM_PLAYERS || !t.every(x => Number.isInteger(x) && (x as number) >= 0 && (x as number) < MAX_TEAMS)) return false;
  const count = Math.max(...(t as number[])) + 1;
  return count >= 2 && Array.from({ length: count }, (_, s) => s).every(s => t.includes(s));
}

/** `teams` as the options keep it, or undefined for a match without teams. */
export const normalizeTeams = (input: unknown): number[] | undefined =>
  Array.isArray(input) && validTeams(input) ? [...input] : undefined;

/** Name of a team from its players' names: “Kuba & Marek”, “Ania, Ola & Ewa”. */
export function teamName(names: string[]): string {
  return names.length <= 1 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} & ${names.at(-1)}`;
}

/** The teams without the players `gone` (roster indexes), renumbered; undefined when fewer than two teams or three players are left. */
export function teamsWithout(teams: readonly number[], gone: (i: number) => boolean): number[] | undefined {
  const kept = teams.filter((_, i) => !gone(i));
  const labels = [...new Set(kept)].sort((a, b) => a - b);
  return normalizeTeams(kept.map(t => labels.indexOf(t)));
}

/** Spread into normalized options: `{ teams }` for a valid split, nothing otherwise. */
export const withTeams = (input: unknown): { teams?: number[] } => {
  const teams = normalizeTeams(input);
  return teams ? { teams } : {};
};

/** The same split with team `k` as team 0 and the rest following in order: who starts moves on by `k` teams. */
export function rotateTeams(teams: readonly number[], k: number): number[] {
  const count = Math.max(...teams) + 1;
  return teams.map(t => (((t - k) % count) + count) % count);
}

/** The same split with team `t` renamed `perm[t]`: a drawn order of the teams. */
export const relabelTeams = (teams: readonly number[], perm: readonly number[]) => teams.map(t => perm[t]);

/** Per player of the roster, the value of his side: what the whole team won is what each of its players won. */
export const perPlayer = <T>(sideValues: readonly T[], S: Sides) => S.sideOf.map(s => sideValues[s]);
