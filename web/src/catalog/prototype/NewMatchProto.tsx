// PROTOTYPE, throwaway: New match (Game → Players → Options) after the feedback of 2026-12-03, in three layouts (N1–N3)
// on the TV (1920×1080, designed in px there; the app would use --u, so 1280×720 is the same ×0.67) and on the phone.
// Open `components.html?prototype=newmatch`. Picks live in memory; nothing starts.
// All variants: bigger parts in proportion, who-throws-first always with its text (only dimmed below 2 players),
// options as SegmentedControl with the sliding pick, player picks animated.
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { GameId } from '../../../../games/index.ts';
import { GAMES, GAME_GROUPS, MAX_PLAYERS } from '../../../../games/index.ts';
import { hasBullOff } from '../../../../games/quick.ts';
import type { OptionDef } from '../../../../games/turns.ts';
import type { BullOff } from '../../../../games/x01/rules.ts';
import { SegmentedControl } from '../../components/controls.tsx';
import { GameIcon } from '../../components/GameIcon.tsx';
import { Icon } from '../../components/primitives.tsx';
import { THROW_FIRST } from '../../components/SetupParts.tsx';
import { Avatar } from './AvatarProto.tsx';
import { specOf } from './AvatarsInApp.tsx';
import './newmatch-proto.css';

// ---------- data and state ----------

const PLAYERS = ['Ania', 'Kuba', 'Ola', 'Bartek', 'Maksymilian Wierzbicki', 'Zosia', 'Tomek', 'Ewa', 'Paweł', 'Natalia'].map((name, i) => ({ id: i + 1, name }));
const byId = (id: number) => PLAYERS.find(p => p.id === id)!;
type Step = 'game' | 'players' | 'options';
const ORDER: Step[] = ['game', 'players', 'options'];
const LABEL: Record<Step, string> = { game: 'Game', players: 'Players', options: 'Options' };

interface Ctx {
  wide: boolean;
  step: Step; go: (s: Step) => void;
  game: GameId; pick: (g: GameId) => void;
  roster: number[]; toggle: (id: number) => void;
  bullOff: BullOff; setBullOff: (b: BullOff) => void;
  options: Record<string, any>; setOption: (k: string, v: unknown) => void;
}

const n = (c: Ctx) => c.roster.length;
const maxOf = (g: GameId) => GAMES[g].maxPlayers ?? MAX_PLAYERS;
function playersText(g: GameId) {
  const { minPlayers: lo } = GAMES[g];
  const hi = maxOf(g);
  return lo === hi ? `${lo} ${lo === 1 ? 'player' : 'players'}` : `${lo}–${hi} players`;
}
/** Why Next can't go on yet, or null. */
function block(c: Ctx) {
  const g = GAMES[c.game];
  if (!n(c)) return 'Pick players';
  if (n(c) < g.minPlayers) return `${g.name} needs ${g.minPlayers}+`;
  if (n(c) > maxOf(c.game)) return maxOf(c.game) === 1 ? 'Solo only' : `At most ${maxOf(c.game)}`;
  return null;
}
const names = (c: Ctx) => c.roster.map(id => byId(id).name.split(' ')[0]).join(', ');
const throwsFirst = (c: Ctx) => THROW_FIRST.find(t => t.value === c.bullOff)!.label;
const describe = (c: Ctx) => GAMES[c.game].describe(c.options, Math.max(1, n(c)));

function Av({ id, size }: { id: number; size: number }) {
  const p = byId(id);
  return <Avatar a={specOf(p.name)} name={p.name} size={size} />;
}

// ---------- shared parts ----------

function Head({ c }: { c: Ctx }) {
  const at = ORDER.indexOf(c.step);
  return (
    <header className="nm-head">
      <button className="nm-back" aria-label="Back" onClick={() => at && c.go(ORDER[at - 1])}>{Icon.back(c.wide ? 34 : 22)}</button>
      <h1>New match</h1>
      <nav className="nm-steps" aria-label="Steps">
        {ORDER.map((s, i) => (
          <button key={s} className={i < at ? 'done' : i === at ? 'cur' : ''} disabled={i > at} onClick={() => c.go(s)}>
            <span className="n">{i < at ? Icon.check(c.wide ? 22 : 14) : i + 1}</span><span className="l">{LABEL[s]}</span>
          </button>
        ))}
      </nav>
    </header>
  );
}

function GameTile({ id, c, onPick, blurb = true }: { id: GameId; c: Ctx; onPick: () => void; blurb?: boolean }) {
  const g = GAMES[id];
  return (
    <button className={`nm-gt ${id === c.game ? 'on' : ''}`} aria-pressed={id === c.game} onClick={onPick}>
      <span className="nm-gi"><GameIcon game={id} stroke={1.6} /></span>
      <span className="nm-gt-tx"><b>{g.name}</b>{blurb && <span>{g.blurb}</span>}</span>
    </button>
  );
}

