// The market's queries, as plan 005, Decision 6, describes. Each validates its payload with
// contracts; the list falls back to checking items one by one, so one bad item never empties it.
// The list and the detail apply their quotes to QuoteStore and return the data without them, so
// screens can only read a price from the store: one number, one source.
import {
  AssetDetail,
  AssetListItem,
  AssetListResponse,
  HistoryResponse,
  RANGES,
  type Range,
} from '@markets/contracts';
import { queryOptions } from '@tanstack/react-query';

import type { Logger } from '@/core/logging/logger';
import type { QuoteStore } from '@/core/realtime/QuoteStore';

import { RequestError, type ApiClient } from './client';
import { assetKeys } from './keys';
import { LONG_ABSENCE_MS } from './queryClient';

/** A row of the list, without its quote, which lives in QuoteStore. */
export type ListedAsset = Omit<AssetListItem, 'quote'>;
/** A stock's detail, without its quote, which lives in QuoteStore. */
export type AssetProfile = Omit<AssetDetail, 'quote'>;

/** What the query functions need from the market. */
export type MarketApi = {
  client: ApiClient;
  store: QuoteStore;
  /** Whether the stream is live now, so retries count only failures while it is. */
  isLive: () => boolean;
  log: Logger;
};

// Failures while the stream is live, counted per fetch on Query's abort signal, which stays the
// same across one fetch's retries and is new for the next fetch.
const liveFailures = new WeakMap<AbortSignal, number>();

/** Runs `fetch`, marking a failure with whether the stream was live and how many were. */
async function tracked<T>(
  api: MarketApi,
  signal: AbortSignal,
  fetch: () => Promise<T>,
): Promise<T> {
  try {
    return await fetch();
  } catch (error) {
    if (error instanceof RequestError) {
      error.whileLive = api.isLive();
      const count = (liveFailures.get(signal) ?? 0) + (error.whileLive ? 1 : 0);
      liveFailures.set(signal, count);
      error.liveFailures = count;
    }
    throw error;
  }
}

function invalid(api: MarketApi, path: string, issues: unknown): RequestError {
  api.log.warn(`${path} sent a payload that failed its schema`, issues, { key: `invalid:${path}` });
  return new RequestError('invalid', path);
}

/** The list's items: whole if it's valid, else each valid item, dropping and logging the rest. */
export function parseAssetList(api: MarketApi, json: unknown): AssetListItem[] {
  const whole = AssetListResponse.safeParse(json);
  if (whole.success) return whole.data.assets;
  const items = (json as { assets?: unknown } | null)?.assets;
  if (!Array.isArray(items)) throw invalid(api, '/assets', whole.error.issues);
  const valid: AssetListItem[] = [];
  for (const item of items) {
    const parsed = AssetListItem.safeParse(item);
    if (parsed.success) valid.push(parsed.data);
  }
  api.log.warn(`Dropped ${items.length - valid.length} invalid assets from the list`, undefined, {
    key: 'invalid-assets',
  });
  return valid;
}

/**
 * Fetches the list once: validates it, seeds QuoteStore with its quotes and returns the assets
 * without them. The query and a pull to refresh share it.
 */
export function fetchAssetList(api: MarketApi, signal: AbortSignal): Promise<ListedAsset[]> {
  return tracked(api, signal, async () => {
    const items = parseAssetList(api, await api.client.getJson('/assets', signal));
    api.store.apply(
      items.map((item) => item.quote),
      'rest',
    );
    return items.map(({ quote: _quote, ...asset }) => asset);
  });
}

export function assetListOptions(api: MarketApi) {
  return queryOptions({
    queryKey: assetKeys.list(),
    queryFn: ({ signal }) => fetchAssetList(api, signal),
  });
}

/** Fetches a stock's detail once: validates it, seeds QuoteStore and returns the profile. */
export function fetchAssetDetail(
  api: MarketApi,
  id: string,
  signal: AbortSignal,
): Promise<AssetProfile> {
  return tracked(api, signal, async () => {
    const path = `/assets/${encodeURIComponent(id)}`;
    const parsed = AssetDetail.safeParse(await api.client.getJson(path, signal));
    if (!parsed.success) throw invalid(api, path, parsed.error.issues);
    const { quote, ...profile } = parsed.data;
    api.store.apply([quote], 'rest');
    return profile;
  });
}

/** Fetches a range of a stock's history once, validated. */
export function fetchAssetHistory(
  api: MarketApi,
  id: string,
  range: Range,
  signal: AbortSignal,
): Promise<HistoryResponse> {
  return tracked(api, signal, async () => {
    const path = `/assets/${encodeURIComponent(id)}/history?range=${range}`;
    const parsed = HistoryResponse.safeParse(await api.client.getJson(path, signal));
    if (!parsed.success) throw invalid(api, path, parsed.error.issues);
    return parsed.data;
  });
}

export function assetDetailOptions(api: MarketApi, id: string) {
  return queryOptions({
    queryKey: assetKeys.detail(id),
    queryFn: ({ signal }) => fetchAssetDetail(api, id, signal),
  });
}

/**
 * How long a range's history stays fresh: its grid step, and at least the long absence after
 * which the market refetches everything (plan 007, Decision 6). The detail chart is still between
 * refetches, so its last point is the price when the range was fetched.
 */
export function historyStaleTime(range: Range): number {
  return Math.max(RANGES[range].step, LONG_ABSENCE_MS);
}

/**
 * How often a shown range refetches, so a still chart gains its newest point once per step. 1D
 * doesn't: the stream's tail adds its 5-minute points, and it refetches when its reference moves.
 */
export function historyRefetchInterval(range: Range): number | false {
  return range === '1D' ? false : historyStaleTime(range);
}

export function assetHistoryOptions(api: MarketApi, id: string, range: Range) {
  return queryOptions({
    queryKey: assetKeys.history(id, range),
    queryFn: ({ signal }) => fetchAssetHistory(api, id, range, signal),
    staleTime: historyStaleTime(range),
    refetchInterval: historyRefetchInterval(range),
  });
}
