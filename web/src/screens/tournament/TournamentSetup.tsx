import { useState } from 'react';
import { GAMES } from '../../../../games/index.ts';
import { slotLabel } from '../../../../games/quick.ts';
import type { Format } from '../../../../games/tournament.ts';
import { LIMITS, roundName, tournamentView } from '../../../../games/tournament.ts';
import type { X01Options } from '../../../../games/x01/rules.ts';
import type { ClientState, RosterEntry } from '../../../../server/protocol.ts';
import { Avatar } from '../../components/Avatar.tsx';
import { GamePill, LineupHead, LineupSlots, PlayerCard, StepperRow, Steps } from '../../components/SetupParts.tsx';
import { Icon, act, toast } from '../../components/ui.tsx';
import { t, tn } from '../../i18n.ts';
import { facesOf, tapPlayer } from '../../match.ts';
import { MiniSection, Opt, X01Section } from '../Setup.tsx';
import type { TGame } from './logic.ts';
import { bracketSize, defaultName, finalFirstTo, finalOptionsOf, firstTo, formatName, leagueMatches, redraw, swap } from './logic.ts';
import { TIcon } from './parts.tsx';
import './tournament.css';

type Step = 'format' | 'players' | 'game' | 'draw';

// A registered player is told apart by id, a guest by name (as in New match).
const same = (a: RosterEntry, b: RosterEntry) => (a.playerId === null || b.playerId === null ? a.playerId === b.playerId && a.name === b.name : a.playerId === b.playerId);
const key = (r: RosterEntry) => `${r.playerId ?? 'g'}-${r.name}`;

/** What the number of players means: “Bracket of 8 · 2 byes” or “10 matches”. */
function countHint(format: Format, n: number): string {
  if (n < LIMITS[format].min) return tn(LIMITS[format].min, 'At least {n} player', 'At least {n} players');
  if (format === 'league') return tn(leagueMatches(n), '{n} match', '{n} matches');
  const { size, byes } = bracketSize(n);
  return byes ? `${t('Bracket of {n}', { n: size })} · ${tn(byes, '{n} bye', '{n} byes')}` : t('Bracket of {n}', { n: size });
}

/**
 * New tournament on the Pilot (docs/TURNIEJE.md, Ekrany): Format → Players → Game → Draw (Bracket only) → Start. Local
 * to this device, like New match; the server puts the new tournament on every screen.
 */
