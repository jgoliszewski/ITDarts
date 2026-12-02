// PROTOTYPE, throwaway, round 5: Players and Stats as one page (S3 cards), the profile (A) with Manage in a popup,
// Compare (V1 on a real scale) and the avatar configurator (K2). Open `components.html?prototype=stats`. Fake data; nothing is saved.
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { GameId } from '../../../../games/index.ts';
import { GAMES, GAME_IDS } from '../../../../games/index.ts';
import { SegmentedControl } from '../../components/controls.tsx';
import { GameIcon } from '../../components/GameIcon.tsx';
import { Dialog, Icon, Presence } from '../../components/primitives.tsx';
import { Stat, TrendChart } from '../../components/StatParts.tsx';
import type { AvatarSpec } from './AvatarProto.tsx';
import { Avatar, AvatarConfigurator, fig } from './AvatarProto.tsx';
import './stats-proto.css';

type Screen = 'home' | 'profile' | 'compare' | 'avatar';
type Width = 'laptop' | 'phone';

type P = {
  id: number; name: string; av: AvatarSpec; avg: number; prev: number; matches: number; last: string; trend: number[];
  first9: number; co: number; hv: number; hc: number; bl: number; bust: number; win: number; records: string[]; fav: GameId;
};
const PLAYERS: P[] = [
  { id: 1, name: 'Ania', av: { kind: 'figure', color: '#E0325F', fig: fig({ skin: '#EBC2A4', hair: 'long', hairColor: '#8a4b2a', top: 'vneck' }) }, avg: 58.2, prev: 55.8, matches: 14, last: 'Today', trend: [52.1, 55.4, 53.2, 57.8, 54.1, 59.9, 56.6, 60.3, 58.2, 61.0], first9: 61.7, co: 31, hv: 140, hc: 121, bl: 15, bust: 8, win: 64, records: ['Highest checkout · 121', 'Best leg 501 · 15 darts'], fav: 'x01' },
  { id: 2, name: 'Bartek', av: { kind: 'figure', color: '#16B2C9', fig: fig({ hair: 'quiff', hairColor: '#3a2a22', beard: 'short', top: 'hoodie' }) }, avg: 54.6, prev: 56.0, matches: 16, last: 'Today', trend: [57.0, 55.2, 56.8, 53.9, 55.0, 52.7, 54.9, 53.1, 54.6, 54.0], first9: 57.2, co: 27, hv: 177, hc: 96, bl: 17, bust: 11, win: 55, records: ['Highest visit · 177'], fav: 'cricket' },
  { id: 3, name: 'Ewa', av: { kind: 'initials', color: '#A78BFA' }, avg: 51.3, prev: 45.1, matches: 11, last: 'Yesterday', trend: [43.0, 44.8, 46.1, 47.0, 48.9, 49.5, 50.2, 52.8, 51.3, 54.0], first9: 53.0, co: 29, hv: 140, hc: 100, bl: 19, bust: 9, win: 48, records: [], fav: 'atc' },
  { id: 4, name: 'Kuba', av: { kind: 'icon', color: '#F5D63D', icon: 'crown' }, avg: 49.8, prev: 50.1, matches: 19, last: '28 Nov', trend: [50.2, 49.1, 51.0, 48.7, 50.4, 49.0, 49.8], first9: 51.4, co: 22, hv: 140, hc: 82, bl: 21, bust: 14, win: 41, records: ['ATC · 34 darts'], fav: '121' },
  { id: 5, name: 'Maksymilian', av: { kind: 'figure', color: '#3CCB7F', fig: fig({ skin: '#7B4D33', hair: 'afro', hairColor: '#1b1b1f', hat: 'headphones', top: 'jersey' }) }, avg: 46.2, prev: 44.9, matches: 6, last: '26 Nov', trend: [43.1, 45.0, 44.2, 46.8, 46.2], first9: 47.5, co: 19, hv: 121, hc: 64, bl: 24, bust: 16, win: 33, records: [], fav: 'killer' },
  { id: 6, name: 'Ola', av: { kind: 'figure', color: '#4F8CFF', fig: fig({ skin: '#F6DCC6', hair: 'bun', hairColor: '#e0c27a', glasses: 'round', top: 'collar', topColor: '#2B2B33' }) }, avg: 44.0, prev: 44.0, matches: 4, last: '20 Nov', trend: [44.5, 43.2, 44.0, 44.3], first9: 45.1, co: 18, hv: 100, hc: 56, bl: 26, bust: 13, win: 25, records: [], fav: 'x01' },
  { id: 7, name: 'Tomek', av: { kind: 'icon', color: '#FF7A59', icon: 'flame' }, avg: 41.5, prev: 43.2, matches: 7, last: '29 Nov', trend: [44.0, 43.1, 42.6, 41.9, 42.4, 40.8, 41.5], first9: 42.0, co: 16, hv: 100, hc: 40, bl: 27, bust: 18, win: 29, records: ['Killer · 9 wins'], fav: 'killer' },
];
const byId = (id: number) => PLAYERS.find(p => p.id === id)!;
/** Archived: hidden from the cards and New match, kept for the stats. */
const ARCHIVED: { name: string; av: AvatarSpec; last: string }[] = [
  { name: 'Piotr', av: { kind: 'initials', color: '#7DD3FC' }, last: 'Aug' },
  { name: 'Marta', av: { kind: 'icon', color: '#FDBA74', icon: 'star' }, last: 'Jun' },
];
const color = (p: P) => p.av.color;
const RECORDS = [
  { label: 'Highest visit', rows: [[2, '177'], [1, '140'], [3, '140']] },
  { label: 'Highest checkout', rows: [[1, '121'], [3, '100'], [2, '96']] },
  { label: 'Best leg · 501', rows: [[1, '15'], [2, '17'], [3, '19']] },
] as const;
/** This month's highlights; the server would pick them from the window. */
const SPOT = [
  { key: 'form', label: 'Form of the month', who: 3, value: '▲ 6.2', tone: 'good' },
  { key: 'record', label: 'Newest record', who: 2, value: '177', tone: '' },
  { key: 'most', label: 'Most matches', who: 4, value: '19', tone: '' },
  { key: 'streak', label: 'Hot streak', who: 1, value: '4', tone: '' },
] as const;
const DAY = 86_400_000;

