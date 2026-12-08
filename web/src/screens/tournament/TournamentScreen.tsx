import type { ReactNode } from 'react';
import { useState } from 'react';
import { roundName } from '../../../../games/tournament.ts';
import type { AvatarSpec } from '../../../../server/avatar.ts';
import type { ClientState, TournamentHistoryItem, TournamentInfo } from '../../../../server/protocol.ts';
import { Avatar } from '../../components/Avatar.tsx';
import { GameIcon } from '../../components/GameIcon.tsx';
import { Icon, Presence, act } from '../../components/ui.tsx';
import { t, tn } from '../../i18n.ts';
import { facesOf } from '../../match.ts';
import { shortDate } from '../../util.ts';
import { PhoneHeader } from '../Phone.tsx';
import { BigHeader } from '../Scoreboard.tsx';
import { Bracket } from './Bracket.tsx';
import { LeagueMatches, LeagueTable, TieCard, andNames } from './League.tsx';
import { currentRound, firstTo, formatName, progress, withdrawInfo } from './logic.ts';
import { Modal, ReadyRow, Stack, TIcon, matchRound } from './parts.tsx';
import './tournament.css';

type Props = { s: ClientState; wide: boolean; onMenu: () => void; onNewTournament: () => void };

const show = (id: number | 'list' | null) => act({ type: 'showTournament', id });
const start = (id: number, slot: string) => act({ type: 'startTournamentMatch', id, slot });
const facesFor = (info: TournamentInfo, s: ClientState) => facesOf(info.entrants, s.players);

/**
 * What the Pilot put on every screen (docs/TURNIEJE.md, Ekrany): the Tournaments list or one tournament, its bracket or
 * table, and the podium once it is won. Only the Pilot gets the actions; everyone else sees the same page without them.
 */
export function TournamentScreen({ s, wide, onMenu, onNewTournament }: Props) {
  const shown = s.shownTournament;
  if (shown === null || shown === 'list') return <TournamentList s={s} wide={wide} onMenu={onMenu} onNewTournament={onNewTournament} />;
  return <TournamentPage key={shown.id} s={s} info={shown} wide={wide} onMenu={onMenu} />;
}

/** The kiosk's frame (header, two columns) or the phone's (header, body, pinned actions). */
function Frame({ s, wide, title, game, onMenu, onBack, main, side, actions, phoneBody, cls = '' }: {
  s: ClientState; wide: boolean; title: string; game?: 'x01' | 'cricket'; onMenu: () => void; onBack?: () => void;
  main: ReactNode; side: ReactNode; actions: ReactNode; phoneBody?: ReactNode; cls?: string;
}) {
  if (wide) return (
    <div className={`big wide tr ${cls}`}>
      <BigHeader s={s} sub={title} game={game} onMenu={onMenu} />
      <main className="board-main tr-main">
        <div className="tr-col">{main}</div>
        <aside className="side">{side}{actions && <div className="side-actions tr-actions">{actions}</div>}</aside>
      </main>
    </div>
  );
  return (
    <div className={`phone tr ${cls}`}>
      {onBack
        ? <header className="phone-header">
          <button className="icon-btn tr-back" aria-label={t('Back')} onClick={onBack}>{Icon.back(22)}</button>
          <h1>{title}</h1>
          <button className="icon-btn" aria-label={t('Menu')} onClick={onMenu}>{Icon.menu()}</button>
        </header>
        : <PhoneHeader s={s} title={title} onMenu={onMenu} />}
      <div className="phone-body">{phoneBody ?? <>{main}{side}</>}</div>
      {actions && <div className="p-actions">{actions}</div>}
    </div>
  );
}

// ---------- Tournaments ----------

