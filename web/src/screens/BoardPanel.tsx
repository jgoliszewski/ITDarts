import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import type { BoardAction, BoardStatus, ClientState } from '../../../server/protocol.ts';
import { DOT, coordsSpot } from '../components/Dartboard.tsx';
import { TargetBoard } from '../components/HeroBoard.tsx';
import { Dialog, Icon, act, useModal } from '../components/ui.tsx';
import { usePopupFit } from '../components/popupFit.ts';
import { getLang, m, t, tr } from '../i18n.ts';
import { ago, useNow } from '../util.ts';
import { Switch } from './effects/parts.tsx';

const CONFIRM: Partial<Record<BoardAction, { title: string; text: string; go: string }>> = {
  calibrate: { title: m('Calibrate the board?'), text: m('Takes about 60 s. Pull all darts out first. Detection pauses; the match stays where it is.'), go: m('Calibrate') },
  restart: { title: m('Restart Board Manager?'), text: m('The board is offline for about a minute. The match stays where it is; you can enter darts by hand meanwhile.'), go: m('Restart') },
};

/** How long a busy action has run, in the units of the log: seconds, then minutes. */
const elapsed = (since: number, now: number) => {
  const s = Math.max(0, Math.round((now - since) / 1000));
  return s < 60 ? `${s} s` : `${Math.round(s / 60)} min`;
};