const fmt = (n: number) => n.toFixed(1);
function delta(p: P) {
  const d = p.avg - p.prev;
  const tone = Math.abs(d) < 0.05 ? 'flat' : d > 0 ? 'good' : 'bad';
  return { tone, text: `${tone === 'flat' ? '=' : d > 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(1)}` } as const;
}
const Delta = ({ p }: { p: P }) => { const d = delta(p); return <span className={`delta ${d.tone}`}>{d.text}</span>; };
const Av = ({ p, size, ring = false }: { p: P; size: number; ring?: boolean }) => <Avatar a={p.av} name={p.name} size={size} ring={ring} />;

function Spark({ pts, color: c, w = 120, h = 32 }: { pts: number[]; color: string; w?: number; h?: number }) {
  const lo = Math.min(...pts), hi = Math.max(...pts), span = hi - lo || 1;
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * (w - 6) + 3, h - 3 - ((v - lo) / span) * (h - 6)]);
  const last = xy.at(-1)!;
  return (
    <svg className="sp-spark" width={w} height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      <polyline points={xy.map(q => q.join(',')).join(' ')} fill="none" stroke={c} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r="3.5" fill={c} />
    </svg>
  );
}

const Games = () => (
  <div className="sp-games">
    {GAME_IDS.map(g => <button key={g} className={`chip ${g === 'x01' ? 'on' : ''}`}><GameIcon game={g} size={16} className="chip-icon" />{GAMES[g].name}</button>)}
  </div>
);
const Windows = () => (
  <div className="seg sp-windows" role="group" aria-label="Window">
    {['30 days', '3 months', 'All time', 'Last 10 legs'].map((w, i) => <button key={w} aria-pressed={i === 0}>{w}</button>)}
  </div>
);
const Head = ({ title, right, onBack }: { title: string; right?: ReactNode; onBack?: () => void }) => (
  <header className="stats-head sp-head"><button className="icon-btn" aria-label="Back" onClick={onBack}>{Icon.back(22)}</button><h1>{title}</h1>{right}</header>
);
const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="section"><div className="caps">{title}</div>{children}</div>
);

/* ------------------------------------------------------------------ Stats (S3) */

