import { t } from '../i18n.ts';
import { Button } from './controls.tsx';
import { Icon } from './primitives.tsx';

export interface GameAction { label: string; onClick: () => void }

interface GameActionsProps {
  layout?: 'scoreboard' | 'pilot';
  onUndo?: () => void;
  /** Reroll numbers, End match or Finish: a row of its own on the scoreboard, the middle button on the pilot. */
  extra?: GameAction;
  primary?: GameAction;
}

/** The pilot's last row in a match (docs/UI.md, Lobby i QR): Undo narrower than the main action. */
export function GameActions({ layout = 'scoreboard', onUndo, extra, primary }: GameActionsProps) {
  if (!onUndo && !extra && !primary) return null;
  const undo = onUndo && <Button onClick={onUndo}>{Icon.undo()}{t('Undo')}</Button>;
  const third = extra && <Button onClick={extra.onClick}>{extra.label}</Button>;
  const main = primary && <Button variant="primary" onClick={primary.onClick}>{primary.label}</Button>;
  if (layout === 'pilot') return <div className={`p-actions ${third ? 'three' : 'lead'}`}>{undo}{third}{main}</div>;
  return <div className="side-actions">{third && <div className="third">{third}</div>}{undo}{main}</div>;
}
