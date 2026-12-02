// Catalog tab: leg and match end, the new record band and the record screen, as the app shows them.
import { useState } from 'react';
import type { ComponentProps } from 'react';
import type { RecordResult, RosterEntry } from '../../../server/protocol.ts';
import { Button } from '../components/controls.tsx';
import { Icon, Presence, toast } from '../components/primitives.tsx';
import { PbRows, RecordBanner, RecordPodium, ResultCard } from '../components/ResultCard.tsx';
import { recordPodium } from '../records.ts';
import type { Layout } from './shared.tsx';
import { CatalogCard, CatalogPopup, DAY, Examples, LayoutSwitch } from './shared.tsx';

type ResultExample = { label: string; action?: 'summary' } & ComponentProps<typeof ResultCard>;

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

const endExamples: ResultExample[] = [
  { label: 'Leg won', kicker: 'Leg 2 won', title: 'Ania', tiles: [{ label: 'Checkout', value: 'D16' }, { label: 'Darts', value: 15 }, { label: 'Leg avg', value: '100.2' }] },
  { label: 'Set and leg', kicker: 'Set 2 · Leg 3 won', title: 'Bartek', tiles: [{ label: 'Checkout', value: 'Bull' }, { label: 'Darts', value: 21 }, { label: 'Leg avg', value: '71.6' }] },
  { label: 'Match won', action: 'summary', kicker: 'Winner', title: 'Ania', tiles: [{ label: 'Legs', value: '3–1' }, { label: 'Match avg', value: '58.2' }, { label: 'Checkout', value: 'D8' }] },
  { label: 'Shared win', action: 'summary', kicker: 'Shared win', title: 'Ania & Kuba', note: 'Bullseye · 5 points each' },
  { label: 'Game over', action: 'summary', kicker: 'Game over', title: 'Kuba', note: 'Free throw · 10 visits', tiles: [{ label: 'Average', value: '47.3' }, { label: 'Darts', value: 30 }, { label: 'Highest visit', value: 100 }] },
  { label: 'Long name', action: 'summary', kicker: 'Winner', title: 'Maksymilian Wierzbicki-Nowak', tiles: [{ label: 'Legs', value: '3–2' }, { label: 'Match avg', value: '61.4' }, { label: 'Checkout', value: 'D20' }] },
];

const recordExamples: ResultExample[] = [
  { label: 'New office record', action: 'summary', kicker: 'Winner', title: 'Ania', note: 'Around the Clock · 24 darts', tiles: [{ label: 'Hit rate', value: '83%' }, { label: 'Darts', value: 24 }],
    banner: <RecordBanner n={{ office: true, team: false, personal: ['Ania'] }} /> },
  { label: 'New personal best', action: 'summary', kicker: 'Game over', title: 'Kuba', note: 'Shanghai · 7 rounds', tiles: [{ label: 'Points', value: 286 }, { label: 'Shanghais', value: 1 }],
    banner: <RecordBanner n={{ office: false, team: false, personal: ['Kuba'] }} /> },
  { label: 'New team best', action: 'summary', kicker: 'Game over', title: 'Ania & Bartek', note: '121 · Co-op · Target 141',
    banner: <RecordBanner n={{ office: false, team: true, personal: [] }} /> },
  { label: 'Record screen', ...recordScreen([{ playerId: 3, name: 'Kuba' }], [res(35, 5, 'Kuba', 4)]) },
  { label: 'Record screen · on podium', ...recordScreen([{ playerId: 2, name: 'Bartek' }], [res(27, 2, 'Bartek', 3)]) },
  { label: 'Record screen · first game', ...recordScreen([{ playerId: 4, name: 'Ewa' }], [null]) },
  { label: 'Record screen · 3 players', ...recordScreen([{ playerId: 2, name: 'Bartek' }, { playerId: 3, name: 'Kuba' }, { playerId: null, name: 'Guest 1' }], [res(27, 2, 'Bartek', 3), res(35, 5, 'Kuba', 4), null]) },
  { label: 'No record yet', kicker: 'Office record · Catch 40 · 10 targets', tone: 'record', title: 'No record yet' },
];

function resultActions(example: ResultExample, layout: Layout, close?: () => void) {
  const block = layout === 'pilot' ? 'block' : '';
  if (example.action === 'summary') return <Button variant="primary" className={block} onClick={() => { close?.(); toast({ text: 'Summary opens.' }); }}>Summary</Button>;
  return undefined;
}

/** On the scoreboard each example opens as the overlay; on the pilot it shows in place at phone width. */
function ResultCards({ title, examples, note }: { title: string; examples: ResultExample[]; note: string }) {
  const [layout, setLayout] = useState<Layout>('scoreboard');
  const [open, setOpen] = useState<ResultExample | null>(null);
  const [shown, setShown] = useState(examples[0]);
  const { label: _, action: __, ...card } = shown;
  const popup = open && (() => { const { label: _l, action: _a, ...c } = open; return c; })();
  return (
    <CatalogCard title={title} note={note}>
      <LayoutSwitch label={`${title} layout`} value={layout} onChange={setLayout} />
      <Examples label={title} items={examples} shown={shown} popup={layout === 'scoreboard'} onPick={e => (layout === 'scoreboard' ? setOpen(e) : setShown(e))} />
      {layout === 'pilot' && <div className="catalog-pilot-frame"><ResultCard layout="pilot" {...card} actions={resultActions(shown, 'pilot')} /></div>}
      <Presence>{open && popup && (
        <CatalogPopup key={open.label} label={`${title} · ${open.label}`} onClose={() => setOpen(null)}>
          <ResultCard {...popup} actions={resultActions(open, 'scoreboard', () => setOpen(null))} />
        </CatalogPopup>
      )}</Presence>
    </CatalogCard>
  );
}

export function GameEndTab() {
  return (
    <div className="catalog-grid">
      <ResultCards title="Leg and match end" examples={endExamples}
        note="Green kicker, the winner in orange, the numbers as tiles. The Pilot gets the same card at phone width." />
      <ResultCards title="Records" examples={recordExamples}
        note="A new record is the orange band. The record screen is the office podium, with a PB row only for players off it." />
    </div>
  );
}
