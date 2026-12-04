// Catalog tab: what the scoreboard and the pilot show while a match is played.
import { useState } from 'react';
import type { ComponentProps, CSSProperties } from 'react';
import { Button } from '../components/controls.tsx';
import { DartTile } from '../components/DartTile.tsx';
import { GameActions } from '../components/GameActions.tsx';
import type { GameAction } from '../components/GameActions.tsx';
import { AttemptBar, Hearts, PlayerTile, RecordPanel } from '../components/GameHero.tsx';
import { Pips, PlayerRow } from '../components/PlayerRow.tsx';
import { Presence } from '../components/primitives.tsx';
import { TurnCard } from '../components/TurnCard.tsx';
import type { PanelCell } from '../records.ts';
import { attemptBar } from '../records.ts';
import { RecordsModalExample } from './Records.tsx';
import type { Layout } from './shared.tsx';
import { CatalogCard, CatalogPopup, Examples, LayoutSwitch, say } from './shared.tsx';

// ---------- player tiles ----------

const avatar = (text: string, color: string) => <span className="avatar initials av" style={{ '--tone': color } as CSSProperties} aria-hidden="true"><span>{text}</span></span>;
const tileExamples: { label: string; line: boolean; tiles: ComponentProps<typeof PlayerTile>[] }[] = [
  { label: 'X01 · tile A', line: false, tiles: [
    { name: 'Ania', avatar: avatar('AN', '#E0325F'), score: { value: '81', of: null }, cells: [{ label: 'Sets', dots: { won: 1, of: 2 } }, { label: 'Legs', dots: { won: 2, of: 3 } }, { label: 'Avg', text: '58.2' }], keys: [], progress: 0.84, line: false, active: true, out: false },
    { name: 'Bartek', avatar: avatar('BA', '#16B2C9'), score: { value: '375', of: null }, cells: [{ label: 'Sets', dots: { won: 0, of: 2 } }, { label: 'Legs', dots: { won: 1, of: 3 } }, { label: 'Avg', text: '46.3' }], keys: [], progress: 0.25, line: false, active: false, out: false },
  ] },
  { label: '121 · tile A', line: false, tiles: [
    { name: 'Ola', avatar: avatar('OL', '#A78BFA'), score: { value: '3', of: null }, cells: [{ label: 'Target', text: '124' }, { label: 'Lives', hearts: { lives: 2, max: 3 } }, { label: 'Checkouts', text: '3' }], keys: [], progress: 0.6, line: false, active: true, out: false },
    { name: 'Kuba', avatar: avatar('KU', '#F5D63D'), score: { value: '1', of: null }, cells: [{ label: 'Target', text: '124' }, { label: 'Lives', hearts: { lives: 2, max: 3 } }, { label: 'Checkouts', text: '1' }], keys: [], progress: 0.6, line: false, active: false, out: false },
  ] },
  { label: 'One line · 5+ players', line: true, tiles: ['Ania', 'Bartek', 'Kuba', 'Ola', 'Ewa'].map((name, i) => ({
    name, avatar: avatar(name.slice(0, 2).toUpperCase(), ['#E0325F', '#16B2C9', '#F5D63D', '#A78BFA', '#3CCB7F'][i]), score: { value: String([81, 375, 261, 456, 380][i]), of: null },
    cells: [], keys: [{ label: 'S', dots: { won: i % 2, of: 2 } }, { label: 'L', dots: { won: i % 3, of: 3 } }], progress: [0.84, 0.25, 0.48, 0.09, 0.24][i], line: true, active: i === 0, out: false,
  })) },
];

function TilesCard() {
  const [shown, setShown] = useState(tileExamples[0]);
  return (
    <CatalogCard title="Player tiles" wide note="Tile A up to 4 players: name, score, the game's cells and a progress bar. From 5 players one line with the key value.">
      <Examples label="Player tiles" items={tileExamples} shown={shown} onPick={setShown} />
      <div className="catalog-tiles catalog-kiosk"><div className={`tiles ${shown.line ? 'lines' : ''}`}>{shown.tiles.map(t => <PlayerTile key={t.name} {...t} />)}</div></div>
    </CatalogCard>
  );
}

// ---------- player rows ----------

const sampleRows = [
  { name: 'Ania', left: 241, legs: 1, note: 'avg 58.2' },
  { name: 'Bartek', left: 316, legs: 0, note: 'avg 46.3' },
  { name: 'Kuba', left: 371, legs: 0, note: 'Left', out: true },
];

function PlayerRows() {
  const [layout, setLayout] = useState<Layout>('scoreboard');
  const [thrower, setThrower] = useState(0);
  return (
    <CatalogCard title="Player rows" note="The orange row is the player throwing. A player who left is grey.">
      <LayoutSwitch label="Player row layout" value={layout} onChange={setLayout} />
      <div className={`catalog-row-example catalog-kiosk ${layout === 'pilot' ? 'p-players' : 'plist'}`}>
        {sampleRows.map(({ name, left, legs, note, out }, i) => <PlayerRow key={name}
          layout={layout} name={name} score={left} active={i === thrower} out={out}
          meta={<><Pips won={legs} of={3} /><span>{note}</span></>} />)}
      </div>
      <Button className="catalog-start" onClick={() => setThrower(current => 1 - current)}>Next player</Button>
    </CatalogCard>
  );
}

