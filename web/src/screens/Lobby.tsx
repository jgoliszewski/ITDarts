import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ClientState, HomeHighlights, LobbyRecord, PlayerInfo } from '../../../server/protocol.ts';
import type { GameId } from '../../../games/index.ts';
import { GameIcon } from '../components/GameIcon.tsx';
import { HowToOverlay } from '../components/HowTo.tsx';
import { Icon, Presence, act, useModal } from '../components/ui.tsx';
import { Avatar } from '../components/Avatar.tsx';
import { EffectsTile, LastMatchCard, NewMatchButton, NewestRecordCard, PlayerOfMonthPoster, PlayersTile, StreakPoster, TournamentsCard, WeekCard } from '../components/Home.tsx';
import { usePopupFit } from '../components/popupFit.ts';
import { RecordPodium } from '../components/ResultCard.tsx';
import { facesOf } from '../match.ts';
import { NoRecords, RecordTile } from '../components/RecordTile.tsx';
import { attemptCommand, attemptHint, attemptReady, groupByGame, splitValue, togglePick } from '../records.ts';
import { BigHeader } from './Scoreboard.tsx';
import { t } from '../i18n.ts';

/** A tile's data: again after every saved match, and every 10 minutes, so an idle kiosk follows the calendar. Undefined while it loads. */
function useLive<T>(url: string, lastId: number | undefined): T | undefined {
  const [data, setData] = useState<T>();
  useEffect(() => {
    let live = true;
    const load = () => void fetch(url).then(r => r.json()).then((d: T) => live && setData(d)).catch(() => undefined);
    load();
    const timer = window.setInterval(load, 600_000);
    return () => { live = false; clearInterval(timer); };
  }, [url, lastId]);
  return data;
}

/**
 * Office records of the minigames on the phone pilot's home (D6): one tile per variant with a record, in two columns,
 * game by game in the order of the game groups; each tile names its game. A tap opens New match with that game set up like the record's match;
 * reloaded whenever a new match is saved. The kiosk shows only the newest one.
 */
export function Records({ lastId, onPick }: { lastId: number | undefined; onPick: (r: LobbyRecord) => void }) {
  const records = useLive<LobbyRecord[]>('/api/lobby/records', lastId);
  if (!records) return null;
  return (
    <section className="lobby-records">
      <div className="caps">{t('Office records')}</div>
      {records.length === 0
        ? <NoRecords />
        : <div className="record-list">{[...groupByGame(records)].flatMap(([, items]) => items).map(r => <RecordTile key={r.key} r={r} onPick={onPick} />)}</div>}
    </section>
  );
}

/**
 * “All records” (docs/UI.md): every office record, one game at a time, so 121's eight variants never stand next to other
 * games' ones. A tap on a record opens Record attempt.
 */
export function RecordsDialog({ records, game, onGame, onPick, onClose }: { records: LobbyRecord[]; game: GameId; onGame: (g: GameId) => void; onPick: (r: LobbyRecord) => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useModal(box, onClose);
  usePopupFit(box);
  const games = groupByGame(records);
  const shown = games.get(game) ?? [];
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div ref={box} tabIndex={-1} className="dialog records-pick" role="dialog" aria-modal="true" aria-label={t('Office records')}>
        <nav>
          {[...games].map(([g, items]) => (
            <button key={g} aria-pressed={g === game} onClick={() => onGame(g)}>
              <GameIcon game={g} /><b>{items[0].title}</b><span className="num">{items.length}</span>
            </button>
          ))}
        </nav>
        <section>
          <header>
            <div><div className="caps">{t('Office records')}</div><h2>{shown[0]?.title}</h2></div>
            <button className="icon-btn" aria-label={t('Close')} onClick={onClose}>{Icon.close(22)}</button>
          </header>
          <div className="record-list" key={game}>
            {shown.map(r => <RecordTile key={r.key} r={r} onPick={onPick} label={t('Record attempt: {label}, record {value} by {who}', { label: r.label, value: r.value, who: r.who })} />)}
          </div>
        </section>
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
                <button key={p.id} className={`attempt-player ${on ? 'on' : ''}`} aria-pressed={on} disabled={!on && r.maxPlayers > 1 && shown.length >= r.maxPlayers}
                  onClick={() => setPicked(cur => togglePick(r, cur.filter(id => players.some(x => x.id === id)), p.id))}>
                  <Avatar a={faces[i]} name={p.name} decorative />
                  <span className="n" title={p.name}>{p.name}</span>
                  {on && <span className="ck">{Icon.check(16)}</span>}
                </button>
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
  // The game open in “All records”; it stays while an attempt is open, so closing that one comes back to the list.
  const [listed, setListed] = useState<GameId | null>(null);
  const records = useLive<LobbyRecord[]>('/api/lobby/records', last?.id);
  const home = useLive<HomeHighlights>('/api/stats/home', last?.id);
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
      <main className="home-grid">
        <NewMatchButton onClick={() => takeThen(onNew)} />
        <TournamentsCard s={s} max={1} onOpen={() => takeThen(() => act({ type: 'showTournament', id: 'list' }))} />
        <NewestRecordCard records={records} onPick={r => takeThen(() => setAttempt(r))} onAll={r => setListed(r.game)} />
        <LastMatchCard last={last} players={s.players} onRematch={() => takeThen(() => act({ type: 'rematch' }))} />
        <WeekCard week={home?.week} />
        <StreakPoster streak={home?.streak} players={s.players} />
        <PlayerOfMonthPoster best={home?.player} players={s.players} />
        <nav className="home-tiles"><PlayersTile players={s.players} /><EffectsTile fx={s.effects} /></nav>
      </main>
      <HowToOverlay s={s} />
      <Presence>{listed && !attempt && records && <RecordsDialog records={records} game={listed} onGame={setListed} onClose={() => setListed(null)} onPick={r => void takeThen(() => setAttempt(r))} />}</Presence>
      <Presence>{attempt && <AttemptDialog record={attempt} players={players} onClose={() => setAttempt(null)} onStart={async cmd => { let ok = false; await takeThen(async () => { ok = (await act(cmd)).ok; }); return ok; }} />}</Presence>
      {overlay}
    </div>
  );
}
