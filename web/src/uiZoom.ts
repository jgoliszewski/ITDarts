import { useLayoutEffect } from 'react';

/**
 * Players (/stats), /effects and the menu are sized in px for a phone. On a big screen they grow like a
 * browser zoom, from 100% at 1280×800 up to 125% (DESIGN.md, Układ). A phone and a 1280×720 laptop stay at 100%.
 */
export const MAX_ZOOM = 1.25;

export function uiZoom(width: number, height: number): number {
  const z = Math.min(MAX_ZOOM, Math.max(1, Math.min(width / 1280, height / 800)));
  return Math.round(z * 100) / 100;
}

/** The zoom the page is drawn at now: 1 unless a zoomed page is open. */
export function pageZoom(): number {
  return document.documentElement.classList.contains('ui-zoom') ? uiZoom(innerWidth, innerHeight) : 1;
}

function update() {
  document.documentElement.style.setProperty('--ui-zoom', String(uiZoom(innerWidth, innerHeight)));
}

/** Keeps --ui-zoom on <html> current; `page` zooms the whole page (Players, /effects), otherwise only the menu uses it. */
export function useUiZoom(page: boolean) {
  useLayoutEffect(() => {
    update();
    addEventListener('resize', update);
    return () => removeEventListener('resize', update);
  }, []);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('ui-zoom', page);
  }, [page]);
}