function PlayerCard({ p, onOpen }: { p: P; onOpen?: () => void }) {
  return (
    <button className="a-card" style={{ '--c': color(p) } as CSSProperties} onClick={onOpen}>
      <div className="a-card-top"><Av p={p} size={72} />{p.records.length > 0 && <span className="a-badge">{Icon.star(14)} {p.records.length}</span>}</div>
      <b className="a-name">{p.name}</b>
      <div className="vrow"><span className="num a-avg">{fmt(p.avg)}</span><Delta p={p} /></div>
      <Spark pts={p.trend} color={color(p)} w={140} />
      <small>{p.matches} matches · {p.last}</small>
    </button>
  );
}

function Podium({ r }: { r: (typeof RECORDS)[number] }) {
  return (
    <div className="c-podium small">
      <span className="caps">{r.label}</span>
      <div className="c-steps">
        {[1, 0, 2].map(i => {
          const p = byId(r.rows[i][0]);
          return (
            <div key={i} className={`c-step s${i + 1}`}>
              <Av p={p} size={i === 0 ? 44 : 34} />
              <b>{p.name}</b>
              <div className="c-block"><span className="num">{r.rows[i][1]}</span><span>{i + 1}</span></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** The last card: + New player, like + Guest in New match; tapped, it becomes the name field. */
function NewPlayerCard() {
  const [on, setOn] = useState(false);
  const [name, setName] = useState('');
  if (!on) return <button className="a-card sp-new" onClick={() => setOn(true)}>{Icon.plus(28)}<b>New player</b></button>;
  return (
    <form className="a-card sp-new on" onSubmit={e => { e.preventDefault(); setOn(false); setName(''); }}>
      <b>New player</b>
      <input className="field" autoFocus value={name} maxLength={24} placeholder="Name" aria-label="New player name" onChange={e => setName(e.target.value)} />
      <div className="sp-new-btns"><button className="btn primary" disabled={!name.trim()}>Create</button><button type="button" className="btn" onClick={() => setOn(false)}>Cancel</button></div>
    </form>
  );
}

function StatsPage({ onOpen }: { onOpen?: (p: P) => void }) {
  const [archived, setArchived] = useState(false);
  return (
    <>
      <Head title="Players" right={<button className="btn primary">Compare</button>} />
      <Games />
      <div className="sp-s3">
        <div className="sp-col">
          <Section title="Players · average last 30 days">
            <div className="a-cards">{PLAYERS.map(p => <PlayerCard key={p.id} p={p} onOpen={() => onOpen?.(p)} />)}<NewPlayerCard /></div>
          </Section>
          <button className="btn ghost sp-arch-btn" aria-expanded={archived} onClick={() => setArchived(!archived)}>{archived ? 'Hide' : 'Show'} archived ({ARCHIVED.length})</button>
          <Collapse open={archived}>
            <div className="sp-archived">{ARCHIVED.map(a => (
              <button key={a.name} className="sp-arch"><Avatar a={a.av} name={a.name} size={40} /><span className="grow"><b>{a.name}</b><small>Archived · last played {a.last}</small></span></button>
            ))}</div>
          </Collapse>
        </div>
        <aside className="s3-side">
          <Section title="This month">
            <div className="s3-spots">
              {SPOT.map(s => { const p = byId(s.who); return (
                <div key={s.key} className="s3-spot" style={{ '--c': color(p) } as CSSProperties}>
                  <Av p={p} size={44} /><div className="grow"><span className="caps">{s.label}</span><b>{p.name}</b></div><span className={`num ${s.tone}`}>{s.value}</span>
                </div>
              ); })}
            </div>
          </Section>
          <Section title="Records · all time"><div className="s3-podiums">{RECORDS.map(r => <Podium key={r.label} r={r} />)}</div></Section>
        </aside>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ Profile (A) */

/** Height 0 to auto by grid rows: opens and closes in 200 ms, the content keeps its layout. */
function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  return <div className={`sp-collapse ${open ? 'on' : ''}`} inert={!open}><div>{children}</div></div>;
}

/** Everything the old Players screen did for one player. The Pilot only, like today's player commands. */
function ManagePanel({ p }: { p: P }) {
  const [name, setName] = useState(p.name);
  return (
    <div className="sp-manage">
      <form className="sp-rename" onSubmit={e => e.preventDefault()}>
        <input className="field" value={name} maxLength={24} aria-label={`New name for ${p.name}`} onChange={e => setName(e.target.value)} />
        <button className="btn" disabled={name.trim() === p.name}>Rename</button>
      </form>
      <div className="sp-manage-btns">
        <button className="btn">Merge…</button>
        <button className="btn">Archive</button>
        <button className="btn danger">Delete…</button>
      </div>
      <small className="muted">Archive hides {p.name} from lists and keeps the stats. Delete removes the name; matches stay as “Deleted player”.</small>
    </div>
  );
}

function Profile({ p, onBack, onAvatar }: { p: P; onBack?: () => void; onAvatar?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Head title="Player" onBack={onBack} />
      <section className="a-hero sp-hero" style={{ '--c': color(p) } as CSSProperties}>
        <button className="sp-av-edit" aria-label={`Change ${p.name}'s avatar`} onClick={onAvatar}><Av p={p} size={128} ring /><span className="sp-pen">✎</span></button>
        <div className="a-hero-id">
          <h2>{p.name}</h2>
          {p.records.length > 0 && <div className="chip-row">{p.records.map(r => <span key={r} className="a-pill">{Icon.star(14)} {r}</span>)}</div>}
          <small>{p.matches} matches in 30 days · last played {p.last.toLowerCase()} · plays {GAMES[p.fav].name} most</small>
        </div>
        <button className="btn ghost sp-manage-toggle" aria-haspopup="dialog" onClick={() => setOpen(true)}>Manage</button>
      </section>
      <Presence>{open && (
        <Dialog title={`Manage ${p.name}`} className="sp-manage-dialog" onClose={() => setOpen(false)} actions={<button className="btn primary" onClick={() => setOpen(false)}>Done</button>}>
          <ManagePanel p={p} />
        </Dialog>
      )}</Presence>
      <Games />
      <Windows />
      <div className="stat-grid main">
        <Stat main hl l="Average" v={fmt(p.avg)} delta={delta(p)} vs="vs previous 30 days" />
        <Stat main l="First 9" v={fmt(p.first9)} delta={{ text: '▲ 1.1', tone: 'good' }} vs="vs previous 30 days" />
        <Stat main l="Checkout %" v={`${p.co}%`} delta={{ text: '▼ 2 pp', tone: 'bad' }} vs="vs previous 30 days" />
      </div>
      <div className="section"><div className="caps">Average · match by match</div><TrendChart points={p.trend} avg={p.avg} dates={p.trend.map((_, i) => Date.now() - (p.trend.length - i) * 2 * DAY)} /></div>
      <div className="stat-grid">
        <Stat l="Highest visit" v={String(p.hv)} />
        <Stat l="Highest checkout" v={String(p.hc)} />
        <Stat l="Best leg" v={String(p.bl)} s="darts · 501" />
        <Stat l="Bust rate" v={`${p.bust}%`} />
        <Stat l="Winrate" v={`${p.win}%`} s={`${p.matches} matches`} />
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ Compare (V1, real scale) */

/**
 * Each bar is the value on its own scale, not against the better player: 31 % fills 31 % of the bar. Percentages and
 * averages run to 100, a visit to 180, a leg to 30 darts (fewer is better, so the shorter bar wins).
 */
type Metric = { l: string; f: (p: P) => number; unit: string; higher: boolean; max: number };
const GROUPS: { title: string; rows: Metric[] }[] = [
  { title: 'Scoring', rows: [
    { l: 'Average', f: p => p.avg, unit: '', higher: true, max: 100 },
    { l: 'First 9', f: p => p.first9, unit: '', higher: true, max: 100 },
    { l: 'Highest visit', f: p => p.hv, unit: '', higher: true, max: 180 },
  ] },
  { title: 'Finishing', rows: [
    { l: 'Checkout %', f: p => p.co, unit: '%', higher: true, max: 100 },
    { l: 'Best leg · darts', f: p => p.bl, unit: '', higher: false, max: 30 },
    { l: 'Bust rate', f: p => p.bust, unit: '%', higher: false, max: 100 },
  ] },
  { title: 'Results', rows: [{ l: 'Winrate', f: p => p.win, unit: '%', higher: true, max: 100 }] },
];
const show = (v: number, unit: string) => (Number.isInteger(v) ? String(v) : fmt(v)) + unit;
/** -1 when the first is better, 1 when the second, 0 for a tie. */
const better = (a: number, b: number, higher: boolean) => (a === b ? 0 : (a > b) === higher ? -1 : 1);
const fill = (v: number, max: number) => `${Math.min(100, (v / max) * 100)}%`;

function CompareRow({ m, a, b }: { m: Metric; a: P; b: P }) {
  const va = m.f(a), vb = m.f(b), w = better(va, vb, m.higher);
  return (
    <div className="a-row">
      <span className={`num ${w === -1 ? 'win' : ''}`}>{show(va, m.unit)}</span>
      <div className="a-bar l"><i style={{ width: fill(va, m.max), background: w === -1 ? color(a) : undefined }} /></div>
      <span className="a-label">{m.l}{!m.higher && <small><br />lower is better</small>}</span>
      <div className="a-bar"><i style={{ width: fill(vb, m.max), background: w === 1 ? color(b) : undefined }} /></div>
      <span className={`num ${w === 1 ? 'win' : ''}`}>{show(vb, m.unit)}</span>
    </div>
  );
}

function ComparePage() {
  const a = byId(1), b = byId(2);
  const wins = GROUPS.flatMap(g => g.rows).map(m => better(m.f(a), m.f(b), m.higher));
  return (
    <>
      <Head title="Compare" />
      <Games />
      <Windows />
      <div className="a-tape" style={{ '--a': color(a), '--b': color(b) } as CSSProperties}>
        <div className="a-tape-side"><Av p={a} size={96} ring /><b>{a.name}</b><button className="btn ghost">Change</button></div>
        <span className="a-vs">VS</span>
        <div className="a-tape-side"><Av p={b} size={96} ring /><b>{b.name}</b><button className="btn ghost">Change</button></div>
      </div>
      <div className="sp-score">
        <span style={{ color: color(a) }} className="num">{wins.filter(x => x === -1).length}</span>
        <span className="muted">better in</span>
        <span style={{ color: color(b) }} className="num">{wins.filter(x => x === 1).length}</span>
      </div>
      {GROUPS.map(g => <Section key={g.title} title={g.title}><div className="sp-rows">{g.rows.map(m => <CompareRow key={m.l} m={m} a={a} b={b} />)}</div></Section>)}
    </>
  );
}

/* ------------------------------------------------------------------ Avatar */

function AvatarPage({ p, onBack }: { p: P; onBack?: () => void }) {
  const context = (a: AvatarSpec) => {
    const q = { ...p, av: a };
    return (
      <div className="k2-ctx">
        <PlayerCard p={q} />
        <div className="k2-ctx-col">
          <div className="k2-rowlike"><Av p={q} size={40} /><b className="grow">{p.name}</b><span className="num">{fmt(p.avg)}</span></div>
          <div className="k2-mini-tape" style={{ '--a': a.color } as CSSProperties}><Av p={q} size={56} /><span className="a-vs">VS</span><Av p={byId(2)} size={56} /></div>
        </div>
      </div>
    );
  };
  return (
    <div className="e-phone">
      <header className="phone-header sp-phone-head">
        <button className="icon-btn" style={{ background: 'transparent' }} aria-label="Back" onClick={onBack}>{Icon.back(22)}</button>
        <h1>{p.name}'s avatar</h1>
      </header>
      <div className="phone-body">
        <AvatarConfigurator key={p.id} name={p.name} start={p.av} context={context} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ in the catalog's Stats tab */

const DECIDED: { value: Screen; label: string }[] = [{ value: 'home', label: 'Players' }, { value: 'profile', label: 'Profile' }, { value: 'compare', label: 'Compare' }, { value: 'avatar', label: 'Avatar' }];

/** The decided /stats, profile, Compare and avatar configurator, not built yet (docs/STATYSTYKI.md, Nowy wygląd). */
export function DecidedStats() {
  const [screen, setScreen] = useState<Screen>('home');
  const p = byId(1);
  return (
    <>
      <SegmentedControl label="Screen" value={screen} options={DECIDED} onChange={setScreen} />
      <div className="sp-frame sp-in-catalog">
        <div className="stats-page sp-stats" key={screen}>
          {screen === 'home' ? <StatsPage /> : screen === 'profile' ? <Profile p={p} /> : screen === 'compare' ? <ComparePage /> : <AvatarPage p={byId(3)} />}
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ the frame */

const VARIANTS: Record<Screen, { value: string; label: string; note: string }[]> = {
  home: [{ value: 'S3', label: 'S3', note: 'Runda 5: Players i Stats to jedna strona „Players” (dziś dwa przyciski w lobby i na telefonie). Karty S3 są listą graczy: stuknięcie otwiera profil, ostatnia karta „+ New player” zamienia się w pole z Create, pod kartami „Show archived”. Po prawej „This month” i podia. Kliknij kartę.' }],
  profile: [{ value: 'M3', label: 'M3', note: 'Profil A. „Manage” w rogu nagłówka gracza otwiera okno „Manage Ania”: zmiana imienia, Merge…, Archive, Delete… i „Done”. Delete i Merge otwierają dzisiejsze potwierdzenia. Konfigurator awatara otwiera tylko stuknięcie w awatar (ołówek). Manage widzi tylko Pilot, jak dziś.' }],
  compare: [{ value: 'V1', label: 'V1', note: 'Compare V1, paski w prawdziwej skali: 31% to 31% paska, średnia do 100, Tura do 180, leg do 30 lotek. Lepsza wartość w kolorze gracza, przy „mniej = lepiej” podpis.' }],
  avatar: [{ value: 'K2', label: 'K2', note: 'K2. Domyślnie każdy gracz ma inicjały (np. Ewa), ludzik i ikona to wybór. K2 z ludzikiem: głowa pośrodku między Flat a Big head. Części w trzech grupach: Hair (15 fryzur, 14 kolorów włosów, 8 odcieni skóry), Face (6 zarostów, 4 okulary), Outfit (7 nakryć głowy z chustą, 5 krojów góry, 11 kolorów góry). „Random” losuje postać. Tło: 18 kolorów.' }],
};
const SCREENS: { value: Screen; label: string }[] = [{ value: 'home', label: 'Players' }, { value: 'profile', label: 'Profile' }, { value: 'compare', label: 'Compare' }, { value: 'avatar', label: 'Avatar' }];

export function StatsProto() {
  const q = new URLSearchParams(location.search);
  const start = (q.get('s') as Screen) in VARIANTS ? (q.get('s') as Screen) : 'home';
  const [screen, setScreen] = useState<Screen>(start);
  const [picked, setPicked] = useState<Record<Screen, string>>({ home: 'S3', profile: 'M3', compare: 'V1', avatar: 'K2' });
  const [width, setWidth] = useState<Width>((q.get('w') as Width) || 'laptop');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [who, setWho] = useState(3); // Ewa never picked an avatar: initials, the default for everyone
  const v = picked[screen];
  const sync = (s: Screen, vv: string, w: Width) => history.replaceState(null, '', `?prototype=stats&s=${s}&v=${vv}&w=${w}`);
  const p = byId(who);
  const variants = VARIANTS[screen];
  const go = (s: Screen) => { setScreen(s); sync(s, picked[s], width); scrollTo(0, 0); };
  const body = screen === 'home' ? <StatsPage onOpen={x => { setWho(x.id); go('profile'); }} />
    : screen === 'profile' ? <Profile key={p.id} p={p} onBack={() => go('home')} onAvatar={() => go('avatar')} />
      : screen === 'compare' ? <ComparePage /> : <AvatarPage p={p} onBack={() => go('profile')} />;
  return (
      <div className="sp-page">
        <div className="sp-bar">
          <b>Prototype · players, stats and profiles · round 5</b>
          <SegmentedControl label="Screen" value={screen} options={SCREENS} onChange={go} />
          {variants.length > 1 && <SegmentedControl label="Variant" value={v} options={variants.map(x => ({ value: x.value, label: x.label }))} onChange={x => { setPicked({ ...picked, [screen]: x }); sync(screen, x, width); }} />}
          <SegmentedControl label="Width" value={width} options={[{ value: 'laptop' as const, label: 'Laptop' }, { value: 'phone' as const, label: 'Phone' }]} onChange={w => { setWidth(w); sync(screen, v, w); }} />
          <SegmentedControl label="Theme" value={theme} options={[{ value: 'dark' as const, label: 'Dark' }, { value: 'light' as const, label: 'Light' }]} onChange={t => { document.documentElement.dataset.theme = t; setTheme(t); }} />
          {(screen === 'profile' || screen === 'avatar') && (
            <label className="sp-who">Player <select value={who} onChange={e => setWho(Number(e.target.value))}>{PLAYERS.map(x => <option key={x.id} value={x.id}>{x.name} ({x.av.kind})</option>)}</select></label>
          )}
          <p>{variants.find(x => x.value === v)?.note}</p>
        </div>
        <div className={`sp-frame ${width === 'phone' ? 'narrow' : ''}`}>
          <div className="stats-page sp-stats" key={`${screen}${v}`}>{body}</div>
        </div>
      </div>
  );
}
