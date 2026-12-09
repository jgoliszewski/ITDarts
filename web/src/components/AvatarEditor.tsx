import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { AvatarSpec, Fig, IconName } from '../../../server/avatar.ts';
import { BEARDS, COVERS_HAIR, DEFAULT_FIG, EARRINGS, GLASSES, HAIRS, HAIR_STYLES, HATS, ICON_NAMES, SKINS, SWATCHES, TOPS, TOP_COLORS } from '../../../server/avatar.ts';
import { initialsOf } from '../match.ts';
import { t } from '../i18n.ts';
import { Avatar, NO_COLOR } from './Avatar.tsx';
import { mix } from './AvatarArt.tsx';
import { SegmentedControl } from './controls.tsx';

const dice = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><rect x="4" y="4" width="16" height="16" rx="4" /><circle cx="9" cy="9" r="1.3" fill="currentColor" /><circle cx="15" cy="15" r="1.3" fill="currentColor" /><circle cx="15" cy="9" r="1.3" fill="currentColor" /><circle cx="9" cy="15" r="1.3" fill="currentColor" /></svg>;

type Kind = AvatarSpec['kind'];
const kinds = (): { value: Kind; label: string }[] => [{ value: 'figure', label: t('Character') }, { value: 'icon', label: t('Icon') }, { value: 'initials', label: t('Initials') }];
type Part = 'head' | 'face' | 'outfit';
const parts = (): { value: Part; label: string }[] => [{ value: 'head', label: t('Hair') }, { value: 'face', label: t('Face') }, { value: 'outfit', label: t('Outfit') }];

/** Everything the editor changes, kept for every kind so switching kinds loses nothing. */
export type Draft = { kind: Kind; color: string | null; icon: IconName; fig: Fig; text: string };
/** Letters equal to the default are not stored: the default stays unique in a lineup, typed ones are the player's. */
export const toSpec = (d: Draft, name: string): AvatarSpec => {
  if (d.kind === 'icon') return { kind: 'icon', color: d.color, icon: d.icon };
  if (d.kind === 'figure') return { kind: 'figure', color: d.color, fig: d.fig };
  const text = d.text.trim().toUpperCase();
  return text && text !== initialsOf([name])[0] ? { kind: 'initials', color: d.color, text } : { kind: 'initials', color: d.color };
};
const fromSpec = (a: AvatarSpec, name: string): Draft => ({
  kind: a.kind, color: a.color, icon: a.kind === 'icon' ? a.icon : 'dart', fig: a.kind === 'figure' ? a.fig : DEFAULT_FIG,
  text: a.kind === 'initials' && a.text ? a.text : initialsOf([name])[0],
});
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];
/** A random character; extras stay rare so most come out plain. */
const randomFig = (): Fig => {
  const hairColor = pick(HAIRS.slice(0, 11));
  return {
    skin: pick(SKINS), hair: pick(HAIR_STYLES), hairColor, top: pick(TOPS), topColor: Math.random() < 0.6 ? 'auto' : pick(TOP_COLORS),
    beard: Math.random() < 0.3 ? pick(BEARDS) : 'none', beardColor: hairColor, glasses: Math.random() < 0.3 ? pick(GLASSES) : 'none',
    earrings: Math.random() < 0.2 ? pick(EARRINGS) : 'none', hat: Math.random() < 0.25 ? pick(HATS) : 'none',
  };
};

/** A row of colours; `taken` ones are crossed out and can't be picked (a player colour belongs to one player). */
export function Swatches({ value, onChange, colors = SWATCHES, label, taken = [], paint = c => c }: {
  value: string | null; onChange: (c: string) => void; colors?: readonly string[]; label: string; taken?: readonly (string | null)[]; paint?: (c: string) => string;
}) {
  return (
    <div className="swatches" role="radiogroup" aria-label={label}>
      {colors.map(c => {
        const off = c !== value && taken.includes(c);
        return <button key={c} type="button" role="radio" aria-checked={c === value} disabled={off} aria-label={off ? t('{color}, taken', { color: c }) : c} title={off ? t('Taken') : undefined}
          style={{ background: paint(c) }} onClick={() => onChange(c)} />;
      })}
    </div>
  );
}

function Choice<T extends string>({ items, value, onChange, render }: { items: readonly T[]; value: T; onChange: (v: T) => void; render: (v: T) => ReactNode }) {
  return <div className="av-choices">{items.map(v => <button key={v} type="button" className="av-choice" aria-pressed={v === value} aria-label={v} title={v} onClick={() => onChange(v)}>{render(v)}</button>)}</div>;
}

const Opt = ({ label, children }: { label: string; children: ReactNode }) => <div className="av-opt"><span className="caps">{label}</span>{children}</div>;

