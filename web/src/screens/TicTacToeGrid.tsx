// Tic-Tac-Toe's scene (docs/GRY.md#tic-tac-toe, mockup D7 A): the 3×3 grid, a free square shows its board number, a taken one
// the team's mark in the team colour with the number in the corner, a square stolen this visit an outline and a tag.
import type { CSSProperties } from 'react';
import { SIDE_MARK } from '../../../games/tictactoe.ts';
import { t } from '../i18n.ts';
import type { MiniMatch } from '../match.ts';

type TicTacToeMatch = Extract<MiniMatch, { game: 'tictactoe' }>;

export function TicTacToeGrid({ m }: { m: TicTacToeMatch }) {
  const v = m.view;
  return (
    <div className="ttt">
      <div className="ttt-grid">
        {v.grid.map((n, k) => {
          const o = v.owner[k];
          const stolen = v.stolen.includes(k);
          return o === null
            ? <div key={k} className="sq"><span className="sn num">{n}</span></div>
            : (
              <div key={k} className={`sq own ${stolen ? 'last' : ''}`} style={{ '--c': `var(--p${o + 1})` } as CSSProperties}>
                <span className="corner num">{n}</span>
                <span className="mk">{SIDE_MARK[o]}</span>
                {stolen && <span className="tag">{t('Stolen')}</span>}
              </div>
            );
        })}
      </div>
    </div>
  );
}
