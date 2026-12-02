// PROTOTYPE, throwaway, round 4: the player's avatar (character, icon, initials; no photos) and the K2 configurator.
// The character is a faceless head floating over the shoulders, flat, head between Flat and Big head. Enough parts that
// anyone can make themselves: hair, beard, glasses, headwear, top, each with its colours.
import { useId, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { SegmentedControl } from '../../components/controls.tsx';

/** Own colours to pick from; no orange, which stays the app's accent. All light enough for black letters. */
export const SWATCHES = [
  '#E0325F', '#FB7185', '#F472B6', '#E879F9', '#A78BFA', '#818CF8', '#4F8CFF', '#38BDF8', '#16B2C9',
  '#2DD4BF', '#3CCB7F', '#B5E04B', '#F5D63D', '#D4A72C', '#FF7A59', '#E5C9A0', '#F2F2F2', '#8A8F98',
];
const SKINS = ['#FBE6D6', '#F6DCC6', '#EBC2A4', '#D9A27E', '#C68863', '#A06A47', '#7B4D33', '#5A3725'];
const HAIRS = ['#1b1b1f', '#3a2a22', '#6b4226', '#8a4b2a', '#c0622b', '#a8844a', '#e0c27a', '#efe6cf', '#9a9a9a', '#f2f2f2', '#F472B6', '#4F8CFF', '#3CCB7F', '#A78BFA'];
/** `auto` is a dark shade of the avatar's colour. */
const TOP_COLORS = ['auto', '#2B2B33', '#F2F2F2', '#8A8F98', '#E0325F', '#4F8CFF', '#16B2C9', '#3CCB7F', '#F5D63D', '#A78BFA', '#FF7A59'];
export const HAIR_STYLES = ['bald', 'buzz', 'short', 'sidepart', 'quiff', 'spiky', 'curly', 'afro', 'mohawk', 'receding', 'bob', 'long', 'ponytail', 'bun', 'pigtails'] as const;
export const BEARDS = ['none', 'stubble', 'moustache', 'goatee', 'short', 'full'] as const;
export const GLASSES = ['none', 'round', 'square', 'sunglasses'] as const;
export const HATS = ['none', 'cap', 'beanie', 'headband', 'headscarf', 'headphones', 'crown'] as const;
export const TOPS = ['tee', 'vneck', 'hoodie', 'collar', 'jersey'] as const;
const INK = '#17171B';

export type Fig = {
  skin: string; hair: (typeof HAIR_STYLES)[number]; hairColor: string; beard: (typeof BEARDS)[number];
  glasses: (typeof GLASSES)[number]; hat: (typeof HATS)[number]; top: (typeof TOPS)[number]; topColor: string;
};
export const DEFAULT_FIG: Fig = { skin: SKINS[2], hair: 'short', hairColor: HAIRS[1], beard: 'none', glasses: 'none', hat: 'none', top: 'tee', topColor: 'auto' };
/** A character from the default with some parts changed. */
export const fig = (p: Partial<Fig>): Fig => ({ ...DEFAULT_FIG, ...p });
export type IconName = keyof typeof ICONS;
export type AvatarSpec =
  | { kind: 'initials'; color: string; text?: string }
  | { kind: 'icon'; color: string; icon: IconName }
  | { kind: 'figure'; color: string; fig: Fig };

/* ------------------------------------------------------------------ icons */

const dot = (cx: number, cy: number, r = 1) => <circle cx={cx} cy={cy} r={r} fill={INK} />;
/** Simple icons drawn in ink on the colour; 24×24 strokes. */
const ICONS = {
  dart: <><path d="M4 20 14 10" /><path d="M14 10l1.5-4.5L20 4l-1.5 4.5z" /><path d="M6 18l-2 .5.5-2" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" />{dot(12, 12, 1.5)}</>,
  trophy: <><path d="M7 4h10v4a5 5 0 0 1-10 0z" /><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8" /></>,
  crown: <path d="M4 18h16l1-10-5 4-4-7-4 7-5-4z" />,
  star: <path d="m12 3 2.6 5.8 6.4.6-4.8 4.3 1.4 6.3L12 16.8 6.4 20l1.4-6.3L3 9.4l6.4-.6z" />,
  flame: <path d="M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3 0-5 1-8z" />,
  bolt: <path d="M13 2 5 14h6l-1 8 8-12h-6z" />,
  rocket: <><path d="M12 3c4 2 6 6 6 10l-3 3H9l-3-3c0-4 2-8 6-10z" /><circle cx="12" cy="9.5" r="1.8" /><path d="M10 19l2 2 2-2" /></>,
  diamond: <><path d="M6 4h12l3 5-9 11L3 9z" /><path d="M3 9h18M9 4l3 16 3-16" /></>,
  heart: <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z" />,
  mountain: <><path d="M3 19 9 9l4 6 3-4 5 8z" /><path d="M7.5 11.5 9 13l1.5-1.5" /></>,
  leaf: <><path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z" /><path d="M5 19 13 11" /></>,
  anchor: <><circle cx="12" cy="5" r="2" /><path d="M12 7v13M5 13a7 7 0 0 0 14 0M8 10h8" /></>,
  coffee: <><path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" /><path d="M16 10h2a2 2 0 0 1 0 4h-2M9 3v3M12 3v3" /></>,
  pint: <><path d="M7 4h10l-1 16H8z" /><path d="M7.4 9h9.2" /></>,
  pizza: <><path d="M12 21 3 5c6-3 12-3 18 0z" />{dot(10, 9)}{dot(14, 11)}{dot(12, 15)}</>,
  gamepad: <><path d="M7 8h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5 2l-1-1H9l-1 1a3 3 0 0 1-5-2v-1a4 4 0 0 1 4-4z" /><path d="M8 10v4M6 12h4" />{dot(16, 11)}{dot(18, 13)}</>,
  music: <><path d="M9 18V6l10-2v12" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="16" r="2" /></>,
  paw: <><circle cx="7" cy="10" r="1.8" /><circle cx="10.5" cy="6.5" r="1.8" /><circle cx="14.5" cy="6.5" r="1.8" /><circle cx="18" cy="10" r="1.8" /><path d="M8 17c0-3 2-5 4-5s4 2 4 5-2 3-4 3-4 0-4-3z" /></>,
  cat: <><path d="M5 20V7l4 3.5h6L19 7v13z" />{dot(9.5, 14)}{dot(14.5, 14)}</>,
  ghost: <><path d="M6 20v-9a6 6 0 0 1 12 0v9l-2-2-2 2-2-2-2 2-2-2z" />{dot(10, 11)}{dot(14, 11)}</>,
  skull: <><path d="M6 11a6 6 0 0 1 12 0v4l-2 1v3H8v-3l-2-1z" />{dot(9.5, 12, 1.5)}{dot(14.5, 12, 1.5)}</>,
  bomb: <><circle cx="11" cy="14" r="6" /><path d="M15 9.5 17.5 7M18 4v1.5M20.5 6.5H19M20 4l-1 1" /></>,
  ufo: <><path d="M8 10a4 4 0 0 1 8 0" /><ellipse cx="12" cy="12.5" rx="9" ry="3" /><path d="M8 16l-1 3M16 16l1 3M12 16v3" /></>,
};
const ICON_NAMES = Object.keys(ICONS) as IconName[];

/* ------------------------------------------------------------------ the character */

const mix = (a: string, b: string, pctA: number) => `color-mix(in srgb, ${a} ${pctA}%, ${b})`;
const topPaint = (f: Fig, color: string) => (f.topColor === 'auto' ? mix(color, '#000', 55) : f.topColor);

/** Hair, beards, glasses and headwear are drawn around a head at (0, 0) with radius 20 and moved onto the real head. */
const SHORT = 'M-20 -1c0-14 9-22 20-22s20 8 20 22c-4-7-10-10-20-10s-16 3-20 10z';
function hairParts(h: Fig['hair']): { back?: ReactNode; top?: ReactNode } {
  switch (h) {
    case 'bald': return {};
    case 'buzz': return { top: <path d="M-19.6 -4c1-11 9-16.6 19.6-16.6S18.6-15 19.6-4c-5-4-11-5.5-19.6-5.5S-14.6-8-19.6-4z" /> };
    case 'short': return { top: <path d={SHORT} /> };
    case 'sidepart': return { top: <path d="M-21 1c-1-15 8-24 21-24 11 0 19 7 21 18-9-6-22-4-30-12-3 6-7 12-12 18z" /> };
    case 'quiff': return { top: <><path d={SHORT} /><path d="M-8 -20c5-8 15-10 24-5-4 0-6 2-7 4 4 1 7 4 9 8-8-5-16-6-26-7z" /></> };
    case 'spiky': return { top: <path d="M-20 -2-17-19l7 7 5-12 5 10 6-11 4 12 7-6 3 17c-6-7-12-9-20-9s-14 2-20 9z" /> };
    case 'curly': return { top: <>{[[-16, -9, 7], [-9, -17, 8], [0, -20, 8], [9, -17, 8], [16, -9, 7], [-19, -1, 5], [19, -1, 5]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} />)}</> };
    case 'afro': return { back: <circle cx="0" cy="-5" r="28" />, top: <path d="M-20 0c0-13 9-21 20-21s20 8 20 21c-5-7-11-10-20-10S-15-7-20 0z" /> };
    case 'mohawk': return { top: <rect x="-5" y="-31" width="10" height="20" rx="5" /> };
    case 'receding': return { top: <><path d="M-20 4c-1-9 1-14 5-17l2 4c-2 3-3 7-4 13z" /><path d="M20 4c1-9-1-14-5-17l-2 4c2 3 3 7 4 13z" /></> };
    case 'bob': return { back: <path d="M-23 0c0-15 10-24 23-24s23 9 23 24v15h-9V2h-28v13h-9z" />, top: <path d="M-20 -1c0-12 9-21 20-21s20 9 20 21c-6-4-13-6-20-6s-14 2-20 6z" /> };
    case 'long': return { back: <path d="M-22 2c0-16 10-25 22-25s22 9 22 25v26h-9V4h-26v24h-9z" />, top: <path d="M-20 -3c2-12 10-18 20-18s18 6 20 18c-6-5-12-7-20-7s-14 2-20 7z" /> };
    case 'ponytail': return { back: <path d="M13 -13c11 1 16 12 12 27-2-9-6-13-13-15z" />, top: <path d={SHORT} /> };
    case 'bun': return { top: <><circle cx="0" cy="-25" r="8" /><path d={SHORT} /></> };
    case 'pigtails': return { back: <><circle cx="-24" cy="4" r="7" /><circle cx="24" cy="4" r="7" /></>, top: <path d={SHORT} /> };
  }
}

