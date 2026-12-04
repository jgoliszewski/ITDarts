import { describe, expect, it } from 'vitest';
import { altRoute } from './alt.ts';

describe('altRoute', () => {
  it('gives the picked second route with the darts joined as on screen', () => {
    expect(altRoute(81, 3)).toBe('T15 · D18');
    expect(altRoute(140, 3)).toBe('T20 · D20 · D20');
  });

  it('keeps the split aim as text', () => {
    expect(altRoute(99, 3)).toBe('T19 · 10/6 · D16/D18');
  });

  it('has no route for a score the table leaves out', () => {
    expect(altRoute(170, 3)).toBeNull();
    expect(altRoute(40, 3)).toBeNull();
  });

  it('needs the whole route in the darts left', () => {
    expect(altRoute(140, 2)).toBeNull();
    expect(altRoute(81, 2)).toBe('T15 · D18');
    expect(altRoute(81, 1)).toBeNull();
  });

  it('is for double out only', () => {
    expect(altRoute(81, 3, false)).toBeNull();
  });
});
