// New match parts (docs/UI.md, Start i koniec meczu): the steps, game pills, player cards, the lineup slots, who throws
// first and the stepper.
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { GameId } from '../../../games/index.ts';
import type { BullOff } from '../../../games/x01/rules.ts';
import type { AvatarSpec } from '../../../server/avatar.ts';
import { m, t, tr } from '../i18n.ts';
import { Avatar } from './Avatar.tsx';
import { SegmentedControl } from './controls.tsx';
import { teamName } from '../../../games/teams.ts';
import { GameIcon } from './GameIcon.tsx';
import { HOLD_MS, createHold, mustHold } from './interaction.ts';
import { Icon } from './primitives.tsx';

/** Game → Players → Options; the done steps are buttons back, the steps ahead are not (Q10). */
export function Steps({ steps, at, onGo }: { steps: { label: string }[]; at: number; onGo: (i: number) => void }) {
  return (
    <nav className="ns-steps" aria-label={t('Steps')}>
      {steps.map((s, i) => (
        <button key={s.label} className={i < at ? 'done' : i === at ? 'cur' : ''} disabled={i >= at} aria-current={i === at ? 'step' : undefined} onClick={() => onGo(i)}>
          <span className="n">{i < at ? Icon.check() : i + 1}</span><span className="l">{s.label}</span>
        </button>
      ))}
    </nav>
  );
}

export function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="stepper">
      <button aria-label={t('Fewer {label}', { label })} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="num">{value}</span>
      <button aria-label={t('More {label}', { label })} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </div>
  );
}

/** A stepper with its sentence on the left, e.g. “First to 3 legs”, in the box of the option it belongs to. */
export function StepperRow({ children, ...stepper }: { children: ReactNode; value: number; min: number; max: number; label: string; onChange: (v: number) => void }) {
  return <div className="ns-step-row"><span>{children}</span><Stepper {...stepper} /></div>;
}

/** A game on the Game step: icon and name; the picked one is orange. A tap only changes the preview. */
export function GamePill({ game, name, on, onPick }: { game: GameId; name: string; on: boolean; onPick: () => void }) {
  return (
    <button className={`ns-pill ${on ? 'on' : ''}`} aria-pressed={on} onClick={onPick}>
      <GameIcon game={game} stroke={1.8} /><span>{name}</span>
    </button>
  );
}

/** The button of a player tile: a tap picks or takes out, except that adding Maciej takes a 3 s hold (`mustHold`). */
export function PlayerButton({ name, on, onPick, ...button }: { name: string; on: boolean; onPick: () => void } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'name' | 'onClick'>) {
  const pick = useRef(onPick);
  useEffect(() => { pick.current = onPick; });
  const [hold] = useState(() => createHold(HOLD_MS, () => pick.current()));
  useEffect(() => hold.cancel, [hold]);
  const slow = !on && mustHold(name);
  return (
    <button {...button} aria-pressed={on}
      onPointerDown={e => hold.down(slow && e.button === 0)} onPointerUp={hold.cancel} onPointerLeave={hold.cancel} onPointerCancel={hold.cancel}
      // A long press on a touchscreen opens the browser's menu, which would end the hold.
      onContextMenu={e => { if (mustHold(name)) e.preventDefault(); }}
      onClick={() => { if (!hold.endsHold() && !slow) onPick(); }} />
  );
}

/** A player on the Players step: big avatar, name, “Guest”, and a tick that pops in once picked. A full lineup locks the rest. */
export function PlayerCard({ name, face, guest, on, locked, onToggle }: { name: string; face: AvatarSpec; guest: boolean; on: boolean; locked: boolean; onToggle: () => void }) {
  return (
    <PlayerButton name={name} on={on} onPick={onToggle} className={`ns-card ${on ? 'on' : ''} ${locked ? 'locked' : ''}`} aria-disabled={locked || undefined}>
      <Avatar a={face} name={name} decorative />
      <span className="ns-card-n"><span>{name}</span>{guest && <small>{t('Guest')}</small>}</span>
      <span className="chk" aria-hidden><span className="tick">{Icon.check()}</span></span>
    </PlayerButton>
  );
}

/** “2 / 8” and what is needed or what a tap does now. */
export function LineupHead({ n, max, hint, need }: { n: number; max: number; hint: string; need: boolean }) {
  return (
    <div className="ns-lineup-h">
      <span className="caps">{t('Lineup')}</span>
      <b className="num">{n} / {max}</b>
      <span className={`ns-hint ${need ? 'need' : ''}`}>{hint}</span>
    </div>
  );
}

/**
 * As many slots as the game takes (Free throw 1, Hare and Hounds 2, X01 8), four in a row. Empty slots the game still
 * needs are dashed orange with “Needed”; a filled slot takes its player out on a tap.
 */
export function LineupSlots({ max, min, players, onTake }: { max: number; min: number; players: { key: string; name: string; face: AvatarSpec }[]; onTake: (i: number) => void }) {
  return (
    <div className="ns-slots">
      {Array.from({ length: max }, (_, i) => {
        const p = players[i];
        if (p) return (
          <button key={p.key} className="ns-slot full" aria-label={t('Take {name} out', { name: p.name })} onClick={() => onTake(i)}>
            <Avatar a={p.face} name={p.name} decorative /><span className="ns-slot-n">{p.name}</span>
          </button>
        );
        return <span key={`e${i}`} className={`ns-slot ${i < min ? 'need' : ''}`}><span className="ns-empty" /><span className="ns-slot-n">{i < min ? t('Needed') : ''}</span></span>;
      })}
    </div>
  );
}

export type ThrowFirstOption<T extends string> = { value: T; label: string; text: string; icon: ReactNode };

