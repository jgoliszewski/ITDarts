import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import type { BoardAction, BoardStatus, ClientState } from '../../../server/protocol.ts';
import { DOT, coordsSpot } from '../components/Dartboard.tsx';
import { TargetBoard } from '../components/HeroBoard.tsx';
import { Dialog, Icon, act, useModal } from '../components/ui.tsx';
import { usePopupFit } from '../components/popupFit.ts';
import { ago, useNow } from '../util.ts';
import { Switch } from './effects/parts.tsx';

const CONFIRM: Partial<Record<BoardAction, { title: string; text: string; go: string }>> = {
  calibrate: { title: 'Calibrate the board?', text: 'Takes about 60 s. Pull all darts out first. Detection pauses; the match stays where it is.', go: 'Calibrate' },
  restart: { title: 'Restart Board Manager?', text: 'The board is offline for about a minute. The match stays where it is; you can enter darts by hand meanwhile.', go: 'Restart' },
};

const clock = (at: number) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

function prettyRaw(raw: string) {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

/** Log lines after which the board is empty again. */
const CLEARED = /^(Takeout started|Takeout finished|Takeout done by hand|Manual reset|Reset)$/;

/**
 * The darts the panel draws, oldest first: in Test board every dart since the test began; otherwise the darts on the
 * board now, those since the last takeout or reset. The log is newest first.
 */
export function boardDarts(log: BoardStatus['log'], testSince: number | null) {
  const out: BoardStatus['log'] = [];
  for (const e of log) {
    if (testSince !== null ? e.at < testSince : CLEARED.test(e.text)) break;
    if (e.coords) out.push(e);
  }
  return out.reverse();
}

type Tile = { key: string; title: string; sub: string; icon: ReactNode; run: () => void; off?: boolean; danger?: boolean; pressed?: boolean };

/**
 * Board panel (docs/UI.md, Panel tarczy): one popup with everything. On the left the board with the darts the cameras
 * see and, above it, the Test board switch (darts then stay out of the match); on the right the state, the facts and the controls
 * as tiles. On the phone the same parts stacked on a page of their own.
 */
export function BoardPanel({ s, wide, onClose, onShowQr }: { s: ClientState; wide: boolean; onClose: () => void; onShowQr: () => void }) {
  const now = useNow(1000);
  const [confirm, setConfirm] = useState<BoardAction | null>(null);
  const b = s.board;
  const testing = s.boardTest !== null;
  const run = (a: BoardAction) => {
    setConfirm(null);
    void act({ type: 'board', action: a });
  };
  const close = () => {
    if (testing) void act({ type: 'boardTest', on: false });
    onClose();
  };
  // On the laptop a modal (A#15): Escape closes it, focus stays inside.
  const box = useRef<HTMLDivElement>(null);
  useModal(box, close, wide);
  usePopupFit(box, 'center', wide);
  const disabled = !b.connected || !!b.busy;

  const tone = !b.connected ? 'bad' : b.busy || !b.detecting ? 'busy' : 'ok';
  const status = (
    <div className={`board-status ${tone}`}>
      <span className={`dot ${{ ok: 'green', bad: 'red', busy: 'amber' }[tone]}`} />
      <div>
        <b>{!b.connected ? 'Offline' : b.busy ? `${b.busy.action === 'calibrate' ? 'Calibrating' : 'Restarting'} · ${ago(b.busy.since, now).replace(' ago', '')}` : b.detecting ? 'Connected' : 'Detection off'}</b>
        <small>{!b.connected ? `Board Manager does not answer on ${b.address}` : b.busy ? 'Detection pauses until it is done' : !b.detecting ? 'The cameras do not see darts' : b.takeout.active ? 'Removing darts' : 'Detecting darts'}</small>
      </div>
    </div>
  );
  const facts = (
    <dl className="board-facts">
      <div><dt>Address</dt><dd>{b.address}</dd></div>
      <div><dt>Board Manager</dt><dd>{b.version ? `v${b.version}` : '–'}</dd></div>
      <div><dt>Last event</dt><dd>{b.lastEvent ? `${b.lastEvent.text} · ${ago(b.lastEvent.at, now)}` : '–'}</dd></div>
      <div><dt>Last frame</dt><dd>{b.frameAt ? ago(b.frameAt, now) : 'Nothing yet'}</dd></div>
    </dl>
  );

  const tiles: Tile[] = [
    { key: 'reset', title: 'Reset', sub: 'Clears darts on the board', icon: Icon.reset(26), run: () => run('reset'), off: disabled },
    b.detecting
      ? { key: 'stop', title: 'Stop detection', sub: 'Cameras pause', icon: Icon.eye(26), run: () => run('stop'), off: disabled }
      : { key: 'start', title: 'Start detection', sub: 'Cameras resume', icon: Icon.eye(26), run: () => run('start'), off: disabled },
    { key: 'calibrate', title: 'Calibrate…', sub: '~60 s · asks first', icon: Icon.board(26), run: () => setConfirm('calibrate'), off: disabled },
    { key: 'leds', title: 'LEDs to white', sub: 'Warm white on both rings', icon: Icon.bulb(26), run: () => void act({ type: 'ledsWhite' }) },
    { key: 'restart', title: 'Restart…', sub: 'Offline ~1 min · asks first', icon: Icon.restart(26), run: () => setConfirm('restart'), off: disabled, danger: true },
    { key: 'fake', title: 'Fake board', sub: b.fake ? 'On · darts from a browser' : 'Off', icon: Icon.flask(26), run: () => void act({ type: 'fakeBoard', on: !b.fake }), pressed: b.fake },
  ];
  const controls = (
    <div className="board-tiles">
      {tiles.map(t => (
        <button key={t.key} className={`board-tile ${t.danger ? 'danger' : ''} ${t.pressed ? 'on' : ''}`} disabled={t.off} aria-pressed={t.pressed} onClick={t.run}>
          {t.icon}<b>{t.title}</b><small>{t.sub}</small>
        </button>
      ))}
    </div>
  );

  const darts = boardDarts(b.log, s.boardTest);
  const face = (
    <div className="board-face">
      {/* The Test board switch sits by the tag, not in a row of its own, so the board keeps the height. */}
      <div className="board-face-top">
        <div className={`board-tag ${testing ? 'test' : ''}`}>{testing ? 'Test · darts here do not count' : 'Live · darts on the board'}</div>
        <div className="board-test"><span>Test board</span><Switch on={testing} label="Test board" disabled={!b.connected && !testing} onChange={on => void act({ type: 'boardTest', on })} /></div>
      </div>
      <div className="board-face-board">
        <TargetBoard label={testing ? 'Darts thrown in the test' : 'Darts on the board'}>
          {darts.map((e, i) => {
            const [x, y] = coordsSpot(e.coords!.x, e.coords!.y);
            const last = i === darts.length - 1;
            return <circle key={e.at + ':' + i} cx={x} cy={y} r={last ? DOT + 3 : DOT} fill={last ? '#F58224' : '#FFFFFF'} stroke="#0A0A0B" strokeWidth="2" />;
          })}
        </TargetBoard>
      </div>
    </div>
  );

  const port = b.address.split(':')[1] ?? '3180';
  const note = (
    <p className="board-note">
      Camera and detection settings stay in Board Manager (:{port}).
      {!b.fake && !s.you.isLocal && <> <a href={`http://${b.address}/`} target="_blank" rel="noreferrer">Open Board Manager {Icon.link(14)}</a></>}
      {b.fake && !s.you.isLocal && <> <a href={`http://${location.hostname}:${port}/`} target="_blank" rel="noreferrer">Open fake board {Icon.link(14)}</a></>}
    </p>
  );
  const events = (
    <details className="board-events">
      <summary>Events</summary>
      {b.log.length ? (
        <ol className="board-log">
          {b.log.map((e, i) => (
            <li key={e.at + ':' + i}>
              <span className="muted">{clock(e.at)}</span>
              <span>{e.text}{e.coords && <span className="muted"> · x {e.coords.x.toFixed(3)} y {e.coords.y.toFixed(3)}</span>}</span>
            </li>
          ))}
        </ol>
      ) : <span className="muted">No events yet</span>}
      <details>
        <summary className="muted">Raw</summary>
        <pre className="board-raw">{b.raw ? prettyRaw(b.raw) : 'Nothing received yet'}</pre>
      </details>
    </details>
  );

  const dialog = confirm && CONFIRM[confirm] && (
    <Dialog title={CONFIRM[confirm]!.title} onClose={() => setConfirm(null)} actions={<>
      <button className="btn" onClick={() => setConfirm(null)}>Cancel</button>
      <button className={`btn ${confirm === 'restart' ? 'danger' : 'primary'}`} onClick={() => run(confirm)}>{CONFIRM[confirm]!.go}</button>
    </>}>
      <p>{CONFIRM[confirm]!.text}</p>
    </Dialog>
  );

  if (wide) {
    return (
      <>
        <div className="scrim" onClick={close} />
        <div ref={box} tabIndex={-1} className="dialog board-panel" role="dialog" aria-modal="true" aria-label="Board panel">
          <section className="board-face-col">{face}</section>
          <section className="board-side">
            {/* Focus starts on Close, not on the Test board switch that comes first in the box. */}
            <header><h2>Board</h2><button className="icon-btn" aria-label="Close" autoFocus onClick={close}>{Icon.close(22)}</button></header>
            {status}
            {facts}
            {controls}
            {note}
            {events}
          </section>
        </div>
        {dialog && <div className="board-confirm">{dialog}</div>}
      </>
    );
  }
  return (
    <div className="phone">
      <header className="phone-header" style={{ padding: '0 8px' }}>
        <button className="icon-btn" style={{ background: 'transparent' }} aria-label="Back to the match" onClick={close}>{Icon.back(22)}</button>
        <h1>Board</h1>
      </header>
      <div className="phone-body board-phone">
        {status}
        {face}
        {facts}
        {controls}
        <section className="box">
          <div className="caps" style={{ fontSize: 'var(--fs-ui-sm)' }}>This device</div>
          <div style={{ fontSize: 'var(--fs-ui-md)', color: 'var(--soft)' }}>You are the pilot. The laptop shows the scoreboard only.</div>
          <button className="btn" onClick={onShowQr}>Show QR on the big screen</button>
        </section>
        {note}
        {events}
      </div>
      {dialog}
    </div>
  );
}
