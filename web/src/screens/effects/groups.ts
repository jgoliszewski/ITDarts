// Groups of the Effects page: the rules, sounds and presets in the groups of the map (games/effects.ts, FX_GROUPS), and
// the files in groups their owner typed (docs/EFEKTY.md, Układ strony).
import { FX_GROUPS, groupOfTrigger, priority } from '../../../../games/effects.ts';
import { getLang, m, tr } from '../../i18n.ts';
import { LEDS, PRESET_RANGE } from '../../../../server/effects/leds.ts';
import type { Rule } from '../../../../server/effects/store.ts';
import type { WledPreset } from '../../../../server/effects/wled.ts';

export interface Section<T> {
  id: string;
  title: string;
  items: T[];
}

const OTHER = m('Other');

/** The groups of the map in their order, with their items; a group without items is left out. */
function byMapGroup<T>(items: T[], groupOf: (i: T) => string | undefined): Section<T>[] {
  const known = FX_GROUPS.map(([id, title]) => ({ id: id as string, title: tr(title), items: items.filter(i => groupOf(i) === id) }));
  const rest = items.filter(i => !FX_GROUPS.some(([id]) => id === groupOf(i)));
  return [...known, { id: 'other', title: tr(OTHER), items: rest }].filter(s => s.items.length > 0);
}

/** A rule's most important trigger decides its group and its place in it. */
const best = (r: Rule) => r.triggers.reduce((a, b) => (priority(b) < priority(a) ? b : a));

/** Rules in the groups of the map, priority first and the file's order on a tie; `only` keeps one group, 'all' every one. */
export function ruleSections(rules: Rule[], only = 'all'): Section<Rule>[] {
  // A stable sort: equal priorities keep the file's order, oldest first.
  const sorted = [...rules].sort((a, b) => priority(best(a)) - priority(best(b)));
  return byMapGroup(sorted, r => groupOfTrigger(best(r))).filter(s => only === 'all' || s.id === only);
}

/** Built-in sounds in the groups of the map. */
export const builtinSections = <T extends { group: string }>(sounds: T[]) => byMapGroup(sounds, s => s.group);

/** Files in the groups they were given, alphabetical, without a group last in “Other”. The caller keeps the file order. */
export function fileSections<T extends { group: string }>(files: T[]): Section<T>[] {
  const map = new Map<string, Section<T>>();
  for (const f of files) {
    // A group typed as “Other” is the same as none.
    const key = [OTHER, tr(OTHER)].some(o => f.group.toLowerCase() === o.toLowerCase()) ? '' : f.group.toLowerCase();
    const s = map.get(key) ?? { id: key, title: f.group, items: [] };
    s.items.push(f);
    map.set(key, s);
  }
  const [none, named] = [map.get('') ?? null, [...map.values()].filter(s => s.id !== '')];
  named.sort((a, b) => a.title.localeCompare(b.title, getLang(), { sensitivity: 'base' }));
  return none ? [...named, { ...none, title: tr(OTHER), id: '' }] : named;
}

const ITDARTS_GROUP = new Map(Object.values(LEDS).map(l => [l.preset, l.group]));
const itdarts = (p: WledPreset) => p.id >= PRESET_RANGE[0] && p.id <= PRESET_RANGE[1];

/** The controller's presets: the user's own, flat, and the ones ITDarts uploaded, in the groups of the map. */
export function presetSections(list: WledPreset[]): { mine: WledPreset[]; itdarts: Section<WledPreset>[] } {
  return { mine: list.filter(p => !itdarts(p)), itdarts: byMapGroup(list.filter(itdarts), p => ITDARTS_GROUP.get(p.id)) };
}
