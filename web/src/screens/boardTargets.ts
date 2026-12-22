// Each game with a board in the hero, mapped to what the board shows (components/targets.ts). Pure.
import { CHARGE } from '../../../games/killer.ts';
import type { TargetMode } from '../../../games/race.ts';
import { SECTORS } from '../../../games/race.ts';
import type { BoardTargets, Segment, TargetRing } from '../components/targets.ts';
import { BULL, boardOf, ticks } from '../components/targets.ts';
import { t } from '../i18n.ts';
import type { MiniMatch } from '../match.ts';

export type BoardGame = 'atc' | 'fullboard' | 'shanghai' | 'bobs27' | 'football' | 'bullseye' | 'freethrow' | 'cricket' | 'killer' | 'hare';
export type BoardMatch = Extract<MiniMatch, { game: BoardGame }>;

const OFF: Segment = { state: 'off' };
const DONE: Segment = { state: 'done' };

/** Doubles and Trebles count only that ring, and only the bullseye for the bull. */
const ringOf = (mode: TargetMode, n: number): TargetRing => (mode === 'any' ? 'any' : n === BULL ? 2 : mode === 'doubles' ? 2 : 3);

/** The board of the player throwing, with the board's label for screen readers. */
export function boardTargets(m: BoardMatch): { board: BoardTargets; label: string } {
  const cur = m.view.current;
  switch (m.game) {
    case 'atc': {
      // Cleared targets green, the next one orange in the ring that counts.
      const { targets, progress } = m.view;
      const i = progress[cur], target = i < targets.length ? targets[i] : null;
      const over: [number, Segment][] = targets.slice(0, i).map(n => [n, DONE]);
      if (target !== null) over.push([target, { state: 'target', ring: ringOf(m.options.target, target) }]);
      return { board: boardOf(OFF, over), label: target === null ? t('All targets cleared') : t('Target {n}', { n: m.view.hero.big }) };
    }
    case 'fullboard': {
      const cleared = new Set(m.view.cleared[cur]);
      const over = SECTORS.map((n): [number, Segment] => [n, cleared.has(n) ? DONE : { state: 'target', ring: ringOf(m.options.target, n) }]);
      return { board: boardOf(OFF, over), label: t('{n} of {total} sectors cleared', { n: cleared.size, total: SECTORS.length }) };
    }
    case 'shanghai': {
      // Ticks: the single, double and treble of the round's sector hit this Turn (all three is a Shanghai).
      const n = m.view.sector;
      const hit = [1, 2, 3].map(r => m.view.visit.darts.some(d => d.dart.n === n && d.dart.m === r));
      return { board: boardOf(OFF, [[n, { state: 'target', ring: 'any', ticks: hit }]]), label: t('Round sector {n}', { n }) };
    }
    case 'bobs27': {
      // Only the double of the round is lit, orange; in the bull round the bullseye. Singles: both singles, the outer bull.
      const n = m.view.sector;
      if (m.options.target === 'singles') return { board: boardOf(OFF, [[n, { state: 'target', ring: 'singles' }]]), label: n === BULL ? t('Aim for the outer bull') : t('Aim for {field}', { field: `S${n}` }) };
      return { board: boardOf(OFF, [[n, { state: 'target', ring: 2 }]]), label: n === BULL ? t('Aim for the bullseye') : t('Aim for {field}', { field: `D${n}` }) };
    }
    case 'football': {
      // With the ball: the big singles of four sectors, or every double all round. Without: the bull, or only the bullseye.
      if (m.view.ball === cur && m.view.sectors) {
        const over = m.view.sectors.map((n): [number, Segment] => [n, { state: 'target', ring: 1 }]);
        return { board: boardOf(OFF, over), label: t('Big singles {list} score', { list: m.view.sectors.join(' · ') }) };
      }
      if (m.view.ball === cur) return { board: boardOf({ state: 'none' }, [], 2), label: t('Doubles score') };
      return { board: boardOf(OFF, [[BULL, { state: 'target', ring: m.options.kickOff === 'bullseye' ? 2 : 'any' }]]), label: t('The bull wins the ball') };
    }
    case 'bullseye':
      return { board: boardOf(OFF, [[BULL, { state: 'target', ring: 'any' }]]), label: t('Aim for the bull') };
    case 'freethrow':
      return { board: boardOf({ state: 'none' }), label: t('No target') };
    case 'killer': {
      // Before killer status only the own number counts (Target Any: ticks are the charge, the hearts already show the lives).
      // A killer aims at living rivals (ticks: their lives); the own number turns red, since hitting it costs a life.
      // The eliminated and numbers nobody has are out of play. Target Doubles: only the double, ticks always lives.
      const { numbers, lives, charge, killer: isKiller, rows } = m.view;
      const max = m.options.lives, any = m.options.target === 'any', ring: TargetRing = any ? 'any' : 2;
      const over = numbers.flatMap((n, i): [number, Segment][] => {
        if (rows[i].out) return [];
        if (i === cur) return [[n, { state: isKiller[cur] ? 'danger' : 'target', ring, ticks: any && !isKiller[cur] ? ticks(charge[i], CHARGE) : ticks(lives[i], max) }]];
        return isKiller[cur] ? [[n, { state: 'target', ring, ticks: ticks(lives[i], max) }]] : [];
      });
      const list = over.filter(([, s]) => s.state === 'target').map(([n]) => (any ? String(n) : `D${n}`)).join(' · ');
      const label = isKiller[cur]
        ? any ? t('Rival numbers: {list}', { list }) : t('Rival doubles: {list}', { list })
        : any ? t('Your number: {n}', { n: numbers[cur] }) : t('Your double: {field}', { field: `D${numbers[cur]}` });
      return { board: boardOf(OFF, over), label };
    }
    case 'hare': {
      // The sectors the two stand on in their colours, the target of the player throwing over them; no target once it is over.
      const { hareSector, houndSector, target } = m.view;
      const over: [number, Segment][] = [[hareSector, { state: 'hare' }], [houndSector, { state: 'hound' }]];
      const live = m.view.phase === 'throwing';
      if (live) over.push([target, { state: 'target', ring: ringOf(m.options.target, target) }]);
      return { board: { ...boardOf(OFF, over), roles: { hare: hareSector, hound: houndSector } }, label: live ? t('Target {n}', { n: m.view.hero.big }) : t('Hare on {hare}, hound on {hound}', { hare: hareSector, hound: houndSector }) };
    }
    case 'cricket': {
      // Ticks are the marks of the player throwing; closed by them green (still scores), closed by everyone hatched.
      const { sectors, dead, marks } = m.view;
      const over = sectors.map((n, k): [number, Segment] => {
        const mk = Math.min(3, marks[cur][k]);
        return [n, dead[k] ? { state: 'closedAll' } : { state: mk >= 3 ? 'done' : 'target', ring: 'any', ticks: ticks(mk) }];
      });
      const live = sectors.filter((_, k) => !dead[k]);
      return { board: boardOf(OFF, over), label: t('Sectors in play: {list}', { list: live.map(s => (s === BULL ? 'Bull' : s)).join(' · ') }) };
    }
  }
}