const MOUSTACHE = 'M-10 9c3-3 7-3 10-1 3-2 7-2 10 1-3 2-7 2-10 0-3 2-7 2-10 0z';
const SHORT_BEARD = 'M-19 4c0 11 8 18 19 18s19-7 19-18c-3 4-9 6-19 6s-16-2-19-6z';
function beardPart(b: Fig['beard']) {
  switch (b) {
    case 'none': return null;
    case 'stubble': return <path d={SHORT_BEARD} opacity="0.35" />;
    case 'moustache': return <path d={MOUSTACHE} />;
    case 'goatee': return <><path d={MOUSTACHE} /><path d="M-6 13c1 6 3 9 6 9s5-3 6-9c-2 1-4 2-6 2s-4-1-6-2z" /></>;
    case 'short': return <path d={SHORT_BEARD} />;
    case 'full': return <path d="M-20 -2c0 18 9 29 20 29s20-11 20-29c-2 8-8 13-20 13s-18-5-20-13z" />;
  }
}

function glassesPart(g: Fig['glasses']) {
  switch (g) {
    case 'none': return null;
    case 'round': return <g fill="none" stroke={INK} strokeWidth="2.6"><circle cx="-8" cy="2" r="6" /><circle cx="8" cy="2" r="6" /><path d="M-2 2h4" /></g>;
    case 'square': return <g fill="none" stroke={INK} strokeWidth="2.6" strokeLinejoin="round"><rect x="-15" y="-3" width="12" height="10" rx="2" /><rect x="3" y="-3" width="12" height="10" rx="2" /><path d="M-3 1h6" /></g>;
    case 'sunglasses': return <g fill={INK}><path d="M-16 -2h13v5a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5z" /><path d="M3 -2h13v5a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5z" /><rect x="-3" y="-2" width="6" height="2" /></g>;
  }
}

