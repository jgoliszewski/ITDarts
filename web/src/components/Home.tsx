// The main screen's parts (docs/UI.md, Lobby i QR): the kiosk's dashboard tiles and what the phone pilot's home shares with
// them; `.big` scales them to the TV.
import type { CSSProperties } from 'react';
import type { ClientState, HomeHighlights, LobbyRecord, MatchSummary } from '../../../server/protocol.ts';
import { facesOf, rematchLine } from '../match.ts';
import { readyAll } from '../tournaments.ts';
import { newestRecord, splitValue } from '../records.ts';
import { ago } from '../util.ts';
import { dateLocale, t, tn } from '../i18n.ts';
import { Avatar, NO_COLOR } from './Avatar.tsx';
import { GameIcon } from './GameIcon.tsx';
import { Icon } from './primitives.tsx';
import { HolderAvatars } from './ResultCard.tsx';
import { teamName } from '../../../games/teams.ts';

/** Avatars in a row, overlapping; past `max` a “+N”. */
function Stack({ people, players, max = 5 }: { people: { playerId: number | null; name: string }[]; players: ClientState['players']; max?: number }) {
  const faces = facesOf(people, players);
  return (
    <span className="home-stack">
      {people.slice(0, max).map((p, i) => <Avatar key={i} a={faces[i]} name={p.name} decorative />)}
      {people.length > max && <span className="home-more">+{people.length - max}</span>}
    </span>
  );
}

export function RematchButton({ last, players, onClick }: { last: MatchSummary; players: ClientState['players']; onClick: () => void }) {
  const staying = last.players.filter(p => !p.left);
  return (
    <button className="home-rematch" onClick={onClick}>
      <Stack people={staying} players={players} max={4} />
      <span className="home-t"><b>{t('Rematch')}</b><small>{rematchLine(last.description, last.teams ? last.teams.map(ps => teamName(ps.filter(p => !last.players[p].left).map(p => last.players[p].name))) : staying.map(p => p.name))}</small></span>
      {Icon.restart()}
    </button>
  );
}

export function NewMatchButton({ onClick }: { onClick: () => void }) {
  return <button className="home-new" onClick={onClick}>{Icon.plus()}<span>{t('New match')}</span></button>;
}

/**
 * The last match: game, when, and every player with avatar, average and result; the winner bright, the rest dimmed.
 * Winners first, a removed player last. On the TV the rows that do not fit the column are left out whole (they wrap
 * into a hidden column), so the game line says how many played. With `onRematch` (the kiosk) Rematch is on the card, except
 * after a tournament match: the next one comes from the bracket or the table.
 */
export function LastMatchCard({ last, players, onRematch }: { last: MatchSummary | null; players: ClientState['players']; onRematch?: () => void }) {
  if (!last) return <section className="home-card home-last empty"><span className="caps">{t('Last match')}</span><p>{t('The first match shows up here, with its winner and averages.')}</p></section>;
  if (last.teams) return <LastTeamMatch last={last} teams={last.teams} players={players} onRematch={onRematch} />;
  const faces = facesOf(last.players, players);
  const solo = last.players.length === 1;
  const order = last.players.map((_, i) => i).sort((a, b) => Number(last.players[b].winner) - Number(last.players[a].winner) || Number(last.players[a].left) - Number(last.players[b].left));
  const n = last.players.length;
  return (
    <section className="home-card home-last">
      <div className="home-card-h"><span className="caps">{t('Last match')}</span><span className="muted">{ago(last.endedAt)}</span></div>
      <div className="home-last-g"><span className="home-gi"><GameIcon game={last.game} stroke={1.6} /></span><span>{last.description.replace(/^X01 · /, '')}{last.status === 'ended' ? ` · ${t('ended early')}` : ''}{n > 2 ? ` · ${tn(n, '{n} player', '{n} players')}` : ''}</span></div>
      <div className="home-last-rows">
        {order.map(i => {
          const p = last.players[i];
          const [num, unit] = splitValue(p.value);
          return (
            <div key={i} className={`home-last-r ${p.winner || solo ? 'win' : ''} ${p.left ? 'left' : ''}`}>
              <Avatar a={faces[i]} name={p.name} left={p.left} decorative />
              <span className="home-t"><b>{p.name}</b><small>{p.left ? t('Left|player') : p.avg !== null ? t('avg {n}', { n: p.avg.toFixed(1) }) : p.winner ? t('Winner') : ' '}</small></span>
              <span className="num home-score">{num}{unit && <small>{unit}</small>}</span>
            </div>
          );
        })}
      </div>
      {onRematch && !last.tournament && <button className="btn home-again" onClick={onRematch}>{Icon.restart()}{t('Rematch')}</button>}
    </section>
  );
}

