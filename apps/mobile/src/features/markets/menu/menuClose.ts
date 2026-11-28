// How long each platform's long-press menu takes to close, which neither API reports, as plan
// 008, Decision 6, describes. The Watchlist waits for it before a row slides out, and iOS's menu
// action holds its label for it, so nothing changes under the closing menu.
import { Platform } from 'react-native';

/**
 * How long each platform's menu takes to close after its action, before the row slides out, so
 * the row never moves under the closing menu (plan 008, Decision 6). Measured on device from the
 * action to the last frame showing the menu, its preview or its dimming, plus a frame. With motion
 * on: about 232 ms for iOS's context menu with its preview, and 116 ms for Compose's menu. With
 * Reduce Motion, iOS cross-fades the menu, its dimming within 2 levels of the background after
 * 315 to 340 ms (its last 1% fades over another 80 ms), and Android's "Remove animations" closes
 * it in the next frame, so the row goes at once.
 */
export function menuCloseMs(reduced: boolean): number {
  if (Platform.OS === 'ios') return reduced ? 330 : 250;
  return reduced ? 0 : 130;
}
