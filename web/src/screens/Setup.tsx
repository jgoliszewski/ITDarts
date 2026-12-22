import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import type { GameId } from '../../../games/index.ts';
import { GAMES, GAME_GROUPS } from '../../../games/index.ts';
import { hasBullOff, slotLabel, withBullOff } from '../../../games/quick.ts';
import type { RcOptions } from '../../../games/randomco.ts';
import { RANGE_PRESETS, highestNumber, lowestNumber } from '../../../games/randomco.ts';
import type { OptionDef } from '../../../games/turns.ts';
import { X01_OPTIONS } from '../../../games/x01/index.ts';
import type { BullOff, X01Options } from '../../../games/x01/rules.ts';
import type { ClientState, RosterEntry } from '../../../server/protocol.ts';
import { GameIcon } from '../components/GameIcon.tsx';
import { GamePill, LineupHead, LineupSlots, PlayerCard, StepperRow, Steps, THROW_FIRST, THROW_FIRST_TEAMS, TeamPills, TeamsSwitch, ThrowFirst, ThrowFirstHead } from '../components/SetupParts.tsx';
import { MIN_TEAM_PLAYERS, TEAM_GAMES, sidesOf } from '../../../games/teams.ts';
import { HowToButton, HowToCard, HowToScreen } from '../components/HowTo.tsx';
import { facesOf, fits, lineupBlock, lineupHint, maxOf, shuffleTeams, startLabel, tapPlayer, teamOrder, teamSplit, throwOrder } from '../match.ts';
import { Icon, Presence, SegmentedControl, act, toast } from '../components/ui.tsx';
import { store, useWide } from '../util.ts';
import { t, tn, tr } from '../i18n.ts';

const LAST_GAME_KEY = 'itdarts.lastGame';
// One bull-off for every game, picked on the Players step (docs/UI.md, Start i koniec meczu).
const BULL_OFF_KEY = 'itdarts.bullOff';
// The number of teams last picked, not the split (docs/DRUZYNY.md#rematch-i-pamięć-ustawień).
const TEAMS_KEY = 'itdarts.teams';
const loadTeams = () => [2, 3, 4].find(k => String(k) === store.get(TEAMS_KEY)) ?? 0;
// X01 keeps its original key so saved options survive.
const optionsKey = (g: GameId) => (g === 'x01' ? 'itdarts.x01Options' : `itdarts.options.${g}`);

function loadOptions(g: GameId): Record<string, unknown> {
  try {
    return { ...GAMES[g].defaults, ...JSON.parse(store.get(optionsKey(g)) ?? '{}') };
  } catch {
    return { ...GAMES[g].defaults };
  }
}

function lastGame(): GameId {
  const g = store.get(LAST_GAME_KEY);
  return g && g in GAMES ? (g as GameId) : 'x01';
}

/** Until the first pick on the Players step, the bull-off last used with X01, where it used to be an option. */
function loadBullOff(): BullOff {
  const b = store.get(BULL_OFF_KEY) ?? loadOptions('x01').bullOff;
  return b === 'closest' || b === 'pdc' ? b : 'off';
}

const blockText = (g: { name: string; minPlayers: number; maxPlayers?: number }) => (g.maxPlayers === 1 ? t('{game} is for 1 player', { game: g.name }) : g.maxPlayers === g.minPlayers ? tn(g.minPlayers, '{game} is for {n} player', '{game} is for {n} players', { game: g.name }) : t('{game} needs {n} or more players', { game: g.name, n: g.minPlayers }));
const andList = (l: string[]) => (l.length > 1 ? t('{a} and {b}', { a: l.slice(0, -1).join(', '), b: l[l.length - 1] }) : l[0]);
const playersText = (g: GameId) => {
  const lo = GAMES[g].minPlayers, hi = maxOf(GAMES[g]);
  return lo === hi ? tn(lo, '{n} player', '{n} players') : t('{lo}–{hi} players', { lo, hi });
};
const groupTitle = (g: GameId) => GAME_GROUPS.find(x => x.ids.includes(g))!.title;

/** An option: its name, the module's sentence about it, and its control. */
export function Opt({ label, info, full, children }: { label: string; info?: string; full?: boolean; children: ReactNode }) {
  return <div className={`ns-opt ${full ? 'full' : ''}`}><div className="ns-opt-l"><b>{tr(label)}</b>{info && <span>{tr(info)}</span>}</div><div className="ns-opt-c">{children}</div></div>;
}

