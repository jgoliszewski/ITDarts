import { describe, expect, it } from 'vitest';
import { MAX_ZOOM, uiZoom } from './uiZoom.ts';

describe('uiZoom', () => {
  it('leaves a phone and a small laptop at 100%', () => {
    expect(uiZoom(390, 844)).toBe(1);
    expect(uiZoom(1280, 720)).toBe(1);
    expect(uiZoom(1366, 768)).toBe(1);
  });

  it('grows with a big laptop screen, held back by the shorter side', () => {
    expect(uiZoom(1536, 960)).toBe(1.2);
    expect(uiZoom(1536, 864)).toBe(1.08);
  });

  it('stops at 125%', () => {
    expect(uiZoom(1920, 1200)).toBe(MAX_ZOOM);
    expect(uiZoom(2560, 1440)).toBe(MAX_ZOOM);
  });
});
