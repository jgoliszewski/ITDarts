// Catalog section: leg and match end, the pilot's action row and the office record tiles, as the app shows them.
import { useRef, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import type { LobbyRecord, RecordResult, RosterEntry } from '../../../server/protocol.ts';
import { Button, SegmentedControl } from '../components/controls.tsx';
import { Icon, Presence, toast, useModal } from '../components/primitives.tsx';
import { GameActions } from '../components/GameActions.tsx';
import type { GameAction } from '../components/GameActions.tsx';
import { NoRecords, RecordTile } from '../components/RecordTile.tsx';
import { PbRows, RecordBanner, RecordPodium, ResultCard } from '../components/ResultCard.tsx';
import { recordPodium } from '../records.ts';

type Layout = 'scoreboard' | 'pilot';
const layouts = [{ value: 'scoreboard', label: 'Scoreboard' }, { value: 'pilot', label: 'Pilot' }] as const;
const say = (text: string) => () => toast({ text });

function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section className="catalog-card"><h2>{title}</h2>{children}</section>;
}

// ---------- result card ----------

type ResultExample = { label: string; action?: 'summary' | 'skip' } & ComponentProps<typeof ResultCard>;

const DAY = 86_400_000;
const res = (raw: number, place: number, by: string, days: number): RecordResult => ({ raw, value: `${raw} darts`, by, at: Date.now() - days * DAY, place });

/** The record screen as RecordIntro builds it, for a sample ATC record and the given players. */
function recordScreen(roster: RosterEntry[], personal: (RecordResult | null)[]): Omit<ResultExample, 'label'> {
  const top = [res(24, 1, 'Ania', 12), res(27, 2, 'Bartek', 3), res(29, 3, 'Ola', 20)];
  const p = recordPodium({ label: 'ATC · Any · Skips', value: '24 darts', raw: 24, by: 'Ania', at: top[0].at, better: 'lower', coop: false, personal, team: null, top }, roster);
  return {
    kicker: 'Office record · ATC · Any · Skips', tone: 'record', icon: Icon.trophy(),
    badge: <><RecordPodium steps={p.steps} /><PbRows rows={p.pills} two={p.two} /></>,
  };
}
const resultExamples: ResultExample[] = [
  { label: 'Leg won', kicker: 'Leg 2 won', title: 'Ania', tiles: [{ label: 'Checkout', value: 'D16' }, { label: 'Darts', value: 15 }, { label: 'Leg avg', value: '100.2' }] },
  { label: 'Set and leg', kicker: 'Set 2 · Leg 3 won', title: 'Bartek', tiles: [{ label: 'Checkout', value: 'Bull' }, { label: 'Darts', value: 21 }, { label: 'Leg avg', value: '71.6' }] },
  { label: 'Match won', action: 'summary', kicker: 'Winner', title: 'Ania', tiles: [{ label: 'Legs', value: '3–1' }, { label: 'Match avg', value: '58.2' }, { label: 'Checkout', value: 'D8' }] },
  { label: 'Shared win', action: 'summary', kicker: 'Shared win', title: 'Ania & Kuba', note: 'Bullseye · 5 points each' },
  { label: 'Game over', action: 'summary', kicker: 'Game over', title: 'Kuba', note: 'Free throw · 10 visits', tiles: [{ label: 'Average', value: '47.3' }, { label: 'Darts', value: 30 }, { label: 'Highest visit', value: 100 }] },
  { label: 'New record', action: 'summary', kicker: 'Winner', title: 'Ania', note: 'Around the Clock · 24 darts', tiles: [{ label: 'Hit rate', value: '83%' }, { label: 'Darts', value: 24 }],
    banner: <RecordBanner n={{ office: true, team: false, personal: ['Ania'] }} /> },
  { label: 'Record screen', action: 'skip', ...recordScreen([{ playerId: 3, name: 'Kuba' }], [res(35, 5, 'Kuba', 4)]) },
  { label: 'Record screen · on podium', action: 'skip', ...recordScreen([{ playerId: 2, name: 'Bartek' }], [res(27, 2, 'Bartek', 3)]) },
  { label: 'No record yet', action: 'skip', kicker: 'Office record · Catch 40 · 10 targets', tone: 'record', title: 'No record yet' },
];

function resultActions(example: ResultExample, layout: Layout, close?: () => void) {
  const block = layout === 'pilot' ? 'block' : '';
  if (example.action === 'summary') return <Button variant="primary" className={block} onClick={() => { close?.(); toast({ text: 'Summary opens.' }); }}>Summary</Button>;
  if (example.action === 'skip') return <Button className={block} onClick={() => { close?.(); toast({ text: 'Game starts.' }); }}>Skip</Button>;
  return undefined;
}

