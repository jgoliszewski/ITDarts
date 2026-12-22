// Rules tab: the table grouped by trigger, and the When → Then editor (docs/EFEKTY.md, Układ strony).
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { GameEvent, Trigger, TriggerKind } from '../../../../games/effects.ts';
import { FX_GROUPS, GAME_EVENT_LABELS, MAX_LEFT, SIMPLE_LABELS, groupOfTrigger, triggerLabel } from '../../../../games/effects.ts';
import type { Rule, RuleInput } from '../../../../server/effects/store.ts';
import { Dialog, Icon } from '../../components/ui.tsx';
import { m, t, tr } from '../../i18n.ts';
import { usePopupFit } from '../../components/popupFit.ts';
import { playSound } from '../../sound.ts';
import type { EffectsData } from './api.ts';
import { call, go, presetName, presetOf, ruleName, setDirtyCheck, soundName, tryLed } from './api.ts';
import type { Section } from './groups.ts';
import { ruleSections } from './groups.ts';
import { Chevron, CondPicker, Dot, GroupList, PatternPicker, PresetPicker, SearchField, Seg, Sheet, Stepper, Switch, matchesQuery } from './parts.tsx';
import { SoundGroups } from './Sounds.tsx';

const whenText = (r: { triggers: Trigger[] }) => r.triggers.map(triggerLabel).join(' · ');

function soundsText(d: EffectsData, ids: string[]) {
  const names = ids.map(id => d.sounds.find(s => s.id === id)).filter(s => !!s).map(soundName);
  return names.length === 0 ? null : names.length === 1 ? names[0] : `${names[0]} +${names.length - 1}`;
}

/** The rule as the server takes it, with the switch flipped. */
const toggled = (r: Rule): RuleInput => ({ name: r.name, enabled: !r.enabled, triggers: r.triggers, sounds: r.sounds, led: r.led });

/** Plays the sound here and the LEDs on the controller, even with the rule switched off. */
const testRule = (r: RuleInput) =>
  call<{ sound: { url: string; gain: number } | null }>('POST', '/api/effects/test', r).then(res => res?.sound && playSound(res.sound.url, res.sound.gain));

// ---------- list ----------

/** The rules as a table in groups, `group` only or all of them; a tap opens the rule in a window over it. */
export function RuleList({ d, wide, group }: { d: EffectsData; wide: boolean; group: string }) {
  const [q, setQ] = useState('');
  // Search by name, triggers and sounds, so “bust” or “papiez” finds the rule.
  const groups = ruleSections(d.rules.filter(r => matchesQuery(q, ruleName(r), whenText(r), ...r.sounds.map(id => { const s = d.sounds.find(x => x.id === id); return s ? soundName(s) : id; }))), group);
  const title = group === 'all' ? t('All rules') : tr(FX_GROUPS.find(([id]) => id === group)?.[1] ?? '');
  return (
    <div className="fx-rules">
      <div className="fx-rules-head">
        {wide && <h2 className="fx-h">{title}</h2>}
        {d.rules.length > 0 && <SearchField value={q} onChange={setQ} placeholder={t('Search rules')} />}
        {wide && <button className="btn primary" onClick={() => go('/effects/rules/new')}>{Icon.plus()}{t('New rule')}</button>}
      </div>
      {d.rules.length > 0 && groups.length === 0 && <p className="muted" style={{ margin: 0 }}>{t('No rule matches “{q}”.', { q })}</p>}
      {d.rules.length === 0 && (
        <div className="fx-empty">
          <b>{t('No rules yet')}</b>
          <span>{t('Scoreboard animations work without them. Add a rule to play a sound or light the LEDs on 180, bust, checkout and more.')}</span>
        </div>
      )}
      <GroupList sections={groups} noun={['{n} rule', '{n} rules']} storeKey="itdarts.fx.groups.rules" searching={!!q} shutByDefault={() => false} render={items => (
        <div className="fx-table">
          {items.map(r => {
            const sound = soundsText(d, r.sounds);
            const color = r.led && presetOf(d, r.led.preset)?.color;
            const name = r.name ? ruleName(r) : whenText(r);
            return (
              <div key={r.id} className={`fx-row ${r.enabled ? '' : 'off'}`}>
                <button className="fx-row-main" onClick={() => go(`/effects/rules/${r.id}`)}>
                  <span className="fx-row-name"><Dot color={color} size={12} /><b>{name}</b>{r.name && <span className="muted">{whenText(r)}</span>}</span>
                  {wide ? <>
                    <span className={`fx-cell ${sound ? '' : 'todo'}`}>{sound ? <>♪ {sound}</> : t('No sound')}</span>
                    <span className="fx-cell">{r.led ? <><Dot color={color} size={10} />{presetName(d, r.led.preset)} · {r.led.seconds} s</> : <span className="muted">{t('No LEDs')}</span>}</span>
                  </> : (
                    <span className="fx-row-meta">
                      {sound ? <span>♪ {sound}</span> : <span className="todo">{t('No sound')}</span>}
                      {r.led && <span><Dot color={color} size={9} />{r.led.seconds} s</span>}
                    </span>
                  )}
                </button>
                <Switch on={r.enabled} label={t('{name} on', { name })} onChange={() => call('PUT', `/api/effects/rules/${r.id}`, toggled(r)).then(d.reload)} />
                <button className="icon-btn fx-play" aria-label={t('Test {name}', { name })} disabled={!sound && !r.led} onClick={() => testRule(r)}>{Icon.play(16)}</button>
              </div>
            );
          })}
        </div>
      )} />
    </div>
  );
}

