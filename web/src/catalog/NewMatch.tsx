// Catalog tab: the New match parts (docs/UI.md, Start i koniec meczu).
import { useState } from 'react';
import type { GameId } from '../../../games/index.ts';
import { GAMES } from '../../../games/index.ts';
import type { BullOff } from '../../../games/x01/rules.ts';
import { SegmentedControl } from '../components/controls.tsx';
import { GameTile, PlayerTile, StepperRow, Steps, THROW_FIRST, ThrowFirst } from '../components/SetupParts.tsx';
import { sampleFaces } from './faces.ts';
import { CatalogCard, say } from './shared.tsx';

const stepAt = [{ value: 0, label: 'Game' }, { value: 1, label: 'Players' }, { value: 2, label: 'Options' }] as const;

function StepsCard() {
  const [at, setAt] = useState<0 | 1 | 2>(1);
  const steps = [{ label: 'Game' }, { label: 'Players' }, { label: 'Options' }];
  return (
    <CatalogCard title="Steps" note="Game → Players → Options. The step you are on is orange, done steps turn green and lead back; the steps ahead do nothing.">
      <div className="catalog-tile-layout"><SegmentedControl label="Current step" value={at} options={stepAt} onChange={setAt} /></div>
      <div className="catalog-steps"><Steps steps={steps} at={at} onGo={i => setAt(i as 0 | 1 | 2)} /></div>
    </CatalogCard>
  );
}

const sampleGames: GameId[] = ['x01', 'cricket', 'atc', '121', 'killer', 'bobs27'];

function GameTiles() {
  const [game, setGame] = useState<GameId>('atc');
  return (
    <CatalogCard title="Game tiles" wide note="The picked game is the step's one orange tile; the game's icon sits faint in the corner.">
      <div className="catalog-games">
        {sampleGames.map(id => <GameTile key={id} game={id} name={GAMES[id].name} blurb={GAMES[id].blurb} on={id === game} onPick={() => setGame(id)} />)}
      </div>
    </CatalogCard>
  );
}

const roster = ['Ania Kowalska', 'Bartek', 'Kuba', 'Maksymilian Wierzbicki-Nowak', 'Ola'];

function PlayerTiles() {
  const [on, setOn] = useState<string[]>(['Ania Kowalska', 'Kuba']);
  const names = [...roster, 'Guest 1'];
  const faces = sampleFaces(names);
  const toggle = (n: string) => setOn(list => (list.includes(n) ? list.filter(x => x !== n) : [...list, n]));
  return (
    <CatalogCard title="Player tiles" wide note="A tap adds or takes out a player; guests say so under the name.">
      <div className="catalog-ptiles">
        {names.map((n, i) => <PlayerTile key={n} name={n} face={faces[i]} guest={n.startsWith('Guest')} on={on.includes(n)} onToggle={() => toggle(n)} />)}
        <button className="ptile dash" onClick={say('Guest name field opens.')}>+ Guest</button>
      </div>
    </CatalogCard>
  );
}

function ThrowFirstCard() {
  const [value, setValue] = useState<BullOff>('closest');
  const [players, setPlayers] = useState<1 | 2>(2);
  return (
    <CatalogCard title="Who throws first" note="One pick for every game. With one player the cards are off and say why.">
      <div className="catalog-tile-layout">
        <SegmentedControl label="Players picked" value={players} options={[{ value: 2, label: '2+ players' }, { value: 1, label: '1 player' }]} onChange={setPlayers} />
      </div>
      <div className="catalog-throw">
        <div className="caps" id="tf-label">Who throws first</div>
        <ThrowFirst value={value} options={THROW_FIRST} disabled={players < 2} onChange={setValue} />
      </div>
    </CatalogCard>
  );
}

function StepperCard() {
  const [lives, setLives] = useState(3);
  const [firstTo, setFirstTo] = useState(3);
  return (
    <CatalogCard title="Stepper" note="Numbers with a small range. A button at the end of the range is off.">
      <div className="catalog-option-rows">
        <StepperRow title="Lives" sub="Higher or Lower" value={lives} min={1} max={5} label="lives" onChange={setLives} />
        <StepperRow title="First to" sub="Legs to win" value={firstTo} min={1} max={11} label="legs" onChange={setFirstTo} />
      </div>
    </CatalogCard>
  );
}

export function NewMatchTab() {
  return (
    <div className="catalog-grid">
      <StepsCard />
      <StepperCard />
      <GameTiles />
      <PlayerTiles />
      <ThrowFirstCard />
    </div>
  );
}
