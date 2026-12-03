// Catalog tab: what opens over the screens, the real components on states saved from a real hub (screens/capture.ts).
import { useEffect, useState } from 'react';
import type { GameId } from '../../../games/index.ts';
import { GAMES } from '../../../games/index.ts';
import type { ClientState, Command, LiveMatch, LobbyRecord } from '../../../server/protocol.ts';
import { BugDialog, CloseAppDialog, EndMatchDialog, Menu } from '../App.tsx';
import { BullOffPanel } from '../components/BullOff.tsx';
import { HowToButton, HowToOverlay, HowToScreen } from '../components/HowTo.tsx';
import { RemoveDialog } from '../components/RemoveDialog.tsx';
import { Logo, Presence, act, toast } from '../components/ui.tsx';
import { showState } from '../net.ts';
import { BoardPanel } from '../screens/BoardPanel.tsx';
import { AttemptDialog } from '../screens/Lobby.tsx';
import { API, SCREENS } from './screens/states.ts';
import type { Layout } from './shared.tsx';
import { CatalogCard, CatalogPopup, Examples, LayoutSwitch, say } from './shared.tsx';

const at = (id: string) => SCREENS.find(s => s.id === id)!.state;
const LOBBY = at('lobby');
const PHONE = { ...LOBBY, you: { ...LOBBY.you, isLocal: false } };
const NOW = Date.now();

// Commands only say what they would send; a card may also listen, to close what the command closes in the app.
const heard = new Set<(cmd: Command) => void>();
showState(LOBBY, cmd => {
  toast({ text: `Sends ${cmd.type}` });
  heard.forEach(on => on(cmd));
});
function useHeard(on: (cmd: Command) => void) {
  useEffect(() => {
    heard.add(on);
    return () => void heard.delete(on);
  }, [on]);
}

const BULL = SCREENS.filter(s => s.id.startsWith('bulloff')).map(s => ({ label: s.label.replace('Bull-off · ', ''), m: s.state.match! }));
const bullPanel = (m: LiveMatch) => <BullOffPanel m={m} b={m.view.bullOff!} picks />;

/** Three players: a takeout, a tie of two, their rethrow and the decision. */
function BullOffCard() {
  const [layout, setLayout] = useState<Layout>('scoreboard');
  const [open, setOpen] = useState<(typeof BULL)[number] | null>(null);
  const [shown, setShown] = useState(BULL[0]);
  return (
    <CatalogCard title="Bull-off" note="Who starts: the darts close up, the order, and the pilot's “X starts” when detection gets it wrong.">
      <LayoutSwitch label="Bull-off layout" value={layout} onChange={setLayout} />
      <Examples label="Bull-off" items={BULL} shown={shown} popup={layout === 'scoreboard'} onPick={x => (layout === 'scoreboard' ? setOpen(x) : setShown(x))} />
      {layout === 'pilot' && <div className="catalog-pilot-frame"><div className="box p-bull">{bullPanel(shown.m)}</div></div>}
      <Presence>{open && (
        <CatalogPopup key={open.label} label={`Bull-off · ${open.label}`} onClose={() => setOpen(null)}>
          <div className="bulloff-card">{bullPanel(open.m)}</div>
        </CatalogPopup>
      )}</Presence>
    </CatalogCard>
  );
}

const RECORDS = API['/api/lobby/records'] as LobbyRecord[];
const ATTEMPTS = [
  { label: 'Solo record', record: RECORDS.find(r => !r.coop)! },
  { label: 'Co-op record', record: RECORDS.find(r => r.coop)! },
  // A big team on the podium and a value with its label first (“Target 121”).
  { label: 'Co-op 121, teams of 3 and 5', record: { ...RECORDS.find(r => r.coop)!, game: '121' as const, title: '121', value: 'Target 121', who: 'Ania & Bartek & Ewa', chase: [{ who: 'Kuba & Ola & Zosia & Ewa & Bartek', value: 'Target 101' }] } },
];

function AttemptCard() {
  const [open, setOpen] = useState<(typeof ATTEMPTS)[number] | null>(null);
  return (
    <CatalogCard title="Record attempt" note="A record tile in the lobby: the record and its podium on the record panel (graphite in dark, light orange in light), the team fills in as players are picked. The game and options are the record's.">
      <Examples label="Record attempt" items={ATTEMPTS} popup onPick={setOpen} />
      <Presence>{open && (
        <AttemptDialog key={open.label} record={open.record} players={LOBBY.players.filter(p => !p.archived)} onClose={() => setOpen(null)}
          onStart={async cmd => (await act(cmd)).ok} />
      )}</Presence>
    </CatalogCard>
  );
}

const as = (s: ClientState, isPilot: boolean, isLocal: boolean): ClientState => ({ ...s, you: { ...s.you, isPilot, isLocal } });
const MENUS = [
  { label: 'Pilot in a match', s: as(at('x01-2'), true, true), wide: true },
  { label: 'Pilot in the lobby', s: as(LOBBY, true, true), wide: true },
  { label: 'Pilot on a phone', s: as(LOBBY, true, false), wide: false },
  { label: 'Watching', s: as(at('x01-2'), false, false), wide: false },
];