/** Headwear in front of the hair; the headscarf also has a part behind the head, drawn in Figure. */
function hatPart(h: Fig['hat'], top: string) {
  switch (h) {
    case 'none': return null;
    case 'cap': return <g style={{ fill: top }}><path d="M-21 -3c0-12 9-20 21-20s21 8 21 20z" /><path d="M0 -5h27c0 3-3 5-8 5H0z" /></g>;
    case 'beanie': return <g><path d="M-21 -1c0-14 9-22 21-22s21 8 21 22z" style={{ fill: top }} /><rect x="-22" y="-6" width="44" height="7" rx="3" style={{ fill: mix(top, '#000', 60) }} /><circle cx="0" cy="-25" r="4.5" fill="#F2F2F2" /></g>;
    case 'headband': return <path d="M-18.5 -6A19.5 19.5 0 0 1 18.5 -6" fill="none" stroke="#F2F2F2" strokeWidth="5" />;
    case 'headscarf': return <path d="M-21 2c0-14 9-23 21-23s21 9 21 23c-4-9-11-14-21-14s-17 5-21 14z" style={{ fill: mix(top, '#fff', 75) }} />;
    case 'headphones': return <g><path d="M-23 4a23 23 0 0 1 46 0" fill="none" stroke={INK} strokeWidth="4" /><rect x="-27" y="-2" width="8" height="14" rx="3" fill={INK} /><rect x="19" y="-2" width="8" height="14" rx="3" fill={INK} /></g>;
    case 'crown': return <path d="M-13 -17l3-11 5 6 5-9 5 9 5-6 3 11z" fill="#F5D63D" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />;
  }
}

