// Small pieces shared by the Effects tabs.
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { CheckoutCond, DartPattern } from '../../../../games/effects.ts';
import { patternLabel } from '../../../../games/effects.ts';
import { Icon, useModal } from '../../components/ui.tsx';
import type { CountKey } from '../../i18n.ts';
import { t, tn } from '../../i18n.ts';
import { usePopupFit } from '../../components/popupFit.ts';
import { store } from '../../util.ts';
import type { EffectsData } from './api.ts';
import { tryLed } from './api.ts';
import type { Section } from './groups.ts';
import { presetSections } from './groups.ts';

export function Switch({ on, label, onChange, disabled }: { on: boolean; label: string; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? 'on' : ''}`} disabled={disabled} onClick={e => { e.stopPropagation(); onChange(!on); }}>
      <span />
    </button>
  );
}

/** A volume slider that saves when let go, so dragging sends one change. */
export function Volume({ label, value, onSave }: { label: string; value: number; onSave: (v: number) => void }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const commit = () => v !== value && onSave(v);
  return (
    <label className="fx-slider">
      <span>{label} <b>{v}%</b></span>
      <input type="range" min={0} max={100} step={5} value={v} onChange={e => setV(Number(e.target.value))} onPointerUp={commit} onKeyUp={commit} />
    </label>
  );
}

export const Chevron = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
);

/**
 * Collapsible groups, the same in the tabs and in the pickers. `storeKey` makes the browser remember what was opened
 * or closed; without it the state starts from `shutByDefault` each time. A search shows every group that has a hit.
 */
export function GroupList<T>({ sections, noun, storeKey, shutByDefault, searching, render }: {
  sections: Section<T>[]; noun: [CountKey, string]; storeKey?: string; shutByDefault: (s: Section<T>) => boolean; searching: boolean; render: (items: T[]) => ReactNode;
}) {
  const [shut, setShut] = useState<Record<string, boolean>>(() => {
    try {
      return storeKey ? JSON.parse(store.get(storeKey) ?? '{}') : {};
    } catch {
      return {};
    }
  });
  const isShut = (s: Section<T>) => shut[s.id] ?? shutByDefault(s);
  const toggle = (s: Section<T>) => {
    const next = { ...shut, [s.id]: !isShut(s) };
    setShut(next);
    if (storeKey) store.set(storeKey, JSON.stringify(next));
  };
  return (
    <>
      {sections.map(s => {
        const closed = isShut(s) && !searching;
        return (
          <section key={s.id} className="section">
            <button className={`option-row fx-group ${closed ? 'shut' : ''}`} aria-expanded={!closed} onClick={() => toggle(s)}>
              <span className="caps">{s.title}</span><span className="muted">{tn(s.items.length, noun[0], noun[1])}<Chevron /></span>
            </button>
            {!closed && render(s.items)}
          </section>
        );
      })}
    </>
  );
}

/** Lower case without accents, so “papiez” finds “Papież”. */
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toLowerCase();

/** Every word of the query appears in one of the texts, in any order. */
export function matchesQuery(q: string, ...texts: string[]): boolean {
  const hay = fold(texts.join(' '));
  return fold(q).split(/\s+/).filter(Boolean).every(w => hay.includes(w));
}

export function SearchField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="fx-search">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
      <input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
      {value && <button aria-label={t('Clear search')} onClick={() => onChange('')}>{Icon.close(16)}</button>}
    </label>
  );
}

/** A preset's colour; a hollow ring when the preset has none. */
export const Dot = ({ color, size = 12 }: { color: string | null | undefined; size?: number }) => (
  <span className={`fx-dot ${color ? '' : 'none'}`} style={{ width: size, height: size, background: color ?? undefined }} aria-hidden="true" />
);

/** Bottom sheet on the phone, a centred dialog on the laptop. */
export function Sheet({ title, wide, onClose, children }: { title: string; wide: boolean; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  usePopupFit(box, wide ? 'center' : 'bottom');
  useModal(box, onClose);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div ref={box} tabIndex={-1} className={wide ? 'dialog fx-sheet-wide' : 'sheet fx-sheet'} role="dialog" aria-modal="true" aria-label={title}>
        {!wide && <div className="grab" />}
        <div className="option-row">
          <h2 style={{ margin: 0, fontSize: 20 }}>{title}</h2>
          <button className="icon-btn" aria-label={t('Close')} onClick={onClose}>{Icon.close(20)}</button>
        </div>
        {children}
      </div>
    </>
  );
}

export function Seg<T extends string | number | boolean>({ value, options, onChange, label }: {
  value: T; options: [T, string][]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, l]) => <button key={String(v)} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}

export function CondPicker({ value, onChange }: { value: CheckoutCond; onChange: (c: CheckoutCond) => void }) {
  return <Seg label={t('Checkout')} value={value} onChange={onChange} options={[['any', t('Any')], ['only', t('Checkout')], ['no', t('No checkout')]]} />;
}

export function Stepper({ value, min, max, step = 1, label, unit = '', onChange }: {
  value: number; min: number; max: number; step?: number; label: string; unit?: string; onChange: (v: number) => void;
}) {
  const set = (v: number) => onChange(Math.round(Math.max(min, Math.min(max, v)) * 10) / 10);
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button aria-label={t('Lower {label}', { label })} onClick={() => set(value - step)}>−</button>
      <input className="num" inputMode="decimal" aria-label={label} value={`${value}${unit}`}
        onChange={e => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) set(v); }} />
      <button aria-label={t('Raise {label}', { label })} onClick={() => set(value + step)}>+</button>
    </div>
  );
}

/** Pick a dart like on the fix keypad, plus “any” for the number or the ring. */
export function PatternPicker({ value, onChange }: { value: DartPattern; onChange: (p: DartPattern) => void }) {
  const mults: [DartPattern['m'], string][] = [[null, t('Any')], [1, t('Single')], [2, t('Double')], [3, t('Treble')]];
  const setM = (m: DartPattern['m']) => {
    if (value.n === 0) return;
    onChange({ n: value.n === 25 && m === 3 ? null : value.n, m });
  };
  const key = (n: number | null, text: string) => {
    const disabled = n === 25 && value.m === 3;
    return (
      <button key={text} className={`key sm ${value.n === n ? 'on' : ''}`} disabled={disabled} style={{ opacity: disabled ? 0.3 : 1 }}
        onClick={() => onChange(n === 0 ? { n: 0, m: 1 } : { n, m: value.n === 0 ? null : value.m })}>
        <b>{text}</b>
      </button>
    );
  };
  return (
    <>
      <div className="mult-row" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        {mults.map(([m, l]) => <button key={l} aria-pressed={value.n !== 0 && value.m === m} onClick={() => setM(m)}>{l}</button>)}
      </div>
      <div className="num-grid">
        {key(null, t('Any'))}
        {Array.from({ length: 20 }, (_, i) => key(i + 1, String(i + 1)))}
        {key(25, t('Bull'))}
        {key(0, t('Miss'))}
      </div>
      <span className="muted" style={{ fontSize: 13 }}>{patternLabel(value)}{value.n === null ? ` · ${t('numbers 1–20, not the bull')}` : ''}</span>
    </>
  );
}

/** Choose a WLED preset by name and colour; every row can be tried on the LEDs first. */
export function PresetPicker({ d, value, none, wide, onPick, onClose }: {
  d: EffectsData; value: number | null; none: string | null; wide: boolean; onPick: (id: number | null) => void; onClose: () => void;
}) {
  const list = d.presets.list;
  const [q, setQ] = useState('');
  const shown = list?.filter(p => matchesQuery(q, p.name, `#${p.id}`));
  const { mine, itdarts } = presetSections(shown ?? []);
  const row = (p: NonNullable<typeof list>[number]) => (
    <div key={p.id} className={`fx-pick ${value === p.id ? 'on' : ''}`}>
      <button className="fx-pick-main" onClick={() => { onPick(p.id); onClose(); }}>
        <Dot color={p.color} size={14} /><span className="grow">{p.name}</span><span className="muted">#{p.id}</span>
      </button>
      <button className="btn" style={{ height: 40 }} onClick={() => tryLed(p.id, 3, p.name)}>{t('Try')}</button>
    </div>
  );
  return (
    <Sheet title={t('Pick a preset')} wide={wide} onClose={onClose}>
      {!d.settings.wled.address && <p className="muted" style={{ margin: 0 }}>{t('Set the WLED address in the LEDs tab to pick presets by name.')}</p>}
      {d.presets.error && <p style={{ margin: 0, color: 'var(--red)' }}>{d.presets.error}</p>}
      {list && list.length > 0 && <SearchField value={q} onChange={setQ} placeholder={t('Search presets')} />}
      {none !== null && (
        <div className="fx-list">
          <button className={`fx-pick ${value === null ? 'on' : ''}`} onClick={() => { onPick(null); onClose(); }}>
            <Dot color={null} /><span className="grow">{none}</span>
          </button>
        </div>
      )}
      {q && shown!.length === 0 && <p className="muted" style={{ margin: 0 }}>{t('No preset matches “{q}”.', { q })}</p>}
      {mine.length > 0 && (
        <section className="section">
          <span className="caps">{t('Your presets')}</span>
          <div className="fx-list">{mine.map(row)}</div>
        </section>
      )}
      {itdarts.length > 0 && <span className="caps">{t('ITDarts presets')}</span>}
      <GroupList sections={itdarts} noun={['{n} preset', '{n} presets']} searching={!!q} shutByDefault={s => !s.items.some(p => p.id === value)} render={items => <div className="fx-list">{items.map(row)}</div>} />
      {!list && (
        <label className="option-row">
          <span>{t('Preset number')}</span>
          <input className="field" style={{ maxWidth: 140 }} type="number" min={1} max={250} defaultValue={value ?? ''}
            onKeyDown={e => { if (e.key === 'Enter') { const v = Number((e.target as HTMLInputElement).value); if (v >= 1 && v <= 250) { onPick(v); onClose(); } } }} />
        </label>
      )}
    </Sheet>
  );
}