const ico = (c: ReactNode) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{c}</svg>;
/** Who throws first: the BullOff value ('off' is Random), its name, one sentence and an icon. */
export const THROW_FIRST: ThrowFirstOption<BullOff>[] = [
  { value: 'off', label: m('Random'), text: m('Order drawn when the match starts.'), icon: ico(<><rect x="4" y="4" width="16" height="16" rx="3" /><circle cx="9" cy="9" r="1" fill="currentColor" /><circle cx="15" cy="15" r="1" fill="currentColor" /><circle cx="15" cy="9" r="1" fill="currentColor" /><circle cx="9" cy="15" r="1" fill="currentColor" /></>) },
  { value: 'closest', label: m('Closest'), text: m('Bull-off: closest to the bull throws first.'), icon: ico(<><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></>) },
  { value: 'pdc', label: m('PDC'), text: m('Bull-off by PDC rules, a bull re-throws.'), icon: ico(<><circle cx="12" cy="12" r="8" /><path d="M12 7v10M7 12h10" /></>) },
];

/** The caption over who-throws-first, with “With 2 or more players” always in place so nothing moves. */
export function ThrowFirstHead({ off, teams = false }: { off: boolean; teams?: boolean }) {
  return <div className="ns-th"><span className="caps" id="tf-label">{t('Who throws first')}</span><span className={`ns-th-note ${off || teams ? 'shown' : ''}`}>{teams && !off ? t('One dart per team') : t('With 2 or more players')}</span></div>;
}

/**
 * Who throws first as cards on a sliding pick: the light card moves to the tapped one; arrows move it too. Every card
 * keeps its text; below 2 players the group only dims, so nothing changes size.
 */
export function ThrowFirst<T extends string>({ value, options, disabled, onChange }: { value: T; options: ThrowFirstOption<T>[]; disabled: boolean; onChange: (v: T) => void }) {
  const at = options.findIndex(o => o.value === value);
  return (
    <div className={`ns-slide ${disabled ? 'off' : ''}`} role="radiogroup" aria-labelledby="tf-label" style={{ '--i': at, '--n': options.length } as CSSProperties}
      onKeyDown={e => {
        const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (!d || disabled) return;
        e.preventDefault();
        const next = options[(at + d + options.length) % options.length].value;
        onChange(next);
        (e.currentTarget.querySelector(`[data-v="${next}"]`) as HTMLElement | null)?.focus();
      }}>
      {options.map((o, k) => <span key={`bg${o.value}`} className="ns-slide-bg" style={{ '--k': k + 1 } as CSSProperties} />)}
      <span className="ns-slide-ind" aria-hidden />
      {options.map((o, k) => (
        <button key={o.value} data-v={o.value} role="radio" aria-checked={value === o.value} tabIndex={value === o.value ? 0 : -1}
          disabled={disabled} style={{ '--k': k + 1 } as CSSProperties} onClick={() => onChange(o.value)}>
          <span className="ic">{o.icon}</span><span className="tx"><b>{tr(o.label)}</b><span>{tr(o.text)}</span></span>
        </button>
      ))}
    </div>
  );
}

/** Who throws first in a team match: the same choices, told of teams (docs/DRUZYNY.md#kto-zaczyna). */
export const THROW_FIRST_TEAMS: ThrowFirstOption<BullOff>[] = THROW_FIRST.map(o => ({
  ...o,
  text: o.value === 'off' ? m('Starting team drawn at the start.') : o.value === 'closest' ? m('Bull-off: first player of each team.') : m('Bull-off by PDC rules, first player of each team.'),
}));

/** Teams Off / 2 / 3 / 4 in the lineup card; below 3 players it only dims, with its note in place. */
export function TeamsSwitch({ value, off, onChange }: { value: number; off: boolean; onChange: (k: number) => void }) {
  return (
    <div className={`ns-teams ${off ? 'off' : ''}`}>
      <span className="caps">{t('Teams')}</span>
      <div className="ns-teams-c" inert={off}>
        <SegmentedControl label={t('Teams')} value={off ? 0 : value} options={[{ value: 0, label: t('Off') }, { value: 2, label: '2' }, { value: 3, label: '3' }, { value: 4, label: '4' }]} onChange={onChange} />
      </div>
      {off && <span className="ns-th-note shown">{t('With 3 or more players')}</span>}
    </div>
  );
}

/**
 * A pill per team in its colour: number, name from the names, overlapping avatars. A tap on a player moves him to the
 * next team; an empty team says so. Shuffle teams is on the Players step only.
 */
export function TeamPills({ teams, onMove, onShuffle }: { teams: { key: string; name: string; face: AvatarSpec }[][]; onMove: (key: string) => void; onShuffle?: () => void }) {
  return (
    <>
      {teams.map((ps, s) => (
        <div key={s} className={`ns-team ${ps.length ? '' : 'empty'}`} style={{ '--c': `var(--p${s + 1})` } as CSSProperties}>
          <span className="ns-team-no num">{s + 1}</span>
          <span className="ns-team-nm">{ps.length ? teamName(ps.map(p => p.name)) : t('Empty')}</span>
          <span className="ns-team-avs">
            {ps.map(p => (
              <button key={p.key} aria-label={t('Move {name} to team {n}', { name: p.name, n: ((s + 1) % teams.length) + 1 })} onClick={() => onMove(p.key)}>
                <Avatar a={p.face} name={p.name} decorative />
              </button>
            ))}
          </span>
        </div>
      ))}
      {onShuffle && <button className="btn ghost ns-shuffle" onClick={onShuffle}>{t('Shuffle teams')}</button>}
    </>
  );
}
