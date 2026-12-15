import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ClientState, LobbyRecord, PlayerInfo } from '../../../server/protocol.ts';
import { GameIcon } from '../components/GameIcon.tsx';
import { HowToOverlay } from '../components/HowTo.tsx';
import { Icon, Presence, act, useModal } from '../components/ui.tsx';
import { Avatar } from '../components/Avatar.tsx';
import { EffectsTile, LastMatchCard, NewMatchButton, PlayersTile, RematchButton, TournamentsCard } from '../components/Home.tsx';
import { usePopupFit } from '../components/popupFit.ts';
import { PlayerButton } from '../components/SetupParts.tsx';
import { RecordPodium } from '../components/ResultCard.tsx';
import { facesOf } from '../match.ts';
import { NoRecords, RecordTile } from '../components/RecordTile.tsx';
import type { RecordPage } from '../records.ts';
import type { Gesture, GestureResult, PointerStep } from '../records.ts';
import { ROTATE_RESPONSE, SWIPE_RESPONSE, attemptCommand, attemptHint, attemptReady, dotWeight, gestureClick, gestureDown, gestureEnd, gestureMove, groupByGame, groupSpan, groupTitle, idleGesture, nextPage, recordPages, splitValue, springStep, togglePick } from '../records.ts';
import { BigHeader } from './Scoreboard.tsx';
import { t } from '../i18n.ts';

/**
 * Office records of the minigames on the phone pilot's home (D6): one tile per variant with a record, in two columns,
 * game by game in the order of the game groups; each tile names its game. A tap opens New match with that game set up like the record's match;
 * reloaded whenever a new match is saved. The kiosk has its own, bigger pages (`RecordGrid`).
 */
export function Records({ lastId, onPick }: { lastId: number | undefined; onPick: (r: LobbyRecord) => void }) {
  const [records, setRecords] = useState<LobbyRecord[] | null>(null);
  useEffect(() => {
    let live = true;
    fetch('/api/lobby/records').then(r => r.json()).then((r: LobbyRecord[]) => live && setRecords(r)).catch(() => live && setRecords([]));
    return () => { live = false; };
  }, [lastId]);
  if (records === null) return null;
  return (
    <section className="lobby-records">
      <div className="caps">{t('Office records')}</div>
      {records.length === 0
        ? <NoRecords layout="pilot" />
        : <div className="record-list">{[...groupByGame(records)].flatMap(([, items]) => items).map(r => <RecordTile key={r.key} r={r} layout="pilot" onPick={onPick} />)}</div>}
    </section>
  );
}

const ROTATE_MS = 10_000;

function RecordPageView({ page, tab, onPick }: { page: RecordPage; tab: boolean; onPick: (r: LobbyRecord) => void }) {
  // A page that is not the current one (and the copy of the first) is out of the accessibility tree, and out of the tab order.
  return (
    <div className="rec-page" aria-hidden={!tab || undefined} style={{ gridTemplateColumns: `repeat(${page.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${page.rows}, minmax(0, 1fr))` }}>
      {page.groups.map(g => {
        const { cols, rows } = groupSpan(g, page);
        return (
          <section key={`${g.game}${g.cont}`} className="rec-group" style={{ gridRow: `${g.row + 1} / span ${rows}`, gridColumn: `${g.col + 1} / span ${cols}` }}>
            <div className="rec-tiles" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {g.items.map(r => <RecordTile key={r.key} r={r} tab={tab} onPick={onPick} />)}
            </div>
          </section>
        );
      })}
    </div>
  );
}

type Phase = Gesture['touch']['phase'];

/**
 * The kiosk's records: every variant with a record as big tiles, grouped by game, on pages (docs/UI.md, Lobby i QR).
 * The pages sit in a strip that a critically damped spring (rAF, only `transform`) moves: by swipe (the strip is under the
 * finger 1:1, and on release the spring starts with the finger's speed towards the page its momentum reaches, one page
 * at most), by the dots, and by itself every 10 s (not while a finger is on the strip or while `paused`, the attempt popup
 * being open). A moving strip can be caught at any moment and is then held where it is. The strip has the first page once
 * more behind the last, so the rotation slides on from the last page to the first instead of running back. A tap opens the
 * attempt popup. The pointer logic is the pure gesture machine in records.ts; this only applies its results.
 */
