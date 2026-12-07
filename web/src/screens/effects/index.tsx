// The Effects page (docs/EFEKTY.md, Układ strony): a sidebar with the switches, volumes, rule groups and library on the
// laptop; the same switches as keys in the header and tabs under it on the phone.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Dialog, Icon, Logo, Presence } from '../../components/ui.tsx';
import { m, t, tr } from '../../i18n.ts';
import { useMedia } from '../../util.ts';
import type { EffectsData } from './api.ts';
import { discardAnswer, go, saveSettings, useEffectsData, useNav } from './api.ts';
import { CallerPage, voiceName } from './Caller.tsx';
import { ruleSections } from './groups.ts';
import { LedsTab } from './Leds.tsx';
import { Sheet, Switch, Volume } from './parts.tsx';
import type { Tab } from './route.ts';
import { TABS, parseRoute } from './route.ts';
import { RuleList, RuleModal } from './Rules.tsx';
import { SoundsTab } from './Sounds.tsx';

const SWITCHES = [['sounds', m('Sounds'), Icon.sound], ['caller', m('Caller'), Icon.caller], ['leds', m('LEDs'), Icon.bulb]] as const;

function Content({ d, tab, rule, group, wide }: { d: EffectsData; tab: Tab; rule: string | null; group: string; wide: boolean }) {
  if (tab === 'sounds') return <SoundsTab d={d} wide={wide} />;
  if (tab === 'leds') return <LedsTab d={d} wide={wide} />;
  if (tab === 'caller') return <CallerPage d={d} />;
  // The table stays underneath; the chosen rule opens in a window over it.
  const found = d.rules.find(r => r.id === rule) ?? null;
  return (
    <>
      <RuleList d={d} wide={wide} group={group} />
      <Presence>{(rule === 'new' || found) && <RuleModal key={found?.id ?? 'new'} d={d} rule={found} wide={wide} />}</Presence>
    </>
  );
}

/** Laptop: the switches and both volumes, always in view at the top of the sidebar. */
function Desk({ d }: { d: EffectsData }) {
  const s = d.settings;
  return (
    <div className="fx-desk">
      {SWITCHES.map(([k, label, icon]) => (
        <div key={k} className="fx-desk-key">{icon(16)}<b className="grow">{tr(label)}</b><Switch on={s[k]} label={tr(label)} onChange={v => saveSettings(d, { [k]: v })} /></div>
      ))}
      <Volume label={t('Effects')} value={s.volume} onSave={volume => saveSettings(d, { volume })} />
      <Volume label={t('Caller')} value={s.callerVolume} onSave={callerVolume => saveSettings(d, { callerVolume })} />
    </div>
  );
}

/** Phone: the switches as keys that light up when on, and a key with the volumes in a small window. */
function LiveKeys({ d }: { d: EffectsData }) {
  const [open, setOpen] = useState(false);
  const s = d.settings;
  return (
    <div className="fx-keys">
      {SWITCHES.map(([k, label, icon]) => (
        <button key={k} className={`fx-key ${s[k] ? 'on' : ''}`} aria-pressed={s[k]} aria-label={tr(label)} onClick={() => saveSettings(d, { [k]: !s[k] })}>
          {icon(18)}<span>{tr(label)}</span>
        </button>
      ))}
      <button className="fx-key mix" aria-label={t('Volume')} onClick={() => setOpen(true)}>{Icon.sliders(18)}<span>{s.volume}%</span></button>
      {open && (
        <Sheet title={t('Volume')} wide={false} onClose={() => setOpen(false)}>
          <Volume label={t('Effects')} value={s.volume} onSave={volume => saveSettings(d, { volume })} />
          <Volume label={t('Caller')} value={s.callerVolume} onSave={callerVolume => saveSettings(d, { callerVolume })} />
          <button className="fx-link" onClick={() => { setOpen(false); go('/effects/caller'); }}>
            <span className="grow">{t('Caller voice: {voice}', { voice: voiceName(s.callerVoice) })}</span>{Icon.right(18)}
          </button>
          <span className="muted">{t('Overall loudness is set in Windows.')}</span>
        </Sheet>
      )}
    </div>
  );
}

