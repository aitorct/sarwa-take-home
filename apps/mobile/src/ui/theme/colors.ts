// Color tokens, converted once from docs/design/tokens.json (version 1), and moved to cobalt day and
// cobalt night by plan 009. From plan 003 on, this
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
  /** A pressed row or Biggest moves tile on iOS, under its content. Every text and tone token keeps at least 4.5:1 on it. */
  surfacePressed: string;
  /** Android's top app bar with content under it: the large flexible bar blends to it as it collapses; the small bar takes it once content scrolls under it. */
  appBarScrolled: string;
  /** Hairlines between rows, and the Android range buttons. */
  separator: string;
  /** Prices, symbols, titles and values, and the header star's outline when off. At least 15:1 on bg and surface in both themes. */
  textPrimary: string;
  /** Names, labels and the period. At least 4.5:1 on every surface and on tonalFrame in both themes. */
  textSecondary: string;
  /** Hints, the chart's reference line, stale values and the capsule's gray dot on iOS. At least 4.5:1 on every surface in both themes. */
  textTertiary: string;
  /** Cobalt: the watched star, selection, the detail chart's line, the swipe action and primary buttons. Never green, red or yellow. At least 4.5:1 on every surface in both themes. */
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
  /** The detail chart's line: the one chart in the brand's color. Sparklines and tiles use up, down and neutral. */
  chartLine: string;
  /** Top stop of the chart's gradient, fading to clear at the base. */
  chartFill: string;
  /** Top stop of the chart's gradient while stale: `stale` with chartFill's alpha. */
  chartFillStale: string;
  /** The dotted line at the range's start price. */
  chartReference: string;
  /** Skeleton blocks while content loads. */
  skeleton: string;
  /** The shimmer's moving highlight, swept across skeleton blocks once loading has lasted 300 ms. Lighter than `skeleton` in both themes. */
  skeletonHighlight: string;
  /** Skeleton blocks on `surface-elevated`, such as the long-press preview's; it shows there as `skeleton` shows on `surface`. */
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
  /** The Biggest moves card's frame, around its two tiles on surface. */
  tonalFrame: string;
  /** The card's title, "Biggest moves", on tonalFrame. */
  onTonalFrame: string;
  /** A one-pixel ring inside every logo and monogram circle, so a white or a dark mark keeps its edge on any surface. */
  logoRing: string;
  /** The letter on every monogram circle; at least 10:1 on each. */
  monogramInk: string;
  /** Monogram circle: sky. Each stock takes one of four circles from a hash of its id; a monogram is the fallback: it shows after a logo fails and where a company has none, never while one loads. */
  monogram1: string;
  /** Monogram circle: blue. */
  monogram2: string;
  /** Monogram circle: indigo. */
  monogram3: string;
  /** Monogram circle: slate. */
  monogram4: string;
};

export const lightColors: ColorTokens = {
  bg: '#EEF1FA',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfacePressed: '#E8ECF8',
  appBarScrolled: '#E6EAF6',
  separator: '#DEE2F0',
  textPrimary: '#0E1116',
  textSecondary: '#475070',
  textTertiary: '#5E6684',
  accent: '#2E4BFF',
  onAccent: '#FFFFFF',
  up: '#08703C',
  down: '#C0262D',
  neutral: '#475070',
  stale: '#5E6684',
  chartLine: '#2E4BFF',
  chartFill: '#2E4BFF29',
  chartFillStale: '#5E668429',
  chartReference: '#5E6684',
  skeleton: '#E8ECF8',
  skeletonHighlight: '#FFFFFF',
  skeletonElevated: '#E8ECF8',
  inverseSurface: '#232A45',
  onInverseSurface: '#EEF1FA',
  onInverseSecondary: '#B4BBD4',
  inverseAccent: '#8FA2FF',
  navIndicator: '#DDE3FF',
  tonalFrame: '#DFE5FF',
  onTonalFrame: '#2438D9',
  logoRing: '#0E11161A',
  monogramInk: '#0E1116',
  monogram1: '#D9E8F7',
  monogram2: '#DCE2FF',
  monogram3: '#E3E0FB',
  monogram4: '#E0E6EF',
};

export const darkColors: ColorTokens = {
  bg: '#080B19',
  surface: '#121834',
  surfaceElevated: '#1A2142',
  surfacePressed: '#1E2649',
  appBarScrolled: '#0E1328',
  separator: '#222A4A',
  textPrimary: '#F3F4F6',
  textSecondary: '#A6AECB',
  textTertiary: '#8A93B4',
  accent: '#6E86FF',
  onAccent: '#080B19',
  up: '#3DD68C',
  down: '#FF6B6B',
  neutral: '#A6AECB',
  stale: '#8A93B4',
  chartLine: '#6E86FF',
  chartFill: '#6E86FF3D',
  chartFillStale: '#8A93B43D',
  chartReference: '#8A93B4',
  skeleton: '#202950',
  skeletonHighlight: '#2C3663',
  skeletonElevated: '#28315C',
  inverseSurface: '#E4E8F6',
  onInverseSurface: '#121834',
  onInverseSecondary: '#475070',
  inverseAccent: '#2E4BFF',
  navIndicator: '#26326E',
  tonalFrame: '#1B2560',
  onTonalFrame: '#B4C2FF',
  logoRing: '#F3F4F624',
  monogramInk: '#F3F4F6',
  monogram1: '#1B2456',
  monogram2: '#1A2A5E',
  monogram3: '#21265C',
  monogram4: '#16305A',
};
