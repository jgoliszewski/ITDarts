import type { ReactNode } from 'react';
import { useRef } from 'react';
import { getLang, t } from '../i18n.ts';
import type { MiniMatch } from '../match.ts';
import type { PbRow as PbRowData, PodiumStep } from '../records.ts';
import { shortDate } from '../util.ts';
import { usePopupFit } from './popupFit.ts';
import { Icon } from './primitives.tsx';
import type { RosterEntry } from '../../../server/protocol.ts';
import { facesOf } from '../match.ts';
import { useSnapshot } from '../net.ts';
import { Avatar, useFaces } from './Avatar.tsx';
import { playerColor } from './Compare.tsx';

/** A winner's name longer than this gets a smaller size, so it stays on two lines at most. */
const LONG_TITLE = 16;

export interface ResultTile { label: string; value: ReactNode }

interface ResultCardProps {
  layout?: 'scoreboard' | 'pilot';
  /** “Leg 2 won”, “Winner”, “Shared win”, “Game over” in green; the record screen's “Office record” in orange. */
  kicker: string;
  /** Before the kicker: the record screen's trophy. */
  icon?: ReactNode;
  tone?: 'win' | 'record';
  /** The winner, or the record's number when `numeric`; the record screen's podium stands in its place. */
  title?: ReactNode;
  numeric?: boolean;
  note?: ReactNode;
  tiles?: ResultTile[];
  /** Across the top of the card: the new record band. */
  banner?: ReactNode;
  /** Under the tiles: the record screen's podium and PB pills. */
  badge?: ReactNode;
  actions?: ReactNode;
  /** A tournament match: what the result decides (“Ania → Final”, docs/TURNIEJE.md). */
  advance?: string | null;
  /** Leg won / Match won: the winners' avatars over the name, each ringed in its place colour (docs/UI.md, Własne awatary). */
  who?: { roster: RosterEntry[]; winners: number[]; ring?: string };
}

function WinnerAvatars({ roster, winners, ring }: { roster: RosterEntry[]; winners: number[]; ring?: string }) {
  const faces = useFaces(roster);
  if (!winners.length) return null;
  return <div className="winner-avs">{winners.map(i => <Avatar key={i} a={faces[i]} name={roster[i].name} ring={ring ?? playerColor(i)} decorative />)}</div>;
}

/** Record holders by name ("Ania & Bartek" for a team): their avatars, looked up among the players. */
export function HolderAvatars({ who, max = Infinity }: { who: string; max?: number }) {
  const players = useSnapshot().state?.players ?? [];
  const entries = who.split(' & ').map(name => ({ playerId: players.find(p => p.name === name)?.id ?? null, name }));
  const faces = facesOf(entries, players);
  // A big co-op team: the first `max` and how many more, so the stack keeps to its column.
  const shown = entries.length > max ? max - 1 : entries.length;
  return (
    <span className="holder-avs">
      {entries.slice(0, shown).map((e, i) => <Avatar key={i} a={faces[i]} name={e.name} decorative />)}
      {shown < entries.length && <span className="avatar more" aria-hidden="true">+{entries.length - shown}</span>}
    </span>
  );
}

/** Leg end, match end and the record screen: one card on the scoreboard and on the pilot (DESIGN.md, Nakładki Ekranu wyników). */
export function ResultCard({ layout = 'scoreboard', kicker, icon, tone = 'win', title, numeric, note, tiles = [], banner, badge, actions, who, advance }: ResultCardProps) {
  const card = useRef<HTMLElement>(null);
  const pilot = layout === 'pilot';
  usePopupFit(card, 'parent', !pilot);
  const grid = tiles.length > 0 && (
    <div className={pilot ? 'p-result-grid' : 'result-grid'} style={{ gridTemplateColumns: `repeat(${Math.min(3, tiles.length)}, minmax(0, 1fr))` }}>
      {tiles.map(t => <div key={t.label}><span className="l">{t.label}</span><span className="num">{t.value}</span></div>)}
    </div>
  );
  return (
    <section ref={card} className={`${pilot ? 'box p-result' : 'result-card'} ${tone} ${banner ? 'has-band' : ''}`} aria-label={kicker}>
      {banner}
      <div className="kicker">{icon}{kicker}</div>
      {who && <WinnerAvatars {...who} />}
      {title !== undefined && <div className={`winner ${numeric ? 'num' : ''} ${typeof title === 'string' && title.length > LONG_TITLE ? 'long' : ''}`}>{title}</div>}
      {advance && <div className="advance">{advance}</div>}
      {note && <div className="so-far">{note}</div>}
      {grid}
      {badge}
      {actions && <div className="actions">{actions}</div>}
    </section>
  );
}

/** The band across the top of a minigame's result when it set a record. */
export function RecordBanner({ n }: { n: MiniMatch['newRecord'] }) {
  if (!n) return null;
  return (
    <div className="record-band" role="status">
      {Icon.trophy()}
      <span>
        <b>{n.office ? t('New office record') : n.team ? t('New team best') : t('New personal best')}</b>
        {n.personal.length > 0 && <i>{n.office ? `${t('Personal best')}: ` : ''}{n.personal.join(', ')}</i>}
      </span>
    </div>
  );
}

/** The record screen's podium: 2nd, 1st and 3rd of the office, the players of this match marked. */
export function RecordPodium({ steps }: { steps: PodiumStep[] }) {
  if (steps.length === 0) return null;
  return (
    <div className="record-podium">
      {[2, 1, 3].map(place => {
        const s = steps.find(x => x.place === place);
        if (!s) return <div key={place} className="podium-step none" />;
        return (
          <div key={place} className={`podium-step p${place} ${s.mine ? 'mine' : ''}`}>
            <span className="pl">{place}</span>
            <HolderAvatars who={s.by} max={3} />
            <span className="podium-val"><span className="num">{s.num}</span>{place === 1 && s.unit && <span className="u">{s.unit}</span>}</span>
            <b>{s.by}</b>
          </div>
        );
      })}
    </div>
  );
}

const ordinal = (n: number) => (getLang() === 'pl' ? `${n}.` : `${n}${[11, 12, 13].includes(n % 100) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`);

/** The record screen's rows under the podium: who and their best, a small label line over a big value line. */
export function PbRows({ rows, two }: { rows: PbRowData[]; two: boolean }) {
  if (rows.length === 0) return null;
  return (
    <div className={`pb-rows ${two ? 'two' : ''}`}>
      {rows.map(r => {
        const meta = [r.place !== null && t('{n} place', { n: ordinal(r.place) }), r.when === 'first' ? t('First game') : r.when !== null && shortDate(r.when)].filter(Boolean).join(' · ');
        return (
          <div key={r.who} className="pb-row">
            <span className="l">{r.label === 'Team' ? t('Team best') : t('Personal best')}</span>
            <span className="l end">{meta}</span>
            <b className="who"><HolderAvatars who={r.who} />{r.who}</b>
            <span className="v end"><span className="num">{r.num ?? '–'}</span>{r.num !== null && r.unit && <span className="u">{r.unit}</span>}</span>
          </div>
        );
      })}
    </div>
  );
}
