// The socket at /stream, as record 0010 describes: subscribe and unsubscribe, a snapshot for every
// subscribe, quote frames about every 100 ms, and a heartbeat every second on every connection.
import {
  AssetId,
  ClientMessage,
  Envelope,
  HEARTBEAT_INTERVAL_MS,
  PROTOCOL_VERSION,
  type KnownSocketErrorCode,
  type Quote,
  type ServerMessage,
} from '@markets/contracts';

import type { Switches } from './dev/switches.ts';
import type { Market } from './engine/market.ts';
import type { Random } from './engine/random.ts';
import type { Logger } from './log.ts';

/** How often quote frames go out. */
export const FRAME_INTERVAL_MS = 100;
/** How often each connection gets a protocol ping; one that doesn't answer by the next is closed. */
export const PING_INTERVAL_MS = 15_000;
/** A connection whose unsent data passes this is closed, so a client that stops reading can't grow memory. */
export const MAX_BUFFERED_BYTES = 1024 * 1024;
/** The largest message a client may send; a larger one closes the connection with code 1009. */
export const MAX_MESSAGE_BYTES = 64 * 1024;

const OPEN = 1;

/** What the hub needs from a socket: `ws`'s WebSocket, or a fake in tests. */
export type StreamSocket = {
  readonly readyState: number;
  readonly bufferedAmount: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  terminate(): void;
  ping(): void;
  on(event: 'message', listener: (data: unknown, isBinary: boolean) => void): unknown;
  on(event: 'pong', listener: () => void): unknown;
  on(event: 'close', listener: (code: number) => void): unknown;
};

type Connection = {
  readonly socket: StreamSocket;
  readonly subscriptions: Set<string>;
  /** The time of the last quote sent for each asset, so a frame never repeats or goes back. */
  readonly sent: Map<string, number>;
  alive: boolean;
  /** While chaos is on, when this connection drops. */
  chaosDeadline: number | undefined;
};

export type ChaosOptions = {
  /** Each connection drops after an exponential draw around this long. */
  readonly disconnectMs: number;
  /** The share of quote frames lost; heartbeats are never lost, so chaos tests reconnection. */
  readonly dropRate: number;
  /** Its own seeded stream, so a chaos run repeats. */
  readonly random: Random;
};

export type HubOptions = {
  readonly market: Market;
  readonly clock: () => number;
  readonly log: Logger;
  readonly switches: Switches;
  readonly chaos: ChaosOptions;
};

function text(data: unknown): string {
  if (Buffer.isBuffer(data)) return data.toString('utf8');
  if (Array.isArray(data)) return Buffer.concat(data as Buffer[]).toString('utf8');
  if (data instanceof ArrayBuffer) return Buffer.from(data).toString('utf8');
  return String(data);
}

/** Every open connection, its subscriptions, and the frames and heartbeats sent to it. */
export class StreamHub {
  readonly #market: Market;
  readonly #clock: () => number;
  readonly #log: Logger;
  readonly #switches: Switches;
  readonly #chaos: ChaosOptions;
  readonly #connections = new Map<StreamSocket, Connection>();
  #lastFrame: number;

  constructor({ market, clock, log, switches, chaos }: HubOptions) {
    this.#market = market;
    this.#clock = clock;
    this.#log = log;
    this.#switches = switches;
    this.#chaos = chaos;
    this.#lastFrame = clock();
  }

  get size(): number {
    return this.#connections.size;
  }

