import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';
import { pageZoom, uiZoom } from '../uiZoom.ts';

type Placement = 'center' | 'bottom' | 'right' | 'parent';

// In the page's own px: on a zoomed page (uiZoom.ts) the screen holds fewer of them.
function viewport() {
  const { clientWidth, clientHeight } = document.documentElement;
  const view = window.visualViewport;
  const z = pageZoom();
  return {
    width: (view?.width ?? clientWidth) / z,
    height: (view?.height ?? clientHeight) / z,
    top: (view?.offsetTop ?? 0) / z,
    left: (view?.offsetLeft ?? 0) / z,
    layoutHeight: clientHeight / z,
  };
}

function watchSize(update: () => void, ...nodes: HTMLElement[]) {
  const observer = new ResizeObserver(update);
  nodes.forEach(node => observer.observe(node, { box: 'border-box' }));
  const view = window.visualViewport;
  window.addEventListener('resize', update);
  view?.addEventListener('resize', update);
  view?.addEventListener('scroll', update);
  update();
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', update);
    view?.removeEventListener('resize', update);
    view?.removeEventListener('scroll', update);
  };
}

function fit(node: HTMLElement, width: number, height: number, most = 1) {
  const naturalWidth = node.offsetWidth;
  const naturalHeight = node.offsetHeight;
  if (!naturalWidth || !naturalHeight) return;
  node.style.setProperty('--popup-fit', String(Math.max(0, Math.min(most, width / naturalWidth, height / naturalHeight))));
}

/**
 * Leave layout at its natural size and fit the whole surface, including its interactive controls.
 * `grow`: on a big screen it may also grow, up to the zoom of Players and /effects (the menu on the kiosk).
 */
export function usePopupFit(ref: RefObject<HTMLElement | null>, placement: Placement = 'center', active = true, grow = false) {
  useLayoutEffect(() => {
    const node = ref.current;
    if (!active || !node) return;
    const parent = placement === 'parent' ? node.parentElement : null;
    const update = () => {
      if (parent) {
        const style = getComputedStyle(parent);
        const width = parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        const height = parent.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
        fit(node, width, height);
        return;
      }
      const { width, height, top, left, layoutHeight } = viewport();
      if (placement === 'center') {
        node.style.setProperty('--popup-center-x', `${left + width / 2}px`);
        node.style.setProperty('--popup-center-y', `${top + height / 2}px`);
        fit(node, width - 32, height - 32, grow ? uiZoom(innerWidth, innerHeight) / pageZoom() : 1);
      } else if (placement === 'bottom') {
        node.style.setProperty('--popup-bottom', `${Math.max(0, layoutHeight - top - height)}px`);
        fit(node, width, height - 12);
      } else {
        fit(node, width, height);
      }
    };
    return watchSize(update, node, ...(parent ? [parent] : []));
  }, [ref, placement, active, grow]);
}

export function useDropdownFit(list: RefObject<HTMLElement | null>, button: RefObject<HTMLButtonElement | null>, open: boolean) {
  useLayoutEffect(() => {
    const node = list.current;
    const anchor = button.current;
    if (!open || !node || !anchor) return;
    const update = () => {
      const view = viewport();
      const rect = anchor.getBoundingClientRect();
      const ancestorScale = rect.width / anchor.offsetWidth;
      if (!ancestorScale) return;
      const inset = 8 + 6 * ancestorScale;
      const below = view.top + view.height - rect.bottom - inset;
      const above = rect.top - view.top - inset;
      const opensAbove = below < node.offsetHeight * ancestorScale && above > below;
      node.dataset.side = opensAbove ? 'above' : 'below';
      fit(node, (view.width - 16) / ancestorScale, (opensAbove ? above : below) / ancestorScale);
    };
    const stop = watchSize(update, node, anchor);
    window.addEventListener('scroll', update, { capture: true, passive: true });
    return () => {
      stop();
      window.removeEventListener('scroll', update, true);
    };
  }, [list, button, open]);
}
