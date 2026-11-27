// The market's queries as hooks, and prefetching for press-in, as plan 005, Decision 6,
// describes. Their data carries no prices: those come from useLiveQuote.
import type { Range } from '@markets/contracts';
import { onlineManager, useQuery } from '@tanstack/react-query';
import { useMemo, useSyncExternalStore } from 'react';

import { useMarket } from '@/core/market/context';

import { assetDetailOptions, assetHistoryOptions, assetListOptions } from './queries';

/** Every asset in market-cap order, with its 1D sparkline. */
export function useAssetList() {
  const { api } = useMarket();
  return useQuery(assetListOptions(api));
}

/** A stock's profile: the asset and its description. */
export function useAssetDetail(id: string) {
  const { api } = useMarket();
  return useQuery(assetDetailOptions(api, id));
}

/** A range of a stock's history, ending at the price when it was fetched. */
export function useAssetHistory(id: string, range: Range) {
  const { api } = useMarket();
  return useQuery(assetHistoryOptions(api, id, range));
}

/** Prefetches a stock's detail and a range of its history, as press-in on a row does. */
export function usePrefetch() {
  const { api, queryClient } = useMarket();
  return useMemo(
    () => ({
      detail: (id: string) => queryClient.prefetchQuery(assetDetailOptions(api, id)),
      history: (id: string, range: Range) =>
        queryClient.prefetchQuery(assetHistoryOptions(api, id, range)),
    }),
    [api, queryClient],
  );
}

/** Whether the query layer counts the market as reachable, which follows health, for diagnostics. */
export function useQueriesOnline(): boolean {
  return useSyncExternalStore(
    (listener) => onlineManager.subscribe(() => listener()),
    () => onlineManager.isOnline(),
  );
}
