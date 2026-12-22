// Built-in sounds and base rules (docs/EFEKTY.md, Dźwięki wbudowane i reguły bazowe). The list lives in code: the
// server adds a missing base rule to effects.json on load and refuses to delete one; the kiosk synthesizes the sounds.
import type { FxGroup, Trigger } from '../../games/effects.ts';
import { m } from '../../games/i18n.ts';
import type { LedKey } from './leds.ts';

/** A sound the kiosk makes with WebAudio; rules point at it as `builtin:<key>`. The synthesis is in web/src/sound.ts. */
export interface BuiltinSound {
  key: string;
  name: string;
  /** What it was made for, shown in the library. */
  info: string;
  durationMs: number;
  /** The group of the Moment it was made for (docs/MAPA.md). */
  group: FxGroup;
  /** Volume in % until it is changed on the page; quieter where the sound comes with every visit or dart. */
  volume?: number;
}

export const BUILTIN_PREFIX = 'builtin:';
export const builtinId = (key: string) => `${BUILTIN_PREFIX}${key}`;
export const builtinKey = (id: string): string | null => (id.startsWith(BUILTIN_PREFIX) ? id.slice(BUILTIN_PREFIX.length) : null);

/** Picked on 2026-10-27 from the proposal pages, one family per ladder; richness follows strength since 2026-10-28 (docs/MAPA.md). */
export const BUILTIN_SOUNDS: BuiltinSound[] = [
  { key: 'treble-15', name: m('Treble 15'), info: m('Three quick marimba notes, lowest of the treble ladder'), durationMs: 400, group: 'darts' },
  { key: 'treble-16', name: m('Treble 16'), info: m('Three quick marimba notes, one step up'), durationMs: 400, group: 'darts' },
  { key: 'treble-17', name: m('Treble 17'), info: m('Three quick marimba notes, two steps up'), durationMs: 400, group: 'darts' },
  { key: 'treble-18', name: m('Treble 18'), info: m('Three quick marimba notes, three steps up'), durationMs: 400, group: 'darts' },
  { key: 'treble-19', name: m('Treble 19'), info: m('Three quick marimba notes, four steps up'), durationMs: 400, group: 'darts' },
  { key: 'treble-20', name: m('Treble 20'), info: m('Three quick marimba notes, top of the treble ladder'), durationMs: 400, group: 'darts' },
  { key: 'bull', name: m('Bull'), info: m('Low marimba octaves and a bell'), durationMs: 1400, group: 'darts' },
  { key: 'ton', name: m('Ton'), info: m('Marimba run, three notes and a small bell'), durationMs: 950, group: 'visits' },
  { key: 'ton-40', name: m('Ton 40'), info: m('Marimba run, four notes and a bell'), durationMs: 1300, group: 'visits' },
  { key: '180', name: m('180'), info: m('Marimba run over two octaves and three bells'), durationMs: 2000, group: 'visits' },
  { key: 'leg-won', name: m('Leg won'), info: m('Strummed C chord and a bell'), durationMs: 1300, group: 'legEnd' },
  { key: 'high-finish', name: m('High finish'), info: m('Strummed G → C cadence with bells'), durationMs: 1800, group: 'legEnd' },
  { key: 'big-fish', name: m('Big fish'), info: m('Riser, gong, strummed chord and bells'), durationMs: 2300, group: 'legEnd' },
  { key: 'set-won', name: m('Set won'), info: m('Strummed G → C → C a step up, with bells'), durationMs: 2100, group: 'legEnd' },
  { key: 'match-won', name: m('Match won'), info: m('Strummed C F G C with marimba and bells'), durationMs: 2900, group: 'legEnd' },
  { key: 'bust', name: m('Bust'), info: m('Three marimba notes down and a low slide'), durationMs: 600, group: 'visits' },
  { key: 'no-score', name: m('No score'), info: m('Three marimba notes down, no slide'), durationMs: 500, group: 'visits' },
  { key: 'madhouse', name: m('Madhouse'), info: m('Low minor marimba and a high bell'), durationMs: 1400, group: 'legEnd' },
  { key: 'game-on', name: m('Game on'), info: m('Three marimba steps up and a bell'), durationMs: 1200, group: 'match' },
  { key: 'clean-20s', name: m('Clean 20s'), info: m('Three high marimba taps'), durationMs: 500, group: 'visits' },
  { key: 'bed-and-breakfast', name: m('Bed and breakfast'), info: m('Kalimba half step down'), durationMs: 700, group: 'visits' },
  { key: 'new-record', name: m('New record'), info: m('Bells up and a long bell'), durationMs: 1800, group: 'minigames' },
  { key: 'white-horse', name: m('White Horse'), info: m('Marimba gallop and a bell'), durationMs: 1500, group: 'minigames' },
  { key: 'player-out', name: m('Player out'), info: m('Two low marimba notes down and a long slide'), durationMs: 1200, group: 'minigames' },
  { key: 'turn', name: m('Next player'), info: m('The marimba arpeggio of the next player'), durationMs: 450, group: 'match', volume: 75 },
  { key: 'hit', name: m('Hit'), info: m('Marimba fifth up'), durationMs: 350, group: 'minigames', volume: 56 },
  { key: 'miss', name: m('Miss'), info: m('Marimba fifth down'), durationMs: 350, group: 'minigames', volume: 56 },
];

