// Keeps every watched stock subscribed for the whole session, so the Watchlist opens with live
// prices. The root layout renders it inside the market's provider, which keeps core free of
// features, as plan 006, Decision 8, decides.
import { useQuoteSubscription } from '@/core/realtime';

import { useWatchedIds } from './store';

export function HoldWatched() {
  useQuoteSubscription(useWatchedIds());
  return null;
}
