// PROTOTYPE, throwaway: the new avatars on the real screens. `components.html?prototype=avatars` shows the catalog's saved
// screens (TV and phone) in frames; inside each frame `patchAvatars` swaps the app's initials for the players' avatars in
// the players' own colours and adds them where we decided they go. DOM patching on purpose: no app code changes.
import { useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SegmentedControl } from '../../components/controls.tsx';
import { Frame } from '../Screens.tsx';
import { SCREENS } from '../screens/states.ts';
import type { AvatarSpec } from './AvatarProto.tsx';
import { AvatarArt, SWATCHES, fig } from './AvatarProto.tsx';
import './stats-proto.css';

/** The players of the saved screens, with the avatars they would have picked. Zosia and Ewa never picked: initials. */
const AVATARS: Record<string, AvatarSpec> = {
  Ania: { kind: 'figure', color: '#E0325F', fig: fig({ skin: '#EBC2A4', hair: 'long', hairColor: '#8a4b2a', top: 'vneck' }) },
  Bartek: { kind: 'figure', color: '#16B2C9', fig: fig({ hair: 'quiff', hairColor: '#3a2a22', beard: 'short', top: 'hoodie' }) },
  Kuba: { kind: 'icon', color: '#F5D63D', icon: 'crown' },
  Ola: { kind: 'figure', color: '#4F8CFF', fig: fig({ skin: '#F6DCC6', hair: 'bun', hairColor: '#e0c27a', glasses: 'round', top: 'collar', topColor: '#2B2B33' }) },
  Maksymilian: { kind: 'figure', color: '#3CCB7F', fig: fig({ skin: '#7B4D33', hair: 'afro', hairColor: '#1b1b1f', hat: 'headphones', top: 'jersey' }) },
  Zosia: { kind: 'initials', color: '#F472B6' },
  Tomek: { kind: 'icon', color: '#FF7A59', icon: 'flame' },
  Ewa: { kind: 'initials', color: '#A78BFA' },
};
/** Anyone else (other catalog names, guests): initials in a colour picked from the name, so it stays the same. */
const hashColor = (name: string) => SWATCHES[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % SWATCHES.length];
export const specOf = (name: string): AvatarSpec => AVATARS[name.split(' ')[0]] ?? { kind: 'initials', color: hashColor(name) };

type Rec = 'podium' | 'pb' | 'both' | 'none';

/* ------------------------------------------------------------------ inside a frame */

/** The match's place colour for a name: its index among the player rows or the summary's names, like playerColor(i). */
function placeColor(name: string) {
  const order = [...document.querySelectorAll('.plist .player-row .name, .p-players .player-row .name, .cmp-names > span, .h-names .ch .n')].map(e => e.textContent?.trim());
  // The catalog's cards have no roster: place 1, like their examples.
  const i = Math.max(0, order.indexOf(name));
  return getComputedStyle(document.documentElement).getPropertyValue(`--p${(i % 4) + 1}`).trim();
}

/** The player's own avatar and colour; `ring` adds the match place colour around it. A player who left goes all grey. */
function dress(el: HTMLElement, name: string, ring: string | null = null) {
  const a = specOf(name);
  const left = el.style.getPropertyValue('--tone').includes('--off');
  el.dataset.proto = '1';
  el.classList.remove('neutral');
  el.classList.add('sp-av', a.kind);
  el.style.setProperty('--tone', left ? 'var(--off)' : a.color);
  el.style.filter = left ? 'grayscale(1)' : '';
  el.style.boxShadow = ring ? `0 0 0 0.08em var(--card), 0 0 0 0.18em ${ring}` : '';
  if (a.kind !== 'initials' || !el.textContent) el.innerHTML = renderToStaticMarkup(<AvatarArt a={a} name={name} />);
}

function newAvatar(name: string, px: number, ring: string | null = null) {
  const av = document.createElement('span');
  av.className = 'avatar proto-added';
  av.title = name;
  av.style.setProperty('--sz', `${Math.round(px)}px`);
  dress(av, name, ring);
  return av;
}
const fontPx = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
const ownText = (el: Element) => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent ?? '').join('').trim();

/** Avatars in front of the names in every `sel`; `size` in multiples of the name's font size. */
function addBefore(sel: string, size: number, opts: { ring?: boolean; cls?: string } = {}) {
  for (const host of document.querySelectorAll<HTMLElement>(sel)) {
    if (host.dataset.protoHost) continue;
    const names = ownText(host).split(' & ').filter(Boolean);
    if (!names.length) continue;
    host.dataset.protoHost = '1';
    if (opts.cls) host.classList.add(opts.cls);
    for (const n of [...names].reverse()) host.prepend(newAvatar(n, fontPx(host) * size, opts.ring ? placeColor(n) : null));
  }
}

