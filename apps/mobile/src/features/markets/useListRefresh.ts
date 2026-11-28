// Pull to refresh for a list of the market's stocks, Stocks and the Watchlist alike, as plan 006,
// Decision 10, describes and plan 008, Decision 5, shares: a pull reconnects, then refreshes the
// list once with rows on screen, or refetches it otherwise. A failure while the stream was live
// posts "Couldn't refresh"; while it wasn't, the capsule already explains the outage. A pull also
// lets logos that failed load again, and every list both screens show has its logos prefetched
// (plan 009, Decision 4).
import type { UseQueryResult } from '@tanstack/react-query';
import { useState } from 'react';

import { RequestError, useRefreshAssetList, type ListedAsset } from '@/core/api';
import { useReconnectNow } from '@/core/realtime';
import { usePostNotice } from '@/core/status';
import { retryFailedLogos } from '@/ui/logo';

import { useLogoPrefetch } from './useLogoPrefetch';

type Pull =
  | { phase: 'idle' }
  /** Refreshing the list once, with rows on screen. */
  | { phase: 'pulling'; since: number }
  /** The refresh succeeded; its data is on its way from the cache. */
  | { phase: 'landed'; since: number }
  /** Refetching the query, with placeholders or a state view on screen. */
  | { phase: 'refetching' };

export function useListRefresh(list: UseQueryResult<ListedAsset[]>, hasRows: boolean) {
  const reconnectNow = useReconnectNow();
  const refreshList = useRefreshAssetList();
  const postNotice = usePostNotice();
  const [pull, setPull] = useState<Pull>({ phase: 'idle' });
  useLogoPrefetch(list.data);

  const onRefresh = () => {
    reconnectNow();
    retryFailedLogos();
    if (hasRows) {
      const since = Date.now();
      setPull({ phase: 'pulling', since });
      refreshList().then(
        () => setPull({ phase: 'landed', since }),
        (error: unknown) => {
          setPull({ phase: 'idle' });
          // While the stream isn't live, the capsule already explains the outage.
          if (error instanceof RequestError && error.whileLive) postNotice();
        },
      );
      return;
    }
    setPull({ phase: 'refetching' });
    void list.refetch().finally(() => setPull({ phase: 'idle' }));
  };

  return {
    onRefresh,
    /** A pull refetching ends its spinner once the request completes or pauses offline. */
    refreshing:
      pull.phase === 'pulling' ||
      pull.phase === 'landed' ||
      (pull.phase === 'refetching' && list.fetchStatus !== 'paused'),
    /**
     * The pull's list has landed: any list written since it started, its own refresh or a
     * refetch after it, so the spinner always ends with the server's latest. The screen calls
     * `settle` once it has used it, in the same render.
     */
    landed: pull.phase === 'landed' && list.dataUpdatedAt >= pull.since,
    settle: () => setPull({ phase: 'idle' }),
  };
}