function Groups({ c, onPick, blurb, cols }: { c: Ctx; onPick: (g: GameId) => void; blurb?: boolean; cols?: boolean }) {
  const grp = (i: number) => {
    const { group, title, ids } = GAME_GROUPS[i];
    return (
      <section key={group} className={`nm-grp g-${group}`}>
        <h3 className="nm-caps">{title}</h3>
        <div className="nm-grid">{ids.map(id => <GameTile key={id} id={id} c={c} blurb={blurb} onPick={() => onPick(id)} />)}</div>
      </section>
    );
  };
  return cols && c.wide ? <><div className="nm-col">{grp(0)}{grp(1)}</div><div className="nm-col">{grp(2)}</div></> : <>{grp(0)}{grp(1)}{grp(2)}</>;
}

/** A player to pick: the tick pops in, the tile turns light in 200 ms. */
function PlayerTile({ id, c, size, kind = 'row' }: { id: number; c: Ctx; size: number; kind?: 'row' | 'card' }) {
  const on = c.roster.includes(id);
  // A full lineup locks the others; a 1-player game swaps instead.
  const locked = !on && maxOf(c.game) > 1 && n(c) >= maxOf(c.game);
  return (
    <button className={`nm-p ${kind} ${on ? 'on' : ''} ${locked ? 'locked' : ''}`} aria-pressed={on} aria-disabled={locked || undefined} onClick={() => c.toggle(id)}>
      <span className="nm-av"><Av id={id} size={size} /></span>
      <span className="nm-pn">{byId(id).name}</span>
      <span className="chk" aria-hidden><span className="tick">{Icon.check(c.wide ? 24 : 15)}</span></span>
    </button>
  );
}
const Guest = ({ kind = 'row' }: { kind?: 'row' | 'card' }) => <button className={`nm-p ${kind} dash`}>+ Guest</button>;

/**
 * Who throws first as cards on a sliding pick: the light card moves to the tapped one. Every card keeps its text;
 * below 2 players the whole group only dims, so nothing changes size.
 */
function SlideCards({ c, dir = 'y' }: { c: Ctx; dir?: 'x' | 'y' }) {
  const i = THROW_FIRST.findIndex(o => o.value === c.bullOff);
  const off = n(c) < 2;
  return (
    <div className={`nm-slide ${dir} ${off ? 'off' : ''}`} role="radiogroup" aria-label="Who throws first" style={{ '--i': i, '--n': THROW_FIRST.length } as CSSProperties}>
      {THROW_FIRST.map((o, k) => <span key={`bg${o.value}`} className="nm-slide-bg" style={{ [dir === 'y' ? 'gridRow' : 'gridColumn']: k + 1 }} />)}
      <span className="nm-slide-ind" aria-hidden />
      {THROW_FIRST.map((o, k) => (
        <button key={o.value} role="radio" aria-checked={o.value === c.bullOff} disabled={off} onClick={() => c.setBullOff(o.value)}
          style={{ [dir === 'y' ? 'gridRow' : 'gridColumn']: k + 1 }}>
          <span className="ic">{o.icon}</span><span className="tx"><b>{o.label}</b><span>{o.text}</span></span>
        </button>
      ))}
    </div>
  );
}

/** The caption over who-throws-first with its own line for “2 or more players”, always there so nothing moves. */
function ThrowHead({ c }: { c: Ctx }) {
  return (
    <div className="nm-th">
      <span className="nm-caps">Who throws first</span>
      <span className={`nm-th-note ${n(c) < 2 ? 'shown' : ''}`}>With 2 or more players</span>
    </div>
  );
}

/** Who throws first as a SegmentedControl, the picked one's sentence below (one line, always there). */
function ThrowSeg({ c }: { c: Ctx }) {
  const t = THROW_FIRST.find(o => o.value === c.bullOff)!;
  return (
    <div className={`nm-tseg ${n(c) < 2 ? 'off' : ''}`}>
      <SegmentedControl label="Who throws first" value={c.bullOff} options={THROW_FIRST.map(o => ({ value: o.value, label: o.label }))} onChange={c.setBullOff} />
      <p>{t.text}</p>
    </div>
  );
}

function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="nm-stepper">
      <button aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <span>{value}</span>
      <button aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

