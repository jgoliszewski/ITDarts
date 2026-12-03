import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import type { AvatarSpec } from '../../../server/avatar.ts';
import { useSnapshot } from '../net.ts';
import { facesOf, rematchLabel } from '../match.ts';
import { AvatarArt } from './AvatarArt.tsx';

/** A player without a colour of their own (from before avatars, or all 18 taken): grey, still light enough for black letters. */
export const NO_COLOR = '#A1A1AA';

/**
 * The player's own avatar (docs/UI.md, Własne awatary): initials, an icon or a character on a disc in their own colour.
 * `left` turns it all grey (a removed player), `ring` draws the match place colour around it (Leg won / Match won).
 * The full name is the label; `decorative` drops it when the name is written next to it, so a reader says it once.
 */
export function Avatar({ a, name, left = false, size, ring, decorative = false, className = '' }: { a: AvatarSpec; name: string; left?: boolean; size?: string; ring?: string; decorative?: boolean; className?: string }) {
  const color = a.color ?? NO_COLOR;
  const text = a.kind === 'initials' ? a.text ?? '?' : '';
  const style = { '--tone': color, '--sz': size, '--ring': ring } as CSSProperties;
  const a11y = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name };
  return (
    <span className={`avatar ${a.kind} ${left ? 'left' : ''} ${ring ? 'ring' : ''} ${Array.from(text).length > 2 ? 'long' : ''} ${className}`} style={style} {...a11y} title={name}>
      <AvatarArt a={a} text={text} color={color} />
    </span>
  );
}

/** The avatars of a lineup (match roster, New match, Record attempt): own avatars, guests in a free colour, initials unique in it. */
export function useFaces(entries: { playerId: number | null; name: string }[]): AvatarSpec[] {
  const players = useSnapshot().state?.players;
  const key = entries.map(e => `${e.playerId}:${e.name}`).join('\n');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => facesOf(entries, players ?? []), [key, players]);
}

/** Content of a Rematch button: names up to 3 players, from 4 a row of avatars in the last match's order (full names are the labels). */
export function RematchLabel({ players }: { players: { name: string; playerId?: number | null; left?: boolean }[] }) {
  const faces = useFaces(players.map(p => ({ playerId: p.playerId ?? null, name: p.name })));
  const staying = players.filter(p => !p.left);
  if (staying.length <= 3) return <>{rematchLabel(staying.map(p => p.name))}</>;
  return <>Rematch<span className="av-row">{players.map((p, i) => p.left ? null : <Avatar key={i} a={faces[i]} name={p.name} />)}</span></>;
}

/** A Killer number next to its player: avatar and number. */
export function AvatarChip({ a, name, value, left = false }: { a: AvatarSpec; name: string; value: string | number; left?: boolean }) {
  return <span className="av-chip"><Avatar a={a} name={name} left={left} /><b className="num">{value}</b></span>;
}
