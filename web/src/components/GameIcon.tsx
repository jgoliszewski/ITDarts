// Game icons (docs/UI.md, Ikony gier): line icons on the 24 grid like the rest of the app, one per game.
import type { ReactNode } from 'react';
import type { GameId } from '../../../games/index.ts';

const dot = (cx: number, cy: number, r = 1.3) => <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />;

const PATHS: Record<GameId, ReactNode> = {
  // Board with a crosshair.
  x01: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" />{dot(12, 12)}<path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4" /></>,
  // Round arrow about the bull.
  atc: <><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 3.5v4h-4" />{dot(12, 12, 1.6)}</>,
  // Board in quarters, one quarter ticked off.
  fullboard: <><circle cx="12" cy="12" r="9" /><path d="M12 3v18M3 12h18" /><path d="M13.8 8.2l1.7 1.7 3-3.4" /></>,
  // Ladder of targets.
  '121': <path d="M7 2.5v19M17 2.5v19M7 7h10M7 12h10M7 17h10" />,
  // Dice.
  randomco: <><rect x="3.5" y="3.5" width="17" height="17" rx="3.5" />{dot(8.5, 8.5)}{dot(12, 12)}{dot(15.5, 15.5)}</>,
  // Closed sector mark.
  cricket: <><circle cx="12" cy="12" r="9" /><path d="M8 8l8 8M16 8l-8 8" /></>,
  // Skull.
  killer: <><path d="M12 3a7.5 7.5 0 0 0-7.5 7.5c0 2.6 1.3 4.4 3 5.5v3a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-3c1.7-1.1 3-2.9 3-5.5A7.5 7.5 0 0 0 12 3z" /><circle cx="9" cy="11" r="1.6" /><circle cx="15" cy="11" r="1.6" /><path d="M10.5 20v-2.5M13.5 20v-2.5" /></>,
  // Up and down.
  hol: <path d="M8 20V4M4 8l4-4 4 4M16 4v16M12 16l4 4 4-4" />,
  // Single, double, treble.
  shanghai: <><rect x="3" y="14" width="4.5" height="6.5" rx="1" /><rect x="9.75" y="9" width="4.5" height="11.5" rx="1" /><rect x="16.5" y="3.5" width="4.5" height="17" rx="1" /></>,
  // Back to zero.
  gotcha: <><ellipse cx="7" cy="16" rx="3" ry="4.5" /><path d="M20 16C20 8 14 5 9 7.5" /><path d="M12.4 8.3L9 7.5l1.4-3.2" /></>,
  // A life.
  knockout: <path d="M12 20.5s-7.5-4.6-9.4-9.4A5 5 0 0 1 12 6.4a5 5 0 0 1 9.4 4.7C19.5 15.9 12 20.5 12 20.5z" />,
  // Ball.
  football: <><circle cx="12" cy="12" r="9" /><path d="M12 8.6l3.2 2.3-1.2 3.8h-4l-1.2-3.8z" /><path d="M12 8.6V3M15.2 10.9l5.4-1.8M14 14.7l3.3 4.6M10 14.7l-3.3 4.6M8.8 10.9L3.4 9.1" /></>,
  // A dart in flight.
  freethrow: <><path d="M3.5 20.5l3-3" /><path d="M6.5 17.5l9-9" /><path d="M13 6l1-3.5 1.5 1.5M18 11l3.5-1-1.5-1.5" /><path d="M15.5 8.5L19 5" /></>,
  // A dart in the bull.
  bullseye: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3.5" />{dot(12, 12, 1.6)}<path d="M13.4 10.6l6-6M17 3.5h2.5V6" /></>,
  // Two dots chasing round a ring.
  hare: <><circle cx="12" cy="12" r="8.5" />{dot(12, 3.5, 2.2)}{dot(4.6, 16.3, 2.2)}<path d="M15.5 20l3-1.6-.4-3.4" /></>,
  // A stopwatch.
  catch40: <><circle cx="12" cy="13.5" r="8" /><path d="M12 9v4.5l3 2M9.5 2.5h5" /></>,
  // Points won and lost on a double.
  bobs27: <><circle cx="12" cy="12" r="9" /><path d="M12 6.5v5M9.5 9h5M9.5 15.5h5" /></>,
  // A tic-tac-toe grid with an X.
  tictactoe: <><path d="M9 3v18M15 3v18M3 9h18M3 15h18" /><path d="M4.5 4.5l3 3M7.5 4.5l-3 3" /><circle cx="18" cy="18" r="1.6" /></>,
  // A ladder and a snake beside it.
  snakes: <><path d="M4 21V3M9 21V3M4 7h5M4 12h5M4 17h5" /><path d="M19 4c-3 0-4 2-2.5 4s1.5 4-1 5.5S13 17 15 19.5" />{dot(19, 4)}</>,
  // A glass with water and a drop over it.
  glass: <><path d="M5 6l1.6 14.5h10.8L19 6" /><path d="M6 12.5h12" /><path d="M12 1.8c-1.4 1.6-2 2.6-2 3.4a2 2 0 0 0 4 0c0-.8-.6-1.8-2-3.4z" /></>,
  // Rings round the bull, a dart close to it.
  closest: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" strokeDasharray="2 2" />{dot(12, 12, 1.6)}{dot(14.6, 10.4, 1.4)}</>,
  // A half.
  halveit: <><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" /></>,
  // A board cut into wedges.
  survivor: <><circle cx="12" cy="12" r="9" /><path d="M12 12V3M12 12l7.8 4.5M12 12l-7.8 4.5" />{dot(12, 12, 1.6)}</>,
};

/** One game's icon in the text colour; `stroke` is thinner when drawn big as a tile's background. */
export function GameIcon({ game, size = 20, stroke = 2, className }: { game: GameId; size?: number; stroke?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[game]}
    </svg>
  );
}
