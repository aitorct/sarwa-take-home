// The device's network as expo-network reports it, which only picks the capsule's wording, as
// plan 002's hand-off and plan 005, Decision 4, describe. The listener reports only changes, so
// the first state is read at start. An unknown value counts as connected, so the app never says
// it's offline without being told.
import * as Network from 'expo-network';

/** The parts of expo-network this store uses; tests pass a fake. */
export interface NetworkSource {
  getNetworkStateAsync(): Promise<{ isConnected?: boolean } | undefined>;
  addNetworkStateListener(listener: (state: { isConnected?: boolean }) => void): {
    remove(): void;
  };
}

export class NetworkStatus {
  #source: NetworkSource;
  #connected: boolean | undefined;
  #listeners = new Set<() => void>();
  #subscription: { remove(): void } | undefined;
  #heardChange = false;

  constructor(source: NetworkSource = Network) {
    this.#source = source;
  }

  /** `false` only when the device reports no network; `undefined` until it reports anything. */
  isConnected(): boolean | undefined {
    return this.#connected;
  }

  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  start(): void {
    if (this.#subscription) return;
    this.#heardChange = false;
    this.#subscription = this.#source.addNetworkStateListener((state) => {
      this.#heardChange = true;
      this.#set(state?.isConnected);
    });
    this.#source
      .getNetworkStateAsync()
      .then((state) => {
        // A change event is newer than the first read, so once one arrives the read is ignored.
        if (!this.#heardChange && this.#subscription) this.#set(state?.isConnected);
      })
      .catch(() => {});
  }

  stop(): void {
    this.#subscription?.remove();
    this.#subscription = undefined;
  }

  #set(connected: boolean | undefined) {
    if (connected === this.#connected) return;
    this.#connected = connected;
    for (const listener of this.#listeners) listener();
  }
}
