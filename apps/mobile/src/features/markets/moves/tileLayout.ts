// How the Biggest moves card lays out its two tiles, decided once per language, text size and
// window width from the row's own measures, as plan 009, Decision 2, orders the fallbacks: two
// tiles with sparklines; two tiles without, as a row hides its sparkline first; then one column
// with sparklines, at the largest text sizes.
//
// The spacing is 2 points tighter than the exploration canvas drew it, at Aitor's call: with the
// canvas's, a double-digit move such as "▲ +13.64%", 68 points on a 402-point iPhone, didn't fit
// beside the sparkline, so no phone would have shown one.
import { space } from '@/ui/theme';

import { SPARKLINE_WIDTH } from '../sparkline/Sparkline';

/** The card's margin on each side of the screen, as the list card's. */
const CARD_MARGIN = space[4];
/** The tonal frame's padding at its sides, around the tiles. */
export const FRAME_PADDING = space[2];
/** Between the two tiles. */
export const TILE_GAP = space[2];
/**
 * A tile's padding at its sides and top, and the card header's top padding: the card's own inset,
 * between the spacing scale's 8 and 12, as the design system's card specifies.
 */
export const TILE_PADDING = 10;
/** A tile's logo or monogram, before the text scale. */
export const TILE_LOGO_SIZE = 24;
/** Between the logo and the text. */
export const TILE_INNER_GAP = 6;
/** The least space between the text and the sparkline. */
export const TILE_SPARKLINE_GAP = space[1];

export type TileLayout = 'sparkline' | 'compact' | 'stacked';

/**
 * How much larger than a row's a tile draws its sparkline. Side by side, a tile keeps the row's
 * size. Stacked, it spans the card as a row does, so its sparkline grows with the text, as its logo
 * and type do: 60 by 31 points at the rows' cap of 1.3 times (Aitor's call in plan 009's review).
 */
export function tileSparklineScale(tiles: TileLayout, textScale: number): number {
  return tiles === 'stacked' ? textScale : 1;
}

export function tileLayout({
  windowWidth,
  textScale,
  symbol,
  change,
}: {
  windowWidth: number;
  /** The rows' text scale: the system's, capped. */
  textScale: number;
  /** The widest symbol in the list, in the row's symbol style. */
  symbol: number;
  /** The widest change, a rise or a fall, in the row's change style. */
  change: number;
}): TileLayout {
  const frame = windowWidth - CARD_MARGIN * 2 - FRAME_PADDING * 2;
  const content = (frame - TILE_GAP) / 2 - TILE_PADDING * 2;
  const text = Math.max(symbol, change);
  const beside = content - TILE_LOGO_SIZE * textScale - TILE_INNER_GAP;
  if (text <= beside - TILE_SPARKLINE_GAP - SPARKLINE_WIDTH) return 'sparkline';
  if (text <= beside) return 'compact';
  return 'stacked';
}
