// Parts of the three-column game screen (docs/UI.md, Ekran wyników, ADR 0005): lives, the checkout route, the strip with
// This turn, the player tile, the record panel, the attempt bar and the target axis. They only draw; what they show comes
// from tiles.ts and records.ts.
import type { CSSProperties, ReactNode } from 'react';
import { useLayoutEffect, useRef, useState } from 'react';
import { LIVES } from '../../../games/121.ts';
import { t } from '../i18n.ts';
import type { AttemptDart, AxisRow, PanelCell } from '../records.ts';
import type { Cell } from '../tiles.ts';
import { stepOf } from './interaction.ts';
import { Pips } from './PlayerRow.tsx';
import type { RouteInput, RouteShow } from './route.ts';
import { nextRoute, sameShow } from './route.ts';
import { RouteAnimator } from './routeAnim.ts';

/** A filled heart: outlines were unreadable from the oche (docs/UI.md, Serca, from 2026-12-04). */
const HEART = <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4h2c.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" /></svg>;

/**
 * Lives (3 unless `max` says otherwise): filled hearts, red while left and dim once lost. `losing` shakes the heart a failed
 * attempt is about to take while the visit is still held on screen; hearts a refill gives back pop in (docs/GRY.md#121).
 */
export function Hearts({ lives, max = LIVES, losing = false }: { lives: number; max?: number; losing?: boolean }) {
  const prev = useRef(lives);
  const gained = lives > prev.current ? prev.current : lives;
  prev.current = lives;
  return (
    <div className="hearts" aria-label={t('{lives} of {max} lives', { lives, max })}>
      {Array.from({ length: max }, (_, i) => {
        const gain = i >= gained && i < lives;
        return (
          <span key={gain ? `${i}-${lives}` : i} className={`${i < lives ? 'on' : ''} ${losing && i === lives - 1 ? 'losing' : ''} ${gain ? 'gain' : ''}`}>
            {HEART}
          </span>
        );
      })}
    </div>
  );
}

/**
 * The route block (docs/UI.md, Checkout i Setup): the checkout with the second route under it ("or T15 · D18"), or Setup darts
 * with what they leave. Hits stay green in place, a bust turns it red until the next visit, every change flips like a
 * departure-board flap (routeAnim.ts). The block keeps its height when empty, so nothing under it jumps.
 */
export function RouteHint({ checkout, setup = null, alt = null, thrown, bust = false, done = false }: Omit<RouteInput, 'setup' | 'alt' | 'bust' | 'done'> & Partial<RouteInput>) {
  const ref = useRef<HTMLDivElement>(null);
  const motion = useRef<RouteAnimator | null>(null);
  const prev = useRef<RouteShow | null>(null);
  const input: RouteInput = { checkout, setup, alt, thrown, bust, done };
  const key = JSON.stringify(input);
  useLayoutEffect(() => {
    motion.current ??= new RouteAnimator(ref.current!);
    const { show, ev, missed } = nextRoute(prev.current, input);
    if (prev.current && sameShow(prev.current, show)) return;
    prev.current = show;
    motion.current.update(show, ev, missed);
  }, [key]);
  return (
    <div className="route" ref={ref}>
      <div className="caps" />
      <div className="row num" />
      <div className="sub num" />
    </div>
  );
}

/** The strip under the scene: This turn (the number only, grey at 0, red on a bust) and the three dart tiles. */
export function TurnStrip({ turn, children }: { turn: { text: string; tone: string }; children: ReactNode }) {
  return (
    <div className="strip">
      <div className={`slot sum ${turn.tone}`}><span className="caps">{t('This turn')}</span><span className="num">{turn.text}</span></div>
      {children}
    </div>
  );
}

/** A tile cell or a key value: dots, hearts or text. */
export function CellValue({ cell }: { cell: Cell }) {
  if (cell.dots) return <Pips won={cell.dots.won} of={cell.dots.of} />;
  if (cell.hearts) return <Hearts lives={cell.hearts.lives} max={cell.hearts.max} />;
  return <>{cell.text}</>;
}

