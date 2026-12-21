// Glass's scene (docs/GRY.md#glass, mockup D1 AB2, D3 B, D4 B): the glass with blue water, each visit's pour a layer lightly
// tinted in the thrower's colour with their avatar beside it, the top 30% fogged so the capacity stays hidden, the
// “All 3 darts!” stamp, and on an overflow a wave over the whole screen.
import type { CSSProperties } from 'react';
import { useId } from 'react';
import { createPortal } from 'react-dom';
import { FOG } from '../../../games/glass.ts';
import { Avatar, useFaces } from '../components/Avatar.tsx';
import { playerColor } from '../components/Compare.tsx';
import { t } from '../i18n.ts';
import type { MiniMatch } from '../match.ts';

type GlassMatch = Extract<MiniMatch, { game: 'glass' }>;

// The glass on a 400 × 510 drawing: rim from xl to xr at `top`, foot from bl to br at `bot`.
const G = { top: 40, bot: 470, xl: 60, xr: 340, bl: 95, br: 305 };
// The water line where the fog starts (games/glass.ts): the view never goes above it.
const f = (n: number) => n.toFixed(1);
const gx = (y: number, right: boolean) => { const k = (y - G.top) / (G.bot - G.top); return right ? G.xr + (G.br - G.xr) * k : G.xl + (G.bl - G.xl) * k; };
const yOf = (fr: number) => G.bot - fr * (G.bot - G.top);
const band = (y1: number, y2: number) => `M${f(gx(y1, false))} ${f(y1)}L${f(gx(y1, true))} ${f(y1)}L${f(gx(y2, true))} ${f(y2)}L${f(gx(y2, false))} ${f(y2)}Z`;
/** A layer this thin gets no avatar: they would stack on each other. */
const MIN_FACE = 0.06;

export function GlassScene({ m }: { m: GlassMatch }) {
  const v = m.view;
  const faces = useFaces(m.roster);
  const id = useId().replace(/[^\w-]/g, '');
  const fogY = yOf(FOG), top = yOf(Math.min(v.level, 1));
  let below = 0;
  const layers = v.layers.map(l => { const from = below; below += l.fraction; return { ...l, from }; });
  const over = v.overflow;
  return (
    <div className="glass-scene">
      <div className="glass">
        <svg viewBox="0 0 400 510" aria-label={t('Glass {n}', { n: v.glass })} role="img">
          <defs>
            <linearGradient id={`w${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5FC8FF" /><stop offset="1" stopColor="#1D6FD1" /></linearGradient>
            <pattern id={`fog${id}`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#2A2A30" /><rect width="5" height="14" fill="#34343B" /></pattern>
          </defs>
          {v.level > 0 && <path d={band(top, G.bot)} fill={`url(#w${id})`} />}
          {layers.map((l, k) => <path key={k} d={band(yOf(l.from + l.fraction), yOf(l.from))} style={{ fill: playerColor(l.player) }} opacity={0.32} />)}
          {v.level > 0 && <path d={`M${f(gx(top, false))} ${f(top)} Q 130 ${f(top - 12)} 200 ${f(top)} T ${f(gx(top, true))} ${f(top)}`} stroke="#BDE9FF" strokeWidth="5" fill="none" />}
          <path d={band(G.top, fogY)} fill={`url(#fog${id})`} opacity={0.95} />
          <text x="200" y={f((G.top + fogY) / 2)} fontSize="64" fontWeight="800" fill="#6E6E75" textAnchor="middle" dominantBaseline="central">?</text>
          {[0.2, 0.4, 0.6].map(fr => <line key={fr} x1={f(gx(yOf(fr), false) + 4)} x2={f(gx(yOf(fr), false) + 30)} y1={f(yOf(fr))} y2={f(yOf(fr))} stroke="#F5F5F5" strokeWidth="3" opacity={0.7} />)}
          <path d={`M${G.xl} ${G.top}L${G.bl} ${G.bot}L${G.br} ${G.bot}L${G.xr} ${G.top}`} fill="none" stroke="#D4D4D8" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
          <line x1={G.bl} x2={G.br} y1={G.bot + 10} y2={G.bot + 10} stroke="#D4D4D8" strokeWidth="14" strokeLinecap="round" />
        </svg>
        {layers.map((l, k) => {
          const mid = l.from + l.fraction / 2;
          if (l.fraction < MIN_FACE || mid > FOG) return null;
          const y = yOf(mid);
          return (
            <span key={k} className="glass-face" style={{ left: `${((gx(y, true) + 34) / 400) * 100}%`, top: `${(y / 510) * 100}%` } as CSSProperties}>
              <Avatar a={faces[l.player]} name={m.roster[l.player].name} size="max(24px, calc(44 * var(--u)))" decorative />
            </span>
          );
        })}
        {v.all3 && !over && v.phase !== 'matchWon' && <div className="glass-stamp">{t('All 3 darts!')}</div>}
      </div>
      {/* The Turn card says “Overflow!”; the flood is the moment itself (D4 in the mockup). In body, so it passes over the Turn card. */}
      {over && createPortal(
        <div key={`${over.player}:${over.glass}`} className="glass-flood" aria-hidden="true">
          <div className="wave" />
          <div className="splash"><b>{t('SPLASH!')}</b><span>{t('{name} overflowed', { name: m.roster[over.player].name })} · −1 ♥</span></div>
        </div>,
        document.body,
      )}
    </div>
  );
}
