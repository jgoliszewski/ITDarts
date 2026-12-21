import type { CSSProperties, ReactNode } from 'react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import type { ClientState, LobbyRecord, PlayerInfo } from '../../../server/protocol.ts';
import { GameIcon } from '../components/GameIcon.tsx';
import { HowToOverlay } from '../components/HowTo.tsx';
import { Icon, Presence, act, useModal } from '../components/ui.tsx';
import { Avatar } from '../components/Avatar.tsx';
import { EffectsTile, LastMatchCard, NewMatchButton, PlayersTile, RematchButton, TournamentsCard } from '../components/Home.tsx';
import { usePopupFit } from '../components/popupFit.ts';
import { PlayerButton } from '../components/SetupParts.tsx';
import { HolderAvatars, RecordPodium } from '../components/ResultCard.tsx';
import { facesOf } from '../match.ts';
import { NoRecords, RecordTile } from '../components/RecordTile.tsx';
import type { MosaicSpan } from '../records.ts';
import { attemptCommand, attemptHint, attemptReady, emptyVariant, gameTable, groupByGame, isEmptyVariant, mosaicLayout, splitValue, togglePick } from '../records.ts';
import { GAMES, MAX_PLAYERS, type GameId } from '../../../games/index.ts';
import { BigHeader } from './Scoreboard.tsx';
import { t, tn } from '../i18n.ts';

/**
 * Office records of the minigames on the phone pilot's home (D6): one tile per variant with a record, in two columns,
 * game by game in the order of the game groups; each tile names its game. A tap opens New match with that game set up like the record's match;
 * reloaded whenever a new match is saved. The kiosk has its own mosaic of games (`RecordBoard`).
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

/** Back to the mosaic after this long without a touch on an open game, so the kiosk does not stay on one game. */
const GAME_IDLE_MS = 60_000;

function Value({ value }: { value: string }) {
  const [num, unit] = splitValue(value);
  return <span className="val"><span className="num">{num}</span>{unit && <span className="unit">{unit}</span>}</span>;
}

/** A game on the mosaic: its most played variant's record and how many records the game has. */
function GameTile({ items, span, onPick }: { items: LobbyRecord[]; span: MosaicSpan; onPick: () => void }) {
  const head = items[0];
  return (
    <button className={`rec-game-tile ${span ? `span-${span}` : ''}`} style={span ? { gridArea: span === 'big' ? 'span 2 / span 2' : 'span 1 / span 2' } : undefined} onClick={onPick}>
      <GameIcon game={head.game} />
      <b className="nm">{head.title}</b>
      <span className="best"><Value value={head.value} /><span className="who">{head.who}</span></span>
      {/* Which variant that record is, or “133” reads as the game's only one. */}
      {items.length > 1 && <span className="vr">{head.sub || t('Standard')}</span>}
      <span className="more">{items.length > 1 ? <>{tn(items.length, '{n} record', '{n} records')} <span aria-hidden="true">→</span></> : head.sub || t('Standard')}</span>
    </button>
  );
}

/** A variant of an open game: the record and who holds it, big; the chase is in Record attempt. */
function RecordCell({ r, onPick }: { r: LobbyRecord; onPick: (r: LobbyRecord) => void }) {
  return (
    <button className="rec-cell" onClick={() => onPick(r)} aria-label={t('Record attempt: {label}, record {value} by {who}', { label: r.label, value: r.value, who: r.who })}>
      <Value value={r.value} />
      <span className="who" title={r.who}><HolderAvatars who={r.who} max={3} /><b>{r.who}</b></span>
    </button>
  );
}