/** A team match (docs/DRUZYNY.md#historia-i-lobby): a row per team, its players' avatars and name, the winners first. */
function LastTeamMatch({ last, teams, players, onRematch }: { last: MatchSummary; teams: number[][]; players: ClientState['players']; onRematch?: () => void }) {
  const won = (ps: number[]) => ps.some(p => last.players[p].winner);
  const order = teams.map((_, s) => s).sort((a, b) => Number(won(teams[b])) - Number(won(teams[a])));
  return (
    <section className="home-card home-last">
      <div className="home-card-h"><span className="caps">{t('Last match')}</span><span className="muted">{ago(last.endedAt)}</span></div>
      <div className="home-last-g"><span className="home-gi"><GameIcon game={last.game} stroke={1.6} /></span><span>{last.description.replace(/^X01 · /, '')}{last.status === 'ended' ? ` · ${t('ended early')}` : ''}</span></div>
      <div className="home-last-rows">
        {order.map(s => {
          const ps = teams[s].map(p => last.players[p]);
          const [num, unit] = splitValue(ps[0].value);
          return (
            <div key={s} className={`home-last-r ${won(teams[s]) ? 'win' : ''}`}>
              <Stack people={ps} players={players} max={3} />
              <span className="home-t"><b>{teamName(ps.map(p => p.name))}</b><small>{won(teams[s]) ? t('Winner') : ' '}</small></span>
              <span className="num home-score">{num}{unit && <small>{unit}</small>}</span>
            </div>
          );
        })}
      </div>
      {onRematch && !last.tournament && <button className="btn home-again" onClick={onRematch}>{Icon.restart()}{t('Rematch')}</button>}
    </section>
  );
}

/** The way into the Players page (players, stats, records, avatars): a stack of avatars and how many there are. */
export function PlayersTile({ players }: { players: ClientState['players'] }) {
  const active = players.filter(p => !p.archived);
  return (
    <a className="home-card home-tile" href="/stats">
      <span className="home-card-h"><span className="caps">{t('Players')}</span>{Icon.right()}</span>
      <Stack people={active.map(p => ({ playerId: p.id, name: p.name }))} players={players} max={4} />
      <small className="muted">{tn(active.length, '{n} player', '{n} players')}</small>
    </a>
  );
}

/** “Sounds and caller on”, “LEDs on”; all three on is “All on”, so the tile keeps one line. */
export function effectsLine(fx: Pick<ClientState['effects'], 'muted' | 'sounds' | 'caller' | 'leds'>): string {
  if (fx.muted) return t('Muted');
  // Only the second name is lowercase: “Sounds and caller on”.
  const on = ([[t('Sounds'), fx.sounds], [t('Caller'), fx.caller], [t('LEDs'), fx.leds]] as const).filter(p => p[1]).map(p => p[0]);
  if (on.length === 3) return t('All on');
  if (!on.length) return t('All off');
  return on.length === 1 ? t('{a} on', { a: on[0] }) : t('{a} and {b} on', { a: on[0], b: on[1] === t('Caller') ? on[1].toLowerCase() : on[1] });
}

/** The way into Effects, with what is on: Sounds, Caller and LEDs as icons, lit when on. */
export function EffectsTile({ fx }: { fx: ClientState['effects'] }) {
  const parts = [[t('Sounds'), fx.sounds, Icon.sound()], [t('Caller'), fx.caller, Icon.caller()], [t('LEDs'), fx.leds, Icon.bulb()]] as const;
  return (
    <a className="home-card home-tile" href="/effects">
      <span className="home-card-h"><span className="caps">{t('Effects')}</span>{Icon.right()}</span>
      <span className="home-fx">{parts.map(([l, v, ic]) => <span key={l} className={v && !fx.muted ? 'on' : ''} title={t(v ? '{a} on' : '{a} off', { a: l })}>{ic}</span>)}</span>
      <small className="muted">{effectsLine(fx)}</small>
    </a>
  );
}

/**
 * Always on the home screen (docs/TURNIEJE.md, Ekrany): the whole card opens the Tournaments list, where a tournament
 * is created and its matches started. The card only tells what is on, no shortcut to a match.
 */
export function TournamentsCard({ s, max, onOpen }: { s: ClientState; max: number; onOpen: () => void }) {
  return (
    <button className="home-card home-tour" onClick={onOpen}>
      <span className="home-card-h">
        <span className="caps">{t('Tournaments')}</span>
        {Icon.right()}
      </span>
      {s.tournaments.length === 0
        ? <small className="muted home-tour-none">{t('No tournament running · Bracket and League')}</small>
        : s.tournaments.slice(0, max).map(tm => {
          const n = readyAll([tm]).length;
          return (
            <span key={tm.id} className="home-tour-r">
              <span className="home-t"><b>{tm.name}</b><small>{tm.view.tie ? t('Tie for first place') : n ? tn(n, '{n} match ready', '{n} matches ready') : t('No match ready')}</small></span>
            </span>
          );
        })}
    </button>
  );
}