export const isBuiltinSound = (id: string) => BUILTIN_SOUNDS.some(s => builtinId(s.key) === id);

/** A rule that is always there: it can be edited and switched off, and “Reset to default” brings this back. */
export interface BaseRule {
  /** Fixed, so the same rule at home and at work is one rule; `b-` tells it from the random ids. */
  id: string;
  name: string;
  /** Names of older starter rules in effects.json that become this rule. */
  aliases?: string[];
  triggers: Trigger[];
  /** The built-in sound, as a library id, or none. */
  sound: string | null;
  /** The LED look from leds.ts; its preset and length are the rule's default LEDs. */
  led: LedKey | null;
}

const TREBLE: Record<number, string> = { 15: m('Treble 15'), 16: m('Treble 16'), 17: m('Treble 17'), 18: m('Treble 18'), 19: m('Treble 19'), 20: m('Treble 20') };
const treble = (n: number): BaseRule => ({ id: `b-treble-${n}`, name: TREBLE[n], triggers: [{ kind: 'dart', dart: { n, m: 3 } }], sound: builtinId(`treble-${n}`), led: n === 20 ? 'treble-20' : 'treble' });
const T20 = { n: 20, m: 3 as const };

/** In file order, which decides ties between equal priorities (docs/EFEKTY.md, Reguły). */
export const BASE_RULES: BaseRule[] = [
  { id: 'b-180', name: m('180'), triggers: [{ kind: 'total', total: 180, checkout: 'any' }, { kind: 'combo', darts: [T20, T20, T20], ordered: false, checkout: 'any' }], sound: builtinId('180'), led: '180' },
  { id: 'b-big-fish', name: m('Big Fish'), triggers: [{ kind: 'total', total: 170, checkout: 'only' }], sound: builtinId('big-fish'), led: 'big-fish' },
  { id: 'b-high-finish', name: m('High finish'), aliases: ['Ton+ finish'], triggers: [{ kind: 'range', min: 100, max: 170, checkout: 'only' }], sound: builtinId('high-finish'), led: 'high-finish' },
  { id: 'b-madhouse', name: m('Madhouse'), triggers: [{ kind: 'total', total: 2, checkout: 'only' }], sound: builtinId('madhouse'), led: 'madhouse' },
  { id: 'b-checkout', name: m('Checkout'), triggers: [{ kind: 'checkout' }], sound: builtinId('leg-won'), led: 'checkout' },
  { id: 'b-bust', name: m('Bust'), triggers: [{ kind: 'bust' }], sound: builtinId('bust'), led: 'bust' },
  { id: 'b-clean-20s', name: m('Clean 20s'), triggers: [{ kind: 'combo', darts: [{ n: 20, m: 1 }, { n: 20, m: 1 }, { n: 20, m: 1 }], ordered: false, checkout: 'any' }], sound: builtinId('clean-20s'), led: 'clean-20s' },
  { id: 'b-bed-and-breakfast', name: m('Bed and breakfast'), triggers: [{ kind: 'combo', darts: [{ n: 1, m: 1 }, { n: 5, m: 1 }, { n: 20, m: 1 }], ordered: false, checkout: 'any' }], sound: builtinId('bed-and-breakfast'), led: 'bnb' },
  { id: 'b-ton-40', name: m('Ton 40'), triggers: [{ kind: 'range', min: 140, max: 179, checkout: 'any' }], sound: builtinId('ton-40'), led: 'ton-40' },
  { id: 'b-ton', name: m('Ton'), triggers: [{ kind: 'range', min: 100, max: 139, checkout: 'any' }], sound: builtinId('ton'), led: 'ton' },
  { id: 'b-no-score', name: m('No score'), triggers: [{ kind: 'total', total: 0, checkout: 'no' }], sound: builtinId('no-score'), led: 'no-score' },
  { id: 'b-bullseye', name: m('Bullseye'), triggers: [{ kind: 'dart', dart: { n: 25, m: 2 } }], sound: builtinId('bull'), led: 'bull' },
  ...[15, 16, 17, 18, 19, 20].map(treble),
  { id: 'b-match-won', name: m('Match won'), triggers: [{ kind: 'matchWon' }], sound: builtinId('match-won'), led: 'match-won' },
  // Added 2026-12-08 (docs/TURNIEJE.md): Match won's sound and LEDs until the Moment gets its own.
  { id: 'b-tournament-won', name: m('Tournament won'), triggers: [{ kind: 'tournamentWon' }], sound: builtinId('match-won'), led: 'match-won' },
  { id: 'b-set-won', name: m('Set won'), triggers: [{ kind: 'setWon' }], sound: builtinId('set-won'), led: 'set-won' },
  { id: 'b-game-on', name: m('Game on'), triggers: [{ kind: 'matchStart' }], sound: builtinId('game-on'), led: 'game-on' },
  { id: 'b-new-record', name: m('New record'), triggers: [{ kind: 'game', event: 'newRecord' }], sound: builtinId('new-record'), led: 'new-record' },
  { id: 'b-white-horse', name: m('White Horse'), triggers: [{ kind: 'game', event: 'whiteHorse' }], sound: builtinId('white-horse'), led: 'white-horse' },
  { id: 'b-shanghai', name: m('Shanghai'), triggers: [{ kind: 'game', event: 'shanghai' }], sound: builtinId('white-horse'), led: 'white-horse' },
  { id: 'b-gotcha', name: m('Gotcha'), triggers: [{ kind: 'game', event: 'gotcha' }], sound: builtinId('bed-and-breakfast'), led: 'bnb' },
  { id: 'b-goal', name: m('Goal'), triggers: [{ kind: 'game', event: 'goal' }], sound: builtinId('ton'), led: 'ton' },
  // Added 2026-12-14 (docs/EFEKTY.md): Snakes and Ladders and Tic-Tac-Toe, borrowing Ton, Life lost and Gotcha until they get their own.
  { id: 'b-ladder', name: m('Ladder'), triggers: [{ kind: 'game', event: 'ladder' }], sound: builtinId('ton'), led: 'ton' },
  { id: 'b-stolen', name: m('Square stolen'), triggers: [{ kind: 'game', event: 'stolen' }], sound: builtinId('bed-and-breakfast'), led: 'bnb' },
  { id: 'b-snake', name: m('Snake'), triggers: [{ kind: 'game', event: 'snake' }], sound: builtinId('no-score'), led: 'life-lost' },
  { id: 'b-overflow', name: m('Overflow'), triggers: [{ kind: 'game', event: 'overflow' }], sound: builtinId('bust'), led: 'bust' },
  { id: 'b-close-call', name: m('Close call'), triggers: [{ kind: 'game', event: 'closeCall' }], sound: builtinId('ton'), led: 'ton' },
  { id: 'b-halved', name: m('Halved'), triggers: [{ kind: 'game', event: 'halved' }], sound: builtinId('no-score'), led: 'life-lost' },
  { id: 'b-sabotage', name: m('Sabotage'), triggers: [{ kind: 'game', event: 'sabotage' }], sound: builtinId('bed-and-breakfast'), led: 'bnb' },
  { id: 'b-player-out', name: m('Player out'), triggers: [{ kind: 'game', event: 'eliminated' }], sound: builtinId('player-out'), led: 'player-out' },
  // Added 2026-10-28 (docs/MAPA.md): the minigame events, Leg start, and the sounds that were hard-coded before.
  { id: 'b-life-lost', name: m('Life lost'), triggers: [{ kind: 'game', event: 'lifeLost' }], sound: builtinId('no-score'), led: 'life-lost' },
  { id: 'b-lowest', name: m('Lowest visit'), triggers: [{ kind: 'game', event: 'lowest' }], sound: builtinId('no-score'), led: 'life-lost' },
  { id: 'b-attempt-failed', name: m('Attempt failed'), triggers: [{ kind: 'game', event: 'attemptFailed' }], sound: builtinId('no-score'), led: 'attempt-failed' },
  { id: 'b-became-killer', name: m('Became killer'), triggers: [{ kind: 'game', event: 'becameKiller' }], sound: null, led: 'killer' },
  { id: 'b-sector-closed', name: m('Sector closed'), triggers: [{ kind: 'game', event: 'sectorClosed' }], sound: builtinId('hit'), led: 'sector-closed' },
  { id: 'b-leg-start', name: m('Leg start'), triggers: [{ kind: 'legStart' }], sound: null, led: 'leg-start' },
  { id: 'b-next-player', name: m('Next player'), triggers: [{ kind: 'nextPlayer' }], sound: builtinId('turn'), led: null },
  { id: 'b-hit', name: m('Hit'), triggers: [{ kind: 'hit' }], sound: builtinId('hit'), led: 'hit' },
  { id: 'b-miss', name: m('Miss'), triggers: [{ kind: 'miss' }], sound: builtinId('miss'), led: 'miss' },
];

export const baseRule = (id: string): BaseRule | undefined => BASE_RULES.find(b => b.id === id);
