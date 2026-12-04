import type { ReactNode } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Coords, Dart } from '../../games/darts.ts';
import type { ClientState } from '../../server/protocol.ts';
import type { FixTarget } from './components/FixSheet.tsx';
import { FixSheet } from './components/FixSheet.tsx';
import { RemoveDialog } from './components/RemoveDialog.tsx';
import { HowToCard, HowToScreen } from './components/HowTo.tsx';
import { Dialog, Icon, Logo, Presence, Toasts, act, toast, useModal } from './components/ui.tsx';
import { usePopupFit } from './components/popupFit.ts';
import type { LobbyRecord } from '../../server/protocol.ts';
import { endsNormally, isX01, presetFor } from './match.ts';
import { onFx, useSnapshot } from './net.ts';
import { playCaller, playSound, setMaster, stopLeftoverFile } from './sound.ts';
import { BoardPanel } from './screens/BoardPanel.tsx';
import { EffectsPage } from './screens/effects/index.tsx';
import { Lobby } from './screens/Lobby.tsx';
import { PhoneHome, PhonePilot, PhoneWatch } from './screens/Phone.tsx';
import { QrOverlay, Scoreboard } from './screens/Scoreboard.tsx';
import { Setup } from './screens/Setup.tsx';
import { StatsPage } from './screens/Stats.tsx';
import { Summary } from './screens/Summary.tsx';
import { SegmentedControl } from './components/controls.tsx';
import type { Theme } from './util.ts';
import { theme, useWide } from './util.ts';

type Screen = 'main' | 'setup' | 'board' | 'howto';

function usePath(): string {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    addEventListener('popstate', on);
    return () => removeEventListener('popstate', on);
  }, []);
  return path;
}

/** Fades the app in when `key` changes (not on the first render). */
function useScreenFade(key: string) {
  const prev = useRef(key);
  useLayoutEffect(() => {
    if (prev.current === key) return;
    prev.current = key;
    // The tokens from styles.css; the build may write 200ms as .2s.
    const css = getComputedStyle(document.documentElement);
    const dur = css.getPropertyValue('--dur-base').trim();
    document.getElementById('root')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: parseFloat(dur) * (dur.endsWith('ms') ? 1 : 1000), easing: css.getPropertyValue('--ease-out').trim() });
  }, [key]);
}

/**
 * Master volume over everything the kiosk plays, and Mute (docs/EFEKTY.md, Dźwięk), as one bar: Mute, the slider, the
 * level. The slider saves when let go and the server then plays a short Next player sound on the kiosk at the new level,
 * from any Pilot. Mute leaves Sounds and Caller as they are and greys the slider out.
 */
function MasterVolume({ s }: { s: ClientState }) {
  const [moving, setMoving] = useState<number | null>(null);
  const level = moving ?? s.effects.master;
  const muted = s.effects.muted;
  const commit = async () => {
    if (moving === null) return;
    await act({ type: 'effects', master: moving });
    setMoving(null);
  };
  return (
    <div className={`menu-volume ${muted ? 'muted' : ''}`}>
      <button aria-pressed={muted} aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => void act({ type: 'effects', muted: !muted })}>{muted ? Icon.mute(24) : Icon.sound(24)}</button>
      <input type="range" min={0} max={100} step={5} value={level} disabled={muted} aria-label="Volume" aria-valuetext={`${level} percent`}
        onChange={e => setMoving(Number(e.target.value))} onPointerUp={() => void commit()} onKeyUp={() => void commit()} onBlur={() => void commit()} />
      <b className="num">{muted ? 'Muted' : `${level}%`}</b>
    </div>
  );
}

/**
 * Menu (docs/UI.md, Menu): each kind of thing looks its own way. Sound and light as switch tiles with the volume and a
 * link to Effects; what this match needs as outlined tiles; Report a bug a quiet link, End match (Close app) red beside it.
 * New match and Players are buttons on the main screen; Board panel is the status pill in the header.
 */
