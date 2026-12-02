// Records during the game (docs/UI.md#rekordy-w-trakcie-gry): the pills in the hero and the records modal they open.
import { useRef } from 'react';
import type { Pill, TopRow } from '../records.ts';
import { splitValue } from '../records.ts';
import { shortDate } from '../util.ts';
import { usePopupFit } from './popupFit.ts';
import { Icon } from './primitives.tsx';

/** Best over PB (co-op: Team), or one merged pill, greyed and struck through once out of reach. One button for the modal. */
export function RecordPills({ pills, onOpen }: { pills: Pill[]; onOpen?: () => void }) {
  const text = pills.map(p => `${p.label} ${p.value ?? 'none'}${p.out ? ' out of reach' : ''}`).join(', ');
  return (
    <button className="rpills" aria-label={`Records: ${text}`} onClick={onOpen}>
      {pills.map(p => <span key={p.kind} className={`rp ${p.kind} ${p.out ? 'out' : ''}`}>{p.label} <b className="num">{p.value ?? '–'}</b></span>)}
    </button>
  );
}

export interface ModalRowData { cls?: string; label: string; who: string; value: string | null; when: string; now?: boolean }

/** A row of the records modal: what it is, who, the number with its unit, and when. */
function ModalRow({ cls = '', label, who, value, when, now = false }: ModalRowData) {
  const [n, unit] = value ? splitValue(value) : ['–', ''];
  return (
    <div className={`mrow ${cls}`}>
      <div className="lab"><div className="caps">{label}</div><div className="who">{who}{now && <span className="tagnow">Throwing</span>}</div></div>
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
      <div ref={card} className="modal" role="dialog" aria-label={`Records · ${title}`}>
        <button className="x" aria-label="Close" onClick={onClose}>{Icon.close()}</button>
        <div><div className="caps kick">Records</div><h2>{title}</h2></div>
        <div className="cols">
          <div className="col">
            <ModalRow {...best} />
            {own && <ModalRow {...own} />}
            {note && <div className="foot left">{note}</div>}
            {players.length > 0 && <><div className="caps sec">PB · this match</div>{players.map(r => <ModalRow key={r.who} {...r} />)}</>}
          </div>
          <div className="col">
            <div className="caps sec">{coop ? 'Office top 5 · teams' : 'Office top 5'}</div>
            <div className="top5">
              {top.length === 0 && <div className="trow gap">No results yet</div>}
              {top.map(t => (t === 'gap' ? <div key="gap" className="trow gap">⋯</div> : (
                <div key={t.place} className={`trow ${t.me ? 'me' : ''} ${t.place === 1 ? 'first' : ''}`}>
                  <span className="rk">{t.place}</span><span className="nm">{t.by}</span><span className="num">{splitValue(t.value)[0]}</span><span className="when">{shortDate(t.at)}</span>
                </div>
              )))}
            </div>
          </div>
        </div>
        <div className="foot">Tap outside to close</div>
      </div>
    </div>
  );
}
