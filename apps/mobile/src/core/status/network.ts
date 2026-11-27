// The device's network as expo-network reports it, which only picks the capsule's wording, as
// plan 002's hand-off and plan 005, Decision 4, describe. The listener reports only changes, so
// the first state is read at start. An unknown value counts as connected, so the app never says
// it's offline without being told.
//
// Android reports no network to an app in the background, and reports the network again a moment
// after it returns, as the device checks found. Reports that arrive in the background are
// ignored, and the state is read again on return, so a return never shows "You're offline". A
// report of no network also counts only once it has held for OFFLINE_SETTLE_MS, so a brief blip
// never shows either.
import * as Network from 'expo-network';
import { AppState } from 'react-native';

import type { AppStateLike } from '@/core/realtime/MarketStream';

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
  #appState: AppStateLike;
  #connected: boolean | undefined;
  #listeners = new Set<() => void>();
  #subscriptions: { remove(): void }[] = [];
  #inBackground = false;
  #reads = 0;
  #settleTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(source: NetworkSource = Network, appState: AppStateLike = AppState) {
    this.#source = source;
    this.#appState = appState;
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
    if (this.#subscriptions.length > 0) return;
    this.#inBackground = this.#appState.currentState === 'background';
    this.#subscriptions = [
      this.#source.addNetworkStateListener((state) => {
        if (this.#inBackground) return;
        // A change is newer than any read still in flight.
        this.#reads += 1;
        this.#set(state?.isConnected);
      }),
      this.#appState.addEventListener('change', (state) => {
        if (state === 'background') {
          this.#inBackground = true;
          this.#clearSettle();
        } else if (this.#inBackground) {
          this.#inBackground = false;
          this.#read();
        }
      }),
    ];
    if (!this.#inBackground) this.#read();
  }

  stop(): void {
    for (const subscription of this.#subscriptions) subscription.remove();
    this.#subscriptions = [];
    this.#clearSettle();
  }

  /** Reads the current state, unless a change arrives first. */
  #read() {
    const read = ++this.#reads;
    this.#source
      .getNetworkStateAsync()
      .then((state) => {
        if (read === this.#reads && !this.#inBackground && this.#subscriptions.length > 0) {
          this.#set(state?.isConnected);
        }
      })
      .catch(() => {});
  }

  #clearSettle() {
    clearTimeout(this.#settleTimer);
    this.#settleTimer = undefined;
  }

  #set(connected: boolean | undefined) {
    if (connected === false && this.#connected !== false) {
      // Repeated reports of no network keep the wait that the first one started.
      this.#settleTimer ??= setTimeout(() => {
        this.#settleTimer = undefined;
        this.#publish(false);
      }, OFFLINE_SETTLE_MS);
      return;
    }
    this.#clearSettle();
    this.#publish(connected);
  }

  #publish(connected: boolean | undefined) {
    if (connected === this.#connected) return;
    this.#connected = connected;
    for (const listener of this.#listeners) listener();
  }
}