export function Menu({ s, wide, onClose, open }: { s: ClientState; wide: boolean; onClose: () => void; open: (what: 'new' | 'end' | Screen | 'qr' | 'bug' | 'close') => void }) {
  const pilot = s.you.isPilot;
  const go = (run: () => void) => () => { onClose(); run(); };
  const effects = go(() => (location.href = '/effects'));
  const tile = (label: string, sub: string, icon: ReactNode, run: () => void, primary = false) => (
    <button key={label} className={`menu-tile ${primary ? 'primary' : ''}`} onClick={go(run)}>{icon}<b>{label}</b><small>{sub}</small></button>
  );
  const sw = (key: 'sounds' | 'caller' | 'leds', label: string, icon: ReactNode) => (
    <button className={`menu-switch ${s.effects[key] ? 'on' : ''}`} aria-pressed={s.effects[key]} onClick={() => void act({ type: 'effects', [key]: !s.effects[key] })}>
      {icon}<span>{label}</span><small>{s.effects[key] ? 'On' : 'Off'}</small>
    </button>
  );
  const tiles = pilot
    ? [s.match && tile('How to play', s.match.description, Icon.help(26), () => open('howto')), !wide && tile('Show QR', 'On the big screen', Icon.qr(26), () => open('qr'))].filter(Boolean)
    : [tile('Take control', 'Become the pilot', Icon.phone(26), () => void act({ type: 'takeControl' }), true), tile('Players', 'Stats and records', Icon.stats(26), () => (location.href = '/stats'))];
  // The one destructive item, apart from the rest (A#14).
  const end = pilot && (s.match ? { label: 'End match', run: () => open('end') } : s.you.isLocal ? { label: 'Close app', run: () => open('close') } : null);
  const [look, setLook] = useState<Theme>(theme.get);
  const box = useRef<HTMLDivElement>(null);
  useModal(box, onClose);
  usePopupFit(box);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div ref={box} tabIndex={-1} className="dialog menu" role="dialog" aria-modal="true" aria-label="Menu">
        <header><h2>Menu</h2><button className="icon-btn" aria-label="Close" onClick={onClose}>{Icon.close(22)}</button></header>
        {/* Pilot switches; the server keeps them, so they survive a restart. */}
        {pilot && (
          <section className="menu-sec">
            <div className="caps">Sound and light</div>
            <div className="menu-switches">{sw('sounds', 'Sounds', Icon.star(26))}{sw('caller', 'Caller', Icon.caller(26))}{sw('leds', 'LEDs', Icon.bulb(26))}</div>
            <MasterVolume s={s} />
            <button className="menu-link" onClick={effects}>{Icon.sliders(20)}<span>All effects and LED rules</span>{Icon.right(18)}</button>
          </section>
        )}
        {(tiles.length > 0 || !pilot) && (
          <section className="menu-sec">
            <div className="caps">{pilot ? (s.match ? 'This match' : 'Big screen') : 'This device'}</div>
            <div className={`menu-tiles ${tiles.length === 1 ? 'one' : ''}`}>{tiles}</div>
            {!pilot && <button className="menu-link" onClick={effects}>{Icon.sliders(20)}<span>Effects</span>{Icon.right(18)}</button>}
          </section>
        )}
        {/* Every device picks its own; the kiosk's is set from the kiosk. */}
        <div className="menu-theme">
          {Icon.moon(20)}<span>Theme</span>
          <SegmentedControl label="Theme" value={look} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} onChange={t => { theme.set(t); setLook(t); }} />
        </div>
        <div className="menu-foot">
          <button className="menu-quiet" onClick={go(() => open('bug'))}>{Icon.bug(18)}<span>Report a bug</span></button>
          {end && <button className="btn danger" onClick={go(end.run)}>{Icon.power(20)}{end.label}</button>}
        </div>
      </div>
    </>
  );
}