/** An active tournament: name, format and settings, progress and its ready matches. */
function TournamentCard({ s, info }: { s: ClientState; info: TournamentInfo }) {
  const pilot = s.you.isPilot;
  const faces = facesFor(info, s);
  const v = info.view;
  const { decided, total } = progress(v);
  const round = info.format === 'cup' ? currentRound(v) : null;
  const ready = v.matches.filter(m => m.state === 'ready');
  const top = <>
    <span className="home-gi"><GameIcon game={info.game} /></span>
    <h3>{info.name}</h3>
    {pilot && Icon.right()}
  </>;
  return (
    <section className="tr-card">
      {pilot ? <button className="tr-card-top" onClick={() => show(info.id)}>{top}</button> : <div className="tr-card-top">{top}</div>}
      <div className="tr-meta">
        <span className="tr-chip">{TIcon[info.format](16)}{formatName(info.format)}</span>
        {tn(info.entrants.length, '{n} player', '{n} players')} · {info.description}
      </div>
      <div className="tr-prog">
        <div className="tr-prog-l"><span>{round ? roundName(round, v.rounds) : t('Matches')}</span><span><span className="num">{decided}</span> / {total}</span></div>
        <div className="tr-bar"><i style={{ width: `${total ? (100 * decided) / total : 0}%` }} /></div>
      </div>
      {ready.map(m => <ReadyRow key={m.slot} info={info} m={m} faces={faces} onStart={pilot ? () => start(info.id, m.slot) : undefined} />)}
    </section>
  );
}

function HistoryRow({ s, h }: { s: ClientState; h: TournamentHistoryItem }) {
  const faces = facesOf(h.winners.map(name => ({ playerId: s.players.find(p => p.name === name)?.id ?? null, name })), s.players);
  const shared = h.winners.length > 1;
  const inner = <>
    {h.winners.length ? <Stack faces={h.winners.slice(0, 3).map((name, i) => ({ face: faces[i], name }))} /> : <span className="tr-nowin">{TIcon.minus()}</span>}
    <span className="home-t">
      <b>{h.name}</b>
      <small>{formatName(h.format)} · {shortDate(h.endedAt)}{h.status === 'ended' ? ` · ${t('ended early')}` : ''}</small>
      {h.winners.length > 0 && <small className="w">{Icon.trophy(14)}{shared ? t('Shared: {names}', { names: h.winners.join(', ') }) : h.winners[0]}</small>}
    </span>
  </>;
  return s.you.isPilot
    ? <button className="tr-hist-r" onClick={() => show(h.id)}>{inner}{Icon.right()}</button>
    : <div className="tr-hist-r">{inner}</div>;
}

function TournamentList({ s, wide, onMenu, onNewTournament }: Props) {
  const pilot = s.you.isPilot;
  const ready = s.tournaments.reduce((n, x) => n + x.view.matches.filter(m => m.state === 'ready').length, 0);
  const activeHead = <div className="tr-sec-h"><span className="caps">{t('Active · {n}', { n: s.tournaments.length })}</span>{ready > 0 && <span className="muted">{tn(ready, '{n} match ready', '{n} matches ready')}</span>}</div>;
  const active = s.tournaments.length
    ? <div className="tr-cards">{s.tournaments.map(x => <TournamentCard key={x.id} s={s} info={x} />)}</div>
    : <p className="muted tr-empty">{pilot ? t('No tournament is on. Start one with New tournament.') : t('No tournament is on.')}</p>;
  const history = (
    <section className="tr-box tr-hist-box">
      <div className="tr-sec-h"><span className="caps">{t('History')}</span><span className="muted">{s.tournamentHistory.length}</span></div>
      {s.tournamentHistory.length
        ? <div className="tr-hist">{s.tournamentHistory.map(h => <HistoryRow key={h.id} s={s} h={h} />)}</div>
        : <p className="muted">{t('Finished tournaments show up here.')}</p>}
    </section>
  );
  const actions = pilot && <>
    {wide && <button className="btn" onClick={() => show(null)}>{t('Back to lobby')}</button>}
    <button className="btn primary" onClick={onNewTournament}>{Icon.plus()}{t('New tournament')}</button>
  </>;
  return <Frame s={s} wide={wide} title={t('Tournaments')} onMenu={onMenu} onBack={pilot ? () => show(null) : undefined}
    main={<>{activeHead}{active}</>} side={history} actions={actions} cls="tr-list" />;
}

// ---------- one tournament ----------

type Ask = 'withdraw' | 'end' | 'delete' | null;

