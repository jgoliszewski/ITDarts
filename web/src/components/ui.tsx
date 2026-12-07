import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { ClientState, Command } from '../../../server/protocol.ts';
import type { Result } from '../net.ts';
import { tr } from '../i18n.ts';
import { send } from '../net.ts';
import { toast } from './primitives.tsx';

export * from './primitives.tsx';
export * from './controls.tsx';

/** Sends a command and shows the server's error, if any. */
export async function act(cmd: Command): Promise<Result> {
  const r = await send(cmd);
  if (!r.ok) toast({ text: tr(r.error ?? 'Something went wrong'), kind: 'error' });
  return r;
}

// ---------- QR ----------

// The page's own port, so the QR points at Vite (5173) in dev and at the server in production.
export function pilotUrl(s: ClientState): string {
  const url = s.urls[0];
  return url && location.port ? url.replace(/:\d+\/$/, `:${location.port}/`) : location.origin + '/';
}

export function Qr({ text }: { text: string }) {
  const [markup, setMarkup] = useState('');
  useEffect(() => {
    QRCode.toString(text, { type: 'svg', margin: 0, color: { dark: '#0A0A0B', light: '#F5F5F5' }, errorCorrectionLevel: 'M' })
      .then(setMarkup)
      .catch(() => setMarkup(''));
  }, [text]);
  return <div className="qr-box" role="img" aria-label={`QR code for ${text}`} dangerouslySetInnerHTML={{ __html: markup }} />;
}