const clock = (at: number) => new Date(at).toLocaleTimeString(getLang() === 'pl' ? 'pl-PL' : [], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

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

/**
 * The address of Board Manager's own page (or the Fake board's). A board on the server's own laptop (localhost) is
 * reached by the server's address, the host this page came from: on a phone `localhost` is the phone itself.
 */
export function boardPageUrl(address: string, hostname: string) {
  const port = address.split(':')[1] ?? '3180';
  return `http://${/^(localhost|127\.0\.0\.1):/.test(address) ? `${hostname}:${port}` : address}/`;
}

/**
 * Board Manager inside the app on the kiosk (docs/UI.md, Board Manager na kiosku): the whole screen, a bar with Back
 * and the page in a frame, so calibration and the cameras need no browser tab. The match goes on underneath.
 */
function BoardManagerView({ url, title, onClose }: { url: string; title: string; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useModal(box, onClose);
  return (
    <div ref={box} tabIndex={-1} className="board-manager" role="dialog" aria-modal="true" aria-label={title}>
      <header>
        <button className="btn" autoFocus onClick={onClose}>{Icon.back(20)} {t('Back')}</button>
        <h2>{title}</h2>
        <small className="muted">{url.replace(/^http:\/\/|\/$/g, '')}</small>
      </header>
      <iframe src={url} title={title} />
    </div>
  );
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
  const [manager, setManager] = useState(false);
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
        <b>{!b.connected ? t('Offline') : b.busy ? t(b.busy.action === 'calibrate' ? 'Calibrating · {time}' : 'Restarting · {time}', { time: elapsed(b.busy.since, now) }) : b.detecting ? t('Connected') : t('Detection off')}</b>
        <small>{!b.connected ? t('Board Manager does not answer on {address}', { address: b.address }) : b.busy ? t('Detection pauses until it is done') : !b.detecting ? t('The cameras do not see darts') : b.takeout.active ? t('Removing darts') : t('Detecting darts')}</small>
      </div>
    </div>
  );
  const facts = (
    <dl className="board-facts">
      <div><dt>{t('Address')}</dt><dd>{b.address}</dd></div>
      <div><dt>Board Manager</dt><dd>{b.version ? `v${b.version}` : '–'}</dd></div>
      <div><dt>{t('Last event')}</dt><dd>{b.lastEvent ? `${b.lastEvent.text} · ${ago(b.lastEvent.at, now)}` : '–'}</dd></div>
      <div><dt>{t('Last frame')}</dt><dd>{b.frameAt ? ago(b.frameAt, now) : t('Nothing yet')}</dd></div>
    </dl>
  );

  const tiles: Tile[] = [
    { key: 'reset', title: t('Reset'), sub: t('Clears darts on the board'), icon: Icon.reset(26), run: () => run('reset'), off: disabled },
    b.detecting
      ? { key: 'stop', title: t('Stop detection'), sub: t('Cameras pause'), icon: Icon.eye(26), run: () => run('stop'), off: disabled }
      : { key: 'start', title: t('Start detection'), sub: t('Cameras resume'), icon: Icon.eye(26), run: () => run('start'), off: disabled },
    { key: 'calibrate', title: t('Calibrate…'), sub: t('~60 s · asks first'), icon: Icon.board(26), run: () => setConfirm('calibrate'), off: disabled },
    { key: 'leds', title: t('LEDs to white'), sub: t('Warm white on both rings'), icon: Icon.bulb(26), run: () => void act({ type: 'ledsWhite' }) },
    { key: 'restart', title: t('Restart…'), sub: t('Offline ~1 min · asks first'), icon: Icon.restart(26), run: () => setConfirm('restart'), off: disabled, danger: true },
    { key: 'fake', title: t('Fake board'), sub: b.fake ? t('On · darts from a browser') : t('Off'), icon: Icon.flask(26), run: () => void act({ type: 'fakeBoard', on: !b.fake }), pressed: b.fake },
    // The kiosk has no tabs, so it shows the page in the app; a phone opens it from the note.
    ...(s.you.isLocal ? [{ key: 'manager', title: 'Board Manager', sub: b.connected ? t('Cameras, calibration') : t('Offline'), icon: Icon.camera(26), run: () => setManager(true), off: !b.connected }] : []),
  ];
  const controls = (
    <div className="board-tiles">
      {tiles.map(tile => (
        <button key={tile.key} className={`board-tile ${tile.danger ? 'danger' : ''} ${tile.pressed ? 'on' : ''}`} disabled={tile.off} aria-pressed={tile.pressed} onClick={tile.run}>
          {tile.icon}<b>{tile.title}</b><small>{tile.sub}</small>
        </button>
      ))}
    </div>
  );

  const darts = boardDarts(b.log, s.boardTest);
  const face = (
    <div className="board-face">
      {/* The Test board switch sits by the tag, not in a row of its own, so the board keeps the height. */}
      <div className="board-face-top">
        <div className={`board-tag ${testing ? 'test' : ''}`}>{testing ? t('Test · darts here do not count') : t('Live · darts on the board')}</div>
        <div className="board-test"><span>{t('Test board')}</span><Switch on={testing} label={t('Test board')} disabled={!b.connected && !testing} onChange={on => void act({ type: 'boardTest', on })} /></div>
      </div>
      <div className="board-face-board">
        <TargetBoard label={testing ? t('Darts thrown in the test') : t('Darts on the board')}>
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
  const boardUrl = boardPageUrl(b.address, location.hostname);
  const note = (
    <p className="board-note">
      {t('Camera and detection settings stay in Board Manager (:{port}).', { port })}
      {!b.fake && !s.you.isLocal && <> <a href={boardUrl} target="_blank" rel="noreferrer">{t('Open Board Manager')} {Icon.link(14)}</a></>}
      {b.fake && !s.you.isLocal && <> <a href={boardUrl} target="_blank" rel="noreferrer">{t('Open fake board')} {Icon.link(14)}</a></>}
    </p>
  );
  const events = (
    <details className="board-events">
      <summary>{t('Events')}</summary>
      {b.log.length ? (
        <ol className="board-log">
          {b.log.map((e, i) => (
            <li key={e.at + ':' + i}>
              <span className="muted">{clock(e.at)}</span>
              <span>{e.text}{e.coords && <span className="muted"> · x {e.coords.x.toFixed(3)} y {e.coords.y.toFixed(3)}</span>}</span>
            </li>
          ))}
        </ol>
      ) : <span className="muted">{t('No events yet')}</span>}
      <details>
        <summary className="muted">{t('Raw')}</summary>
        <pre className="board-raw">{b.raw ? prettyRaw(b.raw) : t('Nothing received yet')}</pre>
      </details>
    </details>
  );

  const dialog = confirm && CONFIRM[confirm] && (
    <Dialog title={tr(CONFIRM[confirm]!.title)} onClose={() => setConfirm(null)} actions={<>
      <button className="btn" onClick={() => setConfirm(null)}>{t('Cancel')}</button>
      <button className={`btn ${confirm === 'restart' ? 'danger' : 'primary'}`} onClick={() => run(confirm)}>{tr(CONFIRM[confirm]!.go)}</button>
    </>}>
      <p>{tr(CONFIRM[confirm]!.text)}</p>
    </Dialog>
  );

  if (wide) {
    return (
      <>
        <div className="scrim" onClick={close} />
        <div ref={box} tabIndex={-1} className="dialog board-panel" role="dialog" aria-modal="true" aria-label={t('Board panel')}>
          <section className="board-face-col">{face}</section>
          <section className="board-side">
            {/* Focus starts on Close, not on the Test board switch that comes first in the box. */}
            <header><h2>{t('Board')}</h2><button className="icon-btn" aria-label={t('Close')} autoFocus onClick={close}>{Icon.close(22)}</button></header>
            {status}
            {facts}
            {controls}
            {note}
            {events}
          </section>
        </div>
        {dialog && <div className="board-confirm">{dialog}</div>}
        {manager && <BoardManagerView url={boardUrl} title={b.fake ? t('Fake board') : 'Board Manager'} onClose={() => setManager(false)} />}
      </>
    );
  }
  return (
    <div className="phone">
      <header className="phone-header" style={{ padding: '0 8px' }}>
        <button className="icon-btn" style={{ background: 'transparent' }} aria-label={t('Back to the match')} onClick={close}>{Icon.back(22)}</button>
        <h1>{t('Board')}</h1>
      </header>
      <div className="phone-body board-phone">
        {status}
        {face}
        {facts}
        {controls}
        <section className="box">
          <div className="caps" style={{ fontSize: 'var(--fs-ui-sm)' }}>{t('This device')}</div>
          <div style={{ fontSize: 'var(--fs-ui-md)', color: 'var(--soft)' }}>{t('You are the pilot. The laptop shows the scoreboard only.')}</div>
          <button className="btn" onClick={onShowQr}>{t('Show QR on the big screen')}</button>
        </section>
        {note}
        {events}
      </div>
      {dialog}
    </div>
  );
}
