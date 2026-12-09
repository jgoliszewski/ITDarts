// The pictures on a player's avatar (docs/UI.md, Własne awatary): 26 icons in black strokes and the faceless character.
// The parts and their names live in server/avatar.ts, which also checks what a client saves.
import { useId } from 'react';
import type { ReactNode } from 'react';
import type { AvatarSpec, Fig, IconName } from '../../../server/avatar.ts';
import { COVERS_HAIR } from '../../../server/avatar.ts';

const INK = '#17171B';
const dot = (cx: number, cy: number, r = 1) => <circle cx={cx} cy={cy} r={r} fill={INK} />;
/** Simple icons drawn in ink on the colour; 24×24 strokes. */
const ICONS: Record<IconName, ReactNode> = {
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



export const mix = (a: string, b: string, pctA: number) => `color-mix(in srgb, ${a} ${pctA}%, ${b})`;
const topPaint = (f: Fig, color: string) => (f.topColor === 'auto' ? mix(color, '#000', 55) : f.topColor);

/**
 * Hair, beards, glasses and headwear are drawn around a head at (0, 0) with radius 20 and moved onto the real head.
 * Hair and beards are filled with their colour, which is also `currentColor` for strands drawn as strokes.
 */
const SHORT = 'M-20 -1c0-14 9-22 20-22s20 8 20 22c-4-7-10-10-20-10s-16 3-20 10z';
const BUZZ = 'M-19.6 -4c1-11 9-16.6 19.6-16.6S18.6-15 19.6-4c-5-4-11-5.5-19.6-5.5S-14.6-8-19.6-4z';
const LONG_BACK = 'M-22 2c0-16 10-25 22-25s22 9 22 25v26h-9V4h-26v24h-9z';
/** A middle parting, the hair falling to both sides. */
const MIDPART = 'M-20 0c0-13 9-21 20-21s20 8 20 21c-4-6-9-9-15-10l-5-4-5 4c-6 1-11 4-15 10z';
const SIDES = <><path d="M-20 4c-1-9 1-14 5-17l2 4c-2 3-3 7-4 13z" /><path d="M20 4c1-9-1-14-5-17l-2 4c2 3 3 7 4 13z" /></>;
const strand = (d: string, w = 2) => <path d={d} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" />;
const curls = (xs: number[][]) => <>{xs.map(([x, y, r]) => <circle key={`${x},${y}`} cx={x} cy={y} r={r} />)}</>;
/** `back` is behind the body, `front` over it (a braid on the shoulder) and behind the head, `top` over the head. */
function hairParts(h: Fig['hair']): { back?: ReactNode; front?: ReactNode; top?: ReactNode } {
  switch (h) {
    case 'bald': return {};
    case 'thinning': return { top: <>{SIDES}<g opacity="0.7">{strand('M-11 -14c6-4 15-5 22-1', 1.6)}{strand('M-12 -10c7-3 16-3 23 0', 1.6)}</g></> };
    case 'receding': return { top: SIDES };
    case 'buzz': return { top: <path d={BUZZ} /> };
    case 'flattop': return { top: <path d="M-19.6 -4c0-8 .4-14 1.4-20 .3-2 1.6-3 3.6-3h29.2c2 0 3.3 1 3.6 3 1 6 1.4 12 1.4 20-5-4-11-5.5-19.6-5.5S-14.6-8-19.6-4z" /> };
    case 'short': return { top: <path d={SHORT} /> };
    case 'messy': return { top: <path d="M-20 0c-1-10 3-18 8-21l-1-4 5 2 4-5 3 4 5-4 1 5 6-2-2 5c7 4 11 11 11 20-4-7-10-10-20-10S-15-7-20 0z" /> };
    case 'slick': return { top: <><path d="M-20 -2c0-14 9-21 20-21s20 7 20 21c-3-9-10-14-20-14s-17 5-20 14z" /><path d="M-9 -19c6-2 13-1 18 3" fill="none" stroke="#fff" strokeOpacity="0.3" strokeWidth="1.6" strokeLinecap="round" /></> };
    case 'sidepart': return { top: <path d="M-21 1c-1-15 8-24 21-24 11 0 19 7 21 18-9-6-22-4-30-12-3 6-7 12-12 18z" /> };
    case 'quiff': return { top: <><path d={SHORT} /><path d="M-8 -20c5-8 15-10 24-5-4 0-6 2-7 4 4 1 7 4 9 8-8-5-16-6-26-7z" /></> };
    case 'spiky': return { top: <path d="M-20 -2-17-19l7 7 5-12 5 10 6-11 4 12 7-6 3 17c-6-7-12-9-20-9s-14 2-20 9z" /> };
    case 'curtains': return { top: <path d="M-20 -1c0-14 9-22 20-22s20 8 20 22c-3-6-8-9-13-10-3-1-6-4-7-8-1 4-4 7-7 8-5 1-10 4-13 10z" /> };
    case 'curly': return { top: curls([[-16, -9, 7], [-9, -17, 8], [0, -20, 8], [9, -17, 8], [16, -9, 7], [-19, -1, 5], [19, -1, 5]]) };
    case 'afro': return { back: <circle cx="0" cy="-5" r="28" />, top: <path d="M-20 0c0-13 9-21 20-21s20 8 20 21c-5-7-11-10-20-10S-15-7-20 0z" /> };
    case 'mohawk': return { top: <rect x="-5" y="-31" width="10" height="20" rx="5" /> };
    case 'pixie': return { top: <path d="M-21 3c-1-16 8-26 21-26s21 8 21 20c-1 3-2 2-3 0-5-3-10-4-15-3-9 2-17 4-24 9z" /> };
    case 'bob': return { back: <path d="M-23 0c0-15 10-24 23-24s23 9 23 24v15h-9V2h-28v13h-9z" />, top: <path d="M-20 -1c0-12 9-21 20-21s20 9 20 21c-6-4-13-6-20-6s-14 2-20 6z" /> };
    case 'bangs': return { back: <path d="M-23 -2c0-15 10-23 23-23s23 8 23 23v26h-46z" />, top: <path d="M-20.5 -4c0-11 9-19 20.5-19s20.5 8 20.5 19z" /> };
    case 'wavy': return {
      back: <path d="M-24 0c0-16 10-25 24-25s24 9 24 25v10c0 4-3 6-5 4-1 4-5 5-7 2V2h-24v14c-2 3-6 2-7-2-2 2-5 0-5-4z" />,
      top: <path d="M-20 -1c0-12 9-21 20-21s20 9 20 21c-6-3-11-7-14-12-4 6-14 10-26 12z" />,
    };
    case 'long': return { back: <path d={LONG_BACK} />, top: <path d="M-20 -3c2-12 10-18 20-18s18 6 20 18c-6-5-12-7-20-7s-14 2-20 7z" /> };
    case 'sideswept': return { back: <path d={LONG_BACK} />, top: <path d="M-21 8c-2-18 8-31 21-31s21 9 21 21c-3-4-8-6-14-6-9 0-17 6-28 16z" /> };
    case 'longwavy': return {
      back: <path d="M-23 0c0-16 10-25 23-25s23 9 23 25v6c3 4 0 8 1 12s-2 8 0 12c-3 2-7 1-9-1 1-4-1-8 0-12s-1-8 0-12V4h-30v2c1 4-1 8 0 12s-1 8 0 11c-2 2-6 3-9 1 2-4-1-8 0-12s-2-8 1-12z" />,
      top: <path d={MIDPART} />,
    };
    case 'longcurly': return {
      back: curls([[-14, -22, 9], [0, -26, 9], [14, -22, 9], [-24, -10, 8], [24, -10, 8], [-26, 2, 8], [26, 2, 8], [-25, 14, 8], [25, 14, 8], [-21, 25, 7], [21, 25, 7]]),
      top: curls([[-15, -10, 6], [-8, -17, 7], [0, -19, 7], [8, -17, 7], [15, -10, 6]]),
    };
    case 'braids': return {
      back: <>{[-22, 22].flatMap(x => [-4, 3, 10, 17, 24, 31].map(y => <circle key={`${x},${y}`} cx={x} cy={y} r="4.2" />))}</>,
      top: <path d={MIDPART} />,
    };
    case 'sidebraid': return {
      front: <>{curls([[16, 8, 5], [18.5, 15, 5], [20, 22, 5], [20.5, 29, 4.8], [20, 36, 4.4]])}<path d="M17.5 40h5l1.5 6h-8z" /></>,
      top: <path d="M-20 0c0-13 9-21 20-21s20 8 20 21c-3-5-8-9-13-10-7 0-17 3-27 10z" />,
    };
    case 'ponytail': return { back: <path d="M13 -13c11 1 16 12 12 27-2-9-6-13-13-15z" />, top: <path d={SHORT} /> };
    case 'halfup': return { back: <><path d={LONG_BACK} /><circle cx="0" cy="-25" r="6.5" /></>, top: <path d="M-20 -3c2-12 10-18 20-18s18 6 20 18c-6-5-12-7-20-7s-14 2-20 7z" /> };
    case 'bun': return { top: <><circle cx="0" cy="-25" r="8" /><path d={SHORT} /></> };
    case 'spacebuns': return { top: <><circle cx="-13" cy="-21" r="7.5" /><circle cx="13" cy="-21" r="7.5" /><path d={MIDPART} /></> };
    case 'pigtails': return { back: <><circle cx="-24" cy="4" r="7" /><circle cx="24" cy="4" r="7" /></>, top: <path d={SHORT} /> };
  }
}

const MOUSTACHE = 'M-10 9c3-3 7-3 10-1 3-2 7-2 10 1-3 2-7 2-10 0-3 2-7 2-10 0z';
const SHORT_BEARD = 'M-19 4c0 11 8 18 19 18s19-7 19-18c-3 4-9 6-19 6s-16-2-19-6z';
function beardPart(b: Fig['beard']) {
  switch (b) {
    case 'none': return null;
    case 'stubble': return <path d={SHORT_BEARD} opacity="0.35" />;
    case 'pencil': return <path d="M-8 8.5c3-1 5-1 8 0 3-1 5-1 8 0v1.6c-3-1-5-1-8 0-3-1-5-1-8 0z" />;
    case 'moustache': return <path d={MOUSTACHE} />;
    case 'handlebar': return <><path d={MOUSTACHE} />{strand('M-9.5 9.5c-3 .5-5.5-1-5-4M9.5 9.5c3 .5 5.5-1 5-4')}</>;
    case 'walrus': return <path d="M-12 6c4-3 8-3 12-1 4-2 8-2 12 1 1 4-1 8-4 8-3 0-5-2-8-2s-5 2-8 2c-3 0-5-4-4-8z" />;
    case 'horseshoe': return <><path d={MOUSTACHE} /><rect x="-11.5" y="8" width="3.5" height="12" rx="1.7" /><rect x="8" y="8" width="3.5" height="12" rx="1.7" /></>;
    case 'soulpatch': return <path d="M-4 13.5c2.5 1 5.5 1 8 0l-3 6.5h-2z" />;
    case 'goatee': return <><path d={MOUSTACHE} /><path d="M-6 13c1 6 3 9 6 9s5-3 6-9c-2 1-4 2-6 2s-4-1-6-2z" /></>;
    case 'circle': return <path fillRule="evenodd" d="M-9 8c3-3 6-3 9-1 3-2 6-2 9 1 1 6 0 14-9 14s-10-8-9-14zm4 4c1 3 3 5 5 5s4-2 5-5c-2 1-3 1-5 1s-3 0-5-1z" />;
    case 'chinstrap': return <path d="M-20 0c0 13 8 22 20 22s20-9 20-22h-3c-1 10-7 17-17 17S-16 10-17 0z" />;
    case 'mutton': return <><path d={MOUSTACHE} /><path d="M-20 -4h4c0 7 2 11 6 13 2 1 2 3 0 4-5 2-10-1-10-9zM20 -4h-4c0 7-2 11-6 13-2 1-2 3 0 4 5 2 10-1 10-9z" /></>;
    case 'short': return <path d={SHORT_BEARD} />;
    case 'full': return <path d="M-20 -2c0 18 9 29 20 29s20-11 20-29c-2 8-8 13-20 13s-18-5-20-13z" />;
    case 'long': return <path d="M-20 -2c0 12 3 20 8 26 3 6 7 11 12 11s9-5 12-11c5-6 8-14 8-26-2 8-8 13-20 13s-18-5-20-13z" />;
  }
}

const rims = (w: number, node: ReactNode) => <g fill="none" stroke={INK} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round">{node}</g>;
function glassesPart(g: Fig['glasses']) {
  switch (g) {
    case 'none': return null;
    case 'round': return rims(2.6, <><circle cx="-8" cy="2" r="6" /><circle cx="8" cy="2" r="6" /><path d="M-2 2h4" /></>);
    case 'thin': return rims(1.3, <><circle cx="-8" cy="2" r="5.5" /><circle cx="8" cy="2" r="5.5" /><path d="M-2.5 1c1.5-1 3.5-1 5 0" /></>);
    case 'square': return rims(2.6, <><rect x="-15" y="-3" width="12" height="10" rx="2" /><rect x="3" y="-3" width="12" height="10" rx="2" /><path d="M-3 1h6" /></>);
    case 'browline': return <>{rims(4, <path d="M-15 -2h11M4 -2h11" />)}{rims(1.4, <path d="M-15 -1c0 5 2 8 5.5 8s5.5-3 5.5-8M4 -1c0 5 2 8 5.5 8s5.5-3 5.5-8M-4 -1h8" />)}</>;
    case 'cateye': return rims(2.4, <path d="M-18 -6c5 2 10 2 15 2v3c0 4-3 7-7 7s-7-3-7-7c0-2-.5-3-1-5zM18 -6c-5 2-10 2-15 2v3c0 4 3 7 7 7s7-3 7-7c0-2 .5-3 1-5zM-3 0h6" />);
    case 'aviator': return (
      <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
        <path d="M-16 -2h12c.6 0 1 .4 1 1 0 6-3 10-7 10s-7-4-7-10c0-.6.4-1 1-1zM4 -2h12c.6 0 1 .4 1 1 0 6-3 10-7 10s-7-4-7-10c0-.6.4-1 1-1z" fill={INK} fillOpacity="0.7" />
        <path d="M-4 -2h8" fill="none" />
      </g>
    );
    case 'sunglasses': return <g fill={INK}><path d="M-16 -2h13v5a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5z" /><path d="M3 -2h13v5a5 5 0 0 1-5 5h-3a5 5 0 0 1-5-5z" /><rect x="-3" y="-2" width="6" height="2" /></g>;
    case 'eyepatch': return <>{rims(1.6, <path d="M-19.5 -7c9-3 17-3 22-1M13 -3l6.5-4" />)}<ellipse cx="8" cy="1.5" rx="6.5" ry="5.5" fill={INK} /></>;
  }
}

const GOLD = '#F5D63D';
function earringsPart(e: Fig['earrings']) {
  const ears = (node: (x: number) => ReactNode) => <>{[-1, 1].map(s => <g key={s}>{node(s * 20.5)}</g>)}</>;
  switch (e) {
    case 'none': return null;
    case 'studs': return ears(x => <circle cx={x} cy="6" r="2.8" fill={GOLD} stroke={INK} strokeWidth="1" />);
    case 'hoops': return ears(x => <><circle cx={x} cy="10" r="4.4" fill="none" stroke={INK} strokeWidth="3.6" /><circle cx={x} cy="10" r="4.4" fill="none" stroke={GOLD} strokeWidth="1.8" /></>);
    case 'drops': return ears(x => <><path d={`M${x} 5v6`} stroke={INK} strokeWidth="1.4" /><circle cx={x} cy="13.5" r="3.4" fill={GOLD} stroke={INK} strokeWidth="1" /></>);
  }
}

/** Headwear in front of the hair; the headscarf also has a part behind the head, drawn in Figure. */
function hatPart(h: Fig['hat'], top: string) {
  const dark = mix(top, '#000', 60);
  const light = mix(top, '#fff', 75);
  switch (h) {
    case 'none': return null;
    case 'cap': return <g style={{ fill: top }}><path d="M-21 -3c0-12 9-20 21-20s21 8 21 20z" /><path d="M0 -5h27c0 3-3 5-8 5H0z" /></g>;
    case 'beanie': return <g><path d="M-21 -1c0-14 9-22 21-22s21 8 21 22z" style={{ fill: top }} /><rect x="-22" y="-6" width="44" height="7" rx="3" style={{ fill: dark }} /><circle cx="0" cy="-25" r="4.5" fill="#F2F2F2" /></g>;
    case 'bucket': return <g><path d="M-19 -6c0-11 8-18 19-18s19 7 19 18z" style={{ fill: top }} /><path d="M-27 0l7-8h40l7 8c-8 2-17 3-27 3s-19-1-27-3z" style={{ fill: dark }} /></g>;
    case 'beret': return <g style={{ fill: top }}><path d="M-23 -10c-2-9 9-16 24-16s25 6 23 13c-2 4-8 6-15 5-10-2-22 1-32-2z" /><rect x="-1" y="-30" width="3" height="5" rx="1.5" /></g>;
    case 'fedora': return <g><path d="M-17 -8c0-9 2-17 5-19 4 2 8 2 12 0s8-2 12 0c3 2 5 10 5 19z" style={{ fill: top }} /><rect x="-17" y="-12" width="34" height="4" style={{ fill: dark }} /><ellipse cx="0" cy="-7" rx="29" ry="4" style={{ fill: top }} /></g>;
    case 'headband': return <path d="M-18.5 -6A19.5 19.5 0 0 1 18.5 -6" fill="none" stroke="#F2F2F2" strokeWidth="5" />;
    case 'bandana': return <g><path d="M-21 -3c2-13 10-19 21-19s19 6 21 19c-6-3-13-5-21-5s-15 2-21 5z" style={{ fill: top }} /><path d="M19 -6l8 2-1 6-6-4zM19 -6l6 6-4 3-3-6z" style={{ fill: dark }} /></g>;
    case 'headscarf': return <path d="M-21 2c0-14 9-23 21-23s21 9 21 23c-4-9-11-14-21-14s-17 5-21 14z" style={{ fill: light }} />;
    case 'turban': return (
      <g>
        <path d="M-22 0c-2-16 8-28 22-28s24 12 22 28c-6-5-13-7-22-7s-16 2-22 7z" style={{ fill: light }} />
        <path d="M-19 -6c7-9 22-12 35-2M-15 -17c9-3 19 0 26 8" fill="none" style={{ stroke: mix(top, '#fff', 45) }} strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
    case 'kippah': return <path d="M-10 -21c3-5 17-5 20 0-6 1.5-14 1.5-20 0z" style={{ fill: mix(top, '#fff', 70) }} />;
    case 'headphones': return <g><path d="M-23 4a23 23 0 0 1 46 0" fill="none" stroke={INK} strokeWidth="4" /><rect x="-27" y="-2" width="8" height="14" rx="3" fill={INK} /><rect x="19" y="-2" width="8" height="14" rx="3" fill={INK} /></g>;
    case 'crown': return <path d="M-13 -17l3-11 5 6 5-9 5 9 5-6 3 11z" fill={GOLD} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />;
    case 'party': return (
      <g>
        <path d="M-8 -20 1-37l8 17c-5 1.5-12 1.5-17 0z" style={{ fill: top }} />
        <path d="M-5.3 -25c3.5 .8 7.5 .8 11-.3M-2.6 -30.5c2 .4 5 .4 6.5-.2" fill="none" stroke="#F2F2F2" strokeWidth="2" />
        <circle cx="1" cy="-37" r="3" fill={GOLD} />
      </g>
    );
  }
}

const BODY = 'M18 104c3-20 16-29 32-29s29 9 32 29z';
const CREW = 'M41 76.5c2.5 3 5.5 4.5 9 4.5s6.5-1.5 9-4.5';
const WHITE = '#F2F2F2';
/** Details on the top, in the figure's own coordinates; the body's neckline is at (50, 75). */
function topDetail(t: Fig['top'], top: string, skin: string, clip: string) {
  const dark = mix(top, '#000', 65);
  const pale = mix(top, '#fff', 55);
  const clipped = (node: ReactNode) => <g clipPath={`url(#${clip})`}>{node}</g>;
  const crew = <path d={CREW} fill="none" style={{ stroke: dark }} strokeWidth="2.5" strokeLinecap="round" />;
  switch (t) {
    case 'tank': return clipped(<path d="M10 70h28c-1 8-2 14-6 20L10 104zM90 70H62c1 8 2 14 6 20l22 14zM43 74c0 6 3 9 7 9s7-3 7-9z" fill={skin} />);
    case 'tee': return crew;
    case 'vneck': return <path d="M41 76l9 11 9-11z" fill={skin} />;
    case 'stripes': return <>{clipped(<path d="M10 83h80v3H10zM10 90h80v3H10zM10 97h80v3H10z" fill={WHITE} opacity="0.85" />)}{crew}</>;
    case 'collar': return <><path d="M50 84v20" style={{ stroke: dark }} strokeWidth="1.5" /><path d="M40 76l10 7-4 6-8-9zM60 76l-10 7 4 6 8-9z" fill={WHITE} /></>;
    case 'shirt': return (
      <>
        <path d="M44 76l6 7 6-7z" fill={skin} />
        <path d="M50 83v21" style={{ stroke: dark }} strokeWidth="1.5" />
        <g style={{ fill: dark }}><circle cx="52.5" cy="89" r="1.1" /><circle cx="52.5" cy="96" r="1.1" /><path d="M40 75l10 8-4 5-8-9zM60 75l-10 8 4 5 8-9z" /></g>
      </>
    );
    case 'turtleneck': return <><rect x="40.5" y="70" width="19" height="10" rx="4.5" style={{ fill: dark }} /><path d="M44 72v6M50 72v6M56 72v6" style={{ stroke: top }} strokeWidth="1.2" opacity="0.5" /></>;
    case 'hoodie': return <><path d="M30 79c3-5 10-7 20-7s17 2 20 7l-6 5c-3-3-8-4-14-4s-11 1-14 4z" style={{ fill: dark }} /><path d="M45 83v9M55 83v9" style={{ stroke: dark }} strokeWidth="2" strokeLinecap="round" /></>;
    case 'zip': return (
      <>
        <path d="M42 75c2-2 5-3 8-3s6 1 8 3l-1 4c-2-1-4-2-7-2s-5 1-7 2z" style={{ fill: dark }} />
        <path d="M50 77v27" stroke={WHITE} strokeWidth="1.5" />
        {clipped(<path d="M33 79 27 104M67 79l6 25" stroke={WHITE} strokeWidth="3" />)}
      </>
    );
    case 'jersey': return clipped(<path d="M10 87h80v6H10zM10 96h80v3H10z" fill={WHITE} opacity="0.9" />);
    case 'blazer': return (
      <>
        <path d="M42 75h16l-3 29H45z" fill={WHITE} />
        <path d="M44 76.5c2 2 4 3 6 3s4-1 6-3" fill="none" stroke="#c9c9c9" strokeWidth="1.5" />
        <path d="M41 75l7 21-6-2-4-17zM59 75l-7 21 6-2 4-17z" style={{ fill: dark }} />
      </>
    );
    case 'suit': return (
      <>
        <path d="M41 75l9 19 9-19z" fill={WHITE} />
        <path d="M48.5 79h3l1.2 3-1 13-2 2.5-2-2.5-1-13z" fill={INK} />
        <path d="M40 75l10 19-7-1-6-15zM60 75 50 94l7-1 6-15z" style={{ fill: dark }} />
      </>
    );
    case 'scarf': return (
      <>
        <path d="M38 72c4 4 8 5.5 12 5.5s8-1.5 12-5.5l1.5 6c-4 4-9 6-13.5 6s-9.5-2-13.5-6z" style={{ fill: pale }} />
        <path d="M53 81h7l1.5 19h-7z" style={{ fill: pale }} />
        <path d="M54.5 97h6M54.2 94h6" style={{ stroke: top }} strokeWidth="1" />
      </>
    );
  }
}

/** Headwear that hides the hair on top; long hair at the back still shows, except under COVERS_HAIR. */
const HIDES_TOP: readonly Fig['hat'][] = ['cap', 'beanie', 'bucket', 'fedora', 'bandana'];

/** A faceless head floating over the shoulders: flat colours, the head between the old Flat and Big head. */
function Figure({ f, color }: { f: Fig; color: string }) {
  const clip = `fb${useId().replace(/:/g, '')}`;
  const [cx, cy, r] = [50, 41, 21];
  const top = topPaint(f, color);
  const covered = COVERS_HAIR.includes(f.hat);
  const hair = covered ? {} : hairParts(f.hair);
  const local = (node: ReactNode) => <g transform={`translate(${cx} ${cy}) scale(${r / 20})`}>{node}</g>;
  const paint = (c: string, node: ReactNode) => local(<g fill={c} color={c}>{node}</g>);
  return (
    <svg viewBox="0 0 100 100" className="av-fig" aria-hidden>
      <defs><clipPath id={clip}><path d={BODY} /></clipPath></defs>
      {hair.back && paint(f.hairColor, hair.back)}
      <path d={BODY} style={{ fill: top }} />
      {topDetail(f.top, top, f.skin, clip)}
      {hair.front && paint(f.hairColor, hair.front)}
      {f.hat === 'headscarf' && local(<path d="M-25 -2c0-17 11-27 25-27s25 10 25 27v26c0 5-10 10-25 10s-25-5-25-10z" style={{ fill: mix(top, '#fff', 75) }} />)}
      <circle cx={cx} cy={cy} r={r} fill={f.skin} />
      {paint(f.beardColor, beardPart(f.beard))}
      {hair.top && !HIDES_TOP.includes(f.hat) && paint(f.hairColor, hair.top)}
      {local(glassesPart(f.glasses))}
      {local(hatPart(f.hat, top))}
      {local(earringsPart(f.earrings))}
    </svg>
  );
}

/** What sits on the disc: the character, the icon in ink, or the letters. */
export function AvatarArt({ a, text, color }: { a: AvatarSpec; text: string; color: string }) {
  return a.kind === 'initials' ? <>{text}</>
    : a.kind === 'icon' ? <svg viewBox="0 0 24 24" className="av-icon" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICONS[a.icon]}</svg>
    : <Figure f={a.fig} color={color} />;
}