// ---------- trigger picker ----------

type KindChoice = TriggerKind | `game:${GameEvent}`;

/** Grouped by `groupOfTrigger` of the trigger each one adds, like the rule list. */
const PICKER: [KindChoice, string, string][] = [
  ['dart', m('Dart'), m('One dart: T20, bull, any double, a miss')],
  ['total', m('Visit total'), m('An exact total, e.g. 180 or 26 (X01, Free throw, Gotcha)')],
  ['range', m('Visit range'), m('A total in a range, e.g. 100+ (X01, Free throw, Gotcha)')],
  ['combo', m('Combination'), m('Three darts, e.g. 1 · 5 · 20 (X01, Free throw, Gotcha)')],
  ['left', m('Left on'), m('A dart leaves you on a score, e.g. 2 for D1 (X01, Gotcha)')],
  ['bust', m('Bust'), m('The visit goes bust (X01, 121, Catch 40, Random Checkouts, Gotcha)')],
  ['checkout', SIMPLE_LABELS.checkout, m('Checkout or a won leg; a won game in Higher or Lower')],
  ['setWon', m('Set won'), m('X01 with sets')],
  ['matchWon', m('Match won'), m('The end of every game')],
  ['tournamentWon', m('Tournament won'), m('The match that decides a tournament')],
  ['hit', m('Hit'), m('A dart that counts: ATC, Full Board, Cricket, Shanghai, Bob\'s 27, Bullseye; a won visit in Higher or Lower')],
  ['miss', m('Miss'), m('A dart that does not count; a lost visit in Higher or Lower')],
  ['game:targetHit', m('Target hit'), m('Around the Clock, Hare and Hounds')],
  ['game:sectorCleared', m('Sector cleared'), m('Full Board')],
  ['game:attemptFailed', m('Attempt failed'), m('121, Catch 40: out of darts on a target')],
  ['game:marks', m('Marks in visit'), m('Cricket: 5 to 9 marks in one visit')],
  ['game:whiteHorse', m('White Horse'), m('Cricket: three fresh trebles')],
  ['game:shanghai', m('Shanghai'), m('Shanghai: single, double and treble in one visit')],
  ['game:gotcha', m('Gotcha'), m('Gotcha: a rival is sent back to zero')],
  ['game:goal', m('Goal|football'), m('Football: a double with the ball')],
  ['game:ladder', m('Ladder'), m('Snakes and Ladders: up a ladder')],
  ['game:snake', m('Snake'), m('Snakes and Ladders: down a snake')],
  ['game:stolen', m('Square stolen'), m('Tic-Tac-Toe: a double or treble takes a rival square')],
  ['game:overflow', m('Overflow'), m('Glass: a dart overflows the glass')],
  ['game:closeCall', m('Close call'), m('Glass: a visit ends with the water in the fog')],
  ['game:halved', m('Halved'), m('Halve-It: a visit misses the target zone')],
  ['game:sabotage', m('Sabotage'), m('Survivor: a treble in a rival wedge')],
  ['game:sectorClosed', m('Sector closed'), m('Cricket')],
  ['game:becameKiller', m('Became killer'), m('Killer')],
  ['game:lifeLost', m('Life lost'), m('Killer, Knockout, Higher or Lower')],
  ['game:lowest', m('Lowest visit'), m('Knockout: lowest visit of the round so far')],
  ['game:eliminated', m('Player eliminated'), m('Killer, Higher or Lower, Bob\'s 27')],
  ['game:newRecord', GAME_EVENT_LABELS.newRecord, m('An office or personal record at the end')],
  ['matchStart', m('Match start'), m('Right after Start')],
  ['legStart', m('Leg start'), m('Every leg, the first one too')],
  ['nextPlayer', m('Next player'), m('The visit goes to the next player')],
  ['takeoutStart', m('Takeout start'), m('Darts are being pulled')],
  ['takeoutEnd', m('Takeout end'), m('The board is clear')],
  ['boardOffline', m('Board offline'), m('Board Manager lost')],
  ['boardOnline', m('Board online'), m('Board Manager back')],
];