/** The game's options as label, sentence and control; X01's match mode keeps its First to in the same box, so Off does not shrink it. */
function optionList(c: Ctx): { key: string; label: string; info: string; control: ReactNode }[] {
  const defs = GAMES[c.game].options.filter(d => d.key && d.key !== 'bullOff' && (!d.when || d.when(c.options, Math.max(1, n(c))))) as OptionDef<any>[];
  const seg = (d: OptionDef<any>) => {
    const i = d.choices.findIndex(([v]) => v === c.options[d.key!]);
    return <SegmentedControl label={d.label} value={i} options={d.choices.map(([, l], k) => ({ value: k, label: l }))} onChange={k => c.setOption(d.key!, d.choices[k][0])} />;
  };
  const list = defs.map(d => ({ key: d.key!, label: d.label, info: d.info, control: seg(d) }));
  if (c.game === 'x01') {
    const mm = c.options.matchMode;
    list.push({
      key: 'matchMode', label: 'Match mode', info: 'Off: leg after leg until you end it. Legs or Sets: first to N wins.',
      control: (
        <div className="nm-mm">
          <SegmentedControl label="Match mode" value={mm.kind as string}
            options={[{ value: 'off', label: 'Off' }, { value: 'legs', label: 'Legs' }, { value: 'sets', label: 'Sets' }]}
            onChange={k => c.setOption('matchMode', k === 'off' ? { kind: 'off' } : k === 'legs' ? { kind: 'legs', firstTo: 3 } : { kind: 'sets', firstTo: 2, legsPerSet: 3 })} />
          <div className="nm-mm-row">
            {mm.kind === 'off'
              ? <span className="muted">After each leg you choose: next leg or end.</span>
              : <><span>First to <b>{mm.firstTo}</b> {mm.kind}</span><Stepper label={mm.kind} value={mm.firstTo} min={1} max={mm.kind === 'legs' ? 21 : 11} onChange={v => c.setOption('matchMode', { ...mm, firstTo: v })} /></>}
          </div>
        </div>
      ),
    });
  }
  return list;
}

const Btn = ({ children, primary, disabled, onClick, className = '' }: { children: ReactNode; primary?: boolean; disabled?: boolean; onClick?: () => void; className?: string }) =>
  <button className={`nm-btn ${primary ? 'primary' : ''} ${className}`} disabled={disabled} onClick={onClick}>{children}</button>;

const startText = (c: Ctx) => block(c) ?? `Start · ${GAMES[c.game].name}`;

function GameCard({ c }: { c: Ctx }) {
  const g = GAMES[c.game];
  return (
    <div className="nm-gamecard">
      <GameIcon game={c.game} className="nm-gamecard-ic" stroke={1.2} />
      <h2>{g.name}</h2>
      <p>{g.blurb}</p>
      <button className="nm-howto">How to play</button>
    </div>
  );
}

function Stack({ c, size }: { c: Ctx; size: number }) {
  return <span className="nm-stack">{c.roster.map(id => <span key={id} className="nm-stack-av"><Av id={id} size={size} /></span>)}</span>;
}

// ---------- N1: today's layout, fixed ----------

function N1({ c }: { c: Ctx }) {
  if (c.step === 'game') {
    return (
      <div className="nm n1 s-game"><Head c={c} />
        <div className="n1-games"><Groups c={c} cols onPick={g => { c.pick(g); c.go('players'); }} /></div>
      </div>
    );
  }
  if (c.step === 'players') {
    const b = block(c);
    return (
      <div className="nm n1 s-players"><Head c={c} />
        <div className="nm-body">
          <div className="n1-pick">
            <h2 className="nm-h2">Who's playing?</h2>
            <div className="n1-ptiles">{PLAYERS.map(p => <PlayerTile key={p.id} id={p.id} c={c} size={c.wide ? 84 : 44} />)}<Guest /></div>
          </div>
          <aside className="n1-side">
            {hasBullOff(c.game) && <><ThrowHead c={c} /><SlideCards c={c} /></>}
            <div className="n1-lineup">
              <span className="nm-caps">{n(c) ? `${n(c)} ${n(c) === 1 ? 'player' : 'players'}` : 'Lineup'}</span>
              <div className="n1-lineup-row">{n(c) ? <><Stack c={c} size={c.wide ? 56 : 34} /><span className="nm-names">{names(c)}</span></> : <span className="muted">Tap players to add them.</span>}</div>
            </div>
            <Btn primary disabled={!!b} onClick={() => c.go('options')}>{b ?? 'Next · Options'}</Btn>
          </aside>
        </div>
      </div>
    );
  }
  return (
    <div className="nm n1 s-options"><Head c={c} />
      <div className="nm-body">
        <aside className="n1-info">
          <GameCard c={c} />
          <div className="nm-who">
            <span className="nm-caps">{n(c)} {n(c) === 1 ? 'player' : 'players'}</span>
            <div className="nm-chips">{c.roster.map(id => <span key={id} className="nm-chip"><Av id={id} size={c.wide ? 48 : 28} />{byId(id).name.split(' ')[0]}</span>)}</div>
            {n(c) >= 2 && hasBullOff(c.game) && <span className="muted">Throws first: <b>{throwsFirst(c)}</b></span>}
          </div>
        </aside>
        <div className="n1-opts">
          {optionList(c).map(o => (
            <div key={o.key} className="nm-opt"><div className="nm-opt-l"><b>{o.label}</b><span>{o.info}</span></div>{o.control}</div>
          ))}
        </div>
      </div>
      <footer className="nm-foot">
        <Btn onClick={() => c.go('players')}>Back</Btn>
        <span className="nm-sum"><b>{names(c)}</b> · <b>{GAMES[c.game].name}</b> · {describe(c)}</span>
        <Btn primary disabled={!!block(c)}>{startText(c)}</Btn>
      </footer>
    </div>
  );
}