const BODY = 'M18 104c3-20 16-29 32-29s29 9 32 29z';
/** Details on the top, in the figure's own coordinates; the body's neckline is at (50, 75). */
function topDetail(t: Fig['top'], top: string, skin: string, clip: string) {
  const dark = mix(top, '#000', 65);
  switch (t) {
    case 'tee': return <path d="M41 76.5c2.5 3 5.5 4.5 9 4.5s6.5-1.5 9-4.5" fill="none" style={{ stroke: dark }} strokeWidth="2.5" strokeLinecap="round" />;
    case 'vneck': return <path d="M41 76l9 11 9-11z" fill={skin} />;
    case 'hoodie': return <><path d="M30 79c3-5 10-7 20-7s17 2 20 7l-6 5c-3-3-8-4-14-4s-11 1-14 4z" style={{ fill: dark }} /><path d="M45 83v9M55 83v9" style={{ stroke: dark }} strokeWidth="2" strokeLinecap="round" /></>;
    case 'collar': return <><path d="M50 84v20" style={{ stroke: dark }} strokeWidth="1.5" /><path d="M40 76l10 7-4 6-8-9zM60 76l-10 7 4 6 8-9z" fill="#F2F2F2" /></>;
    case 'jersey': return <g clipPath={`url(#${clip})`}><path d="M10 87h80v6H10zM10 96h80v3H10z" fill="#F2F2F2" opacity="0.9" /></g>;
  }
}

/** A faceless head floating over the shoulders: flat colours, the head between the old Flat and Big head. */
function Figure({ f, color }: { f: Fig; color: string }) {
  const clip = `fb${useId().replace(/:/g, '')}`;
  const [cx, cy, r] = [50, 41, 21];
  const top = topPaint(f, color);
  const scarf = f.hat === 'headscarf';
  const hair = scarf ? {} : hairParts(f.hair);
  const hidesHair = f.hat === 'cap' || f.hat === 'beanie' || scarf;
  const local = (node: ReactNode) => <g transform={`translate(${cx} ${cy}) scale(${r / 20})`}>{node}</g>;
  return (
    <svg viewBox="0 0 100 100" className="sp-fig" aria-hidden>
      <defs><clipPath id={clip}><path d={BODY} /></clipPath></defs>
      {hair.back && local(<g fill={f.hairColor}>{hair.back}</g>)}
      <path d={BODY} style={{ fill: top }} />
      {topDetail(f.top, top, f.skin, clip)}
      {scarf && local(<path d="M-25 -2c0-17 11-27 25-27s25 10 25 27v26c0 5-10 10-25 10s-25-5-25-10z" style={{ fill: mix(top, '#fff', 75) }} />)}
      <circle cx={cx} cy={cy} r={r} fill={f.skin} />
      {local(<g fill={f.hairColor}>{beardPart(f.beard)}</g>)}
      {hair.top && !hidesHair && local(<g fill={f.hairColor}>{hair.top}</g>)}
      {local(glassesPart(f.glasses))}
      {local(hatPart(f.hat, top))}
    </svg>
  );
}

export const initials = (name: string) => name.slice(0, 2).toUpperCase();

