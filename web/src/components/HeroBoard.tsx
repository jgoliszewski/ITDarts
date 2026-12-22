// The hero board of the games with a board (docs/UI.md, Ekran wyników): a ring of numbers round the board, one state per segment
// (targets.ts), the real board in full colour with the ring that counts outlined, and this Turn's darts as dots.
import { useId } from 'react';
import type { ReactNode } from 'react';
import type { Dart } from '../../../games/darts.ts';
import { BOARD_ORDER } from '../../../games/darts.ts';
import { BOARD_RING as RING, BOARD_SINGLE as SINGLE, DOT, SHOWN as S, arc, dartSpot, inputSpot, pt } from './Dartboard.tsx';
import type { BoardTargets, Role, Run, Segment, SegmentState } from './targets.ts';
import { BULL, boardOf, numberTurn, outlineKey, runs } from './targets.ts';

const ACCENT = '#F58224', GREEN = '#3CCB7F', RED = '#FF5A5F', INK = '#111111', WIRE = '#0A0A0B';
const BAND = '#1F1F23', INK_OFF = 'rgba(17,17,17,.25)';
// Hare and Hounds role colours (--hare, --hound in styles.css).
const HARE = '#16B2C9', HOUND = '#A78BFA';
const FONT = 'Barlow Condensed, Inter, sans-serif';
/** Half the drawing's side: the viewBox is -VIEW..VIEW both ways. */
export const VIEW = 432;
// The number ring (S1): a band round the double ring, the number in it, ticks on its inner edge.
const B_IN = 346, B_OUT = 420, NUM_R = 392, NUM_SIZE = 40, TICK = [350, 361] as const;
// The band's gap at a run's end, wider where a run in another state colour touches it (degrees of the outline's trim).
const GAP = 2.5, CLASH_GAP = 9, CLASH_DEG = 2.2;

/** Per state: band fill, number, filled tick, empty tick. */
const LOOK: Record<SegmentState, [string, string, string, string]> = {
  target: [ACCENT, INK, INK, INK_OFF],
  done: ['#1F4D33', GREEN, GREEN, 'rgba(60,203,127,.25)'],
  danger: [RED, INK, INK, INK_OFF],
  off: [BAND, '#7A7A80', '#7A7A80', INK_OFF],
  closedAll: [BAND, '#5A5A60', '#5A5A60', INK_OFF],
  none: [BAND, '#A1A1A6', '#A1A1A6', INK_OFF],
  hare: [HARE, INK, INK, INK_OFF],
  hound: [HOUND, INK, INK, INK_OFF],
};


/** The hare and the hound on the 24 grid, line drawings with a few filled dots (eye, nose), in the role colour. */
function Glyph({ role, colour }: { role: Role; colour: string }) {
  const dot = (cx: number, cy: number, r = 1) => <circle cx={cx} cy={cy} r={r} fill={colour} stroke="none" />;
  return role === 'hare'
    ? <><ellipse cx="8.8" cy="6.6" rx="1.9" ry="4.6" transform="rotate(-10 8.8 6.6)" /><ellipse cx="15.2" cy="6.6" rx="1.9" ry="4.6" transform="rotate(10 15.2 6.6)" /><circle cx="12" cy="16" r="5.2" />{dot(12, 17.6)}</>
    : <><path d="M8 8.6C4.6 7.6 3.2 11.5 4.2 16.2" /><path d="M16 8.6c3.4-1 4.8 2.9 3.8 7.6" /><circle cx="12" cy="13" r="5" />{dot(10.2, 12)}{dot(13.8, 12)}{dot(12, 15.4, 1.2)}</>;
}

