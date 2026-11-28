// The row's shared geometry, from docs/design/ux-foundations.md, sections 2 and 6, and plan 006's
// Design › The row: every row of a list takes the same price column, sized from the widest price
// in the list with one digit to spare, so prices align and a tick never shifts the layout, and the
// list decides once whether its sparklines fit. While prices are stale, the clock before the price
// takes the spare room; the column grows only by what the spare room can't hold, in every row at
// once, so prices stay aligned.
import { ICON_BOX_SCALE } from '@/ui/icons';
import { MONOGRAM_SIZE, ROW_TEXT_SCALE_CAP, STAR_SIZE } from '@/ui/theme';

import { tileLayout, type TileLayout } from '../moves/tileLayout';
import { SPARKLINE_WIDTH } from '../sparkline/Sparkline';

export { MONOGRAM_SIZE, ROW_TEXT_SCALE_CAP, STAR_SIZE };

export const CLOCK_SIZE = 12;

/** The card's margin on each side of the screen. */
export const CARD_MARGIN = 16;
const ROW_PADDING = 16;
/** The space between the row's columns. */
export const COLUMN_GAP = 12;
/** The gap between a glyph and the text it marks, such as the clock before a stale price. */
export const MARK_GAP = 4;
/** Rows at least this wide keep 24 points between the sparkline and the price; narrower ones 12. */
const WIDE_ROW = 380;

/** Widths measured in the row's own text styles, at the current text size and locale. */
export type RowMeasures = {
  /** The widest price in the list. */
  price: number;
  /** The widest price in the list with one more digit, and its grouping separator if it adds one. */
  spare: number;
  /** The widest change, rise or fall, such as "▼ −88.88%". */
  change: number;
  /** The widest symbol in the list. */
  symbol: number;
  /** About eight characters of a name, the least a name keeps before sparklines hide. */
  name: number;
};

/** Before any price arrives, the column is sized for prices with this many integer digits. */
export const PLACEHOLDER_PRICE_DIGITS = 3;

/**
 * The texts placeholder rows size their price and change slots from, in the current locale, and
 * the spare-digit price the column's width allows for.
 */
export type PlaceholderTexts = { price: string; spare: string; change: string };

export type RowLayout = {
  /** The text scale rows draw at: the system's, capped. */
  textScale: number;
  /** The texts placeholders draw invisibly, the same the price column is measured with. */
  placeholder: PlaceholderTexts;
  /** The price column's width while prices are live, and while they're stale, with the clock. */
  priceWidth: { live: number; stale: number };
  sparkline: { visible: boolean; gapAfter: number };
  /** How the Biggest moves card lays out its tiles, from the same measures. */
  tiles: TileLayout;
};

/** The capped text scale for a system font scale. */
export function rowTextScale(fontScale: number): number {
  return Math.min(Math.max(fontScale, 1), ROW_TEXT_SCALE_CAP);
}

export function rowLayout({
  windowWidth,
  fontScale,
  measures,
  placeholder,
}: {
  windowWidth: number;
  fontScale: number;
  measures: RowMeasures;
  placeholder: PlaceholderTexts;
}): RowLayout {
  const textScale = rowTextScale(fontScale);
  const rowWidth = windowWidth - CARD_MARGIN * 2;
  const content = rowWidth - ROW_PADDING * 2;
  // The column fits the widest price with a digit to spare, and the widest change; while stale,
  // the widest price with the clock before it too.
  const live = Math.max(measures.spare, measures.change);
  const priceWidth = {
    live: Math.ceil(live),
    stale: Math.ceil(
      Math.max(live, measures.price + CLOCK_SIZE * ICON_BOX_SCALE * textScale + MARK_GAP),
    ),
  };
  const gapAfter = rowWidth >= WIDE_ROW ? 24 : 12;
  const monogram = MONOGRAM_SIZE * textScale;
  // Measured against the stale column, so going stale never hides or shows a sparkline.
  const identityWithSparkline =
    content - monogram - COLUMN_GAP - COLUMN_GAP - SPARKLINE_WIDTH - gapAfter - priceWidth.stale;
  // The symbol and its star never truncate, and the name keeps about eight characters. The star's
  // box is up to `ICON_BOX_SCALE` times its size, as Android's glyph box is.
  const identityMin = Math.max(
    measures.symbol + MARK_GAP + STAR_SIZE * ICON_BOX_SCALE * textScale,
    measures.name,
  );
  return {
    textScale,
    placeholder,
    priceWidth,
    sparkline: { visible: identityWithSparkline >= identityMin, gapAfter },
    tiles: tileLayout({ windowWidth, textScale, symbol: measures.symbol, change: measures.change }),
  };
}
