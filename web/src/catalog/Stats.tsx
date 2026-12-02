// Catalog tab: the parts of /stats, Compare and the match summary (docs/STATYSTYKI.md).
import { CompareTable } from '../components/Compare.tsx';
import type { Row } from '../components/Compare.tsx';
import { Button } from '../components/controls.tsx';
import { EmptyState } from '../components/primitives.tsx';
import { Stat, TrendChart } from '../components/StatParts.tsx';
import { DecidedStats } from './prototype/StatsProto.tsx';
import { CatalogCard, DAY, say } from './shared.tsx';

function Headline() {
  return (
    <CatalogCard title="Headline numbers" wide note="The main figures of a profile with the change against the previous window. Better is green, worse is red, the same is grey.">
      <div className="stat-grid main">
        <Stat main l="Average" v="58.2" delta={{ text: '▲ 2.4', tone: 'good' }} vs="vs previous 30 days" />
        <Stat main l="First 9" v="61.7" delta={{ text: '▼ 1.3', tone: 'bad' }} vs="vs previous 30 days" />
        <Stat main l="Checkout %" v="31%" delta={{ text: '= 0.0 pp', tone: 'flat' }} vs="vs previous 30 days" />
        <Stat main l="Average" v="54.0" noTrend="No trend for All time" />
      </div>
    </CatalogCard>
  );
}

function Tiles() {
  return (
    <CatalogCard title="Stat tiles" note="Data in grey and white; orange only for the one figure a tile is about.">
      <div className="stat-grid">
        <Stat l="Highest visit" v="140" s="12 Nov" hl />
        <Stat l="Bust rate" v="8%" s="11 of 140 visits" />
        <Stat l="Best leg" v="15" s="darts · 501" />
        <Stat l="60+" v="42%" />
        <Stat l="100+" v="9%" />
        <Stat l="Darts" v="1 284" />
      </div>
    </CatalogCard>
  );
}

const trend = [48.1, 52.4, 50.2, 55.8, 53.1, 57.9, 54.6, 59.3, 58.2, 61.0];

function Trend() {
  return (
    <CatalogCard title="Average trend" note="Match by match, with the window's Average dashed. Shown from 3 matches.">
      <TrendChart points={trend} avg={55.1} dates={trend.map((_, i) => Date.now() - (trend.length - i) * 2 * DAY)} />
    </CatalogCard>
  );
}

const rows: Row[] = [
  { label: 'Average', values: ['58.2', '46.3'], nums: [58.2, 46.3], better: 'higher' },
  { label: 'Checkout %', values: ['31%', '24%'], nums: [31, 24], better: 'higher' },
  { label: 'Bust rate', values: ['8%', '12%'], nums: [8, 12], better: 'lower' },
  { label: 'Highest visit', values: ['140', '100'], nums: [140, 100], better: 'higher' },
];
const rows3: Row[] = rows.map((r, i) => ({ ...r, values: [...r.values, ['51.0', '27%', '15%', '121'][i]], nums: [...r.nums!, [51, 27, 15, 121][i]] }));

function Compare() {
  return (
    <CatalogCard title="Compare" wide note="The match summary's comparison, in place colours: the better value gets its player's colour, the bars compare. The new Compare on /stats is in the card above.">
      <div className="catalog-compare">
        <CompareTable names={['Ania', 'Bartek']} rows={rows} />
        <CompareTable names={['Ania', 'Bartek', 'Kuba']} rows={rows3} left={[false, false, true]} />
      </div>
    </CatalogCard>
  );
}

function Empty() {
  return (
    <CatalogCard title="Empty state" note="No data is said in words with one action, never shown as zeros.">
      <EmptyState title="No matches yet" text="Play a match to see your numbers here." action={<Button variant="primary" onClick={say('New match opens.')}>New match</Button>} />
    </CatalogCard>
  );
}

// PROTOTYPE until built: the decided look (docs/STATYSTYKI.md, Nowy wygląd), from catalog/prototype/StatsProto.tsx.
function Decided() {
  return (
    <CatalogCard title="New stats, profile, Compare and avatar" wide note="Decided, not built yet: /stats with player cards, This month and record podiums; the profile with the colour fade; Compare with bars on a real scale; the avatar configurator. Fake data.">
      <DecidedStats />
    </CatalogCard>
  );
}

export function StatsTab() {
  return (
    <div className="catalog-grid">
      <Decided />
      <Headline />
      <Tiles />
      <Trend />
      <Compare />
      <Empty />
    </div>
  );
}