/** A role's token for the player list and the left column: the glyph on a dark disc (docs/UI.md, Hare and Hounds). */
export function RoleToken({ role }: { role: Role }) {
  return (
    <span className={`tok ${role}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><Glyph role={role} colour="currentColor" /></svg>
    </span>
  );
}

// Tokens sit on the band's inner edge; the number of their sector moves out and shrinks to make room.
const TOKEN_R = 364, ROLE_NUM_R = 404, ROLE_NUM_SIZE = 35;
const OUTLINE: Partial<Record<SegmentState, string>> = { target: ACCENT, danger: RED };
const RING_R = { 1: [S[3], S[4]], 2: [S[4], S[5]], 3: [S[2], S[3]] } as const;

const f = (n: number) => n.toFixed(2);
const start = (k: number) => k * 18 - 9;

/** For each run: does a run of another colour (not `bg`) touch its start / end? Both then get a wider gap. */
function clashes<K>(rs: Run<K>[], bg: K | null): [boolean, boolean][] {
  const touches = (a: Run<K>, b: Run<K>) => (a.k + a.len) % 20 === b.k;
  return rs.map((r, i) => {
    if (rs.length < 2 || r.key === bg) return [false, false];
    const prev = rs[(i + rs.length - 1) % rs.length], next = rs[(i + 1) % rs.length];
    const diff = (o: Run<K>) => o.key !== r.key && o.key !== bg;
    return [touches(prev, r) && diff(prev), touches(r, next) && diff(next)];
  });
}

/** A run as one band, rounded only at its ends: the shape shrunk by rr, then stroked with rr round joins. */
function Band({ a1, a2, fill, g1, g2 }: { a1: number; a2: number; fill: string; g1: number; g2: number }) {
  const rr = 7;
  if (a2 - a1 >= 360) return <circle r={(B_IN + B_OUT) / 2} fill="none" stroke={fill} strokeWidth={B_OUT - B_IN} />;
  const deg = (g: number) => ((rr + g) / ((B_IN + B_OUT) / 2)) * (180 / Math.PI);
  return <path d={arc(B_IN + rr, B_OUT - rr, a1 + deg(g1), a2 - deg(g2))} fill={fill} stroke={fill} strokeWidth={2 * rr} strokeLinejoin="round" />;
}

function Outline({ d, colour }: { d: string; colour: string }) {
  return <><path d={d} fill="none" stroke={WIRE} strokeWidth="11" strokeLinejoin="round" /><path d={d} fill="none" stroke={colour} strokeWidth="6" strokeLinejoin="round" /></>;
}

function RingOutline({ r, colour = ACCENT }: { r: number; colour?: string }) {
  return <><circle r={r} fill="none" stroke={WIRE} strokeWidth="11" /><circle r={r} fill="none" stroke={colour} strokeWidth="6" /></>;
}

/** Three ticks (3 × 4°) along the arc, or up to five shorter ones; they turn with the number. */
function Ticks({ angle, flipped, on, of: [onCol, offCol] }: { angle: number; flipped: boolean; on: boolean[]; of: [string, string] }) {
  const n = on.length, step = n > 3 ? 3.5 : 5.2, half = n > 3 ? 1.3 : 2, mid = (n - 1) / 2;
  return <>{on.map((v, i) => {
    const a = angle + (flipped ? -1 : 1) * (i - mid) * step;
    return <path key={i} d={arc(TICK[0], TICK[1], a - half, a + half)} fill={v ? onCol : offCol} />;
  })}</>;
}

export function HeroBoard({ board, darts, label, children }: {
  board: BoardTargets;
  /** With coords a dot sits where the dart stuck; without (fixed or added by hand) in the middle of its field. */
  darts: { dart: Dart; good: boolean; coords?: { x: number; y: number } }[];
  label: string;
  /** Drawn over the board and the darts, under the numbers. */
  children?: ReactNode;
}) {
  // One pattern per board: with several on a page (the catalog) a shared id would take the first board's colours.
  const hatchId = `hb-hatch${useId().replace(/[^\w-]/g, '')}`, hatch = `url(#${hatchId})`;
  const seg = (n: number): Segment => board.segments[n];
  const hatched = (n: number) => seg(n).state === 'closedAll';
  const fill = (n: number, part: 'in' | 'big' | 2 | 3, k: number) => {
    if (hatched(n)) return hatch;
    const ring = part === 2 || part === 3, own = (ring ? RING : SINGLE)[k % 2], tint = board.tints?.[n];
    return tint ? `color-mix(in srgb, ${tint} ${ring ? 40 : 62}%, ${own})` : own;
  };


  // The ring that counts: one outline per run of neighbours with the same ring and colour, two circles for the whole ring.
  const oRuns = runs(BOARD_ORDER.map(n => outlineKey(seg(n))));
  const oClash = clashes(oRuns, null);
  const bull = seg(BULL);

  // color-mix() (Survivor tints) works only in CSS, so a tinted sector gets it as a style.
  const paint = (f: string) => (f.startsWith('color-mix') ? { style: { fill: f } } : { fill: f });

  // The band: neighbouring segments in the same colour form one band with thin dividers.
  const sRuns = runs(BOARD_ORDER.map(n => LOOK[seg(n).state][0]));
  const sClash = clashes(sRuns, BAND);
  const bullBand = bull.state === 'target' || bull.state === 'done' || bull.state === 'danger' || bull.state === 'closedAll';

  return (
    <svg className="target-board" viewBox={`${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`} role="img" aria-label={label}>
      <defs>
        <pattern id={hatchId} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="14" height="14" fill="#1C1C1F" />
          <rect width="5" height="14" fill="#3B3B40" />
        </pattern>
      </defs>
      <circle r="430" fill="#141416" />
      {BOARD_ORDER.map((n, k) => ([[S[1], S[2], 'in'], [S[2], S[3], 3], [S[3], S[4], 'big'], [S[4], S[5], 2]] as const).map(([r1, r2, part], j) => (
        <path key={`${n}-${j}`} d={arc(r1, r2, start(k), start(k + 1))} {...paint(fill(n, part, k))} stroke={WIRE} strokeWidth="2" />
      )))}
      {/* The bull's two rings: green outer bull, red bullseye. */}
      <circle r={S[1]} fill={hatched(BULL) ? hatch : RING[1]} stroke={WIRE} strokeWidth="2" />
      <circle r={S[0]} fill={hatched(BULL) ? '#1C1C1F' : RING[0]} stroke={WIRE} strokeWidth="2" />

      {[board.wholeRing ?? []].flat().map(r => <g key={`w${r}`}><RingOutline r={RING_R[r][0]} /><RingOutline r={RING_R[r][1]} /></g>)}
      {oRuns.map(({ k, len, key }, i) => {
        const [ring, state] = key.split('|') as [`${1 | 2 | 3}`, SegmentState];
        const [r1, r2] = RING_R[Number(ring) as 1 | 2 | 3], colour = OUTLINE[state]!;
        if (len === 20) return <g key={i}><RingOutline r={r1} colour={colour} /><RingOutline r={r2} colour={colour} /></g>;
        const [c1, c2] = oClash[i];
        return <Outline key={i} d={arc(r1, r2, start(k) + (c1 ? CLASH_DEG : 0), start(k + len) - (c2 ? CLASH_DEG : 0))} colour={colour} />;
      })}
      {outlineKey(bull) && <RingOutline r={bull.ring === 2 ? S[0] : S[1]} colour={OUTLINE[bull.state]} />}

      {sRuns.map(({ k, len, key }, i) => (
        <g key={i}>
          <Band a1={start(k)} a2={start(k + len)} fill={key} g1={sClash[i][0] ? CLASH_GAP : GAP} g2={sClash[i][1] ? CLASH_GAP : GAP} />
          {Array.from({ length: len === 20 ? 20 : len - 1 }, (_, j) => {
            const a = start(k + j + 1), [x1, y1] = pt(B_IN + 3, a), [x2, y2] = pt(B_OUT - 3, a);
            return <path key={j} d={`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`} stroke="rgba(10,10,11,.55)" strokeWidth="2" />;
          })}
        </g>
      ))}
      {BOARD_ORDER.map(n => {
        const s = seg(n);
        if (!s.ticks) return null;
        const { angle, flipped } = numberTurn(n), look = LOOK[s.state];
        return <Ticks key={n} angle={angle} flipped={flipped} on={s.ticks} of={[look[2], look[3]]} />;
      })}

      {/* The bull: a ring round the outer bull in its segment's colour and ticks. */}
      {bullBand && <>
        <circle r="50" fill="none" stroke={WIRE} strokeWidth="22" />
        <circle r="50" fill="none" stroke={LOOK[bull.state][0]} strokeWidth="18" />
        {bull.ticks?.map((v, i, all) => {
          const a = (i - (all.length - 1) / 2) * (all.length > 3 ? 16 : 24);
          return <path key={i} d={arc(43, 57, a - (all.length > 3 ? 5 : 8), a + (all.length > 3 ? 5 : 8))} fill={v ? LOOK[bull.state][2] : LOOK[bull.state][3]} />;
        })}
      </>}

      {board.roles && ([['hound', board.roles.hound], ['hare', board.roles.hare]] as const).map(([role, n]) => {
        // Caught: both on one sector, side by side.
        const side = board.roles!.hare === board.roles!.hound ? (role === 'hare' ? 1 : -1) : 0;
        const { angle, flipped } = numberTurn(n), a = angle + side * 5.4, [x, y] = pt(TOKEN_R, a), colour = role === 'hare' ? HARE : HOUND;
        return (
          <g key={role} className={`tok-${role}`} transform={`translate(${f(x)} ${f(y)}) rotate(${flipped ? a + 180 : a}) scale(1.16) translate(-12 -12)`}>
            <circle cx="12" cy="12" r="12.6" fill={INK} />
            <g fill="none" stroke={colour} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><Glyph role={role} colour={colour} /></g>
          </g>
        );
      })}

      {darts.map(({ dart, good, coords }, i) => {
        // Board Manager reports some misses at (0, 0) or on the board; only a miss off the board is drawn where it landed.
        const landed = coords && (dart.n !== 0 || Math.hypot(coords.x, coords.y) > 1);
        const [x, y] = landed ? inputSpot(coords.x, coords.y, S) : dartSpot(dart, i, S);
        return <circle key={`d${i}`} cx={x} cy={y} r={DOT} fill={good ? GREEN : RED} stroke="#FFFFFF" strokeWidth="3" />;
      })}
      {children}
      {/* The numbers go over the darts: a miss is drawn on their ring and must not hide one. */}
      {BOARD_ORDER.map(n => {
        const token = board.roles?.hare === n || board.roles?.hound === n;
        const { angle, flipped } = numberTurn(n), [x, y] = pt(token ? ROLE_NUM_R : NUM_R, angle);
        return (
          <text key={`t${n}`} x={f(x)} y={f(y)} transform={`rotate(${flipped ? angle + 180 : angle} ${f(x)} ${f(y)})`} fill={LOOK[seg(n).state][1]}
            fontSize={token ? ROLE_NUM_SIZE : NUM_SIZE} fontWeight="800" fontFamily={FONT} textAnchor="middle" dominantBaseline="central">{n}</text>
        );
      })}
    </svg>
  );
}

const PLAIN = boardOf({ state: 'none' });

/** The hero board with no targets: the Heatmap's base and the Test board's, with what they draw over it (SHOWN rings, coordsSpot). */
export function TargetBoard({ label, children }: { label: string; children?: ReactNode }) {
  return <HeroBoard board={PLAIN} darts={[]} label={label}>{children}</HeroBoard>;
}