/** A module's option as a SegmentedControl; the choices' values may be numbers or strings, so it picks by index. */
function OptSeg<O>({ def, value, onChange }: { def: OptionDef<O>; value: unknown; onChange: (v: unknown) => void }) {
  return (
    <Opt label={def.label} info={def.info}>
      <SegmentedControl label={tr(def.label)} value={def.choices.findIndex(([v]) => v === value)} options={def.choices.map(([, l], k) => ({ value: k, label: tr(l) }))}
        onChange={k => onChange(def.choices[k][0])} />
    </Opt>
  );
}

const x01Def = (key: string) => X01_OPTIONS.find(d => d.key === key || d.label === key)!;

/** X01 in two columns: Start score | Match mode, Check-in | Check-out, Max rounds. Match mode keeps First to (and Legs per set) in its own box. */
export function X01Section({ options, setOptions }: { options: X01Options; setOptions: (o: X01Options) => void }) {
  const mm = options.matchMode;
  const set = (k: keyof X01Options) => (v: unknown) => setOptions({ ...options, [k]: v });
  return (
    <>
      <OptSeg def={x01Def('startScore')} value={options.startScore} onChange={set('startScore')} />
      <Opt label={t('Match mode')} info={x01Def('Match mode').info}>
        <div className="ns-mm">
          <SegmentedControl label={t('Match mode')} value={mm.kind}
            options={[{ value: 'off', label: t('Off') }, { value: 'legs', label: t('Legs') }, { value: 'sets', label: t('Sets') }]}
            onChange={k => setOptions({ ...options, matchMode: k === 'off' ? { kind: 'off' } : k === 'legs' ? { kind: 'legs', firstTo: 3 } : { kind: 'sets', firstTo: 2, legsPerSet: 3 } })} />
          {mm.kind === 'off'
            ? <div className="ns-step-row"><span className="muted">{t('After each leg you choose: next leg or end the match.')}</span></div>
            : <StepperRow label={mm.kind === 'legs' ? t('legs') : t('sets')} value={mm.firstTo} min={1} max={mm.kind === 'legs' ? 21 : 11} onChange={v => setOptions({ ...options, matchMode: { ...mm, firstTo: v } })}>
              {mm.kind === 'legs' ? t('Legs to win the match') : t('Sets to win the match')}
            </StepperRow>}
          {mm.kind === 'sets' && (
            <StepperRow label={t('legs per set')} value={mm.legsPerSet} min={1} max={7} onChange={v => setOptions({ ...options, matchMode: { ...mm, legsPerSet: v } })}>
              {t('Legs to win a set')}
            </StepperRow>
          )}
        </div>
      </Opt>
      <OptSeg def={x01Def('checkIn')} value={options.checkIn} onChange={set('checkIn')} />
      <OptSeg def={x01Def('checkOut')} value={options.checkOut} onChange={set('checkOut')} />
      <OptSeg def={x01Def('maxRounds')} value={options.maxRounds ?? 0} onChange={set('maxRounds')} />
    </>
  );
}

/**
 * Min or Max: the typed text stays while the field has focus, but every keystroke already saves the normalized value,
 * so Start sends it even if the field never blurs (iOS). Leaving the field shows the normalized value.
 */
function RangeField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <label>{label}
      <input className="field num" type="number" inputMode="numeric" value={text ?? value} aria-label={t('{label} number', { label })}
        onFocus={() => setText(String(value))}
        onChange={e => {
          setText(e.target.value);
          const n = parseInt(e.target.value, 10);
          if (Number.isInteger(n)) onChange(n);
        }}
        onBlur={() => setText(null)} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} />
    </label>
  );
}

/** Random Checkouts: Min and Max with presets; the game keeps them within the check-out rule. */
function RangeSection({ options, setOptions }: { options: RcOptions; setOptions: (o: RcOptions) => void }) {
  const presets = RANGE_PRESETS.map(([l, min, max]) => [l, Math.max(min, lowestNumber(options.checkOut)), Math.min(max, highestNumber(options.checkOut))] as const);
  const at = presets.findIndex(([, min, max]) => min === options.min && max === options.max);
  const field = (k: 'min' | 'max', label: string) => <RangeField label={label} value={options[k]} onChange={n => setOptions({ ...options, [k]: n })} />;
  return (
    <Opt label={t('Range')} info={GAMES.randomco.options.find(d => d.label === 'Range')?.info} full>
      <SegmentedControl label={t('Range')} value={at} options={presets.map(([l], k) => ({ value: k, label: tr(l) }))} onChange={k => setOptions({ ...options, min: presets[k][1], max: presets[k][2] })} />
      <div className="range-row">{field('min', t('Min'))}{field('max', t('Max'))}</div>
    </Opt>
  );
}