interface PlayerTileProps {
  name: string;
  avatar: ReactNode;
  score: { value: string; of: string | null };
  /** Tile A (up to 4 players): the cells under the name. */
  cells: Cell[];
  /** One line (5+ players): the key value next to the name. */
  keys: Cell[];
  progress: number;
  line: boolean;
  active: boolean;
  out: boolean;
  onRemove?: () => void;
  /** A team's colour (docs/DRUZYNY.md#ekran-wyników): a stripe along the tile. */
  color?: string;
}

/**
 * The player tile (docs/UI.md, Kafelek gracza): avatar, name and score, the game's cells under them and a progress bar at the
 * bottom; from 5 players one line with the key value and a thin bar. Sizes follow the tile's height (container queries).
 */
export function PlayerTile({ name, avatar, score, cells, keys, progress, line, active, out, onRemove, color }: PlayerTileProps) {
  const sc = <b className="sc num">{score.value}{score.of && <span className="of"> / {score.of}</span>}</b>;
  const bar = <span className="bar" role="presentation"><i style={{ width: `${(progress * 100).toFixed(1)}%` }} /></span>;
  const content = line
    ? <span className="tmin">{avatar}<span className="nm">{name}</span>{keys.length > 0 && <span className="kv">{keys.map((k, i) => <span key={i}>{k.label && <span className="kl">{k.label}</span>}<CellValue cell={k} /></span>)}</span>}{sc}{bar}</span>
    : <span className="ta">{avatar}<span className="nm">{name}</span>{sc}
        {cells.length > 0 && <span className="cells">{cells.map((c, i) => <span key={i}>{c.label && <span className="cl">{c.label}</span>}<b className="num"><CellValue cell={c} /></b></span>)}</span>}
        {bar}</span>;
  const cls = `pt ${active ? 'on' : ''} ${out ? 'out' : ''} ${line ? 'line' : ''} ${color ? 'team' : ''}`;
  const style = color ? ({ '--c': color } as CSSProperties) : undefined;
  return onRemove
    ? <button type="button" className={cls} style={style} aria-current={active || undefined} aria-label={t('{name}: remove', { name })} onClick={onRemove}>{content}</button>
    : <div className={cls} style={style} aria-current={active || undefined}>{content}</div>;
}

const IC = {
  now: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></svg>,
  pb: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>,
  best: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8" /></svg>,
};

/** The record panel (docs/UI.md, Panel rekordu): this game's number, the PB (Team) and the office best; one button for the records modal. */
export function RecordPanel({ cells, onOpen }: { cells: PanelCell[]; onOpen?: () => void }) {
  const text = cells.map(c => `${c.label} ${c.value ?? t('none')}${c.out ? ` ${t('out of reach')}` : ''}`).join(', ');
  return (
    <button type="button" className="rec3" aria-label={t('Records: {text}', { text })} onClick={onOpen}>
      {cells.map(c => (
        <span key={c.kind} className={`${c.kind} ${c.out ? 'out' : ''}`}>
          {c.kind === 'now' ? IC.now : c.kind === 'pb' ? IC.pb : IC.best}
          <b className="num">{c.value ?? '–'}</b><span className="l">{c.label}</span>
        </span>
      ))}
    </button>
  );
}

/**
 * 121 and Catch 40's attempt (docs/UI.md, Pasek podejścia): the count over a row of darts in visits of three, "Visit N" under
 * each, the current one in orange. On a checkout the used darts go green, on a failed attempt they flash red; a new attempt
 * fades in (`attempt` keys it).
 */
