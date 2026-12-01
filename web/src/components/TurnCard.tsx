import type { ReactNode } from 'react';
import { useRef } from 'react';
import { Icon } from './primitives.tsx';
import { usePopupFit } from './popupFit.ts';

interface TurnCardProps {
  status: 'pull' | 'removing' | 'stuck';
  result?: { player: string; headline: string; tone?: 'neutral' | 'good' | 'bad' };
  children?: ReactNode;
}

export function TurnCard({ status, result, children }: TurnCardProps) {
  const card = useRef<HTMLElement>(null);
  usePopupFit(card, 'parent');
  return (
    <section ref={card} className="turn-card" aria-label="Turn summary">
      {result && (
        <div className="turn-card-body">
          <div className="turn-card-player">{result.player}</div>
          <div className="turn-card-score num" data-tone={result.tone}>{result.headline}</div>
          <div className="turn-card-darts">{children}</div>
          {status === 'pull' && <div className="turn-card-pull">Pull the darts</div>}
        </div>
      )}
      {status !== 'pull' && (
        <div className="takeout-band" role="status">
          {Icon.spinner()}
          <div>
            <div className="takeout-title">Removing darts</div>
            <div className="takeout-note">Don't throw yet. Darts thrown before Ready won't count.</div>
          </div>
        </div>
      )}
      {status === 'stuck' && <div className="takeout-stuck" role="status">Board stuck? Tap Takeout done.</div>}
    </section>
  );
}
