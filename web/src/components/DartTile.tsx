import { t } from '../i18n.ts';

interface DartFace {
  field: string;
  value: string | number;
}

interface DartTileProps {
  layout?: 'scoreboard' | 'pilot';
  face?: DartFace;
  tone?: '' | 'hit' | 'miss' | 'dead';
  corrected?: boolean;
  onClick?: () => void;
  actionLabel?: string;
}

/** The scoreboard reads the field first. The pilot reads the value first. */
export function DartTile({ layout = 'scoreboard', face, tone = '', corrected, onClick, actionLabel }: DartTileProps) {
  const pilot = layout === 'pilot';
  const className = [pilot ? 'p-dart' : 'dart-tile', face ? tone : 'empty', corrected ? 'flash' : ''].filter(Boolean).join(' ');
  const content = face
    ? <><span className="num">{pilot ? face.value : face.field}</span><span className="lbl">{pilot ? face.field : face.value}</span></>
    : onClick && <span className="lbl">{pilot ? t('+ Add dart') : t('+ Add')}</span>;

  return onClick
    ? <button type="button" className={className} onClick={onClick} aria-label={actionLabel}>{content}</button>
    : <div className={className}>{content}</div>;
}