function pass(screen: string, rec: Rec) {
  // Avatars the app already has (Cricket when names do not fit, Summary from 3, New match, Record attempt, Killer):
  // the player's own avatar and colour. The stats prototype draws its own (`.sp-av`).
  for (const el of document.querySelectorAll<HTMLElement>('.avatar:not([data-proto]):not(.sp-av)')) if (el.title) dress(el, el.title);
  const x01 = screen.startsWith('x01'), bulloff = screen.startsWith('bulloff');
  // Games other than X01: only the players on the right (rows; Cricket's column heads). No hero, no bull-off. The catalog
  // page (no screen) shows X01 rows, so none there.
  if (screen && !x01 && !bulloff) addBefore('.plist .player-row .name, .p-players .player-row .name', 1.3);
  if (!x01 && !bulloff) addBefore('.h-names .ch .n', 1.2);
  // Leg and match won: own colour with the place colour as a ring.
  addBefore('.result-card .winner', 1.2, { ring: true });
  // Summary: own colour, bigger avatars and names.
  addBefore('.cmp-names > span', 2.4, { cls: 'proto-big' });
  // Record screen (the record card before a game): variants.
  if (rec === 'podium' || rec === 'both') {
    for (const b of document.querySelectorAll<HTMLElement>('.record-podium .podium-step > b')) {
      if (b.dataset.protoHost) continue;
      b.dataset.protoHost = '1';
      b.before(newAvatar(ownText(b), fontPx(b) * (b.parentElement!.classList.contains('p1') ? 3.4 : 2.8)));
    }
  }
  if (rec === 'pb' || rec === 'both') addBefore('.pb-row .who', 2.2);
}

/** Runs on a catalog page or a screen frame: dress every avatar now and after every render. */
export function patchAvatars(params: URLSearchParams) {
  const screen = params.get('screen') ?? '';
  const rec = (params.get('rec') as Rec) || 'both';
  const style = document.createElement('style');
  style.textContent = `.proto-added { vertical-align: middle; margin-right: 0.3em; } .proto-added + .proto-added { margin-left: -0.15em; }
    .proto-big { display: inline-flex; flex-direction: column; align-items: center; gap: 0.2em; font-size: 1.35em; }
    .proto-big .proto-added { margin: 0; }
    .record-podium .podium-step > .proto-added { margin: 0 auto 0.25em; display: grid; }`;
  document.head.append(style);
  let queued = false;
  const run = () => { queued = false; pass(screen, rec); };
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } }).observe(document.body, { childList: true, subtree: true });
  setTimeout(run, 50);
}

/* ------------------------------------------------------------------ the page */

const RECS: { value: Rec; label: string }[] = [{ value: 'podium', label: 'Podium' }, { value: 'pb', label: 'Personal bests' }, { value: 'both', label: 'Both' }, { value: 'none', label: 'None' }];
const NOTE = 'Wszędzie własny kolor gracza. X01 w trakcie gry, bull-off i rekordy w lobby: bez awatarów. Pozostałe gry: tylko kafle graczy po prawej (w Cricket nagłówki kolumn), bez hero. Popup Leg won / Match won: własny kolor z obwódką w kolorze miejsca. Summary: własny kolor, większe awatary i imiona. Record screen (ekran rekordu przed grą, np. „Record screen” na liście): wybierz wariant.';

export function AvatarsInApp() {
  const q = new URLSearchParams(location.search);
  const [screen, setScreen] = useState(q.get('screen') ?? 'atc-intro');
  const [rec, setRec] = useState<Rec>((q.get('rec') as Rec) || 'both');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const src = `?screen=${screen}&theme=${theme}&av=1&rec=${rec}`;
  return (
    <div className="sp-page">
      <div className="sp-bar">
        <b>Prototype · avatars in the app</b>
        <label className="sp-who">Screen <select value={screen} onChange={e => setScreen(e.target.value)}>{SCREENS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <SegmentedControl label="Record screen" value={rec} options={RECS} onChange={setRec} />
        <SegmentedControl label="Theme" value={theme} options={[{ value: 'dark' as const, label: 'Dark' }, { value: 'light' as const, label: 'Light' }]} onChange={setTheme} />
        <p>{NOTE}</p>
      </div>
      <div className="screen-pair ap-pair">
        <Frame key={`k-${src}`} src={src} w={1920} h={1080} title="Scoreboard" />
        <Frame key={`p-${src}`} src={src} w={390} h={844} title="Phone" />
      </div>
    </div>
  );
}
