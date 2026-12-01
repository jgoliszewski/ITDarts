import { useState } from 'react';
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react';
import type { Coords, Dart } from '../../../games/darts.ts';
import { BOARD_ORDER, BOARD_RADIUS_MM as R_MM, isBigSingle } from '../../../games/darts.ts';

// Rings drawn fatter than real ones so a finger can hit doubles and trebles (UI.md).
// bull, outer bull, treble in, treble out, double in, double out
export const R = [25, 57, 145, 187, 249, 301];
// Near real proportions for boards that are only looked at; trebles, doubles and the bulls a bit wider so they read on the big screen.
export const SHOWN = [16, 36, 188, 214, 314, 340];
/** Radius of a dart's dot. Without coords dots sit in the middle of their field, so a single never shows on a treble. */
export const DOT = 7;

export const pt = (r: number, deg: number) => [r * Math.sin((deg * Math.PI) / 180), -r * Math.cos((deg * Math.PI) / 180)] as const;

export function arc(r1: number, r2: number, a1: number, a2: number) {
  const [x1, y1] = pt(r2, a1), [x2, y2] = pt(r2, a2), [x3, y3] = pt(r1, a2), [x4, y4] = pt(r1, a1);
  const f = (n: number) => n.toFixed(2);
  // Past half a turn the arcs take the long way round (a run of neighbours on the hero board).
  const big = a2 - a1 > 180 ? 1 : 0;
  return `M${f(x1)} ${f(y1)}A${r2} ${r2} 0 ${big} 1 ${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}A${r1} ${r1} 0 ${big} 0 ${f(x4)} ${f(y4)}Z`;
}

/** Where the i-th dart of a visit is drawn: the middle of its field, nudged by i so darts in one field don't overlap. */
export function dartSpot(d: Dart, i: number, rings = R): readonly [number, number] {
  if (d.n === 0) return pt(368, 200 + i * 14);
  if (d.n === 25) return d.m === 2 ? [i * 8 - 8, 0] : pt((rings[0] + rings[1]) / 2, 90 + i * 40);
  const a = BOARD_ORDER.indexOf(d.n) * 18 + (i - 1) * 4;
  const r = d.m === 3 ? (rings[2] + rings[3]) / 2 : d.m === 2 ? (rings[4] + rings[5]) / 2 : (rings[3] + rings[4]) / 2;
  return pt(r, a);
}

// Ring edges in board units (1 = 170 mm) and where SHOWN draws them.
const REAL = [0, 6.35 / R_MM, 15.9 / R_MM, 99 / R_MM, 107 / R_MM, 162 / R_MM, 1];

/** Where Board Manager's coords (1 = 170 mm, y up) fall on a board with these rings (SHOWN by default): same angle, radius stretched ring by ring, so a dot's centre always sits in its own field (with Board Manager's standard ring radii). */
export function coordsSpot(x: number, y: number, rings = SHOWN): readonly [number, number] {
  const DRAWN = [0, ...rings];
  const d = Math.hypot(x, y);
  // Past the double the last ring's scale carries on.
  const f = REAL.findIndex(r => r >= d), i = f < 0 ? REAL.length - 1 : Math.max(1, f);
  const k = (d - REAL[i - 1]) / (REAL[i] - REAL[i - 1]);
  const r = DRAWN[i - 1] + k * (DRAWN[i] - DRAWN[i - 1]);
  return d ? [(x / d) * r, (-y / d) * r] : [0, 0];
}

/** A dart with coords on a board with these rings (the input board's by default): where it stuck, but no further out than the ring of numbers, so a miss stays in view on its side of the board. */
export function inputSpot(x: number, y: number, rings = R): readonly [number, number] {
  const [sx, sy] = coordsSpot(x, y, rings), r = Math.hypot(sx, sy), k = r > 368 ? 368 / r : 1;
  return [sx * k, sy * k];
}

/** Board Manager's coords (1 = 170 mm, y up) for a spot on a board with these rings: the inverse of coordsSpot, so a tap lands in the field it was made in. */
export function spotCoords(sx: number, sy: number, rings = R): Coords {
  const DRAWN = [0, ...rings];
  const r = Math.hypot(sx, sy);
  // Past the double the last ring's scale carries on.
  const f = DRAWN.findIndex(v => v >= r), i = f < 0 ? DRAWN.length - 1 : Math.max(1, f);
  const d = REAL[i - 1] + ((r - DRAWN[i - 1]) / (DRAWN[i] - DRAWN[i - 1])) * (REAL[i] - REAL[i - 1]);
  return r ? { x: (sx / r) * d, y: (-sy / r) * d } : { x: 0, y: 0 };
}