function ResultPopup({ example, onClose }: { example: ResultExample; onClose: () => void }) {
  const popup = useRef<HTMLDivElement>(null);
  useModal(popup, onClose);
  const { label, action: _, ...card } = example;
  return (
    <div ref={popup} className="catalog-popup turn-surface" tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Result card preview · ${label}`}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <ResultCard {...card} actions={resultActions(example, 'scoreboard', onClose)} />
    </div>
  );
}

function ResultCards() {
  const [layout, setLayout] = useState<Layout>('scoreboard');
  const [open, setOpen] = useState<ResultExample | null>(null);
  const [shown, setShown] = useState(resultExamples[0]);
  const { label: _, action: __, ...card } = shown;
  return (
    <Card title="Result card">
      <div className="catalog-tile-layout">
        <SegmentedControl label="Result card layout" value={layout} options={layouts} onChange={setLayout} />
      </div>
      <div className="catalog-row">
        {resultExamples.map(example => (
          <Button key={example.label} aria-haspopup={layout === 'scoreboard' ? 'dialog' : undefined} aria-pressed={layout === 'pilot' ? example === shown : undefined}
            onClick={() => (layout === 'scoreboard' ? setOpen(example) : setShown(example))}>{example.label}</Button>
        ))}
      </div>
      {layout === 'pilot' && <div className="catalog-pilot-frame"><ResultCard layout="pilot" {...card} actions={resultActions(shown, 'pilot')} /></div>}
      <Presence>{open && <ResultPopup key={open.label} example={open} onClose={() => setOpen(null)} />}</Presence>
    </Card>
  );
}

// ---------- game actions ----------

interface ActionsExample { label: string; undo: boolean; extra?: string; primary?: string; scoreboardOnly?: boolean }

/** The rows `controls()` in match.ts gives, one per state. */
const actionExamples: ActionsExample[] = [
  { label: 'Throwing', undo: true, primary: 'Next player' },
  { label: 'Removing darts', undo: true, primary: 'Takeout done' },
  { label: 'Leg won', undo: true, primary: 'Next leg' },
  { label: 'Leg won · match mode off', undo: true, extra: 'End match', primary: 'Next leg' },
  { label: 'Free throw', undo: true, extra: 'Finish', primary: 'Next player' },
  { label: 'Killer · numbers', undo: true, extra: 'Reroll numbers', primary: 'Next player', scoreboardOnly: true },
  { label: 'Game over', undo: true },
  { label: 'Record screen', undo: false, primary: 'Skip' },
];

function ActionRows() {
  const [layout, setLayout] = useState<Layout>('scoreboard');
  const [state, setState] = useState(actionExamples[0].label);
  const example = actionExamples.find(e => e.label === state)!;
  const action = (text?: string): GameAction | undefined => text ? { label: text, onClick: say(`${text}.`) } : undefined;
  // The phone keeps Reroll on its Killer numbers card, above the row.
  const extra = layout === 'pilot' && example.scoreboardOnly ? undefined : action(example.extra);
  return (
    <Card title="Game actions">
      <div className="catalog-tile-layout">
        <SegmentedControl label="Game actions layout" value={layout} options={layouts} onChange={setLayout} />
      </div>
      <div className="catalog-row" role="group" aria-label="Match state">
        {actionExamples.map(e => <Button key={e.label} aria-pressed={e.label === state} onClick={() => setState(e.label)}>{e.label}</Button>)}
      </div>
      <div className={`catalog-actions-example ${layout}`}>
        <GameActions layout={layout} onUndo={example.undo ? say('Last dart undone.') : undefined} extra={extra} primary={action(example.primary)} />
      </div>
    </Card>
  );
}

// ---------- record tiles ----------

const record = (r: Pick<LobbyRecord, 'game' | 'title' | 'sub' | 'value' | 'who' | 'chase'>): LobbyRecord =>
  ({ ...r, key: `${r.game}:${r.sub}`, label: `${r.title} · ${r.sub}`, at: Date.now() - 9 * DAY, options: {}, coop: false, minPlayers: 1, maxPlayers: 1 });

const recordExamples: [string, LobbyRecord][] = [
  ['Full chase', record({ game: 'atc', title: 'ATC', sub: 'Any · Skips · Clockwise', value: '24 darts', who: 'Ania', chase: [{ who: 'Bartek', value: '27 darts' }, { who: 'Kuba', value: '31 darts' }] })],
  ['One chaser', record({ game: '121', title: '121', sub: 'Solo', value: '163', who: 'Bartek', chase: [{ who: 'Ania', value: '151' }] })],
  ['Nobody close', record({ game: 'shanghai', title: 'Shanghai', sub: 'Solo · 7 rounds', value: '412 points', who: 'Kuba', chase: [] })],
  ['Long names', record({ game: 'cricket', title: 'Cricket', sub: 'Random sectors · Solo · Cut-throat off', value: '9 rounds', who: 'Maksymilian Wierzbicki-Nowak',
    chase: [{ who: 'Bartłomiej Szczepańczyk', value: '11 rounds' }, { who: 'Katarzyna Grzegorzewska', value: '12 rounds' }] })],
];

function RecordTiles() {
  const [layout, setLayout] = useState<Layout>('scoreboard');
  const pick = (r: LobbyRecord) => toast({ text: layout === 'pilot' ? `New match: ${r.label}.` : `Record attempt: ${r.label}.` });
  return (
    <Card title="Record tiles">
      <div className="catalog-tile-layout">
        <SegmentedControl label="Record tile layout" value={layout} options={layouts} onChange={setLayout} />
      </div>
      <div className={`catalog-records ${layout}`}>
        {recordExamples.map(([title, r]) => (
          <div className="catalog-tile-example" key={title}>
            <span>{title}</span>
            <RecordTile r={r} layout={layout} onPick={pick} />
          </div>
        ))}
        <div className="catalog-tile-example"><span>No records</span><NoRecords layout={layout} /></div>
      </div>
    </Card>
  );
}

export function GameEnd() {
  return (
    <section className="catalog-match" aria-labelledby="catalog-end-heading">
      <h2 id="catalog-end-heading">Game end and records</h2>
      <div className="catalog-end-grid">
        <ResultCards />
        <ActionRows />
        <RecordTiles />
      </div>
    </section>
  );
}