/** An open game: a row per set of options, a Solo and a Co-op column, the record in every cell. */
function GameView({ items, onBack, onPick }: { items: LobbyRecord[]; onBack: () => void; onPick: (r: LobbyRecord) => void }) {
  const { cols, rows } = gameTable(items);
  const head = cols.includes(true);
  return (
    <div className="rec-game">
      <div className="rec-game-top">
        <button className="rec-back" onClick={onBack}><span aria-hidden="true">←</span> {t('All games')}</button>
        <span className="rec-game-name"><GameIcon game={items[0].game} /><b>{items[0].title}</b></span>
        <span className="muted">{tn(items.length, '{n} record', '{n} records')}</span>
      </div>
      <div className="rec-table" style={{ gridTemplateColumns: `calc(190 * var(--u)) repeat(${cols.length}, minmax(0, 1fr))`, gridTemplateRows: `${head ? 'auto ' : ''}repeat(${rows.length}, minmax(0, calc(440 * var(--u))))` }}>
        {head && <><span />{cols.map(c => <span key={String(c)} className="rec-col">{c ? 'Co-op' : 'Solo'}</span>)}</>}
        {rows.map(row => {
          const [main, ...rest] = (row.label || t('Standard')).split(' · ');
          return (
            <Fragment key={row.label}>
              <div className="rec-row"><b>{main}</b>{rest.length > 0 && <span>{rest.join(' · ')}</span>}</div>
              {row.cells.map((r, i) => {
                if (r) return <RecordCell key={r.key} r={r} onPick={onPick} />;
                const free = emptyVariant(row.cells.find(c => c !== null)!, cols[i], GAMES[items[0].game].maxPlayers ?? MAX_PLAYERS);
                return (
                  <button key={free.key} className="rec-cell empty" onClick={() => onPick(free)} aria-label={t('Record attempt: {label}, no record yet', { label: free.label })}>
                    <b>{t('No record yet')}</b><span>{t('Be the first')}</span>
                  </button>
                );
              })}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The kiosk's records (docs/UI.md, Lobby i QR): a mosaic with a tile per game, the most played the biggest. A game with one
 * record opens Record attempt at a tap, one with more opens its view with a podium per variant. The open game goes back
 * to the mosaic by its button, after a minute without a touch (not while `paused`, the attempt popup being open), and when
 * it no longer has records.
 */
function RecordBoard({ lastId, paused, onPick }: { lastId: number | undefined; paused: boolean; onPick: (r: LobbyRecord) => void }) {
  const [records, setRecords] = useState<LobbyRecord[] | null>(null);
  useEffect(() => {
    let live = true;
    fetch('/api/lobby/records?top=1').then(r => r.json()).then((r: LobbyRecord[]) => live && setRecords(r)).catch(() => live && setRecords([]));
    return () => { live = false; };
  }, [lastId]);
  const games = useMemo(() => [...groupByGame(records ?? []).values()], [records]);
  const [open, setOpen] = useState<GameId | null>(null);
  const [touched, setTouched] = useState(0);
  const items = games.find(g => g[0].game === open);
  useEffect(() => {
    if (!items || paused) return;
    const timer = window.setTimeout(() => setOpen(null), GAME_IDLE_MS);
    return () => clearTimeout(timer);
  }, [items, paused, touched]);
  const layout = mosaicLayout(games.length);

  return (
    <>
      <div className="rec-board" onPointerDown={() => setTouched(n => n + 1)}>
        {records !== null && games.length === 0 ? <NoRecords />
          : items ? <GameView items={items} onBack={() => setOpen(null)} onPick={onPick} />
          : (
            <div className="rec-mosaic" style={{ gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))` }}>
              {games.map((g, i) => <GameTile key={g[0].game} items={g} span={layout.spans[i]} onPick={() => (g.length > 1 ? setOpen(g[0].game) : onPick(g[0]))} />)}
            </div>
          )}
      </div>
      <div className="rec-foot">
        <a className="all-link" href="/stats">{t('All records')} <span className="arrow" aria-hidden="true">→</span></a>
      </div>
    </>
  );
}

/**
 * “Record attempt”: the record's game and options are fixed, only the players are chosen. Solo takes exactly one, co-op
 * two or more; nobody is picked at first, and there is no Guest (a guest keeps no record).
 */
/** Player tiles a row in Record attempt: 4 up to 12 players (3 rows), then 5 up to 15, then 6 (more rows only past 18). */
export const attemptColumns = (n: number) => (n <= 12 ? 4 : n <= 15 ? 5 : 6);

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
          {isEmptyVariant(r) ? <div className="attempt-none"><b>{t('No record yet')}</b><span>{t('The first result sets it')}</span></div> : <RecordPodium steps={steps} />}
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

export function Lobby({ s, onMenu, onBoard, onNew, overlay }: {
  s: ClientState; onMenu: () => void; onBoard?: () => void; onNew: () => void; overlay?: ReactNode }) {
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
          <RecordBoard lastId={last?.id} paused={attempt !== null} onPick={r => takeThen(() => setAttempt(r))} />
        </div>
        <aside className="lobby-col">
          <div className="lobby-text">
            <div className="kicker">{last ? t('READY FOR THE NEXT ONE') : t('NO MATCH YET')}</div>
            <h1>{t('Game on?')}</h1>
          </div>
          <NewMatchButton onClick={() => takeThen(onNew)} />
          {last && !last.tournament && <RematchButton last={last} players={s.players} onClick={() => takeThen(() => act({ type: 'rematch' }))} />}
          <TournamentsCard s={s} max={1} onOpen={() => takeThen(() => act({ type: 'showTournament', id: 'list' }))} />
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
