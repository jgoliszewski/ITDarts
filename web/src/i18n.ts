// The client's side of the language (games/i18n.ts): remembers the last one the server sent and sets `<html lang>`.
import type { Lang } from '../../games/i18n.ts';
import { getLang, setLang as set } from '../../games/i18n.ts';

export * from '../../games/i18n.ts';

const LANG_KEY = 'itdarts.lang';
const setHtml = () => { if (typeof document !== 'undefined') document.documentElement.lang = getLang(); };
// The last language the server sent, so a Polish kiosk does not flash English before the first state.
// Read here, not through util.ts, which imports this module.
try { set(localStorage.getItem(LANG_KEY) === 'pl' ? 'pl' : 'en'); } catch { /* storage is a convenience only */ }
setHtml();

export function setLang(l: Lang | undefined) {
  set(l);
  try { localStorage.setItem(LANG_KEY, getLang()); } catch { /* storage is a convenience only */ }
  setHtml();
}
