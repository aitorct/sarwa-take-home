import type { AssetListItem } from '@markets/contracts';
import * as fixtures from '@markets/contracts/fixtures';
import { onlineManager, QueryClient } from '@tanstack/react-query';

import type { Logger } from '@/core/logging/logger';
import { QuoteStore } from '@/core/realtime/QuoteStore';

import { RequestError, type ApiClient } from '../client';
import {
  assetDetailOptions,
  assetHistoryOptions,
  assetListOptions,
  type MarketApi,
} from '../queries';
import {
  createQueryClient,
  DOWN_RETRY_DELAY_MS,
  MAX_LIVE_RETRIES,
  retryDelay,
  shouldRetry,
} from '../queryClient';

function setup({ live = true } = {}) {
  const state = { live };
  const getJson = jest.fn<Promise<unknown>, [string, AbortSignal?]>();
  const client: ApiClient = { baseUrl: 'http://localhost:4000', getJson };
  const log: jest.Mocked<Logger> = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };
  const store = new QuoteStore();
  const api: MarketApi = { client, store, isLive: () => state.live, log };
  return { api, getJson, store, log, state };
}

function msft(): AssetListItem {
  return {
    ...fixtures.assetListItem,
    id: 'MSFT',
    symbol: 'MSFT',
    name: 'Microsoft',
    quote: { ...fixtures.quote, id: 'MSFT', price: '420.00', high24h: '421.00', low24h: '186.95' },
  };
}

describe('the market’s queries', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    jest.useFakeTimers();
    onlineManager.setOnline(true);
    queryClient = createQueryClient();
    // QueryClientProvider mounts the client in the app, which resumes paused queries online.
    queryClient.mount();
  });

  afterEach(() => {
    queryClient.unmount();
    queryClient.clear();
    onlineManager.setOnline(true);
    jest.useRealTimers();
  });

  it('seeds the store with the list’s quotes and returns the list without them', async () => {
    const { api, getJson, store } = setup();
    getJson.mockResolvedValue({ assets: [fixtures.assetListItem, msft()] });
    const assets = await queryClient.fetchQuery(assetListOptions(api));
    expect(getJson).toHaveBeenCalledWith('/assets', expect.anything());
    expect(assets.map((asset) => asset.id)).toEqual(['AAPL', 'MSFT']);
    expect(assets.every((asset) => !('quote' in asset))).toBe(true);
    expect(assets[0]!.sparkline).toEqual(fixtures.assetListItem.sparkline);
    expect(store.getHeadline('AAPL')?.price).toBe('189.23');
    expect(store.getHeadline('MSFT')?.price).toBe('420.00');
  });

  it('drops and logs an invalid item instead of failing the whole list', async () => {
    const { api, getJson, log } = setup();
    getJson.mockResolvedValue({
      assets: [fixtures.assetListItem, { ...msft(), precision: 'two' }],
    });
    const assets = await queryClient.fetchQuery(assetListOptions(api));
    expect(assets.map((asset) => asset.id)).toEqual(['AAPL']);
    expect(log.warn).toHaveBeenCalledWith('Dropped 1 invalid assets from the list', undefined, {
      key: 'invalid-assets',
    });
  });

  it('fails a list that has no array of assets, without retrying', async () => {
    const { api, getJson } = setup();
    getJson.mockResolvedValue({ stocks: [] });
    await expect(queryClient.fetchQuery(assetListOptions(api))).rejects.toMatchObject({
      kind: 'invalid',
    });
    expect(getJson).toHaveBeenCalledTimes(1);
  });

  it('never replaces a newer streamed price with an older REST quote', async () => {
    const { api, getJson, store } = setup();
    store.apply([{ ...fixtures.quote, ts: fixtures.quote.ts + 5000, price: '190.00' }], 'frame');
    getJson.mockResolvedValue(fixtures.assetListResponse);
    await queryClient.fetchQuery(assetListOptions(api));
    expect(store.getHeadline('AAPL')?.price).toBe('190.00');
  });

  it('seeds the detail’s quote and returns its profile', async () => {
    const { api, getJson, store } = setup();
    getJson.mockResolvedValue(fixtures.assetDetail);
    const profile = await queryClient.fetchQuery(assetDetailOptions(api, 'AAPL'));
    expect(getJson).toHaveBeenCalledWith('/assets/AAPL', expect.anything());
    expect(profile).not.toHaveProperty('quote');
    expect(profile.description).toBe(fixtures.assetDetail.description);
    expect(store.getHeadline('AAPL')?.price).toBe('189.23');
  });

  it('validates history whole', async () => {
    const { api, getJson } = setup();
    getJson.mockResolvedValue(fixtures.historyResponse);
    await expect(queryClient.fetchQuery(assetHistoryOptions(api, 'AAPL', '1D'))).resolves.toEqual(
      fixtures.historyResponse,
    );
    expect(getJson).toHaveBeenCalledWith('/assets/AAPL/history?range=1D', expect.anything());
    getJson.mockResolvedValue({ ...fixtures.historyResponse, points: [] });
    await expect(
      queryClient.fetchQuery(assetHistoryOptions(api, 'MSFT', '1W')),
    ).rejects.toMatchObject({ kind: 'invalid' });
  });

  it('errors after 3 retries while the stream is live', async () => {
    const { api, getJson } = setup({ live: true });
    getJson.mockRejectedValue(new RequestError('network', '/assets'));
    void queryClient.prefetchQuery(assetListOptions(api));
    await jest.advanceTimersByTimeAsync(1000 + 2000 + 4000);
    const state = queryClient.getQueryState(assetListOptions(api).queryKey);
    expect(state).toMatchObject({ status: 'error', fetchFailureCount: 4 });
    expect(getJson).toHaveBeenCalledTimes(1 + MAX_LIVE_RETRIES);
  });

  it('never errors while the stream isn’t live, and waits for it while the market is offline', async () => {
    const { api, getJson, state: market } = setup({ live: false });
    getJson.mockRejectedValue(new RequestError('network', '/assets'));
    void queryClient.prefetchQuery(assetListOptions(api));
    await jest.advanceTimersByTimeAsync(3000);
    // The grace period ends: health shows a problem, and the market goes offline.
    onlineManager.setOnline(false);
    await jest.advanceTimersByTimeAsync(60_000);
    const key = assetListOptions(api).queryKey;
    expect(queryClient.getQueryState(key)).toMatchObject({
      status: 'pending',
      fetchStatus: 'paused',
    });
    // One attempt a second during the grace period, then none while the market is offline.
    const attempts = getJson.mock.calls.length;
    expect(attempts).toBeLessThanOrEqual(5);

    // The server starts: the stream is live, the market is online, and the retry runs at once.
    market.live = true;
    getJson.mockResolvedValue(fixtures.assetListResponse);
    onlineManager.setOnline(true);
    await jest.advanceTimersByTimeAsync(0);
    expect(getJson).toHaveBeenCalledTimes(attempts + 1);
    expect(queryClient.getQueryState(key)).toMatchObject({ status: 'success' });
  });

  it('retries within a second once the stream is back, however many failures came before', async () => {
    const { api, getJson, state: market } = setup({ live: false });
    getJson.mockRejectedValue(new RequestError('network', '/assets'));
    void queryClient.prefetchQuery(assetListOptions(api));
    // Drops that each recover within the grace period keep the market online while requests fail.
    await jest.advanceTimersByTimeAsync(20_000);
    const attempts = getJson.mock.calls.length;
    expect(attempts).toBeGreaterThan(10);

    market.live = true;
    getJson.mockResolvedValue(fixtures.assetListResponse);
    await jest.advanceTimersByTimeAsync(DOWN_RETRY_DELAY_MS);
    expect(queryClient.getQueryState(assetListOptions(api).queryKey)?.status).toBe('success');
  });

  it('makes the first attempt even while the market is offline', async () => {
    const { api, getJson } = setup({ live: false });
    onlineManager.setOnline(false);
    getJson.mockResolvedValue(fixtures.assetListResponse);
    await queryClient.prefetchQuery(assetListOptions(api));
    expect(queryClient.getQueryState(assetListOptions(api).queryKey)?.status).toBe('success');
  });

  it('answers a 404 at once, without retrying', async () => {
    const { api, getJson } = setup();
    getJson.mockRejectedValue(
      new RequestError('http', '/assets/ZZZZ', { status: 404, code: 'not_found' }),
    );
    await expect(queryClient.fetchQuery(assetDetailOptions(api, 'ZZZZ'))).rejects.toMatchObject({
      status: 404,
    });
    expect(getJson).toHaveBeenCalledTimes(1);
  });
});

