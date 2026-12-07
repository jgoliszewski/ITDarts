// The language of the UI (docs/UI.md, Język; docs/adr/0006). Code is written in English and the English text is the
// dictionary key: `t('Take control')`. `pl.ts` holds the Polish for every key, and the key types make `typecheck` fail
// on a text without one. One module for the games, the server and the client: the server sets the language from
// `settings` and the games build their sentences in it; the client sets it from the state (web/src/i18n.ts).
import { pl } from './pl.ts';

export type Lang = 'en' | 'pl';
type Pl = typeof pl;
/** Texts with one Polish form. */
export type Key = { [K in keyof Pl]: Pl[K] extends string ? K : never }[keyof Pl];
/** Texts counted by a number: Polish has three forms (1 gracz, 2 gracze, 5 graczy). */
export type CountKey = Exclude<keyof Pl, Key>;
type Vars = Record<string, string | number>;

let lang: Lang = 'en';
export const getLang = (): Lang => lang;
export function setLang(l: Lang | undefined) { lang = l === 'pl' ? 'pl' : 'en'; }

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s);
/** `Out|bobs27`: the part after the bar only tells two Polish meanings of one English text apart. */
const english = (key: string) => key.replace(/\|[^|]*$/, '');
const dict = pl as Record<string, string | readonly [string, string, string]>;

/** The text in the current language; `{name}` places take `vars`. */
export function t(key: Key, vars?: Vars): string {
  return fill(lang === 'pl' ? pl[key] : english(key), vars);
}

/**
 * Marks a text written once at module level (option labels, How to play, Trigger names), where `t()` would freeze the
 * language of the moment the module loaded. It stays English here; whoever shows it calls `tr()`.
 */
export const m = <K extends Key>(key: K): K => key;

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
 * A text the types cannot see: one written once at module level (game names in rules, option labels, How to play,
 * Trigger names) or sent by the server as an error. English when Polish is missing; `games/pl.test.ts` walks those
 * texts and fails on a missing one.
 */
export function tr(text: string, vars?: Vars): string {
  const hit = lang === 'pl' ? dict[text] : undefined;
  return fill(typeof hit === 'string' ? hit : english(text), vars);
}

/** True when `pl.ts` has this text: for the test over the server's and the games' texts. */
export const hasPolish = (text: string) => typeof dict[text] === 'string';

/** The locale for dates. Numbers keep the dot in both languages (docs/UI.md, Język). */
export const dateLocale = () => (lang === 'pl' ? 'pl-PL' : 'en-GB');
