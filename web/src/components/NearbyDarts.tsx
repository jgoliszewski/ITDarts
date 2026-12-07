import { BOARD_ORDER, label, type Dart } from '../../../games/darts.ts';
import { t } from '../i18n.ts';
import { arc, dartboardFieldColors, pt } from './Dartboard.tsx';

// The inner part is wider than on a physical board to keep all nine fields easy to tap.
const bands = [[199, 243, 2], [160, 199, 1], [120, 160, 3]] as const;
const step = 25;

export function NearbyDarts({ cur, onPick }: { cur: Dart; onPick: (dart: Dart) => void }) {
  const index = Math.max(0, BOARD_ORDER.indexOf(cur.n));
  const count = BOARD_ORDER.length;
  const numbers = [-1, 0, 1].map(offset => BOARD_ORDER[(index + offset + count) % count]);
  const fields = numbers.flatMap((n, i) => {
    const angle = (i - 1) * step;
    return bands.map(([inner, outer, m]) => ({
      dart: { n, m },
      label: label({ n, m }),
      path: arc(inner, outer, angle - step / 2, angle + step / 2),
      center: pt((inner + outer) / 2, angle),
    }));
  });
  const active = fields.find(f => f.dart.n === cur.n && f.dart.m === cur.m);
  return (
    <svg className="nearby-wedge" viewBox="-166 -274 332 185" role="group" aria-label={t('Nearby dart fields')}>
      <path d={arc(243, 265, -1.5 * step, 1.5 * step)} fill={dartboardFieldColors({ n: 20, m: 1 }).fill} />
      {numbers.map((n, i) => {
        const [x, y] = pt(254, (i - 1) * step);
        return <text key={n} className="wedge-number" data-read={n === cur.n || undefined} x={x} y={y} aria-hidden="true">{n}</text>;
      })}
      {fields.map(f => {
        const { fill, ink } = dartboardFieldColors(f.dart);
        return (
          <g key={f.label}>
            <path className="wedge-cell" d={f.path} fill={fill} role="button" tabIndex={0} aria-label={f.label}
              aria-pressed={active === f} onClick={() => onPick(f.dart)} onKeyDown={event => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                onPick(f.dart);
              }} />
            <text className="wedge-label" x={f.center[0]} y={f.center[1]} fill={ink} aria-hidden="true">{f.label}</text>
          </g>
        );
      })}
      {active && <path className="wedge-outline" d={active.path} aria-hidden="true" />}
    </svg>
  );
}
