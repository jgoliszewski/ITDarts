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

interface RecordTileProps {
  r: LobbyRecord;
  layout?: 'scoreboard' | 'pilot';
  /** The kiosk's pages keep tiles off other pages out of the tab order. */
  tab?: boolean;
  onPick: (r: LobbyRecord) => void;
}

/**
 * An office record of a minigame variant (docs/UI.md#lobby-i-qr): the game, the variant, the value and the holder with
 * the avatar. The kiosk tile shows the chase (2nd and 3rd) and opens
 * Record attempt; the phone tile is smaller and opens New match set up like the record's match.
 */
export function RecordTile({ r, layout = 'scoreboard', tab = true, onPick }: RecordTileProps) {
  const game = <span className="rec-g"><GameIcon game={r.game} /><b>{r.title}</b></span>;
  const what = <span className="what"><OptionLabel text={r.sub || r.title} /></span>;
  const who = <span className="who" title={r.who}><HolderAvatars who={r.who} /><b>{r.who}</b></span>;
  const [num, unit] = splitValue(r.value);
  const val = <span className="val"><span className="num">{num}</span>{unit && <span className="unit">{unit}</span>}</span>;
  if (layout === 'pilot') {
    return (
      <button className="record-tile" onClick={() => onPick(r)} aria-label={t('New match: {label}', { label: r.label })}>
        {game}{what}{val}{who}
      </button>
    );
  }
  return (
    <button className="rec-tile" tabIndex={tab ? 0 : -1} onClick={() => onPick(r)} aria-label={t('Record attempt: {label}, record {value} by {who}', { label: r.label, value: r.value, who: r.who })}>
      {game}{what}{val}{who}
      <span className="chase">
        {r.chase.length === 0 && <span className="row none">{t('Nobody close yet')}</span>}
        {r.chase.map((c, i) => (
          <span key={i} className="row" title={`${i + 2}. ${c.who} ${c.value}`}>
            <span className={`pl ${i === 1 ? 'bronze' : ''}`}>{i + 2}</span><span className="nm">{c.who}</span><span className="v">{splitValue(c.value)[0]}</span>
          </span>
        ))}
      </span>
    </button>
  );
}

/** No minigame record yet: a dashed tile in the records' place. */
export function NoRecords({ layout = 'scoreboard' }: { layout?: 'scoreboard' | 'pilot' }) {
  return <div className={`${layout === 'pilot' ? 'record-tile' : 'rec-tile'} empty`}><b>{t('No records yet')}</b><span>{t('Play a minigame to set one')}</span></div>;
}
