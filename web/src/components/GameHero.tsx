// The scoreboard's hero parts (docs/UI.md, Ekran wyników): the X01 hero, This turn, the checkout route and the lives.
import type { ReactNode } from 'react';
import { useRef } from 'react';
import { LIVES } from '../../../games/121.ts';
import { Pips } from './PlayerRow.tsx';
import { Icon } from './primitives.tsx';

/**
 * 121, Knockout and Higher or Lower lives (3 unless `max` says otherwise): outline hearts, red while left and dim once lost. `losing`
 * shakes the heart a failed attempt is about to take while the visit is still held on screen; hearts a refill gives back pop in (docs/GRY.md#121).
 */
export function Hearts({ lives, max = LIVES, losing = false }: { lives: number; max?: number; losing?: boolean }) {
  const prev = useRef(lives);
  const gained = lives > prev.current ? prev.current : lives;
  prev.current = lives;
  return (
    <div className="hearts" aria-label={`${lives} of ${max} lives`}>
      {Array.from({ length: max }, (_, i) => {
        const gain = i >= gained && i < lives;
        return (
          <span key={gain ? `${i}-${lives}` : i} className={`${i < lives ? 'on' : ''} ${losing && i === lives - 1 ? 'losing' : ''} ${gain ? 'gain' : ''}`}>
            {Icon.heart()}
          </span>
        );
      })}
    </div>
  );
}

/** Checkout route; when the finish is gone (a miss, a bogey), the last route fades out instead of vanishing. */
export function RouteHint({ checkout }: { checkout: string | null }) {
  const last = useRef(checkout);
  if (checkout) last.current = checkout;
  const route = last.current;
  if (!route) return null;
  return <div className={`hero-checkout ${checkout ? '' : 'gone'} ${route.split('·').length > 2 ? 'long' : ''}`}><div className="caps">Checkout</div><div className="num">{route}</div></div>;
}

/**
 * The hero's right half (variant D, DECISIONS.md), apart from the score by a line: This turn with the visit total big, grey
 * while it is 0, and under it the route, BUST or the score to beat. Without `total` only the lower part shows.
 */
export function TurnPanel({ total, children }: { total?: number; children?: ReactNode }) {
  return (
    <div className="panel">
      {total !== undefined && <div className="turn"><div className="caps">This turn</div><div className={`num ${total ? '' : 'zero'}`}>{total}</div></div>}
      {children}
    </div>
  );
}

interface X01HeroProps {
  name: string;
  /** Legs won of the legs needed, when the match is played in legs. */
  legs?: { won: number; of: number } | null;
  /** The pill in the top right corner: “Checked out” or “Needs a double to start”. */
  corner?: { text: string; tone: 'good' | 'warn' } | null;
  score: number;
  turn: number;
  bust: boolean;
  checkout: string | null;
  /** The three dart tiles. */
  children: ReactNode;
}

/** The X01 hero (variant D): the player throwing, the score left 400u, This turn with the route or BUST, and the visit's darts. */
export function X01Hero({ name, legs, corner, score, turn, bust, checkout, children }: X01HeroProps) {
  return (
    <section className="hero split">
      <div className="hero-top">
        <span className="active-player-indicator" aria-hidden="true" />
        <div className="hero-name">{name}</div>
        {legs ? <Pips won={legs.won} of={legs.of} /> : null}
        <div className="spacer" />
        {corner && <div className={`status ${corner.tone}`}>{corner.text}</div>}
      </div>
      <div className="hero-score-row">
        <div className="hero-score num">{score}</div>
      </div>
      <TurnPanel total={turn}>
        {bust ? <div className="hero-bust num">BUST</div> : <RouteHint checkout={checkout} />}
      </TurnPanel>
      <div className="hero-darts">{children}</div>
    </section>
  );
}
