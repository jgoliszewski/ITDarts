// What the catalog's tabs share: the card, the layout switch and the popup frame.
import { useRef } from 'react';
import type { ReactNode } from 'react';
import { SegmentedControl } from '../components/controls.tsx';
import { toast, useModal } from '../components/primitives.tsx';

export type Layout = 'scoreboard' | 'pilot';
export const layouts = [{ value: 'scoreboard', label: 'Scoreboard' }, { value: 'pilot', label: 'Pilot' }] as const;
export const DAY = 86_400_000;
export const say = (text: string) => () => toast({ text });

/** A catalog card; `wide` spans both columns of the tab's grid. */
export function CatalogCard({ title, id, wide, note, children }: { title: string; id?: string; wide?: boolean; note?: ReactNode; children: ReactNode }) {
  return (
    <section className={`catalog-card ${wide ? 'wide' : ''}`} id={id}>
      <h2>{title}</h2>
      {note && <p className="catalog-note">{note}</p>}
      {children}
    </section>
  );
}

export function LayoutSwitch({ label, value, onChange }: { label: string; value: Layout; onChange: (l: Layout) => void }) {
  return <div className="catalog-tile-layout"><SegmentedControl label={label} value={value} options={layouts} onChange={onChange} /></div>;
}

/** A row of example buttons; the one shown is pressed. */
export function Examples<T extends { label: string }>({ label, items, shown, onPick, popup }: {
  label: string; items: T[]; shown?: T | null; onPick: (item: T) => void; popup?: boolean;
}) {
  return (
    <div className="catalog-row" role="group" aria-label={label}>
      {items.map(item => (
        <button key={item.label} type="button" className="btn ui-button" aria-haspopup={popup ? 'dialog' : undefined}
          aria-pressed={popup ? undefined : item === shown} onClick={() => onPick(item)}>{item.label}</button>
      ))}
    </div>
  );
}

/** A full-screen popup like the scoreboard's overlays: scrim, card in the middle, Esc or a tap outside closes it. */
export function CatalogPopup({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const popup = useRef<HTMLDivElement>(null);
  useModal(popup, onClose);
  return (
    <div ref={popup} className="catalog-popup turn-surface" tabIndex={-1} role="dialog" aria-modal="true" aria-label={label}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      {children}
    </div>
  );
}
