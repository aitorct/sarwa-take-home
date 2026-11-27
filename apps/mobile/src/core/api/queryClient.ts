// TanStack Query's setup for the market, as record 0011 and plan 005, Decisions 5 and 6, decide.
// The stream's health decides when the market is reachable: queries make their first attempt
// regardless, their retries wait while a problem shows, and only failures while the stream is
// live count toward the limit. Nothing refetches on focus or reconnect by itself; the market
// refetches after a long absence instead.
import { RANGES } from '@markets/contracts';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';

import type { AppStateLike, StreamStatus } from '@/core/realtime/MarketStream';
import type { Health } from '@/core/status/health';

import { RequestError } from './client';
import { assetKeys } from './keys';

/** Retries after this many failures while the stream is live; then the query errors. */
export const MAX_LIVE_RETRIES = 3;
/**
 * A return or reconnect after this long without live prices refetches the market's queries: one
 * step of the 1D grid, the point past which the tail has a gap. Also the default staleTime.
 */
export const LONG_ABSENCE_MS = RANGES['1D'].step;

/** Whether a failed fetch tries again. */
export function shouldRetry(_failureCount: number, error: unknown): boolean {
  if (!(error instanceof RequestError)) return false;
  // A 4xx or an invalid payload answers the same way every time.
  if (error.kind === 'invalid') return false;
  if (error.kind === 'http' && (error.status ?? 0) < 500) return false;
  // Failures while the stream isn't live never use up the retries: the market is unreachable,
  // and the retries wait for it.
  if (!error.whileLive) return true;
  return error.liveFailures <= MAX_LIVE_RETRIES;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        networkMode: 'offlineFirst',
        retry: shouldRetry,
        staleTime: LONG_ABSENCE_MS,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
    },
  });
}

/** The parts of HealthMonitor the query layer reads. */
export interface HealthSource {
  get(): Health;
  subscribe(listener: () => void): () => void;
}

/** The parts of MarketStream the query layer reads. */
export interface StreamSource {
  getStatus(): StreamStatus;
  subscribeStatus(listener: () => void): () => void;
  getLastFrameAt(): number | undefined;
}

export type FollowMarketOptions = {
  queryClient: QueryClient;
  health: HealthSource;
  stream: StreamSource;
  appState: AppStateLike;
  now: () => number;
};

/**
 * Points TanStack Query's global managers at the market: online while health shows no problem,
 * focused while the app is in the foreground. Refetches every market query when the stream comes
 * back after a long absence. Returns the function that undoes it all.
 */
export function followMarket({
  queryClient,
  health,
  stream,
  appState,
  now,
}: FollowMarketOptions): () => void {
  const updateOnline = () => onlineManager.setOnline(health.get().problem === undefined);
  updateOnline();
  const stopHealth = health.subscribe(updateOnline);

  focusManager.setFocused(appState.currentState !== 'background');
  const focus = appState.addEventListener('change', (state) =>
    focusManager.setFocused(state !== 'background'),
  );

  // When the stream stops being live, remember its last frame; when it's live again after a long
  // absence, every market query refetches, so sparklines and charts replace the gap.
  let wasLive = stream.getStatus().state === 'live';
  let lastLiveAt: number | undefined;
  const stopStream = stream.subscribeStatus(() => {
    const live = stream.getStatus().state === 'live';
    if (wasLive && !live) lastLiveAt = stream.getLastFrameAt() ?? now();
    if (!wasLive && live && lastLiveAt !== undefined && now() - lastLiveAt > LONG_ABSENCE_MS) {
      void queryClient.invalidateQueries({ queryKey: assetKeys.all });
    }
    wasLive = live;
  });

  return () => {
    stopHealth();
    stopStream();
    focus.remove();
    onlineManager.setOnline(true);
    focusManager.setFocused(undefined);
  };
}
