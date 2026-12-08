import type { TMatch } from '../../../../games/tournament.ts';
import type { AvatarSpec } from '../../../../server/avatar.ts';
import type { TournamentInfo } from '../../../../server/protocol.ts';
import { Avatar } from '../../components/Avatar.tsx';
import { t, tn } from '../../i18n.ts';
import { ReadyRow } from './parts.tsx';

/** A leg difference with its sign: +2, −7 (a real minus), 0. */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/** “Ewa, Zosia and Marek”. */
export const andNames = (l: string[]) => (l.length > 1 ? t('{a} and {b}', { a: l.slice(0, -1).join(', '), b: l[l.length - 1] }) : l[0] ?? '');

/** The League's table: place, player, played, won, lost, legs and their difference (docs/TURNIEJE.md, Format).
 *  Cricket plays one leg a match, so its legs only repeat the wins and stay out. */
export function LeagueTable({ info, faces }: { info: TournamentInfo; faces: AvatarSpec[] }) {
  const tie = info.view.tie ?? [];
  const legs = info.game === 'x01';
  return (
    <table className="tr-lt">
      <thead><tr><th><span className="sr">{t('Place')}</span></th><th>{t('Player')}</th><th title={t('Played')}>{t('P|played')}</th><th title={t('Won')}>{t('W|won')}</th><th title={t('Lost')}>{t('L|lost')}</th>{legs && <><th>{t('Legs')}</th><th>+/−</th></>}</tr></thead>
      <tbody>
        {info.view.table.map(r => {
          const e = info.entrants[r.seed - 1];
          return (
            <tr key={r.seed} className={r.withdrawn ? 'out' : ''}>
              <td className="pl"><span className={`tr-plb ${!r.withdrawn && r.place <= 3 ? `p${r.place}` : ''}`}>{r.place}</span></td>
              <td className="who"><span className="who-in">
                <Avatar a={faces[r.seed - 1]} name={e.name} left={r.withdrawn} decorative />
                <span className="t1"><b>{e.name}</b>{r.withdrawn ? <small>{t('Withdrew')}</small> : tie.includes(r.seed) ? <small>{t('Tied for first')}</small> : null}</span>
              </span></td>
              <td>{r.played}</td><td>{r.won}</td><td>{r.lost}</td>{legs && <><td>{r.legsFor}–{r.legsAgainst}</td><td className="diff">{signed(r.legsFor - r.legsAgainst)}</td></>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function MatchRow({ info, m, faces }: { info: TournamentInfo; m: TMatch; faces: AvatarSpec[] }) {
  const wo = m.state === 'walkover';
  const side = (seed: number, right: boolean) => {
    const e = info.entrants[seed - 1];
    const cls = e.withdrawn && wo ? 'out' : m.winner !== seed ? 'lose' : '';
    const av = <Avatar a={faces[seed - 1]} name={e.name} left={e.withdrawn} decorative />;
    return <span className={right ? 'b' : 'a'}>{!right && av}<span className={`t1 ${cls}`}>{e.name}</span>{right && av}</span>;
  };
  return (
    <div className="tr-mrow">
      {side(m.a!, false)}
      <span className="sc num">{wo ? <>0–0<small>{t('W/O')}</small></> : `${m.legs![0]}–${m.legs![1]}`}</span>
      {side(m.b!, true)}
    </div>
  );
}

/** Ready (the Pilot starts one with a tap), played and walkovers. */
export function LeagueMatches({ info, faces, onStart }: { info: TournamentInfo; faces: AvatarSpec[]; onStart?: (slot: string) => void }) {
  const ms = info.view.matches;
  // An ended tournament keeps its open matches unplayed: nothing is ready any more.
  const ready = info.status === 'active' ? ms.filter(m => m.state === 'ready') : [];
  const played = ms.filter(m => m.state === 'played');
  const wos = ms.filter(m => m.state === 'walkover' && m.a !== null && m.b !== null);
  return (
    <div className="tr-ml">
      {ready.length > 0 && <>
        <div className="tr-ml-h"><span className="caps">{onStart ? t('Ready · tap to start') : t('Ready')}</span><span className="muted">{ready.length}</span></div>
        {ready.map(m => <ReadyRow key={m.slot} info={info} m={m} faces={faces} sub={t('Ready')} onStart={onStart && (() => onStart(m.slot))} />)}
      </>}
      {played.length > 0 && <>
        <div className="tr-ml-h"><span className="caps">{t('Played')}</span><span className="muted">{played.length}</span></div>
        {played.map(m => <MatchRow key={m.slot} info={info} m={m} faces={faces} />)}
      </>}
      {wos.length > 0 && <>
        <div className="tr-ml-h"><span className="caps">{t('Walkovers')}</span><span className="muted">{tn(wos.length, '{n} match', '{n} matches')}</span></div>
        {wos.map(m => <MatchRow key={m.slot} info={info} m={m} faces={faces} />)}
      </>}
    </div>
  );
}

/** A tie for first after the last match: the Pilot taps who won the bull-off on the board, or Shared (docs/TURNIEJE.md, Format). */
export function TieCard({ info, faces, onPick }: { info: TournamentInfo; faces: AvatarSpec[]; onPick?: (seeds: number[]) => void }) {
  const tie = info.view.tie!;
  const names = tie.map(s => info.entrants[s - 1].name);
  return (
    <section className="tr-tie">
      <span className="kicker">{t('Tie for first')}</span>
      <h3>{andNames(names)}</h3>
      <p>{info.game === 'x01' ? t('Level on wins, legs and the matches between them.') : t('Level on wins and the matches between them.')}{' '}
        {onPick ? t('Throw a bull-off on the board, then tap who won it. Or share the title.') : t('The Pilot picks the winner of a bull-off, or shares the title.')}</p>
      {onPick && <div className="tr-tie-picks">
        {tie.map((s, i) => (
          <button key={s} className="tr-tie-pick" onClick={() => onPick([s])}>
            <Avatar a={faces[s - 1]} name={names[i]} decorative /><span>{names[i]}</span><small>{t('won the bull-off')}</small>
          </button>
        ))}
        <button className="tr-tie-pick shared" onClick={() => onPick(tie)}><span>{t('Shared')}</span><small>{t('All of them win')}</small></button>
      </div>}
    </section>
  );
}
