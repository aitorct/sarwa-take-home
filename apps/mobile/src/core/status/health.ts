// The connection's health, as plan 005, Decision 4, and docs/design/ux-foundations.md, section
// 5.3, describe. It reads the stream's state and the device's network, and reports whether the
// market is live and, after the grace period, which problem it has. The query layer follows it
// at once (record 0011); the capsule turns it into what the screens show.
import type { StreamStatus } from '@/core/realtime/MarketStream';

/** Drops and returns that recover within this long show nothing. */
export const GRACE_MS = 3000;
/** With a network, a stream down this long can't reach the market. */
export const UNREACHABLE_AFTER_MS = 10_000;

export type Problem = 'connecting' | 'reconnecting' | 'offline' | 'unreachable';

export type Health = Readonly<{
  /** The stream is live. */
  healthy: boolean;
  /** The problem the app shows, once the grace period has passed. */
  problem: Problem | undefined;
}>;

export type HealthInput = {
  stream: StreamStatus;
  /** `false` only when the device reports no network. */
  networkConnected: boolean | undefined;
  /** When the network last came back, so the 10 seconds count only while there is one. */
  networkBackAt: number | undefined;
  /** A problem that was showing when the app went to the background. */
  carried: Problem | undefined;
  previous: Health;
  now: number;
};

export type HealthResult = {
  health: Health;
  carried: Problem | undefined;
  /** When the result can next change without a new input. */
  nextCheckAt: number | undefined;
};

const HEALTHY: Health = Object.freeze({ healthy: true, problem: undefined });
const WAITING: Health = Object.freeze({ healthy: false, problem: undefined });

function health(problem: Problem): Health {
  return Object.freeze({ healthy: false, problem });
}

/** Health for one moment, as a pure function of its inputs. */
export function evaluateHealth({
  stream,
  networkConnected,
  networkBackAt,
  carried,
  previous,
  now,
}: HealthInput): HealthResult {
  if (stream.state === 'live')
    return { health: HEALTHY, carried: undefined, nextCheckAt: undefined };
  // In the background nothing recovers or breaks: health keeps its last result, and a problem
  // that was showing is carried until the stream is live again.
  if (stream.state === 'paused') {
    return { health: previous, carried: previous.problem ?? carried, nextCheckAt: undefined };
  }
  if (stream.state === 'idle') return { health: WAITING, carried, nextCheckAt: undefined };

  const since = stream.downSince ?? now;
  const countFrom = Math.max(since, networkBackAt ?? Number.NEGATIVE_INFINITY);
  const unreachableAt = countFrom + UNREACHABLE_AFTER_MS;
  const offline = networkConnected === false;

  if (carried) {
    // Back from the background into an outage: the problem stays, with no grace period.
    const problem: Problem = offline
      ? 'offline'
      : carried === 'unreachable' || now >= unreachableAt
        ? 'unreachable'
        : stream.everLive
          ? 'reconnecting'
          : 'connecting';
    return {
      health: health(problem),
      carried,
      nextCheckAt: problem === 'unreachable' || offline ? undefined : unreachableAt,
    };
  }

  const graceEnds = since + GRACE_MS;
  if (now < graceEnds) return { health: WAITING, carried, nextCheckAt: graceEnds };
  if (offline) return { health: health('offline'), carried, nextCheckAt: undefined };
  if (now >= unreachableAt)
    return { health: health('unreachable'), carried, nextCheckAt: undefined };
  return {
    health: health(stream.everLive ? 'reconnecting' : 'connecting'),
    carried,
    nextCheckAt: unreachableAt,
  };
}

/** The parts of MarketStream health reads. */
export interface StreamStatusSource {
  getStatus(): StreamStatus;
  subscribeStatus(listener: () => void): () => void;
}

/** The parts of NetworkStatus health reads. */
export interface NetworkStatusSource {
  isConnected(): boolean | undefined;
  subscribe(listener: () => void): () => void;
}

function sameHealth(a: Health, b: Health): boolean {
  return a.healthy === b.healthy && a.problem === b.problem;
}

/** Keeps health current as the stream, the network and time change. */
export class HealthMonitor {
  #stream: StreamStatusSource;
  #network: NetworkStatusSource;
  #now: () => number;
  #health: Health = WAITING;
  #carried: Problem | undefined;
  #networkBackAt: number | undefined;
  #lastNetwork: boolean | undefined;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #listeners = new Set<() => void>();
  #unsubscribe: (() => void)[] = [];

  constructor(stream: StreamStatusSource, network: NetworkStatusSource, now: () => number) {
    this.#stream = stream;
    this.#network = network;
    this.#now = now;
  }

  get(): Health {
    return this.#health;
  }

  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  start(): void {
    this.#lastNetwork = this.#network.isConnected();
    this.#unsubscribe = [
      this.#stream.subscribeStatus(() => this.#evaluate()),
      this.#network.subscribe(() => {
        const connected = this.#network.isConnected();
        if (this.#lastNetwork === false && connected !== false) this.#networkBackAt = this.#now();
        this.#lastNetwork = connected;
        this.#evaluate();
      }),
    ];
    this.#evaluate();
  }

  stop(): void {
    for (const unsubscribe of this.#unsubscribe) unsubscribe();
    this.#unsubscribe = [];
    clearTimeout(this.#timer);
    this.#timer = undefined;
  }

  #evaluate() {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    const now = this.#now();
    const result = evaluateHealth({
      stream: this.#stream.getStatus(),
      networkConnected: this.#network.isConnected(),
      networkBackAt: this.#networkBackAt,
      carried: this.#carried,
      previous: this.#health,
      now,
    });
    this.#carried = result.carried;
    if (result.nextCheckAt !== undefined) {
      this.#timer = setTimeout(() => this.#evaluate(), Math.max(0, result.nextCheckAt - now));
    }
    if (sameHealth(result.health, this.#health)) return;
    this.#health = result.health;
    for (const listener of this.#listeners) listener();
  }
}
