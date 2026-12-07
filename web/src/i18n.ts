// The language of the UI (docs/UI.md, Język; docs/adr/0006). Code is written in English and the English text is the
// dictionary key: `t('Take control')`. `pl.ts` holds the Polish for every key, and the key types make `typecheck` fail
// on a text without one. The server and the games always speak English; only this module translates.
import type { Lang } from '../../server/protocol.ts';
import { pl } from './pl.ts';

export type { Lang };
type Pl = typeof pl;
/** Texts with one Polish form. */
export type Key = { [K in keyof Pl]: Pl[K] extends string ? K : never }[keyof Pl];
/** Texts counted by a number: Polish has three forms (1 gracz, 2 gracze, 5 graczy). */
export type CountKey = Exclude<keyof Pl, Key>;
type Vars = Record<string, string | number>;

const LANG_KEY = 'itdarts.lang';
// The last language the server sent, so a Polish kiosk does not flash English before the first state.
// Read here, not through util.ts, which imports this module.
const saved = () => { try { return localStorage.getItem(LANG_KEY); } catch { return null; } };
let lang: Lang = saved() === 'pl' ? 'pl' : 'en';
const setHtml = () => { if (typeof document !== 'undefined') document.documentElement.lang = lang; };
setHtml();

export const getLang = (): Lang => lang;
export function setLang(l: Lang | undefined) {
  const next = l === 'pl' ? 'pl' : 'en';
  if (next === lang) return;
  lang = next;
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* storage is a convenience only */ }
  setHtml();
}

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s);
/** `Out|bobs27`: the part after the bar only tells two Polish meanings of one English text apart. */
const english = (key: string) => key.replace(/\|[^|]*$/, '');
const dict = pl as Record<string, string | readonly [string, string, string]>;

/** The text in the current language; `{name}` places take `vars`. */
export function t(key: Key, vars?: Vars): string {
  return fill(lang === 'pl' ? pl[key] : english(key), vars);
}

const rules = new Intl.PluralRules('pl');
/** A counted text: `tn(n, '{n} player', '{n} players')`. The singular is the key; `{n}` is filled in. */
export function tn(n: number, one: CountKey, many: string, vars?: Vars): string {
  const all = { n, ...vars };
  if (lang !== 'pl') return fill(n === 1 ? english(one) : many, all);
  const forms = pl[one];
  const rule = rules.select(n);
  return fill(rule === 'one' ? forms[0] : rule === 'few' ? forms[1] : forms[2], all);
}

/**
 * A text that comes from the server or from `games/*` (errors, option labels, How to play), which the types cannot see:
 * English when Polish is missing. `i18n.test.ts` walks those texts and fails on a missing one.
 */
export function tr(text: string, vars?: Vars): string {
  const hit = lang === 'pl' ? dict[text] : undefined;
  return fill(typeof hit === 'string' ? hit : english(text), vars);
}

/** True when `pl.ts` has this text: for the test over the server's and the games' texts. */
export const hasPolish = (text: string) => typeof dict[text] === 'string';

/** The locale for dates. Numbers keep the dot in both languages (docs/UI.md, Język). */
export const dateLocale = () => (lang === 'pl' ? 'pl-PL' : 'en-GB');
