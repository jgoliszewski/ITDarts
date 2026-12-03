// New match parts (docs/UI.md, Start i koniec meczu): the steps, game and player tiles, who throws first and the stepper.
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import type { GameId } from '../../../games/index.ts';
import type { BullOff } from '../../../games/x01/rules.ts';
import type { AvatarSpec } from '../../../server/avatar.ts';
import { Avatar } from './Avatar.tsx';
import { GameIcon } from './GameIcon.tsx';
import { Icon } from './primitives.tsx';

/** Game → Players → Options; the done steps are buttons back, the steps ahead are not (Q10). */
export function Steps({ steps, at, onGo }: { steps: { label: string }[]; at: number; onGo: (i: number) => void }) {
  return (
    <nav className="steps" aria-label="Steps">
      {steps.map((s, i) => {
        const inner = <><span className="n">{i < at ? Icon.check() : i + 1}</span><span className="label">{s.label}</span></>;
        return (
          <Fragment key={s.label}>
            {i > 0 && <span className="step-sep" />}
            {i < at
              ? <button className="step done" onClick={() => onGo(i)}>{inner}</button>
              : <span className={`step ${i === at ? 'cur' : ''}`} aria-current={i === at ? 'step' : undefined}>{inner}</span>}
          </Fragment>
        );
      })}
    </nav>
  );
}

export function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="stepper">
      <button aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>−</button>
      <span className="num">{value}</span>
      <button aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>+</button>
    </div>
  );
}

/** A stepper with its name, level with the switches beside it in the options grid. */
export function StepperRow({ title, sub, ...stepper }: { title: string; sub: string; value: number; min: number; max: number; label: string; onChange: (v: number) => void }) {
  return (
    <div className="option-row stepper-row">
      <div><b>{title}</b><div className="muted">{sub}</div></div>
      <Stepper {...stepper} />
    </div>
  );
}

/** A game on the Game step: name, one line about it and the game's icon in the corner; the picked one is orange. */
export function GameTile({ game, name, blurb, on, onPick }: { game: GameId; name: string; blurb: string; on: boolean; onPick: () => void }) {
  return (
    <button className={`game-tile ${on ? 'on' : ''}`} aria-pressed={on} onClick={onPick}>
      <GameIcon game={game} className="tile-icon" stroke={1.25} />
      <b>{name}</b>
      <span>{blurb}</span>
    </button>
  );
}

/** A player on the Players step: avatar, name, “guest” and a tick once picked. */
export function PlayerTile({ name, face, guest, on, onToggle }: { name: string; face: AvatarSpec; guest: boolean; on: boolean; onToggle: () => void }) {
  return (
    <button className={`ptile ${on ? 'on' : ''}`} aria-pressed={on} onClick={onToggle}>
      <Avatar a={face} name={name} decorative /><span className="nm"><span>{name}</span>{guest && <small>Guest</small>}</span><span className="mark">{on && Icon.check(16)}</span>
    </button>
  );
}

export type ThrowFirstOption<T extends string> = { value: T; label: string; text: string; icon: ReactNode };

const ico = (c: ReactNode) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{c}</svg>;
/** Who throws first: the BullOff value ('off' is Random), its name, one sentence and an icon. */
export const THROW_FIRST: ThrowFirstOption<BullOff>[] = [
  { value: 'off', label: 'Random', text: 'Order drawn when the match starts.', icon: ico(<><rect x="4" y="4" width="16" height="16" rx="3" /><circle cx="9" cy="9" r="1" fill="currentColor" /><circle cx="15" cy="15" r="1" fill="currentColor" /><circle cx="15" cy="9" r="1" fill="currentColor" /><circle cx="9" cy="15" r="1" fill="currentColor" /></>) },
  { value: 'closest', label: 'Closest', text: 'Bull-off: closest to the bull throws first.', icon: ico(<><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></>) },
  { value: 'pdc', label: 'PDC', text: 'Bull-off by PDC rules, a bull re-throws.', icon: ico(<><circle cx="12" cy="12" r="8" /><path d="M12 7v10M7 12h10" /></>) },
];

/** Who throws first as a radio group of cards; arrows move the pick. Disabled below 2 players, with the reason as each card's text. */
export function ThrowFirst<T extends string>({ value, options, disabled, onChange }: { value: T; options: ThrowFirstOption<T>[]; disabled: boolean; onChange: (v: T) => void }) {
  return (
    <div className="tf" role="radiogroup" aria-labelledby="tf-label" onKeyDown={e => {
      const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!d || disabled) return;
      e.preventDefault();
      const next = options[(options.findIndex(o => o.value === value) + d + options.length) % options.length].value;
      onChange(next);
      (e.currentTarget.querySelector(`[data-v="${next}"]`) as HTMLElement | null)?.focus();
    }}>
      {options.map(o => (
        <button key={o.value} data-v={o.value} className="tfc" role="radio" aria-checked={!disabled && value === o.value} tabIndex={value === o.value ? 0 : -1}
          disabled={disabled} onClick={() => onChange(o.value)}>
          <span className="ic">{o.icon}</span><span className="tx"><b>{o.label}</b><span>{disabled ? '2+ players' : o.text}</span></span>
        </button>
      ))}
    </div>
  );
}
