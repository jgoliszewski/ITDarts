// What the left column and the player list show around the board in the games with one (docs/UI.md, Ekran wyników). Pure.
import { BOARD_ORDER } from '../../../games/darts.ts';
import { CHARGE } from '../../../games/killer.ts';
import { SECTORS } from '../../../games/race.ts';
import { t } from '../i18n.ts';
import type { BoardMatch } from './boardTargets.ts';

// The same rounding as the summary (Compare.tsx), so the left column and the summary show the same number.
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 1000) / 10}%` : '–');
const per = (darts: number, done: number) => (done ? (darts / done).toFixed(1) : '–');

/** The kicker over the big number, only where the number would read wrong without it: Cricket's points need none. */
export const boardCaption = (m: BoardMatch): string | null =>
  m.game === 'hare' ? t('Gap') : m.game === 'cricket' && !m.view.solo ? null : m.view.hero.caption;

/**
 * The line under the big number, without what the board already shows: progress and darts (ATC, Full Board, also in the
 * stats), what to hit (Killer, only the charge stays) and the ring that scores (Football). Who has the ball, MPR and the game's rules stay.
 */
export function boardNote(m: BoardMatch): string | null {
  const v = m.view;
  switch (m.game) {
    // Hare and Hounds: the gap is the big number, the role its own chip.
    case 'atc': case 'fullboard': case 'hare': return null;
    case 'killer':
      return m.options.target === 'any' && !m.view.killer[v.current] ? t('{n} / {total} to become a killer', { n: m.view.charge[v.current], total: CHARGE }) : null;
    case 'football':
      return m.view.ball === v.current ? t('⚽ Your ball') : m.view.ball === null ? t('Ball in the centre') : t('{name} has the ball', { name: m.roster[m.view.ball].name });
    default: return v.hero.note || null;
  }
}

/** Two or three numbers of the player throwing in this match, at the bottom of the left column; only what the view already holds. */
export function boardStats(m: BoardMatch): [string, string][] {
  const p = m.view.current;
  switch (m.game) {
    case 'atc': case 'fullboard': {
      const { darts, hits } = m.view.stats[p] as { darts: number; hits: number };
      // Co-op: one shared progress, so the team's darts per target.
      const done = m.game === 'atc' ? m.view.progress[p] : m.view.cleared[p].length;
      return [[t('Darts'), String(darts)], [t('Hit rate'), pct(hits, darts)], [m.game === 'atc' ? t('Per target') : t('Per sector'), per(m.view.teamDarts ?? darts, done)]];
    }
    case 'shanghai': {
      const { darts, hits, shanghais } = m.view.stats[p] as { darts: number; hits: number; shanghais: number };
      return [[t('Darts'), String(darts)], [t('Hit rate'), pct(hits, darts)], [t('Shanghais'), String(shanghais)]];
    }
    case 'bobs27': {
      const { darts, hits } = m.view.stats[p] as { darts: number; hits: number };
      return [[t('Darts'), String(darts)], [t('Hit rate'), pct(hits, darts)]];
    }
    case 'cricket': {
      const { darts, marks } = m.view.stats[p] as { darts: number; marks: number };
      // Solo: the darts are the big number.
      return m.view.solo ? [[t('Marks'), String(marks)]] : [[t('Marks'), String(marks)], [t('Darts'), String(darts)]];
    }
    case 'killer': {
      const rivals = m.view.rows.filter((r, i) => i !== p && !r.out).length;
      return [[t('Lives taken'), String((m.view.stats[p] as { taken: number }).taken)], [t('Rivals left'), String(rivals)]];
    }
    case 'hare': {
      const { darts, hits } = m.view.stats[p] as { darts: number; hits: number };
      return [[t('Darts'), String(darts)], [t('Hit rate'), pct(hits, darts)]];
    }
    case 'freethrow': {
      const { darts, points, best } = m.view.stats[0] as { darts: number; points: number; best: number };
      return [[t('Average'), darts ? ((points / darts) * 3).toFixed(1) : '–'], [t('Darts'), String(darts)], [t('Highest visit'), String(best)]];
    }
    case 'football': {
      const left = m.options.goals - m.view.goals[p];
      return [[t('To win'), String(left)]];
    }
    // Bullseye: the points are the big number, and the view keeps nothing else.
    default: return [];
  }
}

/** How far player `i` is towards the end of the game, 0–1, for the bar in their row; null where the game has no such line. */
export function boardProgress(m: BoardMatch, i: number): number | null {
  switch (m.game) {
    case 'atc': return Math.min(1, m.view.progress[i] / m.view.targets.length);
    case 'fullboard': return m.view.cleared[i].length / SECTORS.length;
    case 'football': return Math.min(1, m.view.goals[i] / m.options.goals);
    // The hare's targets of 20, the hound's hits of his way to the hare: full once he catches him.
    case 'hare': {
      const v = m.view;
      return i === v.hare ? v.hareHits / BOARD_ORDER.length : (v.stats[i] as { hits: number }).hits / (v.hareHits + m.options.headStart);
    }
    default: return null;
  }
}
