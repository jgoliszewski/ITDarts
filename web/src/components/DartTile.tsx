import { t } from '../i18n.ts';

interface DartFace {
  field: string;
  value: string | number;
  /** A miss that drew luck: the dice before the number drawn; in Glass a drop before the splash. */
  luck?: boolean | 'drop';
  /** The value is a word (Tic-Tac-Toe's Taken, Stolen): the pilot reads the field first too. */
  fieldFirst?: boolean;
}

/** A drop, for Glass's splash on a miss (docs/GRY.md#glass). */
const Drop = () => (
  <svg className="die" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3c-3.5 4.2-5.5 7.3-5.5 10a5.5 5.5 0 0 0 11 0c0-2.7-2-5.8-5.5-10z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

/** A die, for the luck a miss draws in party games (docs/GRY.md#pudło--los). */
const Die = () => (
  <svg className="die" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
    <circle cx="8.5" cy="8.5" r="1.6" fill="currentColor" /><circle cx="15.5" cy="15.5" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" />
  </svg>
);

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
  const valueFirst = pilot && !face?.fieldFirst;
  const className = [pilot ? 'p-dart' : 'dart-tile', face ? tone : 'empty', face?.luck ? 'luck' : '', corrected ? 'flash' : ''].filter(Boolean).join(' ');
  const field = face?.luck ? <>{face.luck === 'drop' ? <Drop /> : <Die />}{face.field}</> : face?.field;
  const content = face
    ? <><span className="num">{valueFirst ? face.value : field}</span><span className="lbl">{valueFirst ? field : face.value}</span></>
    : onClick && <span className="lbl">{pilot ? t('+ Add dart') : t('+ Add')}</span>;

  return onClick
    ? <button type="button" className={className} onClick={onClick} aria-label={actionLabel}>{content}</button>
    : <div className={className}>{content}</div>;
}
