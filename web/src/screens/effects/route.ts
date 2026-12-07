// Addresses of the Effects page (docs/EFEKTY.md, Układ strony): /effects/<tab>, and /effects/rules/<id> or /new for the editor.

import { m } from '../../i18n.ts';

export type Tab = 'rules' | 'sounds' | 'leds' | 'caller';
export const TABS: [Tab, string][] = [['rules', m('Rules')], ['sounds', m('Sounds')], ['leds', m('LEDs')], ['caller', m('Caller')]];

export interface Route {
  tab: Tab;
  /** In Rules: a rule id, 'new', or null for the list. */
  rule: string | null;
}

/** Anything else, the old /effects/playback too, opens Rules. */
export function parseRoute(path: string): Route {
  const [, , tab, sub] = path.split('/');
  const t = (TABS.some(([k]) => k === tab) ? tab : 'rules') as Tab;
  return { tab: t, rule: t === 'rules' && sub ? sub : null };
}