export function BugDialog({ where, onClose }: { where: string; onClose: () => void }) {
  const [text, setText] = useState('');
  const send = async () => {
    const r = await act({ type: 'report', text, where, userAgent: navigator.userAgent });
    if (r.ok) {
      toast({ text: 'Bug reported. Thanks!' });
      onClose();
    }
  };
  return (
    <Dialog title="Report a bug" onClose={onClose} actions={<>
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className="btn primary" disabled={!text.trim()} onClick={() => void send()}>Send</button>
    </>}>
      <p>What went wrong? The match so far is saved with the report.</p>
      <textarea className="field" autoFocus rows={5} maxLength={4000} value={text} onChange={e => setText(e.target.value)} aria-label="Bug description"
        style={{ height: 'auto', padding: '12px 16px', resize: 'vertical' }} />
    </Dialog>
  );
}

/** End match on an unfinished match: save to stats or discard (docs/UI.md, Start i koniec meczu). */
export function EndMatchDialog({ m, onClose, onEnd }: { m: ClientState['match']; onClose: () => void; onEnd: (save: boolean) => void }) {
  return (
    <Dialog title="End this match?" onClose={onClose} actions={<>
      <button className="btn" onClick={onClose}>Keep playing</button>
      <button className="btn danger" onClick={() => onEnd(false)}>Discard</button>
      <button className="btn primary" onClick={() => onEnd(true)}>Save to stats</button>
    </>}>
      <p>{m?.game === 'randomco' && m.view.phase === 'throwing'
        ? "Save ends the game: the most checkouts wins, and the darts go into everyone's stats. Discard removes the match completely."
        : m?.game === 'catch40' && m.view.phase === 'throwing'
        ? "Save ends the game: the most points wins, and the darts go into everyone's stats, but not into the records. Discard removes the match completely."
        : m?.game === 'bobs27' && m.view.phase === 'throwing'
        ? "Save ends the game: the best score of those still in wins, and the darts go into everyone's stats, but not into the records. Discard removes the match completely."
        : "The match isn't finished. Save keeps the darts in everyone's stats without a win or loss. Discard removes the match completely."}</p>
    </Dialog>
  );
}

export function CloseAppDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Close the app?" onClose={onClose} actions={<>
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className="btn danger" onClick={() => void act({ type: 'closeApp' })}>Close app</button>
    </>}>
      <p>This closes the kiosk and stops the server. Start it again with start.bat.</p>
    </Dialog>
  );
}

