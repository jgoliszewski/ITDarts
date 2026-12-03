// Catalog tab: the New match parts (docs/UI.md, Start i koniec meczu), at the size the window gives them; the Screens
// tab shows the whole steps.
import { useState } from 'react';
import type { GameId } from '../../../games/index.ts';
import { GAMES } from '../../../games/index.ts';
import type { BullOff } from '../../../games/x01/rules.ts';
import { SegmentedControl } from '../components/controls.tsx';
import { GamePill, LineupHead, LineupSlots, PlayerCard, StepperRow, Steps, THROW_FIRST, ThrowFirst, ThrowFirstHead } from '../components/SetupParts.tsx';
import { lineupHint, tapPlayer } from '../match.ts';
import { sampleFaces } from './faces.ts';
import { CatalogCard, say } from './shared.tsx';

const stepAt = [{ value: 0, label: 'Game' }, { value: 1, label: 'Players' }, { value: 2, label: 'Options' }] as const;

function StepsCard() {
  const [at, setAt] = useState<0 | 1 | 2>(1);
  const steps = [{ label: 'Game' }, { label: 'Players' }, { label: 'Options' }];
  return (
    <CatalogCard title="Steps" note="Game → Players → Options. The step you are on is orange, done steps turn green and lead back; the steps ahead do nothing.">
      <div className="catalog-tile-layout"><SegmentedControl label="Current step" value={at} options={stepAt} onChange={setAt} /></div>
      <div className="catalog-steps ns"><Steps steps={steps} at={at} onGo={i => setAt(i as 0 | 1 | 2)} /></div>
    </CatalogCard>
  );
}

const sampleGames: GameId[] = ['x01', 'cricket', 'atc', '121', 'killer', 'bobs27'];

function GamePills() {
  const [game, setGame] = useState<GameId>('atc');
  return (
    <CatalogCard title="Game pills" note="The picked game is the step's one orange pill. A tap only changes the preview beside them.">
      <div className="ns-pills">{sampleGames.map(id => <GamePill key={id} game={id} name={GAMES[id].name} on={id === game} onPick={() => setGame(id)} />)}</div>
    </CatalogCard>
  );
}

const names = ['Ania Kowalska', 'Bartek', 'Kuba', 'Maksymilian Wierzbicki-Nowak', 'Ola', 'Guest 1'];
const caps = [{ value: 8, label: 'X01 · 1–8' }, { value: 2, label: 'Hare and Hounds · 2' }, { value: 1, label: 'Free throw · 1' }];

function PlayersAndLineup() {
  const [max, setMax] = useState(8);
  const [on, setOn] = useState<string[]>(['Ania Kowalska', 'Kuba']);
  const faces = sampleFaces(names);
  const min = max === 1 ? 1 : 2;
  const full = max > 1 && on.length >= max;
  const tap = (n: string) => setOn(tapPlayer(on, n, max, (a, b) => a === b));
  return (
    <CatalogCard title="Player cards and lineup" wide note="A tap adds or takes out a player and the tick pops in. The lineup has a slot for every player the game takes; the ones still needed are orange. Full: the other cards dim and lock. Solo: a tap swaps.">
      <div className="catalog-tile-layout"><SegmentedControl label="Game" value={max} options={caps} onChange={m => { setMax(m); setOn(on.slice(0, m)); }} /></div>
      <div className="ns-people">
        {names.map((n, i) => <PlayerCard key={n} name={n} face={faces[i]} guest={n.startsWith('Guest')} on={on.includes(n)} locked={!on.includes(n) && full} onToggle={() => tap(n)} />)}
        <button className="ns-card dash" onClick={say('Guest name field opens.')}>+ Guest</button>
      </div>
      <div className="ns-lineup">
        <LineupHead n={on.length} max={max} hint={lineupHint({ minPlayers: min, maxPlayers: max }, on.length)} need={on.length < min} />
        <LineupSlots max={max} min={min} onTake={i => tap(on[i])} players={on.map(n => ({ key: n, name: n, face: faces[names.indexOf(n)] }))} />
      </div>
    </CatalogCard>
  );
}

function ThrowFirstCard() {
  const [value, setValue] = useState<BullOff>('closest');
  const [players, setPlayers] = useState<1 | 2>(2);
  return (
    <CatalogCard title="Who throws first" note="One pick for every game; the light card slides to the tapped one. With one player the cards only dim.">
      <div className="catalog-tile-layout">
        <SegmentedControl label="Players picked" value={players} options={[{ value: 2, label: '2+ players' }, { value: 1, label: '1 player' }]} onChange={setPlayers} />
      </div>
      <div className="ns-throw">
        <ThrowFirstHead off={players < 2} />
        <ThrowFirst value={value} options={THROW_FIRST} disabled={players < 2} onChange={setValue} />
      </div>
    </CatalogCard>
  );
}

function StepperCard() {
  const [lives, setLives] = useState(3);
  const [firstTo, setFirstTo] = useState(3);
  return (
    <CatalogCard title="Stepper" note="Numbers with a small range, in the box of the option they belong to. A button at the end of the range is off.">
      <div className="catalog-option-rows ns">
        <StepperRow value={lives} min={1} max={5} label="lives" onChange={setLives}>Lives</StepperRow>
        <StepperRow value={firstTo} min={1} max={11} label="legs" onChange={setFirstTo}>Legs to win the match</StepperRow>
      </div>
    </CatalogCard>
  );
}

export function NewMatchTab() {
  return (
    <div className="catalog-grid">
      <StepsCard />
      <StepperCard />
      <GamePills />
      <ThrowFirstCard />
      <PlayersAndLineup />
    </div>
  );
}
