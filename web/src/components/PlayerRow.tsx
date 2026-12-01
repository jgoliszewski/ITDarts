import type { ReactNode } from 'react';

export function Pips({ won, of }: { won: number; of: number }) {
  return <span className="pips" role="img" aria-label={`${won} of ${of} legs won`}>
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
}

export function PlayerRow({
  name, score, meta, layout = 'scoreboard', active = false, out, compact, longScore, metaClassName, details, onRemove,
}: PlayerRowProps) {
  const pilot = layout === 'pilot';
  const className = ['player-row', pilot ? 'p-player' : 'prow', active && 'active', out && 'out', compact && 'compact'].filter(Boolean).join(' ');
  const content = <>
    <span className={pilot ? 'who' : 'info'}>
      <span className="name">{name}</span>
      <span className={metaClassName ? `meta ${metaClassName}` : 'meta'}>{meta}</span>
      {details}
    </span>
    <span className={longScore ? 'score num long' : 'score num'}>{score}</span>
  </>;

  return onRemove
    ? <button type="button" className={className} aria-current={active || undefined} aria-label={`${name}: remove`} onClick={onRemove}>{content}</button>
    : <div className={className} aria-current={active || undefined}>{content}</div>;
}
