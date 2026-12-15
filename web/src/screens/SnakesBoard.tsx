// Snakes and Ladders' scene (docs/GRY.md#snakes-and-ladders): the 10×10 board, wavy snakes that thin to the tail, two-rail ladders,
// their start cells tinted, the pawns as avatars with the thrower ringed, and the visit's moves as a dashed line.
import type { CSSProperties } from 'react';
import type { Board } from '../../../games/snakes.ts';
import { FINISH } from '../../../games/snakes.ts';
import { Avatar, useFaces } from '../components/Avatar.tsx';
import type { MiniMatch } from '../match.ts';
import { throwing } from '../match.ts';

type SnakesMatch = Extract<MiniMatch, { game: 'snakes' }>;

/** Cell `n` (1–100) to its centre in % of the board: row 1–10 at the bottom, rows snake left and right. Start (0) sits on 1. */
export function cellXY(n: number): [number, number] {
  const i = Math.max(1, n) - 1, row = Math.floor(i / 10), col = row % 2 ? 9 - (i % 10) : i % 10;
  return [col * 10 + 5, (9 - row) * 10 + 5];
}

function Ladder({ from, to }: { from: number; to: number }) {
  const [x1, y1] = cellXY(from), [x2, y2] = cellXY(to);
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), nx = (-dy / len) * 1.1, ny = (dx / len) * 1.1;
  const rungs: [number, number][] = [];
  for (let s = 2.6; s < len - 1; s += 2.8) rungs.push([x1 + (dx * s) / len, y1 + (dy * s) / len]);
  return (
    <g className="ladder">
      <line x1={x1 + nx} y1={y1 + ny} x2={x2 + nx} y2={y2 + ny} />
      <line x1={x1 - nx} y1={y1 - ny} x2={x2 - nx} y2={y2 - ny} />
      {rungs.map(([x, y], k) => <line key={k} x1={x + nx} y1={y + ny} x2={x - nx} y2={y - ny} />)}
    </g>
  );
}

/** A snake from its head (`from`) to the tip of its tail: a wavy body that thins to the tail, a pattern on its back, eyes and a tongue. */
function Snake({ from, to }: { from: number; to: number }) {
  const [x1, y1] = cellXY(from), [x2, y2] = cellXY(to);
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  const waves = Math.max(1, Math.round(len / 14)), amp = Math.min(2.6, len * 0.1), N = 48;
  // The spine: the straight line bent into waves that fade out at both ends, so head and tail sit on their cells.
  const spine = Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N, off = amp * Math.sin(t * Math.PI * 2 * waves) * Math.sqrt(Math.sin(t * Math.PI));
    return [x1 + dx * t - uy * off, y1 + dy * t + ux * off, 1.7 * (1 - t) + 0.25] as const;
  });
  const edge = (sgn: number) => spine.map(([x, y, w], i) => {
    const [ax, ay] = spine[Math.max(0, i - 1)], [bx, by] = spine[Math.min(N, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1;
    return `${(x - ((by - ay) / l) * (w / 2) * sgn).toFixed(2)} ${(y + ((bx - ax) / l) * (w / 2) * sgn).toFixed(2)}`;
  });
  const body = `M${edge(1).join(' L')} L${edge(-1).reverse().join(' L')} Z`;
  const back = spine.slice(3, N - 4).map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(' L');
  // The head faces away from the body; eyes on either side, a forked tongue in front.
  const fx = -ux, fy = -uy, px = -fy, py = fx, eye = (s: number) => [x1 + fx * 0.6 + px * 0.65 * s, y1 + fy * 0.6 + py * 0.65 * s];
  const tip = [x1 + fx * 2.9, y1 + fy * 2.9];
  return (
    <g className="snake">
      <path className="body" d={body} />
      <path className="back" d={`M${back}`} />
      <ellipse className="head" cx={x1} cy={y1} rx={1.9} ry={1.45} transform={`rotate(${(Math.atan2(fy, fx) * 180) / Math.PI} ${x1} ${y1})`} />
      <path className="tongue" d={`M${x1 + fx * 1.8} ${y1 + fy * 1.8} L${tip[0]} ${tip[1]} M${tip[0]} ${tip[1]} l${(fx + px) * 0.5} ${(fy + py) * 0.5} M${tip[0]} ${tip[1]} l${(fx - px) * 0.5} ${(fy - py) * 0.5}`} />
      {[1, -1].map(s => <g key={s}><circle className="eye" cx={eye(s)[0]} cy={eye(s)[1]} r={0.42} /><circle className="pupil" cx={eye(s)[0] + fx * 0.12} cy={eye(s)[1] + fy * 0.12} r={0.2} /></g>)}
    </g>
  );
}

/** Cells in board order, top row first, for the CSS grid. */
const CELLS = Array.from({ length: 100 }, (_, k) => {
  const r = 9 - Math.floor(k / 10), c = k % 10;
  return r * 10 + (r % 2 ? 10 - c : c + 1);
});

function Cells({ board }: { board: Board }) {
  const up = new Set(board.ladders.map(([a]) => a)), down = new Set(board.snakes.map(([a]) => a));
  return (
    <div className="snl-grid">
      {CELLS.map(n => (
        <div key={n} className={`cell ${n % 2 ? 'odd' : ''} ${up.has(n) ? 'lad' : down.has(n) ? 'snk' : ''} ${n === FINISH ? 'fin' : ''}`}>
          {n === FINISH ? '100 ⚑' : n}
        </div>
      ))}
    </div>
  );
}

export function SnakesBoard({ m }: { m: SnakesMatch }) {
  const v = m.view;
  const faces = useFaces(m.roster);
  const now = throwing(m);
  // Pawns on one cell sit side by side, the thrower on top.
  const on = new Map<number, number[]>();
  v.pos.forEach((x, i) => { if (!v.removed[i]) on.set(x, [...(on.get(x) ?? []), i]); });
  const path = v.moves.flatMap(mv => [mv.from, ...(mv.at !== undefined ? [mv.at] : []), mv.to]).map(n => cellXY(n).join(',')).join(' ');
  return (
    <div className="snl-wrap">
      <div className="snl">
        <Cells board={v.board} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {v.board.ladders.map(([a, b]) => <Ladder key={a} from={a} to={b} />)}
          {v.board.snakes.map(([a, b]) => <Snake key={a} from={a} to={b} />)}
          {v.moves.length > 0 && <polyline className="moves" points={path} />}
        </svg>
        {/* In player order, not by cell: a pawn React moves in the DOM jumps instead of sliding. */}
        {v.pos.map((cell, i) => {
          if (v.removed[i]) return null;
          const [x, y] = cellXY(cell), who = on.get(cell)!, k = who.indexOf(i);
          const shift = (k - (who.length - 1) / 2) * (who.length > 3 ? 2.5 : 4.5);
          return (
            <span key={i} className={`pawn ${i === now ? 'on' : ''}`} style={{ '--x': Math.min(97, Math.max(3, x + shift)), '--y': y } as CSSProperties}>
              <Avatar a={faces[i]} name={m.roster[i].name} size="100%" ring={i === now ? 'var(--accent)' : undefined} />
            </span>
          );
        })}
      </div>
    </div>
  );
}
