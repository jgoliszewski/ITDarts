// Records during the game (docs/UI.md#rekordy-w-trakcie-gry): the records modal the record panel and the target axis open.
import { useRef } from 'react';
import type { TopRow } from '../records.ts';
import { splitValue } from '../records.ts';
import { shortDate } from '../util.ts';
import { t } from '../i18n.ts';
import { usePopupFit } from './popupFit.ts';
import { Icon } from './primitives.tsx';

export interface ModalRowData { cls?: string; label: string; who: string; value: string | null; when: string; now?: boolean }

/** A row of the records modal: what it is, who, the number with its unit, and when. */
function ModalRow({ cls = '', label, who, value, when, now = false }: ModalRowData) {
  const [n, unit] = value ? splitValue(value) : ['–', ''];
  return (
    <div className={`mrow ${cls}`}>
      <div className="lab"><div className="caps">{label}</div><div className="who">{who}{now && <span className="tagnow">{t('Throwing')}</span>}</div></div>
      <div className="v"><span className="num">{n}</span>{unit && <span className="u">{unit}</span>}</div>
      <div className="when">{when}</div>
    </div>
  );
}

interface RecordsModalProps {
  /** The variant: “ATC · Any · Skips”. */
  title: string;
  coop: boolean;
  best: ModalRowData;
  /** The player's PB (co-op: Team best) under the office best, when it is not the same row. */
  own?: ModalRowData | null;
  /** Why there is no PB: a guest, or co-op with a guest. */
  note?: string | null;
  /** With several players: the PB of each in this match. */
  players?: ModalRowData[];
  top: TopRow[];
  onClose: () => void;
}

/** The records of the variant on demand: the office best, the PB (or each player's), and the office top 5. X or a tap outside closes it. */
export function RecordsModal({ title, coop, best, own, note, players = [], top, onClose }: RecordsModalProps) {
  const card = useRef<HTMLDivElement>(null);
  usePopupFit(card, 'parent');
  return (
    <div className="overlay records" onClick={e => e.target === e.currentTarget && onClose()}>
      <div ref={card} className="modal" role="dialog" aria-label={t('Records · {title}', { title })}>
        <button className="x" aria-label={t('Close')} onClick={onClose}>{Icon.close()}</button>
        <div><div className="caps kick">{t('Records')}</div><h2>{title}</h2></div>
        <div className="cols">
          <div className="col">
            <ModalRow {...best} />
            {own && <ModalRow {...own} />}
            {note && <div className="foot left">{note}</div>}
            {players.length > 0 && <><div className="caps sec">{t('PB · this match')}</div>{players.map(r => <ModalRow key={r.who} {...r} />)}</>}
          </div>
          <div className="col">
            <div className="caps sec">{coop ? t('Office top 5 · teams') : t('Office top 5')}</div>
            <div className="top5">
              {top.length === 0 && <div className="trow gap">{t('No results yet')}</div>}
              {top.map(t => (t === 'gap' ? <div key="gap" className="trow gap">⋯</div> : (
                <div key={t.place} className={`trow ${t.me ? 'me' : ''} ${t.place === 1 ? 'first' : ''}`}>
                  <span className="rk">{t.place}</span><span className="nm">{t.by}</span><span className="num">{splitValue(t.value)[0]}</span><span className="when">{shortDate(t.at)}</span>
                </div>
              )))}
            </div>
          </div>
        </div>
        <div className="foot">{t('Tap outside to close')}</div>
      </div>
    </div>
  );
}
