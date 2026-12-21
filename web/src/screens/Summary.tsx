import type { ReactNode } from 'react';
import type { ClientState } from '../../../server/protocol.ts';
import type { MatchReport } from '../../../games/report.ts';
import type { Row } from '../components/Compare.tsx';
import { CompareTable, playerColor, x01Rows } from '../components/Compare.tsx';
import { Heatmap } from '../components/Heatmap.tsx';
import { useFaces } from '../components/Avatar.tsx';
import { Button, act } from '../components/ui.tsx';
import { t, tn, tr } from '../i18n.ts';
import { blankColumns, summaryRows } from '../summary.ts';
import { readyAll } from '../tournaments.ts';
import { PhoneHeader } from './Phone.tsx';
import { BigHeader } from './Scoreboard.tsx';

/** `missing`: keys an older match from history was saved without; their rows stay with “–”. */
const figureRows = (r: MatchReport, missing?: string[]): Row[] => (r.x01 ? x01Rows(r.x01) : r.totals ? summaryRows(r.game, r.totals, missing) : []);

/** Random Checkouts: one line per drawn number (docs/UI.md, Podsumowanie meczu). */
function Checkouts({ r }: { r: MatchReport }) {
  const rows = r.checkouts!;
  if (!rows.length) return null;
  return (
    <section className={`checkouts ${r.names.length === 2 ? 'two' : ''}`}>
      <h2>Checkouts</h2>
      <ol>
        {rows.map((c, i) => (
          <li key={i} className={c.closer === null ? 'open' : ''}>
            <span className="co-no">{i + 1}</span>
            <b className="co-num">{c.number}</b>
            {/* The player's colour as a dot: the name stays in text colour, readable on the card. */}
            <span className="co-who">{c.closer === null ? t('Not closed') : <><i style={{ background: playerColor(c.closer) }} />{r.names[c.closer]}</>}</span>
            <span className="co-stat">{c.closer !== null && <>{tn(c.darts, '{n} dart', '{n} darts')} · </>}{tn(c.visits, '{n} visit', '{n} visits')}{c.busts > 0 && <> · {tn(c.busts, '{n} bust', '{n} busts')}</>}</span>
            <span className="co-finish">{c.finish}</span>
            {c.firstVisit && <em>{t('1st visit')}</em>}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** One column of numbers has no comparison: the figures as tiles (AUDIT C#6). A solo player's, or a co-op lineup's. */
function Tiles({ rows }: { rows: Row[] }) {
  return (
    <div className="solo-tiles">
      {rows.map(row => (
        <div key={row.label} className="solo-tile">
          <span className="l">{tr(row.label)}</span>
          <span className="num">{row.values[0]}{row.subs?.[0] && <small>{row.subs[0]}</small>}</span>
        </div>
      ))}
    </div>
  );
}

/** Who won and the score; `children` under it (the tournament's “G2 → Final”). */
export function SummaryTitle({ r, children }: { r: MatchReport; children?: ReactNode }) {
  // The kicker comes from the report in the server's language.
  const won = ['WINNER', 'SHARED WIN'].some(k => r.kicker === k || r.kicker === tr(k));
  return (
    <section className={`summary-title ${won ? 'won' : ''}`}>
      <div className="kicker">{tr(r.kicker)}</div>
      <h1>{r.title}</h1>
      {/* Solo X01: the line is the legs won, a bare “1” that says nothing on its own. */}
      {r.line && !(r.names.length === 1 && r.x01) && <div className="line">{r.line}</div>}
      {children}
    </section>
  );
}

/**
 * The numbers: the co-op lineup's or the teams', then the players side by side (solo: tiles), then Random Checkouts' list.
 * From history: `missing` keys keep their rows with “–”, `blank` players (as in `r.names`) have “–” in every row.
 */
export function SummaryFigures({ r, missing, blank }: { r: MatchReport; missing?: string[]; blank?: boolean[] }) {
  const faces = useFaces(r.ids.map((playerId, i) => ({ playerId, name: r.names[i] })));
  const rows = blank ? blankColumns(figureRows(r, missing), blank) : figureRows(r, missing);
  return <>
    {/* Co-op: the lineup's numbers first, then what each player threw (docs/STATYSTYKI.md, Gra wspólna). */}
    {r.team && <Tiles rows={summaryRows(r.game, [r.team])} />}
    {/* A team match: the teams side by side, then each player's share (docs/DRUZYNY.md#koniec-legu-koniec-meczu-i-podsumowanie). */}
    {r.teams && <CompareTable names={r.teams.names} rows={r.teams.x01 ? x01Rows(r.teams.x01) : summaryRows(r.game, r.teams.totals ?? [], missing)} />}
    {r.names.length === 1 ? <Tiles rows={rows} /> : <CompareTable names={r.names} rows={rows} left={r.left} faces={faces} />}
    {r.checkouts && <Checkouts r={r} />}
  </>;
}

export const summaryHeat = (r: MatchReport) => <Heatmap players={r.names.map((name, i) => ({ name, color: playerColor(i), heat: r.heat[i] }))} />;

/** After the match: who won, the players side by side and the heatmap (docs/UI.md, Podsumowanie meczu). */
export function Summary({ s, wide, onNew, onMenu }: { s: ClientState; wide: boolean; onNew: () => void; onMenu: () => void }) {
  const r = s.summary!;
  const pilot = s.you.isPilot;
  const solo = r.names.length === 1;
  // A tournament match: no Rematch, the next match comes from the bracket or the table (docs/TURNIEJE.md, Ekrany).
  const st = s.summaryTournament;
  const up = st ? readyAll(s.tournaments.filter(x => x.id === st.id))[0] : undefined;
  const title = <SummaryTitle r={r}>{st?.note && <div className="advance">{st.note}</div>}</SummaryTitle>;
  const figures = <SummaryFigures r={r} />;
  const heat = summaryHeat(r);
  const rematch = <Button onClick={() => act({ type: 'rematch' })}>{t('Rematch')}</Button>;
  const next = <Button onClick={onNew}>{t('New match')}</Button>;
  const lobby = <Button variant="primary" onClick={() => act({ type: 'closeSummary' })}>{t('Back to lobby')}</Button>;
  const watcher = <div className="summary-note muted">{st ? t('Next match, tournament or lobby: choose on the pilot.') : t('Rematch, new match or lobby: choose on the pilot.')}</div>;
  const toLobby = <Button onClick={() => act({ type: 'closeSummary' })}>{t('Back to lobby')}</Button>;
  const toTournament = (primary: boolean) => st && <Button variant={primary ? 'primary' : undefined} onClick={() => act({ type: 'showTournament', id: st.id })}>{t('Back to tournament')}</Button>;
  const nextUp = st && up && (
    <Button variant="primary" onClick={() => act({ type: 'startTournamentMatch', id: st.id, slot: up.match.slot })}>{t('Next match · {a} vs {b}', { a: up.a.name, b: up.b.name })}</Button>
  );
  const cls = `summary ${solo ? 'solo' : ''} ${r.names.length > 2 ? 'many' : ''}`;

  // The TV: the scoreboard's header and cards, the actions at the foot of the right column as in a match.
  if (wide) return (
    <div className={`big wide ${cls}`}>
      <BigHeader s={s} sub={r.description} game={r.game} onMenu={onMenu} />
      <main className="board-main">
        <div className="card summary-card">{title}{figures}</div>
        <aside className="side">
          <div className="card heat-card">{heat}</div>
          {!pilot ? watcher : st
            ? <div className="side-actions">{toLobby}{toTournament(!nextUp)}{nextUp && <div className="third">{nextUp}</div>}</div>
            : <div className="side-actions">{next}{rematch}<div className="third">{lobby}</div></div>}
        </aside>
      </main>
    </div>
  );
  return (
    <div className={`phone ${cls}`}>
      <PhoneHeader s={s} title={r.description} onMenu={onMenu} />
      <div className="phone-body">{title}{figures}{heat}</div>
      {!pilot ? watcher : st
        ? <div className="p-actions summary-actions tour">{toLobby}{toTournament(!nextUp)}{nextUp}</div>
        : <div className="p-actions summary-actions">{next}{rematch}{lobby}</div>}
    </div>
  );
}
