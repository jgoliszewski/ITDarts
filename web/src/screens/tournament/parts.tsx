// Small parts shared by the tournament screens: format icons, the pair of a ready match, the modal box.
import type { ReactNode } from 'react';
import { useRef } from 'react';
import type { TMatch } from '../../../../games/tournament.ts';
import { roundName } from '../../../../games/tournament.ts';
import type { AvatarSpec } from '../../../../server/avatar.ts';
import type { TournamentInfo } from '../../../../server/protocol.ts';
import { Avatar } from '../../components/Avatar.tsx';
import { usePopupFit } from '../../components/popupFit.ts';
import { Icon, useModal } from '../../components/ui.tsx';
import { t } from '../../i18n.ts';

const svg = (d: ReactNode, s = 20) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;

export const TIcon = {
  cup: (s?: number) => svg(<path d="M3 5h7v14H3M10 12h11" />, s),
  league: (s?: number) => svg(<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M3 14h18M9 4v16" /></>, s),
  userMinus: (s?: number) => svg(<><circle cx="9" cy="7" r="4" /><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M16 11h6" /></>, s),
  flag: (s?: number) => svg(<path d="M4 22V4M4 4h13l-2 4 2 4H4" />, s),
  trash: (s?: number) => svg(<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />, s),
  minus: (s?: number) => svg(<path d="M5 12h14" />, s),
};

/** The round of a match as the UI names it: the Cup's round, or “League”. */
export const matchRound = (info: TournamentInfo, m: TMatch) => (info.format === 'cup' ? roundName(m.round, info.view.rounds) : t('League'));

/** Avatars side by side, overlapping. */
export function Stack({ faces }: { faces: { face: AvatarSpec; name: string; left?: boolean }[] }) {
  return <span className="home-stack">{faces.map((f, i) => <Avatar key={i} a={f.face} name={f.name} left={f.left} decorative />)}</span>;
}

/** A ready match: both players and the round; the Pilot starts it with a tap, others only see it. */
export function ReadyRow({ info, m, faces, sub, onStart }: { info: TournamentInfo; m: TMatch; faces: AvatarSpec[]; sub?: string; onStart?: () => void }) {
  const a = info.entrants[m.a! - 1], b = info.entrants[m.b! - 1];
  const inner = <>
    <Stack faces={[{ face: faces[m.a! - 1], name: a.name }, { face: faces[m.b! - 1], name: b.name }]} />
    <span className="home-t"><b>{t('{a} vs {b}', { a: a.name, b: b.name })}</b><small>{sub ?? matchRound(info, m)}</small></span>
  </>;
  if (!onStart) return <div className="tr-rm">{inner}</div>;
  return <button className="tr-rm" aria-label={t('Start {a} vs {b}', { a: a.name, b: b.name })} onClick={onStart}>{inner}<span className="go">{Icon.play()}</span></button>;
}

/** A centred dialog on the big screen, a bottom sheet on the phone (docs/UI.md, wzorce dialogów). */
export function Modal({ title, wide, onClose, children, actions }: { title: string; wide: boolean; onClose: () => void; children: ReactNode; actions: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useModal(box, onClose);
  usePopupFit(box, wide ? 'center' : 'bottom');
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div ref={box} tabIndex={-1} className={`${wide ? 'dialog' : 'sheet'} tr-modal`} role="dialog" aria-modal="true" aria-label={title}>
        {!wide && <div className="grab" />}
        <h2>{title}</h2>
        {children}
        <div className="actions">{actions}</div>
      </div>
    </>
  );
}
