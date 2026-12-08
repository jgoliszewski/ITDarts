import type { CSSProperties } from 'react';
import { useLayoutEffect, useRef, useState } from 'react';
import type { TMatch } from '../../../../games/tournament.ts';
import { roundName } from '../../../../games/tournament.ts';
import type { AvatarSpec } from '../../../../server/avatar.ts';
import type { TournamentInfo } from '../../../../server/protocol.ts';
import { Avatar } from '../../components/Avatar.tsx';
import { Icon } from '../../components/ui.tsx';
import { t } from '../../i18n.ts';
import type { BracketGeom } from './logic.ts';
import { bracketLayout, firstTo } from './logic.ts';

/** The phone's bracket in px: it scrolls sideways (variant A of the mockup). */
const PHONE = { colW: 168, gap: 28, row: 40, foot: 28, top: 44 };

/** The kiosk's bracket fills its card: columns share the width, round 1 shares the height (scrolls past 8 matches). */
function kioskGeom(w: number, h: number, rounds: number, first: number) {
  const u = Math.min(innerWidth / 1920, innerHeight / 1080);
  const gap = 40 * u, row = 52 * u, foot = 40 * u, top = 76 * u;
  const colW = Math.min(380 * u, (w - rounds * gap) / (rounds + 1));
  const slot = Math.max(2 * row + foot + 16 * u, (h - top) / first);
  return { colW, gap, row, foot, top, slot };
}

/** The Cup's bracket with lines (variant A): round after round, the winner's place after the final. */
export function Bracket({ info, faces, wide, onStart }: { info: TournamentInfo; faces: AvatarSpec[]; wide: boolean; onStart?: (slot: string) => void }) {
  const v = info.view;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    if (!wide || !box.current) return;
    const el = box.current;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [wide]);

  const first = v.matches.filter(m => m.round === 1).length;
  const g = wide ? kioskGeom(size?.w ?? 1200, size?.h ?? 800, v.rounds, first) : { ...PHONE, slot: 2 * PHONE.row + PHONE.foot + 12 };
  const geom: BracketGeom = { colW: g.colW, gap: g.gap, boxH: 2 * g.row, top: g.top, slot: g.slot };
  const L = bracketLayout(v.matches, v.rounds, geom);
  const sub = (round: number) => (info.game === 'x01' ? firstTo(round === v.rounds && info.finalOptions ? info.finalOptions : info.options) : null);

  const side = (m: TMatch, seed: number | null) => {
    if (seed === null) {
      if (m.state === 'bye') return <div className="tr-mr byer"><span className="q">–</span><span className="nm">{t('Bye')}</span></div>;
      return <div className="tr-mr tbd"><span className="q">?</span><span className="nm">{m.state === 'waiting' ? t('To be decided') : '–'}</span></div>;
    }
    const e = info.entrants[seed - 1];
    const decided = m.state === 'played' || m.state === 'walkover';
    const lose = decided && m.winner !== seed;
    return (
      <div className={`tr-mr ${lose ? 'lose' : ''} ${e.withdrawn ? 'out' : ''} ${decided && m.winner === seed ? 'win' : ''}`}>
        <Avatar a={faces[seed - 1]} name={e.name} left={e.withdrawn} decorative />
        <span className="nm">{e.name}</span>
        {m.legs && <span className="sc num">{m.legs[m.a === seed ? 0 : 1]}</span>}
        {m.state === 'walkover' && m.winner === seed && <span className="wo">{t('W/O')}</span>}
      </div>
    );
  };

  const won = v.winners?.length ? info.entrants[v.winners[0] - 1] : null;
  const fin = L.champion;
  const inner = (
    <div className="tr-bk" style={{ width: L.width, height: L.height, '--row': `${g.row}px`, '--foot': `${g.foot}px` } as CSSProperties}>
      <svg className="tr-lines" width={L.width} height={L.height} fill="none" aria-hidden="true">{L.paths.map((d, i) => <path key={i} d={d} />)}</svg>
      {Array.from({ length: v.rounds }, (_, r) => (
        <div key={r} className="tr-rh" style={{ left: r * (g.colW + g.gap), width: g.colW }}><b>{roundName(r + 1, v.rounds)}</b>{sub(r + 1) && <span>{sub(r + 1)}</span>}</div>
      ))}
      <div className="tr-rh" style={{ left: fin.x, width: g.colW }}><b>{t('Winner')}</b></div>
      {v.matches.map((m, i) => {
        const b = L.boxes[i];
        const ready = m.state === 'ready' && info.status === 'active';
        const style = { left: b.x, top: b.cy - g.row, width: g.colW, height: 2 * g.row + (ready ? g.foot : 0) };
        const rows = <>{side(m, m.a)}{side(m, m.b)}</>;
        const label = `${roundName(m.round, v.rounds)}: ${[m.a, m.b].map(x => (x ? info.entrants[x - 1].name : t('Bye'))).join(` ${t('vs')} `)}`;
        if (ready && onStart) return <button key={m.slot} className="tr-mb ready" style={style} aria-label={t('Start {match}', { match: label })} onClick={() => onStart(m.slot)}>{rows}<span className="tr-mb-foot">{Icon.play(12)}{t('Tap to start')}</span></button>;
        return <div key={m.slot} className={`tr-mb ${ready || m.state !== 'ready' ? m.state : ''}`} style={style} aria-label={label}>{rows}{ready && <span className="tr-mb-foot">{t('Ready')}</span>}</div>;
      })}
      <div className={`tr-champ ${won ? 'won' : ''}`} style={{ left: fin.x, top: fin.cy - g.row, width: g.colW, height: 2 * g.row }}>
        {won
          ? <><Avatar a={faces[won.seed - 1]} name={won.name} decorative /><b>{won.name}</b></>
          : <>{Icon.trophy()}<span>{info.status === 'ended' ? t('Ended early') : t('To be decided')}</span></>}
      </div>
    </div>
  );
  return <div ref={box} className={`tr-bk-wrap ${wide ? 'fill' : 'scroll'}`}>{inner}</div>;
}
