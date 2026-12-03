// PROTOTYPE, throwaway: the main screen (the lobby on the TV, the home of the phone pilot) in three layouts (H1–H3), on
// the TV (1920×1080 in px, as the New match prototype) and on the phone. Open `components.html?prototype=home`.
// Data is made up; nothing opens. Built on the decisions so far: Players and Stats are one "Players" page, avatars in
// player colours, "This month" tiles from the stats prototype, records of the minigames stay on the main screen.
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { GameId } from '../../../../games/index.ts';
import { SegmentedControl } from '../../components/controls.tsx';
import { GameIcon } from '../../components/GameIcon.tsx';
import { Icon } from '../../components/primitives.tsx';
import { Avatar } from './AvatarProto.tsx';
import { specOf } from './AvatarsInApp.tsx';
import './newmatch-proto.css';
import './home-proto.css';

/** A fixed-size screen, scaled down to the page's width. */
function Frame({ w, h, kind, children }: { w: number; h: number; kind: string; children: ReactNode }) {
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

// ---------- made-up data ----------

const ROSTER = ['Ania', 'Kuba', 'Ola', 'Bartek', 'Zosia', 'Tomek', 'Ewa', 'Paweł', 'Natalia', 'Marta', 'Igor', 'Lena'];
const LAST = {
  game: 'x01' as GameId, title: '501 · Double out · First to 2 legs', ago: '12 min ago',
  rows: [{ name: 'Ania', score: 2, stat: 'avg 54.3', win: true }, { name: 'Bartek', score: 0, stat: 'avg 48.1', win: false }],
};
interface Rec { game: GameId; title: string; sub: string; value: string; unit: string; who: string; chase: [string, string][] }
const RECORDS: Rec[] = [
  { game: 'atc', title: 'ATC', sub: 'Any · No skips · 1–20', value: '34', unit: 'darts', who: 'Ewa', chase: [['Kuba', '36'], ['Ola', '41']] },
  { game: 'atc', title: 'ATC', sub: 'Any · Skips · 1–20', value: '21', unit: 'darts', who: 'Ania', chase: [['Tomek', '24']] },
  { game: '121', title: '121', sub: 'Solo · 9 darts', value: '140', unit: 'target', who: 'Kuba', chase: [['Ania', '133'], ['Ewa', '127']] },
  { game: 'catch40', title: 'Catch 40', sub: 'Solo', value: '286', unit: 'pts', who: 'Ola', chase: [['Zosia', '241'], ['Bartek', '230']] },
  { game: 'shanghai', title: 'Shanghai', sub: 'Solo · 1–7', value: '312', unit: 'pts', who: 'Tomek', chase: [] },
  { game: 'bobs27', title: "Bob's 27", sub: 'Solo', value: '412', unit: 'pts', who: 'Zosia', chase: [['Kuba', '388']] },
  { game: 'fullboard', title: 'Full Board', sub: 'Solo', value: '58', unit: 'darts', who: 'Bartek', chase: [['Ewa', '63'], ['Ania', '70']] },
  { game: 'randomco', title: 'Random Checkouts', sub: '5 checkouts', value: '4', unit: 'of 5', who: 'Ewa & Tomek', chase: [['Ola', '3']] },
];
const MONTH = [
  { label: 'Form of the month', who: 'Ola', value: '▲ 6.2', good: true },
  { label: 'Newest record', who: 'Kuba', value: '177', good: false },
  { label: 'Most matches', who: 'Bartek', value: '19', good: false },
  { label: 'Hot streak', who: 'Ania', value: '4 wins', good: false },
];

type State = 'played' | 'fresh';
interface Ctx { wide: boolean; state: State; spot: number; setSpot: (i: number) => void }

// ---------- parts ----------

const Av = ({ name, size }: { name: string; size: number }) => <Avatar a={specOf(name)} name={name} size={size} />;
const first = (name: string) => name.split(' ')[0];

function Stack({ names, size, max = 5 }: { names: string[]; size: number; max?: number }) {
  return (
    <span className="hm-stack" style={{ '--sz': `${size}px` } as CSSProperties}>
      {names.slice(0, max).map(n => <Av key={n} name={n} size={size} />)}
      {names.length > max && <span className="hm-more">+{names.length - max}</span>}
    </span>
  );
}

function Top({ c, nav = false }: { c: Ctx; nav?: boolean }) {
  const s = c.wide ? 28 : 20;
  return (
    <header className="hm-top">
      <b className="hm-logo"><i />ITDarts</b>
      {nav && <nav className="hm-nav"><button>{Icon.stats(s)}Players</button><button>{Icon.sliders(s)}Effects</button></nav>}
      <button className="hm-pill"><i />Board ready{Icon.board(s)}</button>
      <button className="hm-icon" aria-label="Menu">{Icon.menu(s)}</button>
    </header>
  );
}

const Kicker = ({ c }: { c: Ctx }) => <span className="hm-caps">{c.state === 'played' ? 'Ready for the next one' : 'No match yet'}</span>;

const NewMatch = ({ c, className = '' }: { c: Ctx; className?: string }) => (
  <button className={`hm-new ${className}`}>{Icon.plus(c.wide ? 48 : 26)}<span>New match</span></button>
);

function Rematch({ c, className = '' }: { c: Ctx; className?: string }) {
  if (c.state === 'fresh') return null;
  return (
    <button className={`hm-rematch ${className}`}>
      <Stack names={LAST.rows.map(r => r.name)} size={c.wide ? 64 : 36} />
      <span className="hm-t"><b>Rematch</b><small>501 · {LAST.rows.map(r => r.name).join(' vs ')}</small></span>
      {Icon.restart(c.wide ? 36 : 22)}
    </button>
  );
}

function LastMatch({ c, className = '' }: { c: Ctx; className?: string }) {
  if (c.state === 'fresh') {
    return <section className={`hm-card hm-last empty ${className}`}><span className="hm-caps">Last match</span><p>The first match shows up here, with its winner and averages.</p></section>;
  }
  return (
    <section className={`hm-card hm-last ${className}`}>
      <div className="hm-card-h"><span className="hm-caps">Last match</span><span className="hm-muted">{LAST.ago}</span></div>
      <div className="hm-last-g"><span className="hm-gi"><GameIcon game={LAST.game} stroke={1.6} /></span>{LAST.title}</div>
      {LAST.rows.map(r => (
        <div key={r.name} className={`hm-last-r ${r.win ? 'win' : ''}`}>
          <Av name={r.name} size={c.wide ? 64 : 36} /><span className="hm-t"><b>{r.name}</b><small>{r.stat}</small></span><span className="hm-score">{r.score}</span>
        </div>
      ))}
    </section>
  );
}

function RecTile({ r, c }: { r: Rec; c: Ctx }) {
  return (
    <button className="hm-rec">
      <span className="hm-rec-g"><GameIcon game={r.game} stroke={1.6} /><b>{r.title}</b></span>
      <span className="hm-rec-sub">{r.sub}</span>
      <span className="hm-rec-v"><b>{r.value}</b><small>{r.unit}</small></span>
      <span className="hm-rec-who"><Av name={first(r.who)} size={c.wide ? 44 : 24} /><b>{r.who}</b></span>
      {c.wide && (
        <span className="hm-chase">
          {r.chase.length === 0 && <span className="none">Nobody close yet</span>}
          {r.chase.map(([who, v], i) => <span key={who}><i className={i ? 'bronze' : ''}>{i + 2}</i><span>{who}</span><b>{v}</b></span>)}
        </span>
      )}
    </button>
  );
}

const Dots = ({ n, at = 0 }: { n: number; at?: number }) => <span className="hm-dots">{Array.from({ length: n }, (_, i) => <i key={i} className={i === at ? 'on' : ''} />)}</span>;

function Month({ c, className = '' }: { c: Ctx; className?: string }) {
  return (
    <section className={`hm-month ${className}`}>
      {MONTH.map(m => (
        <div key={m.label} className="hm-spot">
          <Av name={m.who} size={c.wide ? 72 : 36} />
          <span className="hm-t"><span className="hm-caps">{m.label}</span><b>{m.who}</b></span>
          <span className={`hm-spot-v ${m.good ? 'good' : ''}`}>{m.value}</span>
        </div>
      ))}
    </section>
  );
}

function PlayersTile({ c, className = '' }: { c: Ctx; className?: string }) {
  return (
    <button className={`hm-card hm-players ${className}`}>
      <span className="hm-card-h"><span className="hm-caps">Players</span>{Icon.right(c.wide ? 32 : 20)}</span>
      <Stack names={ROSTER} size={c.wide ? 64 : 36} max={c.wide ? 4 : 4} />
      <small className="hm-muted">{ROSTER.length} players · stats, records, avatars</small>
    </button>
  );
}

function EffectsTile({ c, className = '' }: { c: Ctx; className?: string }) {
  return (
    <button className={`hm-card hm-effects ${className}`}>
      <span className="hm-card-h"><span className="hm-caps">Effects</span>{Icon.right(c.wide ? 32 : 20)}</span>
      <span className="hm-fx">{([['Sounds', Icon.star], ['Caller', Icon.caller], ['LEDs', Icon.bulb]] as const).map(([l, ic]) => (
        <span key={l} title={`${l} on`}>{ic(c.wide ? 30 : 18)}</span>
      ))}</span>
      <small className="hm-muted">Sounds, caller and LEDs on</small>
    </button>
  );
}

/** One record at a time, big, with the podium; the dots page through them (the TV would rotate every 10 s). */
function Spotlight({ c, className = '' }: { c: Ctx; className?: string }) {
  const r = RECORDS[c.spot % RECORDS.length];
  const podium: [string, string][] = [[r.who, r.value], ...r.chase];
  return (
    <section className={`hm-card hm-spotlight ${className}`} key={c.spot}>
      <div className="hm-card-h"><span className="hm-caps">Office record</span><button className="hm-link">All records {Icon.right(c.wide ? 24 : 16)}</button></div>
      <div className="hm-sl-g"><span className="hm-gi"><GameIcon game={r.game} stroke={1.5} /></span><span className="hm-t"><b>{r.title}</b><small>{r.sub}</small></span><button className="hm-try">Beat it</button></div>
      <div className="hm-podium">
        {[1, 0, 2].map(i => podium[i] ? (
          <div key={i} className={`hm-pod p${i + 1}`}>
            <Av name={first(podium[i][0])} size={c.wide ? (i ? 64 : 84) : (i ? 36 : 48)} />
            <b>{first(podium[i][0])}</b>
            <span className="hm-pod-v">{podium[i][1]}{i === 0 && <small> {r.unit}</small>}</span>
            <span className="hm-step">{i + 1}</span>
          </div>
        ) : <div key={i} className={`hm-pod p${i + 1} none`}><span className="hm-step">{i + 1}</span></div>)}
      </div>
      <div className="hm-sl-foot">
        <span className="hm-dots">{RECORDS.map((_, i) => <button key={i} aria-label={`Record ${i + 1}`} className={i === c.spot ? 'on' : ''} onClick={() => c.setSpot(i)} />)}</span>
      </div>
    </section>
  );
}

// ---------- H1: today's split, every part redone ----------

function H1({ c }: { c: Ctx }) {
  const recs = c.wide ? RECORDS : RECORDS.slice(0, 6);
  return (
    <div className="hm h1">
      <Top c={c} />
      {c.wide ? (
        <div className="hm-body">
          <section className="h1-records">
            <div className="hm-sec-h"><span className="hm-caps">Office records</span><span className="hm-muted">Tap one to beat it</span></div>
            <div className="h1-grid">{recs.map(r => <RecTile key={r.sub + r.title} r={r} c={c} />)}</div>
            <div className="hm-sec-f"><Dots n={4} /><span className="hm-muted">ATC · 121 · Catch 40 · Shanghai</span><button className="hm-link">All records {Icon.right(24)}</button></div>
          </section>
          <aside className="h1-side">
            <Kicker c={c} />
            <h1 className="hm-h1">Game on?</h1>
            <NewMatch c={c} />
            <Rematch c={c} />
            <LastMatch c={c} />
            <div className="h1-tiles"><PlayersTile c={c} /><EffectsTile c={c} /></div>
          </aside>
        </div>
      ) : (
        <>
          <div className="hm-scroll">
            <div className="h1-tiles"><PlayersTile c={c} /><EffectsTile c={c} /></div>
            <LastMatch c={c} />
            <div className="hm-sec-h"><span className="hm-caps">Office records</span></div>
            <div className="h1-grid">{recs.map(r => <RecTile key={r.sub + r.title} r={r} c={c} />)}</div>
          </div>
          <footer className="hm-dock"><NewMatch c={c} /><Rematch c={c} /></footer>
        </>
      )}
    </div>
  );
}

// ---------- H2: the start on top, the month and records below ----------

function H2({ c }: { c: Ctx }) {
  return (
    <div className="hm h2">
      <Top c={c} nav={c.wide} />
      <div className={c.wide ? 'hm-body col' : 'hm-scroll'}>
        <div className="h2-hero">
          <div className="h2-start">
            <Kicker c={c} />
            <h1 className="hm-h1">Game on?</h1>
            <div className="h2-btns"><NewMatch c={c} /><Rematch c={c} /></div>
          </div>
          <LastMatch c={c} />
        </div>
        {!c.wide && <div className="h1-tiles"><PlayersTile c={c} /><EffectsTile c={c} /></div>}
        <div className="hm-sec-h"><span className="hm-caps">This month</span></div>
        <Month c={c} />
        <div className="hm-sec-h"><span className="hm-caps">Office records</span>{c.wide && <><Dots n={2} /><button className="hm-link">All records {Icon.right(24)}</button></>}</div>
        <div className="h2-strip">{RECORDS.slice(0, c.wide ? 4 : 8).map(r => <RecTile key={r.sub + r.title} r={r} c={c} />)}</div>
      </div>
    </div>
  );
}

// ---------- H3: tiles (bento), one record in the spotlight ----------

function H3({ c }: { c: Ctx }) {
  return (
    <div className="hm h3">
      <Top c={c} />
      <div className={c.wide ? 'hm-body' : 'hm-scroll'}>
        <div className="h3-grid">
          <div className="h3-new">
            <Kicker c={c} />
            <h1 className="hm-h1">Game on?</h1>
            <span className="h3-games">{(['x01', 'cricket', 'atc', 'killer', 'shanghai'] as GameId[]).map(g => <GameIcon key={g} game={g} stroke={1.5} />)}</span>
            <NewMatch c={c} className="on-accent" />
          </div>
          {c.state === 'played' ? <Rematch c={c} className="h3-rematch" /> : <EffectsTile c={c} className="h3-rematch" />}
          <LastMatch c={c} className="h3-last" />
          <PlayersTile c={c} className="h3-players" />
          <Spotlight c={c} className="h3-spot" />
          <Month c={c} className="h3-month" />
        </div>
      </div>
    </div>
  );
}

// ---------- the page ----------

type Variant = 'H1' | 'H2' | 'H3';
const VARIANTS: { value: Variant; label: string; note: string }[] = [
  { value: 'H1', label: 'H1 · Records + start column', note: 'H1 · Wybrane 2026-12-03. Dzisiejszy układ, przerobiony w duże części. Lewa strona to rekordy biura (strony 4×2, kropki, „All records”), kafel ma ikonę i nazwę gry, wartość, rekordzistę z awatarem i pościg. Prawa kolumna: „Game on?”, duży New match, Rematch z awatarami, karta ostatniego meczu z awatarami i średnimi, na dole kafle Players (jedno wejście zamiast Players i Stats) i Effects ze stanem Sounds, Caller i LEDs. Telefon: kafle Players i Effects, ostatni mecz, rekordy w 2 kolumnach, New match i Rematch przypięte na dole.' },
  { value: 'H2', label: 'H2 · Start on top', note: 'H2 · Start jest na górze: „Game on?” z New match i Rematch obok siebie, z prawej ostatni mecz. Pod spodem pas „This month” (forma miesiąca, najnowszy rekord, najwięcej meczów, seria wygranych), a na dole pas rekordów po 4 z kropkami. Players i Effects są przyciskami w nagłówku obok statusu tarczy. Telefon: wszystko w jednej kolumnie, rekordy przewijane w bok.' },
  { value: 'H3', label: 'H3 · Tiles + spotlight', note: 'H3 · Kafle różnej wielkości. U góry szeroki pomarańczowy pas z „Game on?” i New match. Obok Rematch, ostatni mecz i Players. Rekordy biura są jednym dużym kaflem z podium (1.–3. z awatarami) i „Beat it”; kropki przełączają rekord (TV przełączałby sam co 10 s), „All records” prowadzi do Players. Obok „This month”. Bez meczu w miejscu Rematch stoi kafel Effects. Kliknij kropki.' },
];
type Width = 'tv' | 'phone';

export function HomeProto() {
  const q = new URLSearchParams(location.search);
  const [variant, setVariant] = useState<Variant>((q.get('v') as Variant) || 'H1');
  const [width, setWidth] = useState<Width>((q.get('w') as Width) || 'tv');
  const [state, setState] = useState<State>('played');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [spot, setSpot] = useState(0);
  const sync = (v: Variant, w: Width) => history.replaceState(null, '', `?prototype=home&v=${v}&w=${w}`);
  const c: Ctx = { wide: width === 'tv', state, spot, setSpot };
  const V = { H1, H2, H3 }[variant];
  return (
    <div className="sp-page nm-page">
      <div className="sp-bar">
        <b>Prototype · Main screen</b>
        <SegmentedControl label="Variant" value={variant} options={VARIANTS} onChange={v => { setVariant(v); sync(v, width); }} />
        <SegmentedControl label="Width" value={width} options={[{ value: 'tv' as const, label: 'TV' }, { value: 'phone' as const, label: 'Phone' }]} onChange={w => { setWidth(w); sync(variant, w); }} />
        <SegmentedControl label="State" value={state} options={[{ value: 'played' as const, label: 'After a match' }, { value: 'fresh' as const, label: 'No match yet' }]} onChange={setState} />
        <SegmentedControl label="Theme" value={theme} options={[{ value: 'dark' as const, label: 'Dark' }, { value: 'light' as const, label: 'Light' }]} onChange={t => { document.documentElement.dataset.theme = t; setTheme(t); }} />
        <p>{VARIANTS.find(x => x.value === variant)!.note}</p>
      </div>
      <Frame kind={width} w={width === 'tv' ? 1920 : 390} h={width === 'tv' ? 1080 : 844}>
        <V c={c} />
      </Frame>
    </div>
  );
}
