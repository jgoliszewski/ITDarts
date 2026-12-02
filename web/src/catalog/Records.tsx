// Catalog tab: the office records outside the game: the lobby's tiles and the records modal.
import { useState } from 'react';
import type { LobbyRecord, RecordResult } from '../../../server/protocol.ts';
import { Button } from '../components/controls.tsx';
import { toast } from '../components/primitives.tsx';
import { RecordsModal } from '../components/RecordPills.tsx';
import { NoRecords, RecordTile } from '../components/RecordTile.tsx';
import { shortDate } from '../util.ts';
import type { Layout } from './shared.tsx';
import { CatalogCard, DAY, LayoutSwitch } from './shared.tsx';

const record = (r: Pick<LobbyRecord, 'game' | 'title' | 'sub' | 'value' | 'who' | 'chase'>): LobbyRecord =>
  ({ ...r, key: `${r.game}:${r.sub}`, label: `${r.title} · ${r.sub}`, at: Date.now() - 9 * DAY, options: {}, coop: false, minPlayers: 1, maxPlayers: 1 });

const tileExamples: [string, LobbyRecord][] = [
  ['Full chase', record({ game: 'atc', title: 'ATC', sub: 'Any · Skips · Clockwise', value: '24 darts', who: 'Ania', chase: [{ who: 'Bartek', value: '27 darts' }, { who: 'Kuba', value: '31 darts' }] })],
  ['One chaser', record({ game: '121', title: '121', sub: 'Solo', value: '163', who: 'Bartek', chase: [{ who: 'Ania', value: '151' }] })],
  ['Nobody close', record({ game: 'shanghai', title: 'Shanghai', sub: 'Solo · 7 rounds', value: '412 points', who: 'Kuba', chase: [] })],
  ['Long names', record({ game: 'cricket', title: 'Cricket', sub: 'Random sectors · Solo · Cut-throat off', value: '9 rounds', who: 'Maksymilian Wierzbicki-Nowak',
    chase: [{ who: 'Bartłomiej Szczepańczyk', value: '11 rounds' }, { who: 'Katarzyna Grzegorzewska', value: '12 rounds' }] })],
  ['Co-op', record({ game: '121', title: '121', sub: 'Co-op', value: '187', who: 'Ewa & Tom', chase: [{ who: 'Ania & Kuba', value: '171' }] })],
];

function RecordTiles() {
  const [layout, setLayout] = useState<Layout>('scoreboard');
  const pick = (r: LobbyRecord) => toast({ text: layout === 'pilot' ? `New match: ${r.label}.` : `Record attempt: ${r.label}.` });
  return (
    <CatalogCard title="Record tiles" wide note="The kiosk lobby pages them 4 × 2 with the chase; the phone lists them under game headings.">
      <LayoutSwitch label="Record tile layout" value={layout} onChange={setLayout} />
      <div className={`catalog-records catalog-kiosk ${layout}`}>
        {tileExamples.map(([title, r]) => (
          <div className="catalog-tile-example" key={title}>
            <span>{title}</span>
            <RecordTile r={r} layout={layout} onPick={pick} />
          </div>
        ))}
        <div className="catalog-tile-example"><span>No records</span><NoRecords layout={layout} /></div>
      </div>
    </CatalogCard>
  );
}

const top = (raw: number, place: number, by: string, days: number, me = false) =>
  ({ raw, value: `${raw} darts`, by, at: Date.now() - days * DAY, place, me } satisfies RecordResult & { me: boolean });

/** The records modal for an ATC record with Kuba throwing: his PB is 6th, under a gap after the office top 5. */
export function RecordsModalExample({ onClose }: { onClose: () => void }) {
  return (
    <div className="catalog-modal-host">
      <RecordsModal title="ATC · Any · Skips" coop={false} onClose={onClose}
        best={{ cls: 'best', label: 'Office best', who: 'Ania', value: '24 darts', when: shortDate(Date.now() - 12 * DAY) }}
        players={[
          { cls: 'small me', label: 'PB', who: 'Kuba', value: '35 darts', when: shortDate(Date.now() - 4 * DAY), now: true },
          { cls: 'small', label: 'PB', who: 'Bartek', value: '27 darts', when: shortDate(Date.now() - 3 * DAY) },
          { cls: 'small', label: 'PB', who: 'Guest 1', value: null, when: 'Guest' },
        ]}
        top={[top(24, 1, 'Ania', 12), top(27, 2, 'Bartek', 3), top(29, 3, 'Ola', 20), top(31, 4, 'Ewa', 8), top(33, 5, 'Tom', 30), 'gap', top(35, 6, 'Kuba', 4, true)]} />
    </div>
  );
}

function SoloModalExample({ onClose }: { onClose: () => void }) {
  return (
    <div className="catalog-modal-host">
      <RecordsModal title="Shanghai · Solo · 7 rounds" coop={false} onClose={onClose}
        best={{ cls: 'best', label: 'Office best', who: 'Kuba', value: '412 points', when: shortDate(Date.now() - 40 * DAY) }}
        own={{ label: 'PB', who: 'Ania', value: '286 points', when: shortDate(Date.now() - 2 * DAY) }}
        top={[{ ...top(412, 1, 'Kuba', 40), value: '412 points' }, { ...top(301, 2, 'Bartek', 6), value: '301 points' }, { ...top(286, 3, 'Ania', 2, true), value: '286 points' }]} />
    </div>
  );
}

function RecordsModalCard() {
  const [open, setOpen] = useState<'many' | 'solo' | null>(null);
  return (
    <CatalogCard title="Records modal" wide note="Opens from the record pills or a 121 ladder flag: the office best, the PBs and the office top 5 with your row marked.">
      <div className="catalog-row">
        <Button aria-haspopup="dialog" onClick={() => setOpen('many')}>Three players</Button>
        <Button aria-haspopup="dialog" onClick={() => setOpen('solo')}>Solo</Button>
      </div>
      {open === 'many' && <RecordsModalExample onClose={() => setOpen(null)} />}
      {open === 'solo' && <SoloModalExample onClose={() => setOpen(null)} />}
    </CatalogCard>
  );
}

export function RecordsTab() {
  return (
    <div className="catalog-grid">
      <RecordTiles />
      <RecordsModalCard />
    </div>
  );
}
