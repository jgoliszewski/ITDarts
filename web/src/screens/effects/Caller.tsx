// Caller page: the switch, its volume and the voices as cards, each with samples (docs/EFEKTY.md, Układ strony).
import { Icon } from '../../components/ui.tsx';
import { t } from '../../i18n.ts';
import { playCaller } from '../../sound.ts';
import type { EffectsData } from './api.ts';
import { saveSettings } from './api.ts';
import { Switch, Volume } from './parts.tsx';

/** A voice is a folder in assets/caller; its name with a capital. */
export const voiceName = (v: string) => v[0].toUpperCase() + v.slice(1);

/** Files of every voice (docs/EFEKTY.md, Caller). */
const SAMPLES = [['180', '180'], ['require_40', 'You require 40'], ['gameshot_l1_n', 'Game shot']] as const;

export function CallerPage({ d }: { d: EffectsData }) {
  const s = d.settings;
  return (
    <div className="fx-caller">
      <section className="fx-caller-top">
        <span className="fx-caller-icon">{Icon.caller(26)}</span>
        <span className="grow"><b>{t('Caller')}</b><span className="muted">{t('The referee in X01: scores, “you require”, game shot. Plays on the laptop.')}</span></span>
        <Switch on={s.caller} label={t('Caller')} onChange={caller => saveSettings(d, { caller })} />
        <Volume label={t('Volume')} value={s.callerVolume} onSave={callerVolume => saveSettings(d, { callerVolume })} />
      </section>
      <div className="option-row"><span className="caps">{t('Voice')}</span><span className="muted">{t('one folder per voice in assets/caller')}</span></div>
      <div className="fx-voices">
        {d.callerVoices.map(v => {
          const on = s.callerVoice === v;
          return (
            <div key={v} className={`fx-voice ${on ? 'on' : ''}`}>
              <button className="fx-voice-main" aria-pressed={on} onClick={() => !on && saveSettings(d, { callerVoice: v })}>
                <span className="fx-radio" aria-hidden="true" />
                <b>{voiceName(v)}</b>
                {on && <span className="fx-inuse">{t('In use')}</span>}
              </button>
              <div className="chip-row">
                {SAMPLES.map(([k, label]) => (
                  <button key={k} className="fx-chip play" aria-label={t('Play {label} by {voice}', { label, voice: voiceName(v) })} onClick={() => playCaller([`/caller/${v}/${k}.mp3`], s.callerVolume / 100)}>
                    {Icon.play(14)} {label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
