// The app's one connection to the market, as the live data record, 0002, and plan 005,
// Decision 3, describe: a state machine on React Native's WebSocket with backoff and jitter, a
// timeout to become ready, a dead-connection timeout from the server's heartbeat, a deliberate
// close in the background, and subscriptions that follow the assets QuoteStore holds.
import {
  BIGGEST_MOVES,
  HEARTBEAT_INTERVAL_MS,
  MAX_IDS_PER_MESSAGE,
  PROTOCOL_VERSION,
  type ClientMessage,
  type Quote,
} from '@markets/contracts';
import { AppState } from 'react-native';

import { createLogger, type Logger } from '@/core/logging/logger';

import type { Ranking } from './moves';
import { parseServerMessage } from './messages';
import type { QuoteStore } from './QuoteStore';

export type StreamState = 'idle' | 'connecting' | 'live' | 'waiting' | 'paused';

export type StreamStatus = Readonly<{
  state: StreamState;
  /** Consecutive attempts since the stream was last live for `STABLE_AFTER_MS`. */
  attempt: number;
  /** Whether the stream has been live at any point since it started. */
  everLive: boolean;
  /**
   * While the stream isn't live: when it stopped being live (its last frame), when it started, or
   * when the app returned to the foreground. Health counts its grace period from here.
   */
  downSince: number | undefined;
}>;

/** The parts of React Native's WebSocket the stream uses. */
export interface SocketLike {
  readonly readyState: number;
  onopen: ((event?: unknown) => void) | null;
  onmessage: ((event: { data?: unknown }) => void) | null;
  onerror: ((event?: unknown) => void) | null;
  onclose: ((event: { code?: number; reason?: string }) => void) | null;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}

export type SocketFactory = (url: string) => SocketLike;

/** The parts of React Native's AppState the stream uses. */
export interface AppStateLike {
  readonly currentState: string | null | undefined;
  addEventListener(type: 'change', listener: (state: string) => void): { remove(): void };
}

export type MarketStreamOptions = {
  url: string;
  store: QuoteStore;
  createSocket?: SocketFactory;
  appState?: AppStateLike;
  /** A source of numbers in [0, 1) for the backoff's jitter; tests pass a seeded one. */
  random?: () => number;
  /** A monotonic clock in milliseconds. */
  now?: () => number;
  log?: Logger;
};

/** A live socket with no frame for this long is dead: 2.5 heartbeats. */
export const DEAD_AFTER_MS = HEARTBEAT_INTERVAL_MS * 2.5;
/** A socket has this long from its creation to become ready. */
export const READY_TIMEOUT_MS = 5000;
/** The first retry after a drop waits up to this long. */
export const FIRST_RETRY_MAX_MS = 250;
/** Later retries double from this, with equal jitter… */
export const RETRY_BASE_MS = 500;
/** …up to this. */
export const RETRY_CAP_MS = 5000;
/** The attempt count resets after the stream has been live this long. */
export const STABLE_AFTER_MS = 5000;
/** Subscription changes are sent at the end of a fixed window that starts at the first change. */
export const SUBSCRIPTION_WINDOW_MS = 250;
/** A liveness check that runs this late gets one more interval, for frames queued behind a stall. */
const LATE_CHECK_MS = 1000;

const OPEN = 1;
const CONNECTING = 0;

const defaultSocketFactory: SocketFactory = (url) =>
  // React Native's WebSocket has the handlers and methods SocketLike names; its event types are
  // richer than the stream needs.
  new WebSocket(url) as unknown as SocketLike;

/** The delay before retry number `attempt`, counted from 0, from `random` in [0, 1). */
export function retryDelay(attempt: number, random: number): number {
  if (attempt <= 0) return random * FIRST_RETRY_MAX_MS;
  const delay = Math.min(RETRY_CAP_MS, RETRY_BASE_MS * 2 ** (attempt - 1));
  return delay / 2 + (random * delay) / 2;
}

function chunks(ids: readonly string[]): string[][] {
  const result: string[][] = [];
  for (let i = 0; i < ids.length; i += MAX_IDS_PER_MESSAGE) {
    result.push(ids.slice(i, i + MAX_IDS_PER_MESSAGE));
  }
  return result;
}