// ---------- N2: the match builds up in a rail ----------

function RailItem({ c, s, children }: { c: Ctx; s: Step; children: ReactNode }) {
  const i = ORDER.indexOf(s);
  const done = s === 'game' || (s === 'players' && !block(c)) || (s === 'options' && ORDER.indexOf(c.step) > 1);
  return (
    <button className={`n2-item ${c.step === s ? 'cur' : ''}`} aria-current={c.step === s ? 'step' : undefined} onClick={() => c.go(s)}>
      <span className="n2-item-h"><span className={`n ${done && c.step !== s ? 'done' : ''}`}>{done && c.step !== s ? Icon.check(c.wide ? 20 : 12) : i + 1}</span><span className="nm-caps">{LABEL[s]}</span></span>
      <span className="n2-item-b">{children}</span>
    </button>
  );
}

function N2({ c }: { c: Ctx }) {
  const g = GAMES[c.game];
  const b = block(c);
  const cta = c.step === 'game' ? <Btn primary onClick={() => c.go('players')}>Next · Players</Btn>
    : c.step === 'players' ? <Btn primary disabled={!!b} onClick={() => c.go('options')}>{b ?? 'Next · Options'}</Btn>
      : <Btn primary disabled={!!b}>{startText(c)}</Btn>;
  const rail = (
    <aside className="n2-rail">
      {c.wide && <h1>New match</h1>}
      <RailItem c={c} s="game">
        <span className="n2-game"><span className="nm-gi on"><GameIcon game={c.game} stroke={1.6} /></span><b>{g.name}</b></span>
        {c.wide && <span className="n2-blurb">{g.blurb}</span>}
        {c.wide && <span className="muted">{playersText(c.game)}</span>}
      </RailItem>
      <RailItem c={c} s="players">
        {n(c) ? <><Stack c={c} size={c.wide ? 52 : 22} />{c.wide && <span className="nm-names">{names(c)}</span>}</> : <span className="muted">{c.wide ? 'Nobody yet' : 'None'}</span>}
      </RailItem>
      <RailItem c={c} s="options">
        <span className="n2-desc">{describe(c)}</span>
        {c.wide && n(c) >= 2 && hasBullOff(c.game) && <span className="muted">Throws first: <b>{throwsFirst(c)}</b></span>}
      </RailItem>
      {c.wide && <div className="n2-cta">{cta}</div>}
    </aside>
  );
  const main = c.step === 'game'
    ? <div className="n2-games"><Groups c={c} blurb={false} onPick={c.pick} /></div>
    : c.step === 'players'
      ? <div className="n2-players">
        <div className="n2-cards">{PLAYERS.map(p => <PlayerTile key={p.id} id={p.id} c={c} size={c.wide ? 120 : 60} kind="card" />)}<Guest kind="card" /></div>
        {hasBullOff(c.game) && <div className="n2-throw"><ThrowHead c={c} /><ThrowSeg c={c} /></div>}
      </div>
      : <div className="n2-opts">
        {optionList(c).map(o => <div key={o.key} className="nm-orow"><div className="nm-opt-l"><b>{o.label}</b><span>{o.info}</span></div><div className="nm-orow-c">{o.control}</div></div>)}
      </div>;
  return (
    <div className={`nm n2 s-${c.step}`}>
      {!c.wide && <header className="nm-head"><button className="nm-back" aria-label="Back">{Icon.back(22)}</button><h1>New match</h1></header>}
      {rail}
      <main className="n2-main">{main}</main>
      {!c.wide && <footer className="nm-foot">{cta}</footer>}
    </div>
  );
}

// ---------- lineup: one slot per player the game takes ----------

/** n / max, and what a tap does now: swap in a 1-player game, free a slot when full. */
function LineupHead({ c }: { c: Ctx }) {
  const max = maxOf(c.game);
  const min = GAMES[c.game].minPlayers;
  const hint = max === 1 ? 'Solo · tap another player to swap'
    : n(c) >= max ? 'Full · tap a slot to free it'
      : n(c) < min ? `${min - n(c)} more needed` : `Up to ${max - n(c)} more`;
  return (
    <div className="n3-lineup-h">
      <span className="nm-caps">Lineup</span>
      <b>{n(c)} / {max}</b>
      <span className={`nm-hint ${n(c) < min ? 'need' : ''}`}>{hint}</span>
    </div>
  );
}

/**
 * As many slots as the game takes (Free throw 1, Hare and Hounds 2, X01 8), each a fixed size from the left. Empty
 * slots the game still needs are dashed orange; a filled slot takes its player out on a tap.
 */
