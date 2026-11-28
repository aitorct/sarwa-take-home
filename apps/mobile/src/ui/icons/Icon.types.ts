// The app's icons by meaning, as docs/design/ux-foundations.md, section 6, lists them: SF Symbols
// on iOS and Material Symbols on Android. Plan 006, Decision 15, explains why Android draws them
// from embedded fonts.
import type { ColorValue } from 'react-native';

export type IconName =
  /** The small star after a watched stock's symbol. */
  | 'watched'
  /** The swipe action that adds a stock to the watchlist. */
  | 'watch'
  /** The swipe actions that remove a stock from the watchlist. */
  | 'unwatch'
  /** A price that may be out of date. */
  | 'stale'
  /** Offline, or the market can't be reached. */
  | 'offline'
  /** A request that failed while connected, and the route error. */
  | 'error'
  /** The empty market. */
  | 'market'
  /** The detail header's star while the stock isn't watched: an outline. */
  | 'starOff'
  /** The detail header's star while the stock is watched: filled, at the outline's outer edge. */
  | 'starOn'
  /** A chart range that couldn't load while connected. */
  | 'rangeError'
  /** The empty Watchlist: an outline star. */
  | 'watchlistEmpty';

export type IconProps = {
  name: IconName;
  /** The icon's box in points or dp, before text scaling. */
  size: number;
  color: ColorValue;
  /**
   * The largest text scale the icon follows, so it grows with the text beside it. 1 keeps it at
   * `size`. Defaults to 1.5, as the spec caps icons that sit beside text.
   */
  maxScale?: number;
  /** For tests only: icons are hidden from screen readers, so they have no accessible handle. */
  testID?: string;
};

/**
 * The widest box an icon draws, as a multiple of its size: the em square of Android's Material
 * Symbols, measured on device. Layouts that keep room for an icon use it on both platforms.
 */
export const ICON_BOX_SCALE = 1.08;

/** The scale an icon draws at: the system's text scale, capped. */
export function iconScale(fontScale: number, maxScale = 1.5): number {
  return Math.min(Math.max(fontScale, 1), maxScale);
}
