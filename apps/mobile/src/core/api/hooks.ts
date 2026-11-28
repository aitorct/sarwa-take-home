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
  fetchAssetDetail,
  fetchAssetHistory,
  fetchAssetList,
  type AssetProfile,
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

/**
 * Refreshes a stock's detail and one range of its history once each, as a pull to refresh on the
 * detail screen does: one request each with no retries, written to the cache, like
 * `useRefreshAssetList`. Both run together; a failure throws the first `RequestError`, which says
 * whether the stream was live, after every success has been written.
 */
export function useRefreshDetail(): (id: string, range: Range) => Promise<void> {
  const { api, queryClient } = useMarket();
  return useCallback(
    async (id: string, range: Range) => {
      const signal = new AbortController().signal;
      const [detail, history] = await Promise.allSettled([
        fetchAssetDetail(api, id, signal),
        fetchAssetHistory(api, id, range, signal),
      ]);
      if (detail.status === 'fulfilled')
        queryClient.setQueryData<AssetProfile>(assetKeys.detail(id), detail.value);
      if (history.status === 'fulfilled')
        queryClient.setQueryData(assetKeys.history(id, range), history.value);
      const failed = [detail, history].find((result) => result.status === 'rejected');
      if (failed) throw failed.reason;
    },
    [api, queryClient],
  );
}

/** Marks a range of a stock's history stale, refetching it now if a screen shows it. */
export function useInvalidateHistory(): (id: string, range: Range) => void {
  const { queryClient } = useMarket();
  return useCallback(
    (id: string, range: Range) => {
      // A refetch already in flight is joined, not cancelled, so triggers that land together
      // make one request.
      void queryClient.invalidateQueries(
        { queryKey: assetKeys.history(id, range), exact: true },
        { cancelRefetch: false },
      );
    },
    [queryClient],
  );
}

/** Prefetches a stock's detail and a range of its history, as press-in on a row does. */
export function usePrefetch() {
  const { api, queryClient } = useMarket();
  return useMemo(
    () => ({
      detail: (id: string) => queryClient.prefetchQuery(assetDetailOptions(api, id)),
      history: (id: string, range: Range) =>
        queryClient.prefetchQuery(assetHistoryOptions(api, id, range)),
      /** Whether a range's history is cached, and whether its last request failed. */
      historyState: (id: string, range: Range) => {
        const key = assetHistoryOptions(api, id, range).queryKey;
        return {
          cached: queryClient.getQueryData(key) !== undefined,
          failed: queryClient.getQueryState(key)?.status === 'error',
        };
      },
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
