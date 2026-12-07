// Motion of the route block (docs/UI.md, Checkout i Setup): one move for every change. A dart that changes flips like a
// departure-board flap, out downwards and in from above; darts both routes share stay put, hits turn green in place.
// Plain DOM with the Web Animations API, driven by RouteHint; the prototype is .scratch/checkout-anim.
import { t } from '../i18n.ts';
import type { RouteEvent, RouteShow, RouteSub } from './route.ts';

const P = 'perspective(600px) ';
const OUT: Keyframe[] = [{ transform: P + 'rotateX(0)', opacity: 1 }, { transform: P + 'rotateX(-90deg)', opacity: 0.3 }];
const IN: Keyframe[] = [{ transform: P + 'rotateX(90deg)', opacity: 0.3 }, { transform: P + 'rotateX(0)', opacity: 1 }];
const OUT_MS = 130, IN_MS = 170, STEP = 60, FLASH = 150;
const EASE = 'cubic-bezier(.23,1,.32,1)';

interface Tok { label: string; el: HTMLSpanElement }

export class RouteAnimator {
  private toks: Tok[] = [];
  private seq = { caps: 0, sub: 0 };
  private text = { caps: '', sub: '' };
  private readonly caps: HTMLElement;
  private readonly row: HTMLElement;
  private readonly sub: HTMLElement;

  constructor(private readonly root: HTMLElement) {
    this.caps = root.querySelector('.caps')!;
    this.row = root.querySelector('.row')!;
    this.sub = root.querySelector('.sub')!;
  }

  private ms(n: number) {
    return matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : n;
  }

  private anim(el: Element, kf: Keyframe[], ms: number, o: { delay?: number; easing?: string; composite?: CompositeOperation } = {}) {
    return el.animate(kf, { duration: this.ms(ms), delay: this.ms(o.delay ?? 0), easing: o.easing ?? EASE, fill: 'both', composite: o.composite ?? 'replace' });
  }

  private rect(el: Element) {
    const a = el.getBoundingClientRect(), b = this.root.getBoundingClientRect();
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
  }