function newTrigger(k: KindChoice): Trigger {
  if (k.startsWith('game:')) {
    const event = k.slice(5) as GameEvent;
    return event === 'marks' ? { kind: 'game', event, marks: 5 } : { kind: 'game', event };
  }
  switch (k) {
    case 'dart': return { kind: 'dart', dart: { n: 20, m: 3 } };
    case 'total': return { kind: 'total', total: 180, checkout: 'any' };
    case 'range': return { kind: 'range', min: 100, max: 180, checkout: 'any' };
    case 'combo': return { kind: 'combo', darts: [{ n: 20, m: 3 }, { n: 20, m: 3 }, { n: 20, m: 3 }], ordered: false, checkout: 'any' };
    case 'left': return { kind: 'left', score: 2 };
    default: return { kind: k } as Trigger;
  }
}

const TRIGGER_GROUPS: Section<[KindChoice, string, string]>[] = FX_GROUPS
  .map(([id, title]) => ({ id: id as string, title: title as string, items: PICKER.filter(([k]) => groupOfTrigger(newTrigger(k)) === id) }))
  .filter(g => g.items.length > 0);

function TriggerPicker({ wide, onPick, onClose }: { wide: boolean; onPick: (t: Trigger) => void; onClose: () => void }) {
  return (
    <Sheet title={t('Add trigger')} wide={wide} onClose={onClose}>
      <GroupList sections={TRIGGER_GROUPS.map(g => ({ ...g, title: tr(g.title) }))} noun={['{n} trigger', '{n} triggers']} searching={false} shutByDefault={() => true} render={items => (
        <div className="fx-tiles">
          {items.map(([k, label, info]) => (
            <button key={k} className="fx-tile" onClick={() => { onPick(newTrigger(k)); onClose(); }}>
              <b>{tr(label)}</b><span>{tr(info)}</span>
            </button>
          ))}
        </div>
      )} />
    </Sheet>
  );
}

/** Parameters of the chosen trigger, under the chips. */
function TriggerParams({ tg, onChange }: { tg: Trigger; onChange: (tg: Trigger) => void }) {
  const [slot, setSlot] = useState(0);
  switch (tg.kind) {
    case 'dart':
      return <PatternPicker value={tg.dart} onChange={dart => onChange({ ...tg, dart })} />;
    case 'total':
      return (
        <>
          <div className="option-row"><span>{t('Visit total')}</span><Stepper label={t('visit total')} value={tg.total} min={0} max={180} onChange={total => onChange({ ...tg, total })} /></div>
          <CondPicker value={tg.checkout} onChange={checkout => onChange({ ...tg, checkout })} />
        </>
      );
    case 'range':
      return (
        <>
          <div className="option-row"><span>{t('From')}</span><Stepper label={t('lowest total')} value={tg.min} min={0} max={180} onChange={min => onChange({ ...tg, min, max: Math.max(min, tg.max) })} /></div>
          <div className="option-row"><span>{t('To')} <small className="muted">{t('(180 = and up)')}</small></span><Stepper label={t('highest total')} value={tg.max} min={0} max={180} onChange={max => onChange({ ...tg, max, min: Math.min(max, tg.min) })} /></div>
          <CondPicker value={tg.checkout} onChange={checkout => onChange({ ...tg, checkout })} />
        </>
      );
    case 'combo':
      return (
        <>
          <div className="fx-slots">
            {tg.darts.map((p, i) => <button key={i} className={slot === i ? 'on' : ''} onClick={() => setSlot(i)}>{t('Dart {n}', { n: i + 1 })}<br /><b>{triggerLabel({ kind: 'dart', dart: p })}</b></button>)}
          </div>
          <PatternPicker value={tg.darts[slot]} onChange={p => onChange({ ...tg, darts: tg.darts.map((x, i) => (i === slot ? p : x)) })} />
          <div className="option-row"><span>{t('Order matters')}</span><Switch on={tg.ordered} label={t('Order matters')} onChange={ordered => onChange({ ...tg, ordered })} /></div>
          <CondPicker value={tg.checkout} onChange={checkout => onChange({ ...tg, checkout })} />
        </>
      );
    case 'left':
      return <div className="option-row"><span>{t('Score left')}</span><Stepper label={t('score left')} value={tg.score} min={1} max={MAX_LEFT} onChange={score => onChange({ ...tg, score })} /></div>;
    case 'game':
      if (tg.event !== 'marks') return null;
      return <Seg label={t('Marks')} value={tg.marks ?? 5} onChange={marks => onChange({ ...tg, marks })} options={[5, 6, 7, 8, 9].map(n => [n, `${n}`] as [number, string])} />;
    default:
      return null;
  }
}

