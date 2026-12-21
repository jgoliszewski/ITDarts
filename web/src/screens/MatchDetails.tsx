// A match from history (docs/STATYSTYKI.md#szczegóły-meczu-z-historii): the summary shown after it, laid out as on a
// phone, without the Pilot's buttons. Only on the device that opened it.
import type { MatchDetails } from '../../../server/protocol.ts';
import { EmptyState } from '../components/ui.tsx';
import { dateLocale, t } from '../i18n.ts';
import { useJson } from '../useJson.ts';
import { SummaryFigures, SummaryTitle, summaryHeat } from './Summary.tsx';

/** “21 Dec 2026, 15:24”: a match from history needs its year and hour too. */
export const matchDate = (at: number) =>
  new Date(at).toLocaleString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function MatchPage({ id }: { id: number }) {
  const { data, error } = useJson<MatchDetails>(`/api/stats/matches/${id}`);
  if (error) return <div className="box"><EmptyState title={t('No such match')} text={t('The match is not in the history any more.')} /></div>;
  if (!data) return <p className="muted">{t('Loading…')}</p>;
  const r = data.report;
  return (
    <div className={`summary match-page ${r.names.length === 1 ? 'solo' : ''} ${r.names.length > 2 ? 'many' : ''}`}>
      <div className="match-when">{r.description} · {matchDate(data.endedAt)}</div>
      <SummaryTitle r={r} />
      {data.missing.length > 0 && <p className="muted note">{t('Saved before some figures were kept')}</p>}
      <SummaryFigures r={r} missing={data.missing} blank={data.guests ? r.ids.map(p => p === null) : undefined} />
      {data.guests && <p className="muted note">{t("Guests' darts are not saved")}</p>}
      {/* Cricket's heatmap says nothing: only the summary after the match keeps it. */}
      {r.game !== 'cricket' && summaryHeat(r)}
    </div>
  );
}
