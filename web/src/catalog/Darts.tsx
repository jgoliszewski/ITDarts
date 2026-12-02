// Catalog tab: dart tiles and adding or fixing a dart.
import { useState } from 'react';
import type { Coords, Dart } from '../../../games/darts.ts';
import { label, value } from '../../../games/darts.ts';
import { Button } from '../components/controls.tsx';
import { DartTile } from '../components/DartTile.tsx';
import { FixSheet } from '../components/FixSheet.tsx';
import { Presence } from '../components/primitives.tsx';
import { useWide } from '../util.ts';
import type { Layout } from './shared.tsx';
import { CatalogCard, LayoutSwitch } from './shared.tsx';

const tileExamples = [
  { title: 'Scored', face: { field: 'T20', value: 60 }, tone: '' },
  { title: 'Hit', face: { field: 'D16', value: 32 }, tone: 'hit' },
  { title: 'Miss', face: { field: 'Miss', value: 0 }, tone: 'miss' },
  { title: 'No score', face: { field: 'S17', value: 0 }, tone: 'dead' },
  { title: 'Empty slot', face: undefined, tone: '' },
] as const;

function DartTiles() {
  const canShowWide = useWide();
  const [layout, setLayout] = useState<Layout>('pilot');
  const [manualDart, setManualDart] = useState<{ dart: Dart; coords?: Coords } | null>(null);
  const [entryOpen, setEntryOpen] = useState(false);
  const manualFace = manualDart ? { field: label(manualDart.dart), value: value(manualDart.dart) } : undefined;
  const closeEntry = () => setEntryOpen(false);
  return (
    <CatalogCard title="Dart tiles" wide note="The scoreboard reads the field first, the pilot the value. Green and red only in games counted in hits.">
      <LayoutSwitch label="Dart tile layout" value={layout} onChange={setLayout} />
      <div className="catalog-game-tiles">
        {tileExamples.map(({ title, face, tone }) => (
          <div className="catalog-tile-example" key={title}>
            <span>{title}</span>
            <DartTile layout={layout} face={face} tone={tone} />
          </div>
        ))}
        <div className="catalog-tile-example">
          <span>Manual entry</span>
          <DartTile layout={layout} face={manualFace} onClick={() => setEntryOpen(true)}
            actionLabel={manualFace ? `Fix dart: ${manualFace.field}` : 'Add dart'} />
        </div>
      </div>
      {manualDart && <Button className="catalog-clear-dart" variant="ghost" onClick={() => setManualDart(null)}>Clear dart</Button>}
      <Presence>
        {entryOpen && <FixSheet key={canShowWide ? layout : 'pilot'} target={{ index: 0, dart: manualDart?.dart ?? null }} visit={manualDart ? [manualDart] : []}
          wide={canShowWide && layout === 'scoreboard'} who="Ania" onClose={closeEntry} onPick={(dart, coords) => { setManualDart({ dart, coords }); closeEntry(); }} />}
      </Presence>
    </CatalogCard>
  );
}

const exampleVisit: { dart: Dart; coords?: Coords }[] = [{ dart: { n: 16, m: 1 } }, { dart: { n: 16, m: 2 } }];

function DartInput() {
  const canShowWide = useWide();
  const [layout, setLayout] = useState<Layout>(() => canShowWide ? 'scoreboard' : 'pilot');
  const [visit, setVisit] = useState(exampleVisit);
  const [editing, setEditing] = useState<number | null>(() =>
    new URLSearchParams(location.search).get('dart-editor') === 'fix' ? 1 : null);
  const wide = canShowWide && layout === 'scoreboard';
  const close = () => setEditing(null);
  return (
    <CatalogCard title="Add and fix darts" id="dart-editor" wide note="Tap a dart to fix it or the empty one to add it. The big screen shows keypad and board side by side.">
      <LayoutSwitch label="Dart editor layout" value={layout} onChange={setLayout} />
      <div className="catalog-editor-tiles">
        {[0, 1, 2].map(index => {
          const dart = visit[index]?.dart;
          const face = dart ? { field: label(dart), value: value(dart) } : undefined;
          return <DartTile key={index} layout={wide ? 'scoreboard' : 'pilot'} face={face}
            actionLabel={face ? `Fix dart ${index + 1}: ${face.field}` : `Add dart ${index + 1}`}
            onClick={() => setEditing(index)} />;
        })}
      </div>
      {visit !== exampleVisit && <Button className="catalog-clear-dart" variant="ghost" onClick={() => setVisit(exampleVisit)}>Reset visit</Button>}
      <Presence>
        {editing !== null && <FixSheet key={`${editing}-${wide}`} target={{ index: editing, dart: visit[editing]?.dart ?? null }}
          visit={visit} wide={wide} who="Ania" onClose={close} onPick={(dart, coords) => {
            const next = [...visit];
            next[editing] = { dart, coords };
            setVisit(next);
            close();
          }} />}
      </Presence>
    </CatalogCard>
  );
}

export function DartsTab() {
  return (
    <div className="catalog-grid">
      <DartInput />
      <DartTiles />
    </div>
  );
}