/** Library sounds not in the rule yet, in the groups of the Sounds tab, with a search for long libraries. */
function SoundPicker({ d, wide, taken, onPick, onClose }: { d: EffectsData; wide: boolean; taken: string[]; onPick: (id: string) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const free = d.sounds.filter(s => !taken.includes(s.id));
  const shown = free.filter(s => matchesQuery(q, soundName(s), s.file, tr(s.builtin?.info ?? ''), s.builtin ? '' : s.group));
  return (
    <Sheet title={t('Add a sound')} wide={wide} onClose={onClose}>
      {d.sounds.length === 0 && <p className="muted" style={{ margin: 0 }}>{t('The library is empty. Upload sounds in the Sounds tab.')}</p>}
      {free.length > 0 && <SearchField value={q} onChange={setQ} placeholder={t('Search sounds')} />}
      {free.length > 0 && shown.length === 0 && <p className="muted" style={{ margin: 0 }}>{t('No sound matches “{q}”.', { q })}</p>}
      <SoundGroups sounds={shown} q={q} persist={false} row={s => (
        <div key={s.id} className="fx-pick">
          <button className="icon-btn" aria-label={t('Play {name}', { name: soundName(s) })} onClick={() => playSound(s.url, (d.settings.volume / 100) * (s.volume / 100))}>{Icon.play(16)}</button>
          <button className="fx-pick-main" onClick={() => { onPick(s.id); onClose(); }}>
            <span className="grow">{soundName(s)}</span><span className="muted">{(s.durationMs / 1000).toFixed(1)} s</span>
          </button>
        </div>
      )} />
    </Sheet>
  );
}

// ---------- editor ----------

const EMPTY: RuleInput = { name: '', enabled: true, triggers: [], sounds: [], led: null };
const fromRule = (r: Rule | null): RuleInput => (r ? { name: r.name, enabled: r.enabled, triggers: r.triggers, sounds: r.sounds, led: r.led } : EMPTY);

export function RuleEditor({ d, rule, wide }: { d: EffectsData; rule: Rule | null; wide: boolean }) {
  const [saved, setSaved] = useState<RuleInput>(() => fromRule(rule));
  const [r, setR] = useState<RuleInput>(saved);
  const [chip, setChip] = useState(0);
  const [sheet, setSheet] = useState<null | 'trigger' | 'sound' | 'preset'>(null);
  const [askDelete, setAskDelete] = useState(false);
  const set = (patch: Partial<RuleInput>) => setR({ ...r, ...patch });
  const isDirty = JSON.stringify(r) !== JSON.stringify(saved);

  useEffect(() => {
    setDirtyCheck(() => isDirty);
    return () => setDirtyCheck(null);
  }, [isDirty]);

  const list = '/effects/rules';
  const save = async () => {
    const res = rule ? await call('PUT', `/api/effects/rules/${rule.id}`, r) : await call<{ id: string }>('POST', '/api/effects/rules', r);
    if (!res) return;
    setSaved(r);
    setDirtyCheck(null);
    d.reload();
    go(list);
  };
  const remove = async () => {
    setAskDelete(false);
    if (rule && (await call('DELETE', `/api/effects/rules/${rule.id}`))) {
      setDirtyCheck(null);
      d.reload();
      go(list);
    }
  };

  // A base rule (docs/EFEKTY.md, Reguły bazowe): no Delete, and Reset brings back its name, triggers, sound and LEDs.
  const base = rule?.base;
  const changed = base && JSON.stringify([r.name, r.enabled, r.triggers, r.sounds, r.led]) !== JSON.stringify([base.name, true, base.triggers, base.sounds, base.led]);
  const selected = r.triggers[Math.min(chip, r.triggers.length - 1)];
  const preset = r.led && presetOf(d, r.led.preset);
  const off = [!d.settings.sounds && r.sounds.length ? t('Sounds') : null, !d.settings.leds && r.led ? t('LEDs') : null].filter(Boolean);
  const canTest = r.triggers.length > 0 && (r.sounds.length > 0 || !!r.led);

  return (
    <div className={`fx-editor ${wide ? 'wide' : ''}`}>
      <header className="fx-editor-head">
        <span className="caps">{rule ? (rule.base ? t('Built-in rule') : t('Rule')) : t('New rule')}</span>
        <input className="fx-editor-name" aria-label={t('Rule name')} placeholder={t('Name (optional), e.g. Big Fish')} value={ruleName({ ...r, base })} maxLength={40} onChange={e => set({ name: e.target.value })} />
        <span className="fx-editor-on">
          <span><b>{r.enabled ? t('Rule on') : t('Rule off')}</b><small className="muted">{r.enabled ? t('Plays in a match') : t('Does not play in a match')}</small></span>
          <Switch on={r.enabled} label={t('Rule on')} onChange={enabled => set({ enabled })} />
        </span>
        <span className="fx-editor-btns">
          <button className="btn ghost" onClick={() => go(list)}>{t('Cancel')}</button>
          <button className="btn primary" onClick={save} disabled={!isDirty && !!rule}>{t('Save')}</button>
        </span>
      </header>

      <section className="fx-card">
        <div className="fx-card-head"><span className="fx-tag">{t('WHEN')}</span><span className="muted">{t('any of these happens')}</span></div>
        <div className="chip-row">
          {r.triggers.map((tg, i) => (
            <span key={i} className={`fx-chip ${tg === selected ? 'on' : ''}`}>
              <button onClick={() => setChip(i)}>{triggerLabel(tg)}</button>
              <button aria-label={t('Remove {name}', { name: triggerLabel(tg) })} onClick={() => { set({ triggers: r.triggers.filter((_, j) => j !== i) }); setChip(0); }}>{Icon.close(14)}</button>
            </span>
          ))}
          <button className="fx-chip add" onClick={() => setSheet('trigger')}>{t('+ Add trigger')}</button>
        </div>
        {selected && (selected.kind === 'dart' || selected.kind === 'total' || selected.kind === 'range' || selected.kind === 'combo' || selected.kind === 'left' || (selected.kind === 'game' && selected.event === 'marks')) && (
          <div className="fx-params">
            <TriggerParams key={r.triggers.indexOf(selected)} tg={selected} onChange={tg => set({ triggers: r.triggers.map(x => (x === selected ? tg : x)) })} />
          </div>
        )}
      </section>

      <div className="fx-arrow" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M6 13l6 6 6-6" /></svg></div>

      <section className="fx-card">
        <div className="fx-card-head"><span className="fx-tag accent">{t('THEN')}</span><span className="muted">{t('play this')}</span></div>
        <div className="section">
          <div className="option-row"><b>{t('Sound')}</b><span className="muted" style={{ fontSize: 13 }}>{t('one at random')}</span></div>
          {r.sounds.map(id => {
            const s = d.sounds.find(x => x.id === id);
            if (!s) return null;
            return (
              <div key={id} className="fx-variant">
                <button className="icon-btn" aria-label={t('Play {name}', { name: soundName(s) })} onClick={() => playSound(s.url, (d.settings.volume / 100) * (s.volume / 100))}>{Icon.play(16)}</button>
                <span className="grow">{soundName(s)}</span>
                <span className="muted">{(s.durationMs / 1000).toFixed(1)} s</span>
                <button className="icon-btn" aria-label={t('Remove {name}', { name: soundName(s) })} onClick={() => set({ sounds: r.sounds.filter(x => x !== id) })}>{Icon.close(16)}</button>
              </div>
            );
          })}
          <button className="fx-add" onClick={() => setSheet('sound')}>{t('+ Add a variant from the library')}</button>
        </div>
        <div className="section">
          <b>{t('LEDs')}</b>
          {r.led ? (
            <>
              <div className="fx-led">
                <button className="fx-led-preset" onClick={() => setSheet('preset')}><Dot color={preset?.color} size={14} /><span className="grow">{presetName(d, r.led.preset)}</span><Chevron /></button>
                <button className="btn" onClick={() => tryLed(r.led!.preset, r.led!.seconds, presetName(d, r.led!.preset))}>{t('Try')}</button>
                <button className="icon-btn" aria-label={t('No LEDs')} onClick={() => set({ led: null })}>{Icon.close(16)}</button>
              </div>
              <div className="option-row">
                <span>{t('For')}</span>
                <Stepper label={t('seconds')} unit=" s" value={r.led.seconds} min={0.1} max={60} step={0.1} onChange={seconds => set({ led: { ...r.led!, seconds } })} />
              </div>
            </>
          ) : <button className="fx-add" onClick={() => setSheet('preset')}>{t('+ Light the LEDs')}</button>}
        </div>
      </section>

      <footer className="fx-editor-foot">
        {base && <button className="btn" disabled={!changed} onClick={() => { set({ name: base.name, enabled: true, triggers: base.triggers, sounds: base.sounds, led: base.led }); setChip(0); }}>{Icon.reset(16)}{t('Reset to default')}</button>}
        {rule && !base && <button className="btn danger" onClick={() => setAskDelete(true)}>{t('Delete')}</button>}
        <span className="muted fx-editor-note">{t('Test plays the sound on this device and the LEDs on the controller{extra}.', { extra: off.length > 1 ? t(', although {what} are off in the menu', { what: off.join(` ${t('and')} `) }) : off.length > 0 ? t(', although {what} is off in the menu', { what: off[0]! }) : '' })}</span>
        <button className="btn" disabled={!canTest} onClick={() => testRule(r)}>{Icon.play(16)}{t('Test whole rule')}</button>
      </footer>

      {createPortal(<>
        {sheet === 'trigger' && <TriggerPicker wide={wide} onClose={() => setSheet(null)} onPick={t => { set({ triggers: [...r.triggers, t] }); setChip(r.triggers.length); }} />}
        {sheet === 'sound' && <SoundPicker d={d} wide={wide} taken={r.sounds} onClose={() => setSheet(null)} onPick={id => set({ sounds: [...r.sounds, id] })} />}
        {sheet === 'preset' && (
          <PresetPicker d={d} wide={wide} value={r.led?.preset ?? null} none={r.led ? t('No LEDs') : null} onClose={() => setSheet(null)}
            onPick={id => set({ led: id === null ? null : { preset: id, seconds: r.led?.seconds ?? 1 } })} />
        )}
        {askDelete && (
          <Dialog title={t('Delete this rule?')} onClose={() => setAskDelete(false)} actions={<>
            <button className="btn" onClick={() => setAskDelete(false)}>{t('Keep')}</button>
            <button className="btn danger" onClick={remove}>{t('Delete')}</button>
          </>}>
            <p>{t('{name} stops playing. Its sounds stay in the library.', { name: (r.name ? ruleName(r) : whenText(r)) || t('This rule') })}</p>
          </Dialog>
        )}
      </>, document.body)}
    </div>
  );
}

/**
 * The editor in a large window over the table on the laptop, over the whole screen on the phone. Escape and a tap beside
 * the window close it, unless a picker or dialog is open on top.
 */
export function RuleModal({ d, rule, wide }: { d: EffectsData; rule: Rule | null; wide: boolean }) {
  const content = useRef<HTMLDivElement>(null);
  usePopupFit(content, 'parent');
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('.scrim') && go('/effects/rules');
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  return (
    <div className="fx-modal" role="dialog" aria-modal="true" aria-label={rule ? (rule.name ? ruleName(rule) : whenText(rule)) : t('New rule')}
      onClick={e => e.target === e.currentTarget && go('/effects/rules')}>
      <div ref={content} className="fx-modal-body"><RuleEditor d={d} rule={rule} wide={wide} /></div>
    </div>
  );
}