export function EffectsPage() {
  const d = useEffectsData();
  const { path, asking } = useNav();
  const wide = useMedia('(min-width: 1100px)');
  const { tab, rule } = parseRoute(path);
  // The group chosen in the sidebar; the phone has no sidebar and shows every group.
  const [chosen, setChosen] = useState('all');
  // A broken effects file (e.g. git conflict markers after a pull): the last good version stays in use.
  const fileError = d?.file.error && (
    <div className="banner" role="alert">{t('{path} has an error, so ITDarts keeps the last good version. {error}', { path: d.file.path, error: d.file.error })}</div>
  );
  const discard = asking && (
    <Dialog title={t('Discard changes?')} onClose={() => discardAnswer(false)} actions={<>
      <button className="btn" onClick={() => discardAnswer(false)}>{t('Keep editing')}</button>
      <button className="btn danger" onClick={() => discardAnswer(true)}>{t('Discard')}</button>
    </>}>
      <p>{t('This rule has changes that are not saved.')}</p>
    </Dialog>
  );
  const toLobby = () => go('/');

  if (!d) return <div className="center-msg" style={{ height: '100%' }}><Logo /><p>{t('Loading…')}</p></div>;

  if (wide) {
    const groups = ruleSections(d.rules);
    // A group that lost its last rule falls back to all of them.
    const group = groups.some(g => g.id === chosen) ? chosen : 'all';
    const item = (key: string, label: string, n: number | string, on: boolean, onClick: () => void, icon?: ReactNode) => (
      <button key={key} className={`fx-side-item ${on ? 'on' : ''}`} aria-current={on ? 'page' : undefined} onClick={onClick}>
        {icon}<span className="grow">{label}</span><span className="n">{n}</span>
      </button>
    );
    const toGroup = (id: string) => () => { setChosen(id); go('/effects/rules'); };
    return (
      <div className="fx-wide">
        <nav className="fx-side" aria-label={t('Effects sections')}>
          <button className="btn ghost fx-back" onClick={toLobby}>{Icon.back(20)}ITDarts</button>
          <h1>{t('Effects')}</h1>
          <Desk d={d} />
          <span className="fx-side-cap">{t('Rules')}</span>
          {item('all', t('All rules'), d.rules.length, tab === 'rules' && group === 'all', toGroup('all'))}
          {groups.map(g => item(g.id, g.title, g.items.length, tab === 'rules' && group === g.id, toGroup(g.id)))}
          <span className="fx-side-cap">{t('Library')}</span>
          {item('sounds', t('Sounds'), d.sounds.filter(x => !x.builtin).length, tab === 'sounds', () => go('/effects/sounds'), Icon.sound(16))}
          {item('leds', t('LEDs'), d.presets.list?.length ?? '', tab === 'leds', () => go('/effects/leds'), Icon.bulb(16))}
          {item('caller', t('Caller'), voiceName(d.settings.callerVoice), tab === 'caller', () => go('/effects/caller'), Icon.caller(16))}
        </nav>
        <main className="fx-main">{fileError}<Content d={d} tab={tab} rule={rule} group={group} wide /></main>
        {discard}
      </div>
    );
  }

  return (
    <div className="fx-phone">
      <header className="fx-head">
        <button className="icon-btn" aria-label={t('Back to ITDarts')} onClick={toLobby}>{Icon.back(22)}</button>
        <h1>{t('Effects')}</h1>
        <LiveKeys d={d} />
      </header>
      <nav className="seg fx-tabs" aria-label={t('Effects sections')}>
        {TABS.map(([k, label]) => <button key={k} aria-pressed={k === tab} onClick={() => go(`/effects/${k}`)}>{tr(label)}</button>)}
      </nav>
      <main className="fx-body">{fileError}<Content d={d} tab={tab} rule={rule} group="all" wide={false} /></main>
      {tab === 'rules' && (
        <div className="fx-bottom">
          <button className="btn primary block" onClick={() => go('/effects/rules/new')}>{Icon.plus()}{t('New rule')}</button>
        </div>
      )}
      {discard}
    </div>
  );
}
