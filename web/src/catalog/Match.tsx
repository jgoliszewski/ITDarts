// Catalog tab: what the scoreboard and the pilot show while a match is played.
import { useState } from 'react';
import type { ComponentProps } from 'react';
import { Button } from '../components/controls.tsx';
import { DartTile } from '../components/DartTile.tsx';
import { GameActions } from '../components/GameActions.tsx';
import type { GameAction } from '../components/GameActions.tsx';
import { Hearts, X01Hero } from '../components/GameHero.tsx';
import { Pips, PlayerRow } from '../components/PlayerRow.tsx';
import { Presence } from '../components/primitives.tsx';
import { RecordPills } from '../components/RecordPills.tsx';
import { TurnCard } from '../components/TurnCard.tsx';
import type { Pill } from '../records.ts';
import { RecordsModalExample } from './Records.tsx';
import type { Layout } from './shared.tsx';
import { CatalogCard, CatalogPopup, Examples, LayoutSwitch, say } from './shared.tsx';

// ---------- X01 hero ----------

type Face = ComponentProps<typeof DartTile>['face'];
type HeroExample = { label: string; darts: { face?: Face; tone?: 'dead' }[] } & Omit<ComponentProps<typeof X01Hero>, 'children'>;

const heroExamples: HeroExample[] = [
  { label: 'Throwing', name: 'Ania', legs: { won: 1, of: 3 }, score: 141, turn: 60, bust: false, checkout: 'T20 · T19 · D12',
    darts: [{ face: { field: 'T20', value: 60 } }, {}, {}] },
  { label: 'Before the first dart', name: 'Bartek', legs: { won: 0, of: 3 }, score: 501, turn: 0, bust: false, checkout: null, darts: [{}, {}, {}] },
  { label: 'Checked out', name: 'Ania', legs: { won: 1, of: 3 }, corner: { text: 'Checked out', tone: 'good' }, score: 0, turn: 32, bust: false, checkout: null,
    darts: [{ face: { field: 'S16', value: 16 } }, { face: { field: 'D8', value: 16 } }, {}] },
  { label: 'Bust', name: 'Kuba', legs: { won: 2, of: 3 }, score: 40, turn: 0, bust: true, checkout: null,
    darts: [{ face: { field: 'T20', value: 60 } }, {}, {}] },
  { label: 'Needs a double', name: 'Ola', corner: { text: 'Needs a double to start', tone: 'warn' }, score: 501, turn: 0, bust: false, checkout: null,
    darts: [{ face: { field: 'S20', value: 20 }, tone: 'dead' }, { face: { field: 'T19', value: 57 }, tone: 'dead' }, {}] },
  { label: 'Long name', name: 'Maksymilian Wierzbicki-Nowak', legs: { won: 4, of: 7 }, score: 32, turn: 0, bust: false, checkout: 'D16', darts: [{}, {}, {}] },
];

function HeroCard() {
  const [shown, setShown] = useState(heroExamples[0]);
  const { label: _, darts, ...hero } = shown;
  const first = darts.findIndex(d => !d.face);
  return (
    <CatalogCard title="X01 hero" wide note="The player throwing, the score left, This turn with the checkout route or BUST, and the visit's darts. Scaled down from 1920×1080.">
      <Examples label="X01 hero state" items={heroExamples} shown={shown} onPick={setShown} />
      <div className="catalog-hero catalog-kiosk">
        <X01Hero {...hero}>
          {darts.map((d, i) => d.face
            ? <DartTile key={i} face={d.face} tone={d.tone} onClick={say(`Fix dart ${i + 1}.`)} actionLabel={`Fix dart ${i + 1}: ${d.face.field}`} />
            : <DartTile key={i} onClick={i === first && !hero.bust && hero.score > 0 ? say('Add a dart.') : undefined} />)}
        </X01Hero>
      </div>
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

// ---------- record pills and lives ----------

const pillExamples: { label: string; pills: Pill[] }[] = [
  { label: 'Best over PB', pills: [{ kind: 'best', label: 'Best', value: 24, out: false }, { kind: 'pb', label: 'PB', value: 31, out: false }] },
  { label: 'Holds the record', pills: [{ kind: 'both', label: 'Best · PB', value: 24, out: false }] },
  { label: 'First game', pills: [{ kind: 'best', label: 'Best', value: 24, out: false }, { kind: 'pb', label: 'PB', value: null, out: false }] },
  { label: 'Out of reach', pills: [{ kind: 'best', label: 'Best', value: 24, out: true }, { kind: 'pb', label: 'PB', value: 31, out: true }] },
  { label: 'Co-op', pills: [{ kind: 'best', label: 'Best', value: 18, out: false }, { kind: 'pb', label: 'Team', value: 22, out: false }] },
];

function PillsAndLives() {
  const [modal, setModal] = useState(false);
  return (
    <CatalogCard title="Record pills and lives" note="Pills sit in the board card's corner and open the records. Hearts are 121, Killer, Knockout and Higher or Lower lives.">
      <div className="catalog-pills catalog-kiosk">
        {pillExamples.map(p => (
          <div key={p.label} className="catalog-tile-example"><span>{p.label}</span><RecordPills pills={p.pills} onOpen={() => setModal(true)} /></div>
        ))}
      </div>
      <div className="catalog-lives">
        <div className="catalog-tile-example"><span>3 of 3</span><Hearts lives={3} /></div>
        <div className="catalog-tile-example"><span>1 of 3</span><Hearts lives={1} /></div>
        <div className="catalog-tile-example"><span>2 of 5, losing one</span><Hearts lives={2} max={5} losing /></div>
      </div>
      {modal && <RecordsModalExample onClose={() => setModal(false)} />}
    </CatalogCard>
  );
}

export function MatchTab() {
  return (
    <div className="catalog-grid">
      <HeroCard />
      <PlayerRows />
      <TurnSummary />
      <ActionRows />
      <PillsAndLives />
    </div>
  );
}

