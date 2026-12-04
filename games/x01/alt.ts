// The second checkout route (docs/UI.md, Ekran wyników): William Hill's alternate routes and Münster's table, 77 picked scores.
// Double out only. A split aim ("T19 10/6 D16/D18": S10 or S6, then the double that is left) stays text to show.

/** Score to route, darts split by spaces. */
const ALT: Record<number, string> = {
  41: 'S9 D16', 42: 'S10 D16', 43: 'S11 D16', 44: 'S12 D16', 45: 'S13 D16', 46: 'S14 D16',
  47: 'S15 D16', 48: 'S16 D16', 49: 'S17 D16', 50: 'S18 D16', 51: 'S19 D16', 52: 'S20 D16',
  61: 'T15 D8', 63: 'T13 D12', 64: 'T8 D20', 65: 'T11 D16', 66: 'T18 D6', 67: 'T9 D20',
  69: 'T15 D12', 70: 'T18 D8', 71: 'T17 D10', 72: 'T12 D18', 74: 'T18 D10', 75: '25 Bull',
  79: 'T13 D20', 80: 'T16 D16', 81: 'T15 D18', 82: 'T14 D20', 84: 'T16 D18', 85: 'T19 D14',
  88: 'T16 D20', 90: 'T18 D18', 91: '25 T16 D9', 92: '25 T17 D8', 93: '25 T18 D7', 94: '25 T19 D6',
  95: 'Bull S5 D20', 99: 'T19 10/6 D16/D18', 102: 'T20 10/6 D16/D18', 103: 'T19 6/10 D20/D18', 104: 'T19 S15 D16', 105: 'T20 S13 D16',
  106: 'T20 T10 D8', 107: 'T19 T10 D10', 108: 'T20 16/8 D16/D20', 109: 'T20 S9 D20', 110: 'T20 T10 D10', 111: 'T19 S14 D20',
  112: 'T20 T12 D8', 114: 'T19 S17 D20', 115: 'T20 S15 D20', 116: 'T20 S16 D20', 117: 'T19 S20 D20', 119: 'T19 T12 D13',
  121: 'T17 T20 D5', 123: 'T19 T16 D9', 124: 'T20 T14 D11', 125: 'T20 T15 D10', 128: 'T20 T18 D7', 129: 'T20 T19 D6',
  131: 'T17 D20 D20', 132: '25 T19 Bull', 133: 'T19 D18 D20', 134: 'T18 D20 D20', 135: '25 T20 Bull', 137: 'T19 D20 D20',
  138: 'T19 T19 D12', 139: 'T20 T19 D11', 140: 'T20 D20 D20', 142: 'T19 T19 D14', 143: 'T19 T18 D16', 146: 'T19 T19 D16',
  147: 'T19 T18 D18', 148: 'T20 T16 D20', 150: 'T19 T19 D18', 151: 'T19 T18 D20', 164: 'T19 T19 Bull',
};

/**
 * The second route for `score`, as the screen shows it ("T15 · D18"), or null: only with double out, and only when the whole
 * route fits in the darts left in the visit.
 */
export function altRoute(score: number, dartsLeft: number, doubleOut = true): string | null {
  const route = doubleOut ? ALT[score] : undefined;
  if (!route) return null;
  const darts = route.split(' ');
  return darts.length <= dartsLeft ? darts.join(' · ') : null;
}