function RecordGrid({ lastId, paused, onPick }: { lastId: number | undefined; paused: boolean; onPick: (r: LobbyRecord) => void }) {
  const [records, setRecords] = useState<LobbyRecord[] | null>(null);
  useEffect(() => {
    let live = true;
    fetch('/api/lobby/records?top=1').then(r => r.json()).then((r: LobbyRecord[]) => live && setRecords(r)).catch(() => live && setRecords([]));
    return () => { live = false; };
  }, [lastId]);
  const pages = useMemo(() => recordPages(records ?? []), [records]);
  const n = pages.length;
  const [page, setPage] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  // Counts every page change, so a tap on the dot of the current page also starts the 10 s over.
  const [changes, setChanges] = useState(0);
  // The current page for the handlers that outlive a render (resize, the window's pointer end).
  const pageNow = useRef(0);
  const cur = Math.min(page, Math.max(0, n - 1));
  const pager = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const dots = useRef<HTMLElement[]>([]);
  // The strip: x px from the first page (n * width is the copy of the first page behind the last), v px/s, the spring's goal.
  const strip = useRef({ x: 0, v: 0, goal: 0, response: SWIPE_RESPONSE, raf: 0, last: 0 });
  const gesture = useRef<Gesture>(idleGesture);
  const windowEnd = useRef<((e: PointerEvent) => void) | null>(null);
  const width = () => pager.current?.getBoundingClientRect().width || 1;

  const paint = (x: number) => {
    const w = width();
    if (track.current) track.current.style.transform = `translate3d(${-x}px, 0, 0)`;
    dots.current.forEach((d, i) => d?.style.setProperty('--k', String(dotWeight(x / w, i, n))));
  };
  const stop = () => { cancelAnimationFrame(strip.current.raf); strip.current.raf = 0; };
  const put = (x: number) => { const s = strip.current; stop(); s.x = x; s.v = 0; paint(x); };
  const turn = (to: number) => { pageNow.current = to; setPage(to); setChanges(c => c + 1); };
  // A tile keeps the focus (back from the attempt popup) when its page slides away; focus inside an aria-hidden page is not allowed.
  useEffect(() => {
    const el = document.activeElement;
    if (el instanceof HTMLElement && track.current?.contains(el) && el.closest('[aria-hidden="true"]')) el.blur();
  }, [cur]);
  /** The spring runs to its goal; on the copy of the first page it lands, the strip goes back to the real one unseen. */
  const frame = (t: number) => {
    const s = strip.current;
    const dt = Math.min((t - s.last) / 1000, 1 / 30);
    s.last = t;
    ({ x: s.x, v: s.v } = springStep(s.x, s.v, s.goal, dt, s.response));
    if (Math.abs(s.x - s.goal) < 0.4 && Math.abs(s.v) < 8) {
      s.x = s.goal === n * width() ? 0 : s.goal;
      s.v = 0;
      s.raf = 0;
    } else s.raf = requestAnimationFrame(frame);
    paint(s.x);
  };
  /** Lets the strip run to page `to` (n: the copy of the first) from where it is, with the speed it has. */
  const spring = (to: number, response: number) => {
    const s = strip.current;
    s.goal = to * width();
    s.response = response;
    if (!s.raf) { s.last = performance.now(); s.raf = requestAnimationFrame(frame); }
  };
  const go = (to: number, wrap = false, response = SWIPE_RESPONSE) => {
    turn(to % n);
    spring(wrap ? n : to, response);
  };
  /** Does what the gesture machine says: stop, hold or run on. */
  const apply = (r: GestureResult, el?: HTMLElement, id?: number) => {
    gesture.current = r.gesture;
    setPhase(r.gesture.touch.phase);
    const m = r.move, s = strip.current;
    if (m?.kind === 'stop') { stop(); s.v = 0; }
    else if (m?.kind === 'hold') { s.x = m.x; paint(m.x); }
    else if (m?.kind === 'spring') { s.v = m.v; turn(m.to % n); spring(m.to, SWIPE_RESPONSE); }
    if (r.locked && el && id !== undefined) { try { el.setPointerCapture(id); } catch { /* the pointer is gone */ } }
  };
  useEffect(() => () => { stop(); if (windowEnd.current) { window.removeEventListener('pointerup', windowEnd.current); window.removeEventListener('pointercancel', windowEnd.current); } }, []);
  // New pages (the list was reloaded) or a resized screen: stay on the page you are on, or on the last one when yours is gone.
  useLayoutEffect(() => {
    const at = () => {
      const p = Math.min(pageNow.current, Math.max(0, n - 1));
      if (p !== pageNow.current) { pageNow.current = p; setPage(p); }
      put(p * width());
    };
    at();
    window.addEventListener('resize', at);
    return () => window.removeEventListener('resize', at);
  }, [pages]);
  useLayoutEffect(() => paint(strip.current.x));

  // Rotation counts only while nobody touches the strip: a finger down (even without a drag) holds it, and the 10 s start over at the release.
  useEffect(() => {
    if (n < 2 || paused || phase !== 'idle') return;
    const t = window.setTimeout(() => { const next = nextPage(cur, n); go(next.page, next.wrap, ROTATE_RESPONSE); }, ROTATE_MS);
    return () => clearTimeout(t);
  }, [n, cur, paused, phase, changes]);

  const step = (e: { pointerId: number; clientX: number; clientY: number; timeStamp: number; pointerType: string; button: number }): PointerStep =>
    ({ id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, mouse: e.pointerType === 'mouse', button: e.button });
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = strip.current, w = width();
    const r = gestureDown(gesture.current, step(e), { x: s.x, moving: s.raf !== 0 || s.x !== Math.round(s.x / w) * w }, w, n);
    if (r.gesture === gesture.current) return;
    apply(r);
    // The release may come outside the strip (a mouse that left it before the drag locked): the window ends the gesture then.
    const end = (ev: PointerEvent) => {
      const res = gestureEnd(gesture.current, step(ev), width());
      if (res.gesture === gesture.current) return;
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      windowEnd.current = null;
      apply(res);
    };
    windowEnd.current = end;
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => apply(gestureMove(gesture.current, step(e), width()), e.currentTarget, e.pointerId);
  // The click that ends a drag, or that catches the moving strip, is not a tap on a tile.
  const onClick = (e: React.MouseEvent) => {
    const c = gestureClick(gesture.current);
    gesture.current = c.gesture;
    if (c.blocked) { e.stopPropagation(); e.preventDefault(); }
  };
  // The first dot while the strip runs on to the copy of the first page: on to the copy, not back through every page.
  const onDot = (i: number) => go(i, i === 0 && strip.current.x > (n - 1) * width());

  return (
    <>
      <div ref={pager} className={`rec-pager ${phase === 'dragging' ? 'dragging' : ''}`} onPointerDown={onDown} onPointerMove={onMove} onClickCapture={onClick}>
        {records !== null && n === 0 ? (
          <div className="rec-page" style={{ gridTemplateColumns: '1fr', gridTemplateRows: '1fr' }}><NoRecords /></div>
        ) : (
          <div className="rec-track" ref={track}>
            {pages.map((p, i) => <RecordPageView key={i} page={p} tab={i === cur} onPick={onPick} />)}
            {n > 1 && <RecordPageView page={pages[0]} tab={false} onPick={onPick} />}
          </div>
        )}
      </div>
      <div className="rec-foot">
        {n > 1 && (
          <>
            <div className="rec-dots">
              {pages.map((_, i) => <button key={i} className="rec-dot" aria-label={t('Records page {i} of {n}', { i: i + 1, n })} aria-current={i === cur ? 'true' : undefined} onClick={() => onDot(i)}><i ref={el => { if (el) dots.current[i] = el; }} /></button>)}
            </div>
            <div className="rec-names">{pages[cur].groups.map(groupTitle).join(' · ')}</div>
          </>
        )}
        <a className="all-link" href="/stats">{t('All records')} <span className="arrow" aria-hidden="true">→</span></a>
      </div>
    </>
  );
}

