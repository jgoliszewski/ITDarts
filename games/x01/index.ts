import { isValidDart } from '../darts.ts';
import { withTeams } from '../teams.ts';
import { m } from '../i18n.ts';
import type { GameModule, OptionDef } from '../turns.ts';
import { BULL_OFF } from '../turns.ts';
import type { X01Event, X01View } from './engine.ts';
import { compact, happenings, replay, view } from './engine.ts';
import type { X01Options } from './rules.ts';
import { DEFAULT_OPTIONS, describeOptions } from './rules.ts';

export * from './caller.ts';
export * from './checkout.ts';
export * from './engine.ts';
export * from './rules.ts';
export * from './stats.ts';

const START_SCORES = [101, 170, 201, 301, 501, 701, 901];
const MAX_ROUNDS = [10, 15, 20];

/** Accepts options from the pilot, falling back to defaults for anything malformed. */
export function normalizeOptions(input: unknown): X01Options {
  const o = (input ?? {}) as Partial<X01Options>;
  const int = (v: unknown, lo: number, hi: number, dflt: number) => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : dflt);
  const mm = o.matchMode as X01Options['matchMode'] | undefined;
  return {
    startScore: START_SCORES.includes(o.startScore as number) ? o.startScore! : DEFAULT_OPTIONS.startScore,
    checkIn: o.checkIn === 'double' ? 'double' : 'straight',
    checkOut: o.checkOut === 'single' || o.checkOut === 'master' ? o.checkOut : 'double',
    matchMode:
      mm?.kind === 'off' ? { kind: 'off' }
      : mm?.kind === 'sets' ? { kind: 'sets', firstTo: int(mm.firstTo, 1, 11, 2), legsPerSet: int(mm.legsPerSet, 1, 7, 3) }
      : { kind: 'legs', firstTo: int(mm?.firstTo, 1, 21, 3) },
    bullOff: o.bullOff === 'closest' || o.bullOff === 'pdc' ? o.bullOff : 'off',
    maxRounds: MAX_ROUNDS.includes(o.maxRounds as number) ? o.maxRounds! : 0,
    ...withTeams(o.teams),
  };
}

export function isValidEvent(e: X01Event): boolean {
  switch (e.t) {
    case 'dart': return isValidDart(e.dart);
    case 'fix': return Number.isInteger(e.index) && isValidDart(e.dart);
    case 'bull': return isValidDart(e.dart);
    case 'start': return Number.isInteger(e.starter);
    case 'remove': return Number.isInteger(e.player) && (e.scope === 'match' || e.scope === 'leg');
    default: return e.t === 'undo' || e.t === 'next' || e.t === 'nextLeg';
  }
}

export const X01_OPTIONS: OptionDef<X01Options>[] = [
  { key: 'startScore', label: m('Start score'), info: m('Points everyone starts from.'), choices: [[101, '101'], [201, '201'], [301, '301'], [501, '501']] },
  { key: 'checkIn', label: 'Check-in', info: m('Double: your score starts counting with your first double.'), choices: [['straight', m('Straight')], ['double', 'Double']] },
  {
    key: 'checkOut',
    label: 'Check-out',
    info: m('How the last dart must land: on anything (Single), on a double, or on a double or treble (Master).'),
    choices: [['single', 'Single'], ['double', 'Double'], ['master', 'Master']],
  },
  {
    key: 'maxRounds',
    label: m('Max rounds'),
    info: m('Visits each player gets in a leg. Then the lowest score wins the leg, and a tie goes to a bull-off.'),
    choices: [[0, m('Off')], [10, '10'], [15, '15'], [20, '20']],
  },
  { label: m('Match mode'), info: m('Off: play leg after leg until you end it. Legs or Sets: first to N wins the match.'), choices: [] },
  BULL_OFF as OptionDef<X01Options>,
];

export const x01: GameModule<X01Options, X01View> = {
  id: 'x01',
  name: 'X01',
  blurb: m('Count down from 501 and finish on a double.'),
  group: 'classic',
  minPlayers: 1,
  defaults: DEFAULT_OPTIONS,
  options: X01_OPTIONS,
  howTo: {
    goal: m('Get from the start score (501) down to exactly zero before your rivals.'),
    turn: m('Three darts per visit. Your visit total comes off your score.'),
    counts: m('Every dart scores its value: doubles twice, trebles three times, 25 and the bullseye 50. Going below zero, to exactly 1 with double out, or finishing on the wrong ring is a bust: the score goes back to where the visit started.'),
    win: m('The finishing dart must match the check-out rule, usually a double. That wins the leg; first to the set number of legs (or sets) wins the match.'),
  },
  normalizeOptions,
  describe: describeOptions,
  view: (events: X01Event[], players: number, o: X01Options) => view(replay(events, players, o), players, o),
  compact: (events: X01Event[], players: number, o: X01Options) => compact(replay(events, players, o), players, o),
  happenings: (events: X01Event[], players: number, o: X01Options) => happenings(replay(events, players, o), players, o),
  isValidEvent,
};
