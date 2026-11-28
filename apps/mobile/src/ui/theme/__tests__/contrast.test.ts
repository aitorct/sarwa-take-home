import { darkColors, lightColors, type ColorTokens } from '../colors';

// WCAG 2 contrast: text needs 4.5:1, controls and icons 3:1.
const TEXT = 4.5;
const CONTROL = 3;

// Every pair in the contrast table of docs/design/tokens.md, as [foreground, background, needs].
const PAIRS: [keyof ColorTokens, keyof ColorTokens, number][] = [
  ...(['textPrimary', 'textSecondary', 'textTertiary', 'up', 'down', 'accent'] as const).flatMap(
    (foreground) =>
      (['bg', 'surface', 'surfaceElevated'] as const).map(
        (background) =>
          [foreground, background, TEXT] as [keyof ColorTokens, keyof ColorTokens, number],
      ),
  ),
  ...(['textPrimary', 'textSecondary', 'textTertiary', 'accent', 'up', 'down'] as const).map(
    (foreground) =>
      [foreground, 'surfacePressed', TEXT] as [keyof ColorTokens, keyof ColorTokens, number],
  ),
  ['textPrimary', 'appBarScrolled', TEXT],
  ['textSecondary', 'appBarScrolled', TEXT],
  ['onAccent', 'accent', TEXT],
  ['onInverseSurface', 'inverseSurface', TEXT],
  ['onInverseSecondary', 'inverseSurface', CONTROL],
  ['inverseAccent', 'inverseSurface', CONTROL],
  ['accent', 'navIndicator', CONTROL],
  // The Biggest moves card's title and period on its frame.
  ['onTonalFrame', 'tonalFrame', TEXT],
  ['textSecondary', 'tonalFrame', TEXT],
  ['monogramInk', 'monogram1', TEXT],
  ['monogramInk', 'monogram2', TEXT],
  ['monogramInk', 'monogram3', TEXT],
  ['monogramInk', 'monogram4', TEXT],
  ['textSecondary', 'separator', TEXT],
  ['textPrimary', 'separator', TEXT],
];

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (a, b) => b - a,
  );
  return (lighter! + 0.05) / (darker! + 0.05);
}

describe('contrast', () => {
  it('covers every pair in the spec', () => {
    expect(PAIRS).toHaveLength(39);
  });

  describe.each([
    ['light', lightColors],
    ['dark', darkColors],
  ])('%s theme', (_theme, colors) => {
    it.each(PAIRS)('%s on %s meets %s:1', (foreground, background, needs) => {
      const ratio = contrastRatio(colors[foreground], colors[background]);
      expect(ratio).toBeGreaterThanOrEqual(needs);
    });

    it('shows skeleton-elevated on surface-elevated as skeleton shows on surface', () => {
      // tokens.md: 1.18 and 1.26 against 1.18 and 1.24.
      const elevated = contrastRatio(colors.skeletonElevated, colors.surfaceElevated);
      const card = contrastRatio(colors.skeleton, colors.surface);
      expect(Math.abs(elevated - card)).toBeLessThan(0.05);
    });
  });

  it('matches the spec for a known pair', () => {
    // tokens.md gives 16.75:1 for text-primary on bg in light.
    expect(contrastRatio(lightColors.textPrimary, lightColors.bg)).toBeCloseTo(16.75, 2);
  });
});
