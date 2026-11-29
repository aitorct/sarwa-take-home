// A market for tests, with a fake socket, a fake network, a fake fetch and the app's real logic,
// as plan 000, section 8, asks: "a fake transport and mocked API are injected through providers".
// Tests use Jest's fake timers, which fake Date, so the market runs on Date.now().
import { resolveApiConfig } from '@/core/config/resolve';
import {
  createFakeSockets,
  FakeAppState,
  seededRandom,
  type FakeSocketOptions,
} from '@/core/realtime/testing';
import type { CapsuleTimings } from '@/core/status/capsule';
import type { NetworkSource } from '@/core/status/network';

import { createMarket, type MarketOptions } from './createMarket';

/** The capsule's motion tokens, as ui/motion sets them. */
export const TEST_TIMINGS: CapsuleTimings = {
  minDwellMs: 1000,
  liveConfirmMs: 1500,
  refreshNoticeMs: 3000,
};

/** A device network the test turns on and off. */
export class FakeNetwork implements NetworkSource {
  connected: boolean | undefined = true;
  #listeners = new Set<(state: { isConnected?: boolean }) => void>();

  getNetworkStateAsync() {
    return Promise.resolve({ isConnected: this.connected });
  }

  addNetworkStateListener(listener: (state: { isConnected?: boolean }) => void) {
    this.#listeners.add(listener);
    return { remove: () => this.#listeners.delete(listener) };
  }

  set(connected: boolean | undefined): void {
    this.connected = connected;
    for (const listener of this.#listeners) listener({ isConnected: connected });
  }
}

/** A response for a path: a JSON body with status 200, an explicit status and body, or a failure. */
export type FakeResponse = unknown | { status: number; body: unknown } | Error;

/**
 * A fetch that answers from `responses`, keyed by path and query, such as `/assets`. It records
 * each request's path, and its headers in `requestHeaders`.
 */
export function createFakeFetch(responses: Map<string, FakeResponse>) {
  const requests: string[] = [];
  const requestHeaders: Record<string, string>[] = [];
  const fetch = (async (input: string, init?: { headers?: Record<string, string> }) => {
    const path = input.replace(/^https?:\/\/[^/]+/, '');
    requests.push(path);
    requestHeaders.push({ ...init?.headers });
    const answer = responses.get(path);
    if (answer instanceof Error) throw answer;
    if (answer === undefined) throw new TypeError('Network request failed');
    const { status, body } =
      typeof answer === 'object' && answer !== null && 'status' in answer && 'body' in answer
        ? (answer as { status: number; body: unknown })
        : { status: 200, body: answer };
    return {
      ok: status >= 200 && status < 300,
      status,
      json: () => Promise.resolve(body),
    };
  }) as unknown as typeof globalThis.fetch;
  return { fetch, requests, requestHeaders };
}

/**
 * Overrides for the market's other options. The socket, the app state, the network and fetch are
 * always the fakes this returns, so a test drives the same instances the market listens to.
 */
export type TestMarketOptions = Omit<
  Partial<MarketOptions>,
  'createSocket' | 'appState' | 'network' | 'fetch'
> & {
  socket?: FakeSocketOptions;
  responses?: Map<string, FakeResponse>;
};

/** A market wired to fakes, plus the fakes, for hook and component tests. */
export function createTestMarket({
  socket,
  responses = new Map<string, FakeResponse>(),
  ...overrides
}: TestMarketOptions = {}) {
  const sockets = createFakeSockets(socket);
  const appState = new FakeAppState();
  const network = new FakeNetwork();
  const { fetch, requests, requestHeaders } = createFakeFetch(responses);
  const market = createMarket({
    config: resolveApiConfig({ platform: 'ios', hostUri: 'localhost:8081' }),
    language: 'en',
    timings: TEST_TIMINGS,
    random: seededRandom(1),
    now: () => Date.now(),
    ...overrides,
    createSocket: sockets.create,
    appState,
    network,
    fetch,
  });
  return { market, sockets, appState, network, responses, requests, requestHeaders };
}
