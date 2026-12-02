// Catalog tab: the boards. The hero board of the games with a board, and the read-only board under the test board and the heatmap.
import { DOT, coordsSpot } from '../components/Dartboard.tsx';
import { Heatmap } from '../components/Heatmap.tsx';
import { HeroBoard, TargetBoard } from '../components/HeroBoard.tsx';
import type { BoardTargets } from '../components/targets.ts';
import { boardOf, ticks } from '../components/targets.ts';
import type { BoardMatch } from '../screens/boardTargets.ts';
import { boardTargets } from '../screens/boardTargets.ts';
import { SCREENS } from './screens/states.ts';
import { CatalogCard } from './shared.tsx';

interface Example { label: string; board: BoardTargets; darts: { dart: { n: number; m: 1 | 2 | 3 }; good: boolean; coords?: { x: number; y: number } }[] }

/** A board from a saved screen, as the scoreboard draws it. */
function fromScreen(id: string, label: string): Example {
  const m = SCREENS.find(s => s.id === id)!.state.match as BoardMatch;
  const v = m.view;
  return { label, board: boardTargets(m).board, darts: v.visit.darts.map((d, i) => ({ dart: d.dart, good: v.visit.good[i], coords: d.coords })) };
}

const EXAMPLES: Example[] = [
  fromScreen('atc', 'ATC · target 7'),
  { label: 'ATC Trebles · target 3', darts: [], board: boardOf({ state: 'off' }, [[1, { state: 'done' }], [2, { state: 'done' }], [3, { state: 'target', ring: 3 }]]) },
  fromScreen('cricket', 'Cricket'),
  fromScreen('shanghai', 'Shanghai · round 2'),
  {
    label: 'Killer', darts: [],
    board: boardOf({ state: 'none' }, [[20, { state: 'target', ring: 2, ticks: ticks(2) }], [3, { state: 'danger', ring: 2, ticks: ticks(3) }], [11, { state: 'danger', ring: 2, ticks: ticks(1) }], [6, { state: 'closedAll' }]]),
  },
];

/** The X01 match on the saved screens: both players' darts. */
const report = SCREENS.find(x => x.id === 'summary')!.state.summary!;
const HEAT = report.names.map((name, i) => ({ name, color: i ? '#3FA9F5' : '#F58224', heat: report.heat[i] }));

export function BoardTab() {
  return (
    <div className="catalog-grid">
      <CatalogCard title="Hero board" wide note="The real board in full colour, the same as the input board. The orange outline and the number band say what counts; a sector closed by everyone is hatched.">
        <div className="catalog-boards">
          {EXAMPLES.map(e => (
            <figure key={e.label}>
              <HeroBoard board={e.board} darts={e.darts} label={e.label} />
              <figcaption>{e.label}</figcaption>
            </figure>
          ))}
        </div>
      </CatalogCard>
      <CatalogCard title="Test board" note="The hero board with no targets: the darts of a board test, the last one orange.">
        <div className="catalog-board-one">
          <TargetBoard label="Darts thrown in the test">
            {HEAT[0].heat.darts.map(([x, y], i, all) => {
              const [sx, sy] = coordsSpot(x, y), last = i === all.length - 1;
              return <circle key={i} cx={sx} cy={sy} r={last ? DOT + 3 : DOT} fill={last ? '#F58224' : '#FFFFFF'} stroke="#0A0A0B" strokeWidth="2" />;
            })}
          </TargetBoard>
        </div>
      </CatalogCard>
      <CatalogCard title="Heatmap" note="The hero board with no targets under the heat of the match summary and the stats; with two players a line splits it.">
        <div className="catalog-board-one"><Heatmap players={HEAT} /></div>
      </CatalogCard>
    </div>
  );
}
