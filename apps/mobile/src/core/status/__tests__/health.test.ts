import type { StreamStatus } from '@/core/realtime/MarketStream';

import {
  evaluateHealth,
  GRACE_MS,
  HealthMonitor,
  UNREACHABLE_AFTER_MS,
  type Health,
  type HealthInput,
} from '../health';

const WAITING: Health = { healthy: false, problem: undefined };

function stream(overrides: Partial<StreamStatus> = {}): StreamStatus {
  return { state: 'waiting', attempt: 1, everLive: true, downSince: 0, ...overrides };
}

function evaluate(overrides: Partial<HealthInput>) {
  return evaluateHealth({
    stream: stream(),
    networkConnected: true,
    networkBackAt: undefined,
    carried: undefined,
    previous: WAITING,
    now: 0,
    ...overrides,
  });
}

describe('evaluateHealth', () => {
  it('is healthy while the stream is live, even when the device reports no network', () => {
    const result = evaluate({ stream: stream({ state: 'live' }), networkConnected: false });
    expect(result.health).toEqual({ healthy: true, problem: undefined });
  });

  it.each([
    ['reconnecting', true],
    ['connecting', false],
  ])('shows %s after the grace period', (problem, everLive) => {
    const within = evaluate({ stream: stream({ everLive }), now: GRACE_MS - 1 });
    expect(within).toMatchObject({ health: WAITING, nextCheckAt: GRACE_MS });
    const after = evaluate({ stream: stream({ everLive }), now: GRACE_MS });
    expect(after).toMatchObject({
      health: { healthy: false, problem },
      nextCheckAt: UNREACHABLE_AFTER_MS,
    });
  });

  it('counts the grace period from when the stream stopped being live', () => {
    const downSince = 50_000;
    expect(evaluate({ stream: stream({ downSince }), now: downSince + 2000 }).health).toEqual(
      WAITING,
    );
    expect(
      evaluate({ stream: stream({ downSince }), now: downSince + GRACE_MS }).health.problem,
    ).toBe('reconnecting');
  });

  it('can’t reach the market after 10 seconds down with a network', () => {
    expect(evaluate({ now: UNREACHABLE_AFTER_MS - 1 }).health.problem).toBe('reconnecting');
    expect(evaluate({ now: UNREACHABLE_AFTER_MS }).health.problem).toBe('unreachable');
  });

  it('is offline after the grace period when the device reports no network', () => {
    expect(evaluate({ networkConnected: false, now: GRACE_MS - 1 }).health).toEqual(WAITING);
    expect(evaluate({ networkConnected: false, now: 60_000 }).health.problem).toBe('offline');
  });

  it('counts the 10 seconds only while there is a network', () => {
    const networkBackAt = 15_000;
    expect(evaluate({ networkBackAt, now: networkBackAt + 1 }).health.problem).toBe('reconnecting');
    expect(
      evaluate({ networkBackAt, now: networkBackAt + UNREACHABLE_AFTER_MS }).health.problem,
    ).toBe('unreachable');
  });

  it('keeps its last result in the background, carrying a problem that was showing', () => {
    const previous: Health = { healthy: false, problem: 'unreachable' };
    const result = evaluate({ stream: stream({ state: 'paused' }), previous, now: 999_999 });
    expect(result).toEqual({ health: previous, carried: 'unreachable', nextCheckAt: undefined });
    const healthy: Health = { healthy: true, problem: undefined };
    expect(evaluate({ stream: stream({ state: 'paused' }), previous: healthy }).health).toBe(
      healthy,
    );
  });

  it('keeps a carried problem on return, with no grace period, until the stream is live', () => {
    const resumed = stream({ state: 'connecting', downSince: 100_000 });
    expect(evaluate({ stream: resumed, carried: 'unreachable', now: 100_001 }).health.problem).toBe(
      'unreachable',
    );
    const reconnecting = evaluate({ stream: resumed, carried: 'reconnecting', now: 100_001 });
    expect(reconnecting).toMatchObject({
      health: { problem: 'reconnecting' },
      nextCheckAt: 100_000 + UNREACHABLE_AFTER_MS,
    });
    expect(
      evaluate({ stream: resumed, carried: 'reconnecting', now: 100_000 + UNREACHABLE_AFTER_MS })
        .health.problem,
    ).toBe('unreachable');
    expect(
      evaluate({ stream: resumed, carried: 'unreachable', networkConnected: false, now: 100_001 })
        .health.problem,
    ).toBe('offline');
    expect(evaluate({ stream: stream({ state: 'live' }), carried: 'unreachable' })).toMatchObject({
      health: { healthy: true },
      carried: undefined,
    });
  });
});

