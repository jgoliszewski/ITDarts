import { join } from 'node:path';

/** Where the kiosk browser is looked for when config.json names none (or a missing one): Edge first, then Chrome. */
const BROWSERS: Partial<Record<NodeJS.Platform, string[]>> = {
  win32: [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ],
  linux: ['/usr/bin/microsoft-edge', '/usr/bin/google-chrome-stable', '/usr/bin/google-chrome', '/usr/bin/chromium', '/snap/bin/chromium'],
};

export interface KioskCommand {
  path: string;
  args: string[];
}

/** The browser and flags that open the scoreboard full screen, or null when no browser is installed. */
export function kioskCommand(
  url: string,
  dataDir: string,
  configured: string | null,
  exists: (path: string) => boolean,
  platform: NodeJS.Platform = process.platform,
): KioskCommand | null {
  const path = [configured, ...(BROWSERS[platform] ?? [])].find((p): p is string => !!p && exists(p));
  if (!path) return null;
  const args = [
    '--kiosk', url, '--edge-kiosk-type=fullscreen', '--no-first-run', '--disable-pinch', '--overscroll-history-navigation=0',
    // Sound plays without a click (docs/EFEKTY.md).
    '--autoplay-policy=no-user-gesture-required',
    // A separate profile keeps the kiosk window apart from the user's own browser, so closing it is safe.
    `--user-data-dir=${join(dataDir, 'kiosk-profile')}`,
  ];
  if (platform === 'linux') {
    args.push(
      // Automatic login leaves the GNOME keyring locked, and the browser would ask for its password on every start.
      '--password-store=basic',
      // Power cut or a hard reset: no "Restore pages?" bubble over the scoreboard.
      '--hide-crash-restore-bubble',
      '--no-default-browser-check',
      // Brings up the GNOME on-screen keyboard for text fields on the touch screen.
      '--enable-wayland-ime',
    );
  }
  return { path, args };
}
