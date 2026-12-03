import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-800.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '../styles.css';
import './catalog.css';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { SegmentedControl, SegmentedTabs } from '../components/controls.tsx';
import { Logo, Toasts } from '../components/primitives.tsx';
import { BasicsTab } from './Basics.tsx';
import { BoardTab } from './Board.tsx';
import { DartsTab } from './Darts.tsx';
import { GameEndTab } from './GameEnd.tsx';
import { MatchTab } from './Match.tsx';
import { NewMatchTab } from './NewMatch.tsx';
import { PopupsTab } from './Popups.tsx';
import { RecordsTab } from './Records.tsx';
import { ScreensTab, screenPage } from './Screens.tsx';
import { StatsTab } from './Stats.tsx';
import { StatsProto } from './prototype/StatsProto.tsx';
import { EffectsProto } from './prototype/EffectsProto.tsx';
import { AvatarsInApp, patchAvatars } from './prototype/AvatarsInApp.tsx';
import { HomeProto } from './prototype/HomeProto.tsx';
import { NewMatchProto } from './prototype/NewMatchProto.tsx';

const themes = [{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }] as const;

type Theme = (typeof themes)[number]['value'];
type Tab = 'basics' | 'darts' | 'board' | 'match' | 'end' | 'records' | 'new' | 'stats' | 'popups' | 'screens';
const tabs: { value: Tab; label: string; about: string; body: (theme: Theme) => ReactNode }[] = [
  { value: 'basics', label: 'Basics', about: 'Buttons, fields, statuses, dialogs, toasts, avatars and game icons.', body: () => <BasicsTab /> },
  { value: 'darts', label: 'Darts', about: 'Dart tiles and the window to add or fix a dart.', body: () => <DartsTab /> },
  { value: 'board', label: 'Board', about: 'The board in full colour: in the hero of the games with a board, under the test board and under the heatmap.', body: () => <BoardTab /> },
  { value: 'match', label: 'Match', about: 'The hero, player rows, the turn summary, the action row and the record pills.', body: () => <MatchTab /> },
  { value: 'end', label: 'Game end', about: 'Leg and match end, a new record and the record screen.', body: () => <GameEndTab /> },
  { value: 'records', label: 'Records', about: 'The lobby’s record tiles and the records modal.', body: () => <RecordsTab /> },
  { value: 'new', label: 'New match', about: 'Steps, game and player tiles, who throws first and the stepper.', body: () => <NewMatchTab /> },
  { value: 'stats', label: 'Stats', about: 'Headline numbers, tiles, the trend, Compare and the empty state.', body: () => <StatsTab /> },
  { value: 'popups', label: 'Popups', about: 'What opens over the screens: bull-off, record attempt, menu and its dialogs, removing a player, How to play, the board panel, banners, loading and toasts.', body: () => <PopupsTab /> },
  { value: 'screens', label: 'Screens', about: 'Whole screens on the scoreboard and the phone, for states from real matches.', body: theme => <ScreensTab theme={theme} /> },
];

/** The tab from the address: `#match`; the dart editor link opens Darts. */
function startTab(): Tab {
  const hash = location.hash.slice(1);
  if (tabs.some(t => t.value === hash)) return hash as Tab;
  return new URLSearchParams(location.search).has('dart-editor') ? 'darts' : 'basics';
}

function Catalog() {
  const [theme, setTheme] = useState<Theme>('dark');
  const [tab, setTab] = useState<Tab>(startTab);
  const changeTheme = (next: typeof theme) => {
    document.documentElement.dataset.theme = next;
    setTheme(next);
  };
  useEffect(() => {
    const onHash = () => setTab(startTab());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const changeTab = (next: Tab) => {
    history.replaceState(null, '', `#${next}`);
    setTab(next);
  };
  const current = tabs.find(t => t.value === tab)!;

  return (
    <div className={tab === 'screens' || tab === 'board' ? 'catalog full' : 'catalog'}>
      <header className="catalog-header">
        <Logo />
      </header>
      {/* Floats in the bottom right corner, so the theme can change wherever the page is scrolled to. */}
      <div className="catalog-theme"><SegmentedControl label="Theme" value={theme} options={themes} onChange={changeTheme} /></div>
      <div className="catalog-title">
        <h1>Components</h1>
        <p>Graphite · Soft</p>
      </div>
      <div className="catalog-tabs">
        <SegmentedTabs id="catalog" label="Component groups" value={tab} options={tabs} onChange={changeTab} />
      </div>
      <main id={`catalog-panel-${tab}`} role="tabpanel" aria-labelledby={`catalog-tab-${tab}`} className="catalog-panel">
        <p className="catalog-about">{current.about}</p>
        {current.body(theme)}
      </main>
      <Toasts />
    </div>
  );
}

// `?screen=` is one frame of the Screens tab: the app itself, not the catalog.
const params = new URLSearchParams(location.search);
const screen = params.get('screen');
// PROTOTYPE, throwaway: `?prototype=stats`, `?prototype=avatars`, `?prototype=effects`, `?prototype=newmatch` and `?prototype=home` (catalog/prototype/).
const proto = params.get('prototype');
createRoot(document.getElementById('root')!).render(proto === 'stats' ? <StatsProto /> : proto === 'effects' ? <EffectsProto /> : proto === 'newmatch' ? <NewMatchProto /> : proto === 'home' ? <HomeProto /> : proto === 'avatars' ? <AvatarsInApp /> : screen ? screenPage(screen, params.get('theme') ?? 'dark') : <Catalog />);
// The decided avatars (docs/UI.md, Własne awatary) are not built yet: the catalog and its screens show them by patching.
if (!proto) patchAvatars(params);