function MenuCard() {
  const [open, setOpen] = useState<(typeof MENUS)[number] | null>(null);
  return (
    <CatalogCard title="Menu" note="Sound and light as switch tiles with the volume and Effects; the match's actions as outlined tiles; Report a bug quiet, End match red. A device that only watches can take control.">
      <Examples label="Menu" items={MENUS} popup onPick={setOpen} />
      <Presence>{open && <Menu key={open.label} s={open.s} wide={open.wide} onClose={() => setOpen(null)} open={what => toast({ text: `Opens ${what}` })} />}</Presence>
    </CatalogCard>
  );
}

const phase = (game: GameId) => ({ game, view: { phase: 'throwing' } }) as unknown as LiveMatch;
const ENDS = [
  { label: 'End match', m: at('x01-2').match },
  { label: 'End · Random Checkouts', m: phase('randomco') },
  { label: 'End · Catch 40', m: phase('catch40') },
  { label: "End · Bob's 27", m: phase('bobs27') },
  { label: 'Close the app', m: null },
  { label: 'Report a bug', m: null },
];

function EndCard() {
  const [open, setOpen] = useState<(typeof ENDS)[number] | null>(null);
  const close = () => setOpen(null);
  const dialog = (x: (typeof ENDS)[number]) => {
    if (x.label === 'Close the app') return <CloseAppDialog key={x.label} onClose={close} />;
    if (x.label === 'Report a bug') return <BugDialog key={x.label} where="catalog" onClose={close} />;
    return <EndMatchDialog key={x.label} m={x.m} onClose={close} onEnd={save => { close(); toast({ text: save ? 'Saved to stats.' : 'Discarded.' }); }} />;
  };
  return (
    <CatalogCard title="End, close and report" note="From the menu. Ending a match that isn't over asks whether its darts count; the games that end on Save say so.">
      <Examples label="End, close and report" items={ENDS} popup onPick={setOpen} />
      <Presence>{open && dialog(open)}</Presence>
    </CatalogCard>
  );
}

const REMOVES = [
  { label: 'X01 · 5 players', m: at('x01-5').match!, player: 4 },
  { label: 'Shanghai · 3 players', m: at('shanghai').match!, player: 1 },
  { label: 'Two players left', m: at('x01-2').match!, player: 1 },
];

function RemoveCard() {
  const [open, setOpen] = useState<(typeof REMOVES)[number] | null>(null);
  return (
    <CatalogCard title="Remove a player" note="The pilot taps a player's row. X01 offers the leg and the match, the other games the match; with two left only End match.">
      <Examples label="Remove a player" items={REMOVES} popup onPick={setOpen} />
      <Presence>{open && <RemoveDialog key={open.label} m={open.m} player={open.player} onClose={() => setOpen(null)} onEndMatch={say('End match asks.')} />}</Presence>
    </CatalogCard>
  );
}

const HOWTO = (['x01', 'cricket', 'killer', 'atc', 'randomco'] as GameId[]).map(game => ({ label: GAMES[game].name, game, options: GAMES[game].normalizeOptions({}) }));

/** The kiosk shows it over the lobby or the match until the pilot or the first dart closes it; the pilot reads it full screen. */
function HowToCard() {
  const [layout, setLayout] = useState<Layout>('scoreboard');
  const [open, setOpen] = useState<(typeof HOWTO)[number] | null>(null);
  useHeard(cmd => { if (cmd.type === 'showHowTo' && cmd.game === null) setOpen(null); });
  return (
    <CatalogCard title="How to play" note="The game's own text in a fixed layout. On the pilot “Show on screen” puts it on the big screen.">
      <LayoutSwitch label="How to play layout" value={layout} onChange={setLayout} />
      <Examples label="How to play" items={HOWTO} popup onPick={setOpen} />
      <div className="catalog-row"><HowToButton onClick={say('Opens How to play.')} /><HowToButton compact onClick={say('Opens How to play.')} /></div>
      <Presence>{open && (layout === 'scoreboard'
        ? <div key={open.label} className="catalog-modal-host"><HowToOverlay s={{ ...LOBBY, howTo: { game: open.game, options: open.options } }} /></div>
        : <HowToScreen key={open.label} game={open.game} options={open.options} onClose={() => setOpen(null)} />)}</Presence>
    </CatalogCard>
  );
}

const board = (b: Partial<ClientState['board']>, boardTest: number | null = null) => ({ ...LOBBY, boardTest, board: { ...LOBBY.board, ...b } });
const HEAT = at('summary').summary!.heat[0].darts;
// Newest first, as the server keeps it.
const LOG = HEAT.slice(-14).map(([x, y], i) => ({ text: 'Throw detected', at: NOW - (14 - i) * 9_000, coords: { x, y } })).reverse();
const BOARDS = [
  { label: 'Connected', s: board({ log: LOG.slice(0, 3), lastEvent: LOG[0] }) },
  { label: 'Offline', s: board({ connected: false, version: null }) },
  { label: 'Calibrating', s: board({ busy: { action: 'calibrate', since: NOW - 20_000 } }) },
  { label: 'Fake board', s: board({ fake: true, address: 'localhost:3180' }) },
  { label: 'Test board', s: board({ log: LOG, lastEvent: LOG[0] }, NOW - 200_000) },
];

