// Color tokens, converted once from docs/design/tokens.json (version 1). From plan 003 on, this
// file is the source of truth for the values; docs/design/tokens.md describes each token's use.
// Aliases such as `neutral` are resolved. The mockup-only `glass` token is left out: the app uses
// the system's Liquid Glass material.

export type ColorTokens = {
  /** Screen background, behind grouped cards. */
  bg: string;
  /** Grouped cards: the list card, stat tiles, About. */
  surface: string;
  /** Raised surfaces: menus, the long-press preview, bordered buttons, and the iOS capsule's solid fallback. */
  surfaceElevated: string;
  /** A pressed row on iOS, under its content. Every text and tone token keeps at least 4.5:1 on it. */
  surfacePressed: string;
  /** Android's top app bar once the list scrolls under it: one step off bg, distinct from surface. */
  appBarScrolled: string;
  /** Hairlines between rows, and the Android range buttons. */
  separator: string;
  /** Prices, symbols, titles and values, and the header star's outline when off. At least 15:1 on bg and surface in both themes. */
  textPrimary: string;
  /** Names, captions, labels and the period. At least 4.5:1 on every surface in both themes. */
  textSecondary: string;
  /** Hints, the chart's reference line, stale values and the capsule's gray dot on iOS. At least 4.5:1 on every surface in both themes. */
  textTertiary: string;
  /** Cobalt: the watched star, selection, the chart line, the swipe action and primary buttons. Never green, red or yellow. At least 4.5:1 on every surface in both themes. */
  accent: string;
  /** Text and icons on the accent: the swipe action's label, button labels. */
  onAccent: string;
  /** A rise: change text, sparklines. Reserved for performance, and always paired with a sign and an arrow. */
  up: string;
  /** A fall: change text, sparklines. Reserved for performance, and always paired with a sign and an arrow. */
  down: string;
  /** An unchanged value, 0.00%, shown without an arrow. */
  neutral: string;
  /** Prices and changes that may be out of date, always with a clock glyph, and the chart's line while stale. */
  stale: string;
  /** The detail chart's line. */
  chartLine: string;
  /** Top stop of the chart's gradient, fading to clear at the base. */
  chartFill: string;
  /** The dotted line at the range's start price. */
  chartReference: string;
  /** Skeleton blocks while content loads. */
  skeleton: string;
  /** The shimmer's moving highlight, swept across skeleton blocks once loading has lasted 300 ms. Lighter than `skeleton` in both themes. */
  skeletonHighlight: string;
  /** Skeleton blocks on `surface-elevated`, such as the long-press preview's, where `skeleton` would nearly vanish in dark. */
  skeletonElevated: string;
  /** Android's status snackbar. */
  inverseSurface: string;
  /** Text on the Android snackbar. */
  onInverseSurface: string;
  /** Secondary marks on the Android snackbar: the connecting and reconnecting dot and the offline glyph. At least 3:1 on inverse-surface. */
  onInverseSecondary: string;
  /** The accent on inverse-surface, such as the Live dot on the Android snackbar, where the regular accent would reach only 2.45:1. At least 3:1 on inverse-surface. */
  inverseAccent: string;
  /** Android navigation bar's active indicator, set explicitly so dynamic color can't replace the brand. The accent icon on it reaches 3:1. */
  navIndicator: string;
  /** The letter on every monogram circle; at least 10:1 on each. */
  monogramInk: string;
  /** Monogram circle: sky. Each stock takes one of eight circles from a hash of its id. */
  monogram1: string;
  /** Monogram circle: blue. */
  monogram2: string;
  /** Monogram circle: indigo. */
  monogram3: string;
  /** Monogram circle: violet. */
  monogram4: string;
  /** Monogram circle: plum. */
  monogram5: string;
  /** Monogram circle: sand. */
  monogram6: string;
  /** Monogram circle: ochre. */
  monogram7: string;
  /** Monogram circle: slate. */
  monogram8: string;
};

export const lightColors: ColorTokens = {
  bg: '#F3F4F6',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfacePressed: '#ECEEF1',
  appBarScrolled: '#E9EBEE',
  separator: '#E3E5E9',
  textPrimary: '#0E1116',
  textSecondary: '#4A515C',
  textTertiary: '#656B78',
  accent: '#2E4BFF',
  onAccent: '#FFFFFF',
  up: '#08703C',
  down: '#C0262D',
  neutral: '#4A515C',
  stale: '#656B78',
  chartLine: '#2E4BFF',
  chartFill: '#2E4BFF29',
  chartReference: '#656B78',
  skeleton: '#ECEEF1',
  skeletonHighlight: '#FFFFFF',
  skeletonElevated: '#ECEEF1',
  inverseSurface: '#262A31',
  onInverseSurface: '#F3F4F6',
  onInverseSecondary: '#B8BDC6',
  inverseAccent: '#8FA2FF',
  navIndicator: '#DDE3FF',
  monogramInk: '#0E1116',
  monogram1: '#CFE6F7',
  monogram2: '#D6DEFF',
  monogram3: '#DDD9FB',
  monogram4: '#E8DCFA',
  monogram5: '#F1DAF0',
  monogram6: '#EFE3CF',
  monogram7: '#F6E2B8',
  monogram8: '#DCE2EA',
};

export const darkColors: ColorTokens = {
  bg: '#0B0D11',
  surface: '#16191F',
  surfaceElevated: '#1F232B',
  surfacePressed: '#22262E',
  appBarScrolled: '#12151A',
  separator: '#272B33',
  textPrimary: '#F3F4F6',
  textSecondary: '#A3A9B4',
  textTertiary: '#8E95A1',
  accent: '#6E86FF',
  onAccent: '#0B0D11',
  up: '#3DD68C',
  down: '#FF6B6B',
  neutral: '#A3A9B4',
  stale: '#8E95A1',
  chartLine: '#6E86FF',
  chartFill: '#6E86FF3D',
  chartReference: '#8E95A1',
  skeleton: '#252A33',
  skeletonHighlight: '#313743',
  skeletonElevated: '#2B303A',
  inverseSurface: '#E6E8EC',
  onInverseSurface: '#16191F',
  onInverseSecondary: '#4A515C',
  inverseAccent: '#2E4BFF',
  navIndicator: '#232E66',
  monogramInk: '#F3F4F6',
  monogram1: '#12344A',
  monogram2: '#1A2A5E',
  monogram3: '#262359',
  monogram4: '#33245A',
  monogram5: '#43224A',
  monogram6: '#3E3326',
  monogram7: '#4A3712',
  monogram8: '#2A323D',
};
