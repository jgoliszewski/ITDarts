import type { ReactNode } from 'react';
import { t } from '../i18n.ts';

export function Pips({ won, of }: { won: number; of: number }) {
  return <span className="pips" role="img" aria-label={t('{won} of {of} legs won', { won, of })}>
    {Array.from({ length: of }, (_, i) => <span key={i} className={`pip ${i < won ? 'on' : ''}`} />)}
  </span>;
}

interface PlayerRowProps {
  name: string;
  score: ReactNode;
  meta: ReactNode;
  layout?: 'scoreboard' | 'pilot';
  active?: boolean;
  out?: boolean;
  compact?: boolean;
  longScore?: boolean;
  metaClassName?: string;
  details?: ReactNode;
  onRemove?: () => void;
  /** The player's avatar before the name: games other than X01 (docs/UI.md, Własne awatary). */
  avatar?: ReactNode;
}

export function PlayerRow({
  name, score, meta, layout = 'scoreboard', active = false, out, compact, longScore, metaClassName, details, onRemove, avatar,
}: PlayerRowProps) {
  const pilot = layout === 'pilot';
  const className = ['player-row', pilot ? 'p-player' : 'prow', active && 'active', out && 'out', compact && 'compact', avatar && 'with-av'].filter(Boolean).join(' ');
  const content = <>
    {avatar}
    <span className={pilot ? 'who' : 'info'}>
      <span className="name">{name}</span>
      <span className={metaClassName ? `meta ${metaClassName}` : 'meta'}>{meta}</span>
      {details}
    </span>
    <span className={longScore ? 'score num long' : 'score num'}>{score}</span>
  </>;

  return onRemove
    ? <button type="button" className={className} aria-current={active || undefined} aria-label={t('{name}: remove', { name })} onClick={onRemove}>{content}</button>
    : <div className={className} aria-current={active || undefined}>{content}</div>;
}