/** The newest office record of a minigame, whoever set it; a tap opens Record attempt. Undefined while it loads. */
export function NewestRecordCard({ records, onPick, onAll }: { records: LobbyRecord[] | undefined; onPick: (r: LobbyRecord) => void; onAll: (r: LobbyRecord) => void }) {
  const r = newestRecord(records ?? []);
  if (!r) return <section className="home-card home-rec empty"><span className="caps">{t('Newest record')}</span>{records && <p>{t('No records yet')} · {t('Play a minigame to set one')}</p>}</section>;
  const [num, unit] = splitValue(r.value);
  return (
    <section className="home-card home-rec">
      <span className="home-card-h"><span className="caps">{t('Newest record')}</span><span className="muted">{ago(r.at)}</span></span>
      <span className="home-last-g"><span className="home-gi"><GameIcon game={r.game} stroke={1.6} /></span><span>{[r.title, r.sub].filter(Boolean).join(' · ')}</span></span>
      <span className="home-rec-v">
        <span className="num">{num}{unit && <small>{unit}</small>}</span>
        <span className="who" title={r.who}><HolderAvatars who={r.who} max={3} /><b>{r.who}</b></span>
      </span>
      <span className="home-rec-act">
        <button className="btn home-again" onClick={() => onPick(r)} aria-label={t('Record attempt: {label}, record {value} by {who}', { label: r.label, value: r.value, who: r.who })}>{t('Beat it')}</button>
        <button className="btn home-again" aria-haspopup="dialog" onClick={() => onAll(r)}>{t('All records')}</button>
      </span>
    </section>
  );
}

/** Matches on each of the last 7 days as bars, today in orange. */
export function WeekCard({ week }: { week: HomeHighlights['week'] | undefined }) {
  const total = week?.reduce((n, d) => n + d.matches, 0) ?? 0;
  const max = Math.max(1, ...(week ?? []).map(d => d.matches));
  return (
    <section className="home-card home-week">
      <div className="home-card-h"><span className="caps">{t('Last 7 days')}</span>{week && <span className="muted">{tn(total, '{n} match', '{n} matches')}</span>}</div>
      <div className="home-bars">
        {week?.map((d, i) => (
          <span key={d.at} className={i === week.length - 1 ? 'now' : ''}>
            <b className="num">{d.matches || ''}</b>
            <i style={{ height: `${(d.matches / max) * 100}%` }} />
            <small>{new Date(d.at).toLocaleDateString(dateLocale(), { weekday: 'short' }).replace('.', '')}</small>
          </span>
        ))}
      </div>
    </section>
  );
}

const monthName = (at: number) => new Date(at).toLocaleDateString(dateLocale(), { month: 'long' });

/** A person and their number on a tile in their colour. Without anyone yet a plain tile that says how to get there. */
function Poster({ label, id, players, value, unit, sub, empty }: { label: string; id: number | undefined; players: ClientState['players']; value: string; unit?: string; sub: string; empty: string | null }) {
  const p = players.find(x => x.id === id);
  if (!p) return <section className="home-card home-poster empty"><span className="caps">{label}</span>{empty && <p>{empty}</p>}</section>;
  const [face] = facesOf([{ playerId: p.id, name: p.name }], players);
  return (
    <section className="home-card home-poster" style={{ '--tone': face.color ?? NO_COLOR } as CSSProperties}>
      <span className="caps">{label}</span>
      <span className="num">{value}{unit && <small>{unit}</small>}</span>
      <b title={p.name}>{p.name}</b>
      <span className="sub">{sub}</span>
      <Avatar a={face} name={p.name} className="home-fig" decorative />
    </section>
  );
}

/** The longest run of wins this month. */
export function StreakPoster({ streak, players }: { streak: HomeHighlights['streak'] | undefined; players: ClientState['players'] }) {
  // The month in the heading: under the name the Polish line took two rows and pushed the name out below a banner.
  return <Poster label={`${t('Hot streak')} · ${monthName(Date.now())}`} id={streak?.id} players={players} value={String(streak?.wins)} sub={tn(streak?.wins ?? 0, 'wins in a row', 'wins in a row')}
    empty={streak === undefined ? null : t('Win 2 matches in a row to get here')} />;
}

/** The best X01 average of the month; last month's winner, with the month named, until someone has 3 matches in this one. */
export function PlayerOfMonthPoster({ best, players }: { best: HomeHighlights['player'] | undefined; players: ClientState['players'] }) {
  const past = best && new Date(best.month).getMonth() !== new Date().getMonth();
  const change = best?.change ? ` · ${best.change > 0 ? '↑' : '↓'} ${Math.abs(best.change).toFixed(1)}` : '';
  return <Poster label={t('Player of the month') + (past ? ` · ${monthName(best.month)}` : '')} id={best?.id} players={players} value={(best?.avg ?? 0).toFixed(1)} unit={t('avg')}
    sub={tn(best?.matches ?? 0, '{n} match', '{n} matches') + change} empty={best === undefined ? null : t('Play 3 X01 matches this month to get here')} />;
}
