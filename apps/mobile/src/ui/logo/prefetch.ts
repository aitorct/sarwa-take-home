// Warms the cache with the list's logos once it arrives, as plan 009, Decision 4, describes, so a
// row scrolled into view later loads its logo from disk rather than the network. iOS keeps each
// image in memory by URL, so its rows below the fold show at once; Android keys its memory cache
// by the view's size, so a prefetch there fills the disk cache only.
import { Image } from 'expo-image';
import { Platform } from 'react-native';

import { hasLogoFailed } from './failed';

export function prefetchLogos(urls: readonly (string | undefined)[]): void {
  const pending = urls.filter((url): url is string => url !== undefined && !hasLogoFailed(url));
  if (pending.length === 0) return;
  // A failed prefetch changes nothing: each logo still loads, and fails, where it shows.
  Image.prefetch(pending, Platform.OS === 'ios' ? 'memory-disk' : 'disk').catch(() => undefined);
}

/** For the gallery: empties both caches, so the next load comes from the network. */
export async function clearLogoCaches(): Promise<void> {
  await Promise.all([Image.clearMemoryCache(), Image.clearDiskCache()]);
}

/**
 * For the gallery: empties the memory cache only, so the next load comes from disk and plays the
 * fade a network load plays, which a memory hit skips.
 */
export async function clearLogoMemoryCache(): Promise<void> {
  await Image.clearMemoryCache();
}
