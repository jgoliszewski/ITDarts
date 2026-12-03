// PROTOTYPE, throwaway: five layouts of the Effects page and its parts (E1–E5), on a snapshot of real effects.
// Open `components.html?prototype=effects`. Switches and edits live in memory; nothing is saved and nothing plays.
import { Fragment, useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { FxGroup, Trigger } from '../../../../games/effects.ts';
import { FX_GROUPS, groupOfTrigger, priority, triggerLabel } from '../../../../games/effects.ts';
import type { Rule, Sound } from '../../../../server/effects/store.ts';
import type { WledPreset } from '../../../../server/effects/wled.ts';
import { SegmentedControl } from '../../components/controls.tsx';
import { Icon } from '../../components/primitives.tsx';
import { fileSections, presetSections } from '../../screens/effects/groups.ts';
import { CondPicker, Dot, PatternPicker, SearchField, Stepper, Switch } from '../../screens/effects/parts.tsx';
import { DATA } from './effects-proto-data.ts';
import './stats-proto.css';
import './effects-proto.css';

// ---------- data ----------

const SOUNDS = DATA.sounds as unknown as Sound[];
const PRESETS = DATA.presets as WledPreset[];
const VOICES = DATA.callerVoices as string[];
const FILES = SOUNDS.filter(s => !s.builtin);
const BUILTIN = SOUNDS.filter(s => s.builtin);
type Settings = { sounds: boolean; caller: boolean; leds: boolean; volume: number; callerVolume: number; callerVoice: string };
type Base = 'lobby' | 'match' | 'takeout' | 'offline';
const BASE: [Base, string, number | null][] = [['lobby', 'Lobby', 100], ['match', 'Match in progress', 100], ['takeout', 'Takeout', null], ['offline', 'Board offline', 101]];

const best = (r: Rule) => r.triggers.reduce((a, b) => (priority(b) < priority(a) ? b : a));
const groupOf = (r: Rule) => groupOfTrigger(best(r));
const soundOf = (id: string) => SOUNDS.find(s => s.id === id);
const presetOf = (id: number | null | undefined) => (id == null ? null : PRESETS.find(p => p.id === id) ?? null);
const presetName = (id: number) => presetOf(id)?.name ?? `Preset ${id}`;
const when = (r: { triggers: Trigger[] }) => r.triggers.map(triggerLabel).join(' · ');
const title = (r: Rule) => r.name || when(r);
function soundText(r: Rule) {
  const names = r.sounds.map(id => soundOf(id)?.name).filter(Boolean);
  return names.length === 0 ? null : names.length === 1 ? names[0]! : `${names[0]} +${names.length - 1}`;
}
const ledColor = (r: Rule) => presetOf(r.led?.preset)?.color ?? null;
const secs = (s: Sound) => `${(s.durationMs / 1000).toFixed(1)} s`;
const used = (s: Sound) => (s.usedBy ? `${s.usedBy} ${s.usedBy === 1 ? 'rule' : 'rules'}` : 'not used');

type G = { id: FxGroup; title: string; rules: Rule[] };
function grouped(rules: Rule[]): G[] {
  const sorted = [...rules].sort((a, b) => priority(best(a)) - priority(best(b)));
  return FX_GROUPS.map(([id, t]) => ({ id, title: t, rules: sorted.filter(r => groupOf(r) === id) })).filter(g => g.rules.length > 0);
}
const LANE_INFO: Record<FxGroup, string> = { match: 'start · next player', darts: 'every dart', visits: 'every visit', legEnd: 'checkout · leg · match', minigames: 'game events', board: 'takeout · offline' };

/** A made-up waveform, the same for the same name. */
function wave(name: string, n = 22) {
  let h = 7;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return Array.from({ length: n }, (_, i) => { h = (h * 1103515245 + 12345) >>> 0; return 25 + ((h >>> 8) % 70) * Math.sin(Math.PI * (i + 0.5) / n); });
}

// ---------- state shared by the variants ----------

type Screen = 'rules' | 'editor' | 'sounds' | 'leds' | 'playback' | 'caller';
interface Ctx {
  wide: boolean;
  screen: Screen;
  go: (s: Screen) => void;
  rules: Rule[];
  toggle: (id: string) => void;
  open: Rule;
  edit: (id: string) => void;
  set: Settings;
  put: (p: Partial<Settings>) => void;
}

const Play = ({ label, small }: { label: string; small?: boolean }) => (
  <button className={`icon-btn ep-play ${small ? 'sm' : ''}`} aria-label={`Play ${label}`}>{Icon.play(small ? 14 : 16)}</button>
);
const More = ({ label }: { label: string }) => (
  <button className="icon-btn ep-more" aria-label={`More for ${label}`}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
  </button>
);
const Chev = () => <span className="ep-chev" aria-hidden>{Icon.right(18)}</span>;
function Vol({ value, label, onChange }: { value: number; label: string; onChange?: (v: number) => void }) {
  const [v, setV] = useState(value);
  return <input type="range" className="ep-range" min={0} max={200} step={5} aria-label={label} value={v} onChange={e => { setV(Number(e.target.value)); onChange?.(Number(e.target.value)); }} />;
}

/** Parameters of one trigger, like under the chips today. */
function Params({ t: start }: { t: Trigger }) {
  const [t, setT] = useState(start);
  switch (t.kind) {
    case 'dart': return <PatternPicker value={t.dart} onChange={dart => setT({ ...t, dart })} />;
    case 'total': return <><div className="option-row"><span>Visit total</span><Stepper label="visit total" value={t.total} min={0} max={180} onChange={total => setT({ ...t, total })} /></div><CondPicker value={t.checkout} onChange={checkout => setT({ ...t, checkout })} /></>;
    case 'range': return <><div className="option-row"><span>From</span><Stepper label="lowest" value={t.min} min={0} max={180} onChange={min => setT({ ...t, min })} /></div><div className="option-row"><span>To</span><Stepper label="highest" value={t.max} min={0} max={180} onChange={max => setT({ ...t, max })} /></div><CondPicker value={t.checkout} onChange={checkout => setT({ ...t, checkout })} /></>;
    case 'combo': return <><div className="fx-slots">{t.darts.map((p, i) => <button key={i} className={i === 0 ? 'on' : ''}>Dart {i + 1}<br /><b>{triggerLabel({ kind: 'dart', dart: p })}</b></button>)}</div><CondPicker value={t.checkout} onChange={checkout => setT({ ...t, checkout })} /></>;
    case 'left': return <div className="option-row"><span>Score left</span><Stepper label="score left" value={t.score} min={1} max={170} onChange={score => setT({ ...t, score })} /></div>;
    default: return <span className="muted">Nothing to set: {triggerLabel(t)} always fires the same way.</span>;
  }
}

/** The rule being edited, in memory. */
function useDraft(rule: Rule) {
  const [draft, setR] = useState(rule);
  const [chip, setChip] = useState(0);
  // Another rule opened: start from it.
  const r = draft.id === rule.id ? draft : rule;
  return { r, set: (p: Partial<Rule>) => setR({ ...r, ...p }), chip: Math.max(0, Math.min(chip, r.triggers.length - 1)), setChip };
}
type Draft = ReturnType<typeof useDraft>;

function TriggerChips({ d }: { d: Draft }) {
  return (
    <div className="chip-row">
      {d.r.triggers.map((t, i) => (
        <span key={i} className={`fx-chip ${i === d.chip ? 'on' : ''}`}>
          <button onClick={() => d.setChip(i)}>{triggerLabel(t)}</button>
          <button aria-label={`Remove ${triggerLabel(t)}`} onClick={() => d.set({ triggers: d.r.triggers.filter((_, j) => j !== i) })}>{Icon.close(14)}</button>
        </span>
      ))}
      <button className="fx-chip add">+ Add trigger</button>
    </div>
  );
}
const SelectedParams = ({ d }: { d: Draft }) => d.r.triggers[d.chip] ? <div className="fx-params"><Params key={d.chip} t={d.r.triggers[d.chip]} /></div> : null;

function SoundVariants({ d }: { d: Draft }) {
  return (
    <>
      {d.r.sounds.map(id => {
        const s = soundOf(id);
        return s && (
          <div key={id} className="fx-variant">
            <Play label={s.name} />
            <span className="grow">{s.name}</span>
            <span className="muted">{secs(s)}</span>
            <button className="icon-btn" aria-label={`Remove ${s.name}`} onClick={() => d.set({ sounds: d.r.sounds.filter(x => x !== id) })}>{Icon.close(16)}</button>
          </div>
        );
      })}
      <button className="fx-add">+ Add a variant from the library</button>
    </>
  );
}
function LedPick({ d }: { d: Draft }) {
  const led = d.r.led;
  if (!led) return <button className="fx-add">+ Light the LEDs</button>;
  const p = presetOf(led.preset);
  return (
    <>
      <div className="fx-led">
        <button className="fx-led-preset"><Dot color={p?.color} size={14} /><span className="grow">{presetName(led.preset)}</span>{Icon.down(18)}</button>
        <button className="btn">Try</button>
      </div>
      <div className="option-row"><span>For</span><Stepper label="seconds" unit=" s" value={led.seconds} min={0.1} max={60} step={0.1} onChange={seconds => d.set({ led: { ...led, seconds } })} /></div>
    </>
  );
}
const TestNote = () => <p className="muted ep-note">Test plays the sound on this device and the LEDs on the controller.</p>;

/** An overlay inside the frame: a scrim and a panel that the variant places. */
function Over({ kind, onClose, children, label }: { kind: string; onClose: () => void; children: ReactNode; label: string }) {
  return (
    <>
      <div className="ep-scrim" onClick={onClose} />
      <div className={`ep-over ${kind}`} role="dialog" aria-label={label}>{children}</div>
    </>
  );
}

// ---------- parts of E1 and E5, shared with round 2 ----------

function LiveKeys({ c }: { c: Ctx }) {
  return (
    <div className="e1-live">
      {([['sounds', 'Sounds', Icon.sound], ['caller', 'Caller', Icon.caller], ['leds', 'LEDs', Icon.bulb]] as const).map(([k, l, ic]) => (
        <button key={k} className={`e1-key ${c.set[k] ? 'on' : ''}`} aria-pressed={c.set[k]} onClick={() => c.put({ [k]: !c.set[k] })}>{ic(18)}<span>{l}</span></button>
      ))}
      <button className={`e1-key mix ${c.screen === 'playback' ? 'open' : ''}`} onClick={() => c.go('playback')}>{Icon.sliders(18)}<span>{c.set.volume}%</span></button>
    </div>
  );
}

/** `dots`: the LED colour as a dot by the name (R3) instead of a bar on the left edge. */
function RulesTable({ c, groups, dots }: { c: Ctx; groups: G[]; dots?: boolean }) {
  return (
    <>
      {groups.map(g => (
          <section key={g.id} className="e1-group">
            <div className="e1-group-head"><span className="caps">{g.title}</span><span className="muted">{g.rules.length}</span></div>
            <div className={`e1-table ${dots ? 'dots' : ''}`}>
              {g.rules.map(r => {
                const sound = soundText(r);
                return (
                  <div key={r.id} className={`e1-row ${r.enabled ? '' : 'off'} ${c.screen === 'editor' && c.open.id === r.id ? 'sel' : ''}`} style={{ '--led': ledColor(r) ?? 'var(--faint)' } as CSSProperties}>
                    <button className="e1-main" onClick={() => c.edit(r.id)}>
                      <span className="e1-name">{dots && <Dot color={ledColor(r)} size={12} />}<b>{title(r)}</b>{r.name && <span className="muted">{when(r)}</span>}</span>
                      {c.wide ? <>
                        <span className={`e1-cell ${sound ? '' : 'todo'}`}>{sound ? <>♪ {sound}</> : 'No sound'}</span>
                        <span className="e1-cell">{r.led ? <><Dot color={ledColor(r)} size={10} />{presetName(r.led.preset)} · {r.led.seconds} s</> : <span className="muted">No LEDs</span>}</span>
                      </> : <span className="e1-meta">{sound && <>♪ {sound}</>}{r.led && <><Dot color={ledColor(r)} size={9} />{r.led.seconds} s</>}</span>}
                    </button>
                    <Switch on={r.enabled} label={`${title(r)} on`} onChange={() => c.toggle(r.id)} />
                    <Play label={title(r)} small />
                  </div>
                );
              })}
            </div>
          </section>
        ))}
    </>
  );
}

/** Rules, Sounds and LEDs of E1; round 2 uses them too. */
function E1Body({ c, tab, dots }: { c: Ctx; tab: Screen; dots?: boolean }) {
  let body: ReactNode;
  if (tab === 'rules') {
    body = (
      <>
        <div className="e1-tool"><SearchField value="" onChange={() => undefined} placeholder="Search rules" /><span className="muted">{c.rules.filter(r => r.enabled).length} of {c.rules.length} on</span>{c.wide && <button className="btn primary">{Icon.plus()}New rule</button>}</div>
        <RulesTable c={c} groups={grouped(c.rules)} dots={dots} />
      </>
    );
  } else if (tab === 'sounds') {
    const row = (s: Sound) => (
      <div key={s.id} className="e1-srow">
        <Play label={s.name} small />
        <span className="e1-name"><b>{s.name}</b><span className="muted">{s.builtin ? s.builtin.info : `${secs(s)} · ${s.group || 'Other'}`}</span></span>
        {c.wide && <span className="muted e1-used">{used(s)}</span>}
        <span className="e1-vol"><Vol value={s.volume} label={`${s.name} volume`} /><span className="muted">{s.volume}%</span></span>
        {s.builtin ? <span className="ep-more" /> : <More label={s.name} />}
      </div>
    );
    body = (
      <>
        <div className="e1-tool"><SearchField value="" onChange={() => undefined} placeholder="Search sounds" /><span className="muted">{FILES.length} files · {BUILTIN.length} built-in</span><button className="btn primary">{Icon.plus()}Upload</button></div>
        <section className="e1-group"><div className="e1-group-head"><span className="caps">Your sounds</span><span className="muted">{FILES.length}</span></div><div className="e1-table">{FILES.slice(0, 12).map(row)}</div></section>
        <button className="e1-group-head shut"><span className="caps">Built-in</span><span className="muted">{BUILTIN.length} {Icon.down(16)}</span></button>
      </>
    );
  } else {
    const { mine, itdarts } = presetSections(PRESETS);
    body = (
      <>
        <div className="e1-conn"><span className="dot green" /><b>Connected</b><span className="muted">localhost:3390 · Fake WLED · WLED 0.15</span><button className="btn">Change</button></div>
        <div className="caps ep-cap">Base states · lit between effects</div>
        <div className="e1-bases">
          {BASE.map(([b, l, id]) => {
            const p = presetOf(id);
            return (
              <div key={b} className="e1-base" style={{ '--led': p?.color ?? 'var(--raised)' } as CSSProperties}>
                <span className="e1-swatch" />
                <b>{l}</b>
                <span className="muted">{p ? p.name : 'Leave as is'}</span>
                <div className="e1-base-btns"><button className="btn">Change</button><button className="btn" disabled={!p}>Try</button></div>
              </div>
            );
          })}
        </div>
        <div className="caps ep-cap">Presets on the controller · tap to try 3 s</div>
        <div className="e1-presets">
          <span className="e1-psub">Yours</span>
          {mine.map(p => <button key={p.id} className="e1-preset"><Dot color={p.color} size={12} />{p.name}</button>)}
          {itdarts.map(s => <Fragment key={s.id}><span className="e1-psub">{s.title}</span>{s.items.map(p => <button key={p.id} className="e1-preset"><Dot color={p.color} size={12} />{p.name.replace(/^ITD /, '')}</button>)}</Fragment>)}
        </div>
      </>
    );
  }
  return <>{body}</>;
}

/** The pieces of E5; round 2 uses them too. */
function useE5(c: Ctx) {
  const d = useDraft(c.open);
  const [chipOpen, setChipOpen] = useState<number | null>(0);
  const ruleRow = (r: Rule) => (
    <div key={r.id} className={`e5-row ${r.enabled ? '' : 'off'}`}>
      <button className="e5-hit" onClick={() => c.edit(r.id)}>
        <Dot color={ledColor(r)} size={12} />
        <span className="grow"><b>{title(r)}</b><span className="muted">{r.name ? when(r) : soundText(r) ?? 'No sound'}</span></span>
        {c.wide && r.name && <span className="muted e5-val">{soundText(r) ? `♪ ${soundText(r)}` : 'No sound'}</span>}
      </button>
      <Switch on={r.enabled} label={`${title(r)} on`} onChange={() => c.toggle(r.id)} />
      <Chev />
    </div>
  );
  const playback = (
    <>
      <div className="e5-list">
        {([['sounds', 'Sounds', 'Rule sounds, on the laptop only', Icon.sound], ['caller', 'Caller', 'The referee in X01', Icon.caller], ['leds', 'LEDs', 'Off turns the lights off', Icon.bulb]] as const).map(([k, l, info, ic]) => (
          <div key={k} className="e5-row"><span className="e5-ic">{ic(18)}</span><span className="grow"><b>{l}</b><span className="muted">{info}</span></span><Switch on={c.set[k]} label={l} onChange={v => c.put({ [k]: v })} /></div>
        ))}
      </div>
      <div className="e5-list">
        <label className="e5-row col"><span className="option-row"><b>Effects volume</b><span className="muted">{c.set.volume}%</span></span><input type="range" className="ep-range" min={0} max={100} step={5} value={c.set.volume} onChange={e => c.put({ volume: Number(e.target.value) })} /></label>
        <label className="e5-row col"><span className="option-row"><b>Caller volume</b><span className="muted">{c.set.callerVolume}%</span></span><input type="range" className="ep-range" min={0} max={100} step={5} value={c.set.callerVolume} onChange={e => c.put({ callerVolume: Number(e.target.value) })} /></label>
      </div>
    </>
  );
  const voices = (
    <>
      <span className="e5-cap">Caller voice</span>
      <div className="e5-list">{VOICES.map(v => <button key={v} className="e5-row" onClick={() => c.put({ callerVoice: v })}><Play label={`${v} sample`} small /><span className="grow"><b>{v[0].toUpperCase() + v.slice(1)}</b></span>{c.set.callerVoice === v && <span className="e5-check">{Icon.check(18)}</span>}</button>)}</div>
    </>
  );
  const editor = (
    <div className="e5-page">
      <div className="e5-nav"><button className="e5-backlink" onClick={() => c.go('rules')}>{Icon.back(18)}{FX_GROUPS.find(([id]) => id === groupOf(c.open))?.[1]}</button><span className="spacer" /><button className="btn primary e5-save">Save</button></div>
      <h2 className="e5-title">{d.r.name || 'Rule'}<span className="e5-badge">Built-in</span></h2>
      <div className="e5-list">
        <label className="e5-row"><span className="e5-lab">Name</span><input className="e5-input" value={d.r.name} onChange={e => d.set({ name: e.target.value })} /></label>
        <div className="e5-row"><span className="grow"><b>On</b></span><Switch on={d.r.enabled} label="Rule on" onChange={enabled => d.set({ enabled })} /></div>
      </div>
      <span className="e5-cap">When any of these happens</span>
      <div className="e5-list">
        {d.r.triggers.map((t, i) => (
          <div key={i} className="e5-acc">
            <button className="e5-row" onClick={() => setChipOpen(chipOpen === i ? null : i)}><span className="grow"><b>{triggerLabel(t)}</b><span className="muted">{t.kind === 'combo' ? 'Combination' : t.kind === 'total' ? 'Visit total' : t.kind}</span></span><span className={`ep-chev ${chipOpen === i ? 'down' : ''}`}>{Icon.right(18)}</span></button>
            {chipOpen === i && <div className="e5-params"><Params t={t} /></div>}
          </div>
        ))}
        <button className="e5-row e5-link">{Icon.plus(18)}Add trigger</button>
      </div>
      <span className="e5-cap">Then play <i>one at random</i></span>
      <div className="e5-list">
        {d.r.sounds.map(id => { const s = soundOf(id)!; return <div key={id} className="e5-row"><Play label={s.name} small /><span className="grow"><b>{s.name}</b></span><span className="muted">{secs(s)}</span><button className="icon-btn ep-ghost" aria-label="Remove">{Icon.close(16)}</button></div>; })}
        <button className="e5-row e5-link">{Icon.plus(18)}Add a variant from the library</button>
      </div>
      <span className="e5-cap">And light</span>
      <div className="e5-list">
        {d.r.led ? <>
          <button className="e5-row"><Dot color={presetOf(d.r.led.preset)?.color} size={14} /><span className="grow"><b>{presetName(d.r.led.preset)}</b></span><span className="muted">Change</span><Chev /></button>
          <div className="e5-row"><span className="grow"><b>For</b></span><Stepper label="seconds" unit=" s" value={d.r.led.seconds} min={0.1} max={60} step={0.1} onChange={seconds => d.set({ led: { ...d.r.led!, seconds } })} /></div>
        </> : <button className="e5-row e5-link">{Icon.plus(18)}Light the LEDs</button>}
      </div>
      <div className="e5-list">
        <button className="e5-row e5-link">{Icon.play(16)}Test whole rule</button>
        <button className="e5-row e5-link">{Icon.reset(16)}Reset to default</button>
      </div>
      <TestNote />
    </div>
  );
  const soundsPage = (
    <div className="e5-page">
      <h2 className="e5-title">Sounds</h2>
      <SearchField value="" onChange={() => undefined} placeholder="Search sounds" />
      <div className="e5-list"><label className="e5-row e5-link">{Icon.plus(18)}Upload a sound<span className="spacer" /><span className="muted">mp3, wav, ogg · 2 MB · 10 s</span></label></div>
      {fileSections(FILES).slice(0, 3).map(s => (
        <div key={s.id}><span className="e5-cap">{s.title}</span><div className="e5-list">{s.items.slice(0, 6).map(x => (
          <div key={x.id} className="e5-row"><Play label={x.name} small /><span className="grow"><b>{x.name}</b><span className="muted">{secs(x)} · {used(x)}</span></span>{c.wide && <span className="e5-vol"><Vol value={x.volume} label={`${x.name} volume`} /></span>}<span className="muted e5-val">{x.volume}%</span><Chev /></div>
        ))}</div></div>
      ))}
      <span className="e5-cap">Built-in</span>
      <div className="e5-list">{FX_GROUPS.slice(0, 4).map(([id, t]) => <button key={id} className="e5-row"><span className="grow"><b>{t}</b></span><span className="muted">{BUILTIN.filter(s => s.group === id).length} sounds</span><Chev /></button>)}</div>
    </div>
  );
  const { mine, itdarts } = presetSections(PRESETS);
  const ledsPage = (
    <div className="e5-page">
      <h2 className="e5-title">LEDs</h2>
      <span className="e5-cap">Controller</span>
      <div className="e5-list">
        <div className="e5-row"><span className="grow"><b>Status</b></span><span className="e5-val"><span className="dot green" /> Connected</span></div>
        <button className="e5-row"><span className="grow"><b>Address</b></span><span className="muted e5-val">localhost:3390</span><Chev /></button>
        <div className="e5-row"><span className="grow"><b>Controller</b></span><span className="muted e5-val">Fake WLED · 0.15</span></div>
      </div>
      <span className="e5-cap">Base states · lit between effects</span>
      <div className="e5-list">{BASE.map(([b, l, id]) => <button key={b} className="e5-row"><span className="grow"><b>{l}</b></span><span className="muted e5-val"><Dot color={presetOf(id)?.color} size={10} /> {id === null ? 'Leave as is' : presetName(id)}</span><Chev /></button>)}</div>
      <span className="e5-cap">Your presets · tap to try</span>
      <div className="e5-list">{mine.map(p => <button key={p.id} className="e5-row"><Dot color={p.color} size={14} /><span className="grow"><b>{p.name}</b></span><span className="muted">#{p.id}</span></button>)}</div>
      <span className="e5-cap">ITDarts presets</span>
      <div className="e5-list">{itdarts.map(s => <button key={s.id} className="e5-row"><span className="grow"><b>{s.title}</b></span><span className="e5-dots">{s.items.slice(0, 6).map(p => <Dot key={p.id} color={p.color} size={12} />)}</span><span className="muted">{s.items.length}</span><Chev /></button>)}</div>
    </div>
  );

  return { ruleRow, playback, voices, editor, soundsPage, ledsPage };
}

// ---------- E1 · Control room ----------

function E1({ c }: { c: Ctx }) {
  const tab = c.screen === 'editor' || c.screen === 'playback' ? 'rules' : c.screen;
  const live = <LiveKeys c={c} />;
  const tabs = (
    <nav className="e1-tabs" aria-label="Effects sections">
      {([['rules', 'Rules', c.rules.length], ['sounds', 'Sounds', FILES.length], ['leds', 'LEDs', PRESETS.length]] as const).map(([t, l, n]) => (
        <button key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => c.go(t)}>{l}<span>{n}</span></button>
      ))}
    </nav>
  );
  const body = <E1Body c={c} tab={tab} />;
  const d = useDraft(c.open);
  const editor = c.screen === 'editor' && (
    <Over kind={c.wide ? 'e1-drawer' : 'ep-full'} onClose={() => c.go('rules')} label="Edit rule">
      <header className="e1-dhead"><button className="icon-btn" aria-label="Close" onClick={() => c.go('rules')}>{Icon.close(20)}</button><b>Built-in rule</b><button className="btn primary">Save</button></header>
      <div className="e1-dbody">
        <div className="fx-name"><input className="field" aria-label="Rule name" value={d.r.name} onChange={e => d.set({ name: e.target.value })} /><Switch on={d.r.enabled} label="Rule on" onChange={enabled => d.set({ enabled })} /></div>
        <div className="caps ep-cap">When any of these happens</div>
        <TriggerChips d={d} />
        <SelectedParams d={d} />
        <div className="caps ep-cap">Then play <span className="ep-cap-note">one sound at random</span></div>
        <SoundVariants d={d} />
        <div className="caps ep-cap">And light</div>
        <LedPick d={d} />
      </div>
      <footer className="e1-dfoot"><button className="btn">{Icon.reset(16)}Reset to default</button><span className="spacer" /><button className="btn">{Icon.play(16)}Test whole rule</button></footer>
    </Over>
  );
  const mixer = c.screen === 'playback' && (
    <Over kind={c.wide ? 'e1-pop' : 'ep-sheet'} onClose={() => c.go('rules')} label="Playback">
      <b className="ep-over-title">Playback</b>
      <label className="e1-slider"><span>Effects volume <b>{c.set.volume}%</b></span><input type="range" className="ep-range" min={0} max={100} step={5} value={c.set.volume} onChange={e => c.put({ volume: Number(e.target.value) })} /></label>
      <label className="e1-slider"><span>Caller volume <b>{c.set.callerVolume}%</b></span><input type="range" className="ep-range" min={0} max={100} step={5} value={c.set.callerVolume} onChange={e => c.put({ callerVolume: Number(e.target.value) })} /></label>
      <div className="caps ep-cap">Caller voice</div>
      <div className="chip-row">{VOICES.map(v => <button key={v} className={`fx-chip e1-voice ${c.set.callerVoice === v ? 'on' : ''}`} onClick={() => c.put({ callerVoice: v })}>{v[0].toUpperCase() + v.slice(1)}</button>)}</div>
      <div className="chip-row">{['180', 'You require 40', 'Game shot'].map(x => <button key={x} className="fx-chip play">{Icon.play(14)} {x}</button>)}</div>
      <span className="muted ep-note">Overall loudness is set in Windows.</span>
    </Over>
  );
  return (
    <>
      <div className="ep-scroll e1">
        <header className="e1-head">
          <button className="icon-btn ep-ghost" aria-label="Back to ITDarts">{Icon.back(22)}</button>
          <h1>Effects</h1>
          {c.wide ? <>{tabs}{live}</> : live}
        </header>
        {!c.wide && tabs}
        <main className="e1-body">{body}</main>
        {!c.wide && tab === 'rules' && <div className="ep-bottom"><button className="btn primary block">{Icon.plus()}New rule</button></div>}
      </div>
      {editor}
      {mixer}
    </>
  );
}

// ---------- E2 · Pads ----------

function E2({ c }: { c: Ctx }) {
  const [hit, setHit] = useState<string | null>(null);
  const flash = (id: string) => { setHit(id); setTimeout(() => setHit(h => (h === id ? null : h)), 420); };
  const tabs = (
    <SegmentedControl label="Effects sections" value={c.screen === 'editor' ? 'rules' : c.screen} onChange={c.go}
      options={[{ value: 'rules' as Screen, label: 'Pads' }, { value: 'sounds' as Screen, label: 'Sounds' }, { value: 'leds' as Screen, label: 'Lights' }, { value: 'playback' as Screen, label: 'Mixer' }]} />
  );
  const tab = c.screen === 'editor' ? 'rules' : c.screen;
  let body: ReactNode;
  if (tab === 'rules') {
    body = grouped(c.rules).map(g => (
      <section key={g.id} className="e2-group">
        <div className="e2-group-head"><b>{g.title}</b><span className="muted">{g.rules.length} pads</span></div>
        <div className="e2-pads">
          {g.rules.map(r => (
            <div key={r.id} className={`e2-pad ${r.enabled ? '' : 'off'} ${hit === r.id ? 'hit' : ''}`} style={{ '--pad': ledColor(r) ?? '#8E8E94' } as CSSProperties}>
              <button className="e2-hit" aria-label={`Play ${title(r)}`} onClick={() => flash(r.id)}>
                <span className="e2-when">{r.name ? when(r) : ''}</span>
                <b>{title(r)}</b>
                <span className="e2-what">{soundText(r) ? <>♪ {soundText(r)}</> : <i>No sound</i>}</span>
              </button>
              <button className="e2-edit" aria-label={`Edit ${title(r)}`} onClick={() => c.edit(r.id)}>✎</button>
              <span className="e2-led" aria-hidden />
            </div>
          ))}
          <button className="e2-pad e2-new">{Icon.plus(26)}<span>New pad</span></button>
        </div>
      </section>
    ));
  } else if (tab === 'sounds') {
    const pad = (s: Sound) => (
      <div key={s.id} className={`e2-spad ${hit === s.id ? 'hit' : ''}`}>
        <button className="e2-hit" aria-label={`Play ${s.name}`} onClick={() => flash(s.id)}>
          <span className="e2-wave">{wave(s.name).map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</span>
          <b>{s.name}</b>
          <span className="muted">{s.builtin ? 'Built-in' : secs(s)} · {used(s)}</span>
        </button>
        <span className="e2-svol"><i style={{ width: `${s.volume / 2}%` }} /></span>
        {!s.builtin && <More label={s.name} />}
      </div>
    );
    body = (
      <>
        <section className="e2-group">
          <div className="e2-group-head"><b>Your sounds</b><span className="muted">{FILES.length}</span><span className="spacer" /><SearchField value="" onChange={() => undefined} placeholder="Search sounds" /></div>
          <div className="e2-spads"><label className="e2-spad e2-new">{Icon.plus(26)}<span>Upload</span><span className="muted">mp3 · wav · ogg, 10 s</span></label>{FILES.slice(0, 11).map(pad)}</div>
        </section>
        <section className="e2-group">
          <div className="e2-group-head"><b>Built-in</b><span className="muted">{BUILTIN.length}</span></div>
          <div className="e2-spads">{BUILTIN.slice(0, 6).map(pad)}</div>
        </section>
      </>
    );
  } else if (tab === 'leds') {
    const { mine, itdarts } = presetSections(PRESETS);
    body = (
      <>
        <section className="e2-group">
          <div className="e2-group-head"><b>Scenes</b><span className="muted">lit between effects</span><span className="spacer" /><span className="e2-conn"><span className="dot green" />WLED · localhost:3390</span></div>
          <div className="e2-scenes">
            {BASE.map(([b, l, id]) => { const p = presetOf(id); return (
              <button key={b} className={`e2-scene ${p ? '' : 'none'}`} style={{ '--pad': p?.color ?? 'transparent' } as CSSProperties}>
                <b>{l}</b><span>{p ? p.name : 'Leave as is'}</span>
              </button>
            ); })}
          </div>
        </section>
        <section className="e2-group">
          <div className="e2-group-head"><b>Presets</b><span className="muted">tap to light for 3 s</span></div>
          <div className="e2-swatches">
            {[...mine, ...itdarts.flatMap(s => s.items)].map(p => (
              <button key={p.id} className="e2-swatch"><span style={{ background: p.color ?? 'transparent' }} className={p.color ? '' : 'none'} /><b>{p.name.replace(/^ITD /, '')}</b></button>
            ))}
          </div>
        </section>
      </>
    );
  } else {
    const strip = (k: 'sounds' | 'caller' | 'leds', label: string, icon: ReactNode, fader?: ['volume' | 'callerVolume', string]) => (
      <div className={`e2-strip ${c.set[k] ? 'on' : ''}`}>
        <span className="caps">{label}</span>
        {fader ? (
          <div className="e2-fader">
            <b>{c.set[fader[0]]}</b>
            <input type="range" min={0} max={100} step={5} aria-label={fader[1]} value={c.set[fader[0]]} onChange={e => c.put({ [fader[0]]: Number(e.target.value) })} />
          </div>
        ) : <div className="e2-fader none"><span className="muted">On or off,<br />no level</span></div>}
        <button className="e2-key" aria-pressed={c.set[k]} onClick={() => c.put({ [k]: !c.set[k] })}>{icon}{c.set[k] ? 'On' : 'Off'}</button>
      </div>
    );
    body = (
      <div className="e2-mixer">
        {strip('sounds', 'Effects', Icon.sound(22), ['volume', 'Effects volume'])}
        {strip('caller', 'Caller', Icon.caller(22), ['callerVolume', 'Caller volume'])}
        {strip('leds', 'LEDs', Icon.bulb(22))}
        <div className="e2-voices">
          <span className="caps">Caller voice</span>
          {VOICES.map(v => <button key={v} className={`e2-voice ${c.set.callerVoice === v ? 'on' : ''}`} onClick={() => c.put({ callerVoice: v })}><span className="grow">{v[0].toUpperCase() + v.slice(1)}</span>{Icon.play(14)}</button>)}
        </div>
      </div>
    );
  }
  const d = useDraft(c.open);
  const editor = c.screen === 'editor' && (
    <Over kind={c.wide ? 'e2-dialog' : 'ep-full'} onClose={() => c.go('rules')} label="Edit pad">
      <div className="e2-ed">
        <aside className="e2-ed-pad" style={{ '--pad': presetOf(d.r.led?.preset)?.color ?? '#8E8E94' } as CSSProperties}>
          <div className={`e2-pad e2-big ${d.r.enabled ? '' : 'off'} ${hit === 'ed' ? 'hit' : ''}`}>
            <button className="e2-hit" onClick={() => flash('ed')}><span className="e2-when">{when(d.r)}</span><b>{d.r.name || when(d.r)}</b><span className="e2-what">▶ tap to test</span></button>
            <span className="e2-led" />
          </div>
          <div className="option-row"><span>Pad on</span><Switch on={d.r.enabled} label="Rule on" onChange={enabled => d.set({ enabled })} /></div>
          <input className="field" aria-label="Rule name" value={d.r.name} onChange={e => d.set({ name: e.target.value })} />
        </aside>
        <div className="e2-ed-main">
          <header className="e2-ed-head"><b>Built-in pad</b><span className="spacer" /><button className="btn ghost" onClick={() => c.go('rules')}>Cancel</button><button className="btn primary">Save</button></header>
          <div className="caps ep-cap">Fires on</div>
          <TriggerChips d={d} />
          <SelectedParams d={d} />
          <div className="caps ep-cap">Sound <span className="ep-cap-note">one at random</span></div>
          <SoundVariants d={d} />
          <div className="caps ep-cap">Light</div>
          <LedPick d={d} />
          <button className="btn ep-reset">{Icon.reset(16)}Reset to default</button>
        </div>
      </div>
    </Over>
  );
  return (
    <>
      <div className="ep-scroll e2">
        <header className="e2-head">
          <button className="icon-btn ep-ghost" aria-label="Back to ITDarts">{Icon.back(22)}</button>
          <h1>Effects</h1>
          {c.wide && <div className="e2-tabs">{tabs}</div>}
          <span className="fx-status"><span className={`dot ${c.set.sounds && c.set.leds ? 'green' : 'amber'}`} />{c.set.sounds && c.set.leds ? 'Sounds · LEDs on' : 'Something is off'}</span>
        </header>
        {!c.wide && <div className="e2-tabs">{tabs}</div>}
        <main className="e2-body">{body}</main>
      </div>
      {editor}
    </>
  );
}

// ---------- E3 · Match timeline ----------

function E3({ c }: { c: Ctx }) {
  const tab = c.screen === 'editor' ? 'rules' : c.screen;
  const tabs = (
    <nav className="e3-tabs" aria-label="Effects sections">
      {([['rules', 'Rules'], ['sounds', 'Sounds'], ['leds', 'LEDs'], ['playback', 'Playback']] as const).map(([t, l]) => <button key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => c.go(t)}>{l}</button>)}
    </nav>
  );
  const card = (r: Rule) => (
    <button key={r.id} className={`e3-card ${r.enabled ? '' : 'off'}`} style={{ '--led': ledColor(r) ?? 'var(--faint)' } as CSSProperties} onClick={() => c.edit(r.id)}>
      <b>{title(r)}</b>
      {r.name && <span className="muted">{when(r)}</span>}
      <span className="e3-what">{soundText(r) ? <>♪ {soundText(r)}</> : <i>No sound</i>}{r.led && <> · {r.led.seconds} s</>}</span>
    </button>
  );
  let body: ReactNode;
  if (tab === 'rules') {
    const gs = grouped(c.rules);
    body = c.wide ? (
      <div className="e3-lanes" style={{ gridTemplateColumns: `repeat(${gs.length}, minmax(0, 1fr))` }}>
        {gs.map((g, i) => (
          <section key={g.id} className="e3-lane">
            <div className="e3-node"><span className="e3-dot">{i + 1}</span><b>{g.title}</b><span className="muted">{LANE_INFO[g.id]}</span></div>
            {g.rules.map(card)}
            <button className="e3-add">+ Add</button>
          </section>
        ))}
      </div>
    ) : (
      <div className="e3-vline">
        {gs.map((g, i) => (
          <section key={g.id} className="e3-vlane">
            <div className="e3-node"><span className="e3-dot">{i + 1}</span><b>{g.title}</b><span className="muted">{LANE_INFO[g.id]}</span></div>
            <div className="e3-vcards">{g.rules.map(card)}</div>
          </section>
        ))}
      </div>
    );
  } else if (tab === 'sounds') {
    const row = (s: Sound) => (
      <div key={s.id} className="e3-srow"><Play label={s.name} small /><span className="grow"><b>{s.name}</b><span className="muted">{s.builtin ? s.builtin.info : `${secs(s)} · ${used(s)}`}</span></span><span className="muted">{s.volume}%</span>{!s.builtin && <More label={s.name} />}</div>
    );
    body = (
      <>
        <div className="e3-tool"><SearchField value="" onChange={() => undefined} placeholder="Search sounds" /><button className="btn primary">{Icon.plus()}Upload a sound</button></div>
        <div className="e3-cols">
          <section className="e3-col"><div className="e3-col-head"><b>Your sounds</b><span className="muted">{FILES.length} files</span></div>
            {fileSections(FILES).slice(0, 3).map(s => <div key={s.id} className="e3-sgroup"><span className="caps">{s.title}</span>{s.items.slice(0, 6).map(row)}</div>)}
          </section>
          <section className="e3-col"><div className="e3-col-head"><b>Built-in</b><span className="muted">{BUILTIN.length} sounds</span></div>
            {FX_GROUPS.slice(0, 3).map(([id, t]) => <div key={id} className="e3-sgroup"><span className="caps">{t}</span>{BUILTIN.filter(s => s.group === id).slice(0, 4).map(row)}</div>)}
          </section>
        </div>
      </>
    );
  } else if (tab === 'leds') {
    const { mine, itdarts } = presetSections(PRESETS);
    body = (
      <>
        <div className="e1-conn"><span className="dot green" /><b>Connected</b><span className="muted">localhost:3390 · WLED 0.15 · 33 presets</span><button className="btn">Change</button></div>
        <div className="caps ep-cap">What the board shows between effects</div>
        <div className="e3-states">
          {BASE.map(([b, l, id], i) => { const p = presetOf(id); return (
            <div key={b} className="e3-state">
              {i > 0 && <span className="e3-arrow" aria-hidden>→</span>}
              <span className={`e3-sw ${p ? '' : 'none'}`} style={{ background: p?.color ?? undefined }} />
              <b>{l}</b><span className="muted">{p ? p.name : 'Leave as is'}</span>
              <div className="chip-row"><button className="btn">Change</button>{p && <button className="btn">Try</button>}</div>
            </div>
          ); })}
        </div>
        <div className="caps ep-cap">Palette on the controller · tap to try</div>
        <div className="e3-palette">
          {[{ id: 'mine', title: 'Yours', items: mine }, ...itdarts].map(s => (
            <div key={s.id} className="e3-pgroup"><span className="caps">{s.title}</span><div className="e3-pchips">{s.items.map(p => <button key={p.id} title={p.name} className={`e3-pchip ${p.color ? '' : 'none'}`} style={{ background: p.color ?? undefined }}><span>{p.name.replace(/^ITD /, '')}</span></button>)}</div></div>
          ))}
        </div>
      </>
    );
  } else {
    const big = (k: 'sounds' | 'caller' | 'leds', l: string, info: string, icon: ReactNode) => (
      <button className={`e3-big ${c.set[k] ? 'on' : ''}`} aria-pressed={c.set[k]} onClick={() => c.put({ [k]: !c.set[k] })}>
        <span className="e3-big-ic">{icon}</span><b>{l}</b><span>{info}</span><span className="e3-big-state">{c.set[k] ? 'On' : 'Off'}</span>
      </button>
    );
    body = (
      <>
        <div className="e3-bigs">
          {big('sounds', 'Sounds', 'Rule sounds on the laptop', Icon.sound(26))}
          {big('caller', 'Caller', 'The referee in X01', Icon.caller(26))}
          {big('leds', 'LEDs', 'Off turns the lights off', Icon.bulb(26))}
        </div>
        <div className="e3-vols">
          <label className="e1-slider"><span>Effects volume <b>{c.set.volume}%</b></span><input type="range" className="ep-range" min={0} max={100} step={5} value={c.set.volume} onChange={e => c.put({ volume: Number(e.target.value) })} /></label>
          <label className="e1-slider"><span>Caller volume <b>{c.set.callerVolume}%</b></span><input type="range" className="ep-range" min={0} max={100} step={5} value={c.set.callerVolume} onChange={e => c.put({ callerVolume: Number(e.target.value) })} /></label>
        </div>
        <div className="caps ep-cap">Caller voice · tap ▶ for a sample</div>
        <div className="e3-voices">{VOICES.map(v => <button key={v} className={`e3-voice ${c.set.callerVoice === v ? 'on' : ''}`} onClick={() => c.put({ callerVoice: v })}><b>{v[0].toUpperCase() + v.slice(1)}</b><span>{Icon.play(14)} 180</span></button>)}</div>
      </>
    );
  }
  // The editor reads as one sentence; the token in focus shows its settings under it.
  const d = useDraft(c.open);
  const [focus, setFocus] = useState<'t' | 's' | 'l'>('t');
  const led = d.r.led;
  const editor = c.screen === 'editor' && (
    <Over kind="ep-full" onClose={() => c.go('rules')} label="Edit rule">
      <div className="e3-ed">
        <header className="fx-editor-head"><button className="btn ghost" onClick={() => c.go('rules')}>Cancel</button><b>Built-in rule</b><button className="btn primary">Save</button></header>
        <div className="fx-name"><input className="field" aria-label="Rule name" value={d.r.name} onChange={e => d.set({ name: e.target.value })} /><Switch on={d.r.enabled} label="Rule on" onChange={enabled => d.set({ enabled })} /></div>
        <p className="e3-sentence">
          <span className="e3-w">When</span>
          {d.r.triggers.map((t, i) => <span key={i}>{i > 0 && <span className="e3-w">or</span>}<button className={`e3-tok ${focus === 't' && d.chip === i ? 'on' : ''}`} onClick={() => { setFocus('t'); d.setChip(i); }}>{triggerLabel(t)}</button></span>)}
          <button className="e3-tok add">+</button>
          <span className="e3-w">play</span>
          {d.r.sounds.map(id => <button key={id} className={`e3-tok snd ${focus === 's' ? 'on' : ''}`} onClick={() => setFocus('s')}>♪ {soundOf(id)?.name}</button>)}
          <span className="e3-w">and light</span>
          {led ? <><button className={`e3-tok led ${focus === 'l' ? 'on' : ''}`} onClick={() => setFocus('l')}><Dot color={presetOf(led.preset)?.color} size={16} />{presetName(led.preset)}</button><span className="e3-w">for</span><button className={`e3-tok ${focus === 'l' ? 'on' : ''}`} onClick={() => setFocus('l')}>{led.seconds} s</button></> : <button className="e3-tok add">no LEDs</button>}
        </p>
        <div className="e3-panel">
          {focus === 't' && <><span className="caps">{d.r.triggers[d.chip] ? triggerLabel(d.r.triggers[d.chip]) : 'Trigger'}</span><Params key={d.chip} t={d.r.triggers[d.chip]} /></>}
          {focus === 's' && <><span className="caps">Sound · one at random</span><SoundVariants d={d} /></>}
          {focus === 'l' && <><span className="caps">LEDs</span><LedPick d={d} /></>}
        </div>
        <div className="fx-actions"><button className="btn">{Icon.reset(16)}Reset to default</button><span className="spacer" /><button className="btn">{Icon.play(16)}Test whole rule</button></div>
        <TestNote />
      </div>
    </Over>
  );
  return (
    <>
      <div className="ep-scroll e3">
        <header className="e3-head">
          <button className="icon-btn ep-ghost" aria-label="Back to ITDarts">{Icon.back(22)}</button>
          <h1>Effects</h1>
          {c.wide && tabs}
          <span className="spacer" />
          {c.wide && tab === 'rules' && <SearchField value="" onChange={() => undefined} placeholder="Search rules" />}
        </header>
        {!c.wide && tabs}
        <main className="e3-body">{body}</main>
      </div>
      {editor}
    </>
  );
}

// ---------- E4 · Workbench ----------

function E4({ c }: { c: Ctx }) {
  const lib = c.screen === 'leds' ? 'leds' : 'sounds';
  const open = c.screen === 'editor' ? c.open.id : null;
  const d = useDraft(c.open);
  const gs = grouped(c.rules);
  // The rule opens in place: bring it into view.
  useEffect(() => { document.querySelector('.e4-rule.open')?.scrollIntoView({ block: 'nearest' }); }, [open]);
  const library = (
    <div className="e4-lib">
      <div className="e4-lib-head">
        <SegmentedControl label="Library" value={lib} onChange={v => c.go(v === 'leds' ? 'leds' : c.screen === 'editor' ? 'editor' : 'sounds')} options={[{ value: 'sounds', label: `Sounds ${SOUNDS.length}` }, { value: 'leds', label: `LEDs ${PRESETS.length}` }]} />
        {open ? <span className="e4-target">Adding to <b>{title(c.open)}</b></span> : <span className="muted e4-target">Open a rule to add from here</span>}
      </div>
      {lib === 'sounds' ? (
        <>
          <SearchField value="" onChange={() => undefined} placeholder="Search sounds" />
          <label className="e4-upload">{Icon.plus(18)}Upload a sound<span className="muted">mp3, wav, ogg · 10 s</span></label>
          <span className="caps ep-cap">Your sounds</span>
          {FILES.slice(0, 9).map(s => (
            <div key={s.id} className="e4-item"><Play label={s.name} small /><span className="grow"><b>{s.name}</b><span className="muted">{secs(s)} · {used(s)}</span></span>{open ? <button className="e4-plus" aria-label={`Add ${s.name}`}>{Icon.plus(16)}</button> : <More label={s.name} />}</div>
          ))}
          <button className="e1-group-head shut"><span className="caps">Built-in</span><span className="muted">{BUILTIN.length} {Icon.down(16)}</span></button>
        </>
      ) : (
        <>
          <div className="e4-conn"><span className="dot green" />Connected · localhost:3390<button className="btn">Change</button></div>
          <span className="caps ep-cap">Base states</span>
          {BASE.map(([b, l, id]) => <button key={b} className="e4-item base"><Dot color={presetOf(id)?.color} size={12} /><span className="grow"><b>{l}</b><span className="muted">{id === null ? 'Leave as is' : presetName(id)}</span></span><Chev /></button>)}
          <span className="caps ep-cap">Presets</span>
          {PRESETS.slice(0, 14).map(p => <div key={p.id} className="e4-item"><Dot color={p.color} size={14} /><span className="grow"><b>{p.name}</b></span><button className="btn e4-try">Try</button>{open && <button className="e4-plus" aria-label={`Use ${p.name}`}>{Icon.plus(16)}</button>}</div>)}
        </>
      )}
    </div>
  );
  const expanded = (
    <div className="e4-open">
      <div className="fx-name"><input className="field" aria-label="Rule name" value={d.r.name} onChange={e => d.set({ name: e.target.value })} /><Switch on={d.r.enabled} label="Rule on" onChange={enabled => d.set({ enabled })} /></div>
      <div className="e4-cols">
        <div className="e4-when"><span className="fx-tag">WHEN</span><TriggerChips d={d} /><SelectedParams d={d} /></div>
        <div className="e4-then"><span className="fx-tag accent">THEN</span><SoundVariants d={d} /><LedPick d={d} /></div>
      </div>
      <div className="fx-actions"><button className="btn">{Icon.reset(16)}Reset</button><button className="btn">{Icon.play(16)}Test</button><span className="spacer" /><button className="btn ghost" onClick={() => c.go('rules')}>Cancel</button><button className="btn primary">Save</button></div>
    </div>
  );
  const list = gs.map(g => (
    <section key={g.id} id={`e4-${g.id}`} className="e4-group">
      <div className="e1-group-head"><span className="caps">{g.title}</span><span className="muted">{g.rules.length}</span></div>
      {g.rules.map(r => (
        <div key={r.id} className={`e4-rule ${r.enabled ? '' : 'off'} ${open === r.id ? 'open' : ''}`}>
          <div className="e4-row">
            <button className="e4-main" onClick={() => (open === r.id ? c.go('rules') : c.edit(r.id))}>
              <Dot color={ledColor(r)} size={10} />
              <span className="grow"><b>{title(r)}</b><span className="muted">{[r.name && when(r), soundText(r) && `♪ ${soundText(r)}`].filter(Boolean).join('  ·  ')}</span></span>
              <span className="ep-chev down">{Icon.down(18)}</span>
            </button>
            <Switch on={r.enabled} label={`${title(r)} on`} onChange={() => c.toggle(r.id)} />
          </div>
          {open === r.id && expanded}
        </div>
      ))}
    </section>
  ));
  const pill = <button className="fx-status" onClick={() => c.go('playback')}><span className={`dot ${c.set.sounds && c.set.leds ? 'green' : 'amber'}`} />Sounds · Caller · LEDs</button>;
  const playback = c.screen === 'playback' && (
    <Over kind={c.wide ? 'e4-pop' : 'ep-sheet'} onClose={() => c.go('rules')} label="Playback">
      <b className="ep-over-title">Playback</b>
      {(['sounds', 'caller', 'leds'] as const).map(k => <div key={k} className="fx-setting"><span className="grow"><b>{k === 'leds' ? 'LEDs' : k[0].toUpperCase() + k.slice(1)}</b></span><Switch on={c.set[k]} label={k} onChange={v => c.put({ [k]: v })} /></div>)}
      <label className="e1-slider"><span>Effects volume <b>{c.set.volume}%</b></span><input type="range" className="ep-range" min={0} max={100} value={c.set.volume} onChange={e => c.put({ volume: Number(e.target.value) })} /></label>
      <label className="e1-slider"><span>Caller volume <b>{c.set.callerVolume}%</b></span><input type="range" className="ep-range" min={0} max={100} value={c.set.callerVolume} onChange={e => c.put({ callerVolume: Number(e.target.value) })} /></label>
      <div className="chip-row">{VOICES.map(v => <button key={v} className={`fx-chip e1-voice ${c.set.callerVoice === v ? 'on' : ''}`} onClick={() => c.put({ callerVoice: v })}>{v[0].toUpperCase() + v.slice(1)}</button>)}</div>
    </Over>
  );
  if (c.wide) {
    return (
      <>
        <div className="ep-scroll e4">
          <nav className="e4-side" aria-label="Rule groups">
            <button className="btn ghost e4-back">{Icon.back(20)}Back to ITDarts</button>
            <h1>Effects</h1>
            <SearchField value="" onChange={() => undefined} placeholder="Search" />
            {gs.map(g => <a key={g.id} href={`#e4-${g.id}`} className="e4-idx"><span className="grow">{g.title}</span><span className="muted">{g.rules.length}</span></a>)}
            <button className="btn primary e4-new">{Icon.plus()}New rule</button>
            <span className="spacer" />
            {pill}
          </nav>
          <main className="e4-center">{list}</main>
          {library}
        </div>
        {playback}
      </>
    );
  }
  const sheet = (c.screen === 'sounds' || c.screen === 'leds') && <Over kind="ep-sheet tall" onClose={() => c.go('rules')} label="Library">{library}</Over>;
  return (
    <>
      <div className="ep-scroll e4">
        <header className="e1-head"><button className="icon-btn ep-ghost" aria-label="Back">{Icon.back(22)}</button><h1>Effects</h1>{pill}</header>
        <div className="e4-chips">{gs.map(g => <a key={g.id} href={`#e4-${g.id}`} className="fx-chip e4-gchip">{g.title} <span className="muted">{g.rules.length}</span></a>)}</div>
        <main className="e4-center">{list}</main>
        <div className="ep-bottom e4-bar"><button className="btn" onClick={() => c.go('sounds')}>{Icon.sound(18)}Library</button><button className="btn primary">{Icon.plus()}New rule</button></div>
      </div>
      {sheet}
      {playback}
    </>
  );
}

// ---------- E5 · Settings ----------

function E5({ c }: { c: Ctx }) {
  const gs = grouped(c.rules);
  const [group, setGroup] = useState<FxGroup>('legEnd');
  const { ruleRow, playback, voices, editor, soundsPage, ledsPage } = useE5(c);
  if (c.wide) {
    const shownGroup = c.screen === 'editor' ? groupOf(c.open) : group;
    const side = (key: string, label: ReactNode, n: number | string, on: boolean, onClick: () => void, icon?: ReactNode) => (
      <button key={key} className={`e5-side-item ${on ? 'on' : ''}`} onClick={onClick}>{icon && <span className="e5-ic">{icon}</span>}<span className="grow">{label}</span><span className="muted">{n}</span></button>
    );
    const content = c.screen === 'editor' ? editor : c.screen === 'sounds' ? soundsPage : c.screen === 'leds' ? ledsPage : c.screen === 'playback' ? (
      <div className="e5-page"><h2 className="e5-title">Playback</h2>{playback}{voices}<p className="muted ep-note">The same switches are in the menu. Overall loudness is set in Windows.</p></div>
    ) : (
      <div className="e5-page">
        <h2 className="e5-title">{FX_GROUPS.find(([id]) => id === group)?.[1]}<span className="muted e5-sub">{LANE_INFO[group]}</span></h2>
        <div className="e5-list">{gs.find(g => g.id === group)?.rules.map(ruleRow)}</div>
        <div className="e5-list"><button className="e5-row e5-link">{Icon.plus(18)}New rule in {FX_GROUPS.find(([id]) => id === group)?.[1]}</button></div>
      </div>
    );
    return (
      <div className="ep-scroll e5">
        <nav className="e5-side" aria-label="Effects">
          <button className="btn ghost e4-back">{Icon.back(20)}ITDarts</button>
          <SearchField value="" onChange={() => undefined} placeholder="Search effects" />
          {side('pb', 'Playback', c.set.sounds && c.set.leds ? 'On' : 'Off', c.screen === 'playback', () => c.go('playback'), Icon.sliders(16))}
          <span className="e5-side-cap">Rules</span>
          {gs.map(g => side(g.id, g.title, g.rules.length, (c.screen === 'rules' || c.screen === 'editor') && shownGroup === g.id, () => { setGroup(g.id); c.go('rules'); }))}
          <span className="e5-side-cap">Library</span>
          {side('s', 'Sounds', FILES.length, c.screen === 'sounds', () => c.go('sounds'), Icon.sound(16))}
          {side('l', 'LEDs', PRESETS.length, c.screen === 'leds', () => c.go('leds'), Icon.bulb(16))}
        </nav>
        <main className="e5-main">{content}</main>
      </div>
    );
  }
  // Phone: one page with Playback and every group of rules; Sounds and LEDs and a rule push their own page.
  const root = (
    <div className="e5-page">
      <header className="e1-head"><button className="icon-btn ep-ghost" aria-label="Back">{Icon.back(22)}</button><h1>Effects</h1></header>
      <SearchField value="" onChange={() => undefined} placeholder="Search effects" />
      <span className="e5-cap">Playback</span>
      {playback}
      <span className="e5-cap">Library</span>
      <div className="e5-list">
        <button className="e5-row" onClick={() => c.go('sounds')}><span className="e5-ic">{Icon.sound(18)}</span><span className="grow"><b>Sounds</b></span><span className="muted">{FILES.length} files</span><Chev /></button>
        <button className="e5-row" onClick={() => c.go('leds')}><span className="e5-ic">{Icon.bulb(18)}</span><span className="grow"><b>LEDs</b></span><span className="muted">Connected</span><Chev /></button>
      </div>
      {gs.map(g => <div key={g.id}><span className="e5-cap">{g.title}</span><div className="e5-list">{g.rules.map(ruleRow)}</div></div>)}
      <div className="e5-list"><button className="e5-row e5-link">{Icon.plus(18)}New rule</button></div>
    </div>
  );
  const back = (to: string) => <div className="e5-nav"><button className="e5-backlink" onClick={() => c.go('rules')}>{Icon.back(18)}{to}</button></div>;
  return (
    <div className="ep-scroll e5">
      {c.screen === 'editor' ? editor : c.screen === 'sounds' ? <>{back('Effects')}{soundsPage}</> : c.screen === 'leds' ? <>{back('Effects')}{ledsPage}</>
        : c.screen === 'playback' ? <>{back('Effects')}<div className="e5-page"><h2 className="e5-title">Playback</h2>{playback}{voices}</div></> : root}
    </div>
  );
}

// ---------- round 2 · E1 with E5 ----------

const SAMPLES = ['180', 'You require 40', 'Game shot'];
const cap = (v: string) => v[0].toUpperCase() + v.slice(1);

function RTabs({ c, tab }: { c: Ctx; tab: Screen }) {
  return (
    <nav className="e1-tabs" aria-label="Effects sections">
      {([['rules', 'Rules', c.rules.length], ['sounds', 'Sounds', FILES.length], ['leds', 'LEDs', PRESETS.length], ['caller', 'Caller', VOICES.length]] as const).map(([t, l, n]) => (
        <button key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => c.go(t)}>{l}<span>{n}</span></button>
      ))}
    </nav>
  );
}

/** Only the two volumes; the caller's voice has its own page. */
function VolumePop({ c }: { c: Ctx }) {
  if (c.screen !== 'playback') return null;
  return (
    <Over kind={c.wide ? 'e1-pop' : 'ep-sheet'} onClose={() => c.go('rules')} label="Volume">
      <b className="ep-over-title">Volume</b>
      <label className="e1-slider"><span>Effects <b>{c.set.volume}%</b></span><input type="range" className="ep-range" min={0} max={100} step={5} value={c.set.volume} onChange={e => c.put({ volume: Number(e.target.value) })} /></label>
      <label className="e1-slider"><span>Caller <b>{c.set.callerVolume}%</b></span><input type="range" className="ep-range" min={0} max={100} step={5} value={c.set.callerVolume} onChange={e => c.put({ callerVolume: Number(e.target.value) })} /></label>
      <button className="r-link" onClick={() => c.go('caller')}><span className="grow">Caller voice: {cap(c.set.callerVoice)}</span><Chev /></button>
      <span className="muted ep-note">Overall loudness is set in Windows.</span>
    </Over>
  );
}

/** The caller on its own page: on or off, its volume and the voice, each voice with samples. */
function CallerCards({ c }: { c: Ctx }) {
  return (
    <div className="r-caller">
      <section className="r-caller-top">
        <span className="r-caller-ic">{Icon.caller(26)}</span>
        <span className="grow"><b>Caller</b><span className="muted">The referee in X01: scores, “you require”, game shot. Plays on the laptop.</span></span>
        <Switch on={c.set.caller} label="Caller" onChange={caller => c.put({ caller })} />
        <label className="e1-slider r-caller-vol"><span>Volume <b>{c.set.callerVolume}%</b></span><input type="range" className="ep-range" min={0} max={100} step={5} value={c.set.callerVolume} onChange={e => c.put({ callerVolume: Number(e.target.value) })} /></label>
      </section>
      <div className="caps ep-cap">Voice <span className="ep-cap-note">one folder per voice in assets/caller</span></div>
      <div className="r-voices">
        {VOICES.map(v => {
          const on = c.set.callerVoice === v;
          return (
            <div key={v} className={`r-voice ${on ? 'on' : ''}`}>
              <button className="r-voice-main" aria-pressed={on} onClick={() => c.put({ callerVoice: v })}>
                <span className="r-radio" aria-hidden />
                <b>{cap(v)}</b>
                {on && <span className="r-inuse">In use</span>}
              </button>
              <div className="chip-row">{SAMPLES.map(x => <button key={x} className="fx-chip play">{Icon.play(14)} {x}</button>)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CallerRows({ c }: { c: Ctx }) {
  return (
    <div className="e5-page">
      <div className="e5-list">
        <div className="e5-row"><span className="e5-ic">{Icon.caller(18)}</span><span className="grow"><b>Caller</b><span className="muted">The referee in X01, on the laptop</span></span><Switch on={c.set.caller} label="Caller" onChange={caller => c.put({ caller })} /></div>
        <label className="e5-row col"><span className="option-row"><b>Volume</b><span className="muted">{c.set.callerVolume}%</span></span><input type="range" className="ep-range" min={0} max={100} step={5} value={c.set.callerVolume} onChange={e => c.put({ callerVolume: Number(e.target.value) })} /></label>
      </div>
      <span className="e5-cap">Voice</span>
      <div className="e5-list">
        {VOICES.map(v => (
          <div key={v} className="e5-row">
            <button className="e5-hit" onClick={() => c.put({ callerVoice: v })}><span className="grow"><b>{cap(v)}</b></span>{c.set.callerVoice === v && <span className="e5-check">{Icon.check(18)}</span>}</button>
            {c.wide ? SAMPLES.map(x => <button key={x} className="fx-chip play r-sample">{Icon.play(12)} {x}</button>) : <Play label={`${v} sample`} small />}
          </div>
        ))}
      </div>
      <p className="muted ep-note">One folder per voice in assets/caller.</p>
    </div>
  );
}

/** The rule in a large window in the middle: When and Then side by side; on the phone over the whole screen. */
function BigEditor({ c, rows }: { c: Ctx; rows?: boolean }) {
  const d = useDraft(c.open);
  const [acc, setAcc] = useState<number | null>(0);
  if (c.screen !== 'editor') return null;
  const close = () => c.go('rules');
  const builtin = c.open.id.startsWith('b-');
  const led = d.r.led;
  const whenPart = rows ? (
    <>
      <span className="e5-cap">When any of these happens</span>
      <div className="e5-list">
        {d.r.triggers.map((t, i) => (
          <div key={i} className="e5-acc">
            <button className="e5-row" onClick={() => setAcc(acc === i ? null : i)}><span className="grow"><b>{triggerLabel(t)}</b></span><span className={`ep-chev ${acc === i ? 'down' : ''}`}>{Icon.right(18)}</span></button>
            {acc === i && <div className="e5-params"><Params t={t} /></div>}
          </div>
        ))}
        <button className="e5-row e5-link">{Icon.plus(18)}Add trigger</button>
      </div>
    </>
  ) : (
    <>
      <div className="e1-mcap"><span className="fx-tag">WHEN</span><span className="muted">any of these happens</span></div>
      <TriggerChips d={d} />
      <SelectedParams d={d} />
    </>
  );
  const thenPart = rows ? (
    <>
      <span className="e5-cap">Then play <i>one at random</i></span>
      <div className="e5-list">
        {d.r.sounds.map(id => { const s = soundOf(id)!; return <div key={id} className="e5-row"><Play label={s.name} small /><span className="grow"><b>{s.name}</b></span><span className="muted">{secs(s)}</span><button className="icon-btn ep-ghost" aria-label={`Remove ${s.name}`} onClick={() => d.set({ sounds: d.r.sounds.filter(x => x !== id) })}>{Icon.close(16)}</button></div>; })}
        <button className="e5-row e5-link">{Icon.plus(18)}Add a variant from the library</button>
      </div>
      <span className="e5-cap">And light</span>
      <div className="e5-list">
        {led ? <>
          <button className="e5-row"><Dot color={presetOf(led.preset)?.color} size={14} /><span className="grow"><b>{presetName(led.preset)}</b></span><span className="muted">Try</span><Chev /></button>
          <div className="e5-row"><span className="grow"><b>For</b></span><Stepper label="seconds" unit=" s" value={led.seconds} min={0.1} max={60} step={0.1} onChange={seconds => d.set({ led: { ...led, seconds } })} /></div>
        </> : <button className="e5-row e5-link">{Icon.plus(18)}Light the LEDs</button>}
      </div>
    </>
  ) : (
    <>
      <div className="e1-mcap"><span className="fx-tag accent">THEN</span><span className="muted">play this</span></div>
      <div className="caps ep-cap">Sound <span className="ep-cap-note">one at random</span></div>
      <SoundVariants d={d} />
      <div className="caps ep-cap">LEDs</div>
      <LedPick d={d} />
    </>
  );
  return (
    <Over kind={c.wide ? 'e1-modal' : 'ep-full'} onClose={close} label="Edit rule">
      <header className="e1-mhead">
        <span className="caps">{builtin ? 'Built-in rule' : 'Rule'}</span>
        <input className="e1-mname" aria-label="Rule name" placeholder="Name (optional), e.g. Big Fish" value={d.r.name} onChange={e => d.set({ name: e.target.value })} />
        <span className="e1-mon" title="Off: the rule never plays in a match"><span>{d.r.enabled ? 'Rule on' : 'Rule off'}</span><Switch on={d.r.enabled} label="Rule on" onChange={enabled => d.set({ enabled })} /></span>
        <span className="e1-mbtns"><button className="btn ghost" onClick={close}>Cancel</button><button className="btn primary">Save</button></span>
      </header>
      <div className={`e1-mbody ${rows ? 'rows' : ''}`}>
        <section className="e1-mcol">{whenPart}</section>
        {c.wide && <div className="fx-arrow e1-marrow" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M13 6l6 6-6 6" /></svg></div>}
        <section className="e1-mcol">{thenPart}</section>
      </div>
      <footer className="e1-dfoot e1-mfoot">
        {builtin ? <button className="btn">{Icon.reset(16)}Reset to default</button> : <button className="btn danger">Delete</button>}
        {c.wide && <span className="muted ep-note">Test plays the sound on this device and the LEDs on the controller.</span>}
        <span className="spacer" />
        <button className="btn">{Icon.play(16)}Test whole rule</button>
      </footer>
    </Over>
  );
}

function RHead({ c, tab }: { c: Ctx; tab: Screen }) {
  return (
    <>
      <header className="e1-head">
        <button className="icon-btn ep-ghost" aria-label="Back to ITDarts">{Icon.back(22)}</button>
        <h1>Effects</h1>
        {c.wide ? <><RTabs c={c} tab={tab} /><LiveKeys c={c} /></> : <LiveKeys c={c} />}
      </header>
      {!c.wide && <RTabs c={c} tab={tab} />}
    </>
  );
}

/** R1: E1 as chosen, the editor in a large window, the caller on its own page. */
function R1({ c, dots }: { c: Ctx; dots?: boolean }) {
  const tab = c.screen === 'editor' || c.screen === 'playback' ? 'rules' : c.screen;
  return (
    <>
      <div className="ep-scroll e1">
        <RHead c={c} tab={tab} />
        <main className="e1-body">{tab === 'caller' ? <CallerCards c={c} /> : <E1Body c={c} tab={tab} dots={dots} />}</main>
        {!c.wide && tab === 'rules' && <div className="ep-bottom"><button className="btn primary block">{Icon.plus()}New rule</button></div>}
      </div>
      <BigEditor c={c} />
      <VolumePop c={c} />
    </>
  );
}

/** R2: the frame of E1 (keys, tabs, large window), the content in the calm lists of E5. */
function R2({ c }: { c: Ctx }) {
  const tab = c.screen === 'editor' || c.screen === 'playback' ? 'rules' : c.screen;
  const { ruleRow, soundsPage, ledsPage } = useE5(c);
  const body = tab === 'rules' ? (
    <div className="e5-page r2-rules">
      <div className="e1-tool"><SearchField value="" onChange={() => undefined} placeholder="Search rules" /><span className="muted">{c.rules.filter(r => r.enabled).length} of {c.rules.length} on</span>{c.wide && <button className="btn primary">{Icon.plus()}New rule</button>}</div>
      {grouped(c.rules).map(g => <div key={g.id}><span className="e5-cap">{g.title}</span><div className="e5-list">{g.rules.map(ruleRow)}</div></div>)}
    </div>
  ) : tab === 'sounds' ? soundsPage : tab === 'leds' ? ledsPage : <CallerRows c={c} />;
  return (
    <>
      <div className="ep-scroll e1 r2">
        <RHead c={c} tab={tab} />
        <main className="e1-body">{body}</main>
        {!c.wide && tab === 'rules' && <div className="ep-bottom"><button className="btn primary block">{Icon.plus()}New rule</button></div>}
      </div>
      <BigEditor c={c} rows />
      <VolumePop c={c} />
    </>
  );
}

/** R3: the sidebar of E5 with the keys and volumes of E1 on top; the table of E1 for the chosen group. */
function R3({ c }: { c: Ctx }) {
  const [group, setGroup] = useState<FxGroup | 'all'>('all');
  if (!c.wide) return <R1 c={c} dots />;
  const tab = c.screen === 'editor' || c.screen === 'playback' ? 'rules' : c.screen;
  const gs = grouped(c.rules);
  const shown = group === 'all' ? gs : gs.filter(g => g.id === group);
  const item = (key: string, label: string, n: number | string, on: boolean, go: () => void, icon?: ReactNode) => (
    <button key={key} className={`e5-side-item ${on ? 'on' : ''}`} onClick={go}>{icon && <span className="e5-ic">{icon}</span>}<span className="grow">{label}</span><span className="muted">{n}</span></button>
  );
  const heading = tab === 'rules' ? (group === 'all' ? 'All rules' : gs.find(g => g.id === group)?.title) : tab === 'sounds' ? 'Sounds' : tab === 'leds' ? 'LEDs' : 'Caller';
  return (
    <>
      <div className="ep-scroll e5 r3">
        <nav className="e5-side r3-side" aria-label="Effects">
          <button className="btn ghost e4-back">{Icon.back(20)}ITDarts</button>
          <h1 className="r3-h1">Effects</h1>
          <div className="r3-desk">
            {([['sounds', 'Sounds', Icon.sound], ['caller', 'Caller', Icon.caller], ['leds', 'LEDs', Icon.bulb]] as const).map(([k, l, ic]) => (
              <div key={k} className="r3-key"><span className="e5-ic">{ic(16)}</span><span className="grow"><b>{l}</b></span><Switch on={c.set[k]} label={l} onChange={v => c.put({ [k]: v })} /></div>
            ))}
            <label className="e1-slider"><span>Effects <b>{c.set.volume}%</b></span><input type="range" className="ep-range" min={0} max={100} step={5} value={c.set.volume} onChange={e => c.put({ volume: Number(e.target.value) })} /></label>
            <label className="e1-slider"><span>Caller <b>{c.set.callerVolume}%</b></span><input type="range" className="ep-range" min={0} max={100} step={5} value={c.set.callerVolume} onChange={e => c.put({ callerVolume: Number(e.target.value) })} /></label>
          </div>
          <span className="e5-side-cap">Rules</span>
          {item('all', 'All rules', c.rules.length, tab === 'rules' && group === 'all', () => { setGroup('all'); c.go('rules'); })}
          {gs.map(g => item(g.id, g.title, g.rules.length, tab === 'rules' && group === g.id, () => { setGroup(g.id); c.go('rules'); }))}
          <span className="e5-side-cap">Library</span>
          {item('s', 'Sounds', FILES.length, tab === 'sounds', () => c.go('sounds'), Icon.sound(16))}
          {item('l', 'LEDs', PRESETS.length, tab === 'leds', () => c.go('leds'), Icon.bulb(16))}
          {item('c', 'Caller', cap(c.set.callerVoice), tab === 'caller', () => c.go('caller'), Icon.caller(16))}
        </nav>
        <main className="r3-main">
          <div className="r3-top"><h2 className="e5-title">{heading}</h2>{tab === 'rules' && <><span className="spacer" /><SearchField value="" onChange={() => undefined} placeholder="Search rules" /><button className="btn primary">{Icon.plus()}New rule</button></>}</div>
          <div className="e1-body r3-body">{tab === 'rules' ? <RulesTable c={c} groups={shown} dots /> : tab === 'caller' ? <CallerCards c={c} /> : <E1Body c={c} tab={tab} />}</div>
        </main>
      </div>
      <BigEditor c={c} />
    </>
  );
}

// ---------- the page ----------

type Variant = 'R1' | 'R2' | 'R3' | 'E1' | 'E2' | 'E3' | 'E4' | 'E5';
const VARIANTS: { value: Variant; label: string; note: string; screens: Partial<Record<Screen, string>> }[] = [
  {
    value: 'R1', label: 'R1 · E1', note: 'R1 · E1 z poprawkami z rundy 1. Edycja reguły w dużym oknie na środku: na górze nazwa, przełącznik, Cancel i Save, pod spodem When i Then obok siebie, na dole Reset (albo Delete) i Test. Nowa zakładka Caller: przełącznik, głośność callera i głosy jako karty z próbkami. Okienko pod „80%” ma tylko dwie głośności i skrót do Caller. Na telefonie edytor na cały ekran.',
    screens: { playback: 'Okienko pod klawiszem głośności.' },
  },
  {
    value: 'R2', label: 'R2 · E1 + E5 lists', note: 'R2 · Szkielet E1 (klawisze, zakładki z Caller, duże okno), a treść jak w E5: spokojne listy w ramkach zamiast tabeli. Reguła to wiersz z kolorem ledów, podpisem, przełącznikiem i strzałką. W dużym oknie When i Then to listy wierszy obok siebie, a stuknięty wyzwalacz rozwija ustawienia w miejscu. Caller to lista głosów z ✓ i próbkami.',
    screens: { playback: 'Okienko pod klawiszem głośności.' },
  },
  {
    value: 'R3', label: 'R3 · E5 sidebar', note: 'R3 · Pasek boczny z E5, a na jego górze pulpit z E1: przełączniki Sounds, Caller i LEDs i obie głośności, zawsze widoczne, bez okienka. Pod nim „All rules” i grupy (każda filtruje tabelę), potem Sounds, LEDs i Caller. Treść to tabela z E1, edycja w dużym oknie. Na telefonie paska nie ma, więc jest jak R1.',
    screens: { playback: 'Głośności są na stałe w pasku bocznym.' },
  },
  {
    value: 'E1', label: 'E1', note: 'E1 · Pulpit. Na górze zawsze widoczne trzy klawisze Sounds, Caller i LEDs oraz głośność, więc zakładka Playback znika (głośności i głos callera w okienku pod „80%”). Zakładki Rules, Sounds i LEDs z licznikami. Reguły jako gęsta tabela w grupach: kolor ledów z lewej, nazwa, dźwięk, preset, przełącznik i ▶. Edytor wysuwa się z prawej, lista zostaje widoczna obok.',
    screens: { playback: 'Okienko pod klawiszem głośności.' },
  },
  {
    value: 'E2', label: 'E2', note: 'E2 · Pady jak w samplerze. Reguła to kolorowy pad w kolorze swojego presetu: stuknięcie gra (test), ołówek otwiera edycję, wyłączona jest szara. Dźwięki też jako pady z falą i paskiem głośności, presety jako próbki kolorów, stany bazowe jako „Scenes”. Playback to mikser z suwakami pionowymi i podświetlanymi klawiszami. Edytor: duży pad z lewej (stuknij, żeby przetestować), ustawienia z prawej.',
    screens: {},
  },
  {
    value: 'E3', label: 'E3', note: 'E3 · Oś meczu. Grupy z mapy stoją obok siebie jak etapy meczu (Match, Darts, Visits, Leg end, Minigames, Board), w każdej karty reguł i „+ Add” od razu w tej grupie; na telefonie oś pionowa. Edytor czyta się jak zdanie: „When 180 or T20 · T20 · T20 play ♪ 180 and light ITD 180 for 2 s”, a stuknięty kawałek pokazuje ustawienia pod zdaniem. Stany bazowe LEDs też jako oś: Lobby → Match → Takeout → Offline.',
    screens: {},
  },
  {
    value: 'E4', label: 'E4', note: 'E4 · Warsztat. Trzy kolumny: spis grup, lista reguł i biblioteka. Reguła rozwija się w miejscu (bez okna nad listą), a biblioteka z prawej (Sounds albo LEDs) ma „+”, który dodaje dźwięk lub preset do otwartej reguły. Osobnych zakładek Sounds i LEDs nie ma: upload, głośność i stany bazowe są w bibliotece. Playback to okienko z pigułki statusu. Na telefonie biblioteka jest arkuszem z dolnego paska.',
    screens: { sounds: 'Biblioteka, zakładka Sounds.', leds: 'Biblioteka, zakładka LEDs.', playback: 'Okienko z pigułki statusu.' },
  },
  {
    value: 'E5', label: 'E5', note: 'E5 · Ustawienia jak w systemie. Spokojne listy w ramkach bez kafelków. Na laptopie pasek boczny jak w ustawieniach macOS: Playback, grupy reguł (każda osobno, krótka lista), Sounds i LEDs. Reguła otwiera się jako strona z wierszami: wyzwalacze rozwijają ustawienia w miejscu, dźwięki, preset i czas, na końcu Test i Reset. Na telefonie jedna strona: Playback na górze, potem biblioteka i wszystkie reguły.',
    screens: {},
  },
];
const SCREENS: { value: Screen; label: string }[] = [
  { value: 'rules', label: 'Rules' }, { value: 'editor', label: 'Rule editor' }, { value: 'sounds', label: 'Sounds' }, { value: 'leds', label: 'LEDs' }, { value: 'playback', label: 'Volume' }, { value: 'caller', label: 'Caller' },
];
type Width = 'laptop' | 'phone';

export function EffectsProto() {
  const q = new URLSearchParams(location.search);
  const [variant, setVariant] = useState<Variant>((q.get('v') as Variant) || 'R3');
  const [screen, setScreen] = useState<Screen>((q.get('s') as Screen) || 'rules');
  const [width, setWidth] = useState<Width>((q.get('w') as Width) || 'laptop');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [rules, setRules] = useState(() => DATA.rules as unknown as Rule[]);
  const [openId, setOpenId] = useState('b-180');
  const [set, setSet] = useState<Settings>({ sounds: true, caller: true, leds: true, volume: 80, callerVolume: 70, callerVoice: 'huw' });
  const sync = (v: Variant, s: Screen, w: Width) => history.replaceState(null, '', `?prototype=effects&v=${v}&s=${s}&w=${w}`);
  const go = (s: Screen) => { setScreen(s); sync(variant, s, width); };
  const c: Ctx = {
    wide: width === 'laptop', screen: variant.startsWith('E') && screen === 'caller' ? 'playback' : screen, go, rules,
    toggle: id => setRules(rs => rs.map(r => (r.id === id ? { ...r, enabled: !r.enabled } : r))),
    open: rules.find(r => r.id === openId) ?? rules[0],
    edit: id => { setOpenId(id); go('editor'); },
    set, put: p => setSet(x => ({ ...x, ...p })),
  };
  const V = { R1, R2, R3, E1, E2, E3, E4, E5 }[variant];
  const info = VARIANTS.find(x => x.value === variant)!;
  return (
    <div className="sp-page ep-page">
      <div className="sp-bar">
        <b>Prototype · Effects · round 2 (R1–R3) · round 1 (E1–E5)</b>
        <SegmentedControl label="Variant" value={variant} options={VARIANTS.map(x => ({ value: x.value, label: x.label }))} onChange={v => { setVariant(v); sync(v, screen, width); }} />
        <SegmentedControl label="Screen" value={screen} options={SCREENS} onChange={go} />
        <SegmentedControl label="Width" value={width} options={[{ value: 'laptop' as const, label: 'Laptop' }, { value: 'phone' as const, label: 'Phone' }]} onChange={w => { setWidth(w); sync(variant, screen, w); }} />
        <SegmentedControl label="Theme" value={theme} options={[{ value: 'dark' as const, label: 'Dark' }, { value: 'light' as const, label: 'Light' }]} onChange={t => { document.documentElement.dataset.theme = t; setTheme(t); }} />
        <p>{info.note}{info.screens[screen] ? ` Ekran „${SCREENS.find(x => x.value === screen)!.label}”: ${info.screens[screen]}` : ''}</p>
      </div>
      <div className={`ep-frame ${width === 'phone' ? 'narrow' : ''}`}>
        <V key={`${variant}${width}`} c={c} />
      </div>
    </div>
  );
}
