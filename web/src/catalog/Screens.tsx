// Catalog tab: whole screens. Each frame is the real app (App.tsx) on a state saved from a real hub (screens/capture.ts),
// at the kiosk's and the phone's own size, scaled down to fit.
import { useLayoutEffect, useRef, useState } from 'react';
import type { Command } from '../../../server/protocol.ts';
import { App } from '../App.tsx';
import { toast } from '../components/primitives.tsx';
import { showState } from '../net.ts';
import { API, SCREENS } from './screens/states.ts';
import { CatalogCard, Examples } from './shared.tsx';

const frameUrl = (id: string, theme: string) => `?screen=${id}&theme=${theme}`;

/** The frame's page: the app on one saved state. Commands only say what they would send; the lobby's fetches get the saved answers. */
export function screenPage(id: string, theme: string) {
  const screen = SCREENS.find(s => s.id === id) ?? SCREENS[0];
  document.documentElement.dataset.theme = theme;
  const real = window.fetch;
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.pathname + input.search : input.url;
    return url in API ? Promise.resolve(new Response(JSON.stringify(API[url]))) : real(input, init);
  };
  showState(screen.state, (cmd: Command) => toast({ text: `Sends ${cmd.type}` }));
  return <App />;
}

/** An iframe at the device's size, scaled to the width of its box. */
export function Frame({ src, w, h, title }: { src: string; w: number; h: number; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div ref={box} className="screen-frame" style={{ aspectRatio: `${w} / ${h}` }}>
      <iframe title={title} src={src} width={w} height={h} style={{ transform: `scale(${scale})` }} />
    </div>
  );
}

export function ScreensTab({ theme }: { theme: string }) {
  const [shown, setShown] = useState(SCREENS[0]);
  const src = frameUrl(shown.id, theme);
  return (
    <CatalogCard title={shown.label} wide note={<>The app itself on a state from a real match. Taps say what they would send. <a href={src} target="_blank" rel="noreferrer">Open full size</a></>}>
      <Examples label="Screens" items={SCREENS} shown={shown} onPick={setShown} />
      <div className="screen-pair">
        <Frame key={`k-${src}`} src={src} w={1920} h={1080} title={`${shown.label} · scoreboard`} />
        <Frame key={`p-${src}`} src={src} w={390} h={844} title={`${shown.label} · pilot`} />
      </div>
    </CatalogCard>
  );
}