/** Where a click fell on the board, as Board Manager coords. */
function tapCoords(e: MouseEvent<SVGElement>): Coords | undefined {
  // Through the SVG's own matrix, so a letterboxed board (a rectangle around the square viewBox) still maps right.
  const m = e.currentTarget.ownerSVGElement?.getScreenCTM();
  if (!m) return undefined;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return spotCoords(p.x, p.y);
}

const RIM = 378;
const INPUT_SINGLE = [{ fill: '#302F32', ink: '#FFFFFF' }, { fill: '#F1DFC0', ink: '#17171B' }];
const INPUT_RING = [{ fill: '#C94648', ink: '#FFFFFF' }, { fill: '#34855A', ink: '#FFFFFF' }];
const SPIDER = 'var(--dart-wire)';
const SELECTION = 'var(--dart-selection)';
const BANDS = [1, 3, 1, 2] as const;
const BAND_LABELS = ['Inner single', 'Triple', 'Outer single', 'Double'];

export function dartboardFieldColors({ n, m }: Dart) {
  if (n === 25) return INPUT_RING[m === 2 ? 0 : 1];
  const index = Math.max(0, BOARD_ORDER.indexOf(n));
  return (m === 1 ? INPUT_SINGLE : INPUT_RING)[index % 2];
}

/** Four circular fillets tangent to the number ring and the radial edges. */
function numberOutline(first: number, last: number) {
  const inside = R[5] + 3, outside = RIM - 4, fillet = 16;
  const innerTurn = Math.asin(fillet / (inside + fillet)) * 180 / Math.PI;
  const outerTurn = Math.asin(fillet / (outside - fillet)) * 180 / Math.PI;
  const innerSide = Math.sqrt((inside + fillet) ** 2 - fillet ** 2);
  const outerSide = Math.sqrt((outside - fillet) ** 2 - fillet ** 2);
  const at = (radius: number, angle: number) => pt(radius, angle).join(' ');
  const corner = `A${fillet} ${fillet} 0 0 1`;
  return `M${at(outside, first + outerTurn)}
    A${outside} ${outside} 0 0 1 ${at(outside, last - outerTurn)}
    ${corner} ${at(outerSide, last)} L${at(innerSide, last)}
    ${corner} ${at(inside, last - innerTurn)}
    A${inside} ${inside} 0 0 0 ${at(inside, first + innerTurn)}
    ${corner} ${at(innerSide, first)} L${at(outerSide, first)}
    ${corner} ${at(outside, first + outerTurn)}Z`;
}

function nextField(field: string, key: string) {
  if (field === 'miss') return '0:3';
  if (field === 'bull') return 'outer';
  if (field === 'outer') return key === 'ArrowDown' ? 'bull' : '0:0';
  const [sector, band] = field.split(':').map(Number);
  if (key === 'ArrowUp') return band === 3 ? 'miss' : `${sector}:${band + 1}`;
  if (key === 'ArrowDown') return band === 0 ? 'outer' : `${sector}:${band - 1}`;
  const count = BOARD_ORDER.length;
  return `${(sector + (key === 'ArrowRight' ? 1 : -1) + count) % count}:${band}`;
}