describe('HealthMonitor', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(0);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function setup() {
    let status = stream({ state: 'connecting', everLive: false, downSince: 0 });
    let connected: boolean | undefined = true;
    const streamListeners = new Set<() => void>();
    const networkListeners = new Set<() => void>();
    const monitor = new HealthMonitor(
      {
        getStatus: () => status,
        subscribeStatus: (listener) => {
          streamListeners.add(listener);
          return () => streamListeners.delete(listener);
        },
      },
      {
        isConnected: () => connected,
        subscribe: (listener) => {
          networkListeners.add(listener);
          return () => networkListeners.delete(listener);
        },
      },
      () => Date.now(),
    );
    return {
      monitor,
      setStream(next: Partial<StreamStatus>) {
        status = { ...status, ...next };
        for (const listener of streamListeners) listener();
      },
      setNetwork(next: boolean | undefined) {
        connected = next;
        for (const listener of networkListeners) listener();
      },
    };
  }

  it('shows a problem when the grace period ends, and clears it when the stream is live', () => {
    const { monitor, setStream } = setup();
    const listener = jest.fn();
    monitor.subscribe(listener);
    monitor.start();
    expect(monitor.get()).toEqual(WAITING);
    jest.advanceTimersByTime(GRACE_MS);
    expect(monitor.get().problem).toBe('connecting');
    jest.advanceTimersByTime(UNREACHABLE_AFTER_MS - GRACE_MS);
    expect(monitor.get().problem).toBe('unreachable');
    setStream({ state: 'live', everLive: true, downSince: undefined });
    expect(monitor.get()).toEqual({ healthy: true, problem: undefined });
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('restarts the 10 seconds when the network returns, never flashing unreachable', () => {
    const { monitor, setNetwork } = setup();
    monitor.start();
    setNetwork(false);
    jest.advanceTimersByTime(15_000);
    expect(monitor.get().problem).toBe('offline');
    setNetwork(true);
    expect(monitor.get().problem).toBe('connecting');
    jest.advanceTimersByTime(UNREACHABLE_AFTER_MS - 1);
    expect(monitor.get().problem).toBe('connecting');
    jest.advanceTimersByTime(1);
    expect(monitor.get().problem).toBe('unreachable');
  });

  it('carries a problem through the background until the stream is live', () => {
    const { monitor, setStream } = setup();
    monitor.start();
    setStream({ everLive: true });
    jest.advanceTimersByTime(UNREACHABLE_AFTER_MS);
    expect(monitor.get().problem).toBe('unreachable');
    setStream({ state: 'paused' });
    jest.advanceTimersByTime(30_000);
    setStream({ state: 'connecting', downSince: Date.now() });
    expect(monitor.get().problem).toBe('unreachable');
    setStream({ state: 'live', downSince: undefined });
    expect(monitor.get().healthy).toBe(true);
  });

  it('restarts the grace period on return when the app left while healthy', () => {
    const { monitor, setStream } = setup();
    monitor.start();
    setStream({ state: 'live', everLive: true, downSince: undefined });
    setStream({ state: 'paused' });
    jest.advanceTimersByTime(30_000);
    setStream({ state: 'connecting', downSince: Date.now() });
    expect(monitor.get().problem).toBeUndefined();
    jest.advanceTimersByTime(GRACE_MS);
    expect(monitor.get().problem).toBe('reconnecting');
    jest.advanceTimersByTime(UNREACHABLE_AFTER_MS - GRACE_MS);
    expect(monitor.get().problem).toBe('unreachable');
  });
});
