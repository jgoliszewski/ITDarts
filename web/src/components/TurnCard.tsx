import type { ReactNode } from 'react';
import { useRef } from 'react';
import { t } from '../i18n.ts';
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
    <section ref={card} className="turn-card" aria-label={t('Turn summary')}>
      {result && (
        <div className="turn-card-body">
          <div className="turn-card-player">{result.player}</div>
          <div className="turn-card-score num" data-tone={result.tone}>{result.headline}</div>
          <div className="turn-card-darts">{children}</div>
          {status === 'pull' && <div className="turn-card-pull">{t('Pull the darts')}</div>}
        </div>
      )}
      {status !== 'pull' && (
        <div className="takeout-band" role="status">
          {Icon.spinner()}
          <div>
            <div className="takeout-title">{t('Removing darts')}</div>
            <div className="takeout-note">{t("Don't throw yet. Darts thrown before Ready won't count.")}</div>
          </div>
        </div>
      )}
      {status === 'stuck' && <div className="takeout-stuck" role="status">{t('Board stuck? Tap Takeout done.')}</div>}
    </section>
  );
}
