import { useId, useRef, useState } from 'react';
import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { tabKey } from './interaction.ts';

type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
};

export function Button({ variant = 'secondary', className = '', type = 'button', ...props }: ButtonProps) {
  const tone = variant === 'secondary' ? '' : variant;
  return <button {...props} type={type} className={`btn ui-button ${tone} ${className}`.trim()} />;
}

type IconButtonProps = Omit<ComponentProps<'button'>, 'aria-label'> & { label: string };

export function IconButton({ label, className = '', type = 'button', ...props }: IconButtonProps) {
  return <button {...props} type={type} className={`icon-btn ui-icon-button ${className}`.trim()} aria-label={label} />;
}

type TextFieldProps = Omit<ComponentProps<'input'>, 'children'> & { label: string; error?: string };

export function TextField({ label, error, id, className = '', ...props }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const description = [props['aria-describedby'], error ? errorId : null].filter(Boolean).join(' ');

  return (
    <div className="ui-text-field">
      <label htmlFor={inputId}>{label}</label>
      <input {...props} id={inputId} className={`field ${className}`.trim()}
        aria-invalid={error ? true : props['aria-invalid']} aria-describedby={description || undefined} />
      {error && <span id={errorId} className="ui-field-error">{error}</span>}
    </div>
  );
}

interface SegmentedControlProps<T extends string | number> {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** A single choice with native radio-group keyboard behavior. */
export function SegmentedControl<T extends string | number>({ label, value, options, onChange }: SegmentedControlProps<T>) {
  const groupName = useId();
  const pointerOption = useRef<T | null>(null);
  const [slideTo, setSlideTo] = useState<T | null>(null);
  const selectedIndex = options.findIndex(option => option.value === value);
  const clearPointer = () => { pointerOption.current = null; };

  return (
    <div className="seg ui-segments" role="radiogroup" aria-label={label}
      style={{ '--segment-count': options.length } as CSSProperties}
      onKeyDownCapture={clearPointer} onPointerCancel={clearPointer}>
      {options.map(option => (
        <label key={option.value} onPointerDown={event => {
          if (event.isPrimary && event.button === 0) pointerOption.current = option.value;
        }}>
          <input type="radio" name={groupName} value={option.value} checked={value === option.value}
            onChange={event => {
              setSlideTo(event.nativeEvent.isTrusted && pointerOption.current === option.value ? option.value : null);
              clearPointer();
              onChange(option.value);
            }} />
          <span>{option.label}</span>
        </label>
      ))}
      <SegmentSelection options={options} index={selectedIndex} slide={slideTo === value} />
    </div>
  );
}

function SegmentSelection({ options, index, slide }: {
  options: readonly { value: string | number; label: string }[];
  index: number;
  slide: boolean;
}) {
  if (index < 0) return null;
  return (
    <div className="ui-segment-selection" aria-hidden="true" data-slide={slide || undefined}
      style={{ '--segment-index': index } as CSSProperties}>
      {options.map(option => <span key={option.value}>{option.label}</span>)}
    </div>
  );
}

/** Match the segmented radio styling while preserving tab and panel semantics. */
export function SegmentedTabs<T extends string>({ id, label, value, options, onChange }: {
  id: string;
  label: string;
  value: T;
  options: SegmentedControlProps<T>['options'];
  onChange: (value: T, animate: boolean) => void;
}) {
  const [slideTo, setSlideTo] = useState<T | null>(null);
  const index = options.findIndex(option => option.value === value);
  const select = (next: T, animate: boolean) => {
    if (next === value) return;
    setSlideTo(animate ? next : null);
    onChange(next, animate);
  };
  return (
    <div className="seg ui-segments ui-segment-tabs" role="tablist" aria-label={label}
      style={{ '--segment-count': options.length } as CSSProperties}
      onKeyDown={event => {
        const next = tabKey(event.key, index, options.length);
        if (next === null) return;
        event.preventDefault();
        const choice = options[next].value;
        select(choice, false);
        document.getElementById(`${id}-tab-${choice}`)?.focus();
      }}>
      {options.map(option => (
        <button key={option.value} type="button" role="tab" id={`${id}-tab-${option.value}`}
          aria-selected={value === option.value} tabIndex={value === option.value ? 0 : -1}
          aria-controls={`${id}-panel-${option.value}`} onClick={event => select(option.value, event.detail > 0)}>
          <span>{option.label}</span>
        </button>
      ))}
      <SegmentSelection options={options} index={index} slide={slideTo === value} />
    </div>
  );
}

export function StatusPill({ tone, children }: { tone: 'ready' | 'takeout' | 'offline'; children: ReactNode }) {
  return <span className="pill ui-status" data-status={tone}><span className="dot" aria-hidden="true" />{children}</span>;
}
