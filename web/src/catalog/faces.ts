// Avatars for the catalog's sample players, the same the screens' players picked (screens/capture.ts).
import type { AvatarSpec, Fig } from '../../../server/avatar.ts';
import { DEFAULT_FIG, freeColor } from '../../../server/avatar.ts';
import { initialsOf } from '../match.ts';

const fig = (p: Partial<Fig>): Fig => ({ ...DEFAULT_FIG, ...p });
const PICKED: Record<string, AvatarSpec> = {
  Ania: { kind: 'figure', color: '#E0325F', fig: fig({ skin: '#EBC2A4', hair: 'long', hairColor: '#8a4b2a', top: 'vneck' }) },
  Bartek: { kind: 'figure', color: '#16B2C9', fig: fig({ hair: 'quiff', hairColor: '#3a2a22', beard: 'short', top: 'hoodie' }) },
  Kuba: { kind: 'icon', color: '#F5D63D', icon: 'crown' },
  Ola: { kind: 'figure', color: '#4F8CFF', fig: fig({ skin: '#F6DCC6', hair: 'bun', hairColor: '#e0c27a', glasses: 'round', top: 'collar', topColor: '#2B2B33' }) },
  Maksymilian: { kind: 'figure', color: '#3CCB7F', fig: fig({ skin: '#7B4D33', hair: 'afro', hairColor: '#1b1b1f', hat: 'headphones', top: 'jersey' }) },
  Tomek: { kind: 'icon', color: '#FF7A59', icon: 'flame' },
};

/** Sample avatars for `names`: the picked ones by first name, anyone else initials in a free colour. */
export function sampleFaces(names: string[]): AvatarSpec[] {
  const ini = initialsOf(names);
  const taken: (string | null)[] = names.map(n => PICKED[n.split(' ')[0]]?.color ?? null);
  return names.map((n, i) => {
    const a = PICKED[n.split(' ')[0]];
    if (a) return a;
    const color = freeColor(taken, n);
    taken.push(color);
    return { kind: 'initials', color, text: ini[i] };
  });
}
