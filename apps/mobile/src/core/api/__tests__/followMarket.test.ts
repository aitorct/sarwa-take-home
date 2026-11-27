import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';

import type { StreamStatus } from '@/core/realtime/MarketStream';
import { FakeAppState } from '@/core/realtime/testing';
import type { Health } from '@/core/status/health';

import { followMarket, LONG_ABSENCE_MS } from '../queryClient';

function setup() {
  let health: Health = { healthy: true, problem: undefined };
  let status: StreamStatus = { state: 'live', attempt: 0, everLive: true, downSince: undefined };
  let lastFrameAt: number | undefined = Date.now();
  const healthListeners = new Set<() => void>();
  const streamListeners = new Set<() => void>();
  const appState = new FakeAppState();
  const queryClient = new QueryClient();
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();
  const stop = followMarket({
    queryClient,
    appState,
    now: () => Date.now(),
    health: {
      get: () => health,
      subscribe: (listener) => {
        healthListeners.add(listener);
        return () => healthListeners.delete(listener);
      },
    },
    stream: {
      getStatus: () => status,
      getLastFrameAt: () => lastFrameAt,
      subscribeStatus: (listener) => {
        streamListeners.add(listener);
        return () => streamListeners.delete(listener);
      },
    },
  });
  return {
    appState,
    invalidate,
    stop,
    setHealth(next: Health) {
      health = next;
      for (const listener of healthListeners) listener();
    },
    setStream(next: Partial<StreamStatus>, frameAt = lastFrameAt) {
      lastFrameAt = frameAt;
      status = { ...status, ...next };
      for (const listener of streamListeners) listener();
    },
  };
}

describe('followMarket', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(1_000_000);
  });

  afterEach(() => {
    onlineManager.setOnline(true);
    focusManager.setFocused(undefined);
    jest.useRealTimers();
  });

  it('keeps the query layer online while health shows no problem', () => {
    const { setHealth, stop } = setup();
    expect(onlineManager.isOnline()).toBe(true);
    setHealth({ healthy: false, problem: undefined });
    expect(onlineManager.isOnline()).toBe(true);
    setHealth({ healthy: false, problem: 'reconnecting' });
    expect(onlineManager.isOnline()).toBe(false);
    setHealth({ healthy: true, problem: undefined });
    expect(onlineManager.isOnline()).toBe(true);
    setHealth({ healthy: false, problem: 'offline' });
    stop();
    expect(onlineManager.isOnline()).toBe(true);
  });

  it('pauses queries in the background', () => {
    const { appState, stop } = setup();
    expect(focusManager.isFocused()).toBe(true);
    appState.set('background');
    expect(focusManager.isFocused()).toBe(false);
    appState.set('active');
    expect(focusManager.isFocused()).toBe(true);
    stop();
  });

  it('refetches the market’s queries after more than 5 minutes without live prices', () => {
    const { setStream, invalidate, stop } = setup();
    setStream({ state: 'paused' }, Date.now());
    jest.advanceTimersByTime(LONG_ABSENCE_MS + 1);
    setStream({ state: 'connecting' });
    expect(invalidate).not.toHaveBeenCalled();
    setStream({ state: 'live' });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['assets'] });
    stop();
  });

  it('refetches nothing after a shorter absence', () => {
    const { setStream, invalidate, stop } = setup();
    setStream({ state: 'waiting' }, Date.now());
    jest.advanceTimersByTime(30_000);
    setStream({ state: 'live' });
    expect(invalidate).not.toHaveBeenCalled();
    stop();
  });
});