function TournamentPage({ s, info, wide, onMenu }: { s: ClientState; info: TournamentInfo; wide: boolean; onMenu: () => void }) {
  const pilot = s.you.isPilot;
  const active = info.status === 'active';
  const [board, setBoard] = useState(false);
  const [ask, setAsk] = useState<Ask>(null);
  const faces = facesFor(info, s);
  const v = info.view;
  const onStart = pilot && active ? (slot: string) => void start(info.id, slot) : undefined;
  const close = () => setAsk(null);

  const dialogs = (
    <Presence>
      {ask === 'withdraw' && <WithdrawDialog info={info} faces={faces} wide={wide} onClose={close} />}
      {ask === 'end' && (
        <Modal title={t('End {name}?', { name: info.name })} wide={wide} onClose={close} actions={<>
          <button className="btn" onClick={close}>{t('Cancel')}</button>
          <button className="btn danger" onClick={() => { close(); void act({ type: 'endTournament', id: info.id }); }}>{t('End tournament')}</button>
        </>}>
          <p>{t('It goes to history as ended early, with no winner.')} {info.played > 0 && tn(info.played, 'The {n} match played stays in stats.', 'The {n} matches played stay in stats.')}</p>
        </Modal>
      )}
      {ask === 'delete' && (
        <Modal title={t('Delete {name}?', { name: info.name })} wide={wide} onClose={close} actions={<>
          <button className="btn" onClick={close}>{t('Cancel')}</button>
          <button className="btn danger" onClick={() => { close(); void act({ type: 'deleteTournament', id: info.id }); }}>{t('Delete')}</button>
        </>}>
          <p>{t('The tournament and its results are gone for good.')} {info.played > 0 && tn(info.played, 'The {n} match played stays in stats as a regular match.', 'The {n} matches played stay in stats as regular matches.')}</p>
        </Modal>
      )}
    </Presence>
  );

  // The winner's screen until the Pilot looks at the bracket or the table.
  // Everyone withdrew: finished with nobody to put on the podium, so the bracket or the table instead.
  if (info.status === 'finished' && v.winners?.length && !board) {
    const actions = pilot && <>
      <button className="btn" onClick={() => setBoard(true)}>{info.format === 'cup' ? t('Bracket') : t('Table')}</button>
      <button className="btn primary" onClick={() => show(null)}>{t('Back to lobby')}</button>
    </>;
    return <Won s={s} info={info} faces={faces} wide={wide} onMenu={onMenu} actions={actions} />;
  }

  const withdrew = info.entrants.filter(e => e.withdrawn).map(e => e.name);
  const settings = [info.description, info.finalOptions ? `${t('Final')}: ${firstTo(info.finalOptions)}` : null].filter(Boolean).join(' · ');
  const ended = info.status === 'ended' && <div className="tr-ended">{TIcon.flag(18)}{t('Ended early')}</div>;
  const about = (
    <section className="tr-box tr-about">
      <span className="caps">{t('About')}</span>
      <div className="tr-sum">
        <div className="tr-sum-r"><span className="l">{t('Format')}</span><span className="v">{formatName(info.format)} · {tn(info.entrants.length, '{n} player', '{n} players')}</span></div>
        <div className="tr-sum-r"><span className="l">{t('Game')}</span><span className="v">{settings}</span></div>
        {withdrew.length > 0 && <div className="tr-sum-r"><span className="l">{t('Withdrew')}</span><span className="v">{withdrew.join(', ')}</span></div>}
      </div>
    </section>
  );
  const ready = v.matches.filter(m => m.state === 'ready');
  const readyCard = active && info.format === 'cup' && ready.length > 0 && (
    <section className="tr-box">
      <div className="tr-sec-h"><span className="caps">{onStart ? t('Ready · tap to start') : t('Ready')}</span><span className="muted">{ready.length}</span></div>
      {ready.map(m => <ReadyRow key={m.slot} info={info} m={m} faces={faces} sub={matchRound(info, m)} onStart={onStart && (() => onStart(m.slot))} />)}
    </section>
  );
  const tie = v.tie && active && <TieCard info={info} faces={faces} onPick={pilot ? seeds => void act({ type: 'pickTournamentWinner', id: info.id, seeds }) : undefined} />;
  const board_ = info.format === 'cup'
    ? <section className="tr-box tr-bk-card">{ended}<Bracket info={info} faces={faces} wide={wide} onStart={onStart} /></section>
    : <>{ended}{tie}<section className="tr-box tr-lt-card"><div className="tr-sec-h"><span className="caps">{t('Table')}</span><span className="muted">{info.game === 'x01' ? t('Wins, then legs, then the match between them') : t('Wins, then the match between them')}</span></div><LeagueTable info={info} faces={faces} /></section></>;
  const matches = info.format === 'league' && <section className="tr-box tr-ml-card"><LeagueMatches info={info} faces={faces} onStart={onStart} /></section>;

  const manage = pilot && (active
    ? <>
      <button className="btn" onClick={() => setAsk('withdraw')}>{TIcon.userMinus()}{t('Withdraw')}</button>
      <button className="btn" onClick={() => setAsk('end')}>{TIcon.flag()}{t('End|tournament')}</button>
      <button className="btn danger" onClick={() => setAsk('delete')}>{TIcon.trash()}{t('Delete')}</button>
    </>
    : <button className="btn danger" onClick={() => setAsk('delete')}>{TIcon.trash()}{t('Delete')}</button>);
  const back = pilot && <>
    {info.status === 'finished' && v.winners?.length ? <button className="btn" onClick={() => setBoard(false)}>{t('Podium')}</button> : null}
    <button className="btn primary tr-lobby" onClick={() => show(null)}>{t('Back to lobby')}</button>
  </>;

  if (wide) return <>
    <Frame s={s} wide title={info.name} game={info.game} onMenu={onMenu} cls={`tr-page tr-${info.format}`}
      main={board_} side={<>{readyCard}{matches}{info.format === 'cup' && about}</>}
      actions={pilot && <><div className={`tr-manage ${active ? 'three' : ''}`}>{manage}</div>{back}</>} />
    {dialogs}
  </>;
  return <>
    <Frame s={s} wide={false} title={info.name} onMenu={onMenu} onBack={pilot ? () => show('list') : undefined} cls={`tr-page tr-${info.format}`}
      main={null} side={null}
      phoneBody={<>
        {info.format === 'cup' ? <>{ended}{readyCard}<Bracket info={info} faces={faces} wide={false} onStart={onStart} /></> : board_}
        {matches}
        {about}
        {manage && <section className="tr-box tr-manage-box"><span className="caps">{t('Manage')}</span><div className={`tr-manage ${active ? 'three' : ''}`}>{manage}</div></section>}
      </>}
      actions={back} />
    {dialogs}
  </>;
}

