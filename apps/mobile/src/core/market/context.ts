// The market's React context, in a file that imports only types from the rest of core, so the
// hooks in realtime, status and api can read it while createMarket imports their modules, with
// no import cycle.
import { createContext, useContext } from 'react';

import type { Market } from './createMarket';

export const MarketContext = createContext<Market | null>(null);

/** The market's services, from the nearest MarketProvider. */
export function useMarket(): Market {
  const market = useContext(MarketContext);
  if (!market)
    throw new Error('useMarket needs a MarketProvider above it; the root layout renders one.');
  return market;
}