function Slots({ c, size, kind = 'row' }: { c: Ctx; size: number; kind?: 'row' | 'grid' }) {
  const max = maxOf(c.game);
  const min = GAMES[c.game].minPlayers;
  return (
    <div className={`nm-slots ${kind}`} style={{ '--slot': `${size}px` } as CSSProperties}>
      {Array.from({ length: max }, (_, i) => {
        const id = c.roster[i];
        return (
          <button key={id ?? `e${i}`} className={`n3-slot ${id ? 'full' : i < min ? 'need' : ''}`} disabled={!id} onClick={() => id && c.toggle(id)} aria-label={id ? `Take ${byId(id).name} out` : i < min ? 'Needed' : 'Empty'}>
            {id ? <><Av id={id} size={size} /><span className="nm-slot-n">{byId(id).name.split(' ')[0]}</span></>
              : <><span className="n3-empty" /><span className="nm-slot-n">{i < min ? 'Needed' : ''}</span></>}
          </button>
        );
      })}
    </div>
  );
}

function GamePills({ c }: { c: Ctx }) {
  return <>{GAME_GROUPS.map(({ group, title, ids }) => (
    <section key={group} className={`nm-grp g-${group}`}>
      <h3 className="nm-caps">{title}</h3>
      <div className="n3-pills">{ids.map(id => (
        <button key={id} className={`n3-pill ${id === c.game ? 'on' : ''}`} aria-pressed={id === c.game} onClick={() => c.pick(id)}>
          <GameIcon game={id} stroke={1.8} /><span>{GAMES[id].name}</span>
        </button>
      ))}</div>
    </section>
  ))}</>;
}

const groupTitle = (g: GameId) => GAME_GROUPS.find(x => x.ids.includes(g))!.title;

/** N1's options: two columns of label, sentence and SegmentedControl; `aside` is the column on the left. */
function OptionsN1({ c, aside, foot = true }: { c: Ctx; aside: ReactNode; foot?: boolean }) {
  return (
    <>
      <div className="nm-body">
        <aside className="n1-info">{aside}</aside>
        <div className="n1-opts">
          {optionList(c).map(o => <div key={o.key} className="nm-opt"><div className="nm-opt-l"><b>{o.label}</b><span>{o.info}</span></div>{o.control}</div>)}
        </div>
      </div>
      {foot && (
        <footer className="nm-foot">
          <Btn onClick={() => c.go('players')}>Back</Btn>
          <span className="nm-sum"><b>{names(c)}</b> · <b>{GAMES[c.game].name}</b> · {describe(c)}</span>
          <Btn primary disabled={!!block(c)}>{startText(c)}</Btn>
        </footer>
      )}
    </>
  );
}

const People = ({ c, size, className = 'n3-people' }: { c: Ctx; size: number; className?: string }) => (
  <div className={className}>{PLAYERS.map(p => <PlayerTile key={p.id} id={p.id} c={c} size={size} kind="card" />)}<Guest kind="card" /></div>
);

function Preview({ c, next = true }: { c: Ctx; next?: boolean }) {
  const g = GAMES[c.game];
  return (
    <article className="n3-preview" key={c.game}>
      <div className="n3-pv-top">
        <span className="n3-pv-ic"><GameIcon game={c.game} stroke={1.5} /></span>
        <div><h2>{g.name}</h2><div className="n3-facts"><span>{playersText(c.game)}</span><span>{groupTitle(c.game)}</span></div></div>
      </div>
      <p className="n3-blurb">{g.blurb}</p>
      {c.wide && <dl className="n3-how"><dt>Goal</dt><dd>{g.howTo.goal}</dd><dt>Win</dt><dd>{g.howTo.win}</dd></dl>}
      <div className="n3-pv-foot"><button className="nm-howto">How to play</button>{next && <Btn primary onClick={() => c.go('players')}>Next · Players</Btn>}</div>
    </article>
  );
}

// ---------- M1: N3 Game and Players, N1 Options, with the lineup fixes ----------

function M1({ c }: { c: Ctx }) {
  if (c.step === 'game') {
    return <div className="nm n3 m1 s-game"><Head c={c} /><div className="nm-body"><div className="n3-list"><GamePills c={c} /></div><Preview c={c} /></div></div>;
  }
  // Picked 2026-12-03: Players from M2.
  if (c.step === 'players') return <M2 c={c} />;
  // Picked 2026-12-03: N1's options with M2's lineup under the game card.
  return <div className="nm n1 m1 s-options"><Head c={c} /><OptionsN1 c={c} aside={<><GameCard c={c} /><div className="m2-lineup"><LineupHead c={c} /><Slots c={c} size={c.wide ? 64 : 32} kind="grid" /></div></>} /></div>;
}

// ---------- M2: the game on top, the lineup beside the players ----------