function Main({ s }: { s: ClientState }) {
  const wide = useWide();
  const [screen, setScreen] = useState<Screen>('main');
  // A record tile in the lobby opens New match with its game and options (D6).
  const [preset, setPreset] = useState<Pick<LobbyRecord, 'game' | 'options'> | null>(null);
  const [menu, setMenu] = useState(false);
  const [fix, setFix] = useState<FixTarget | null>(null);
  const [removeOf, setRemoveOf] = useState<number | null>(null);
  const [endAsk, setEndAsk] = useState<null | 'end' | 'new'>(null);
  const [bug, setBug] = useState(false);
  const [closeAsk, setCloseAsk] = useState(false);
  const wasPilot = useRef(s.you.isPilot);
  const resumedShown = useRef(false);
  const m = s.match;

  // Rule sounds and the caller play only in the kiosk browser on the laptop; phones stay silent.
  const isLocal = useRef(s.you.isLocal);
  isLocal.current = s.you.isLocal;
  useEffect(() => onFx(fx => {
    if (!isLocal.current) return;
    const effect = fx.sound ? playSound(fx.sound.url, fx.sound.gain) : undefined;
    if (fx.caller) playCaller(fx.caller.urls, fx.caller.gain, effect);
  }), []);

  // A new match cuts the Match won song of the last one.
  useEffect(() => {
    if (m) stopLeftoverFile();
  }, [m?.startedAt]);

  // So does going back to the lobby.
  const inLobby = !m && !s.summary;
  useEffect(() => {
    if (inLobby) stopLeftoverFile(0);
  }, [inLobby]);

  // Lost control: say who took it and offer it back.
  useEffect(() => {
    if (wasPilot.current && !s.you.isPilot && s.pilot) {
      toast({ text: `${s.pilot.deviceName} took control`, action: { label: 'Take back', run: () => void act({ type: 'takeControl' }) }, ms: 8000 });
      setScreen('main');
      setFix(null);
    }
    wasPilot.current = s.you.isPilot;
  }, [s.you.isPilot, s.pilot]);

  useEffect(() => {
    if (m?.resumed && s.you.isPilot && !resumedShown.current) {
      resumedShown.current = true;
      toast({ text: 'Match resumed after a restart', action: { label: 'End match', run: () => setEndAsk('end') }, ms: 10000 });
      void act({ type: 'dismissResumed' });
    }
  }, [m?.resumed, s.you.isPilot]);

  // The fix sheet belongs to one visit; close it when the visit moves on.
  const visitKey = m ? `${isX01(m) ? `${m.view.legNo}-${m.view.set}` : m.view.visit.darts.length === 0}-${m.view.current}-${m.view.phase}` : '';
  useEffect(() => setFix(null), [visitKey]);

  const openFix = (index: number) => {
    if (!m) return;
    const d = m.view.visit.darts[index];
    setFix({ index, dart: d ? d.dart : null });
  };
  const pickFix = (d: Dart, coords?: Coords) => {
    if (!fix) return;
    void act(fix.dart ? { type: 'fix', index: fix.index, dart: d, ...(coords && { coords }) } : { type: 'dart', dart: d, ...(coords && { coords }) });
    setFix(null);
  };

  const askEnd = (then: 'end' | 'new') => {
    if (!m) return then === 'new' && setScreen('setup');
    if (endsNormally(m)) {
      void act({ type: 'closeMatch', then: then === 'new' ? 'lobby' : 'summary' }).then(r => r.ok && then === 'new' && setScreen('setup'));
    } else setEndAsk(then);
  };
  const doEnd = async (save: boolean) => {
    const then = endAsk;
    setEndAsk(null);
    const r = await act({ type: 'endMatch', save });
    if (r.ok && then === 'new') setScreen('setup');
  };

  const openFromMenu = (what: 'new' | 'end' | Screen | 'qr' | 'bug' | 'close') => {
    if (what === 'new' || what === 'end') askEnd(what);
    else if (what === 'bug') setBug(true);
    else if (what === 'close') setCloseAsk(true);
    else if (what === 'qr') void act({ type: 'showQr', show: true });
    else setScreen(what);
  };

  const openRecord = (r: LobbyRecord) => { setPreset({ game: r.game, options: r.options }); setScreen('setup'); };
  const pilotOnly = s.you.isPilot ? screen : 'main';
  // A record's preset is one-shot: leaving the setup in any way (or losing control) drops it (review t04).
  useEffect(() => setPreset(p => presetFor(p, pilotOnly)), [pilotOnly]);
  const sheet = fix && m && (
    // Keyed by width: turning to the wide layout swaps the sheet's box, and the new box needs its own focus trap.
    <FixSheet key={wide ? 'wide' : 'sheet'} target={fix} visit={m.view.visit.darts} wide={wide} who={m.roster[m.view.current].name} onPick={pickFix} onClose={() => setFix(null)} />
  );
  const dialogs = (
    <>
      <Presence>{menu && <Menu s={s} wide={wide} onClose={() => setMenu(false)} open={openFromMenu} />}</Presence>
      <Presence>{endAsk && <EndMatchDialog m={m} onClose={() => setEndAsk(null)} onEnd={doEnd} />}</Presence>
      <Presence>{closeAsk && <CloseAppDialog onClose={() => setCloseAsk(false)} />}</Presence>
      <Presence>{bug && <BugDialog where={`${location.pathname} ${s.you.isPilot ? 'pilot' : 'watch'} ${wide ? 'wide' : 'phone'} screen=${pilotOnly}`} onClose={() => setBug(false)} />}</Presence>
      <Presence>{sheet}</Presence>
      <Presence>{removeOf !== null && m && <RemoveDialog m={m} player={removeOf} onClose={() => setRemoveOf(null)} onEndMatch={() => askEnd('end')} />}</Presence>
    </>
  );

  // Screen changes fade in (DESIGN.md, Ruch: crossfade ~200 ms). The key names the screen, never match data, so a new
  // dart or a new active player never fades anything.
  const screenKey = pilotOnly === 'setup' || (pilotOnly === 'howto' && m && !wide) || (pilotOnly === 'board' && !wide)
    ? pilotOnly
    : !m && s.summary && pilotOnly !== 'board' ? 'summary'
      : wide ? (m ? 'scoreboard' : 'lobby')
        : !s.you.isPilot ? 'watch' : m ? 'pilot' : 'home';
  useScreenFade(screenKey);

  if (pilotOnly === 'setup') return <><Setup s={s} preset={preset} onClose={() => setScreen('main')} />{dialogs}</>;

  if (pilotOnly === 'howto' && m && !wide) return <><HowToScreen game={m.game} options={m.options} onClose={() => setScreen('main')} />{dialogs}</>;
  if (pilotOnly === 'board' && !wide) {
    return <><BoardPanel s={s} wide={false} onClose={() => setScreen('main')} onShowQr={() => act({ type: 'showQr', show: true })} />{dialogs}</>;
  }

  if (!m && s.summary && pilotOnly !== 'board') return <><Summary s={s} wide={wide} onNew={() => setScreen('setup')} onMenu={() => setMenu(true)} />{dialogs}</>;

  if (wide) {
    const overlay = (
      <>
        <Presence>{s.showQr && <QrOverlay s={s} onClose={() => { if (s.you.isPilot) void act({ type: 'showQr', show: false }); }} />}</Presence>
        <Presence>{pilotOnly === 'board' && <BoardPanel s={s} wide onClose={() => setScreen('main')} onShowQr={() => act({ type: 'showQr', show: true })} />}</Presence>
        <Presence>{pilotOnly === 'howto' && m && <HowToCard game={m.game} options={m.options} local onClose={() => setScreen('main')} />}</Presence>
        {dialogs}
      </>
    );
    return m
      ? <Scoreboard s={s} onMenu={() => setMenu(true)} onBoard={s.you.isPilot ? () => setScreen('board') : undefined} onFix={openFix} onEnd={() => askEnd('end')} onPlayer={s.you.isPilot ? setRemoveOf : undefined} overlay={overlay} />
      : <Lobby s={s} onMenu={() => setMenu(true)} onBoard={s.you.isPilot ? () => setScreen('board') : undefined} onNew={() => setScreen('setup')} overlay={overlay} />;
  }

  if (!s.you.isPilot) return <><PhoneWatch s={s} onMenu={() => setMenu(true)} />{dialogs}</>;
  return (
    <>
      {m
        ? <PhonePilot s={s} onMenu={() => setMenu(true)} onBoard={() => setScreen('board')} onFix={openFix} onEnd={() => askEnd('end')} onPlayer={setRemoveOf} />
        : <PhoneHome s={s} onMenu={() => setMenu(true)} onBoard={() => setScreen('board')} onNew={() => setScreen('setup')} onRecord={openRecord} />}
      {dialogs}
    </>
  );
}

export function App() {
  const path = usePath();
  const { state, connected } = useSnapshot();
  // Every page of this browser plays through the master: the kiosk, and the previews on /effects.
  const master = state?.effects.master, muted = state?.effects.muted;
  useEffect(() => { if (master !== undefined) setMaster(master, !!muted); }, [master, muted]);
  if (path.startsWith('/stats')) return <><StatsPage path={path} /><Toasts /></>;
  if (path.startsWith('/effects')) return <><EffectsPage /><Toasts /></>;
  return (
    <>
      {!connected && state && <div className="banner fixed">Lost connection to ITDarts · reconnecting…</div>}
      {state ? <Main s={state} /> : (
        <div className="center-msg" style={{ height: '100%' }}>
          <Logo />
          <p>{connected ? 'Loading…' : 'Connecting to ITDarts…'}</p>
        </div>
      )}
      <Toasts />
    </>
  );
}