/** What sits on the disc: the character, the icon in ink, or the letters. */
export function AvatarArt({ a, name }: { a: AvatarSpec; name: string }) {
  return a.kind === 'initials' ? <>{a.text || initials(name)}</>
    : a.kind === 'icon' ? <svg viewBox="0 0 24 24" className="sp-icon" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICONS[a.icon]}</svg>
    : <Figure f={a.fig} color={a.color} />;
}

/** The avatar everywhere: a disc in the player's colour with a character, an icon or initials. */
export function Avatar({ a, name, size, ring = false }: { a: AvatarSpec; name: string; size: number; ring?: boolean }) {
  const style = { '--tone': a.color, '--sz': `${size}px` } as CSSProperties;
  return <span className={`avatar sp-av ${a.kind} ${ring ? 'ring' : ''}`} style={style} role="img" aria-label={name} title={name}><AvatarArt a={a} name={name} /></span>;
}

/* ------------------------------------------------------------------ configurator parts */

const dice = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><rect x="4" y="4" width="16" height="16" rx="4" /><circle cx="9" cy="9" r="1.3" fill="currentColor" /><circle cx="15" cy="15" r="1.3" fill="currentColor" /><circle cx="15" cy="9" r="1.3" fill="currentColor" /><circle cx="9" cy="15" r="1.3" fill="currentColor" /></svg>;

type Kind = AvatarSpec['kind'];
const KINDS: { value: Kind; label: string }[] = [{ value: 'figure', label: 'Character' }, { value: 'icon', label: 'Icon' }, { value: 'initials', label: 'Initials' }];
type Part = 'head' | 'face' | 'outfit';
const PARTS: { value: Part; label: string }[] = [{ value: 'head', label: 'Hair' }, { value: 'face', label: 'Face' }, { value: 'outfit', label: 'Outfit' }];

/** Everything the configurator edits, kept for every kind so switching kinds loses nothing. */
type Draft = { kind: Kind; color: string; icon: IconName; fig: Fig; text: string };
const toSpec = (d: Draft): AvatarSpec =>
  d.kind === 'icon' ? { kind: 'icon', color: d.color, icon: d.icon } : d.kind === 'figure' ? { kind: 'figure', color: d.color, fig: d.fig } : { kind: 'initials', color: d.color, text: d.text };
const fromSpec = (a: AvatarSpec, name: string): Draft => ({
  kind: a.kind, color: a.color, icon: a.kind === 'icon' ? a.icon : 'dart', fig: a.kind === 'figure' ? a.fig : DEFAULT_FIG,
  text: a.kind === 'initials' && a.text ? a.text : initials(name),
});
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];
/** A random character; extras stay rare so most come out plain. */
const randomFig = (): Fig => ({
  skin: pick(SKINS), hair: pick(HAIR_STYLES), hairColor: pick(HAIRS.slice(0, 10)), top: pick(TOPS), topColor: Math.random() < 0.6 ? 'auto' : pick(TOP_COLORS),
  beard: Math.random() < 0.3 ? pick(BEARDS) : 'none', glasses: Math.random() < 0.3 ? pick(GLASSES) : 'none', hat: Math.random() < 0.25 ? pick(HATS) : 'none',
});

function Swatches({ value, onChange, colors = SWATCHES, label, paint = c => c }: { value: string; onChange: (c: string) => void; colors?: readonly string[]; label: string; paint?: (c: string) => string }) {
  return (
    <div className="e-swatches" role="radiogroup" aria-label={label}>
      {colors.map(c => <button key={c} role="radio" aria-checked={c === value} aria-label={c} style={{ background: paint(c) }} onClick={() => onChange(c)} />)}
    </div>
  );
}

function Choice<T extends string>({ items, value, onChange, render }: { items: readonly T[]; value: T; onChange: (v: T) => void; render: (v: T) => ReactNode }) {
  return <div className="k-choices">{items.map(v => <button key={v} className="k-choice" aria-pressed={v === value} aria-label={v} title={v} onClick={() => onChange(v)}>{render(v)}</button>)}</div>;
}