function M2({ c }: { c: Ctx }) {
  const g = GAMES[c.game];
  const b = block(c);
  if (c.step === 'game') {
    return (
      <div className="nm m2 s-game"><Head c={c} />
        <article className="m2-hero" key={c.game}>
          <span className="n3-pv-ic"><GameIcon game={c.game} stroke={1.5} /></span>
          <div className="m2-hero-t">
            <div className="m2-hero-name"><h2>{g.name}</h2><div className="n3-facts"><span>{playersText(c.game)}</span><span>{groupTitle(c.game)}</span></div></div>
            <p>{g.blurb}</p>
          </div>
          <div className="m2-hero-b"><button className="nm-howto">How to play</button><Btn primary onClick={() => c.go('players')}>Next · Players</Btn></div>
        </article>
        <div className="m2-pills"><GamePills c={c} /></div>
      </div>
    );
  }
  if (c.step === 'players') {
    return (
      <div className="nm m2 s-players"><Head c={c} />
        <div className="nm-body">
          <People c={c} size={c.wide ? 112 : 56} className="m2-people" />
          <aside className="m2-side">
            <div className="m2-lineup"><LineupHead c={c} /><Slots c={c} size={c.wide ? 72 : 36} kind="grid" /></div>
            {hasBullOff(c.game) && <div className="m2-throw"><ThrowHead c={c} /><SlideCards c={c} /></div>}
            <Btn primary disabled={!!b} onClick={() => c.go('options')}>{b ?? 'Next · Options'}</Btn>
          </aside>
        </div>
      </div>
    );
  }
  return (
    <div className="nm n1 m2 s-options"><Head c={c} />
      <OptionsN1 c={c} aside={<>
        <div className="m2-game-mini"><span className="n3-pv-ic"><GameIcon game={c.game} stroke={1.5} /></span><div><h2>{g.name}</h2><span>{g.blurb}</span></div></div>
        <div className="m2-lineup"><LineupHead c={c} /><Slots c={c} size={c.wide ? 64 : 32} kind="grid" /></div>
      </>} />
    </div>
  );
}

// ---------- M3: one dock at the bottom: game, lineup, the next button ----------

function Dock({ c }: { c: Ctx }) {
  const b = block(c);
  const btn = c.step === 'game' ? <Btn primary onClick={() => c.go('players')}>Next · Players</Btn>
    : c.step === 'players' ? <Btn primary disabled={!!b} onClick={() => c.go('options')}>{b ?? 'Next · Options'}</Btn>
      : <Btn primary disabled={!!b}>{startText(c)}</Btn>;
  return (
    <footer className="m3-dock">
      <button className="m3-dock-game" onClick={() => c.go('game')}>
        <span className="nm-gi on"><GameIcon game={c.game} stroke={1.6} /></span>
        <span className="m3-dock-t"><b>{GAMES[c.game].name}</b>{c.wide && <span>{c.step === 'options' ? describe(c) : playersText(c.game)}</span>}</span>
      </button>
      <div className="m3-dock-line">
        {c.step === 'players' ? <Slots c={c} size={c.wide ? 72 : 30} />
          : n(c) ? <button className="m3-dock-who" onClick={() => c.go('players')}><Stack c={c} size={c.wide ? 56 : 28} />{c.wide && <span className="nm-names">{names(c)}</span>}</button>
            : <span className="muted">{c.wide ? 'Players come next' : ''}</span>}
      </div>
      {btn}
    </footer>
  );
}

function M3({ c }: { c: Ctx }) {
  const body = c.step === 'game'
    ? <div className="nm-body"><div className="n3-list"><GamePills c={c} /></div><Preview c={c} next={false} /></div>
    : c.step === 'players'
      ? <>
        <div className="m3-ph"><h2 className="nm-h2">Who's playing?</h2><LineupHead c={c} /></div>
        <People c={c} size={c.wide ? 120 : 56} className="m3-people" />
        {hasBullOff(c.game) && <div className="m3-throw"><ThrowHead c={c} /><SlideCards c={c} dir={c.wide ? 'x' : 'y'} /></div>}
      </>
      : <OptionsN1 c={c} foot={false} aside={<GameCard c={c} />} />;
  return <div className={`nm n3 n1 m3 s-${c.step}`}><Head c={c} />{body}<Dock c={c} /></div>;
}

// ---------- N3: pick with a preview, lineup on top ----------