function WithdrawDialog({ info, faces, wide, onClose }: { info: TournamentInfo; faces: AvatarSpec[]; wide: boolean; onClose: () => void }) {
  const [seed, setSeed] = useState<number | null>(null);
  const v = info.view;
  const name = (x: number | null) => (x ? info.entrants[x - 1].name : '');
  const rows = info.entrants.map(e => ({ e, w: withdrawInfo(v, e.seed, e.withdrawn) }));
  const note = (w: (typeof rows)[number]['w']) => {
    switch (w.kind) {
      case 'withdrew': return t('Withdrew');
      case 'out': return t('Out in the {round}', { round: roundName(w.round!, v.rounds) });
      case 'ready': return t('{round} vs {name}', { round: roundName(w.round, v.rounds), name: name(w.opponent) });
      case 'waiting': return t('{round}, waiting for an opponent', { round: roundName(w.round, v.rounds) });
      case 'league': return tn(w.open, '{n} match left', '{n} matches left');
    }
  };
  const pick = rows.find(r => r.e.seed === seed);
  const effect = (() => {
    if (!pick || !pick.w.can) return t('Pick the player who leaves the tournament.');
    const w = pick.w, nm = pick.e.name;
    const rest = t('A walkover is not a match and stays out of stats.');
    if (w.kind === 'ready') return `${t("{name}'s {round} goes to {other} as a walkover.", { name: nm, round: roundName(w.round, v.rounds), other: name(w.opponent) })} ${rest}`;
    if (w.kind === 'waiting') return `${t("{name}'s next opponent goes through as a walkover.", { name: nm })} ${rest}`;
    if (w.kind === 'league') return `${tn(w.open, "{name}'s open match is lost by walkover; played matches stay.", "{name}'s {n} open matches are lost by walkover; played matches stay.", { name: nm })} ${rest}`;
    return '';
  })();
  const go = () => {
    onClose();
    if (seed) void act({ type: 'withdrawEntrant', id: info.id, seed });
  };
  return (
    <Modal title={t('Withdraw a player')} wide={wide} onClose={onClose} actions={<>
      <button className="btn" onClick={onClose}>{t('Cancel')}</button>
      <button className="btn danger" disabled={!pick} onClick={go}>{pick ? t('Withdraw {name}', { name: pick.e.name }) : t('Withdraw')}</button>
    </>}>
      <div className="tr-wd" role="radiogroup" aria-label={t('Players')}>
        {rows.map(({ e, w }) => (
          <button key={e.seed} className={`tr-wd-r ${seed === e.seed ? 'on' : ''}`} role="radio" aria-checked={seed === e.seed} disabled={!w.can} onClick={() => setSeed(e.seed)}>
            <Avatar a={faces[e.seed - 1]} name={e.name} left={!w.can} decorative />
            <span className="grow"><b>{e.name}</b><small>{note(w)}</small></span>
            {w.can && <span className="rad" />}
          </button>
        ))}
      </div>
      <p>{effect}</p>
    </Modal>
  );
}