export function AttemptBar({ label, value, unit, visits, now, end, attempt }: { label: string; value: number; unit?: string; visits: AttemptDart[][]; now: number; end: 'out' | 'failed' | null; attempt: string }) {
  return (
    <div className="att">
      <div className="cnt"><span className="caps">{label}</span><b className={`num ${unit ? 'o' : ''}`}>{value}{unit && <small>{unit}</small>}</b></div>
      <div key={attempt} className={`sbar ${end ?? ''}`}>
        {visits.map((v, k) => (
          <div key={k} className={`sv ${k === now ? 'now' : k < now ? 'done' : ''}`}>
            <div className="ss">{v.map((d, i) => <i key={i} className={`num ${d.state}`}>{d.pts ?? ''}</i>)}</div>
            <em>{t('Visit {n}', { n: k + 1 })}</em>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * How the value moved last time. The step holds until the value changes again, so later renders (every snapshot from the
 * server) keep it. Derived state, so the render stays pure under StrictMode (K10/K11 in the motion audit).
 */
function useStep(value: number): number {
  const [last, setLast] = useState(() => stepOf(null, value));
  const next = stepOf(last, value);
  if (next !== last) setLast(next);
  return next.step;
}

const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
const DUR = 600;

/**
 * The target axis along the scene's bottom edge (docs/UI.md, Oś celów), columns of equal width. When the target moves on by
 * one, the columns slide left one column: the first one leaves to the left (`ghost` stands in for it left of the axis), the
 * new one comes in from the right, and the current column's text grows into place. Undo and fixes move it back without animation.
 */
export function TargetAxis({ rows, ghost, target, onOpen }: { rows: AxisRow[]; ghost: AxisRow | null; target: number; onOpen?: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const step = useStep(target);
  const moving = step === 1;
  useLayoutEffect(() => {
    const el = track.current;
    if (!moving || !el || !el.animate) return;
    const w = el.firstElementChild?.nextElementSibling?.getBoundingClientRect().width ?? 0;
    el.animate([{ transform: `translateX(${w}px)` }, { transform: 'none' }], { duration: DUR, easing: EASE });
    // Only when the target changes; the same target keeps still under later snapshots.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  const row = (r: AxisRow, key: string | number, cls = '') => (
    <div key={key} className={`r ${r.state} ${r.t === null ? 'blank' : ''} ${cls}`}>
      <i />
      {r.t !== null && <b className="num">{r.t}</b>}
      {r.note !== null && <small className="num">{r.note}</small>}
      {r.flags.length > 0 && <span className="fls">{r.flags.map(f => (
        <span key={f.kind} className={`fl ${f.kind} ${f.beaten ? 'beaten' : ''}`}
          {...(onOpen ? { role: 'button', tabIndex: 0, onClick: onOpen, onKeyDown: (e: { key: string }) => e.key === 'Enter' && onOpen() } : {})}>
          {f.label}{f.far ? ' →' : ''}{f.beaten ? ' ✓' : ''}
        </span>
      ))}</span>}
    </div>
  );
  return (
    <div className={`vl ${moving ? 'moving' : ''}`} style={{ '--cols': rows.length } as CSSProperties}
      aria-label={`${t('Target {n}', { n: target })}${rows.flatMap(r => r.flags.map(f => `, ${f.label} ${r.t ?? ''}`)).join('')}`}>
      <div ref={track} className="track">
        {ghost ? row(ghost, 'ghost', 'ghost') : <div className="r ghost blank" />}
        {rows.map((r, i) => row(r, r.t ?? `blank-${i}`))}
      </div>
    </div>
  );
}

/** X01: the visits of this leg as bars, each with its score; the open visit is a dashed outline (docs/UI.md, Środek X01). */
export function VisitBars({ visits, current }: { visits: (number | null)[]; current: number | null }) {
  const all = [...visits.map(v => ({ v, cur: false })), ...(current !== null ? [{ v: current, cur: true }] : [])].slice(-8);
  return (
    <div className="bars">
      <span className="caps">{t('This leg')}</span>
      <div className="bw">
        {all.map((b, i) => (
          <div key={i} className={`bx ${b.cur ? 'cur' : ''} ${b.v === null ? 'bust' : ''}`}>
            <b className="num">{b.v === null ? 'BUST' : b.v}</b>
            <i style={{ height: `${(((b.v ?? 0) / 180) * 100).toFixed(0)}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}