function N3({ c }: { c: Ctx }) {
  const g = GAMES[c.game];
  if (c.step === 'game') {
    const pill = (id: GameId) => (
      <button key={id} className={`n3-pill ${id === c.game ? 'on' : ''}`} aria-pressed={id === c.game} onClick={() => c.pick(id)}>
        <GameIcon game={id} stroke={1.8} /><span>{GAMES[id].name}</span>
      </button>
    );
    return (
      <div className="nm n3 s-game"><Head c={c} />
        <div className="nm-body">
          <div className="n3-list">
            {GAME_GROUPS.map(({ group, title, ids }) => <section key={group} className="nm-grp"><h3 className="nm-caps">{title}</h3><div className="n3-pills">{ids.map(pill)}</div></section>)}
          </div>
          <article className="n3-preview" key={c.game}>
            <div className="n3-pv-top">
              <span className="n3-pv-ic"><GameIcon game={c.game} stroke={1.5} /></span>
              <div><h2>{g.name}</h2><div className="n3-facts"><span>{playersText(c.game)}</span><span>{GAME_GROUPS.find(x => x.ids.includes(c.game))!.title}</span></div></div>
            </div>
            <p className="n3-blurb">{g.blurb}</p>
            {c.wide && <dl className="n3-how"><dt>Goal</dt><dd>{g.howTo.goal}</dd><dt>Win</dt><dd>{g.howTo.win}</dd></dl>}
            <div className="n3-pv-foot"><button className="nm-howto">How to play</button><Btn primary onClick={() => c.go('players')}>Next · Players</Btn></div>
          </article>
        </div>
      </div>
    );
  }
  if (c.step === 'players') {
    const b = block(c);
    return (
      <div className="nm n3 s-players"><Head c={c} />
        <div className="n3-lineup">
          <LineupHead c={c} />
          <Slots c={c} size={c.wide ? 104 : 40} />
        </div>
        <div className="n3-people">{PLAYERS.map(p => <PlayerTile key={p.id} id={p.id} c={c} size={c.wide ? 112 : 56} kind="card" />)}<Guest kind="card" /></div>
        <div className="n3-bottom">
          {hasBullOff(c.game) && <div className="n3-throw"><ThrowHead c={c} /><SlideCards c={c} dir={c.wide ? 'x' : 'y'} /></div>}
          <Btn primary disabled={!!b} onClick={() => c.go('options')}>{b ?? 'Next · Options'}</Btn>
        </div>
      </div>
    );
  }
  return (
    <div className="nm n3 s-options"><Head c={c} />
      <div className="n3-opts">
        <div className="n3-banner">
          <span className="n3-pv-ic"><GameIcon game={c.game} stroke={1.5} /></span>
          <div className="n3-banner-t"><h2>{g.name}</h2><span>{g.blurb}</span></div>
          <Stack c={c} size={c.wide ? 64 : 30} />
        </div>
        {optionList(c).map(o => <div key={o.key} className="nm-orow"><div className="nm-opt-l"><b>{o.label}</b><span>{o.info}</span></div><div className="nm-orow-c">{o.control}</div></div>)}
      </div>
      <footer className="nm-foot">
        <Btn onClick={() => c.go('players')}>Back</Btn>
        <span className="nm-sum">{describe(c)}{n(c) >= 2 && hasBullOff(c.game) ? ` · ${throwsFirst(c)} throws first` : ''}</span>
        <Btn primary disabled={!!block(c)}>{startText(c)}</Btn>
      </footer>
    </div>
  );
}

// ---------- the page ----------

