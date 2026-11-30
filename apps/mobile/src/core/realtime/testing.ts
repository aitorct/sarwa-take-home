// Test doubles for the stream: a socket the test opens, feeds and drops by hand, and an AppState
// the test moves between states. Plans 006 and 007 use them through createTestMarket().
import type { ClientMessage } from '@markets/contracts';

import type { AppStateLike, SocketFactory, SocketLike } from './MarketStream';

const CONNECTING = 0;
const OPEN = 1;
const CLOSED = 3;

export type FakeSocketOptions = {
  /** Ignore `close()` while connecting, then open anyway, as Android's WebSocket does. */
  ignoreCloseWhileConnecting?: boolean;
  onSend?: (message: ClientMessage, socket: FakeSocket) => void;
};

export class FakeSocket implements SocketLike {
  readyState = CONNECTING;
  onopen: SocketLike['onopen'] = null;
  onmessage: SocketLike['onmessage'] = null;
  onerror: SocketLike['onerror'] = null;
  onclose: SocketLike['onclose'] = null;
  /** Every message the client sent, parsed. */
  readonly sent: ClientMessage[] = [];
  /** The code of every `close()` call, ignored ones included. */
  readonly closeCalls: number[] = [];

  constructor(
    readonly url: string,
    private readonly options: FakeSocketOptions = {},
  ) {}

  get isOpen(): boolean {
    return this.readyState === OPEN;
  }

  get isClosed(): boolean {
    return this.readyState === CLOSED;
  }

  send(data: string): void {
    if (this.readyState !== OPEN) throw new Error('INVALID_STATE_ERR');
    const message = JSON.parse(data) as ClientMessage;
    this.sent.push(message);
    this.options.onSend?.(message, this);
  }

  close(code = 1000): void {
    this.closeCalls.push(code);
    if (this.readyState === CLOSED) return;
    if (this.readyState === CONNECTING && this.options.ignoreCloseWhileConnecting) return;
    this.readyState = CLOSED;
    this.onclose?.({ code });
  }

  /** The server accepts the connection. */
  open(): void {
    if (this.readyState !== CONNECTING) return;
    this.readyState = OPEN;
    this.onopen?.();
  }

  /** The server sends a message: an object is sent as JSON, a string as it is. */
  receive(message: unknown): void {
    this.onmessage?.({ data: typeof message === 'string' ? message : JSON.stringify(message) });
  }

  /** The connection ends without a close from the client, as a lost network does. */
  drop(code = 1006): void {
    if (this.readyState === CLOSED) return;
    this.readyState = CLOSED;
    this.onerror?.();
    this.onclose?.({ code });
  }
}

/** A socket factory that keeps every socket it made. */
export function createFakeSockets(options: FakeSocketOptions = {}) {
  const sockets: FakeSocket[] = [];
  const create: SocketFactory = (url) => {
    const socket = new FakeSocket(url, options);
    sockets.push(socket);
    return socket;
  };
  return {
    create,
    sockets,
    /** The most recent socket. */
    latest(): FakeSocket {
      const socket = sockets.at(-1);
      if (!socket) throw new Error('No socket was created');
      return socket;
    },
    /** Sockets that are open now. */
    open(): FakeSocket[] {
      return sockets.filter((socket) => socket.isOpen);
    },
  };
}

export class FakeAppState implements AppStateLike {
  currentState: string = 'active';
  #listeners = new Set<(state: string) => void>();

  addEventListener(_type: 'change', listener: (state: string) => void) {
    this.#listeners.add(listener);
    return { remove: () => this.#listeners.delete(listener) };
  }

  /** Moves the app to `state` and tells every listener. */
  set(state: string): void {
    this.currentState = state;
    for (const listener of this.#listeners) listener(state);
  }
}

/** A seeded source of numbers in [0, 1), so the backoff's jitter repeats. */
export function seededRandom(seed = 1): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    // xorshift32
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 2 ** 32;
  };
}