/** Minigame options straight from the module's definitions, without the bull-off; options for 2+ only with 2+ players. */
export function MiniSection({ game, options, players, setOptions: save }: { game: GameId; options: Record<string, unknown>; players: number; setOptions: (o: Record<string, unknown>) => void }) {
  const keyed = GAMES[game].options.filter(d => d.key && d.key !== 'bullOff');
  const defs = keyed.filter(d => !d.when || d.when(options, players));
  const later = players === 1 ? keyed.filter(d => d.when && !d.when(options, 1) && d.when(options, 2)).map(d => tr(d.label)) : [];
  // The module keeps related options in step, e.g. the Random Checkouts range when the check-out changes.
  const setOptions = (o: Record<string, unknown>) => save(GAMES[game].normalizeOptions(o));
  return (
    <>
      {game === 'randomco' && <RangeSection options={options as unknown as RcOptions} setOptions={o => setOptions(o as unknown as Record<string, unknown>)} />}
      {defs.map(d => <OptSeg key={d.key} def={d} value={options[d.key!]} onChange={v => setOptions({ ...options, [d.key!]: v })} />)}
      {later.length > 0 && <div className="opt-note full"><b>{t('Solo:')}</b> {tn(later.length, '{list} appears with 2 or more players.', '{list} appear with 2 or more players.', { list: andList(later) })}</div>}
      {game === '121' && players > 1 && <div className="opt-note full">{t('With 2 or more players 121 is played in Co-op: one shared target.')}</div>}
      {game === 'killer' && <div className="opt-note full">{t('Numbers are drawn at the start. Reroll them before the first dart.')}</div>}
    </>
  );
}

export type Step = 'game' | 'players' | 'options';
const ORDER: Step[] = ['game', 'players', 'options'];

/**
 * New match as three steps, Game → Players → Options (docs/UI.md, Start i koniec meczu). A game picked on the phone's
 * record tile opens straight on Players. `start` opens on a step with players picked (the catalog's Screens tab).
 */
