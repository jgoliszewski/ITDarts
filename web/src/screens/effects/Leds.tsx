// LEDs tab: the WLED connection bar, the Stany bazowe as tiles and the controller's presets as pills.
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { BaseState } from '../../../../server/effects/store.ts';
import { m, t, tn, tr } from '../../i18n.ts';
import type { EffectsData } from './api.ts';
import { call, presetName, presetOf, tryLed } from './api.ts';
import type { WledPreset } from '../../../../server/effects/wled.ts';
import { presetSections } from './groups.ts';
import { Dot, GroupList, PresetPicker } from './parts.tsx';

const BASE_LABELS: [BaseState, string][] = [['lobby', m('Lobby')], ['match', m('Match in progress')], ['takeout', m('Takeout')], ['offline', m('Board offline')]];

function Connection({ d }: { d: EffectsData }) {
  const address = d.settings.wled.address;
  const [editing, setEditing] = useState(!address);
  const [value, setValue] = useState(address);
  const [info, setInfo] = useState<{ name: string; version: string } | null>(null);
  // Keyed by the address, so a new address starts fresh.
  useEffect(() => {
    if (!address) return;
    let alive = true;
    fetch('/api/wled/info').then(r => (r.ok ? r.json() : null)).then(i => alive && setInfo(i)).catch(() => undefined);
    return () => { alive = false; };
  }, [address]);

  const save = async () => {
    if (await call('PUT', '/api/effects/settings', { wled: { address: value } })) d.reload();
  };

  if (editing) {
    return (
      <section className="box">
        <b style={{ fontSize: 17 }}>{t('WLED controller')}</b>
        <span className="muted" style={{ fontSize: 14 }}>{t('Its address in the office network, e.g. 192.168.1.50. Effects are presets you design in the WLED app.')}</span>
        <input className="field" placeholder="192.168.1.50" value={value} onChange={e => setValue(e.target.value)} onKeyDown={e => e.key === 'Enter' && save()} />
        <div className="chip-row" style={{ justifyContent: 'flex-end' }}>
          {address && <button className="btn" onClick={() => setEditing(false)}>{t('Cancel')}</button>}
          <button className="btn primary" onClick={save} disabled={value.trim() === address}>{t('Connect')}</button>
        </div>
      </section>
    );
  }
  const ok = !!d.presets.list;
  const facts = [address, info && `${info.name} · WLED ${info.version}`, ok && tn(d.presets.list!.length, '{n} preset', '{n} presets')].filter(Boolean).join(' · ');
  return (
    <section className="fx-conn">
      <span className={`dot ${ok ? 'green' : d.presets.error ? 'red' : 'amber'}`} />
      <b>{ok ? t('Connected') : d.presets.error ? t('Not answering') : t('Connecting…')}</b>
      <span className="muted grow">{facts}{d.presets.error && <span style={{ color: 'var(--red)' }}>{d.presets.error}</span>}</span>
      <button className="btn" onClick={() => setEditing(true)}>{t('Change')}</button>
    </section>
  );
}

const PresetPill = ({ p }: { p: WledPreset }) => (
  <button className="fx-preset" title={`#${p.id}`} onClick={() => tryLed(p.id, 3, p.name)}>
    <Dot color={p.color} size={12} />{p.name}
  </button>
);

/** The user's own presets flat on top, then the ones ITDarts uploaded in the groups of the map. */
function PresetList({ list }: { list: WledPreset[] }) {
  const { mine, itdarts } = presetSections(list);
  return (
    <>
      <div className="option-row"><span className="caps">{t('Presets on the controller')}</span><span className="muted">{t('tap to try 3 s')}</span></div>
      {mine.length > 0 && (
        <section className="section">
          <span className="caps">{t('Your presets')}</span>
          <div className="fx-presets">{mine.map(p => <PresetPill key={p.id} p={p} />)}</div>
        </section>
      )}
      {itdarts.length > 0 && <span className="caps">{t('ITDarts presets')}</span>}
      <GroupList sections={itdarts} noun={['{n} preset', '{n} presets']} storeKey="itdarts.fx.groups.leds" searching={false} shutByDefault={() => true}
        render={items => <div className="fx-presets">{items.map(p => <PresetPill key={p.id} p={p} />)}</div>} />
      <span className="muted" style={{ fontSize: 13 }}>{t('Design the presets in the WLED app. Rules pick them by name.')}</span>
    </>
  );
}

export function LedsTab({ d, wide }: { d: EffectsData; wide: boolean }) {
  const [picking, setPicking] = useState<BaseState | null>(null);
  const base = d.settings.wled.base;
  const setBase = (b: BaseState, id: number | null) => call('PUT', '/api/effects/settings', { wled: { base: { [b]: id } } }).then(d.reload);
  const address = d.settings.wled.address;
  return (
    <div className="fx-col">
      {wide && <h2 className="fx-h">{t('LEDs')}</h2>}
      <Connection key={address} d={d} />
      {address && (
        <>
          <section className="section">
            <span className="caps">{t('Base states · lit between effects')}</span>
            <div className="fx-bases">
              {BASE_LABELS.map(([b, label]) => {
                const id = base[b];
                return (
                  <div key={b} className="fx-base" style={{ '--led': presetOf(d, id)?.color ?? 'var(--raised)' } as CSSProperties}>
                    <span className="fx-swatch" />
                    <b>{tr(label)}</b>
                    <span className="muted">{id === null ? t('Leave as is') : presetName(d, id)}</span>
                    <div className="fx-base-btns">
                      <button className="btn" onClick={() => setPicking(b)}>{t('Change')}</button>
                      <button className="btn" disabled={id === null} onClick={() => id !== null && tryLed(id, 3, presetName(d, id))}>{t('Try')}</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
          {d.presets.list && d.presets.list.length > 0 && <PresetList list={d.presets.list} />}
        </>
      )}
      {picking && <PresetPicker d={d} wide={wide} value={base[picking]} none={t('Leave as is')} onClose={() => setPicking(null)} onPick={id => setBase(picking, id)} />}
    </div>
  );
}