/**
 * “Record attempt”: the record's game and options are fixed, only the players are chosen. Solo takes exactly one, co-op
 * two or more; nobody is picked at first, and there is no Guest (a guest keeps no record).
 */
/** Player tiles a row in Record attempt: 4 up to 8 players, then 5 up to 10, then 6 (more rows only past 18). */
export const attemptColumns = (n: number) => (n <= 8 ? 4 : n <= 10 ? 5 : 6);

/** "Ola & Ewa", "Ola, Ewa & Kuba"; from four on the first three and how many more, so the line stays one line. */
export function teamLine(names: string[]) {
  if (names.length > 3) return `${names.slice(0, 3).join(', ')} +${names.length - 3}`;
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names.at(-1)}` : names.join('');
}

/**
 * Record attempt (docs/UI.md): on the left the record on its orange panel, the podium and the team as it fills in;
 * on the right the players as tiles and Start. Kiosk only: the phone opens New match with the record's options.
 */
export function AttemptDialog({ record: r, players, onStart, onClose }: { record: LobbyRecord; players: PlayerInfo[]; onStart: (cmd: NonNullable<ReturnType<typeof attemptCommand>>) => Promise<boolean>; onClose: () => void }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useModal(box, onClose);
  usePopupFit(box);
  const faces = useMemo(() => facesOf(players.map(p => ({ playerId: p.id, name: p.name })), players), [players]);
  // Someone archived meanwhile (from a phone) leaves the choice.
  const shown = picked.filter(id => players.some(p => p.id === id));
  const ready = attemptReady(r, shown.length);
  const team = shown.map(id => players.findIndex(p => p.id === id));
  const start = async () => {
    const cmd = attemptCommand(r, shown, players);
    if (!cmd || busy) return;
    setBusy(true);
    try {
      if (await onStart(cmd)) onClose();
    } finally {
      setBusy(false);
    }
  };
  // “Target 121” is 121 with no unit, as on the tiles (`splitValue`).
  const steps = [{ who: r.who, value: r.value }, ...r.chase].map((c, i) => { const [num, unit] = splitValue(c.value); return { place: i + 1, num, unit, by: c.who, mine: false }; });
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div ref={box} tabIndex={-1} className="dialog attempt" role="dialog" aria-modal="true" aria-label={t('Record attempt')}>
        <section className="attempt-rec">
          <div className="attempt-game"><GameIcon game={r.game} /><span>{r.title}</span></div>
          <div className="attempt-pills">{r.sub.split(' · ').map(x => <span key={x}>{x}</span>)}</div>
          <RecordPodium steps={steps} />
          <div className={`attempt-team ${ready ? 'ok' : ''}`}>
            <div className="caps">{r.coop ? t('Your team') : t('Challenger')}</div>
            {team.length
              ? <div className="attempt-who">
                  <span className="attempt-avs">{team.map(i => <Avatar key={players[i].id} a={faces[i]} name={players[i].name} decorative />)}</span>
                  <b>{teamLine(team.map(i => players[i].name))}</b>
                </div>
              : <div className="attempt-who empty">{attemptHint(r)}</div>}
          </div>
        </section>
        <section className="attempt-pick">
          <header>
            <div><div className="caps">{t('Record attempt')}</div><h2>{t("Who's throwing?")}</h2></div>
            <button className="icon-btn" aria-label={t('Close')} onClick={onClose}>{Icon.close(22)}</button>
          </header>
          <div className={`attempt-hint ${ready ? 'ok' : ''}`}>
            <span>{attemptHint(r)}</span>
            <span className="num">{r.coop ? t('{n} of max {max}', { n: shown.length, max: r.maxPlayers }) : t('{n} of 1', { n: shown.length })}</span>
          </div>
          <div className={`attempt-tiles ${players.length > 8 ? 'many' : ''}`} style={{ '--cols': attemptColumns(players.length) } as CSSProperties}>
            {players.map((p, i) => {
              const on = shown.includes(p.id);
              return (
                <PlayerButton key={p.id} name={p.name} on={on} className={`attempt-player ${on ? 'on' : ''}`} disabled={!on && r.maxPlayers > 1 && shown.length >= r.maxPlayers}
                  onPick={() => setPicked(cur => togglePick(r, cur.filter(id => players.some(x => x.id === id)), p.id))}>
                  <Avatar a={faces[i]} name={p.name} decorative />
                  <span className="n" title={p.name}>{p.name}</span>
                  {on && <span className="ck">{Icon.check(16)}</span>}
                </PlayerButton>
              );
            })}
          </div>
          <div className="actions">
            <button className="btn" onClick={onClose}>{t('Cancel')}</button>
            <button className="btn primary" disabled={!ready || busy} onClick={() => void start()}>{t('Start attempt')}</button>
          </div>
        </section>
      </div>
    </>
  );
}

export function Lobby({ s, onMenu, onBoard, onNew, onNewTournament, overlay }: {
  s: ClientState; onMenu: () => void; onBoard?: () => void; onNew: () => void; onNewTournament: () => void; overlay?: ReactNode }) {
  const last = s.lastMatch;
  const [attempt, setAttempt] = useState<LobbyRecord | null>(null);
  const takeThen = async (fn: () => void | Promise<unknown>) => {
    if (!s.you.isPilot && !(await act({ type: 'takeControl' })).ok) return;
    await fn();
  };
  const players = s.players.filter(p => !p.archived);

  return (
    <div className="big">
      <BigHeader s={s} onBoard={onBoard} onMenu={onMenu} />
      {!s.board.connected && <div className="banner">{t('Board offline · check Board Manager on {address}', { address: s.board.address })}</div>}
      {s.rotateBoardDue && !s.match && (
        <div className="banner info">
          {t('Rotate the board 3 sectors')}
          <button className="btn banner-btn" onClick={() => takeThen(() => act({ type: 'boardRotated' }))}>{t('Done')}</button>
        </div>
      )}
      <main className="lobby-main">
        <div className="lobby-records-col">
          <div className="rec-head"><span className="caps">{t('Office records')}</span><span className="muted">{t('Tap one to beat it')}</span></div>
          <RecordGrid lastId={last?.id} paused={attempt !== null} onPick={r => takeThen(() => setAttempt(r))} />
        </div>
        <aside className="lobby-col">
          {/* With a tournament on, its card takes the heading's place: 1080 px has room for one ready match (docs/TURNIEJE.md, Ekrany). */}
          {s.tournaments.length === 0 && (
            <div className="lobby-text">
              <div className="kicker">{last ? t('READY FOR THE NEXT ONE') : t('NO MATCH YET')}</div>
              <h1>{t('Game on?')}</h1>
            </div>
          )}
          <NewMatchButton onClick={() => takeThen(onNew)} />
          {last && !last.tournament && <RematchButton last={last} players={s.players} onClick={() => takeThen(() => act({ type: 'rematch' }))} />}
          {s.tournaments.length > 0 && (
            <TournamentsCard s={s} max={1} onNew={() => takeThen(onNewTournament)}
              onStart={r => takeThen(() => act({ type: 'startTournamentMatch', id: r.tournament.id, slot: r.match.slot }))}
              onOpen={id => takeThen(() => act({ type: 'showTournament', id }))} />
          )}
          <LastMatchCard last={last} players={s.players} />
          <nav className="home-tiles"><PlayersTile players={s.players} /><EffectsTile fx={s.effects} /></nav>
        </aside>
      </main>
      <HowToOverlay s={s} />
      <Presence>{attempt && <AttemptDialog record={attempt} players={players} onClose={() => setAttempt(null)} onStart={async cmd => { let ok = false; await takeThen(async () => { ok = (await act(cmd)).ok; }); return ok; }} />}</Presence>
      {overlay}
    </div>
  );
}
