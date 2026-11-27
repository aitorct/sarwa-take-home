// The row's shared geometry, from docs/design/ux-foundations.md, sections 2 and 6, and plan 006's
// Design › The row: every row of a list takes the same price column, sized from the widest price it
// could show, so prices align and a tick never shifts the layout, and the list decides once whether
// its sparklines fit.
import { SPARKLINE_WIDTH } from '../sparkline/Sparkline';

/** Text in a row grows with the system's text size up to this scale, then holds (Decision 16). */
export const ROW_TEXT_SCALE_CAP = 1.3;

export const MONOGRAM_SIZE = 36;
export const STAR_SIZE = 14;
export const CLOCK_SIZE = 12;

const CARD_MARGIN = 16;
const ROW_PADDING = 16;
/** The space between the row's columns. */
export const COLUMN_GAP = 12;
/** The gap between a glyph and the text it marks, such as the clock before a stale price. */
export const MARK_GAP = 4;
/** Rows at least this wide keep 24 points between the sparkline and the price; narrower ones 12. */
const WIDE_ROW = 380;

/** Widths measured in the row's own text styles, at the current text size and locale. */
export type RowMeasures = {
  /** The widest price the list could show, with one digit to spare. */
  price: number;
  /** The widest change, such as "▼ -88.88%". */
  change: number;
  /** The widest symbol in the list. */
  symbol: number;
  /** About eight characters of a name, the least a name keeps before sparklines hide. */
  name: number;
};

export type RowLayout = {
  /** The text scale rows draw at: the system's, capped. */
  textScale: number;
  priceWidth: number;
  sparkline: { visible: boolean; gapAfter: number };
};

/** The capped text scale for a system font scale. */
export function rowTextScale(fontScale: number): number {
  return Math.min(Math.max(fontScale, 1), ROW_TEXT_SCALE_CAP);
}

export function rowLayout({
  windowWidth,
  fontScale,
  measures,
}: {
  windowWidth: number;
  fontScale: number;
  measures: RowMeasures;
}): RowLayout {
  const textScale = rowTextScale(fontScale);
  const rowWidth = windowWidth - CARD_MARGIN * 2;
  const content = rowWidth - ROW_PADDING * 2;
  // The column fits the widest price with the stale clock before it, and the widest change, so
  // going stale moves nothing.
  const priceWidth = Math.ceil(
    Math.max(measures.price + CLOCK_SIZE * textScale + MARK_GAP, measures.change),
  );
  const gapAfter = rowWidth >= WIDE_ROW ? 24 : 12;
  const monogram = MONOGRAM_SIZE * textScale;
  const identityWithSparkline =
    content - monogram - COLUMN_GAP - COLUMN_GAP - SPARKLINE_WIDTH - gapAfter - priceWidth;
  // The symbol and its star never truncate, and the name keeps about eight characters. The star's
  // box is up to 1.08 times its size, as Android's glyph box is.
  const identityMin = Math.max(
    measures.symbol + MARK_GAP + STAR_SIZE * 1.08 * textScale,
    measures.name,
  );
  return {
    textScale,
    priceWidth,
    sparkline: { visible: identityWithSparkline >= identityMin, gapAfter },
  };
}
