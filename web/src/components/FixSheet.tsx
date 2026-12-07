import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { Coords, Dart } from '../../../games/darts.ts';
import { label } from '../../../games/darts.ts';
import { t } from '../i18n.ts';
import { Dartboard, dartboardFieldColors } from './Dartboard.tsx';
import { NearbyDarts } from './NearbyDarts.tsx';
import { IconButton, SegmentedControl, SegmentedTabs } from './controls.tsx';
import { Icon, useModal } from './primitives.tsx';
import { usePopupFit } from './popupFit.ts';

export interface FixTarget {
  /** Dart index in the visit. */
  index: number;
  /** What the board read; null when adding a missing dart. */
  dart: Dart | null;
}

const same = (a: Dart | null, n: number, m: number) => !!a && a.n === n && a.m === m;

function Key({ n, m, cur, onPick, bare, fieldColor }: {
  n: number; m: Dart['m']; cur: Dart | null; onPick: (d: Dart) => void; bare?: boolean; fieldColor?: boolean;
}) {
  const d = { n, m };
  const field = fieldColor ? dartboardFieldColors(d) : undefined;
  return (
    <button type="button" className={`key sm ${same(cur, n, m) ? 'on' : ''} ${n === 0 ? 'miss' : ''}`}
      style={field && { backgroundColor: field.fill, color: field.ink }}
      onClick={() => onPick(d)} aria-label={label(d)}>
      <b>{bare ? n : label(d)}</b>
    </button>
  );
}

// Single, Double and Triple are darts jargon and stay English.
const multipliers = [{ value: 1, label: 'Single' }, { value: 2, label: 'Double' }, { value: 3, label: 'Triple' }] as const;

/** The keypad from the “All numbers” tab: Single/Double/Triple and 1–20. */
export function Keypad({ cur, onPick, withMiss = true }: { cur: Dart | null; onPick: (d: Dart) => void; withMiss?: boolean }) {
  const [mult, setMult] = useState<1 | 2 | 3>(cur && cur.n > 0 && cur.n <= 20 ? cur.m : 1);
  return (
    <>
      <SegmentedControl label={t('Multiplier')} options={multipliers} value={mult} onChange={setMult} />
      <div className="num-grid">
        {Array.from({ length: 20 }, (_, i) => <Key key={i} n={i + 1} m={mult} cur={cur} onPick={onPick} bare />)}
      </div>
      <BullKeys cur={cur} onPick={onPick} withMiss={withMiss} />
    </>
  );
}

function BullKeys({ cur, onPick, withMiss = false, nearby = false }: {
  cur: Dart | null; onPick: (d: Dart) => void; withMiss?: boolean; nearby?: boolean;
}) {
  return (
    <div className={`fix-bulls${nearby ? ' nearby-bulls' : ''}`} data-with-miss={withMiss || undefined}>
      {withMiss && <Key n={0} m={1} cur={cur} onPick={onPick} />}
      <Key n={25} m={1} cur={cur} onPick={onPick} fieldColor={nearby} />
      <Key n={25} m={2} cur={cur} onPick={onPick} fieldColor={nearby} />
    </div>
  );
}

type FixTab = 'nearby' | 'all' | 'board';
const tabLabel = (tab: FixTab) => ({ nearby: t('Nearby'), all: t('All numbers'), board: t('Board') })[tab];

export function FixSheet({ target, visit, wide, who, onPick, onClose }: {
  target: FixTarget;
  visit: { dart: Dart; coords?: Coords }[];
  wide: boolean;
  who: string;
  onPick: (d: Dart, coords?: Coords) => void;
  onClose: () => void;
}) {
  const dart = target.dart;
  const [tab, setTab] = useState<FixTab>(dart ? 'nearby' : 'all');
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const startHeight = useRef<number | null>(null);
  const resize = useRef<Animation | null>(null);
  useModal(box, onClose);
  usePopupFit(box, wide ? 'center' : 'bottom');

  useLayoutEffect(() => {
    const node = box.current;
    const from = startHeight.current;
    startHeight.current = null;
    if (!node || from === null || from === node.offsetHeight) return;
    const style = getComputedStyle(node);
    const time = style.getPropertyValue('--dur-base').trim();
    resize.current = node.animate([{ height: `${from}px` }, { height: `${node.offsetHeight}px` }], {
      duration: parseFloat(time) * (time.endsWith('ms') ? 1 : 1000),
      easing: style.getPropertyValue('--ease-out').trim(),
    });
  }, [tab]);
  useLayoutEffect(() => () => resize.current?.cancel(), []);

  const title = dart ? t('Fix dart {n}', { n: target.index + 1 }) : t('Add dart {n}', { n: target.index + 1 });
  const tabs: FixTab[] = dart ? ['nearby', 'all'] : ['all'];
  if (!wide) tabs.push('board');
  const showTabs = tabs.length > 1;
  const switchTab = (next: FixTab, animate: boolean) => {
    // Sample the currently visible size before interrupting an in-flight transition.
    startHeight.current = animate ? box.current?.offsetHeight ?? null : null;
    resize.current?.cancel();
    setTab(next);
  };
  const panel = (name: FixTab) => showTabs ? {
    id: `${id}-panel-${name}`, role: 'tabpanel', 'aria-labelledby': `${id}-tab-${name}`, hidden: tab !== name,
  } : {};
  const board = (
    <div className="fix-board" {...(wide ? {} : panel('board'))}>
      <Dartboard marks={visit} hot={dart ? target.index : undefined} selected={dart} onPick={onPick} />
      <p>{t('Tap the field where the dart landed. Tap the rim for a miss.')}</p>
    </div>
  );
  // The big screen says only what the window does; the keypad and the board mark the field being fixed.
  const heading = (
    <div className="fix-heading">
      <h2 id={`${id}-title`}>{wide ? (dart ? t('Fix dart') : t('Add dart')) : title}</h2>
      {!wide && <p id={`${id}-context`}>{dart ? <>{t('Read as')} <strong>{label(dart)}</strong></> : who}</p>}
    </div>
  );
  const close = <IconButton className="fix-close" label={t('Close')} onClick={onClose}>{Icon.close(24)}</IconButton>;
  return (
    <>
      <div className="scrim" aria-hidden="true" onClick={onClose} />
      <div ref={box} tabIndex={-1} className={`dart-editor ${wide ? 'wide-fix' : 'sheet'}`}
        role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={wide ? undefined : `${id}-context`}>
        {/* The big screen gives the board the full height: the title heads the keypad column, the close button sits in the corner. */}
        {!wide && <header className="fix-header">{heading}{close}</header>}
        <div className="fix-body">
          <div className="fix-entry">
            {wide && heading}
            {showTabs && (
              <SegmentedTabs id={id} label={t('Dart entry')} value={tab} onChange={switchTab}
                options={tabs.map(value => ({ value, label: value === 'all' && !dart ? t('Numbers') : tabLabel(value) }))} />
            )}
            {dart && <div className="fix-panel" {...panel('nearby')}>
              <NearbyDarts cur={dart} onPick={onPick} />
              <BullKeys cur={dart} onPick={onPick} nearby />
            </div>}
            <div className="fix-panel" {...panel('all')}><Keypad cur={dart} onPick={onPick} withMiss={false} /></div>
            {!wide && board}
            <div className="fix-miss"><Key n={0} m={1} cur={dart} onPick={onPick} /></div>
          </div>
          {wide && board}
        </div>
        {wide && close}
      </div>
    </>
  );
}
