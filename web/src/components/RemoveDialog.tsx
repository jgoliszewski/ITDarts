import { useState } from 'react';
import { removeBlock } from '../../../games/turns.ts';
import type { LiveMatch } from '../../../server/protocol.ts';
import { t } from '../i18n.ts';
import { isX01, removeIntro } from '../match.ts';
import { Dialog, act } from './ui.tsx';

/**
 * Wycofanie gracza (docs/UI.md#wycofanie-gracza): the pilot taps a player's row, picks how to remove them and confirms.
 * X01 offers the leg and the match, minigames only the match. With no way out it offers to end the match instead.
 */
export function RemoveDialog({ m, player, onClose, onEndMatch }: { m: LiveMatch; player: number; onClose: () => void; onEndMatch: () => void }) {
  const [scope, setScope] = useState<'match' | 'leg' | null>(null);
  const name = m.roster[player].name;
  const x01 = isX01(m);
  const why = (s: 'match' | 'leg') => removeBlock(m.game, m.view, player, s);
  const remove = async (s: 'match' | 'leg') => {
    onClose();
    await act({ type: 'remove', player, scope: s });
  };

  if (scope) {
    return (
      <Dialog title={scope === 'match' ? t('Remove {name} from the match?', { name }) : t('Remove {name} from this leg?', { name })} onClose={onClose} actions={<>
        <button className="btn" onClick={onClose}>{t('Cancel')}</button>
        <button className="btn danger" onClick={() => void remove(scope)}>{t('Remove')}</button>
      </>}>
        <p>{scope === 'match'
          ? t('{name} stays on the list, greyed out with what they scored, and is skipped to the end of the match. Undo takes it back.', { name })
          : t('{name} sits out the rest of this leg, which counts as lost, and is back in the next one. Undo takes it back.', { name })}</p>
      </Dialog>
    );
  }
  const canLeg = x01 && !why('leg');
  const canMatch = !why('match');
  return (
    <Dialog title={canLeg || canMatch ? t('Remove {name}?', { name }) : t("Can't remove {name}", { name })} className="one-row" onClose={onClose} actions={<>
      <button className="btn" onClick={onClose}>{t('Cancel')}</button>
      {canLeg && <button className="btn" onClick={() => setScope('leg')}>{t('Remove from leg')}</button>}
      {canMatch && <button className="btn danger" onClick={() => setScope('match')}>{x01 ? t('Remove from match') : t('Remove player')}</button>}
      {!canLeg && !canMatch && <button className="btn danger" onClick={() => { onClose(); onEndMatch(); }}>{t('End match')}</button>}
    </>}>
      <p>{removeIntro(canLeg, canMatch, why('match'))}</p>
    </Dialog>
  );
}