describe('shouldRetry', () => {
  function error(kind: RequestError['kind'], details: { status?: number } = {}, live = 0) {
    const failed = new RequestError(kind, '/assets', details);
    failed.whileLive = live > 0;
    failed.liveFailures = live;
    return failed;
  }

  it.each([
    ['a network error while the stream is down', error('network'), true],
    ['a timeout while the stream is down', error('timeout'), true],
    ['a 503 while the stream is down', error('http', { status: 503 }), true],
    ['a network error, the third while live', error('network', {}, 3), true],
    ['a network error, the fourth while live', error('network', {}, 4), false],
    ['a 404', error('http', { status: 404 }), false],
    ['an invalid payload', error('invalid'), false],
    ['an error that isn’t a RequestError', new Error('Cancelled'), false],
  ])('%s: %s', (_name, failed, expected) => {
    expect(shouldRetry(0, failed)).toBe(expected);
  });
});

describe('retryDelay', () => {
  function error(live: number) {
    const failed = new RequestError('network', '/assets');
    failed.whileLive = live > 0;
    failed.liveFailures = live;
    return failed;
  }

  it('waits 1, 2 and 4 seconds after failures while the stream is live', () => {
    expect([1, 2, 3].map((live) => retryDelay(live - 1, error(live)))).toEqual([1000, 2000, 4000]);
  });

  it('waits 1 second after a failure while the stream isn’t live, however many came before', () => {
    expect(retryDelay(8, error(0))).toBe(DOWN_RETRY_DELAY_MS);
  });
});
