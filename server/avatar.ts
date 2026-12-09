// A player's own avatar and colour (docs/UI.md, Własne awatary): initials, an icon or a faceless character on a disc
// in the player's colour. Shared by the server (stored as JSON on the player, checked here) and web (drawn there).

/** The 18 player colours; no orange, which stays the app's accent. All light enough for black letters and icons. */
export const SWATCHES = [
  '#E0325F', '#FB7185', '#F472B6', '#E879F9', '#A78BFA', '#818CF8', '#4F8CFF', '#38BDF8', '#16B2C9',
  '#2DD4BF', '#3CCB7F', '#B5E04B', '#F5D63D', '#D4A72C', '#FF7A59', '#E5C9A0', '#F2F2F2', '#8A8F98',
] as const;
export const SKINS = ['#FBE6D6', '#F6DCC6', '#EBC2A4', '#D9A27E', '#C68863', '#A06A47', '#8D5A3B', '#7B4D33', '#5A3725', '#3F2619'] as const;
/** The first 11 are natural colours, the rest dyed. */
export const HAIRS = ['#1b1b1f', '#3a2a22', '#6b4226', '#8a4b2a', '#c0622b', '#a8844a', '#e0c27a', '#efe6cf', '#5f5f63', '#9a9a9a', '#f2f2f2', '#F472B6', '#4F8CFF', '#3CCB7F', '#A78BFA'] as const;
/** `auto` is a dark shade of the avatar's colour. */
export const TOP_COLORS = ['auto', '#2B2B33', '#F2F2F2', '#8A8F98', '#E0325F', '#4F8CFF', '#16B2C9', '#3CCB7F', '#F5D63D', '#A78BFA', '#FF7A59'] as const;
export const HAIR_STYLES = [
  'bald', 'thinning', 'receding', 'buzz', 'flattop', 'short', 'messy', 'slick', 'sidepart', 'quiff', 'spiky', 'curtains', 'curly', 'afro', 'mohawk',
  'pixie', 'bob', 'bangs', 'wavy', 'long', 'sideswept', 'longwavy', 'longcurly', 'braids', 'sidebraid', 'ponytail', 'halfup', 'bun', 'spacebuns', 'pigtails',
] as const;
export const BEARDS = [
  'none', 'stubble', 'pencil', 'moustache', 'handlebar', 'walrus', 'horseshoe', 'soulpatch', 'goatee', 'circle', 'chinstrap', 'mutton', 'short', 'full', 'long',
] as const;
export const GLASSES = ['none', 'round', 'thin', 'square', 'browline', 'cateye', 'aviator', 'sunglasses', 'eyepatch'] as const;
export const EARRINGS = ['none', 'studs', 'hoops', 'drops'] as const;
export const HATS = ['none', 'cap', 'beanie', 'bucket', 'beret', 'fedora', 'headband', 'bandana', 'headscarf', 'turban', 'kippah', 'headphones', 'crown', 'party'] as const;
/** Headwear that covers all the hair, long hair at the back too. */
export const COVERS_HAIR: readonly (typeof HATS)[number][] = ['headscarf', 'turban'];
export const TOPS = ['tank', 'tee', 'vneck', 'stripes', 'collar', 'shirt', 'turtleneck', 'hoodie', 'zip', 'jersey', 'blazer', 'suit', 'scarf'] as const;
export const ICON_NAMES = [
  'dart', 'target', 'trophy', 'crown', 'star', 'flame', 'bolt', 'rocket', 'diamond', 'heart', 'sun', 'moon', 'mountain',
  'leaf', 'anchor', 'coffee', 'pint', 'pizza', 'gamepad', 'music', 'paw', 'cat', 'ghost', 'skull', 'bomb', 'ufo',
] as const;

export type IconName = (typeof ICON_NAMES)[number];
export type Fig = {
  skin: string; hair: (typeof HAIR_STYLES)[number]; hairColor: string; beard: (typeof BEARDS)[number]; beardColor: string;
  glasses: (typeof GLASSES)[number]; earrings: (typeof EARRINGS)[number]; hat: (typeof HATS)[number]; top: (typeof TOPS)[number]; topColor: string;
};
export const DEFAULT_FIG: Fig = {
  skin: '#EBC2A4', hair: 'short', hairColor: HAIRS[1], beard: 'none', beardColor: HAIRS[1], glasses: 'none', earrings: 'none', hat: 'none', top: 'tee', topColor: 'auto',
};

/** `color` null is grey: players from before avatars, and anyone after all 18 colours are taken. Grey can be shared. */
export type AvatarSpec =
  | { kind: 'initials'; color: string | null; text?: string }
  | { kind: 'icon'; color: string | null; icon: IconName }
  | { kind: 'figure'; color: string | null; fig: Fig };

export const DEFAULT_AVATAR: AvatarSpec = { kind: 'initials', color: null };

const oneOf = <T extends string>(xs: readonly T[], v: unknown, fallback: T): T => (xs.includes(v as T) ? (v as T) : fallback);

/** A colour from the list, or null (grey) for anything else. */
export const cleanColor = (c: unknown): string | null => (SWATCHES.includes(c as never) ? (c as string) : null);

/** Whatever a client sent, as a valid avatar: unknown parts fall back to the defaults, letters to at most 3. */
export function cleanAvatar(raw: unknown): AvatarSpec {
  const a = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const color = cleanColor(a.color);
  if (a.kind === 'icon') return { kind: 'icon', color, icon: oneOf(ICON_NAMES, a.icon, 'dart') };
  if (a.kind === 'figure') {
    const f = (a.fig && typeof a.fig === 'object' ? a.fig : {}) as Record<string, unknown>;
    const hairColor = oneOf(HAIRS, f.hairColor, DEFAULT_FIG.hairColor);
    return {
      kind: 'figure', color, fig: {
        skin: oneOf(SKINS, f.skin, DEFAULT_FIG.skin), hair: oneOf(HAIR_STYLES, f.hair, DEFAULT_FIG.hair),
        hairColor, beard: oneOf(BEARDS, f.beard, 'none'), beardColor: oneOf(HAIRS, f.beardColor, hairColor),
        glasses: oneOf(GLASSES, f.glasses, 'none'), earrings: oneOf(EARRINGS, f.earrings, 'none'), hat: oneOf(HATS, f.hat, 'none'), top: oneOf(TOPS, f.top, 'tee'),
        topColor: oneOf(TOP_COLORS, f.topColor, 'auto'),
      },
    };
  }
  const text = typeof a.text === 'string' ? Array.from(a.text.trim().toUpperCase()).slice(0, 3).join('') : '';
  return text ? { kind: 'initials', color, text } : { kind: 'initials', color };
}

/** The first colour nobody in `taken` has, starting at a place picked from `seed`: stable for the same seed, null when all are taken. */
export function freeColor(taken: Iterable<string | null>, seed: string): string | null {
  const used = new Set(taken);
  const start = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % SWATCHES.length;
  for (let k = 0; k < SWATCHES.length; k++) {
    const c = SWATCHES[(start + k) % SWATCHES.length];
    if (!used.has(c)) return c;
  }
  return null;
}