/** The character's parts in three groups, each a row of small previews. */
function FigureOptions({ d, set }: { d: Draft; set: (p: Partial<Draft>) => void }) {
  const [part, setPart] = useState<Part>('head');
  const f = (p: Partial<Fig>) => set({ fig: { ...d.fig, ...p } });
  const mini = (p: Partial<Fig>) => <Avatar a={{ kind: 'figure', color: d.color, fig: { ...d.fig, ...p } }} name="" size="56px" decorative />;
  return (
    <div className="av-opts">
      <div className="av-parts">
        <SegmentedControl label={t('Part')} value={part} options={parts()} onChange={setPart} />
        <button type="button" className="btn" onClick={() => f(randomFig())}>{dice} {t('Random')}</button>
      </div>
      {part === 'head' && <>
        <Opt label={t('Hair')}><Choice items={HAIR_STYLES} value={d.fig.hair} onChange={hair => f({ hair, hat: COVERS_HAIR.includes(d.fig.hat) ? 'none' : d.fig.hat })} render={hair => mini({ hair, hat: 'none' })} /></Opt>
        {/* A beard in the hair's colour follows it; one picked apart (grey beard, dark hair) stays. */}
        <Opt label={t('Hair colour')}><Swatches label={t('Hair colour')} colors={HAIRS} value={d.fig.hairColor} onChange={hairColor => f({ hairColor, beardColor: d.fig.beardColor === d.fig.hairColor ? hairColor : d.fig.beardColor })} /></Opt>
        <Opt label={t('Skin')}><Swatches label={t('Skin')} colors={SKINS} value={d.fig.skin} onChange={skin => f({ skin })} /></Opt>
      </>}
      {part === 'face' && <>
        <Opt label={t('Beard')}><Choice items={BEARDS} value={d.fig.beard} onChange={beard => f({ beard })} render={beard => mini({ beard })} /></Opt>
        <Opt label={t('Beard colour')}><Swatches label={t('Beard colour')} colors={HAIRS} value={d.fig.beardColor} onChange={beardColor => f({ beardColor })} /></Opt>
        <Opt label={t('Glasses')}><Choice items={GLASSES} value={d.fig.glasses} onChange={glasses => f({ glasses })} render={glasses => mini({ glasses })} /></Opt>
        <Opt label={t('Earrings')}><Choice items={EARRINGS} value={d.fig.earrings} onChange={earrings => f({ earrings })} render={earrings => mini({ earrings, hat: 'none' })} /></Opt>
      </>}
      {part === 'outfit' && <>
        <Opt label={t('Hat')}><Choice items={HATS} value={d.fig.hat} onChange={hat => f({ hat })} render={hat => mini({ hat })} /></Opt>
        <Opt label={t('Top')}><Choice items={TOPS} value={d.fig.top} onChange={top => f({ top })} render={top => mini({ top })} /></Opt>
        <Opt label={t('Top colour')}><Swatches label={t('Top colour')} colors={TOP_COLORS} value={d.fig.topColor} onChange={topColor => f({ topColor })} paint={c => (c === 'auto' ? mix(d.color ?? NO_COLOR, '#000', 55) : c)} /></Opt>
      </>}
    </div>
  );
}

function KindOptions({ d, set, name }: { d: Draft; set: (p: Partial<Draft>) => void; name: string }) {
  if (d.kind === 'figure') return <FigureOptions d={d} set={set} />;
  if (d.kind === 'icon') return (
    <div className="av-opts"><Opt label={t('Icon')}>
      <Choice items={ICON_NAMES} value={d.icon} onChange={icon => set({ icon })} render={icon => <Avatar a={{ kind: 'icon', color: d.color, icon }} name={icon} size="52px" decorative />} />
    </Opt></div>
  );
  return (
    <div className="av-opts"><label className="av-opt"><span className="caps">{t('Letters')}</span>
      <input className="field av-letters" value={d.text} maxLength={3} onChange={e => set({ text: e.target.value.toUpperCase() })} aria-label={t('Letters')} />
      <small className="muted">{t('Up to 3. Starts as the first letters of {name}.', { name })}</small>
    </label></div>
  );
}

/**
 * The avatar editor (docs/UI.md, Własne awatary, K2): the preview with the places the avatar shows up, the controls beside it.
 * `taken` are the other players' colours.
 */
export function AvatarEditor({ name, start, taken, context, onSave, onCancel }: {
  name: string; start: AvatarSpec; taken: (string | null)[]; context: (a: AvatarSpec) => ReactNode;
  onSave: (a: AvatarSpec) => void; onCancel: () => void;
}) {
  const [d, setD] = useState<Draft>(() => fromSpec(start, name));
  const set = (p: Partial<Draft>) => setD({ ...d, ...p });
  const spec = toSpec(d, name);
  const shown: AvatarSpec = spec.kind === 'initials' ? { ...spec, text: d.text.trim() || initialsOf([name])[0] } : spec;
  return (
    <div className="av-editor">
      <div className="av-preview" style={{ '--c': d.color ?? NO_COLOR } as CSSProperties}>
        <Avatar a={shown} name={name} size="176px" ring={d.color ?? NO_COLOR} />
        <b>{name}</b>
        <div className="av-context"><span className="caps">{t('Where it shows')}</span>{context(shown)}</div>
      </div>
      <div className="av-controls">
        <SegmentedControl label={t('Avatar')} value={d.kind} options={kinds()} onChange={kind => set({ kind })} />
        <KindOptions d={d} set={set} name={name} />
        <Opt label={t('Colour')}><Swatches label={t('Colour')} value={d.color} taken={taken} onChange={color => set({ color })} /></Opt>
        <div className="av-save"><button type="button" className="btn" onClick={onCancel}>{t('Cancel')}</button><button type="button" className="btn primary" onClick={() => onSave(spec)}>{t('Save')}</button></div>
      </div>
    </div>
  );
}
