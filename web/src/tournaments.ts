// Ready tournament matches for the lobby, the phone's home and “Next match” on the summary (docs/TURNIEJE.md, Ekrany).
import type { TMatch } from '../../games/tournament.ts';
import { readyMatches, roundName } from '../../games/tournament.ts';
import type { TournamentInfo } from '../../server/protocol.ts';
import { t } from './i18n.ts';

export interface ReadyMatch { tournament: TournamentInfo; match: TMatch; round: string; a: TournamentInfo['entrants'][number]; b: TournamentInfo['entrants'][number] }

/** Every ready match: tournaments oldest first, within one in the order of its bracket or table. */
export function readyAll(list: TournamentInfo[]): ReadyMatch[] {
  return list.flatMap(tm => readyMatches(tm.view).map(match => ({
    tournament: tm, match,
    round: tm.format === 'league' ? t('League') : roundName(match.round, tm.view.rounds),
    a: tm.entrants[match.a! - 1], b: tm.entrants[match.b! - 1],
  })));
}