export class MarketStream {
  readonly url: string;
  #store: QuoteStore;
  #createSocket: SocketFactory;
  #appState: AppStateLike;
  #random: () => number;
  #now: () => number;
  #log: Logger;

  #status: StreamStatus = Object.freeze({
    state: 'idle',
    attempt: 0,
    everLive: false,
    downSince: undefined,
  });
  #statusListeners = new Set<() => void>();
  #refusedListeners = new Set<(ids: readonly string[]) => void>();

  #socket: SocketLike | null = null;
  #generation = 0;
  // Sockets closed while still connecting, which Android ignores and opens later.
  #abandoned = new Set<SocketLike>();
  // Whether this connection has subscribed to anything, so a heartbeat alone doesn't make it ready.
  #subscribedHere = false;
  // Ids subscribed on this connection, and ids the server refused on it.
  #serverIds = new Set<string>();
  #nextRequest = 0;
  #quoteRequests = new Map<string, number>();
  #confirmed = new Set<string>();
  #freshnessListeners = new Set<() => void>();
  #supportsMoves: boolean | undefined;
  #correlatedQuotes = false;
  #movesHolders = 0;
  #movesRequest: number | undefined;
  #ranking: Ranking;
  #rankListeners = new Set<() => void>();

  #refused = new Set<string>();
  #lastFrameAt: number | undefined;

  #readyTimer: ReturnType<typeof setTimeout> | undefined;
  #livenessTimer: ReturnType<typeof setTimeout> | undefined;
  #livenessDue = 0;
  #rearmedForStall = false;
  #stableTimer: ReturnType<typeof setTimeout> | undefined;
  #retryTimer: ReturnType<typeof setTimeout> | undefined;
  #flushTimer: ReturnType<typeof setTimeout> | undefined;

  #unsubscribeAppState: (() => void) | undefined;
  #unsubscribeHolds: (() => void) | undefined;

  constructor(options: MarketStreamOptions) {
    this.url = options.url;
    this.#store = options.store;
    this.#createSocket = options.createSocket ?? defaultSocketFactory;
    this.#appState = options.appState ?? AppState;
    this.#random = options.random ?? Math.random;
    this.#now = options.now ?? (() => performance.now());
    this.#log = options.log ?? createLogger('stream');
  }

  getRanking = (): Ranking => this.#ranking;
  subscribeRanking = (listener: () => void) => {
    this.#rankListeners.add(listener);
    return () => {
      this.#rankListeners.delete(listener);
    };
  };
  holdRanking(): () => void {
    this.#movesHolders++;
    this.#scheduleFlush();
    return () => {
      this.#movesHolders--;
      this.#scheduleFlush();
    };
  }
  isQuotePending(id: string): boolean {
    return this.#correlatedQuotes && !this.#confirmed.has(id);
  }
  subscribeFreshness = (listener: () => void) => {
    this.#freshnessListeners.add(listener);
    return () => {
      this.#freshnessListeners.delete(listener);
    };
  };
  #notifyFreshness() {
    for (const listener of this.#freshnessListeners) listener();
  }
  #publishRanking(ranking: Ranking) {
    if (ranking === this.#ranking) return;
    this.#ranking = ranking;
    for (const listener of this.#rankListeners) listener();
  }
  #flushRanking() {
    if (this.#socket?.readyState !== OPEN || !this.#supportsMoves) return;
    if (this.#movesHolders && this.#movesRequest === undefined) {
      this.#movesRequest = ++this.#nextRequest;
      this.#send({
        v: PROTOCOL_VERSION,
        type: 'subscribe_biggest_moves',
        requestId: this.#movesRequest,
      });
    } else if (!this.#movesHolders && this.#movesRequest !== undefined) {
      this.#send({
        v: PROTOCOL_VERSION,
        type: 'unsubscribe_biggest_moves',
        requestId: this.#movesRequest,
      });
      this.#movesRequest = undefined;
    }
  }
  getStatus(): StreamStatus {
    return this.#status;
  }

  /** Calls `listener` whenever the status changes. Returns the function that stops it. */
  subscribeStatus(listener: () => void): () => void {
    this.#statusListeners.add(listener);
    return () => {
      this.#statusListeners.delete(listener);
    };
  }

  /**
   * Calls `listener` with the ids the server refused as unknown, once per refusal. The market uses
   * it to refetch a list that still shows them. Returns the function that stops it.
   */
  onRefused(listener: (ids: readonly string[]) => void): () => void {
    this.#refusedListeners.add(listener);
    return () => {
      this.#refusedListeners.delete(listener);
    };
  }

  /** The monotonic time of the last frame received, for diagnostics. */
  getLastFrameAt(): number | undefined {
    return this.#lastFrameAt;
  }

  start(): void {
    if (this.#status.state !== 'idle') return;
    const subscription = this.#appState.addEventListener('change', (state) =>
      this.#onAppState(state),
    );
    this.#unsubscribeAppState = () => subscription.remove();
    this.#unsubscribeHolds = this.#store.onHoldChange(() => this.#scheduleFlush());
    if (this.#appState.currentState === 'background') {
      this.#setStatus({ state: 'paused', downSince: this.#now() });
    } else {
      this.#setStatus({ attempt: 0, downSince: this.#now() });
      this.#connect();
    }
  }

  /** Closes the connection and stops every timer; `start()` can run again. */
  stop(): void {
    if (this.#status.state === 'idle') return;
    this.#unsubscribeAppState?.();
    this.#unsubscribeHolds?.();
    this.#unsubscribeAppState = undefined;
    this.#unsubscribeHolds = undefined;
    this.#closeSocket();
    this.#clearTimers();
    clearTimeout(this.#flushTimer);
    this.#flushTimer = undefined;
    this.#setStatus({ state: 'idle', attempt: 0, downSince: undefined });
  }

  /** Connects at once while waiting out a backoff, as pull to refresh and the network's return do. */
  reconnectNow(): void {
    if (this.#status.state !== 'waiting') return;
    clearTimeout(this.#retryTimer);
    this.#retryTimer = undefined;
    this.#setStatus({ attempt: 0 });
    this.#connect();
  }

  #setStatus(changes: Partial<StreamStatus>) {
    const next = { ...this.#status, ...changes };
    const current = this.#status;
    if (
      next.state === current.state &&
      next.attempt === current.attempt &&
      next.everLive === current.everLive &&
      next.downSince === current.downSince
    ) {
      return;
    }
    this.#status = Object.freeze(next);
    for (const listener of this.#statusListeners) listener();
  }

  #connect() {
    const generation = ++this.#generation;
    this.#subscribedHere = false;
    this.#serverIds = new Set();
    this.#supportsMoves = undefined;
    this.#movesRequest = undefined;
    if (this.#ranking === null) this.#publishRanking(undefined);
    this.#refused = new Set();
    let socket: SocketLike;
    try {
      socket = this.#createSocket(this.url);
    } catch (error) {
      this.#log.info(`Couldn't open ${this.url}`, error, { key: 'open' });
      this.#setStatus({ state: 'connecting' });
      this.#drop('the socket could not be created');
      return;
    }
    this.#socket = socket;
    this.#setStatus({ state: 'connecting' });

    socket.onopen = () => {
      if (generation !== this.#generation) {
        // A socket abandoned while it was connecting opened anyway, as Android does.
        if (this.#abandoned.delete(socket)) socket.close(1000);
        return;
      }
      this.#subscribeAll();
    };
    socket.onmessage = (event) => {
      if (generation === this.#generation) this.#onMessage(event.data);
    };
    socket.onerror = () => {
      if (generation === this.#generation) {
        this.#log.debug('The socket reported an error');
      }
    };
    socket.onclose = (event) => {
      this.#abandoned.delete(socket);
      if (generation !== this.#generation) return;
      this.#log.debug(`The socket closed with code ${event.code ?? 'none'}`);
      this.#socket = null;
      this.#drop(`closed with code ${event.code ?? 'none'}`);
    };

    this.#readyTimer = setTimeout(() => {
      if (generation === this.#generation) this.#drop('not ready in time');
    }, READY_TIMEOUT_MS);
  }

  #subscribeAll() {
    clearTimeout(this.#flushTimer);
    this.#flushTimer = undefined;
    this.#flush();
  }

  #scheduleFlush() {
    if (this.#flushTimer !== undefined) return;
    this.#flushTimer = setTimeout(() => {
      this.#flushTimer = undefined;
      this.#flush();
    }, SUBSCRIPTION_WINDOW_MS);
  }

  #flush() {
    if (this.#socket?.readyState !== OPEN) return;
    this.#flushRanking();
    const held = new Set(this.#store.heldIds().filter((id) => !this.#refused.has(id)));
    const added = [...held].filter((id) => !this.#serverIds.has(id));
    const removed = [...this.#serverIds].filter((id) => !held.has(id));
    for (const part of chunks(removed)) {
      this.#send({ v: PROTOCOL_VERSION, type: 'unsubscribe', ids: part });
      for (const id of part) {
        this.#serverIds.delete(id);
        this.#quoteRequests.delete(id);
        this.#confirmed.delete(id);
      }
      this.#notifyFreshness();
    }
    for (const part of chunks(added)) {
      const requestId = ++this.#nextRequest;
      for (const id of part) {
        this.#serverIds.add(id);
        this.#quoteRequests.set(id, requestId);
      }
      this.#send({ v: PROTOCOL_VERSION, type: 'subscribe', ids: part, requestId });
      this.#subscribedHere = true;
    }
  }

  #send(message: ClientMessage) {
    try {
      this.#socket?.send(JSON.stringify(message));
    } catch (error) {
      this.#log.debug('Couldn’t send a message', error);
    }
  }

  #onMessage(data: unknown) {
    // Any frame is a sign of life, valid or not, so bad frames never cause a reconnect loop.
    this.#lastFrameAt = this.#now();
    this.#rearmedForStall = false;

    const parsed = parseServerMessage(data);
    switch (parsed.kind) {
      case 'message': {
        const { message } = parsed;
        if (message.type === 'heartbeat') {
          const supported = message.topics?.includes(BIGGEST_MOVES) ?? false;
          if (supported !== this.#supportsMoves) {
            this.#supportsMoves = supported;
            this.#correlatedQuotes = supported;
            if (!supported) this.#publishRanking(null);
            this.#notifyFreshness();
            this.#flushRanking();
          }
          if (!this.#subscribedHere || this.#serverIds.size === 0) this.#becomeLive();
        } else if (message.type === BIGGEST_MOVES) {
          if (message.requestId === this.#movesRequest) {
            const instant = message.kind === 'snapshot';
            this.#publishRanking({
              rise: message.rise ? { id: message.rise, instant } : undefined,
              fall: message.fall ? { id: message.fall, instant } : undefined,
            });
          }
        } else if (message.type === 'snapshot' || message.type === 'quotes') {
          this.#applyQuotes(
            message.quotes,
            message.type,
            message.type === 'snapshot' ? message.requestId : undefined,
          );
        } else {
          this.#onServerError(message.code, message.message, message.ids);
        }
        return;
      }
      case 'salvaged':
        this.#log.warn(
          `Dropped ${parsed.dropped} invalid quotes from a ${parsed.type} message`,
          undefined,
          { key: 'salvaged' },
        );
        // A message with no valid quote applies nothing, so it can't make the stream ready.
        if (parsed.quotes.length > 0)
          this.#applyQuotes(parsed.quotes, parsed.type, parsed.requestId);
        return;
      case 'other-version':
        this.#log.warn(`Dropped a message from protocol version ${parsed.version}`, undefined, {
          key: 'version',
        });
        return;
      case 'unknown-type':
        this.#log.debug(`Dropped a message of unknown type ${parsed.type}`, undefined, {
          key: `type:${parsed.type}`,
        });
        return;
      case 'invalid':
        this.#log.warn(`Dropped ${parsed.reason}`, undefined, { key: 'invalid' });
    }
  }

  #applyQuotes(quotes: Quote[], type: 'snapshot' | 'quotes', requestId?: number) {
    // Prices first, then the state, so a listener of either sees both.
    this.#store.apply(quotes, type === 'snapshot' ? 'snapshot' : 'frame');
    if (requestId !== undefined) {
      let changed = false;
      for (const { id } of quotes) {
        if (this.#quoteRequests.get(id) !== requestId) continue;
        this.#quoteRequests.delete(id);
        this.#confirmed.add(id);
        changed = true;
      }
      if (changed) this.#notifyFreshness();
    }
    this.#becomeLive();
  }

  #onServerError(code: string, message: string, ids: string[] | undefined) {
    if (code === 'unknown_asset' && ids) {
      for (const id of ids) {
        this.#refused.add(id);
        this.#serverIds.delete(id);
      }
      this.#log.info(`The server doesn't know ${ids.join(', ')}`);
      for (const listener of this.#refusedListeners) listener(ids);
      return;
    }
    this.#log.warn(`The server answered ${code}: ${message}`, undefined, { key: `error:${code}` });
  }

  #becomeLive() {
    if (this.#status.state === 'live') return;
    clearTimeout(this.#readyTimer);
    this.#readyTimer = undefined;
    this.#setStatus({ state: 'live', everLive: true, downSince: undefined });
    this.#armLiveness(DEAD_AFTER_MS);
    clearTimeout(this.#stableTimer);
    this.#stableTimer = setTimeout(() => this.#setStatus({ attempt: 0 }), STABLE_AFTER_MS);
  }

  #armLiveness(delay: number) {
    clearTimeout(this.#livenessTimer);
    this.#livenessDue = this.#now() + delay;
    this.#livenessTimer = setTimeout(() => this.#checkLiveness(), delay);
  }

  #checkLiveness() {
    const now = this.#now();
    const silent = now - (this.#lastFrameAt ?? 0);
    if (silent < DEAD_AFTER_MS) {
      this.#armLiveness(DEAD_AFTER_MS - silent);
      return;
    }
    // The check ran late, as after a paused debugger: frames may be queued behind the stall.
    if (now - this.#livenessDue > LATE_CHECK_MS && !this.#rearmedForStall) {
      this.#rearmedForStall = true;
      this.#armLiveness(DEAD_AFTER_MS);
      return;
    }
    this.#drop('silent');
  }

  /** Ends the current socket and waits out the backoff before the next attempt. */
  #drop(reason: string) {
    const wasLive = this.#status.state === 'live';
    this.#closeSocket();
    this.#clearTimers();
    const attempt = this.#status.attempt;
    if (attempt === 0 || wasLive) {
      this.#log.info(`Can't reach ${this.url}: ${reason}`, undefined, { key: 'unreachable' });
    }
    this.#setStatus({
      state: 'waiting',
      attempt: attempt + 1,
      downSince: wasLive ? (this.#lastFrameAt ?? this.#now()) : this.#status.downSince,
    });
    this.#retryTimer = setTimeout(
      () => {
        this.#retryTimer = undefined;
        this.#connect();
      },
      retryDelay(attempt, this.#random()),
    );
  }

  #closeSocket() {
    this.#quoteRequests.clear();
    this.#confirmed.clear();
    this.#notifyFreshness();
    const socket = this.#socket;
    this.#socket = null;
    // Events from this socket are ignored from now on.
    this.#generation += 1;
    if (!socket) return;
    if (socket.readyState === CONNECTING) this.#abandoned.add(socket);
    try {
      socket.close(1000);
    } catch (error) {
      this.#log.debug('Couldn’t close a socket', error);
    }
  }

  #clearTimers() {
    clearTimeout(this.#readyTimer);
    clearTimeout(this.#livenessTimer);
    clearTimeout(this.#stableTimer);
    clearTimeout(this.#retryTimer);
    this.#readyTimer = undefined;
    this.#livenessTimer = undefined;
    this.#stableTimer = undefined;
    this.#retryTimer = undefined;
  }

  #onAppState(state: string) {
    if (state === 'background') {
      if (this.#status.state === 'idle' || this.#status.state === 'paused') return;
      this.#closeSocket();
      this.#clearTimers();
      this.#log.debug('Closed the socket in the background');
      this.#setStatus({ state: 'paused' });
      return;
    }
    if (this.#status.state !== 'paused') return;
    this.#setStatus({ attempt: 0, downSince: this.#now() });
    this.#connect();
  }
}
