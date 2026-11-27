// Provides the market and its QueryClient to the app, and runs it while mounted. Fast Refresh
// keeps the root layout's state and runs this effect's cleanup before running it again, so an
// edit stops the market before starting it, and never leaves two sockets open.
import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';

import { MarketContext } from './context';
import type { Market } from './createMarket';

export function MarketProvider({ market, children }: { market: Market; children: ReactNode }) {
  useEffect(() => {
    market.start();
    return () => market.stop();
  }, [market]);

  return (
    <MarketContext value={market}>
      <QueryClientProvider client={market.queryClient}>{children}</QueryClientProvider>
    </MarketContext>
  );
}
