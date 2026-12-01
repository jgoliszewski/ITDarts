import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-800.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '../styles.css';
import './catalog.css';
import { useRef, useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Coords, Dart } from '../../../games/darts.ts';
import { label, value } from '../../../games/darts.ts';
import { Button, IconButton, SegmentedControl, StatusPill, TextField } from '../components/controls.tsx';
import { Dialog, Dropdown, Icon, Logo, Presence, Toasts, toast, useModal } from '../components/primitives.tsx';
import { FixSheet } from '../components/FixSheet.tsx';
import { useWide } from '../util.ts';
import { DartTile } from '../components/DartTile.tsx';
import { Pips, PlayerRow } from '../components/PlayerRow.tsx';
import { TurnCard } from '../components/TurnCard.tsx';
import { GameEnd } from './GameEnd.tsx';

const themes = [{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }] as const;
const formats = [{ value: 'legs', label: 'Legs' }, { value: 'sets', label: 'Sets' }] as const;
const players = [{ value: 'ania', label: 'Ania' }, { value: 'bartek', label: 'Bartek' }, { value: 'kuba', label: 'Kuba' }];
const tileLayouts = [{ value: 'pilot', label: 'Pilot' }, { value: 'scoreboard', label: 'Scoreboard' }] as const;
const sampleRows = [
  { name: 'Ania', left: 241, legs: 1, note: 'avg 58.2' },
  { name: 'Bartek', left: 316, legs: 0, note: 'avg 46.3' },
  { name: 'Kuba', left: 371, legs: 0, note: 'Left', out: true },
];
type TurnExample = {
  label: string;
  status: ComponentProps<typeof TurnCard>['status'];
  result: NonNullable<ComponentProps<typeof TurnCard>['result']>;
  darts: Pick<ComponentProps<typeof DartTile>, 'face' | 'tone'>[];
};
const scoreResult = { player: 'Ania', headline: '100' };
const scoreDarts = [{ face: { field: 'T20', value: 60 } }, { face: { field: 'D16', value: 32 } }, { face: { field: 'S8', value: 8 } }];
const turnExamples: TurnExample[] = [
  { label: '501', status: 'pull', result: scoreResult, darts: scoreDarts },
  { label: 'Cricket', status: 'pull', result: { player: 'Ania', headline: '4 marks', tone: 'neutral' }, darts: [
    { face: { field: 'T20', value: 60 }, tone: 'hit' },
    { face: { field: 'S19', value: 19 }, tone: 'hit' },
    { face: { field: 'S8', value: 8 }, tone: 'miss' },
  ] },
  { label: 'Around the Clock', status: 'pull', result: { player: 'Ania', headline: '2 hits', tone: 'neutral' }, darts: [
    { face: { field: 'S1', value: 1 }, tone: 'hit' },
    { face: { field: 'S20', value: 20 }, tone: 'miss' },
    { face: { field: 'S2', value: 2 }, tone: 'hit' },
  ] },
  { label: 'Removing darts', status: 'removing', result: scoreResult, darts: scoreDarts },
  { label: 'Bust', status: 'pull', result: { player: 'Ania', headline: 'Bust', tone: 'bad' }, darts: [
    { face: { field: 'T20', value: 60 } }, { face: { field: 'S16', value: 16 } }, {},
  ] },
  { label: 'Board stuck', status: 'stuck', result: scoreResult, darts: scoreDarts },
];
const tileExamples = [
  { title: 'Scored', face: { field: 'T20', value: 60 }, tone: '' },
  { title: 'Hit', face: { field: 'D16', value: 32 }, tone: 'hit' },
  { title: 'Miss', face: { field: 'Miss', value: 0 }, tone: 'miss' },
  { title: 'No score', face: { field: 'S17', value: 0 }, tone: 'dead' },
  { title: 'Empty slot', face: undefined, tone: '' },
] as const;

