import { afterEach, describe, expect, it } from 'vitest';
import { setLang, t, tn, tr } from './i18n.ts';
import { pl } from '../../games/pl.ts';
import { ago, shortDate } from './util.ts';

afterEach(() => setLang('en'));

describe('t', () => {
  it('gives the English key until the language is Polish', () => {
    expect(t('Take control')).toBe('Take control');
    setLang('pl');
    expect(t('Take control')).toBe('Przejmij sterowanie');
    setLang('en');
    expect(t('Take control')).toBe('Take control');
  });

  it('fills the places in both languages', () => {
    expect(t('{who} took control', { who: 'iPhone' })).toBe('iPhone took control');
    setLang('pl');
    expect(t('{who} took control', { who: 'iPhone' })).toBe('iPhone steruje teraz meczem');
  });

  it('drops the context after the bar in English', () => {
    expect(t('Out|bobs27')).toBe('Out');
    setLang('pl');
    expect(t('Out|bobs27')).toBe('Odpada');
  });
});

describe('tn', () => {
  it('picks one of two English forms', () => {
    expect([0, 1, 2, 5].map(n => tn(n, '{n} player', '{n} players'))).toEqual(['0 players', '1 player', '2 players', '5 players']);
  });

  it('picks one of three Polish forms', () => {
    setLang('pl');
    expect([0, 1, 2, 4, 5, 12, 21, 22, 25, 112].map(n => tn(n, '{n} player', '{n} players')))
      .toEqual(['0 graczy', '1 gracz', '2 gracze', '4 gracze', '5 graczy', '12 graczy', '21 graczy', '22 gracze', '25 graczy', '112 graczy']);
  });
});

describe('tr', () => {
  it('translates a text the server sent and leaves an unknown one in English', () => {
    expect(tr('Take control first')).toBe('Take control first');
    setLang('pl');
    expect(tr('Take control first')).toBe('Najpierw przejmij sterowanie');
    expect(tr('Kuba')).toBe('Kuba');
  });

  it('keeps the bar in a name somebody typed and drops the context of a dictionary key', () => {
    expect(tr('Crowd | loud')).toBe('Crowd | loud');
    expect(tr('Out|bobs27')).toBe('Out');
    setLang('pl');
    expect(tr('Crowd | loud')).toBe('Crowd | loud');
    expect(tr('Out|bobs27')).toBe('Odpada');
  });
});

describe('dates and times', () => {
  it('follow the language', () => {
    const at = Date.UTC(2026, 11, 4, 12);
    expect(shortDate(at)).toBe('4 Dec');
    expect(ago(0, 120_000)).toBe('2 min ago');
    setLang('pl');
    expect(shortDate(at)).toBe('4 gru');
    expect(ago(0, 120_000)).toBe('2 min temu');
  });
});

describe('pl.ts', () => {
  it('keeps the places of every key (of the singular, in a counted text)', () => {
    const places = (s: string) => [...s.matchAll(/\{\w+\}/g)].map(m => m[0]).sort().join();
    const off = Object.entries(pl).filter(([key, value]) => places(typeof value === 'string' ? value : value[0]) !== places(key)).map(([key]) => key);
    expect(off).toEqual([]);
  });
});
