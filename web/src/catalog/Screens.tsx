// Catalog tab: whole screens. Each frame is the real app (App.tsx) on a state saved from a real hub (screens/capture.ts),
// at the kiosk's and the phone's own size, scaled down to fit.
import { useLayoutEffect, useRef, useState } from 'react';
import type { Command, Lang } from '../../../server/protocol.ts';
import type { GameId } from '../../../games/index.ts';
import { GAMES } from '../../../games/index.ts';
import { App } from '../App.tsx';
import { SegmentedControl } from '../components/controls.tsx';
import { toast } from '../components/primitives.tsx';
import { showState } from '../net.ts';
import type { Step } from '../screens/Setup.tsx';
import { Setup } from '../screens/Setup.tsx';
import { API, SCREENS } from './screens/states.ts';
import { CatalogCard, Examples } from './shared.tsx';

// New match is the Pilot's own screen, not a hub state: the lobby's state with the wizard open on a step.
const SETUP: { id: string; label: string; game: GameId; step: Step; picked: number }[] = [
  { id: 'setup-game', label: 'New match · Game', game: 'x01', step: 'game', picked: 0 },
  { id: 'setup-players-0', label: 'Players · none', game: 'x01', step: 'players', picked: 0 },
  { id: 'setup-players', label: 'Players · 2', game: 'x01', step: 'players', picked: 2 },
  { id: 'setup-players-cricket', label: 'Players · Cricket 1', game: 'cricket', step: 'players', picked: 1 },
  { id: 'setup-options', label: 'Options · X01', game: 'x01', step: 'options', picked: 2 },
  { id: 'setup-options-cricket', label: 'Options · Cricket 4', game: 'cricket', step: 'options', picked: 4 },
  { id: 'setup-options-killer', label: 'Options · Killer 6', game: 'killer', step: 'options', picked: 6 },
  { id: 'setup-options-atc', label: 'Options · ATC solo', game: 'atc', step: 'options', picked: 1 },
];
const ALL = [...SCREENS, ...SETUP];

const frameUrl = (id: string, theme: string, lang: Lang) => `?screen=${id}&theme=${theme}&lang=${lang}`;

/** The frame's page: the app on one saved state. Commands only say what they would send; the lobby's fetches get the saved answers. */
export function screenPage(id: string, theme: string, lang: Lang) {
  const setup = SETUP.find(s => s.id === id);
  const screen = SCREENS.find(s => s.id === (setup ? 'lobby' : id)) ?? SCREENS[0];
  document.documentElement.dataset.theme = theme;
  const real = window.fetch;
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.pathname + input.search : input.url;
    return url in API ? Promise.resolve(new Response(JSON.stringify(API[url]))) : real(input, init);
  };
  // The saved state holds the games' sentences in English; only the client's own texts follow the switch.
  showState({ ...screen.state, lang }, (cmd: Command) => toast({ text: `Sends ${cmd.type}` }));
  if (!setup) return <App />;
  const roster = screen.state.players.slice(0, setup.picked).map(p => ({ playerId: p.id, name: p.name }));
  return <Setup s={screen.state} preset={{ game: setup.game, options: GAMES[setup.game].defaults }} start={{ step: setup.step, roster }} onClose={() => toast({ text: 'Closes New match' })} />;
}

/** An iframe at the device's size, scaled to the width of its box. */
export function Frame({ src, w, h, title }: { src: string; w: number; h: number; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div ref={box} className="screen-frame" style={{ aspectRatio: `${w} / ${h}` }}>
      <iframe title={title} src={src} width={w} height={h} style={{ transform: `scale(${scale})` }} />
    </div>
  );
}

export function ScreensTab({ theme }: { theme: string }) {
  const [shown, setShown] = useState<(typeof ALL)[number]>(SCREENS[0]);
  const [lang, setLang] = useState<Lang>('en');
  const src = frameUrl(shown.id, theme, lang);
  return (
    <CatalogCard title={shown.label} wide note={<>The app itself on a state from a real match. Taps say what they would send. <a href={src} target="_blank" rel="noreferrer">Open full size</a></>}>
      <Examples label="Screens" items={ALL} shown={shown} onPick={setShown} />
      <SegmentedControl<Lang> label="Language" value={lang} options={[{ value: 'en', label: 'English' }, { value: 'pl', label: 'Polski' }]} onChange={setLang} />
      <div className="screen-pair">
        <Frame key={`k-${src}`} src={src} w={1920} h={1080} title={`${shown.label} · scoreboard`} />
        <Frame key={`p-${src}`} src={src} w={390} h={844} title={`${shown.label} · pilot`} />
      </div>
    </CatalogCard>
  );
}