// ---------- turn summary ----------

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
    { face: { field: 'T20', value: 60 }, tone: 'hit' }, { face: { field: 'S19', value: 19 }, tone: 'hit' }, { face: { field: 'S8', value: 8 }, tone: 'miss' },
  ] },
  { label: 'Around the Clock', status: 'pull', result: { player: 'Ania', headline: '2 hits', tone: 'neutral' }, darts: [
    { face: { field: 'S1', value: 1 }, tone: 'hit' }, { face: { field: 'S20', value: 20 }, tone: 'miss' }, { face: { field: 'S2', value: 2 }, tone: 'hit' },
  ] },
  { label: 'Removing darts', status: 'removing', result: scoreResult, darts: scoreDarts },
  { label: 'Bust', status: 'pull', result: { player: 'Ania', headline: 'Bust', tone: 'bad' }, darts: [
    { face: { field: 'T20', value: 60 } }, { face: { field: 'S16', value: 16 } }, {},
  ] },
  { label: 'Board stuck', status: 'stuck', result: scoreResult, darts: scoreDarts },
];

function TurnSummary() {
  const [open, setOpen] = useState<TurnExample | null>(null);
  return (
    <CatalogCard title="Turn summary" id="turn-summary" note="Over the scoreboard from the visit's last dart until the takeout ends.">
      <Examples label="Turn summary" items={turnExamples} popup onPick={setOpen} />
      <Presence>{open && (
        <CatalogPopup key={open.label} label={`Turn summary preview · ${open.label}`} onClose={() => setOpen(null)}>
          <TurnCard status={open.status} result={open.result}>
            {open.darts.map((dart, i) => <DartTile key={i} {...dart} />)}
          </TurnCard>
        </CatalogPopup>
      )}</Presence>
    </CatalogCard>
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
  const [shown, setShown] = useState(actionExamples[0]);
  const action = (text?: string): GameAction | undefined => text ? { label: text, onClick: say(`${text}.`) } : undefined;
  // The phone keeps Reroll on its Killer numbers card, above the row.
  const extra = layout === 'pilot' && shown.scoreboardOnly ? undefined : action(shown.extra);
  return (
    <CatalogCard title="Game actions" note="The pilot's last row: Undo narrower than the main action, a third button in its own row on the scoreboard.">
      <LayoutSwitch label="Game actions layout" value={layout} onChange={setLayout} />
      <Examples label="Match state" items={actionExamples} shown={shown} onPick={setShown} />
      <div className={`catalog-actions-example catalog-kiosk ${layout}`}>
        <GameActions layout={layout} onUndo={shown.undo ? say('Last dart undone.') : undefined} extra={extra} primary={action(shown.primary)} />
      </div>
    </CatalogCard>
  );
}

// ---------- record panel, lives, attempt bar ----------

const panelExamples: { label: string; cells: PanelCell[] }[] = [
  { label: 'PB and Best', cells: [{ kind: 'now', label: 'Darts', value: 9, out: false }, { kind: 'pb', label: 'PB', value: 31, out: false }, { kind: 'best', label: 'Ola', value: 28, out: false }] },
  { label: 'Holds the record', cells: [{ kind: 'now', label: 'Darts', value: 9, out: false }, { kind: 'both', label: 'Best · PB', value: 24, out: false }] },
  { label: 'Out of reach', cells: [{ kind: 'now', label: 'Points', value: 4, out: false }, { kind: 'pb', label: 'PB', value: 18, out: true }, { kind: 'best', label: 'Ola', value: 21, out: true }] },
  { label: 'Co-op', cells: [{ kind: 'now', label: 'Cleared', value: 123, out: false }, { kind: 'pb', label: 'Team', value: 125, out: false }, { kind: 'best', label: 'Ola', value: 126, out: false }] },
];

function PanelAndLives() {
  const [modal, setModal] = useState(false);
  const bar = attemptBar(12, 7);
  return (
    <CatalogCard title="Record panel, lives and attempt" note="The record panel stands in the left column and opens the records. Hearts are 121, Killer, Knockout and Higher or Lower lives. The attempt bar is 121's and Catch 40's.">
      <div className="catalog-pills catalog-kiosk">
        {panelExamples.map(p => (
          <div key={p.label} className="catalog-tile-example"><span>{p.label}</span><RecordPanel cells={p.cells} onOpen={() => setModal(true)} /></div>
        ))}
      </div>
      <div className="catalog-lives">
        <div className="catalog-tile-example"><span>3 of 3</span><Hearts lives={3} /></div>
        <div className="catalog-tile-example"><span>1 of 3</span><Hearts lives={1} /></div>
        <div className="catalog-tile-example"><span>2 of 5, losing one</span><Hearts lives={2} max={5} losing /></div>
      </div>
      <div className="catalog-kiosk catalog-attempt"><AttemptBar label="Darts left" value={7} visits={bar.visits} now={bar.now} end={null} attempt="a" /></div>
      {modal && <RecordsModalExample onClose={() => setModal(false)} />}
    </CatalogCard>
  );
}

export function MatchTab() {
  return (
    <div className="catalog-grid">
      <TilesCard />
      <PlayerRows />
      <TurnSummary />
      <ActionRows />
      <PanelAndLives />
    </div>
  );
}

