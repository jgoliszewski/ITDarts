import { Fragment } from 'react';
import type { LobbyRecord } from '../../../server/protocol.ts';
import { splitValue } from '../records.ts';
import { GameIcon } from './GameIcon.tsx';
import { HolderAvatars } from './ResultCard.tsx';
import { t } from '../i18n.ts';

/** “Any · Skips · Clockwise” with each option kept whole when the line wraps. */
function OptionLabel({ text }: { text: string }) {
  return <>{text.split(' · ').map((seg, i) => <Fragment key={i}>{i > 0 && ' · '}<span className="opt">{seg}</span></Fragment>)}</>;
}

/** An office record of a minigame variant (docs/UI.md#lobby-i-qr): the game, the variant, the value and the holder with the avatar. On the phone it opens New match set up like the record's match, on the kiosk Record attempt (`label`). */
export function RecordTile({ r, onPick, label = t('New match: {label}', { label: r.label }) }: { r: LobbyRecord; onPick: (r: LobbyRecord) => void; label?: string }) {
  const [num, unit] = splitValue(r.value);
  return (
    <button className="record-tile" onClick={() => onPick(r)} aria-label={label}>
      <span className="rec-g"><GameIcon game={r.game} /><b>{r.title}</b></span>
      <span className="what"><OptionLabel text={r.sub || r.title} /></span>
      <span className="val"><span className="num">{num}</span>{unit && <span className="unit">{unit}</span>}</span>
      <span className="who" title={r.who}><HolderAvatars who={r.who} /><b>{r.who}</b></span>
    </button>
  );
}

/** No minigame record yet: a dashed tile in the records' place. */
export function NoRecords() {
  return <div className="record-tile empty"><b>{t('No records yet')}</b><span>{t('Play a minigame to set one')}</span></div>;
}
