import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fakeBoardPort, loadConfig, localPortUse, pickFakeBoardPort, type PortUse } from './config.ts';

describe('config flags', () => {
  it('keeps the defaults without flags', () => {
    const c = loadConfig([], resolve('no-config.json'));
    expect(c.effectsDir).toBe(resolve('effects'));
    expect(c.webDir).toBe(resolve('dist/web'));
    expect(c.port).toBe(3000);
  });

  it('takes --effects and --web as resolved paths, next to the other flags', () => {
    const c = loadConfig(['--port', '3300', '--board', 'localhost:3380', '--data', 'tmp/data', '--effects', 'tmp/effects', '--web', 'tmp/web'], resolve('no-config.json'));
    expect(c).toMatchObject({ port: 3300, board: 'localhost:3380', dataDir: resolve('tmp/data'), effectsDir: resolve('tmp/effects'), webDir: resolve('tmp/web') });
  });
});

describe('fakeBoardPort', () => {
  it('is 3180 for a real board and for the stock simulator', () => {
    expect(fakeBoardPort('192.168.1.183:3180')).toBe('3180');
    expect(fakeBoardPort('localhost:3180')).toBe('3180');
  });
  it('follows a local simulator on another port, so a side instance never starts one on 3180', () => {
    expect(fakeBoardPort('localhost:3380')).toBe('3380');
    expect(fakeBoardPort('127.0.0.1:3380')).toBe('3380');
  });
});

describe('pickFakeBoardPort', () => {
  const ports = (uses: Record<number, PortUse>) => async (port: number) => uses[port] ?? 'free';

  it('starts the simulator on the preferred port when it is free', async () => {
    expect(await pickFakeBoardPort('3180', ports({}))).toBe('3180');
  });
  it('joins a simulator that already serves there (npm run dev:fake, dev:shot)', async () => {
    expect(await pickFakeBoardPort('3380', ports({ 3380: 'fake' }))).toBe('3380');
  });
  it('steps aside from a real Board Manager on the same laptop, so the switch never lands on the real board', async () => {
    expect(await pickFakeBoardPort('3180', ports({ 3180: 'other' }))).toBe('3181');
    expect(await pickFakeBoardPort('3180', ports({ 3180: 'other', 3181: 'other' }))).toBe('3182');
  });
});

describe('localPortUse', () => {
  const serve = (version: string) =>
    new Promise<Server>(ok => { const srv = createServer((_q, r) => r.end(version)).listen(0, '127.0.0.1', () => ok(srv)); });
  const portOf = (srv: Server) => (srv.address() as AddressInfo).port;

  it('tells our simulator from a real Board Manager and from a free port', async () => {
    const fake = await serve('2.1.0-fake'), real = await serve('2.2.0');
    const gone = portOf(real);
    try {
      expect(await localPortUse(portOf(fake))).toBe('fake');
      expect(await localPortUse(portOf(real))).toBe('other');
    } finally {
      fake.close();
      real.close();
    }
    await new Promise(ok => real.on('close', ok));
    expect(await localPortUse(gone)).toBe('free');
  });
});