/** The board panel: a popup on the kiosk, a screen on the pilot; Test board is a switch under the board in both. */
function BoardCard() {
  const [layout, setLayout] = useState<Layout>('scoreboard');
  const [open, setOpen] = useState<ClientState | null>(null);
  const [shown, setShown] = useState(BOARDS[0].s);
  const test = (on: boolean) => (s: ClientState | null) => s && { ...s, boardTest: on ? NOW - 200_000 : null, board: { ...s.board, log: on ? LOG : s.board.log } };
  useHeard(cmd => {
    if (cmd.type !== 'boardTest') return;
    setOpen(test(cmd.on));
    setShown(s => test(cmd.on)(s)!);
  });
  const pilot = (s: ClientState) => ({ ...s, you: PHONE.you });
  return (
    <CatalogCard title="Board panel" note="The board with the darts it sees, Test board under it; the state, the facts and the actions as tiles. Calibrate and Restart ask first.">
      <LayoutSwitch label="Board panel layout" value={layout} onChange={setLayout} />
      <Examples label="Board panel" items={BOARDS} shown={BOARDS.find(x => x.s === shown)} popup={layout === 'scoreboard'}
        onPick={x => (layout === 'scoreboard' ? setOpen(x.s) : setShown(x.s))} />
      {layout === 'pilot' && <div className="catalog-phone-frame"><BoardPanel s={pilot(shown)} wide={false} onClose={say('Back to the match.')} onShowQr={say('Shows the QR.')} /></div>}
      <Presence>{open && (
        <div className="catalog-modal-host"><BoardPanel s={open} wide onClose={() => setOpen(null)} onShowQr={say('Shows the QR.')} /></div>
      )}</Presence>
    </CatalogCard>
  );
}

const BANNERS: { where: string; text: string; info?: boolean; done?: boolean; phone?: boolean }[] = [
  { where: 'Lobby, board offline', text: `Board offline · check Board Manager on ${LOBBY.board.address}` },
  { where: 'Match, board offline', text: 'Board offline · tap a dart to enter it by hand' },
  { where: 'Pilot in a match, board offline', text: 'Board offline · enter darts by hand', phone: true },
  { where: 'Lobby, every few matches', text: 'Rotate the board 3 sectors', info: true, done: true },
  { where: 'Pilot, during a takeout', text: "Removing darts… don't throw yet", info: true, phone: true },
  { where: 'Any screen, top, while the server is away', text: 'Lost connection to ITDarts · reconnecting…' },
];

function BannersCard() {
  return (
    <CatalogCard title="Banners" wide note="A strip under the header: red when something is down, amber when the room has to do something.">
      <div className="catalog-banners">
        {BANNERS.map(b => (
          <figure key={b.where} className={b.phone ? 'phone-width' : ''}>
            <div className={`banner ${b.info ? 'info' : ''}`} style={b.phone ? { borderRadius: 16 } : undefined}>
              {b.text}{b.done && <button className="btn banner-btn" onClick={say('Sends boardRotated')}>Done</button>}
            </div>
            <figcaption>{b.where}</figcaption>
          </figure>
        ))}
      </div>
    </CatalogCard>
  );
}

function LoadingCard() {
  return (
    <CatalogCard title="Loading" note="Before the first state arrives: the logo and what the app waits for.">
      <div className="catalog-loading">
        {['Connecting to ITDarts…', 'Loading…'].map(text => <div key={text} className="center-msg"><Logo /><p>{text}</p></div>)}
      </div>
    </CatalogCard>
  );
}

const TOASTS: { label: string; run: () => void }[] = [
  { label: 'Took control', run: () => toast({ text: 'Kuba’s phone took control', action: { label: 'Take back', run: say('Sends takeControl') }, ms: 8000 }) },
  { label: 'Match resumed', run: () => toast({ text: 'Match resumed after a restart', action: { label: 'End match', run: say('End match asks.') }, ms: 10000 }) },
  { label: 'Player archived', run: () => toast({ text: 'Ola archived', action: { label: 'Undo', run: say('Ola restored') } }) },
  { label: 'Bug reported', run: () => toast({ text: 'Bug reported. Thanks!' }) },
  { label: 'Error', run: () => toast({ text: 'At most 8 players', kind: 'error' }) },
];

function ToastsCard() {
  return (
    <CatalogCard title="Toasts in the app" note="What just happened, at the bottom; an action when it can be undone or taken back. Errors in red.">
      <Examples label="Toasts" items={TOASTS} onPick={t => t.run()} />
    </CatalogCard>
  );
}

export function PopupsTab() {
  return (
    <div className="catalog-grid">
      <BullOffCard />
      <AttemptCard />
      <MenuCard />
      <EndCard />
      <RemoveCard />
      <HowToCard />
      <BoardCard />
      <LoadingCard />
      <BannersCard />
      <ToastsCard />
    </div>
  );
}
