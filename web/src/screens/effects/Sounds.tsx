// Sounds tab: the Biblioteka dźwięków as a table with upload, preview and per-file volume.
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { Sound } from '../../../../server/effects/store.ts';
import { Dialog, Icon, toast } from '../../components/ui.tsx';
import { t, tn, tr } from '../../i18n.ts';
import { playFile, playSound } from '../../sound.ts';
import type { EffectsData } from './api.ts';
import { call, ruleName, soundName } from './api.ts';
import { slug } from '../../../../server/effects/slug.ts';
import { builtinSections, fileSections } from './groups.ts';
import { GroupList, SearchField, Sheet, matchesQuery } from './parts.tsx';

// Each file stays in the repo's git history (docs/EFEKTY.md, Konfiguracja w repo).
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_SECONDS = 30;

/** Length of an audio file, measured by the browser before the upload. */
function duration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    a.preload = 'metadata';
    a.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(a.duration);
    };
    a.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('unreadable'));
    };
    a.src = url;
  });
}

const MAX_GROUP = 30;

/** Chips of the groups that exist, plus a field for a new one. Empty means “Other”. */
function GroupField({ d, value, onChange }: { d: EffectsData; value: string; onChange: (g: string) => void }) {
  const existing = fileSections(d.sounds.filter(s => !s.builtin)).filter(s => s.id !== '').map(s => s.title);
  return (
    <div className="section">
      <span className="caps">{t('Group')}</span>
      {existing.length > 0 && (
        <div className="chip-row">
          {existing.map(g => (
            <button key={g} className={`fx-chip ${g.toLowerCase() === value.trim().toLowerCase() ? 'on' : ''}`} onClick={() => onChange(g.toLowerCase() === value.trim().toLowerCase() ? '' : g)}>{g}</button>
          ))}
        </div>
      )}
      <input className="field" aria-label={t('Group')} maxLength={MAX_GROUP} value={value} placeholder={t('New group, or empty for Other')} onChange={e => onChange(e.target.value)} />
    </div>
  );
}

/** A file the browser can read, waiting for its name. */
interface Picked {
  file: File;
  seconds: number;
  url: string;
}

