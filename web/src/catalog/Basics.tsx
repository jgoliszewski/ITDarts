// Catalog tab: controls, statuses, feedback and the small parts every screen uses.
import { useState } from 'react';
import { GAME_GROUPS } from '../../../games/index.ts';
import { Avatar, AvatarChip, RematchLabel } from '../components/Avatar.tsx';
import { playerColor } from '../components/Compare.tsx';
import { Button, IconButton, SegmentedControl, StatusPill, TextField } from '../components/controls.tsx';
import { GameIcon } from '../components/GameIcon.tsx';
import { Pips } from '../components/PlayerRow.tsx';
import { Dialog, Dropdown, Icon, Presence, toast } from '../components/primitives.tsx';
import { sampleFaces } from './faces.ts';
import { CatalogCard } from './shared.tsx';

const formats = [{ value: 'legs', label: 'Legs' }, { value: 'sets', label: 'Sets' }] as const;
const players = [{ value: 'ania', label: 'Ania' }, { value: 'bartek', label: 'Bartek' }, { value: 'kuba', label: 'Kuba' }];
const showSuccess = (text: string) => toast({ text });
const showError = () => toast({ text: 'Board offline. You can still enter darts by hand.', kind: 'error' });

function Actions({ onDialog }: { onDialog: (d: 'end' | 'board') => void }) {
  return (
    <CatalogCard title="Actions" note="One orange button per screen. Danger is red on dark red. Off buttons say why next to them.">
      <div className="catalog-row">
        <Button variant="primary" onClick={() => showSuccess('Match started.')}>Start match</Button>
        <Button onClick={() => showSuccess('Last dart undone.')}>{Icon.undo()}Undo</Button>
        <IconButton label="Board panel" onClick={() => onDialog('board')}>{Icon.board()}</IconButton>
      </div>
      <div className="catalog-row">
        <Button variant="ghost" onClick={() => showSuccess('Changes cancelled.')}>Cancel</Button>
        <Button variant="danger" onClick={() => onDialog('end')}>End match</Button>
        <Button disabled>Next leg</Button>
      </div>
    </CatalogCard>
  );
}

function Fields() {
  const [format, setFormat] = useState<'legs' | 'sets'>('legs');
  const [player, setPlayer] = useState('ania');
  const [guest, setGuest] = useState('');
  return (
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
  );
}

function Feedback({ onDialog }: { onDialog: (d: 'end' | 'board') => void }) {
  return (
    <CatalogCard title="Board status and feedback" note="The board's status in the header, a dialog for a question, toasts for what just happened.">
      <div className="catalog-row">
        <StatusPill tone="ready">Ready</StatusPill>
        <StatusPill tone="takeout">Removing darts</StatusPill>
        <StatusPill tone="offline">Board offline</StatusPill>
      </div>
      <div className="catalog-row">
        <Button onClick={() => onDialog('end')}>Open dialog</Button>
        <Button onClick={() => showSuccess('Dart corrected.')}>Show toast</Button>
        <Button variant="ghost" onClick={showError}>Show error</Button>
      </div>
    </CatalogCard>
  );
}

const people = ['Ania Kowalska', 'Anna Nowak', 'Bartek', 'Kuba G.', 'Żaneta', 'Ola'];

function SmallParts() {
  const faces = sampleFaces(people);
  return (
    <CatalogCard title="Avatars and legs" note="Each player's own avatar (initials, an icon or a character) in their own colour; grey without one, all grey once left. A ring in the place colour on Leg won / Match won.">
      <div className="catalog-row">
        {people.map((n, i) => <Avatar key={n} a={faces[i]} name={n} left={i === 5} />)}
        <Avatar a={{ kind: 'initials', color: null, text: 'EW' }} name="Ewa" />
        <Avatar a={faces[0]} name={people[0]} ring={playerColor(1)} size="64px" />
      </div>
      <div className="catalog-row">
        <AvatarChip a={faces[0]} name={people[0]} value={17} />
        <AvatarChip a={faces[2]} name={people[2]} value={4} />
        <AvatarChip a={faces[5]} name={people[5]} value={12} left />
      </div>
      <div className="catalog-row catalog-pips">
        <span>Legs won</span><Pips won={0} of={3} /><Pips won={2} of={3} /><Pips won={4} of={7} />
      </div>
      <div className="catalog-row"><Button>{<RematchLabel players={people.slice(0, 5).map(name => ({ name }))} />}</Button></div>
    </CatalogCard>
  );
}

function GameIcons() {
  return (
    <CatalogCard title="Game icons" wide note="Line icons on a 24 grid, one per game, in the game groups' order.">
      <div className="catalog-icons">
        {GAME_GROUPS.flatMap(g => g.ids).map(id => (
          <div key={id} className="catalog-icon"><GameIcon game={id} size={32} /><span>{id}</span></div>
        ))}
      </div>
    </CatalogCard>
  );
}

export function BasicsTab() {
  const [dialog, setDialog] = useState<'end' | 'board' | null>(null);
  const close = () => setDialog(null);
  return (
    <div className="catalog-grid">
      <Actions onDialog={setDialog} />
      <Fields />
      <Feedback onDialog={setDialog} />
      <SmallParts />
      <GameIcons />
      <Presence>
        {dialog === 'end' && <Dialog title="End match?" onClose={close}
          actions={<>
            <Button onClick={close}>Cancel</Button>
            <Button variant="danger" onClick={() => { close(); showSuccess('Match ended.'); }}>End match</Button>
          </>}>
          <p>This will end the current match.</p>
        </Dialog>}
        {dialog === 'board' && <Dialog title="Board panel" onClose={close} actions={<Button onClick={close}>Close</Button>}>
          <div className="catalog-row"><StatusPill tone="ready">Ready</StatusPill></div>
        </Dialog>}
      </Presence>
    </div>
  );
}