export function Dartboard({ marks, selected, hot, onPick }: {
  marks: { dart: Dart; coords?: Coords }[];
  selected: Dart | null;
  /** Index of the dart being fixed. */
  hot?: number;
  /** With where the tap fell, so the fix keeps it (Football and Bullseye tell the inner from the outer single). */
  onPick: (d: Dart, coords?: Coords) => void;
}) {
  const sector = selected ? BOARD_ORDER.indexOf(selected.n) : -1;
  const band = selected?.m === 1 ? (isBigSingle({ dart: selected, coords: hot === undefined ? undefined : marks[hot]?.coords }) ? 2 : 0)
    : selected?.m === 3 ? 1 : 3;
  const choice = !selected ? null : sector >= 0 ? `${sector}:${band}` : selected.n === 0 ? 'miss' : selected.m === 1 ? 'outer' : 'bull';
  const [focus, setFocus] = useState(choice ?? '0:2');
  const a1 = sector * 18 - 9, a2 = a1 + 18;
  const outline = { fill: 'none', stroke: SELECTION, strokeWidth: 4, strokeLinejoin: 'round' as const };

  const field = (id: string, dart: Dart, description: string, center: readonly [number, number]) => ({
    'data-field': id,
    role: 'button',
    'aria-label': description,
    'aria-pressed': id === choice,
    tabIndex: id === focus ? 0 : -1,
    pointerEvents: 'fill' as const,
    onClick: (event: MouseEvent<SVGElement>) => onPick(dart, event.detail === 0 ? spotCoords(...center) : tapCoords(event)),
    onKeyDown: (event: KeyboardEvent<SVGElement>) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onPick(dart, spotCoords(...center));
      } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
        event.preventDefault();
        const next = nextField(id, event.key);
        setFocus(next);
        event.currentTarget.ownerSVGElement?.querySelector<SVGElement>(`[data-field="${next}"]`)?.focus({ preventScroll: true });
      }
    },
  });

  return (
    <svg className="dartboard" viewBox="-380 -380 760 760" role="group" aria-label="Dartboard" stroke={SPIDER} strokeWidth="3">
      <circle className="rim" r={RIM} fill={INPUT_SINGLE[0].fill} stroke="#625F64" strokeWidth="1.7" {...field('miss', { n: 0, m: 1 }, 'Miss', pt(339, 195))} />
      {BOARD_ORDER.map((n, k) => BANDS.map((m, j) => (
        <path key={`${n}-${j}`} d={arc(R[j + 1], R[j + 2], k * 18 - 9, k * 18 + 9)}
          fill={dartboardFieldColors({ n, m }).fill}
          {...field(`${k}:${j}`, { n, m }, `${BAND_LABELS[j]} ${n}`, pt((R[j + 1] + R[j + 2]) / 2, k * 18))} />
      )))}
      <circle r={R[1]} fill={INPUT_RING[1].fill} {...field('outer', { n: 25, m: 1 }, 'Outer bull', pt((R[0] + R[1]) / 2, 0))} />
      <circle r={R[0]} fill={INPUT_RING[0].fill} {...field('bull', { n: 25, m: 2 }, 'Bullseye', [0, 0])} />
      <g aria-hidden="true" pointerEvents="none">
        {sector >= 0 && <>
          <path className="number-selection" d={numberOutline(a1, a2)} fill={SELECTION} stroke="none" />
          <path d={arc(R[band + 1], R[band + 2], a1, a2)} {...outline} />
        </>}
        {choice === 'outer' && <circle r={R[1]} {...outline} />}
        {(choice === 'bull' || choice === 'outer') && <circle r={R[0]} {...outline} />}
        {choice === 'miss' && <circle r={RIM - 3} {...outline} />}
        {BOARD_ORDER.map((n, k) => {
          const angle = k * 18, [x, y] = pt(341, angle);
          const rotation = angle < 90 ? angle : angle < 270 ? angle - 180 : angle - 360;
          return <text key={n} x={x} y={y} transform={`rotate(${rotation} ${x} ${y})`}
            fill={selected?.n === n ? '#20170E' : '#FAF5E9'} stroke="none">{n}</text>;
        })}
        {marks.map(({ dart, coords }, i) => {
          const [x, y] = coords ? inputSpot(coords.x, coords.y) : dartSpot(dart, i);
          return <circle key={i} cx={x} cy={y} r={i === hot ? DOT + 2 : DOT - 1} fill={i === hot ? SELECTION : INPUT_RING[i % 2].fill} stroke="#FFFFFF" strokeWidth="2.5" />;
        })}
      </g>
    </svg>
  );
}

// Read-only board colours used for the board test and statistics heatmap.
const SINGLE = ['#232327', '#4A4A50'], RING = ['#B8322F', '#1F8A52'];

/** Read-only board in full colours, near real proportions (SHOWN): the Heatmap's base and the Test board's, with what they draw over it. */
export function TargetBoard({ label, children }: { label: string; children?: ReactNode }) {
  const S = SHOWN;
  return (
    <svg className="target-board" viewBox="-380 -380 760 760" role="img" aria-label={label}>
      <circle cx="0" cy="0" r="380" fill="#141416" />
      {BOARD_ORDER.map((n, k) => {
        const parts: [number, number, 1 | 2 | 3][] = [[S[1], S[2], 1], [S[2], S[3], 3], [S[3], S[4], 1], [S[4], S[5], 2]];
        return parts.map(([r1, r2, m], j) => (
          <path key={`${n}-${j}`} d={arc(r1, r2, k * 18 - 9, k * 18 + 9)} fill={m === 1 ? SINGLE[k % 2] : RING[k % 2]} stroke="#0A0A0B" strokeWidth="2" />
        ));
      })}
      <circle cx="0" cy="0" r={S[1]} fill={RING[1]} stroke="#0A0A0B" strokeWidth="2" />
      <circle cx="0" cy="0" r={S[0]} fill={RING[0]} stroke="#0A0A0B" strokeWidth="2" />
      {BOARD_ORDER.map((n, k) => {
        const [x, y] = pt(360, k * 18);
        return <text key={`t${n}`} x={x} y={y} fill="#A1A1A6" fontSize="30" fontWeight="700" fontFamily="Barlow Condensed, Inter, sans-serif" textAnchor="middle" dominantBaseline="central">{n}</text>;
      })}
      {children}
    </svg>
  );
}