/** A fixed-size screen, scaled down to the page's width. */
export function Frame({ w, h, kind, children }: { w: number; h: number; kind: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(1);
  useLayoutEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setS(Math.min(1, el.clientWidth / w)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div ref={box} className="nm-box" style={{ maxWidth: w, height: h * s }}>
      <div className={`nm-frame nm-${kind}`} style={{ width: w, height: h, transform: `scale(${s})` }}>{children}</div>
    </div>
  );
}

type Variant = 'M1' | 'M2' | 'M3' | 'N1' | 'N2' | 'N3';
const VARIANTS: { value: Variant; label: string; note: string }[] = [
  { value: 'M1', label: 'M1 · Picked', note: 'M1 · Wybrane 2026-12-03: Game z M1, Players z M2, Options z M1 ze składem z M2. Twój wybór z rundy 1: Game i Players z N3, Options z N1, z poprawkami. Skład ma tyle miejsc, ilu graczy bierze gra (Free throw 1, Hare and Hounds 2, X01 8), a miejsca, których gra jeszcze potrzebuje, są pomarańczowe z podpisem „Needed”. W grze dla 1 osoby stuknięcie innego gracza go podmienia; gdy skład jest pełny, reszta przygasa i nie da się jej dodać, a nad składem stoi „Full · tap a slot to free it”. Zmiana gry na mniejszą zostawia pierwszych wybranych.' },
  { value: 'M2', label: 'M2 · Hero + side lineup', note: 'M2 · Wybrana gra jako szeroki baner u góry (nazwa, liczba graczy, opis, How to play, Next), pod nim wszystkie gry jako pigułki w trzech kolumnach grup. Gracze: duże awatary z lewej, z prawej kolumna ze składem (miejsca w siatce po 4), „Who throws first” jako karty w pionie i Next. Options jak N1, a w lewej kolumnie mała karta gry i ten sam skład co na Players.' },
  { value: 'M3', label: 'M3 · Dock', note: 'M3 · Na dole wszystkich kroków ten sam dok: gra (stuknięcie wraca do Game), skład i główny przycisk zawsze w tym samym miejscu. Game jak N3, ale Next jest w doku. Na Players skład żyje w doku jako miejsca, więc nad nim jest więcej miejsca na duże awatary, a „Who throws first” to trzy karty w poziomie nad dokiem. Options jak N1, z kartą gry po lewej i Start w doku.' },
  { value: 'N1', label: 'N1 · Today, fixed', note: 'N1 · Dzisiejszy układ z poprawkami. Kafel gry z ikoną w kwadracie po lewej i większym tekstem, gracze 3 w rzędzie z dużym awatarem, prawa kolumna szersza. „Who throws first” jako karty z przesuwanym podświetleniem, zawsze z opisem; poniżej 2 graczy tylko przygasają, a nad nimi stoi jedna linia „With 2 or more players”. Skład to rząd awatarów i imiona w jednej linii, więc kolumna nie skacze. Opcje to SegmentedControl ze ślizgającym wyborem; Match mode trzyma „First to” w tym samym pudełku.' },
  { value: 'N2', label: 'N2 · Rail', note: 'N2 · Z lewej szyna, w której mecz się składa: gra (z opisem), gracze (awatary), opcje (opis i kto zaczyna). Każdy punkt szyny to krok, więc osobnych kroków w nagłówku nie ma, a główny przycisk zawsze jest w tym samym miejscu. Stuknięcie gry tylko ją wybiera (opis widać w szynie), dalej idzie przyciskiem. Gracze jako duże karty z awatarem, „Who throws first” jako SegmentedControl z opisem pod spodem. Opcje jako wiersze: opis z lewej, przełącznik z prawej. Na telefonie szyna to trzy kafelki pod nagłówkiem.' },
  { value: 'N3', label: 'N3 · Preview + lineup', note: 'N3 · Gry jako pigułki w grupach, a z prawej duży podgląd wybranej gry (gracze, grupa, cel i warunek wygranej) i Next. Gracze: u góry pasek składu z miejscami (wybrany awatar wskakuje na miejsce, stuknięcie zdejmuje), pod nim wszyscy jako duże awatary, na dole „Who throws first” jako trzy karty w poziomie z przesuwanym podświetleniem i Next. Opcje w jednej kolumnie na środku pod banerem gry.' },
];
const SCREENS = ORDER.map(s => ({ value: s, label: LABEL[s] }));
type Width = 'tv' | 'phone';
const PICKED = [0, 1, 2, 4, 8].map(k => ({ value: k, label: `${k} picked` }));

export function NewMatchProto() {
  const q = new URLSearchParams(location.search);
  const [variant, setVariant] = useState<Variant>((q.get('v') as Variant) || 'M1');
  const [step, setStep] = useState<Step>((q.get('s') as Step) || 'game');
  const [width, setWidth] = useState<Width>((q.get('w') as Width) || 'tv');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [game, setGame] = useState<GameId>('x01');
  const [roster, setRoster] = useState<number[]>([1, 2]);
  const [bullOff, setBullOff] = useState<BullOff>('off');
  const [opts, setOpts] = useState<Partial<Record<GameId, Record<string, unknown>>>>({});
  const sync = (v: Variant, s: Step, w: Width) => history.replaceState(null, '', `?prototype=newmatch&v=${v}&s=${s}&w=${w}`);
  const go = (s: Step) => { setStep(s); sync(variant, s, width); };
  const c: Ctx = {
    wide: width === 'tv', step, go, game, roster,
    // A game for fewer players keeps the first ones picked.
    pick: g => { setGame(g); setRoster(r => r.slice(0, maxOf(g))); },
    toggle: id => setRoster(r => (r.includes(id) ? r.filter(x => x !== id) : maxOf(game) === 1 ? [id] : r.length >= maxOf(game) ? r : [...r, id])),
    bullOff, setBullOff,
    options: { ...GAMES[game].defaults, ...opts[game] },
    setOption: (k, v) => setOpts(o => ({ ...o, [game]: GAMES[game].normalizeOptions({ ...GAMES[game].defaults, ...o[game], [k]: v }) })),
  };
  const V = { M1, M2, M3, N1, N2, N3 }[variant];
  return (
    <div className="sp-page nm-page">
      <div className="sp-bar">
        <b>Prototype · New match · round 2 (M1–M3) · round 1 (N1–N3)</b>
        <SegmentedControl label="Variant" value={variant} options={VARIANTS} onChange={v => { setVariant(v); sync(v, step, width); }} />
        <SegmentedControl label="Step" value={step} options={SCREENS} onChange={go} />
        <SegmentedControl label="Width" value={width} options={[{ value: 'tv' as const, label: 'TV' }, { value: 'phone' as const, label: 'Phone' }]} onChange={w => { setWidth(w); sync(variant, step, w); }} />
        <SegmentedControl label="Picked" value={PICKED.some(p => p.value === roster.length) ? roster.length : -1} options={PICKED} onChange={k => setRoster(PLAYERS.slice(0, Math.min(k, maxOf(game))).map(p => p.id))} />
        <SegmentedControl label="Theme" value={theme} options={[{ value: 'dark' as const, label: 'Dark' }, { value: 'light' as const, label: 'Light' }]} onChange={t => { document.documentElement.dataset.theme = t; setTheme(t); }} />
        <p>{VARIANTS.find(x => x.value === variant)!.note}</p>
      </div>
      <Frame kind={width} w={width === 'tv' ? 1920 : 390} h={width === 'tv' ? 1080 : 844}>
        <V c={c} />
      </Frame>
    </div>
  );
}