  /** Takes a new connection: a heartbeat at once, so the client knows it's connected. */
  attach(socket: StreamSocket): void {
    const connection: Connection = {
      socket,
      subscriptions: new Set(),
      sent: new Map(),
      alive: true,
      chaosDeadline: undefined,
    };
    this.#connections.set(socket, connection);
    this.#log.info(`Socket opened, ${this.#connections.size} open`);

    socket.on('message', (data, isBinary) => this.#receive(connection, data, isBinary));
    socket.on('pong', () => {
      connection.alive = true;
    });
    socket.on('close', (code) => {
      this.#connections.delete(socket);
      this.#log.info(`Socket closed with code ${code}, ${this.#connections.size} open`);
    });

    this.#send(connection, { v: PROTOCOL_VERSION, type: 'heartbeat', ts: this.#clock() });
  }

  #receive(connection: Connection, data: unknown, isBinary: boolean): void {
    if (isBinary) {
      this.#error(connection, 'invalid_message', 'Messages are JSON text');
      return;
    }
    let json: unknown;
    try {
      json = JSON.parse(text(data));
    } catch {
      this.#error(connection, 'invalid_message', 'A message is a JSON object');
      return;
    }
    // The envelope first, so another version can be told apart from a malformed message.
    const envelope = Envelope.safeParse(json);
    if (!envelope.success) {
      this.#error(connection, 'invalid_message', 'A message has a numeric v and a type');
      return;
    }
    if (envelope.data.v !== PROTOCOL_VERSION) {
      this.#error(
        connection,
        'unsupported_version',
        `This server speaks version ${PROTOCOL_VERSION}`,
      );
      return;
    }
    const message = ClientMessage.safeParse(json);
    if (!message.success) {
      this.#error(
        connection,
        'invalid_message',
        'Expected subscribe or unsubscribe with 1 to 100 ids',
      );
      return;
    }

    const ids = [...new Set(message.data.ids)];
    if (message.data.type === 'unsubscribe') {
      for (const id of ids) {
        connection.subscriptions.delete(id);
        connection.sent.delete(id);
      }
      return;
    }

    // Ids are checked one by one, so one bad stored id never silences a whole watchlist.
    const known = ids.filter((id) => this.#known(id));
    const unknown = ids.filter((id) => !this.#known(id));
    const now = this.#clock();
    const quotes = known.map((id) => this.#market.quote(id, now));
    for (const quote of quotes) {
      connection.subscriptions.add(quote.id);
      connection.sent.set(quote.id, quote.ts);
    }
    // A snapshot for every subscribe, an empty one included, so each request is acknowledged.
    this.#send(connection, { v: PROTOCOL_VERSION, type: 'snapshot', quotes });
    if (unknown.length > 0) {
      this.#error(connection, 'unknown_asset', 'No asset with these ids', unknown);
    }
  }

  #known(id: string): boolean {
    return AssetId.safeParse(id).success && this.#market.has(id) && !this.#switches.isHidden(id);
  }

  /** Sends each connection the latest quote of every subscribed asset that ticked since the last frame. */
  frame(): void {
    const now = this.#clock();
    this.#market.advance(now);
    const ticked = new Set(this.#market.tickedBetween(this.#lastFrame, now));
    this.#lastFrame = now;
    const chaos = this.#switches.chaos;

    const quotes = new Map<string, Quote>();
    const quoteFor = (id: string): Quote => {
      let quote = quotes.get(id);
      if (!quote) {
        quote = this.#market.quote(id, now);
        quotes.set(id, quote);
      }
      return quote;
    };

    for (const connection of this.#connections.values()) {
      if (connection.socket.bufferedAmount > MAX_BUFFERED_BYTES) {
        this.#log.warn('Closing a socket that stopped reading');
        connection.socket.terminate();
        continue;
      }
      if (!chaos) {
        connection.chaosDeadline = undefined;
      } else if (connection.chaosDeadline === undefined) {
        connection.chaosDeadline =
          now + this.#chaos.disconnectMs * this.#chaos.random.exponential();
      } else if (now >= connection.chaosDeadline) {
        connection.socket.terminate();
        // terminate() closes the socket asynchronously, so it still counts here.
        this.#log.info(`Chaos dropped a socket, ${this.#connections.size - 1} open`);
        continue;
      }

      const frame: Quote[] = [];
      for (const id of connection.subscriptions) {
        if (!ticked.has(id) || this.#switches.isHidden(id)) continue;
        const quote = quoteFor(id);
        if (quote.ts <= (connection.sent.get(id) ?? -1)) continue;
        connection.sent.set(id, quote.ts);
        frame.push(quote);
      }
      if (frame.length === 0) continue;
      if (chaos && this.#chaos.random.uniform() < this.#chaos.dropRate) {
        this.#log.debug('Chaos dropped a quote frame');
        continue;
      }
      this.#send(connection, { v: PROTOCOL_VERSION, type: 'quotes', quotes: frame });
    }
  }

  /** A heartbeat on every connection, with or without subscriptions. */
  heartbeat(): void {
    const message: ServerMessage = { v: PROTOCOL_VERSION, type: 'heartbeat', ts: this.#clock() };
    for (const connection of this.#connections.values()) this.#send(connection, message);
  }

  /** A protocol ping on every connection; one that didn't answer the last ping is closed. */
  ping(): void {
    for (const connection of this.#connections.values()) {
      if (!connection.alive) {
        this.#log.info('Closing a socket that stopped answering pings');
        connection.socket.terminate();
        continue;
      }
      connection.alive = false;
      connection.socket.ping();
    }
  }

  /** Closes every connection with a code, such as 1001 when the server exits. */
  closeAll(code: number, reason: string): void {
    for (const connection of this.#connections.values()) connection.socket.close(code, reason);
  }

  /** Drops every connection with no close frame, as a lost network would. Returns how many. */
  dropAll(): number {
    const sockets = [...this.#connections.keys()];
    for (const socket of sockets) socket.terminate();
    return sockets.length;
  }

  #error(
    connection: Connection,
    code: KnownSocketErrorCode,
    message: string,
    ids?: readonly string[],
  ): void {
    this.#send(connection, {
      v: PROTOCOL_VERSION,
      type: 'error',
      code,
      message,
      ...(ids ? { ids: [...ids] } : {}),
    });
  }

  #send(connection: Connection, message: ServerMessage): void {
    // A stalled hub keeps its sockets open but sends nothing, heartbeats included.
    if (this.#switches.stall || connection.socket.readyState !== OPEN) return;
    connection.socket.send(JSON.stringify(message));
  }
}

export type Timers = {
  readonly every: (milliseconds: number, task: () => void) => () => void;
};

/** Runs the hub's frames, heartbeats and pings. Returns a function that stops them. */
export function startHub(hub: StreamHub, { every }: Timers): () => void {
  const stops = [
    every(FRAME_INTERVAL_MS, () => hub.frame()),
    every(HEARTBEAT_INTERVAL_MS, () => hub.heartbeat()),
    every(PING_INTERVAL_MS, () => hub.ping()),
  ];
  return () => {
    for (const stop of stops) stop();
  };
}
