// The boards of Closest, Halve-It and Survivor (docs/GRY.md): the hero board with what each game marks on it.
import type { CSSProperties } from 'react';
import { BOARD_ORDER } from '../../../games/darts.ts';
import type { HalveTarget } from '../../../games/halveit.ts';
import { TARGET_LABELS, fieldInZone } from '../../../games/halveit.ts';
import { Avatar, useFaces } from '../components/Avatar.tsx';
import { playerColor } from '../components/Compare.tsx';
import { SHOWN, dartSpot, inputSpot } from '../components/Dartboard.tsx';
import { HeroBoard } from '../components/HeroBoard.tsx';
import type { BoardTargets, Segment } from '../components/targets.ts';
import { BULL, boardOf, runs } from '../components/targets.ts';
import { t, tr } from '../i18n.ts';
import type { MiniMatch } from '../match.ts';

type Match<G> = Extract<MiniMatch, { game: G }>;

const OFF: Segment = { state: 'off' };
const NONE: Segment = { state: 'none' };
const TARGET: Segment = { state: 'target', ring: 'any' };

/** Closest: this visit's darts, the best one green, a ring through it at its distance from the centre. */
export function ClosestBoard({ m }: { m: Match<'closest'> }) {
  const v = m.view;
  const darts = v.visit.darts.map((d, i) => ({ dart: d.dart, coords: d.coords, good: i === v.best }));
  const best = v.visit.darts[v.best];
  // Where HeroBoard draws the dart, so the ring passes through its dot.
  const spot = best && (best.coords && (best.dart.n !== 0 || Math.hypot(best.coords.x, best.coords.y) > 1) ? inputSpot(best.coords.x, best.coords.y, SHOWN) : best && dartSpot(best.dart, v.best, SHOWN));
  const label = best ? t('Best dart {mm} mm from the centre', { mm: v.darts[v.best].mm }) : t('Closest to the centre wins');
  return (
    <HeroBoard board={boardOf(NONE)} darts={darts} label={label}>
      {spot && <circle r={Math.hypot(spot[0], spot[1])} fill="none" stroke="#3CCB7F" strokeWidth="5" strokeDasharray="14 10" />}
    </HeroBoard>
  );
}

/** Halve-It: the board of a target zone, the zone lit orange. */
export function zoneBoard(target: HalveTarget): BoardTargets {
  switch (target) {
    case 'bigSingles': return boardOf(NONE, [[BULL, OFF]], 1);
    case 'doublesTrebles': return boardOf(NONE, [[BULL, OFF]], [2, 3]);
    case 'bull': return boardOf(OFF, [[BULL, TARGET]]);
    default: return boardOf(OFF, BOARD_ORDER.filter(n => fieldInZone(target, n, 'innerSingle')).map(n => [n, TARGET]));
  }
}

/** Halve-It: the board with the round's zone, and the list of the game's targets with how the player throwing did in each. */
export function HalveItBoard({ m }: { m: Match<'halveit'> }) {
  const v = m.view, p = v.current;
  const darts = v.visit.darts.map((d, i) => ({ dart: d.dart, coords: d.coords, good: v.darts[i]?.inZone ?? false }));
  const target = v.targets[v.round];
  return (
    <div className="halve">
      <HeroBoard board={zoneBoard(target)} darts={darts} label={tr(TARGET_LABELS[target])} />
      <ol className="halve-list">
        {v.targets.map((x, r) => {
          const h = v.history[p]?.[r];
          return (
            <li key={r} className={h ? (h.halved ? 'cut' : 'done') : r === v.round ? 'on' : ''}>
              <span className="n num">{r + 1}</span>
              <span className="what">{tr(TARGET_LABELS[x])}</span>
              <b className="num">{h ? (h.halved ? '½' : `+${h.gained}`) : ''}</b>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Survivor: every wedge tinted in its owner's colour, the thrower's numbers orange, each owner's avatar at the rim of their wedge. */
export function SurvivorBoard({ m }: { m: Match<'survivor'> }) {
  const v = m.view, p = v.current;
  const faces = useFaces(m.roster);
  const tints: Record<number, string> = {};
  for (const n of BOARD_ORDER) if (v.owner[n] !== null) tints[n] = playerColor(v.owner[n]!);
  const board = { ...boardOf(NONE, BOARD_ORDER.filter(n => v.owner[n] === p).map(n => [n, TARGET])), tints };
  const darts = v.visit.darts.map((d, i) => ({ dart: d.dart, coords: d.coords, good: (v.darts[i]?.delta ?? 0) !== 0 }));
  const wedges = runs(BOARD_ORDER.map(n => v.owner[n]));
  return (
    <div className="surv">
      <HeroBoard board={board} darts={darts} label={t('Your numbers: {list}', { list: BOARD_ORDER.filter(n => v.owner[n] === p).join(' · ') })} />
      {wedges.map(({ k, len, key: i }) => {
        const a = ((k + (len - 1) / 2) * 18 * Math.PI) / 180;
        return (
          <span key={`${i}-${k}`} className={`surv-face ${i === p ? 'on' : ''}`} style={{ left: `${50 + 46.5 * Math.sin(a)}%`, top: `${50 - 46.5 * Math.cos(a)}%` } as CSSProperties}>
            <Avatar a={faces[i]} name={m.roster[i].name} ring={playerColor(i)} size="max(26px, calc(52 * var(--u)))" decorative />
          </span>
        );
      })}
    </div>
  );
}
