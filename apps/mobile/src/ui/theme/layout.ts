// Spacing, size, radius and shadow tokens, converted once from docs/design/tokens.json.
// Left out: `radius-group-inner`, which Material's connected button group draws itself on
// Android, and `shadow-lift` and `shadow-segment`, which the system draws.
import { Platform } from 'react-native';

/** Text in a list row grows with the system's text size up to this scale, then holds (plan 006, Decision 16). */
export const ROW_TEXT_SCALE_CAP = 1.3;

/** The watched star's size in a row, before the text scale. */
export const STAR_SIZE = 14;

/** A row's monogram or logo circle, before the text scale. */
export const MONOGRAM_SIZE = 36;

export const space = {
  /** Gap between a symbol and its watched star; between price and change. */
  1: 4,
  /** Gap between stat tiles; capsule spacing above the tab bar. */
  2: 8,
  /** Gap between a row's columns; row vertical padding. */
  3: 12,
  /** Screen margins and card padding. */
  4: 16,
  /** Space between sections of the detail screen. */
  6: 24,
  /** Space around empty and error states. */
  8: 32,
} as const;

export const size = {
  /** Minimum row height: 64 points on iOS, 72 dp on Android. Rows grow with text. */
  rowMinHeight: Platform.select({ ios: 64, default: 72 }),
  /** Minimum touch target: 44 points on iOS, 48 dp on Android. */
  touchTarget: Platform.select({ ios: 44, default: 48 }),
} as const;

export const radius = {
  /** The range selector's track and thumb; native controls keep their own shape. */
  segment: 999,
  /** Stat tiles. */
  tile: 14,
  /** Grouped cards: the list card and About. */
  card: 16,
  /** The Biggest moves card's tonal frame. */
  frame: 20,
  /** The Biggest moves tiles, concentric with the frame across its 8-point padding. */
  frameTile: 12,
  /** The long-press preview. */
  preview: 22,
  /** Android's status snackbar, Material's extra-small corner. */
  snackbar: 4,
  /** The iOS status capsule and pill-shaped buttons. */
  capsule: 999,
} as const;

/** Shadows for surfaces that float above content: Android's status snackbar and menus. */
export type ShadowTokens = { overlay: string };

export const lightShadows: ShadowTokens = { overlay: '0 3px 10px rgba(0, 0, 0, 0.18)' };
export const darkShadows: ShadowTokens = { overlay: '0 3px 10px rgba(0, 0, 0, 0.5)' };