export function TournamentSetup({ s, onClose }: { s: ClientState; onClose: () => void }) {
  const [step, setStep] = useState<Step>('format');
  const [format, setFormat] = useState<Format>('cup');
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [game, setGame] = useState<TGame>('x01');
  const [x01, setX01] = useState<X01Options>(GAMES.x01.defaults as X01Options);
  const [cricket, setCricket] = useState<Record<string, unknown>>({ ...GAMES.cricket.defaults });
  const [finalPick, setFinalPick] = useState<{ kind: string; n: number } | null>(null);
  const [order, setOrder] = useState<RosterEntry[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [guest, setGuest] = useState('');
  const [busy, setBusy] = useState(false);

  const { min, max } = LIMITS[format];
  const n = roster.length;
  const steps: Step[] = format === 'cup' ? ['format', 'players', 'game', 'draw'] : ['format', 'players', 'game'];
  const at = steps.indexOf(step);
  const last = at === steps.length - 1;
  const options = game === 'x01' ? x01 : cricket;
  const mm = x01.matchMode;
  // Match mode Off never finishes a match by itself, so it would never give a result (ADR 0007).
  const noWinner = game === 'x01' && mm.kind === 'off';
  // The final's First to follows the matches' until the Pilot sets its own for this match mode.
  const fin = finalFirstTo(mm, finalPick);
  const finalOptions = format === 'cup' && game === 'x01' && fin !== null ? finalOptionsOf(x01, fin) : null;
  const shownName = name ?? defaultName(game, options, Date.now());

  const go = (to: Step) => {
    // The draw stays while the same players are in.
    if (to === 'draw') setOrder(o => redraw(o, roster, same));
    setPicked(null);
    setStep(to);
  };
  const back = () => (at === 0 ? onClose() : go(steps[at - 1]));
  const pickFormat = (f: Format) => {
    setFormat(f);
    setRoster(r => r.slice(0, LIMITS[f].max));
  };
  const toggle = (r: RosterEntry) => setRoster(x => tapPlayer(x, r, max, same));

  const submitGuest = () => {
    const nm = guest.trim();
    if (!nm) return;
    // Guests are told apart by name in the results, so no two the same, whatever the case (ADR 0007).
    if (roster.some(r => r.name.toLowerCase() === nm.toLowerCase())) return toast({ text: t('{name} is already in', { name: nm }), kind: 'error' });
    toggle({ playerId: null, name: nm });
    setGuest('');
    setAdding(false);
  };

  const start = async () => {
    setBusy(true);
    const entrants = format === 'cup' ? order : roster;
    const r = await act({ type: 'createTournament', name: shownName.trim(), format, game, options, finalOptions, entrants });
    setBusy(false);
    if (r.ok) onClose();
  };

  const header = (
    <header className="ns-head">
      <button className="ns-back" aria-label={at === 0 ? t('Close') : t('Back')} onClick={back}>{Icon.back(22)}</button>
      <h1>{t('New tournament')}</h1>
      <Steps steps={steps.map(st => ({ label: st === 'format' ? t('Format') : st === 'players' ? t('Players') : st === 'game' ? t('Game') : t('Draw') }))} at={at} onGo={i => go(steps[i])} />
    </header>
  );

  const summary = (
    <div className="tr-sum">
      <div className="tr-sum-r"><span className="l">{t('Format')}</span><span className="v">{format === 'cup' ? t('Bracket · lose once and you are out') : t('League · everyone plays everyone once')}</span></div>
      <div className="tr-sum-r"><span className="l">{t('Players')}</span><span className={`v ${n ? '' : 'off'}`}>{n ? `${n} · ${countHint(format, n)}` : '–'}</span></div>
      <div className="tr-sum-r"><span className="l">{t('Game')}</span><span className={`v ${at >= 2 ? '' : 'off'}`}>{at >= 2 ? (game === 'x01' ? slotLabel(game, options, 2) : `${GAMES[game].name} · ${slotLabel(game, options, 2)}`) : '–'}</span></div>
      {finalOptions && <div className="tr-sum-r"><span className="l">{t('Final')}</span><span className="v">{firstTo(finalOptions)}</span></div>}
      <div className="tr-sum-r"><span className="l">{t('First throw')}</span><span className="v">{t('Bull-off, closest to the bull')}</span></div>
    </div>
  );

  const nameField = (
    <label className="tr-name">
      <span className="caps">{t('Name')}</span>
      <input className="field" value={shownName} maxLength={40} aria-label={t('Tournament name')} onChange={e => setName(e.target.value)} />
    </label>
  );
  const noName = !shownName.trim();
  const startBtn = <button className="btn primary ns-next" disabled={busy || noName || noWinner} onClick={() => void start()}>{Icon.play()}{t('Start tournament')}</button>;
  const nextBtn = (label: string, disabled = false) => <button className="btn primary ns-next" disabled={disabled} onClick={() => go(steps[at + 1])}>{label}</button>;

  let body;
  let side;
  if (step === 'format') {
    const card = (f: Format, text: string, facts: string[]) => (
      <button className={`tr-fmt ${format === f ? 'on' : ''}`} aria-pressed={format === f} onClick={() => pickFormat(f)}>
        <span className="tr-fmt-top"><span className="fi">{TIcon[f]()}</span><h3>{formatName(f)}</h3></span>
        <p>{text}</p>
        <span className="facts">{facts.map(x => <span key={x}>{x}</span>)}</span>
        <span className="chk" aria-hidden><span className="tick">{Icon.check()}</span></span>
      </button>
    );
    body = (
      <div className="tr-fmts">
        {card('cup', t('Lose a match and you are out. The winner of the final takes the tournament.'), [t('{lo}–{hi} players', { lo: LIMITS.cup.min, hi: LIMITS.cup.max }), t('Byes in round 1'), t('Final with its own First to')])}
        {card('league', t('Everyone plays everyone once. Most wins takes it, then legs, then the match between them.'), [t('{lo}–{hi} players', { lo: LIMITS.league.min, hi: LIMITS.league.max }), t('Any order')])}
      </div>
    );
    side = <>{summary}{nextBtn(t('Next · Players'))}</>;
  } else if (step === 'players') {
    const active = s.players.filter(p => !p.archived);
    const recent = s.recentPlayerIds.map(id => active.find(p => p.id === id)).filter(p => !!p).slice(0, 3);
    const tiles: RosterEntry[] = [...recent, ...active.filter(p => !recent.includes(p))].map(p => ({ playerId: p.id, name: p.name }));
    const all = [...tiles, ...roster.filter(r => !tiles.some(x => same(x, r)))];
    const faces = facesOf(all, s.players);
    const full = n >= max;
    body = (
      <div className="ns-pick">
        <div className="ns-people">
          {all.map((r, k) => {
            const on = roster.some(x => same(x, r));
            return <PlayerCard key={key(r)} name={r.name} face={faces[k]} guest={r.playerId === null} on={on} locked={!on && full} onToggle={() => toggle(r)} />;
          })}
          {!adding && <button className={`ns-card dash ${full ? 'locked' : ''}`} aria-disabled={full || undefined} onClick={() => { if (!full) { setAdding(true); setGuest(t('Guest {n}', { n: roster.filter(r => r.playerId === null).length + 1 })); } }}>{t('+ Guest')}</button>}
        </div>
        {adding && <>
          <form className="option-row guest-form" onSubmit={e => { e.preventDefault(); submitGuest(); }}>
            <input className="field" autoFocus value={guest} maxLength={24} onChange={e => setGuest(e.target.value)} placeholder={t('Guest name')} aria-label={t('Guest name')} />
            <button className="btn primary" type="submit">{t('Add')}</button>
            <button className="btn" type="button" onClick={() => setAdding(false)}>{t('Cancel')}</button>
          </form>
          <div className="muted guest-note">{t('Guests play this tournament only. No stats or records are kept for them.')}</div>
        </>}
      </div>
    );
    const lineupFaces = facesOf(roster, s.players);
    side = <>
      <div className="ns-lineup tr-lineup">
        <LineupHead n={n} max={max} hint={countHint(format, n)} need={n < min} />
        <LineupSlots max={Math.max(n, min)} min={min} onTake={i => toggle(roster[i])} players={roster.map((r, i) => ({ key: key(r), name: r.name, face: lineupFaces[i] }))} />
      </div>
      {nextBtn(n < min ? tn(min, 'At least {n} player', 'At least {n} players') : t('Next · Game'), n < min)}
    </>;
  } else if (step === 'game') {
    body = (
      <div className="tr-game">
        <div className="tr-games">
          {(['x01', 'cricket'] as const).map(g => <GamePill key={g} game={g} name={GAMES[g].name} on={game === g} onPick={() => setGame(g)} />)}
        </div>
        <div className="ns-opts">
          {game === 'x01'
            ? <X01Section options={x01} setOptions={setX01} />
            : <MiniSection game="cricket" options={cricket} players={2} setOptions={setCricket} />}
          {format === 'cup' && game === 'x01' && fin !== null && mm.kind !== 'off' && (
            <Opt label={t('Final')} info={t('The final can be longer than the other matches.')}>
              <StepperRow label={mm.kind === 'legs' ? t('legs') : t('sets')} value={fin} min={mm.firstTo} max={mm.kind === 'legs' ? 21 : 11} onChange={n => setFinalPick({ kind: mm.kind, n })}>
                {mm.kind === 'legs' ? t('Legs to win the final') : t('Sets to win the final')}
              </StepperRow>
            </Opt>
          )}
          {noWinner && <p className="opt-note full warn">{t('A tournament match needs a winner: pick Legs or Sets.')}</p>}
          <p className="opt-note full">{t('Every match starts with a bull-off: closest to the bull throws first. The same settings for every match.')}</p>
        </div>
      </div>
    );
    side = <>{summary}{last ? <>{nameField}{startBtn}</> : nextBtn(t('Next · Draw'), noWinner)}</>;
  } else {
    // Round 1 as the server will count it: seeds in the bracket's order, byes where nobody comes.
    const view = tournamentView('cup', order.map((_, i) => ({ seed: i + 1, withdrawn: false })), []);
    const faces = facesOf(order, s.players);
    const tap = (i: number) => {
      if (picked === null) return setPicked(i);
      if (picked !== i) setOrder(o => swap(o, picked, i));
      setPicked(null);
    };
    const side1 = (seed: number | null) => {
      if (seed === null) return <span className="tr-dp bye">{t('Bye')}</span>;
      const i = seed - 1, r = order[i];
      return (
        <button className={`tr-dp ${picked === i ? 'sel' : ''}`} aria-pressed={picked === i} onClick={() => tap(i)}>
          <Avatar a={faces[i]} name={r.name} decorative /><span>{r.name}</span>
        </button>
      );
    };
    body = (
      <div className="tr-draw">
        <div className="tr-hint">{Icon.restart(20)}<span>{picked === null ? t('Tap two players to swap their places.') : t('{name} picked. Tap another player to swap places.', { name: order[picked].name })}</span></div>
        <h3 className="caps">{roundName(1, view.rounds)}</h3>
        <ol className="tr-pairs">
          {view.matches.filter(m => m.round === 1).map((m, k) => (
            <li key={m.slot}><span className="k">{k + 1}</span><div className="tr-pair">{side1(m.a)}<span className="vs">{t('vs')}</span>{side1(m.b)}</div></li>
          ))}
        </ol>
      </div>
    );
    side = <>
      {summary}
      {nameField}
      <button className="btn" onClick={() => { setOrder(o => redraw([], o, same)); setPicked(null); }}>{t('Draw again')}</button>
      {startBtn}
    </>;
  }

  return (
    <div className={`phone ns tr-setup s-${step}`}>
      {header}
      <div className="ns-body">
        <div className="tr-left">{body}</div>
        <aside className="ns-side">{side}</aside>
      </div>
    </div>
  );
}