  /** A copy of a leaving dart, where it stood, so the row can already hold the new route. */
  private ghost(t: Tok) {
    const r = this.rect(t.el), g = t.el.cloneNode(true) as HTMLSpanElement;
    g.classList.add('ghost', 'num');
    Object.assign(g.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, transform: '' });
    this.root.appendChild(g);
    return g;
  }

  private out(el: Element, delay: number, remove = true) {
    const a = this.anim(el, OUT, OUT_MS, { delay, easing: 'ease-in' });
    if (remove) a.finished.then(() => el.remove(), () => el.remove());
    return a;
  }

  private make(label: string): Tok {
    const el = document.createElement('span');
    el.className = 'aim';
    el.textContent = label;
    return { label, el };
  }

  update(show: RouteShow, ev: RouteEvent, missed: boolean) {
    const before = new Map(this.toks.map(t => [t, this.rect(t.el)]));
    const old = this.toks, L = [...show.kept, ...show.toks], nk = show.kept.length;
    const isOk = (t: Tok) => t.el.classList.contains('ok');
    const sameRoute = old.length === L.length && old.every((t, i) => t.label === L[i]);
    const exits: Tok[] = [], enters: Tok[] = [];
    let next: Tok[] = [], insert: Tok | null = null;

    // A hit, a checkout on the route, a bust: nothing moves, only the colour changes.
    if (ev === 'bust' || (sameRoute && ev !== 'enter')) next = old;
    else if (ev === 'checkout') {
      const k = old.findIndex(t => t.label === L.at(-1) && !isOk(t));
      if (k >= 0) {
        next = [...old.slice(0, nk).filter((t, i) => t.label === L[i] && isOk(t)), old[k]];
        old.forEach(t => !next.includes(t) && exits.push(t));
      } else {
        exits.push(...old);
        next = L.map(l => this.make(l));
        enters.push(...next);
      }
    } else if (ev === 'end') exits.push(...old);
    else if (ev === 'enter') {
      exits.push(...old);
      next = L.map(l => this.make(l));
      enters.push(...next);
    } else if (ev === 'undo' && L.length === old.length + 1 && L.slice(nk + 1).every((l, i) => l === old[nk + i]?.label) && old.slice(0, nk).every((t, i) => t.label === L[i])) {
      // The undone dart comes back where it was thrown from.
      insert = this.make(L[nk]);
      next = [...old.slice(0, nk), insert, ...old.slice(nk)];
    } else {
      // Keep the darts both routes end with (usually the double), flip the rest.
      let s = 0;
      while (s < old.length && s < L.length && old[old.length - 1 - s].label === L[L.length - 1 - s] && !isOk(old[old.length - 1 - s])) s++;
      exits.push(...old.slice(0, old.length - s));
      L.slice(0, L.length - s).forEach(l => {
        const t = this.make(l);
        next.push(t);
        enters.push(t);
      });
      next = next.concat(old.slice(old.length - s));
    }
    // The planned dart that was missed shows red for a moment before the route changes.
    const miss = missed ? old.find(t => !isOk(t)) ?? null : null;
    const fd = miss ? FLASH : 0;

    const ghosts = exits.map(t => {
      const g = this.ghost(t);
      if (t === miss) g.classList.add('red');
      return g;
    });
    next.forEach((t, i) => {
      t.el.getAnimations().forEach(a => a.cancel());
      t.el.classList.toggle('sep', i < next.length - 1);
      t.el.classList.toggle('red', show.mode === 'bust');
      t.el.classList.toggle('ok', i < nk || show.mode === 'done');
    });
    this.row.replaceChildren(...next.map(t => t.el));
    this.root.dataset.mode = show.mode;
    this.toks = next;

    ghosts.forEach((g, i) => this.out(g, fd + i * STEP));
    // Darts that stay slide to their new place.
    next.forEach(t => {
      const b = before.get(t);
      if (!b) return;
      const a = this.rect(t.el), dx = b.x - a.x, dy = b.y - a.y;
      if (Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5) this.anim(t.el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], 300, { delay: fd });
    });
    const lag = ghosts.length ? OUT_MS : 0;
    enters.forEach((t, i) => this.anim(t.el, IN, IN_MS, { delay: fd + lag + i * STEP }));
    if (insert) this.anim(insert.el, IN, IN_MS);
    if (ev === 'bust') {
      this.anim(this.row, [{ transform: 'none' }, { transform: 'translateX(-.09em)', offset: 0.18 }, { transform: 'translateX(.08em)', offset: 0.42 },
        { transform: 'translateX(-.05em)', offset: 0.66 }, { transform: 'none' }], 300, { easing: 'ease-out' });
    }
    const pop = ev === 'checkout' ? next.at(-1) : ev === 'hit' ? next[nk - 1] : null;
    if (pop) {
      pop.el.style.transformOrigin = '50% 60%';
      this.anim(pop.el, [{ transform: 'scale(1)' }, { transform: 'scale(1.1)', offset: 0.4 }, { transform: 'scale(1)' }], 320, { composite: 'add', easing: 'ease-out' });
    }
    this.swap('caps', show.caps, el => (el.textContent = show.caps));
    this.swap('sub', subKey(show.sub), el => fillSub(el, show.sub));
  }

  /** The heading and the line under the route flip like the darts. A newer change wins. */
  private swap(which: 'caps' | 'sub', key: string, fill: (el: HTMLElement) => void) {
    if (key === this.text[which]) return;
    const el = this[which], had = this.text[which] !== '', seq = ++this.seq[which];
    this.text[which] = key;
    el.getAnimations().forEach(a => a.cancel());
    const go = () => {
      if (seq !== this.seq[which]) return;
      fill(el);
      if (key) this.anim(el, IN, IN_MS);
    };
    if (!had) go();
    else this.out(el, 0, false).finished.then(go, () => undefined);
  }
}

const subKey = (s: RouteSub | null) => (!s ? '' : s.kind === 'alt' ? t('or {route}', { route: s.route }) : t('leaves {n}', { n: s.leaves }));

function fillSub(el: HTMLElement, s: RouteSub | null) {
  el.replaceChildren();
  if (!s) return;
  if (s.kind === 'alt') {
    el.textContent = t('or {route}', { route: s.route });
    return;
  }
  const b = document.createElement('b');
  b.textContent = String(s.leaves);
  el.append(t('leaves {n}').replace('{n}', ''), b);
}
