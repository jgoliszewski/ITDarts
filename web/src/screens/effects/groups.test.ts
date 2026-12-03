import { describe, expect, it } from 'vitest';
import { LEDS } from '../../../../server/effects/leds.ts';
import type { Trigger } from '../../../../games/effects.ts';
import type { Rule } from '../../../../server/effects/store.ts';
import { builtinSections, fileSections, presetSections, ruleSections } from './groups.ts';

const file = (name: string, group = '') => ({ id: `${name}.mp3`, name, group });
const ids = (s: { items: { name: string }[] }[]) => s.map(x => x.items.map(i => i.name));

describe('sound groups', () => {
  it('sorts the groups of files alphabetically with Other last, and the files by their order', () => {
    const s = fileSections([file('Zed'), file('Roar', 'Crowd'), file('Boo', 'crowd'), file('Joke', 'Jokes'), file('Alpha')]);
    expect(s.map(x => x.title)).toEqual(['Crowd', 'Jokes', 'Other']);
    expect(ids(s)).toEqual([['Roar', 'Boo'], ['Joke'], ['Zed', 'Alpha']]);
  });
  it('treats a group typed as Other like none', () => {
    expect(fileSections([file('A', 'other'), file('B')]).map(x => x.title)).toEqual(['Other']);
  });
  it('has no sections for no files', () => {
    expect(fileSections([])).toEqual([]);
  });
  it('lists built-in sounds in the groups of the map, leaving empty groups out', () => {
    const s = builtinSections([{ name: 'Bust', group: 'visits' }, { name: 'Bull', group: 'darts' }, { name: 'Hit', group: 'minigames' }, { name: 'Ton', group: 'visits' }]);
    expect(s.map(x => x.title)).toEqual(['Darts', 'Visits', 'Minigames']);
    expect(ids(s)).toEqual([['Bull'], ['Bust', 'Ton'], ['Hit']]);
  });
});

describe('preset groups', () => {
  const p = (id: number, name = `P${id}`) => ({ id, name, color: null });
  it('puts presets outside 100–149 in Your presets and 100–149 in the groups of LEDS', () => {
    const r = presetSections([p(1), p(99), p(150), LEDS.bull.preset, LEDS.bust.preset, LEDS.base.preset].map(x => (typeof x === 'number' ? p(x) : x)));
    expect(r.mine.map(x => x.id)).toEqual([1, 99, 150]);
    expect(r.itdarts.map(x => x.title)).toEqual(['Match', 'Darts', 'Visits']);
    expect(r.itdarts[1].items.map(x => x.id)).toEqual([LEDS.bull.preset]);
  });
  it('puts a preset of the range that is not in LEDS in Other, at the end', () => {
    const r = presetSections([p(140), p(LEDS.offline.preset)]);
    expect(r.itdarts.map(x => x.title)).toEqual(['Board', 'Other']);
    expect(r.itdarts[1].items.map(x => x.id)).toEqual([140]);
  });
});

describe('rule groups', () => {
  const rule = (id: string, ...triggers: Trigger[]): Rule => ({ id, name: id, enabled: true, triggers, sounds: [], led: null });
  const rules = [
    rule('Next', { kind: 'nextPlayer' }),
    rule('T20', { kind: 'dart', dart: { n: 20, m: 3 } }),
    rule('Ton', { kind: 'range', min: 100, max: 180, checkout: 'any' }),
    rule('Bust', { kind: 'bust' }),
    rule('Big Fish', { kind: 'total', total: 170, checkout: 'only' }),
    rule('180', { kind: 'total', total: 180, checkout: 'any' }, { kind: 'dart', dart: { n: 20, m: 3 } }),
  ];
  const names = (s: { items: Rule[] }[]) => s.map(x => x.items.map(r => r.name));

  it('puts every rule in the group of its most important trigger, in the order of the map, with counts', () => {
    const s = ruleSections(rules);
    expect(s.map(x => x.id)).toEqual(['match', 'darts', 'visits', 'legEnd']);
    expect(s.map(x => x.items.length)).toEqual([1, 1, 3, 1]);
  });
  it('orders a group by priority and keeps the file order on a tie', () => {
    expect(names(ruleSections(rules))[2]).toEqual(['Bust', '180', 'Ton']);
    const twins = [rule('B', { kind: 'bust' }), rule('A', { kind: 'bust' })];
    expect(names(ruleSections(twins))).toEqual([['B', 'A']]);
  });
  it('keeps only the chosen group', () => {
    expect(names(ruleSections(rules, 'visits'))).toEqual([['Bust', '180', 'Ton']]);
    expect(ruleSections(rules, 'board')).toEqual([]);
  });
  it('has no groups for no rules', () => {
    expect(ruleSections([])).toEqual([]);
  });
});
