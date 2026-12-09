import { describe, expect, it } from 'vitest';
import { kioskCommand } from './kiosk.ts';

const URL = 'http://localhost:3000/';
const only = (...paths: string[]) => (p: string) => paths.includes(p);

describe('kioskCommand', () => {
  it('takes Edge on Windows when config.json names no browser', () => {
    const k = kioskCommand(URL, 'data', null, only('C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'), 'win32');
    expect(k?.path).toBe('C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe');
    expect(k?.args).toContain('--kiosk');
    expect(k?.args).not.toContain('--password-store=basic');
  });

  it('finds Chrome on Linux and keeps the GNOME keyring out of the kiosk', () => {
    const k = kioskCommand(URL, 'data', null, only('/usr/bin/google-chrome-stable'), 'linux');
    expect(k?.path).toBe('/usr/bin/google-chrome-stable');
    expect(k?.args).toEqual(expect.arrayContaining(['--kiosk', URL, '--password-store=basic', '--autoplay-policy=no-user-gesture-required']));
  });

  it('prefers the browser from config.json when it exists', () => {
    const k = kioskCommand(URL, 'data', '/opt/chrome', only('/opt/chrome', '/usr/bin/google-chrome-stable'), 'linux');
    expect(k?.path).toBe('/opt/chrome');
  });

  it('falls back when the configured browser is missing, e.g. the Windows path from config.example.json on Linux', () => {
    const k = kioskCommand(URL, 'data', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', only('/snap/bin/chromium'), 'linux');
    expect(k?.path).toBe('/snap/bin/chromium');
  });

  it('gives null when no browser is installed', () => {
    expect(kioskCommand(URL, 'data', null, () => false, 'linux')).toBeNull();
  });
});