/** The character's parts in three groups, each a row of small previews. */
function FigureOptions({ d, set }: { d: Draft; set: (p: Partial<Draft>) => void }) {
  const [part, setPart] = useState<Part>('head');
  const f = (p: Partial<Fig>) => set({ fig: { ...d.fig, ...p } });
  const mini = (p: Partial<Fig>) => <Avatar a={{ kind: 'figure', color: d.color, fig: { ...d.fig, ...p } }} name="" size={56} />;
  const opt = (label: string, node: ReactNode) => <div className="k-opt"><span className="caps">{label}</span>{node}</div>;
  return (
    <div className="k-opts">
      <div className="k-parts">
        <SegmentedControl label="Part" value={part} options={PARTS} onChange={setPart} />
        <button className="btn" onClick={() => f(randomFig())}>{dice} Random</button>
      </div>
      {part === 'head' && <>
        {opt('Hair', <Choice items={HAIR_STYLES} value={d.fig.hair} onChange={hair => f({ hair, hat: d.fig.hat === 'headscarf' ? 'none' : d.fig.hat })} render={hair => mini({ hair, hat: 'none' })} />)}
        {opt('Hair colour', <Swatches label="Hair colour" colors={HAIRS} value={d.fig.hairColor} onChange={hairColor => f({ hairColor })} />)}
        {opt('Skin', <Swatches label="Skin" colors={SKINS} value={d.fig.skin} onChange={skin => f({ skin })} />)}
      </>}
      {part === 'face' && <>
        {opt('Beard', <Choice items={BEARDS} value={d.fig.beard} onChange={beard => f({ beard })} render={beard => mini({ beard })} />)}
        {opt('Glasses', <Choice items={GLASSES} value={d.fig.glasses} onChange={glasses => f({ glasses })} render={glasses => mini({ glasses })} />)}
        {opt('Beard colour', <Swatches label="Beard colour" colors={HAIRS} value={d.fig.hairColor} onChange={hairColor => f({ hairColor })} />)}
      </>}
      {part === 'outfit' && <>
        {opt('Hat', <Choice items={HATS} value={d.fig.hat} onChange={hat => f({ hat })} render={hat => mini({ hat })} />)}
        {opt('Top', <Choice items={TOPS} value={d.fig.top} onChange={top => f({ top })} render={top => mini({ top })} />)}
        {opt('Top colour', <Swatches label="Top colour" colors={TOP_COLORS} value={d.fig.topColor} onChange={topColor => f({ topColor })} paint={c => (c === 'auto' ? mix(d.color, '#000', 55) : c)} />)}
      </>}
    </div>
  );
}

/** The options of one kind: the character's parts, the icons, or the letters. */
function KindOptions({ d, set, name }: { d: Draft; set: (p: Partial<Draft>) => void; name: string }) {
  if (d.kind === 'figure') return <FigureOptions d={d} set={set} />;
  if (d.kind === 'icon') return (
    <div className="k-opts"><div className="k-opt"><span className="caps">Icon</span>
      <Choice items={ICON_NAMES} value={d.icon} onChange={icon => set({ icon })} render={icon => <Avatar a={{ kind: 'icon', color: d.color, icon }} name={icon} size={52} />} />
    </div></div>
  );
  return (
    <div className="k-opts"><label className="k-opt"><span className="caps">Letters</span>
      <input className="field k-letters" value={d.text} maxLength={3} onChange={e => set({ text: e.target.value.toUpperCase() })} aria-label="Letters" />
      <small className="muted">Up to 3. Starts as the first letters of {name}.</small>
    </label></div>
  );
}

/* ------------------------------------------------------------------ K2 */

/** K2 in context: the preview with the places the avatar shows up, the controls beside it. */
export function AvatarConfigurator({ name, start, context }: { name: string; start: AvatarSpec; context: (a: AvatarSpec) => ReactNode }) {
  const [d, setD] = useState<Draft>(() => fromSpec(start, name));
  const set = (p: Partial<Draft>) => setD({ ...d, ...p });
  const spec = toSpec(d);
  return (
    <div className="k2">
      <div className="k2-preview" style={{ '--c': d.color } as CSSProperties}>
        <Avatar a={spec} name={name} size={176} ring />
        <b>{name}</b>
        <div className="k2-context"><span className="caps">Where it shows</span>{context(spec)}</div>
      </div>
      <div className="k2-controls">
        <div className="k-kinds"><SegmentedControl label="Avatar" value={d.kind} options={KINDS} onChange={kind => set({ kind })} /></div>
        <KindOptions d={d} set={set} name={name} />
        <div className="k-opt"><span className="caps">Background</span><Swatches label="Background" value={d.color} onChange={color => set({ color })} /></div>
        <div className="k-save"><button className="btn">Cancel</button><button className="btn primary">Save</button></div>
      </div>
    </div>
  );
}
