// The device's network as expo-network reports it, which only picks the capsule's wording, as
// plan 002's hand-off and plan 005, Decision 4, describe. The listener reports only changes, so
// the first state is read at start. An unknown value counts as connected, so the app never says
// it's offline without being told. A report of no network counts only once it has held for
// OFFLINE_SETTLE_MS: on device checks, Android reported no network for under a second after
// returning from the background while nothing had changed.
import * as Network from 'expo-network';

/** How long the device must report no network before it counts, within the 3-second grace period. */
export const OFFLINE_SETTLE_MS = 2000;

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
  #settleTimer: ReturnType<typeof setTimeout> | undefined;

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
    clearTimeout(this.#settleTimer);
    this.#settleTimer = undefined;
  }

  #set(connected: boolean | undefined) {
    clearTimeout(this.#settleTimer);
    this.#settleTimer = undefined;
    if (connected === false && this.#connected !== false) {
      this.#settleTimer = setTimeout(() => {
        this.#settleTimer = undefined;
        this.#publish(false);
      }, OFFLINE_SETTLE_MS);
      return;
    }
    this.#publish(connected);
  }

  #publish(connected: boolean | undefined) {
    if (connected === this.#connected) return;
    this.#connected = connected;
    for (const listener of this.#listeners) listener();
  }
}
