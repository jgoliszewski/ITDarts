import { useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { GameId } from '../../../games/index.ts';
import type { Key } from '../../../games/i18n.ts';
import { GAMES, GAME_GROUPS, isGameId } from '../../../games/index.ts';
import type { AvatarSpec } from '../../../server/avatar.ts';
import { freeColor } from '../../../server/avatar.ts';
import type { GameStatsResponse, H2HResponse, HeatResponse, MonthHighlights, PlayerListItem, PlayerStatsResponse, RecentMatch, RecordTable, StatsWindow } from '../../../server/protocol.ts';
import { Avatar, NO_COLOR } from '../components/Avatar.tsx';
import { AvatarEditor, Swatches } from '../components/AvatarEditor.tsx';
import type { Row } from '../components/Compare.tsx';
import { fmtDistance, gameCompareRows, playerColor } from '../components/Compare.tsx';
import { GameIcon } from '../components/GameIcon.tsx';
import { Heatmap } from '../components/Heatmap.tsx';
import { HolderAvatars } from '../components/ResultCard.tsx';
import { Stat, DeltaTag, TrendChart } from '../components/StatParts.tsx';
import { Dialog, Dropdown, EmptyState, Icon, Logo, Presence, act, toast } from '../components/ui.tsx';
import { facesOf } from '../match.ts';
import { useSnapshot } from '../net.ts';
import {
  MIN_TREND, WINDOWS, X01_METRICS, dartsFact, delta, doubleName, soloGaps, fmtPct, marksTable, noTrendNote, percent, previousLabel, profileMetrics, visitShare,
  windowLabel, windowPhrase, windowsShown, winTile, x01Delta,
} from '../stats.ts';
import type { MarksTable } from '../stats.ts';
import { m, t, tn, tr } from '../i18n.ts';
import { MatchPage } from './MatchDetails.tsx';
import { getJson, useAsync, useJson } from '../useJson.ts';
import { fmtAvg, fmtNum, shortDate, store } from '../util.ts';

const WINDOW_KEY = 'itdarts.statsWindow';
/** Doubles thrown fewer times than this say little: their bar and % are muted. */
const FEW_ATTEMPTS = 5;

function go(path: string) {
  history.pushState(null, '', path);
  dispatchEvent(new PopStateEvent('popstate'));
}

/** One switch: the four everyday Okna, the rest under More (docs/STATYSTYKI.md, Okna). Scrolls sideways on a phone. */
function WindowPicker({ value, onChange, unit = 'legs' }: { value: StatsWindow; onChange: (w: StatsWindow) => void; unit?: 'legs' | 'matches' }) {
  const [more, setMore] = useState(false);
  const shown = windowsShown(more, value);
  return (
    <div className="windows">
      <div className="seg" role="group" aria-label={t('Window')}>
        {shown.map(w => <button key={w} aria-pressed={value === w} onClick={() => onChange(w)}>{windowLabel(w, unit)}</button>)}
        {shown.length < WINDOWS.length && <button className="more" onClick={() => setMore(true)}>{t('More')}</button>}
      </div>
    </div>
  );
}

function H2H({ a, b, w }: { a: number; b: number; w: StatsWindow }) {
  const { data } = useJson<H2HResponse>(`/api/stats/h2h?a=${a}&b=${b}&window=${w}`);
  if (!data) return null;
  return (
    <div className="box">
      <div className="caps">{w.startsWith('l') ? t('Head to head · last meetings') : t('Head to head')}</div>
      <div className="h2h">
        <div><b>{data.players[0].name}</b><div className="num">{data.wins[0]}</div><span className="muted">{t('avg {n}', { n: fmtAvg(data.avg[0]) })}</span></div>
        <span className="muted">{tn(data.played, '{n} match', '{n} matches')}</span>
        <div><b>{data.players[1].name}</b><div className="num">{data.wins[1]}</div><span className="muted">{t('avg {n}', { n: fmtAvg(data.avg[1]) })}</span></div>
      </div>
    </div>
  );
}

/** The Average chart, in its own section; nothing below 3 matches. */
function TrendChartBox({ trend, avg }: { trend: PlayerStatsResponse['trend']; avg: number | null }) {
  if (trend.length < MIN_TREND) return null;
  return (
    <div className="section">
      <div className="caps">{t('Average · match by match')}</div>
      <TrendChart points={trend.map(t => t.avg)} dates={trend.map(t => t.endedAt)} avg={avg} />
      <p className="muted note">{t('The dashed line is the average of the whole window.')}</p>
    </div>
  );
}

/** How well each double is hit, most thrown first; the bull is a double like the rest (docs/STATYSTYKI.md). */
function DoubleTable({ rows }: { rows: PlayerStatsResponse['x01']['doubles'] }) {
  if (rows.length === 0) return null;
  return (
    <div className="section">
      <div className="caps">{t('Doubles')}</div>
      <div className="dbl head"><span>{t('Double')}</span><span /><span>{t('Hit|doubles')}</span><span>{t('Attempts')}</span><span>%</span></div>
      {rows.map(r => {
        const share = percent(r.hits, r.attempts) ?? 0;
        return (
          <div key={r.double} className={`dbl ${r.attempts < FEW_ATTEMPTS ? 'few' : ''}`}>
            <b>{doubleName(r.double)}</b>
            <div className="bar"><i style={{ width: `${share}%` }} /></div>
            <span className="num">{r.hits}</span>
            <span className="num">{r.attempts}</span>
            <span className="num pct">{share}%</span>
          </div>
        );
      })}
    </div>
  );
}

/** Small tiles at the bottom of a profile: darts thrown (when not shown above) and the distance walked in the window. */
function FunFacts({ distance, darts, dartsSub }: { distance?: number; darts?: number; dartsSub?: string }) {
  if (darts === undefined && !distance) return null;
  return (
    <div className="section fun">
      <div className="caps">{t('Fun facts')}</div>
      <div className="stat-grid">
        {darts !== undefined && <Stat l={t('Darts')} v={String(darts)} s={dartsSub} />}
        {distance ? <Stat l={t('Distance walked')} v={fmtDistance(distance)} /> : null}
      </div>
    </div>
  );
}

const resultLabel: Record<RecentMatch['result'], () => string> = {
  won: () => t('WON'), lost: () => t('LOST'), saved: () => t('ENDED'), played: () => t('PLAYED'), left: () => t('LEFT'),
};

/** The player's last matches of this game in the Okno, the result from their side; a tap opens the match (docs/STATYSTYKI.md#szczegóły-meczu-z-historii). */
function RecentMatches({ id, rows, game }: { id: number; rows: RecentMatch[]; game: GameId }) {
  if (rows.length === 0) return null;
  const prefix = `${GAMES[game].name} · `;
  return (
    <div className="section">
      <div className="caps">{t('Recent matches')}</div>
      {rows.map(r => (
        <button key={r.id} className="match-row open" onClick={() => go(`/stats/${id}/match/${r.id}`)}>
          <span className={`res ${r.result === 'played' ? 'saved' : r.result}`}>{resultLabel[r.result]()}</span>
          <div className="grow">{r.opponents === null ? 'Solo' : t('vs {names}', { names: r.opponents })}<small>{r.description.startsWith(prefix) ? r.description.slice(prefix.length) : r.description} · {shortDate(r.endedAt)}</small></div>
          {/* A bare “Won” only repeats the result on the left. */}
          {r.score && r.score !== t('Won') && <span className="num">{r.score}</span>}
          <span className="chev" aria-hidden>{Icon.right(18)}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * Nothing to show: a player who never played this game, or nothing in this time Okno with a way out
 * (DESIGN.md, EmptyState; one pattern for X01 and minigames).
 */
function NoData({ name, game, w, setW }: { name: string; game: GameId; w: StatsWindow; setW: (w: StatsWindow) => void }) {
  const phrase = windowPhrase(w);
  const title = game === 'x01' ? t("{name} hasn't played yet", { name }) : t("{name} hasn't played {game} yet", { name, game: GAMES[game].name });
  if (!phrase) return <div className="box"><EmptyState title={title} text={t('Pick {name} in New match.', { name })} /></div>;
  return (
    <div className="box">
      <EmptyState title={t('Nothing in {phrase}', { phrase })} text={t('No {game} for {name} in this window.', { game: GAMES[game].name, name })}
        action={<button className="btn" onClick={() => setW('all')}>{t('Show all time')}</button>} />
    </div>
  );
}

function Profile({ id, name, w, setW }: { id: number; name: string; w: StatsWindow; setW: (w: StatsWindow) => void }) {
  const { data, error } = useJson<PlayerStatsResponse>(`/api/stats/players/${id}?window=${w}`);
  const { data: heat } = useJson<HeatResponse>(`/api/stats/heat?ids=${id}&game=x01&window=${w}`);
  const [vs, setVs] = useState<number | null>(null);
  const never = !!data && data.x01.darts === 0 && data.results.played === 0 && !windowPhrase(w);
  return (
    <div className="profile">
      {!never && <WindowPicker value={w} onChange={setW} />}
      {error ? <p className="muted">{t('This player does not exist.')}</p> : !data ? <p className="muted">{t('Loading…')}</p>
        : <ProfileBody id={id} name={name} w={w} setW={setW} data={data} heat={heat} vs={vs} setVs={setVs} />}
    </div>
  );
}

/** The statistics of an X01 profile, below the Okno picker, which stays while it loads. */
function ProfileBody({ id, name, w, setW, data, heat, vs, setVs }: {
  id: number; name: string; w: StatsWindow; setW: (w: StatsWindow) => void; data: PlayerStatsResponse; heat: HeatResponse | null;
  vs: number | null; setVs: (v: number | null) => void;
}) {
  const x = data.x01;
  const prev = data.previous;
  const since = previousLabel(w);
  const empty = x.darts === 0 && data.results.played === 0;
  const none = noTrendNote(w);
  if (empty) return <NoData name={name || data.player.name} game="x01" w={w} setW={setW} />;
  return (
    <>
      <div className="stat-grid main">
        <Stat main hl l={tr(X01_METRICS.avg.label)} v={fmtAvg(x.avg)} delta={x01Delta('avg', x, prev)} vs={since} noTrend={none} />
        <Stat main l={tr(X01_METRICS.first9.label)} v={fmtAvg(x.first9)} delta={x01Delta('first9', x, prev)} vs={since} noTrend={none} />
        <Stat main l={tr(X01_METRICS.checkoutPct.label)} v={X01_METRICS.checkoutPct.plain(x.checkoutPct)} s={tn(x.checkoutAttempts, '{hits} / {n} dart', '{hits} / {n} darts', { hits: x.checkoutHits })}
          delta={x01Delta('checkoutPct', x, prev)} vs={since}
          noTrend={w !== 'all' && x.checkoutAttempts < 10 ? t('No trend · fewer than 10 attempts') : none} />
      </div>
      <TrendChartBox trend={data.trend} avg={x.avg} />
      <div className="stat-grid">
        <Stat l={t('Legs')} v={`${x.legsWon}/${x.legs}`} s={t('won / played')} />
        <Stat l={tr(X01_METRICS.bustRate.label)} v={fmtPct(x.bustRate)} s={tn(x.visits, '{c} of {n} visit', '{c} of {n} visits', { c: x.busts })} />
        <Stat l={tr(X01_METRICS.highestVisit.label)} v={fmtNum(x.highestVisit)} />
        <Stat l={tr(X01_METRICS.highestCheckout.label)} v={fmtNum(x.highestCheckout)} />
        <Stat l={tr(X01_METRICS.bestLeg.label)} v={fmtNum(x.bestLeg)} s={<span className="nobreak">{x.bestLegStart === null ? dartsUnit(x.bestLeg) : `${dartsUnit(x.bestLeg)} · ${x.bestLegStart}`}</span>} />
        <Stat l="60+" v={fmtPct(visitShare(x.c60, x))} s={tn(x.c60, '{n} visit', '{n} visits')} />
        <Stat l="80+" v={fmtPct(visitShare(x.c80, x))} s={tn(x.c80, '{n} visit', '{n} visits')} />
        <Stat l="100+" v={fmtPct(visitShare(x.c100, x))} s={tn(x.c100, '{n} visit', '{n} visits')} />
        <Stat l={t('Winrate')} v={data.results.winrate === null ? '–' : `${data.results.winrate}%`} s={tn(data.results.played, '{won} of {n} match', '{won} of {n} matches', { won: data.results.won })} />
      </div>
      <p className="muted note">{t('Winrate counts finished matches between registered players only. Matches with guests count for averages, not for wins.')}</p>
      <DoubleTable rows={x.doubles} />
      <PlayerHeat data={heat} />
      {data.opponents.length > 0 && (
        <div className="section">
          <div className="caps">{t('Opponents')}</div>
          <div className="chip-row">
            {data.opponents.map(o => (
              <button key={o.id} className={`chip ${vs === o.id ? 'on' : ''}`} onClick={() => setVs(vs === o.id ? null : o.id)}>
                {o.name} · {o.won}–{o.played - o.won}
              </button>
            ))}
          </div>
          {vs !== null && <H2H a={id} b={vs} w={w} />}
        </div>
      )}
      <RecentMatches id={id} rows={data.recent} game="x01" />
      <FunFacts distance={heat?.[0]?.distance} darts={x.darts} />
    </>
  );
}

const GAME_KEY = 'itdarts.statsGame';

/** The unit of a figure shown apart from its number (Best leg): “darts”, in the form the number takes. */
const dartsUnit = (n: number | null) => tn(n ?? 0, 'darts|unit', 'darts');

function GameProfile({ id, name, game, w, setW }: { id: number; name: string; game: GameId; w: StatsWindow; setW: (w: StatsWindow) => void }) {
  const { data, error } = useJson<GameStatsResponse>(`/api/stats/players/${id}?game=${game}&window=${w}`);
  const { data: heat } = useJson<HeatResponse>(`/api/stats/heat?ids=${id}&game=${game}&window=${w}`);
  const never = !!data && data.played === 0 && !windowPhrase(w);
  return (
    <div className="profile">
      {!never && <WindowPicker value={w} onChange={setW} unit="matches" />}
      {error ? <p className="muted">{t('This player does not exist.')}</p> : !data ? <p className="muted">{t('Loading…')}</p>
        : <GameBody id={id} name={name || data.player.name} game={game} w={w} setW={setW} data={data} heat={heat} />}
    </div>
  );
}

/** Cricket's visits by marks and White Horses, laid out as the X01 Doubles table (docs/STATYSTYKI.md#cricket-tury-według-marks-i-white-horse). */
function MarksSection({ table }: { table: MarksTable | null }) {
  if (!table) return null;
  return (
    <div className="section">
      <div className="caps">{t('Visits by marks')}</div>
      <div className="dbl marks head"><span>{t('Marks')}</span><span /><span>{t('Times')}</span><span>{t('Per match')}</span></div>
      {table.rows.map(r => (
        <div key={r.label} className={`dbl marks ${r.count ? '' : 'zero'} ${r.label === 'White Horse' ? 'wh' : ''}`}>
          <b>{tr(r.label)}</b>
          <div className="bar"><i style={{ width: `${r.share * 100}%` }} /></div>
          <span className="num">{r.count}</span>
          <span className="num pm">{r.perMatch}</span>
        </div>
      ))}
      {table.note && <p className="muted note">{table.note}</p>}
    </div>
  );
}

function GameBody({ id, name, game, w, setW, data, heat }: { id: number; name: string; game: GameId; w: StatsWindow; setW: (w: StatsWindow) => void; data: GameStatsResponse; heat: HeatResponse | null }) {
  const shown = profileMetrics(game, data);
  const win = winTile(data);
  const darts = dartsFact(data);
  if (data.played === 0) return <NoData name={name} game={game} w={w} setW={setW} />;
  return (
    <>
      <div className="stat-grid main">
        {shown.filter(m => m.main).map(m => (
          <Stat key={m.label} main hl l={tr(m.label)} v={m.value} s={m.sub} delta={m.delta} vs={previousLabel(w, 'matches')} noTrend={noTrendNote(w, 'matches')} />
        ))}
        <Stat main l={tr(win.label)} v={win.value} s={win.sub} />
      </div>
      {shown.some(m => !m.main) && (
        <div className="stat-grid">
          {shown.filter(m => !m.main).map(m => <Stat key={m.label} l={tr(m.label)} v={m.value} s={m.sub} />)}
        </div>
      )}
      {game === 'cricket' && <MarksSection table={marksTable(data)} />}
      {/* Cricket's heatmap says nothing (docs/UI.md#heatmapa); its distance still goes to Fun facts. */}
      {game !== 'cricket' && <PlayerHeat data={heat} />}
      {data.bests.length > 0 && (
        <div className="section">
          <div className="caps">{t('Personal bests · all time')}</div>
          {data.bests.map(b => (
            <div key={b.label} className="match-row"><div className="grow">{b.label}</div><span className="num">{b.value}</span></div>
          ))}
        </div>
      )}
      <RecentMatches id={id} rows={data.recent} game={game} />
      <FunFacts distance={heat?.[0]?.distance} darts={darts?.darts} dartsSub={darts?.sub} />
    </>
  );
}

/** Heatmap of one player in a game and window (the profile fetches it once, Fun facts reads the distance from it). */
function PlayerHeat({ data }: { data: HeatResponse | null }) {
  if (!data || data.length === 0 || data.every(p => p.heat.visits === 0)) return null;
  return (
    <div className="section">
      <div className="caps">{t('Heatmap')}</div>
      <Heatmap players={data.map((p, i) => ({ name: p.player.name, color: playerColor(i), heat: p.heat }))} />
    </div>
  );
}

function useStatsPrefs() {
  const [w, setWState] = useState<StatsWindow>((store.get(WINDOW_KEY) as StatsWindow) || '30d');
  const setW = (v: StatsWindow) => { setWState(v); store.set(WINDOW_KEY, v); };
  const [game, setGameState] = useState<GameId>(() => (isGameId(store.get(GAME_KEY)) ? (store.get(GAME_KEY) as GameId) : 'x01'));
  const setGame = (g: GameId) => { setGameState(g); store.set(GAME_KEY, g); };
  return { w, setW, game, setGame };
}

function GamePicker({ game, setGame }: { game: GameId; setGame: (g: GameId) => void }) {
  return (
    <div className="stats-groups">
      {GAME_GROUPS.map(({ group, title, ids }) => (
        <div key={group} className="stats-group">
          <h3 className="caps">{tr(title)}</h3>
          <div className="stats-game">
            {ids.map(g => <button key={g} className={`chip ${g === game ? 'on' : ''}`} aria-pressed={g === game} onClick={() => setGame(g)}><GameIcon game={g} size={16} className="chip-icon" />{GAMES[g].name}</button>)}
          </div>
        </div>
      ))}
    </div>
  );
}

/** A player's colour where a card, a sparkline or a bar is painted in it; grey for a player without one. */
const tone = (a: AvatarSpec | undefined) => a?.color ?? NO_COLOR;

/**
 * The player list with archived players, fetched again whenever a player is created, renamed, archived or gets a new
 * avatar (the snapshot's players change); the last list stays on screen while the new one loads.
 */
function usePlayers(): PlayerListItem[] | null {
  const players = useSnapshot().state?.players;
  const v = (players ?? []).map(p => `${p.id}:${p.name}:${p.archived}:${JSON.stringify(p.avatar)}`).join('|');
  const hash = [...v].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const { data } = useJson<PlayerListItem[]>(`/api/stats/players?v=${hash}`);
  const last = useRef(data);
  if (data) last.current = data;
  return last.current;
}

/** Every player's avatar, initials unique across the whole list (a card and the profile show the same letters). */
function useListFaces(list: PlayerListItem[] | null): Map<number, AvatarSpec> {
  return useMemo(() => {
    const ps = list ?? [];
    const faces = facesOf(ps.map(p => ({ playerId: p.id, name: p.name })), ps);
    return new Map(ps.map((p, i) => [p.id, faces[i]]));
  }, [list]);
}

const usePilot = () => !!useSnapshot().state?.you.isPilot;

function Spark({ pts, color }: { pts: number[]; color: string }) {
  const w = 140, h = 32;
  const lo = Math.min(...pts), hi = Math.max(...pts), span = hi - lo || 1;
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * (w - 6) + 3, h - 3 - ((v - lo) / span) * (h - 6)]);
  const end = xy[xy.length - 1];
  return (
    <svg className="spark" width={w} height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      <polyline points={xy.map(q => q.join(',')).join(' ')} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={end[0]} cy={end[1]} r="3.5" fill={color} />
    </svg>
  );
}

/** One card of the list (docs/STATYSTYKI.md, Nowy wygląd, S3); X01's Average and sparkline only under X01. */
function PlayerCard({ p, face, x01 }: { p: PlayerListItem; face: AvatarSpec; x01: boolean }) {
  return (
    <button className="pcard" style={{ '--c': tone(face) } as CSSProperties} onClick={() => go(`/stats/${p.id}`)}>
      <span className="pcard-top">
        <Avatar a={face} name={p.name} size="72px" decorative />
        {p.records.length > 0 && <span className="rec-pill" title={p.records.join('\n')} aria-label={tn(p.records.length, '{n} record', '{n} records')}>{Icon.star(14)} {p.records.length}</span>}
      </span>
      <b className="pcard-name">{p.name}</b>
      {x01 && <span className="vrow"><span className="num pcard-avg">{fmtAvg(p.avg)}</span><DeltaTag d={delta(p.avg, p.avgPrev, 'higher')} /></span>}
      {x01 && p.spark.length > 1 && <Spark pts={p.spark} color={tone(face)} />}
      <small>{tn(p.matches, '{n} match', '{n} matches')}{p.lastPlayed ? ` · ${t('last {date}', { date: shortDate(p.lastPlayed) })}` : ''}</small>
    </button>
  );
}

/** The last card: + New player; tapped, it turns into the name and a colour nobody has (the Pilot only). */
function NewPlayerCard({ taken }: { taken: (string | null)[] }) {
  const [color, setColor] = useState<string | null | undefined>(undefined);
  const [name, setName] = useState('');
  const close = () => { setColor(undefined); setName(''); };
  if (color === undefined) return <button className="pcard new" onClick={() => setColor(freeColor(taken, String(taken.length)))}>{Icon.plus(28)}<b>{t('New player')}</b></button>;
  const create = async () => {
    if ((await act({ type: 'player', cmd: { action: 'create', name, color } })).ok) close();
  };
  return (
    <form className="pcard new on" style={{ '--c': color ?? NO_COLOR } as CSSProperties} onSubmit={e => { e.preventDefault(); void create(); }}>
      <b>{t('New player')}</b>
      <input className="field" autoFocus value={name} maxLength={24} placeholder={t('Name')} aria-label={t('New player name')} onChange={e => setName(e.target.value)} />
      <Swatches label={t('Colour')} value={color} taken={taken} onChange={setColor} />
      <span className="pcard-btns"><button className="btn primary" disabled={!name.trim()}>{t('Create')}</button><button type="button" className="btn" onClick={close}>{t('Cancel')}</button></span>
    </form>
  );
}

/** Height 0 to auto by grid rows: opens and closes in 200 ms, the content keeps its layout. */
function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  return <div className={`collapse ${open ? 'on' : ''}`} inert={!open}><div>{children}</div></div>;
}

/** “This month” (docs/STATYSTYKI.md, Kafle „This month”), counted from the 1st. */
function ThisMonth({ list, faces }: { list: PlayerListItem[]; faces: Map<number, AvatarSpec> }) {
  const { data } = useJson<MonthHighlights>('/api/stats/month');
  if (!data) return null;
  const who = (id: number) => list.find(p => p.id === id);
  const spot = (key: string, label: string, id: number | null, holder: string | null, value: string, sub?: string) => {
    const p = id === null ? undefined : who(id);
    const name = holder ?? p?.name ?? '';
    return (
      <div key={key} className="spot" style={{ '--c': tone(p && faces.get(p.id)) } as CSSProperties}>
        {p ? <Avatar a={faces.get(p.id)!} name={p.name} size="44px" decorative /> : <HolderAvatars who={name} />}
        <span className="grow"><span className="caps">{label}</span><b>{name}</b>{sub && <small>{sub}</small>}</span>
        <span className="num">{value}</span>
      </div>
    );
  };
  const spots = [
    data.form && spot('form', t('Form of the month'), data.form.id, null, fmtAvg(data.form.avg)),
    data.record && spot('record', t('Newest record'), null, data.record.who, data.record.value, data.record.label),
    data.most && spot('most', t('Most matches'), data.most.id, null, String(data.most.matches)),
    data.streak && spot('streak', t('Hot streak'), data.streak.id, null, String(data.streak.wins), tn(data.streak.wins, 'wins in a row', 'wins in a row')),
  ].filter(Boolean);
  if (spots.length === 0) return null;
  return <div className="section"><div className="caps">{t('This month')}</div><div className="spots">{spots}</div></div>;
}

/** Records of the game picked, each as a podium of the top 3. */
function Podiums({ game }: { game: GameId }) {
  const { data } = useJson<RecordTable[]>(`/api/stats/records?game=${game}`);
  if (game !== 'x01' && !GAMES[game].record) return null;
  if (!data) return null;
  return (
    <div className="section">
      <div className="caps">{t('Records · all time')}</div>
      {data.length === 0 ? <p className="muted">{t('No records yet.')}</p> : (
        <div className="podiums">
          {data.map(t => (
            <div key={t.key} className="pl-podium">
              <span className="caps">{t.label}</span>
              <div className="pod-steps">
                {[1, 0, 2].map(i => t.rows[i] && (
                  <div key={i} className={`pod-step s${i + 1}`}>
                    <HolderAvatars who={t.rows[i].who} />
                    <b title={t.rows[i].who}>{t.rows[i].who}</b>
                    <div className="pod-block"><span className="num">{t.rows[i].value}</span><span>{i + 1}</span></div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** /stats: the one Players page (docs/UI.md, Players): cards, + New player, archived; This month and the podiums beside. */
function PlayersHome() {
  const { game, setGame } = useStatsPrefs();
  const list = usePlayers();
  const faces = useListFaces(list);
  const pilot = usePilot();
  const [archived, setArchived] = useState(false);
  const active = list?.filter(p => !p.archived) ?? [];
  const gone = list?.filter(p => p.archived) ?? [];
  const taken = (list ?? []).map(p => p.avatar.color).filter(Boolean);
  return (
    <>
      <GamePicker game={game} setGame={setGame} />
      <div key={game} className="players-home game-fade">
        <div className="players-col">
          {!list ? <p className="muted">{t('Loading…')}</p> : active.length === 0 && !pilot
            ? <div className="box"><EmptyState title={t('No players yet')} text={t('Take control, then create them here.')} /></div> : (
            <div className="section">
              <div className="caps">{game === 'x01' ? t('Players · average last 30 days') : t('Players')}</div>
              <div className="pcards">
                {active.map(p => <PlayerCard key={p.id} p={p} face={faces.get(p.id)!} x01={game === 'x01'} />)}
                {pilot && <NewPlayerCard taken={taken} />}
              </div>
            </div>
          )}
          {gone.length > 0 && <>
            <button className="btn ghost arch-btn" aria-expanded={archived} onClick={() => setArchived(!archived)}>{archived ? t('Hide archived ({n})', { n: gone.length }) : t('Show archived ({n})', { n: gone.length })}</button>
            <Collapse open={archived}>
              <div className="arch-list">{gone.map(p => (
                <button key={p.id} className="arch-row" onClick={() => go(`/stats/${p.id}`)}>
                  <Avatar a={faces.get(p.id)!} name={p.name} size="40px" left decorative />
                  <span className="grow"><b>{p.name}</b><small>{t('Archived')}{p.lastPlayed ? ` · ${t('last played {date}', { date: shortDate(p.lastPlayed) })}` : ''}</small></span>
                </button>
              ))}</div>
            </Collapse>
          </>}
        </div>
        <aside className="players-side">
          {list && <ThisMonth list={list} faces={faces} />}
          <Podiums game={game} />
        </aside>
      </div>
    </>
  );
}

type Pending = 'merge' | 'delete' | null;

/** Everything the old Players screen did for one player, in one dialog; the Pilot only. */
function Manage({ p, list, onClose }: { p: PlayerListItem; list: PlayerListItem[]; onClose: () => void }) {
  const [name, setName] = useState(p.name);
  const [pending, setPending] = useState<Pending>(null);
  const [into, setInto] = useState<number | null>(null);
  // Archive is undone from the toast, so it needs no confirmation.
  const archive = async () => {
    const to = !p.archived;
    if (!(await act({ type: 'player', cmd: { action: 'archive', id: p.id, archived: to } })).ok) return;
    toast({ text: to ? t('{name} archived', { name: p.name }) : t('{name} restored', { name: p.name }), action: { label: t('Undo'), run: () => void act({ type: 'player', cmd: { action: 'archive', id: p.id, archived: !to } }) } });
  };
  if (pending === 'delete') return (
    <Dialog title={t('Delete {name}?', { name: p.name })} onClose={() => setPending(null)} actions={<>
      <button className="btn" onClick={() => setPending(null)}>{t('Cancel')}</button>
      <button className="btn danger" onClick={async () => { if ((await act({ type: 'player', cmd: { action: 'anonymize', id: p.id } })).ok) go('/stats'); }}>{t('Delete name')}</button>
    </>}>
      <p>{t('The name is removed for good and the player disappears from lists. Their matches stay, shown as “Deleted player”, so other players\' stats don\'t change.')}</p>
    </Dialog>
  );
  if (pending === 'merge') return (
    <Dialog title={t('Merge {name} into…', { name: p.name })} onClose={() => setPending(null)} actions={<>
      <button className="btn" onClick={() => setPending(null)}>{t('Cancel')}</button>
      <button className="btn primary" disabled={into === null} onClick={async () => { if ((await act({ type: 'player', cmd: { action: 'merge', from: p.id, into: into! } })).ok) go(`/stats/${into}`); }}>{t('Merge')}</button>
    </>}>
      <p>{t('All matches of {name} move to the player you pick, and {name} is removed. Use it for typos and duplicates.', { name: p.name })}</p>
      <div className="chip-row">
        {list.filter(o => o.id !== p.id).map(o => <button key={o.id} className={`chip ${into === o.id ? 'on' : ''}`} onClick={() => setInto(o.id)}>{o.name}</button>)}
      </div>
    </Dialog>
  );
  return (
    <Dialog title={t('Manage {name}', { name: p.name })} className="manage-dialog" onClose={onClose} actions={<button className="btn primary" onClick={onClose}>{t('Done')}</button>}>
      <form className="rename" onSubmit={e => { e.preventDefault(); void act({ type: 'player', cmd: { action: 'rename', id: p.id, name } }); }}>
        <input className="field" value={name} maxLength={24} aria-label={t('New name for {name}', { name: p.name })} onChange={e => setName(e.target.value)} />
        <button className="btn" disabled={!name.trim() || name.trim() === p.name}>{t('Rename')}</button>
      </form>
      <div className="manage-btns">
        <button className="btn" onClick={() => { setInto(null); setPending('merge'); }}>{t('Merge…')}</button>
        <button className="btn" onClick={() => void archive()}>{p.archived ? t('Restore') : t('Archive')}</button>
        <button className="btn danger" onClick={() => setPending('delete')}>{t('Delete…')}</button>
      </div>
      <small className="muted">{t('Archive hides {name} from lists and keeps the stats. Delete removes the name; matches stay as “Deleted player”.', { name: p.name })}</small>
    </Dialog>
  );
}

/** The profile's header (variant A): the avatar on a fade of the player's colour, records, and Manage for the Pilot. */
function ProfileHero({ p, face, list }: { p: PlayerListItem; face: AvatarSpec; list: PlayerListItem[] }) {
  const pilot = usePilot();
  const [open, setOpen] = useState(false);
  const avatar = <Avatar a={face} name={p.name} size="128px" ring={tone(face)} left={p.archived} decorative={pilot} />;
  const line = [
    tn(p.matches, '{n} match in 30 days', '{n} matches in 30 days'),
    p.lastPlayed && t('last played {date}', { date: shortDate(p.lastPlayed) }),
    p.fav && t('plays {game} most', { game: GAMES[p.fav].name }),
    p.tournamentsWon > 0 && tn(p.tournamentsWon, '{n} tournament won', '{n} tournaments won'),
  ].filter(Boolean).join(' · ');
  return (
    <section className="pl-hero" style={{ '--c': tone(face) } as CSSProperties}>
      {pilot ? <button className="av-edit" aria-label={t('Change {name}\'s avatar', { name: p.name })} onClick={() => go(`/stats/${p.id}/avatar`)}>{avatar}<span className="pen" aria-hidden>✎</span></button> : avatar}
      <div className="pl-hero-id">
        <h2>{p.name}{p.archived && <small className="muted"> · {t('archived')}</small>}</h2>
        {p.records.length > 0 && <div className="chip-row">{p.records.map(r => <span key={r} className="rec-pill">{Icon.star(14)} {r}</span>)}</div>}
        <small>{line}</small>
      </div>
      {pilot && <button className="btn ghost manage-btn" aria-haspopup="dialog" onClick={() => setOpen(true)}>{t('Manage')}</button>}
      <Presence>{open && <Manage p={p} list={list} onClose={() => setOpen(false)} />}</Presence>
    </section>
  );
}

/** One player's stats: the header, then the game and window pickers. */
function PlayerPage({ id }: { id: number }) {
  const { w, setW, game, setGame } = useStatsPrefs();
  const list = usePlayers();
  const faces = useListFaces(list);
  const p = list?.find(x => x.id === id);
  if (!list) return <p className="muted">{t('Loading…')}</p>;
  if (!p) return <div className="box"><EmptyState title={t('No such player')} text={t('The player was deleted or merged.')} action={<button className="btn" onClick={() => go('/stats')}>{t('All players')}</button>} /></div>;
  return (
    <>
      <ProfileHero p={p} face={faces.get(id)!} list={list} />
      {/* Never played anything: no pickers, just the way in (AUDIT C#9). */}
      {p.lastPlayed === null ? <div className="box"><EmptyState title={t("{name} hasn't played yet", { name: p.name })} text={t('Pick {name} in New match.', { name: p.name })} /></div> : <>
        <GamePicker game={game} setGame={setGame} />
        <div key={game} className="game-fade">
          {game === 'x01' ? <Profile key={id} id={id} name={p.name} w={w} setW={setW} /> : <GameProfile key={`${id}-${game}`} id={id} name={p.name} game={game} w={w} setW={setW} />}
        </div>
      </>}
    </>
  );
}

/** /stats/:id/avatar: the editor (K2), saved for the player; the Pilot only. */
function AvatarPage({ id }: { id: number }) {
  const list = usePlayers();
  const faces = useListFaces(list);
  const pilot = usePilot();
  const p = list?.find(x => x.id === id);
  if (!list) return <p className="muted">{t('Loading…')}</p>;
  if (!p) return <div className="box"><EmptyState title={t('No such player')} text={t('The player was deleted or merged.')} /></div>;
  if (!pilot) return <div className="box"><EmptyState title={t('Only the Pilot changes avatars')} text={t('Take control first.')} action={<button className="btn" onClick={() => go(`/stats/${id}`)}>{t('Back')}</button>} /></div>;
  const taken = list.filter(o => o.id !== id).map(o => o.avatar.color).filter(Boolean);
  const save = async (a: AvatarSpec) => { if ((await act({ type: 'player', cmd: { action: 'avatar', id, avatar: a } })).ok) go(`/stats/${id}`); };
  const context = (a: AvatarSpec) => (
    <div className="av-ctx">
      <PlayerCard p={p} face={a} x01 />
      <div className="av-ctx-row"><Avatar a={a} name={p.name} size="40px" decorative /><b className="grow">{p.name}</b><span className="num">{fmtAvg(p.avg)}</span></div>
    </div>
  );
  return <AvatarEditor key={id} name={p.name} start={faces.get(id)!} taken={taken} context={context} onSave={a => void save(a)} onCancel={() => go(`/stats/${id}`)} />;
}

const COMPARE_KEY = 'itdarts.compare';

/** A Compare row: the values of the two players, bars on `max` (default: the larger of the two) and which is better. */
type Bar = Row & { max?: number };

/**
 * X01 in three groups, every bar on its own scale, not against the other player: 31% fills 31% of the bar. Averages and
 * percentages run to 100, a visit to 180, a checkout to 170, a leg to 30 darts (docs/STATYSTYKI.md, Nowy wygląd, V1).
 */
function x01Groups(ps: PlayerStatsResponse[], distance: string[]): { title: string; rows: Bar[] }[] {
  const row = (label: Key, f: (p: PlayerStatsResponse) => number | null, show: (n: number | null) => string, max: number, better: 'higher' | 'lower' = 'higher'): Bar => {
    const nums = ps.map(f);
    return { label, values: nums.map(show), nums, better, max };
  };
  return [
    { title: t('Scoring'), rows: [
      row('Average', p => p.x01.avg, fmtAvg, 100),
      row('First 9', p => p.x01.first9, fmtAvg, 100),
      row('Highest visit', p => p.x01.highestVisit, fmtNum, 180),
    ] },
    { title: t('Finishing'), rows: [
      row('Checkout %', p => p.x01.checkoutPct, fmtPct, 100),
      row('Highest checkout', p => p.x01.highestCheckout, fmtNum, 170),
      row('Best leg · darts', p => p.x01.bestLeg, fmtNum, 30, 'lower'),
      row('Bust rate', p => p.x01.bustRate, fmtPct, 100, 'lower'),
    ] },
    { title: t('Results'), rows: [row('Winrate', p => p.results.winrate, fmtPct, 100), { label: m('Distance walked'), values: distance }] },
  ];
}

/** -1 when the first is better, 1 when the second, 0 for a tie or nothing to compare. */
export function winner(r: Row): number {
  const [a, b] = r.nums ?? [];
  if (!r.better || a == null || b == null || a === b) return 0;
  return (a > b) === (r.better === 'higher') ? -1 : 1;
}

function CompareBar({ r, colors }: { r: Bar; colors: string[] }) {
  const w = winner(r);
  const max = r.max ?? Math.max(...(r.nums ?? []).map(n => n ?? 0));
  const fill = (i: number) => {
    const n = r.nums?.[i];
    return n == null || !max ? '0%' : `${Math.min(100, (n / max) * 100)}%`;
  };
  const bar = (i: number) => r.nums && <div className={`vbar ${i === 0 ? 'l' : ''}`}><i style={{ width: fill(i), background: w === (i ? 1 : -1) ? colors[i] : undefined }} /></div>;
  return (
    <div className={`vrow-cmp ${r.nums ? '' : 'plain'}`}>
      <span className={`num ${w === -1 ? 'win' : ''}`}>{r.values[0]}</span>
      {bar(0)}
      <span className="vlabel">{tr(r.label)}{r.better === 'lower' && <small>{t('lower is better')}</small>}</span>
      {bar(1)}
      <span className={`num ${w === 1 ? 'win' : ''}`}>{r.values[1]}</span>
    </div>
  );
}

/** Two players side by side (V1): the tape, “N better in M”, the rows in groups, the heatmap below. */
function CompareData({ ids, game, w, colors, tape }: { ids: number[]; game: GameId; w: StatsWindow; colors: string[]; tape: ReactNode }) {
  const key = ids.join(',');
  // Keyed by everything the rows depend on: after a switch of game the old response is never rendered under the new game.
  const { data } = useAsync(`${key}|${game}|${w}`, () => Promise.all([
    Promise.all(ids.map(id => getJson<PlayerStatsResponse | GameStatsResponse>(`/api/stats/players/${id}?window=${w}${game === 'x01' ? '' : `&game=${game}`}`))),
    getJson<HeatResponse>(`/api/stats/heat?ids=${key}&game=${game}&window=${w}`),
  ]).then(([stats, heat]) => ({ stats, heat })));
  if (!data) return <>{tape}<p className="muted">{t('Loading…')}</p></>;
  const distance = data.heat.map(h => fmtDistance(h.distance));
  // A figure of the whole attempt needs a match of that kind from both: left out, with the reason.
  const gaps = game === 'x01' ? [] : soloGaps(game, data.stats as GameStatsResponse[]).map(x => tr(x.label));
  const groups = game === 'x01'
    ? x01Groups(data.stats as PlayerStatsResponse[], distance)
    : [{ title: t('Stats'), rows: [...gameCompareRows(game, data.stats as GameStatsResponse[]), { label: m('Distance walked'), values: distance }] }];
  const wins = groups.flatMap(g => g.rows).map(winner);
  // A player without data is not a player with zeros: say so above the rows.
  const missing = data.stats.filter(d => ('x01' in d ? d.x01.darts === 0 && d.results.played === 0 : d.played === 0)).map(d => d.player.name);
  return (
    <>
      {tape}
      <div className="cmp-score">
        <span className="num" style={{ color: colors[0] }}>{wins.filter(x => x === -1).length}</span>
        <span className="muted">{t('better in')}</span>
        <span className="num" style={{ color: colors[1] }}>{wins.filter(x => x === 1).length}</span>
      </div>
      {missing.map(n => <p key={n} className="cmp-note">{t('{name} has no {game} in this window.', { name: n, game: GAMES[game].name })}</p>)}
      {gaps.length > 0 && <p className="cmp-note">{t('{rows}: left out, not both players have a match that counts for them (co-op does not).', { rows: gaps.join(', ') })}</p>}
      {groups.map(g => (
        <div key={g.title} className="section"><div className="caps">{g.title}</div><div className="vrows">{g.rows.map(r => <CompareBar key={r.label} r={r} colors={colors} />)}</div></div>
      ))}
      {data.heat.some(h => h.heat.visits > 0) && (
        <div className="section"><div className="caps">{t('Heatmap')}</div><Heatmap players={data.heat.map((p, i) => ({ name: p.player.name, color: colors[i], heat: p.heat }))} /></div>
      )}
    </>
  );
}

function ComparePage() {
  const { w, setW, game, setGame } = useStatsPrefs();
  const all = usePlayers();
  const faces = useListFaces(all);
  const list = all?.filter(p => !p.archived) ?? null;
  const [ids, setIdsState] = useState<number[]>(() => (store.get(COMPARE_KEY) ?? '').split(',').map(Number).filter(n => n > 0).slice(0, 2));
  const setIds = (v: number[]) => { setIdsState(v); store.set(COMPARE_KEY, v.join(',')); };
  // Always two: the remembered pair, topped up with the first players on the list.
  const pair = list ? [...ids.filter(id => list.some(p => p.id === id)), ...list.map(p => p.id).filter(id => !ids.includes(id))].slice(0, 2) : [];
  const colors = pair.map(id => tone(faces.get(id)));
  const side = (i: number) => {
    const p = list!.find(x => x.id === pair[i])!;
    return (
      <div className="tape-side">
        <Avatar a={faces.get(p.id)!} name={p.name} size="96px" ring={colors[i]} decorative />
        <Dropdown value={p.id} color={colors[i]} label={t('Player {n}', { n: i + 1 })} onChange={id => setIds(i ? [pair[0], id] : [id, pair[1]])}
          options={list!.filter(o => o.id !== pair[1 - i]).map(o => ({ value: o.id, label: o.name }))} />
      </div>
    );
  };
  return (
    <>
      <GamePicker game={game} setGame={setGame} />
      <div className="profile">
        <WindowPicker value={w} onChange={setW} unit={game === 'x01' ? 'legs' : 'matches'} />
        {!list ? <p className="muted">{t('Loading…')}</p> : pair.length < 2 ? <div className="box"><EmptyState title={t('Comparing needs two players')} text={t('Create another player under Players.')} /></div> : (
          <CompareData ids={pair} game={game} w={w} colors={colors}
            tape={<div className="tape" style={{ '--a': colors[0], '--b': colors[1] } as CSSProperties}>{side(0)}<span className="tape-vs">VS</span>{side(1)}</div>} />
        )}
      </div>
    </>
  );
}

export function StatsPage({ path }: { path: string }) {
  const [, , seg, sub] = path.split('/');
  const compare = seg === 'compare';
  const id = compare ? null : Number(seg) || null;
  const avatar = id !== null && sub === 'avatar';
  // /stats/:id/match/:matchId: a match from the player's Recent matches.
  const match = id !== null && sub === 'match' ? Number(path.split('/')[4]) || null : null;
  const back = avatar || match ? `/stats/${id}` : id || compare ? '/stats' : '/';
  return (
    <div className={`stats-page ${!id && !compare ? 'wide' : ''}`}>
      <header className="stats-head">
        <button className="icon-btn" aria-label={t('Back')} onClick={() => go(back)}>{Icon.back(22)}</button>
        <h1>{compare ? t('Compare') : avatar ? t('Avatar') : match ? t('Match') : id ? t('Player') : t('Players')}</h1>
        {!id && !compare ? <button className="btn primary" onClick={() => go('/stats/compare')}>{t('Compare')}</button> : <Logo />}
      </header>
      {compare ? <ComparePage /> : avatar ? <AvatarPage id={id} /> : match ? <MatchPage key={match} id={match} /> : id ? <PlayerPage id={id} /> : <PlayersHome />}
    </div>
  );
}