export function Setup({ s, preset, start, onClose }: {
  s: ClientState; preset?: { game: GameId; options: unknown } | null; start?: { step: Step; roster: RosterEntry[] }; onClose: () => void;
}) {
  // The last game played is preselected, or the game of a lobby record with its options.
  const [game, setGame] = useState<GameId>(() => preset?.game ?? lastGame());
  const [allOptions, setAllOptions] = useState<Partial<Record<GameId, Record<string, unknown>>>>(
    () => (preset ? { [preset.game]: GAMES[preset.game].normalizeOptions(preset.options) as Record<string, unknown> } : {}));
  const [roster, setRoster] = useState<RosterEntry[]>(start?.roster ?? []);
  const [bullOff, setBullOffState] = useState<BullOff>(loadBullOff);
  const [teamCount, setTeamCountState] = useState(loadTeams);
  // Players moved by a tap or Shuffle teams, by key; the others split in pick order.
  const [moved, setMoved] = useState<Record<string, number>>({});
  const [step, setStep] = useState<Step>(start?.step ?? (preset ? 'players' : 'game'));
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [howTo, setHowTo] = useState(false);
  const wide = useWide();

  // The chosen game is in sight when the Game step opens, also deep in the list on the phone.
  useEffect(() => { if (step === 'game') document.querySelector('.ns-pill.on')?.scrollIntoView({ block: 'nearest' }); }, [step]);

  const n = roster.length;
  const g = GAMES[game];
  const max = maxOf(g);
  const options = allOptions[game] ?? loadOptions(game);
  // Drużyny (docs/DRUZYNY.md): X01 and Cricket, from 3 players, the team of each picked player.
  const teamsHere = TEAM_GAMES.includes(game);
  const split = teamsHere && teamCount && n >= MIN_TEAM_PLAYERS ? teamSplit(roster.map(r => `${r.playerId ?? 'g'}-${r.name}`), teamCount, moved) : null;
  const teamsBlock = split && !sidesOf(split, n).teams ? t('Every team needs a player') : null;
  // A wide screen gets the big card over the step; a phone gets HowToScreen in its place (below).
  const howToCard = <Presence>{howTo && wide && <HowToCard game={game} options={options} local onClose={() => setHowTo(false)} />}</Presence>;
  const setOptions = (o: Record<string, unknown>) => {
    setAllOptions({ ...allOptions, [game]: o });
    store.set(optionsKey(game), JSON.stringify(o));
  };
  const setBullOff = (b: BullOff) => {
    setBullOffState(b);
    store.set(BULL_OFF_KEY, b);
  };
  const setTeamCount = (k: number) => {
    setTeamCountState(k);
    setMoved({});
    store.set(TEAMS_KEY, String(k));
  };

  // A registered player is told apart by id (a rename elsewhere keeps the tile), a guest by name.
  const same = (a: RosterEntry, b: RosterEntry) => (a.playerId === null || b.playerId === null ? a.playerId === b.playerId && a.name === b.name : a.playerId === b.playerId);
  // A tap takes a picked player out, swaps in a 1-player game, and adds nobody to a full lineup.
  const toggle = (r: RosterEntry) => setRoster(x => tapPlayer(x, r, max, same));

  const submitGuest = () => {
    const nm = name.trim();
    if (!nm) return;
    if (roster.some(r => r.name.toLowerCase() === nm.toLowerCase())) return toast({ text: t('{name} is already in', { name: nm }), kind: 'error' });
    toggle({ playerId: null, name: nm });
    setName('');
    setAdding(false);
  };

  const startGuest = () => {
    setAdding(true);
    setName(t('Guest {n}', { n: roster.filter(r => r.playerId === null).length + 1 }));
  };

  /** Starts the match with the lineup and the bull-off from the Players step; Random shuffles the throwing order here. */
  const startMatch = async () => {
    setBusy(true);
    const o = withBullOff(game, options, bullOff);
    const r = await act(split
      ? { type: 'startMatch', game, options: { ...o, teams: teamOrder(split, bullOff) }, roster }
      : { type: 'startMatch', game, options: o, roster: throwOrder(roster, bullOff) });
    setBusy(false);
    if (r.ok) {
      store.set(LAST_GAME_KEY, game);
      onClose();
    }
  };

  // A game for fewer players keeps the first ones picked.
  const pickGame = (id: GameId) => {
    setGame(id);
    setRoster(x => x.slice(0, maxOf(GAMES[id])));
  };

  const back = () => {
    if (step === 'options') setStep('players');
    else if (step === 'players') setStep('game');
    else onClose();
  };

  if (howTo && !wide) return <HowToScreen game={game} options={options} onClose={() => setHowTo(false)} />;

  const header = (
    <header className="ns-head">
      <button className="ns-back" aria-label={step === 'game' ? t('Close') : t('Back')} onClick={back}>{Icon.back(22)}</button>
      <h1>{t('New match')}</h1>
      <Steps steps={ORDER.map(st => ({ label: st === 'game' ? t('Game') : st === 'players' ? t('Players') : t('Options') }))} at={ORDER.indexOf(step)} onGo={i => setStep(ORDER[i])} />
    </header>
  );

  // Every registered player, recent ones first; a picked player who lost the tile (archived elsewhere) and guests keep one.
  const active = s.players.filter(p => !p.archived);
  const recent = s.recentPlayerIds.map(id => active.find(p => p.id === id)).filter(p => !!p).slice(0, 3);
  const tiles: RosterEntry[] = [...recent, ...active.filter(p => !recent.includes(p))].map(p => ({ playerId: p.id, name: p.name }));
  const all = [...tiles, ...roster.filter(r => !tiles.some(t => same(t, r)))];
  const faces = facesOf(all, s.players);
  const key = (r: RosterEntry) => `${r.playerId ?? 'g'}-${r.name}`;
  const picked = roster.map(r => ({ key: key(r), name: r.name, face: faces[all.findIndex(t => same(t, r))] }));
  const lineup = (
    <div className="ns-lineup">
      <LineupHead n={n} max={max} hint={split ? t('Tap a player to move them') : lineupHint(g, n)} need={!split && n < g.minPlayers} />
      {teamsHere && step === 'players' && <TeamsSwitch value={teamCount} off={n < MIN_TEAM_PLAYERS} onChange={setTeamCount} />}
      {split
        ? <TeamPills teams={Array.from({ length: teamCount }, (_, s) => picked.filter((_, i) => split[i] === s))}
            onMove={k => setMoved({ ...moved, [k]: (split[picked.findIndex(p => p.key === k)] + 1) % teamCount })}
            onShuffle={step === 'players' ? () => setMoved(shuffleTeams(picked.map(p => p.key), split)) : undefined} />
        : <LineupSlots max={max} min={g.minPlayers} onTake={i => toggle(roster[i])} players={picked} />}
    </div>
  );

  // ---------- Game ----------
  if (step === 'game') {
    return (
      <div className="phone ns s-game">
        {header}
        <div className="ns-body">
          <div className="ns-games">
            {GAME_GROUPS.map(({ group, title, note, ids }) => (
              <section key={group} className="ns-grp">
                <h3 className="caps">{tr(title)}{note && <span className="ns-grp-note">{tr(note)}</span>}</h3>
                <div className="ns-pills">{ids.map(id => <GamePill key={id} game={id} name={GAMES[id].name} on={id === game} onPick={() => pickGame(id)} />)}</div>
              </section>
            ))}
          </div>
          <article className="ns-preview" key={game}>
            <div className="ns-pv-top">
              <span className="ns-pv-ic"><GameIcon game={game} stroke={1.5} /></span>
              <div><h2>{g.name}</h2><div className="ns-facts"><span>{playersText(game)}</span><span>{tr(groupTitle(game))}</span></div></div>
            </div>
            <p className="ns-blurb">{tr(g.blurb)}</p>
            <dl className="ns-how"><dt>{t('Goal|howto')}</dt><dd>{tr(g.howTo.goal)}</dd><dt>{t('Win')}</dt><dd>{tr(g.howTo.win)}</dd></dl>
            <div className="ns-pv-foot">
              <HowToButton onClick={() => setHowTo(true)} />
              <button className="btn primary ns-next" onClick={() => setStep('players')}>{t('Next · Players')}</button>
            </div>
          </article>
        </div>
        {howToCard}
      </div>
    );
  }

  // ---------- Players ----------
  if (step === 'players') {
    const block = lineupBlock(g, n) ?? teamsBlock;
    const full = max > 1 && n >= max;
    return (
      <div className="phone ns s-players">
        {header}
        <div className="ns-body">
          <div className="ns-pick">
            <div className="ns-people">
              {all.map((r, k) => {
                const on = roster.some(x => same(x, r));
                return <PlayerCard key={key(r)} name={r.name} face={faces[k]} guest={r.playerId === null} on={on} locked={!on && full} onToggle={() => toggle(r)} />;
              })}
              {!adding && <button className={`ns-card dash ${full ? 'locked' : ''}`} aria-disabled={full || undefined} onClick={() => !full && startGuest()}>{t('+ Guest')}</button>}
            </div>
            {adding && <>
              <form className="option-row guest-form" onSubmit={e => { e.preventDefault(); submitGuest(); }}>
                <input className="field" autoFocus value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder={t('Guest name')} aria-label={t('Guest name')} />
                <button className="btn primary" type="submit">{t('Add')}</button>
                <button className="btn" type="button" onClick={() => setAdding(false)}>{t('Cancel')}</button>
              </form>
              <div className="muted guest-note">{t('Guests play this match only. No stats or records are kept for them.')}</div>
            </>}
          </div>
          <aside className="ns-side">
            {lineup}
            {hasBullOff(game) && <div className="ns-throw"><ThrowFirstHead off={n < 2} teams={!!split} /><ThrowFirst value={bullOff} options={split ? THROW_FIRST_TEAMS : THROW_FIRST} disabled={n < 2} onChange={setBullOff} /></div>}
            <button className="btn primary ns-next" disabled={!!block} onClick={() => setStep('options')}>{block ?? t('Next · Options')}</button>
          </aside>
        </div>
      </div>
    );
  }

  // ---------- Options ----------
  const blocked = s.match ? t('A match is in progress') : !fits(g, n) ? blockText(g) : teamsBlock;
  return (
    <div className="phone ns s-options">
      {header}
      <div className="ns-body">
        <aside className="ns-info">
          <div className="ns-gamecard">
            <GameIcon game={game} className="ns-gamecard-ic" stroke={1.2} />
            <h2>{g.name}</h2>
            <p>{tr(g.blurb)}</p>
            <HowToButton onClick={() => setHowTo(true)} />
          </div>
          {lineup}
        </aside>
        <div className="ns-opts">
          {game === 'x01'
            ? <X01Section options={options as unknown as X01Options} setOptions={o => setOptions(o as unknown as Record<string, unknown>)} />
            : <MiniSection game={game} options={options} players={n} setOptions={setOptions} />}
        </div>
      </div>
      <footer className="ns-foot">
        <button className="btn" onClick={back}>{t('Back')}</button>
        <span className="ns-sum"><b>{g.name}</b> · {slotLabel(game, options, n)}{n >= 2 && hasBullOff(game) ? ` · ${t('{how} throws first', { how: tr(THROW_FIRST.find(o => o.value === bullOff)!.label) })}` : ''}</span>
        <button className="btn primary ns-next" disabled={!!blocked || busy} onClick={() => void startMatch()}>{blocked ?? startLabel(g.name, n)}</button>
      </footer>
      {howToCard}
    </div>
  );
}
