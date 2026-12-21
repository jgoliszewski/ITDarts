// The pure parts of the Board panel and Record attempt popups (docs/UI.md, Panel tarczy, Pobijanie rekordu).
import { describe, expect, it, vi } from 'vitest';
vi.mock('../net.ts', () => ({ onFx: () => () => {}, send: async () => ({ ok: true }), useSnapshot: () => ({}) }));
// The Effects page's modules watch the address when they load; the tests run without a browser.
vi.mock('./effects/parts.tsx', () => ({ Switch: () => null }));
import { boardDarts, boardPageUrl } from './BoardPanel.tsx';
import { attemptColumns, teamLine } from './Lobby.tsx';

const dart = (at: number) => ({ text: 'Throw detected · S20', at, coords: { x: 0, y: 0.5 } });
const line = (text: string, at: number) => ({ text, at });

describe('Board panel darts', () => {
  // Newest first, as the server keeps the log.
  const log = [dart(90), dart(80), line('Takeout finished', 70), line('Takeout started', 60), dart(50), dart(40), line('Detection started', 30), dart(20)];

  it('shows the darts since the last takeout, oldest first', () => {
    expect(boardDarts(log, null).map(e => e.at)).toEqual([80, 90]);
  });

  it('starts again after a reset by hand or from the panel', () => {
    expect(boardDarts([dart(90), line('Manual reset', 85), dart(80)], null).map(e => e.at)).toEqual([90]);
    expect(boardDarts([dart(90), line('Reset', 85), dart(80)], null).map(e => e.at)).toEqual([90]);
  });

  it('ignores lines that do not clear the board', () => {
    expect(boardDarts([dart(90), line('Detection started', 85), line('Reset failed: timeout', 84), dart(80)], null).map(e => e.at)).toEqual([80, 90]);
  });

  it('in Test board shows every dart since the test began, takeouts or not', () => {
    expect(boardDarts(log, 45).map(e => e.at)).toEqual([50, 80, 90]);
  });

  it('is empty with no darts', () => {
    expect(boardDarts([line('Takeout finished', 10)], null)).toEqual([]);
    expect(boardDarts([], 0)).toEqual([]);
  });
});

describe('Board Manager page address', () => {
  it("reaches a board on the server's own laptop by the host the page came from", () => {
    expect(boardPageUrl('localhost:3180', '192.168.1.170')).toBe('http://192.168.1.170:3180/');
    expect(boardPageUrl('127.0.0.1:3180', 'localhost')).toBe('http://localhost:3180/');
  });

  it('keeps the port of a Fake board that stepped aside', () => {
    expect(boardPageUrl('localhost:3181', 'localhost')).toBe('http://localhost:3181/');
  });

  it('opens a board elsewhere at its own address', () => {
    expect(boardPageUrl('192.168.1.50:3180', 'localhost')).toBe('http://192.168.1.50:3180/');
  });
});

describe('Record attempt player tiles', () => {
  it('are 4 a row up to 12 players (3 rows), 5 up to 15, then 6', () => {
    expect([1, 4, 8, 9, 12, 13, 15, 16, 18, 30].map(attemptColumns)).toEqual([4, 4, 4, 4, 4, 5, 5, 6, 6, 6]);
  });
});

describe('Record attempt team line', () => {
  it('joins up to three names with a comma and an ampersand', () => {
    expect(teamLine([])).toBe('');
    expect(teamLine(['Ola'])).toBe('Ola');
    expect(teamLine(['Ola', 'Ewa'])).toBe('Ola & Ewa');
    expect(teamLine(['Ola', 'Ewa', 'Kuba'])).toBe('Ola, Ewa & Kuba');
  });

  it('from four names says how many more, so it stays one line', () => {
    expect(teamLine(['Ola', 'Ewa', 'Kuba', 'Zosia'])).toBe('Ola, Ewa, Kuba +1');
    expect(teamLine(['Ewa', 'Bartek', 'Ola', 'Tomek', 'Zosia', 'Kuba'])).toBe('Ewa, Bartek, Ola +3');
  });
});