function CatalogCard({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return <section className="catalog-card" id={id}><h2>{title}</h2>{children}</section>;
}

function MatchComponents() {
  const [layout, setLayout] = useState<'pilot' | 'scoreboard'>('scoreboard');
  const [thrower, setThrower] = useState(0);
  return (
    <section className="catalog-match" aria-labelledby="catalog-match-heading">
      <h2 id="catalog-match-heading">501 match components</h2>
      <div className="catalog-match-grid">
        <CatalogCard title="Player rows">
          <SegmentedControl label="Player row layout" value={layout} options={tileLayouts} onChange={setLayout} />
          <div className={`catalog-row-example ${layout === 'pilot' ? 'p-players' : 'plist'}`}>
            {sampleRows.map(({ name, left, legs, note, out }, i) => <PlayerRow key={name}
              layout={layout} name={name} score={left} active={i === thrower} out={out}
              meta={<><Pips won={legs} of={3} /><span>{note}</span></>} />)}
          </div>
          <Button onClick={() => setThrower(current => 1 - current)}>Next player</Button>
        </CatalogCard>
        <TurnCardDemo />
      </div>
    </section>
  );
}

function TurnCardDemo() {
  const [example, setExample] = useState<TurnExample | null>(null);
  return (
    <CatalogCard title="Turn summary" id="turn-summary">
      <div className="catalog-row">
        {turnExamples.map(sample => (
          <Button key={sample.label} aria-haspopup="dialog" onClick={() => setExample(sample)}>{sample.label}</Button>
        ))}
      </div>
      <Presence>{example && <TurnCardPreview key={example.label} example={example} onClose={() => setExample(null)} />}</Presence>
    </CatalogCard>
  );
}

function TurnCardPreview({ example, onClose }: { example: TurnExample; onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null);
  useModal(dialog, onClose);
  return (
    <div ref={dialog} className="catalog-popup turn-surface" tabIndex={-1} role="dialog" aria-modal="true"
      aria-label={`Turn summary preview · ${example.label}`}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <TurnCard status={example.status} result={example.result}>
        {example.darts.map((dart, i) => <DartTile key={i} {...dart} />)}
      </TurnCard>
    </div>
  );
}

function DartTiles() {
  const canShowWide = useWide();
  const [layout, setLayout] = useState<'pilot' | 'scoreboard'>('pilot');
  const [manualDart, setManualDart] = useState<{ dart: Dart; coords?: Coords } | null>(null);
  const [entryOpen, setEntryOpen] = useState(false);
  const manualFace = manualDart ? { field: label(manualDart.dart), value: value(manualDart.dart) } : undefined;
  const closeEntry = () => setEntryOpen(false);

  return (
    <CatalogCard title="Dart tiles">
      <div className="catalog-tile-layout">
        <SegmentedControl label="Dart tile layout" value={layout} options={tileLayouts} onChange={setLayout} />
      </div>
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
  const [layout, setLayout] = useState<'pilot' | 'scoreboard'>(() => canShowWide ? 'scoreboard' : 'pilot');
  const [visit, setVisit] = useState(exampleVisit);
  const [editing, setEditing] = useState<number | null>(() =>
    new URLSearchParams(location.search).get('dart-editor') === 'fix' ? 1 : null);
  const wide = canShowWide && layout === 'scoreboard';
  const close = () => setEditing(null);

  return (
    <CatalogCard title="Add and fix darts" id="dart-editor">
      <div className="catalog-tile-layout">
        <SegmentedControl label="Dart editor layout" value={layout} options={tileLayouts} onChange={setLayout} />
      </div>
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

function Catalog() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [format, setFormat] = useState<'legs' | 'sets'>('legs');
  const [player, setPlayer] = useState('ania');
  const [guest, setGuest] = useState('');
  const [dialog, setDialog] = useState<'end' | 'board' | null>(null);
  const closeDialog = () => setDialog(null);
  const changeTheme = (next: typeof theme) => {
    document.documentElement.dataset.theme = next;
    setTheme(next);
  };
  const showSuccess = (text: string) => toast({ text });
  const showError = () => toast({ text: 'Board offline. You can still enter darts by hand.', kind: 'error' });

  return (
    <div className="catalog">
      <header className="catalog-header">
        <Logo />
        <SegmentedControl label="Theme" value={theme} options={themes} onChange={changeTheme} />
      </header>
      <main>
        <div className="catalog-title">
          <h1>Components</h1>
          <p>Graphite · Soft</p>
        </div>
        <DartInput />
        <MatchComponents />
        <GameEnd />
        <div className="catalog-grid">
          <CatalogCard title="Actions">
            <div className="catalog-row">
              <Button variant="primary" onClick={() => showSuccess('Match started.')}>Start match</Button>
              <Button onClick={() => showSuccess('Last dart undone.')}>{Icon.undo()}Undo</Button>
              <IconButton label="Board panel" onClick={() => setDialog('board')}>{Icon.board()}</IconButton>
            </div>
            <div className="catalog-row">
              <Button variant="ghost" onClick={() => showSuccess('Changes cancelled.')}>Cancel</Button>
              <Button variant="danger" onClick={() => setDialog('end')}>End match</Button>
              <Button disabled>Next leg</Button>
            </div>
          </CatalogCard>
          <CatalogCard title="Board status">
            <div className="catalog-row">
              <StatusPill tone="ready">Ready</StatusPill>
              <StatusPill tone="takeout">Removing darts</StatusPill>
              <StatusPill tone="offline">Board offline</StatusPill>
            </div>
          </CatalogCard>
          <CatalogCard title="Fields and selection">
            <div className="catalog-fields">
              <div className="catalog-choice">
                <span>Match format</span>
                <SegmentedControl label="Match format" value={format} options={formats} onChange={setFormat} />
              </div>
              <div className="catalog-choice">
                <span>Player</span>
                <Dropdown label="Player" value={player} options={players} color="var(--accent)" onChange={setPlayer} />
              </div>
              <TextField label="Guest name" value={guest} placeholder="Enter a name"
                error={guest.trim() ? undefined : 'Enter a player name.'} onChange={event => setGuest(event.target.value)} />
            </div>
          </CatalogCard>
          <CatalogCard title="Feedback">
            <div className="catalog-row">
              <Button onClick={() => setDialog('end')}>Open dialog</Button>
              <Button onClick={() => showSuccess('Dart corrected.')}>Show toast</Button>
              <Button variant="ghost" onClick={showError}>Show error</Button>
            </div>
          </CatalogCard>
          <DartTiles />
        </div>
      </main>
      <Presence>
        {dialog === 'end' && <Dialog title="End match?" onClose={closeDialog}
          actions={<>
            <Button onClick={closeDialog}>Cancel</Button>
            <Button variant="danger" onClick={() => { closeDialog(); showSuccess('Match ended.'); }}>End match</Button>
          </>}>
          <p>This will end the current match.</p>
        </Dialog>}
        {dialog === 'board' && <Dialog title="Board panel" onClose={closeDialog}
          actions={<Button onClick={closeDialog}>Close</Button>}>
          <div className="catalog-row"><StatusPill tone="ready">Ready</StatusPill></div>
        </Dialog>}
      </Presence>
      <Toasts />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Catalog />);
