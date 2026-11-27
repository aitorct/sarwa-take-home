import { NetworkStatus, type NetworkSource } from '../network';

function source(first: Promise<{ isConnected?: boolean } | undefined>) {
  let listener: ((state: { isConnected?: boolean }) => void) | undefined;
  const remove = jest.fn();
  const fake: NetworkSource = {
    getNetworkStateAsync: () => first,
    addNetworkStateListener: (next) => {
      listener = next;
      return { remove };
    },
  };
  return { fake, remove, emit: (state: { isConnected?: boolean }) => listener?.(state) };
}

describe('NetworkStatus', () => {
  it('reads the first state at start, since the listener reports only changes', async () => {
    const { fake } = source(Promise.resolve({ isConnected: false }));
    const status = new NetworkStatus(fake);
    const listener = jest.fn();
    status.subscribe(listener);
    expect(status.isConnected()).toBeUndefined();
    status.start();
    await Promise.resolve();
    expect(status.isConnected()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('lets a change win over a first read that resolves later', async () => {
    let resolve: (state: { isConnected?: boolean }) => void = () => {};
    const { fake, emit } = source(new Promise((done) => (resolve = done)));
    const status = new NetworkStatus(fake);
    status.start();
    emit({ isConnected: false });
    resolve({ isConnected: true });
    await Promise.resolve();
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
});