const EXT: Record<string, string> = { 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/ogg': 'ogg' };
const extOf = (f: File) => EXT[f.type] ?? f.name.split('.').pop()?.toLowerCase() ?? 'mp3';

/**
 * Asks for the name before the upload: the name also becomes the file name in the repo, which a later rename keeps
 * (docs/EFEKTY.md, Konfiguracja w repo).
 */
function NameNewSound({ d, picked, wide, onClose }: { d: EffectsData; picked: Picked; wide: boolean; onClose: () => void }) {
  const [name, setName] = useState(() => picked.file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40));
  const [group, setGroup] = useState('');
  const [busy, setBusy] = useState(false);
  // The name from the file is a guess: selected, so typing replaces it.
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    field.current?.focus();
    field.current?.select();
  }, []);
  const clean = name.trim().replace(/\s+/g, ' ');
  const taken = d.sounds.some(s => s.name.toLowerCase() === clean.toLowerCase());
  const upload = async () => {
    if (!clean || busy) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/sounds?name=${encodeURIComponent(clean)}&duration=${Math.ceil(picked.seconds * 1000)}&group=${encodeURIComponent(group.trim())}`, {
        method: 'POST', headers: { 'content-type': picked.file.type.startsWith('audio/') ? picked.file.type : 'application/octet-stream' }, body: picked.file,
      });
      if (!r.ok) {
        toast({ text: ((await r.json().catch(() => ({}))) as { error?: string }).error ?? t('Upload failed'), kind: 'error' });
        return;
      }
      toast({ text: t('Added “{name}”', { name: clean }) });
      d.reload();
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet title={t('Name the new sound')} wide={wide} onClose={onClose}>
      <div className="fx-variant">
        <button className="icon-btn" aria-label={t('Play the new sound')} onClick={() => playFile(picked.url, d.settings.volume / 100)}>{Icon.play(16)}</button>
        <span className="grow">{picked.file.name}</span>
        <span className="muted">{picked.seconds.toFixed(1)} s</span>
      </div>
      <label className="section">
        <span className="caps">{t('Name|fx')}</span>
        <input ref={field} className="field" maxLength={40} value={name} placeholder={t('e.g. Crowd roar')}
          onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && upload()} />
      </label>
      <GroupField d={d} value={group} onChange={setGroup} />
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>
        {clean ? <>{t('File in the repo:')} <b>effects/sounds/{slug(clean)}.{extOf(picked.file)}</b>. {t('Renaming later keeps this file name.')}</> : t('Give it a name people will find.')}
        {taken && ` ${t('A sound with this name already exists.')}`}
      </p>
      <div className="chip-row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn" onClick={onClose}>{t('Cancel')}</button>
        <button className="btn primary" disabled={!clean || busy} onClick={upload}>{busy ? t('Uploading…') : t('Add sound')}</button>
      </div>
    </Sheet>
  );
}

function Upload({ d, wide }: { d: EffectsData; wide: boolean }) {
  const [picked, setPicked] = useState<Picked | null>(null);
  useEffect(() => () => { if (picked) URL.revokeObjectURL(picked.url); }, [picked]);
  const pick = async (file: File) => {
    if (file.size > MAX_BYTES) return toast({ text: t('File is larger than 2 MB'), kind: 'error' });
    let seconds: number;
    try {
      seconds = await duration(file);
    } catch {
      return toast({ text: t('This browser cannot read that file. Use mp3, wav or ogg.'), kind: 'error' });
    }
    if (!(seconds > 0) || seconds > MAX_SECONDS) return toast({ text: t('Sound is longer than 30 s'), kind: 'error' });
    setPicked({ file, seconds, url: URL.createObjectURL(file) });
  };
  return (
    <>
      <label className="btn primary" title={t('mp3, wav or ogg · up to 2 MB and 30 s')}>
        {Icon.plus()}{t('Upload')}
        <input type="file" accept="audio/mpeg,audio/wav,audio/ogg,.mp3,.wav,.ogg" hidden
          onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void pick(f); }} />
      </label>
      {picked && <NameNewSound d={d} picked={picked} wide={wide} onClose={() => setPicked(null)} />}
    </>
  );
}

function SoundMenu({ d, s, wide, onClose }: { d: EffectsData; s: Sound; wide: boolean; onClose: () => void }) {
  const [name, setName] = useState(s.name);
  const [group, setGroup] = useState(s.group);
  const [askDelete, setAskDelete] = useState(false);
  const users = d.rules.filter(r => r.sounds.includes(s.id)).map(r => (r.name ? ruleName(r) : t('Unnamed rule')));
  const save = async () => {
    const patch = { ...(name.trim() && name.trim() !== s.name && { name }), ...(group.trim() !== s.group && { group }) };
    if (Object.keys(patch).length > 0 && !(await call('PUT', `/api/sounds/${s.id}`, patch))) return;
    d.reload();
    onClose();
  };
  if (askDelete) {
    return (
      <Dialog title={t('Delete “{name}”?', { name: s.name })} onClose={onClose} actions={<>
        <button className="btn" onClick={onClose}>{t('Keep')}</button>
        <button className="btn danger" onClick={() => call('DELETE', `/api/sounds/${s.id}`).then(() => { d.reload(); onClose(); })}>{t('Delete')}</button>
      </>}>
        <p>{t('The file is removed from the library and from the laptop.')}</p>
      </Dialog>
    );
  }
  return (
    <Sheet title={s.name} wide={wide} onClose={onClose}>
      <label className="section">
        <span className="caps">{t('Name|fx')}</span>
        <input className="field" value={name} maxLength={40} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && save()} />
      </label>
      <GroupField d={d} value={group} onChange={setGroup} />
      <button className="btn primary block" onClick={save}>{t('Save')}</button>
      <button className="btn danger block" disabled={users.length > 0} onClick={() => setAskDelete(true)}>{t('Delete')}</button>
      {users.length > 0 && <p className="muted" style={{ margin: 0, fontSize: 14 }}>{users.length === 1 ? t('Used by {names}. Take it out of that rule to delete it.', { names: users.join(', ') }) : t('Used by {names}. Take it out of those rules to delete it.', { names: users.join(', ') })}</p>}
    </Sheet>
  );
}

/** A library sound, or a built-in one (docs/EFEKTY.md, Dźwięki wbudowane): the same row without the “⋯” menu. */
function SoundRow({ d, s, wide, onMenu }: { d: EffectsData; s: Sound; wide: boolean; onMenu?: () => void }) {
  const [volume, setVolume] = useState(s.volume);
  useEffect(() => setVolume(s.volume), [s.volume]);
  const commit = () => volume !== s.volume && call('PUT', `/api/sounds/${s.id}`, { volume }).then(d.reload);
  const used = s.usedBy ? tn(s.usedBy, '{n} rule', '{n} rules') : t('not used');
  const info = s.builtin ? tr(s.builtin.info) : `${(s.durationMs / 1000).toFixed(1)} s`;
  return (
    <div className="fx-srow">
      <button className="icon-btn fx-play" aria-label={t('Play {name}', { name: soundName(s) })} onClick={() => playSound(s.url, (d.settings.volume / 100) * (volume / 100))}>{Icon.play(16)}</button>
      <span className="grow"><b>{soundName(s)}</b><span className="muted">{wide ? info : `${info} · ${used}`}</span></span>
      {wide && <span className="muted fx-used">{used}</span>}
      <label className="fx-svol">
        <input type="range" aria-label={t('{name} volume', { name: soundName(s) })} min={0} max={200} step={5} value={volume} onChange={e => setVolume(Number(e.target.value))} onPointerUp={commit} onKeyUp={commit} />
        <span className="muted">{volume}%</span>
      </label>
      {onMenu ? (
        <button className="icon-btn fx-more" aria-label={t('More for {name}', { name: soundName(s) })} onClick={onMenu}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
        </button>
      ) : <span className="fx-more" />}
    </div>
  );
}

/** Your files in your groups, then the built-in sounds in the groups of the map; the tab and the picker share it. */
export function SoundGroups({ sounds, q, persist, row, listClass = 'fx-list' }: {
  sounds: Sound[]; q: string; persist: boolean; row: (s: Sound) => ReactNode; listClass?: string;
}) {
  const files = sounds.filter(s => !s.builtin);
  const builtin = sounds.filter(s => s.builtin);
  // The tab opens your groups and closes the built-in ones; a picker has no chosen sound, so it starts closed (a search opens it).
  const shut = (isBuiltin: boolean) => () => !persist || isBuiltin;
  const list = (items: Sound[]) => <div className={listClass}>{items.map(row)}</div>;
  return (
    <>
      {files.length > 0 && <span className="caps">{t('Your sounds')}</span>}
      <GroupList sections={fileSections(files)} noun={['{n} sound', '{n} sounds']} storeKey={persist ? 'itdarts.fx.groups.sounds' : undefined} searching={!!q} shutByDefault={shut(false)} render={list} />
      {builtin.length > 0 && <span className="caps">{t('Built-in')}</span>}
      <GroupList sections={builtinSections(builtin)} noun={['{n} sound', '{n} sounds']} storeKey={persist ? 'itdarts.fx.groups.builtin' : undefined} searching={!!q} shutByDefault={shut(true)} render={list} />
    </>
  );
}

export function SoundsTab({ d, wide }: { d: EffectsData; wide: boolean }) {
  const [menu, setMenu] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const files = d.sounds.filter(s => !s.builtin);
  const builtin = d.sounds.filter(s => s.builtin);
  const open = files.find(s => s.id === menu);
  const shown = d.sounds.filter(s => matchesQuery(q, soundName(s), s.file, tr(s.builtin?.info ?? ''), s.builtin ? '' : s.group));
  return (
    <div className="fx-col">
      <div className="fx-rules-head">
        {wide && <h2 className="fx-h">{t('Sounds')}</h2>}
        <SearchField value={q} onChange={setQ} placeholder={t('Search sounds')} />
        <Upload d={d} wide={wide} />
      </div>
      <p className="muted fx-hint">{tn(files.length, '{n} file', '{n} files')} · {t('{n} built-in', { n: builtin.length })} · {t('▶ plays on this device · Upload takes mp3, wav or ogg up to 2 MB and 30 s')}</p>
      {files.length === 0 && <p className="muted" style={{ margin: 0 }}>{t('No files yet. Rules pick their sounds from here and from the built-in ones below.')}</p>}
      {q && shown.length === 0 && <p className="muted" style={{ margin: 0 }}>{t('No sound matches “{q}”.', { q })}</p>}
      <SoundGroups sounds={shown} q={q} persist listClass="fx-table"
        row={s => <SoundRow key={s.id} d={d} s={s} wide={wide} onMenu={s.builtin ? undefined : () => setMenu(s.id)} />} />
      {open && <SoundMenu key={open.id} d={d} s={open} wide={wide} onClose={() => setMenu(null)} />}
    </div>
  );
}
