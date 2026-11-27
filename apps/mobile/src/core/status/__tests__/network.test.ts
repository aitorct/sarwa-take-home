import { FakeAppState } from '@/core/realtime/testing';

import {
  NetworkStatus as BaseNetworkStatus,
  OFFLINE_SETTLE_MS,
  type NetworkSource,
} from '../network';

// Every test runs in the foreground unless it moves the app.
class NetworkStatus extends BaseNetworkStatus {
  constructor(
    source: NetworkSource,
    readonly appState = new FakeAppState(),
  ) {
    super(source, appState);
  }
}

function source(first: Promise<{ isConnected?: boolean } | undefined>) {
  let listener: ((state: { isConnected?: boolean }) => void) | undefined;
  const remove = jest.fn();
  let next = first;
  const fake: NetworkSource & { nextRead: (state: { isConnected?: boolean }) => void } = {
    getNetworkStateAsync: () => next,
    nextRead: (state) => {
      next = Promise.resolve(state);
    },
    addNetworkStateListener: (next) => {
      listener = next;
      return { remove };
    },
  };
  return { fake, remove, emit: (state: { isConnected?: boolean }) => listener?.(state) };
}

describe('NetworkStatus', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('reads the first state at start, since the listener reports only changes', async () => {
    const { fake } = source(Promise.resolve({ isConnected: true }));
    const status = new NetworkStatus(fake);
    const listener = jest.fn();
    status.subscribe(listener);
    expect(status.isConnected()).toBeUndefined();
    status.start();
    await Promise.resolve();
    expect(status.isConnected()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('counts no network only once it has held for the settle period', async () => {
    const { fake, emit } = source(Promise.resolve({ isConnected: true }));
    const status = new NetworkStatus(fake);
    const listener = jest.fn();
    status.start();
    await Promise.resolve();
    status.subscribe(listener);

    // A blip shorter than the settle period changes nothing.
    emit({ isConnected: false });
    jest.advanceTimersByTime(OFFLINE_SETTLE_MS - 1);
    emit({ isConnected: true });
    jest.advanceTimersByTime(OFFLINE_SETTLE_MS);
    expect(status.isConnected()).toBe(true);
    expect(listener).not.toHaveBeenCalled();

    emit({ isConnected: false });
    jest.advanceTimersByTime(OFFLINE_SETTLE_MS - 1);
    expect(status.isConnected()).toBe(true);
    jest.advanceTimersByTime(1);
    expect(status.isConnected()).toBe(false);

    // A network that comes back counts at once.
    emit({ isConnected: true });
    expect(status.isConnected()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('counts no network from the first report, however often the device repeats it', async () => {
    const { fake, emit } = source(Promise.resolve({ isConnected: true }));
    const status = new NetworkStatus(fake);
    status.start();
    await Promise.resolve();
    emit({ isConnected: false });
    jest.advanceTimersByTime(OFFLINE_SETTLE_MS / 2);
    emit({ isConnected: false });
    jest.advanceTimersByTime(OFFLINE_SETTLE_MS / 2);
    expect(status.isConnected()).toBe(false);
  });

  it('lets a change win over a first read that resolves later', async () => {
    let resolve: (state: { isConnected?: boolean }) => void = () => {};
    const { fake, emit } = source(new Promise((done) => (resolve = done)));
    const status = new NetworkStatus(fake);
    status.start();
    emit({ isConnected: false });
    resolve({ isConnected: true });
    await Promise.resolve();
    jest.advanceTimersByTime(OFFLINE_SETTLE_MS);
    expect(status.isConnected()).toBe(false);
  });

  it('treats a missing state as unknown', async () => {
    const { fake } = source(Promise.resolve(undefined));
    const status = new NetworkStatus(fake);
    status.start();
    await Promise.resolve();
    expect(status.isConnected()).toBeUndefined();
  });

  it('stops listening on stop', () => {
    const { fake, remove } = source(Promise.resolve({ isConnected: true }));
    const status = new NetworkStatus(fake);
    status.start();
    status.stop();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('ignores reports in the background, as Android reports no network there, and reads again on return', async () => {
    const { fake, emit } = source(Promise.resolve({ isConnected: true }));
    const status = new NetworkStatus(fake);
    status.start();
    await Promise.resolve();
    expect(status.isConnected()).toBe(true);

    status.appState.set('background');
    emit({ isConnected: false });
    jest.advanceTimersByTime(OFFLINE_SETTLE_MS * 10);
    expect(status.isConnected()).toBe(true);

    fake.nextRead({ isConnected: true });
    status.appState.set('active');
    await Promise.resolve();
    expect(status.isConnected()).toBe(true);
  });

  it('reports no network on return when the device really has none', async () => {
    const { fake } = source(Promise.resolve({ isConnected: true }));
    const status = new NetworkStatus(fake);
    status.start();
    await Promise.resolve();
    status.appState.set('background');
    fake.nextRead({ isConnected: false });
    status.appState.set('active');
    await Promise.resolve();
    expect(status.isConnected()).toBe(true);
    jest.advanceTimersByTime(OFFLINE_SETTLE_MS);
    expect(status.isConnected()).toBe(false);
  });
});
