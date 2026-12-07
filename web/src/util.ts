import { useEffect, useState, useSyncExternalStore } from 'react';
import { dateLocale, t } from './i18n.ts';

export function deviceName(): string {
  const ua = navigator.userAgent;
  if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return 'Laptop';
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua)) return 'iPad';
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'Android phone' : 'Android tablet';
  if (/Windows/.test(ua)) return 'Windows PC';
  if (/Macintosh/.test(ua)) return 'Mac';
  return 'Browser';
}

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    l => {
      const m = matchMedia(query);
      m.addEventListener('change', l);
      return () => m.removeEventListener('change', l);
    },
    () => matchMedia(query).matches,
  );
}

/** Wide screens get the scoreboard; narrow ones the phone pilot. */
export const useWide = () => useMedia('(min-width: 900px) and (min-height: 500px)');

export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export const fmtAvg = (v: number | null | undefined) => (v === null || v === undefined ? '–' : v.toFixed(1));
export const fmtNum = (v: number | null | undefined) => (v === null || v === undefined ? '–' : String(v));

export function ago(at: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 60) return t('{n} s ago', { n: s });
  if (s < 3600) return t('{n} min ago', { n: Math.round(s / 60) });
  if (s < 86400) return t('{n} h ago', { n: Math.round(s / 3600) });
  return t('{n} d ago', { n: Math.round(s / 86400) });
}

export function shortDate(at: number): string {
  return new Date(at).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
}

export type Theme = 'dark' | 'light';
const THEME_KEY = 'itdarts.theme';

/** Dark or light Grafit for this browser only (docs/UI.md, Menu Pilota); dark until changed. */
export const theme = {
  get: (): Theme => (store.get(THEME_KEY) === 'light' ? 'light' : 'dark'),
  set(t: Theme) {
    store.set(THEME_KEY, t);
    document.documentElement.dataset.theme = t;
  },
};

export const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string | null) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // storage is a convenience only
    }
  },
};