// ---------- the winner ----------

function Won({ s, info, faces, wide, onMenu, actions }: { s: ClientState; info: TournamentInfo; faces: AvatarSpec[]; wide: boolean; onMenu: () => void; actions: ReactNode }) {
  const v = info.view;
  const winners = v.winners!;
  const shared = winners.length > 1;
  const nm = (seed: number) => info.entrants[seed - 1].name;
  const av = (seed: number) => <Avatar key={seed} a={faces[seed - 1]} name={nm(seed)} left={info.entrants[seed - 1].withdrawn} decorative />;
  const step = (place: 1 | 2 | 3, seeds: number[], k?: number) => (
    <div key={k ?? place} className={`tr-pod p${place}`}>
      <span className="pl">{place}</span>
      {seeds.length > 1 ? <span className="two">{seeds.map(av)}</span> : seeds.map(av)}
      <b>{seeds.map(nm).join(' · ')}</b>
    </div>
  );
  // Shared: every co-winner on an equal step; else 2–1–3, the Cup's 3rd place being both semi-final losers.
  const [first, second = [], third = []] = v.podium;
  const podium = shared
    ? <div className="tr-podium" style={{ gridTemplateColumns: `repeat(${winners.length}, minmax(0, 1fr))` }}>{winners.map((w, i) => step(1, [w], i))}</div>
    : <div className="tr-podium">
      {second.length ? step(2, second) : <span />}
      {step(1, first)}
      {third.length ? step(3, third) : <span />}
    </div>;
  const onPodium = new Set(shared ? winners : v.podium.flat());
  const rest = info.format === 'league' && v.table.filter(r => !onPodium.has(r.seed));
  const head = (
    <section className="tr-won">
      <div className="kicker">{Icon.trophy(18)}{shared ? t('Shared win') : t('Tournament won')}</div>
      <div className="name">{andNames(winners.map(nm))}</div>
      <div className="tn">{info.name} <span>· {formatName(info.format)} · {tn(info.entrants.length, '{n} player', '{n} players')} · {tn(info.played, '{n} match', '{n} matches')}</span></div>
    </section>
  );
  const restRows = rest && rest.length > 0 && (
    <div className="tr-won-rest">
      {rest.map(r => <div key={r.seed} className="r"><span className="tr-plb">{r.place}</span>{av(r.seed)}<span className="grow">{nm(r.seed)}{r.withdrawn ? ` · ${t('withdrew')}` : ''}</span></div>)}
    </div>
  );
  return <Frame s={s} wide={wide} title={info.name} game={info.game} onMenu={onMenu} cls="tr-won-page"
    main={<div className="tr-won-col">{head}{podium}{restRows}</div>} side={null} actions={actions}
    phoneBody={<>{head}{podium}{restRows}</>} />;
}
