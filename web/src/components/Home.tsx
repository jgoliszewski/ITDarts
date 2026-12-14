// The main screen's parts (docs/UI.md, Lobby i QR, H1): Rematch with the lineup's avatars, the last match, and the Players
// and Effects tiles. The kiosk's lobby and the phone pilot's home use the same parts; `.big` scales them to the TV.
import type { ClientState, MatchSummary } from '../../../server/protocol.ts';
import { facesOf, rematchLine } from '../match.ts';
import type { ReadyMatch } from '../tournaments.ts';
import { readyAll } from '../tournaments.ts';
import { splitValue } from '../records.ts';
import { ago } from '../util.ts';
import { t, tn } from '../i18n.ts';
import { Avatar } from './Avatar.tsx';
import { GameIcon } from './GameIcon.tsx';
import { Icon } from './primitives.tsx';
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
 * into a hidden column), so the game line says how many played.
 */
export function LastMatchCard({ last, players }: { last: MatchSummary | null; players: ClientState['players'] }) {
  if (!last) return <section className="home-card home-last empty"><span className="caps">{t('Last match')}</span><p>{t('The first match shows up here, with its winner and averages.')}</p></section>;
  if (last.teams) return <LastTeamMatch last={last} teams={last.teams} players={players} />;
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
    </section>
  );
}

/** A team match (docs/DRUZYNY.md#historia-i-lobby): a row per team, its players' avatars and name, the winners first. */
function LastTeamMatch({ last, teams, players }: { last: MatchSummary; teams: number[][]; players: ClientState['players'] }) {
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
 * Active tournaments (docs/TURNIEJE.md, Ekrany): the first `max` ready matches with Start, the way to all tournaments and,
 * on the Pilot, to a new one. Without a ready match each tournament opens its page (a League tie waits there).
 */
export function TournamentsCard({ s, max, onStart, onOpen, onNew }: {
  s: ClientState; max: number; onStart: (r: ReadyMatch) => void; onOpen: (id: number | 'list') => void; onNew?: () => void;
}) {
  const ready = readyAll(s.tournaments);
  return (
    <section className="home-card home-tour">
      <div className="home-card-h">
        <span className="caps">{t('Tournaments')}</span>
        <span className="grow" />
        {onNew && <button className="btn ghost home-tour-new" onClick={onNew}>{Icon.plus()}{t('New')}</button>}
        <button className="home-tour-all" onClick={() => onOpen('list')}>
          {ready.length > 0 ? tn(ready.length, '{n} ready|match', '{n} ready') : t('All')}{Icon.right()}
        </button>
      </div>
      {ready.length > 0
        ? ready.slice(0, max).map(r => (
          <button key={`${r.tournament.id}-${r.match.slot}`} className="home-tour-r" onClick={() => onStart(r)}>
            <Stack people={[r.a, r.b]} players={s.players} />
            <span className="home-t"><b>{r.a.name} vs {r.b.name}</b><small>{r.round} · {r.tournament.name}</small></span>
            <span className="home-tour-go">{Icon.play()}</span>
          </button>
        ))
        : s.tournaments.slice(0, max).map(tm => (
          <button key={tm.id} className="home-tour-r" onClick={() => onOpen(tm.id)}>
            <span className="home-t"><b>{tm.name}</b><small>{tm.view.tie ? t('Tie for first place') : t('No match ready')}</small></span>
            {Icon.right()}
          </button>
        ))}
    </section>
  );
}
