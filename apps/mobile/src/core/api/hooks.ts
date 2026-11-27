// The market's queries as hooks, and prefetching for press-in, as plan 005, Decision 6,
// describes. Their data carries no prices: those come from useLiveQuote.
import type { Range } from '@markets/contracts';
import { onlineManager, useQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { useMarket } from '@/core/market/context';

import { assetKeys } from './keys';
import {
  assetDetailOptions,
  assetHistoryOptions,
  assetListOptions,
  fetchAssetList,
  type ListedAsset,
} from './queries';

/** Every asset in market-cap order, with its 1D sparkline. */
export function useAssetList() {
  const { api } = useMarket();
  return useQuery(assetListOptions(api));
}

/**
 * Refreshes the list once, as a pull to refresh with rows on screen does, as plan 006, Decision 10,
 * describes: one request with no retries, so a failure shows within the client's timeout. Success
 * writes the list to the cache, where structural sharing keeps every unchanged asset, series
 * included, and returns it. A failure throws a `RequestError` that says whether the stream was
 * live.
 */
export function useRefreshAssetList(): () => Promise<ListedAsset[]> {
  const { api, queryClient } = useMarket();
  return useCallback(async () => {
    const assets = await fetchAssetList(api, new AbortController().signal);
    return queryClient.setQueryData<ListedAsset[]>(assetKeys.list(), assets) ?? assets;
  }, [api, queryClient]);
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
