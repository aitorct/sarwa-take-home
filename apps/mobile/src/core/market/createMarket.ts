// The market's services, composed once, as plan 005, Decision 9, describes: the HTTP client,
// QuoteStore, MarketStream, the network, health, the capsule and the QueryClient, built from
// injected dependencies so tests swap the socket, the network, fetch and time.
import type { QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { createApiClient } from '@/core/api/client';
import { assetKeys } from '@/core/api/keys';
import type { ListedAsset, MarketApi } from '@/core/api/queries';
import { createQueryClient, followMarket } from '@/core/api/queryClient';
import type { ApiConfig } from '@/core/config/resolve';
import type { Language } from '@/core/i18n/resolve';
import { createLogger } from '@/core/logging/logger';
import { MarketStream, type AppStateLike, type SocketFactory } from '@/core/realtime/MarketStream';
import { QuoteStore } from '@/core/realtime/QuoteStore';
import { Capsule, type CapsuleTimings } from '@/core/status/capsule';
import { HealthMonitor } from '@/core/status/health';
import { CapsuleInset } from '@/core/status/inset';
import { NetworkStatus, type NetworkSource } from '@/core/status/network';

export type MarketOptions = {
  config: ApiConfig;
  /** The app's language, which every REST request asks for (record 0015). */
  language: Language;
  /** The capsule's motion tokens, from ui/motion. */
  timings: CapsuleTimings;
  createSocket?: SocketFactory;
  appState?: AppStateLike;
  network?: NetworkSource;
  fetch?: typeof fetch;
  random?: () => number;
  /** A monotonic clock in milliseconds. */
  now?: () => number;
  queryClient?: QueryClient;
  /**
   * Whether the market drives TanStack Query's process-wide online and focus managers, and
   * refetches after a long absence. The app's one market does; a second market, such as the
   * gallery's, sets it to false so it never takes the managers from the app's.
   */
  followQueries?: boolean;
};

export type Market = {
  readonly config: ApiConfig;
  readonly api: MarketApi;
  readonly store: QuoteStore;
  readonly stream: MarketStream;
  readonly network: NetworkStatus;
  readonly health: HealthMonitor;
  readonly capsule: Capsule;
  readonly inset: CapsuleInset;
  readonly queryClient: QueryClient;
  /** Connects and starts every service. Safe to call again after `stop()`. */
  start(): void;
  /** Disconnects and stops every service. */
  stop(): void;
};

export function createMarket(options: MarketOptions): Market {
  const { config, timings } = options;
  const now = options.now ?? (() => performance.now());
  const appState = options.appState ?? AppState;
  const log = createLogger('market');

  const store = new QuoteStore();
  const stream = new MarketStream({
    url: config.streamUrl,
    store,
    createSocket: options.createSocket,
    appState,
    random: options.random,
    now,
  });
  const network = new NetworkStatus(options.network, appState);
  const health = new HealthMonitor(stream, network, now);
  const capsule = new Capsule(health, timings, now);
  const inset = new CapsuleInset();
  const api: MarketApi = {
    client: createApiClient({
      baseUrl: config.httpUrl,
      language: options.language,
      fetch: options.fetch,
    }),
    store,
    isLive: () => stream.getStatus().state === 'live',
    log: createLogger('api'),
  };
  const queryClient = options.queryClient ?? createQueryClient();

  let stops: (() => void)[] = [];

  return {
    config,
    api,
    store,
    stream,
    network,
    health,
    capsule,
    inset,
    queryClient,
    start() {
      if (stops.length > 0) return;
      if (config.invalidOverride !== undefined) {
        log.warn(
          `EXPO_PUBLIC_API_URL isn't an http URL, so it was ignored: ${config.invalidOverride}`,
        );
      }
      log.info(`Using ${config.httpUrl} and ${config.streamUrl}`);

      network.start();
      health.start();
      capsule.start();
      // When the network comes back, the stream connects at once instead of waiting out its backoff.
      let connected = network.isConnected();
      const stopNetworkWatch = network.subscribe(() => {
        const next = network.isConnected();
        if (connected === false && next !== false) stream.reconnectNow();
        connected = next;
      });
      const stopFollowing =
        options.followQueries === false
          ? () => undefined
          : followMarket({ queryClient, health, stream, appState, now });
      // An id the server no longer knows, such as a watched stock that left the market, refetches
      // the list when it still shows that stock, so its row hides while the id stays saved. The
      // stream refuses an id once per connection, so this refetches at most once per connection.
      const stopRefused = stream.onRefused((ids) => {
        const listed = queryClient.getQueryData<ListedAsset[]>(assetKeys.list());
        if (!listed?.some((asset) => ids.includes(asset.id))) return;
        log.info(`Refetching the list without ${ids.join(', ')}`);
        void queryClient.invalidateQueries({ queryKey: assetKeys.list() });
      });
      stream.start();

      stops = [
        () => stream.stop(),
        stopRefused,
        stopFollowing,
        stopNetworkWatch,
        () => capsule.stop(),
        () => health.stop(),
        () => network.stop(),
      ];
    },
    stop() {
      for (const stop of stops) stop();
      stops = [];
    },
  };
}
