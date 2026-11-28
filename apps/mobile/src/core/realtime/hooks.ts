// Thin adapters from React to QuoteStore and MarketStream, as the realtime rule requires. Reading a
// price and holding a subscription are separate, as plan 005, Decision 1, decides: reads have no
// side effects, and `useQuoteSubscription` holds ids on the stream while it's mounted and active.
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';

import { useMarket } from '@/core/market/context';
import { change, changeRatio } from '@/lib/decimal';

import type { StreamStatus } from './MarketStream';
import { MovesTracker, type Leaders } from './moves';
import type { Headline, Stats, Tail } from './QuoteStore';

/** An asset's price, its last move and its 24-hour reference. Undefined until a quote arrives. */
export function useLiveQuote(id: string): Headline | undefined {
  const { store } = useMarket();
  return useSyncExternalStore(
    (listener) => store.subscribe(id, 'headline', listener),
    () => store.getHeadline(id),
  );
}

/** An asset's 24-hour high, low and volume, which change with most ticks. */
export function useLiveStats(id: string): Stats | undefined {
  const { store } = useMarket();
  return useSyncExternalStore(
    (listener) => store.subscribe(id, 'stats', listener),
    () => store.getStats(id),
  );
}

/** The live points after an asset's fetched 1D series, and its latest gap. */
export function useQuoteTail(id: string): Tail {
  const { store } = useMarket();
  return useSyncExternalStore(
    (listener) => store.subscribe(id, 'tail', listener),
    () => store.getTail(id),
  );
}

export type DayChange = {
  /** The exact change over 24 hours, at the asset's precision, such as "2.31". */
  change: string;
  /** The change as a ratio of the reference, or undefined for a zero reference. */
  ratio: string | undefined;
};

/** The 24-hour change, for rows and the detail header's 1D change, so both always agree. */
export function useDayChange(id: string): DayChange | undefined {
  const headline = useLiveQuote(id);
  if (!headline) return undefined;
  return {
    change: change(headline.price, headline.reference24h),
    ratio: changeRatio(headline.price, headline.reference24h),
  };
}

/**
 * Holds `ids` on the stream while mounted and `active`. Changing the ids holds the new ones before
 * releasing the old, so an id in both never drops to zero holders.
 */
export function useQuoteSubscription(ids: readonly string[], active = true): void {
  const { store } = useMarket();
  const key = active ? [...new Set(ids)].sort().join('\n') : '';
  const release = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    const next = key ? store.hold(key.split('\n')) : undefined;
    release.current?.();
    release.current = next;
  }, [store, key]);

  useEffect(
    () => () => {
      release.current?.();
      release.current = undefined;
    },
    [store],
  );
}

/** The integer digits of a decimal price string, such as 4 for "1018.40". */
export function integerDigits(price: string): number {
  return price.replace(/^-/, '').split('.')[0]?.length ?? 0;
}

/**
 * The most integer digits among the prices of `ids`, or 0 before any arrives. Lists size their
 * shared price column from it. It re-renders only when the count changes, not on every tick.
 */
export function useMaxPriceDigits(ids: readonly string[]): number {
  const { store } = useMarket();
  const key = ids.join('\n');
  const subscribe = useCallback(
    (listener: () => void) => {
      const stops = (key ? key.split('\n') : []).map((id) =>
        store.subscribe(id, 'headline', listener),
      );
      return () => stops.forEach((stop) => stop());
    },
    [store, key],
  );
  return useSyncExternalStore(subscribe, () => {
    let max = 0;
    for (const id of key ? key.split('\n') : []) {
      const price = store.getHeadline(id)?.price;
      if (price) max = Math.max(max, integerDigits(price));
    }
    return max;
  });
}

/**
 * The Biggest moves card's leaders among `ids`: the largest displayed 24-hour rise and fall, each
 * keeping its tile for `holdMs` and then losing it only to a stock that beats it by a margin. It
 * holds every id on the stream while `active`, beyond the visible rows a list holds, and re-renders
 * only when a tile's stock changes.
 */
export function useBiggestMoves(
  ids: readonly string[],
  { active, holdMs }: { active: boolean; holdMs: number },
): Leaders {
  const { store } = useMarket();
  useQuoteSubscription(ids, active);
  const key = ids.join('\n');
  const tracker = useMemo(
    () => new MovesTracker(store, key ? key.split('\n') : [], holdMs),
    [store, key, holdMs],
  );
  return useSyncExternalStore(tracker.subscribe, tracker.getSnapshot);
}

/** The stream's state, for diagnostics such as the gallery. */
export function useStreamStatus(): StreamStatus {
  const { stream } = useMarket();
  return useSyncExternalStore(
    (listener) => stream.subscribeStatus(listener),
    () => stream.getStatus(),
  );
}

/** Connects at once when the stream is waiting out its backoff, as pull to refresh does. */
export function useReconnectNow(): () => void {
  const { stream } = useMarket();
  return useCallback(() => stream.reconnectNow(), [stream]);
}
