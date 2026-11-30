import { HEARTBEAT_INTERVAL_MS, MAX_IDS_PER_MESSAGE, ServerMessage } from '@markets/contracts';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { WebSocket } from 'ws';

import { createLogger } from './log.ts';
import {
  FRAME_INTERVAL_MS,
  MAX_BUFFERED_BYTES,
  MAX_MESSAGE_BYTES,
  PING_INTERVAL_MS,
  startHub,
  StreamHub,
  type StreamSocket,
} from './stream.ts';
import { Switches } from './dev/switches.ts';
import { testApp, testChaos, testMarket, TEST_NOW } from './testing.ts';

let now = TEST_NOW;
const { app, hub } = testApp({ clock: () => now });

type Client = {
  readonly socket: WebSocket;
  /** Every message the server sent, each validated against contracts. */
  readonly messages: ServerMessage[];
  /** Resolves once the client has received `count` messages in all. */
  readonly received: (count: number) => Promise<ServerMessage[]>;
  readonly closed: Promise<number>;
};

const clients: WebSocket[] = [];

async function connect(): Promise<Client> {
  const messages: ServerMessage[] = [];
  const waiting: { count: number; resolve: () => void }[] = [];
  let socket!: WebSocket;
  let closed!: Promise<number>;
  // The collector attaches before the socket opens, so the heartbeat sent on connect isn't missed.
  await app.injectWS(
    '/stream',
    {},
    {
      onInit: (ws) => {
        socket = ws;
        closed = new Promise((resolve) => ws.on('close', (code) => resolve(code)));
        ws.on('message', (data) => {
          messages.push(ServerMessage.parse(JSON.parse(String(data))));
          for (const wait of waiting.filter((entry) => messages.length >= entry.count))
            wait.resolve();
        });
      },
    },
  );
  clients.push(socket);
  const received = (count: number) =>
    new Promise<ServerMessage[]>((resolve) => {
      if (messages.length >= count) resolve(messages);
      else waiting.push({ count, resolve: () => resolve(messages) });
    });
  return { socket, messages, received, closed };
}

function send(client: Client, message: unknown): void {
  client.socket.send(typeof message === 'string' ? message : JSON.stringify(message));
}

/** Moves the clock in frame steps, sending a frame at each. */
function frames(count: number): void {
  for (let frame = 0; frame < count; frame++) {
    now += FRAME_INTERVAL_MS;
    hub.frame();
  }
}

/** Lets in-flight messages arrive, without real time passing. */
const settle = () => new Promise((resolve) => setImmediate(resolve));

// The websocket plugin adds injectWS once it has loaded.
beforeAll(async () => {
  await app.ready();
});

afterEach(() => {
  for (const socket of clients.splice(0)) socket.terminate();
});

describe('connecting', () => {
  it('sends a heartbeat at once, then one at each beat with no subscriptions', async () => {
    const client = await connect();
    await client.received(1);
    expect(client.messages[0]).toEqual({
      v: 1,
      type: 'heartbeat',
      ts: now,
      topics: ['biggest_moves'],
    });
    hub.heartbeat();
    hub.heartbeat();
    const messages = await client.received(3);
    expect(messages.map((message) => message.type)).toEqual([
      'heartbeat',
      'heartbeat',
      'heartbeat',
    ]);
  });

  it('schedules frames every 100 ms, heartbeats every second and pings every 15 seconds', () => {
    const intervals: number[] = [];
    const stop = startHub(hub, {
      every: (milliseconds) => {
        intervals.push(milliseconds);
        return () => undefined;
      },
    });
    stop();
    expect(intervals).toEqual([FRAME_INTERVAL_MS, HEARTBEAT_INTERVAL_MS, PING_INTERVAL_MS]);
    expect(HEARTBEAT_INTERVAL_MS).toBeLessThanOrEqual(1000);
  });
});

describe('subscribing', () => {
  it('answers with a snapshot of the known ids', async () => {
    const client = await connect();
    send(client, { v: 1, type: 'subscribe', ids: ['AAPL', 'MSFT'] });
    const [, snapshot] = await client.received(2);
    expect(snapshot).toEqual({
      v: 1,
      type: 'snapshot',
      quotes: [testMarket().quote('AAPL', now), testMarket().quote('MSFT', now)],
    });
  });

  it('subscribes the known ids, deduplicated, and names unknown and malformed ones', async () => {
    const client = await connect();
    send(client, { v: 1, type: 'subscribe', ids: ['AAPL', 'ZZZZ', 'brk.b', 'AAPL'] });
    const [, snapshot, error] = await client.received(3);
    expect(snapshot?.type === 'snapshot' && snapshot.quotes.map((quote) => quote.id)).toEqual([
      'AAPL',
    ]);
    expect(error).toMatchObject({ type: 'error', code: 'unknown_asset', ids: ['ZZZZ', 'brk.b'] });
  });

  it('acknowledges a subscribe with no known id with an empty snapshot', async () => {
    const client = await connect();
    send(client, { v: 1, type: 'subscribe', ids: ['ZZZZ'] });
    const [, snapshot] = await client.received(3);
    expect(snapshot).toEqual({ v: 1, type: 'snapshot', quotes: [] });
  });
});

describe('quote frames', () => {
  it('carry only subscribed assets, at most one quote each, always newer, until unsubscribe', async () => {
    const client = await connect();
    send(client, { v: 1, type: 'subscribe', ids: ['AAPL', 'PFE'] });
    await client.received(2);

    frames(50);
    await settle();
    const quoteFrames = client.messages.filter((message) => message.type === 'quotes');
    expect(quoteFrames.length).toBeGreaterThan(10);
    const lastSent = new Map<string, number>();
    for (const frame of quoteFrames) {
      const ids = frame.quotes.map((quote) => quote.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const quote of frame.quotes) {
        expect(['AAPL', 'PFE']).toContain(quote.id);
        expect(quote.ts).toBeGreaterThan(lastSent.get(quote.id) ?? 0);
        lastSent.set(quote.id, quote.ts);
      }
    }
    // The latest quote sent is the market's quote at that moment.
    expect(lastSent.get('AAPL')).toBe(testMarket().quote('AAPL', now).ts);

    send(client, { v: 1, type: 'unsubscribe', ids: ['AAPL', 'NKE'] });
    await settle();
    const before = client.messages.length;
    frames(50);
    await settle();
    const after = client.messages.slice(before).filter((message) => message.type === 'quotes');
    expect(after.length).toBeGreaterThan(0);
    for (const frame of after) expect(frame.quotes.map((quote) => quote.id)).toEqual(['PFE']);
  });

  it('send nothing to a connection with no subscriptions', async () => {
    const client = await connect();
    await client.received(1);
    frames(20);
    await settle();
    expect(client.messages.map((message) => message.type)).toEqual(['heartbeat']);
  });
});

describe('messages the server can’t use', () => {
  it.each([
    ['a binary frame', Buffer.from('{"v":1}'), 'invalid_message'],
    ['text that isn’t JSON', 'subscribe AAPL', 'invalid_message'],
    ['JSON that isn’t a message', { hello: 'world' }, 'invalid_message'],
    ['a subscribe with no ids', { v: 1, type: 'subscribe', ids: [] }, 'invalid_message'],
    ['an unknown type', { v: 1, type: 'ping' }, 'invalid_message'],
    ['another version', { v: 2, type: 'subscribe', ids: ['AAPL'] }, 'unsupported_version'],
  ])('answers %s with an error and keeps streaming', async (_name, message, code) => {
    const client = await connect();
    await client.received(1);
    if (Buffer.isBuffer(message)) client.socket.send(message, { binary: true });
    else send(client, message);
    const [, error] = await client.received(2);
    expect(error).toMatchObject({ type: 'error', code });

    send(client, { v: 1, type: 'subscribe', ids: ['AAPL'] });
    const [, , snapshot] = await client.received(3);
    expect(snapshot?.type).toBe('snapshot');
  });

  it('closes the connection with code 1009 for a message over 64 KB', async () => {
    const client = await connect();
    send(client, 'x'.repeat(MAX_MESSAGE_BYTES + 1));
    expect(await client.closed).toBe(1009);
  });
});

describe('closing', () => {
  it('closes every connection with the code it’s given', async () => {
    const client = await connect();
    await client.received(1);
    hub.closeAll(1001, 'The server is shutting down');
    expect(await client.closed).toBe(1001);
  });
});

/** A socket the hub can hold, recording what happens to it. */
function fakeSocket(bufferedAmount = 0) {
  const listeners = new Map<string, (...args: unknown[]) => void>();
  const socket = {
    readyState: 1,
    bufferedAmount,
    sent: [] as string[],
    pings: 0,
    terminated: false,
    send(data: string) {
      socket.sent.push(data);
    },
    close(code?: number) {
      socket.readyState = 3;
      listeners.get('close')?.(code);
    },
    terminate() {
      socket.terminated = true;
      listeners.get('close')?.(1006);
    },
    ping() {
      socket.pings++;
    },
    on(event: string, listener: (...args: unknown[]) => void) {
      listeners.set(event, listener);
    },
    emit(event: string, ...args: unknown[]) {
      listeners.get(event)?.(...args);
    },
  };
  return socket;
}

describe('connections that stop answering', () => {
  const quiet = createLogger('silent');

  it('closes a connection whose unsent data passes 1 MB', () => {
    let clock = TEST_NOW;
    const local = new StreamHub({
      market: testMarket(),
      clock: () => clock,
      log: quiet,
      switches: new Switches(),
      chaos: testChaos(),
    });
    const slow = fakeSocket(MAX_BUFFERED_BYTES + 1);
    local.attach(slow as unknown as StreamSocket);
    slow.emit(
      'message',
      Buffer.from(JSON.stringify({ v: 1, type: 'subscribe', ids: ['AAPL'] })),
      false,
    );
    clock += 5000;
    local.frame();
    expect(slow.terminated).toBe(true);
    expect(local.size).toBe(0);
  });

  it('closes a connection that doesn’t answer a ping by the next one, and keeps one that does', () => {
    const local = new StreamHub({
      market: testMarket(),
      clock: () => TEST_NOW,
      log: quiet,
      switches: new Switches(),
      chaos: testChaos(),
    });
    const answering = fakeSocket();
    const silent = fakeSocket();
    local.attach(answering as unknown as StreamSocket);
    local.attach(silent as unknown as StreamSocket);
    local.ping();
    answering.emit('pong');
    local.ping();
    expect(answering.terminated).toBe(false);
    expect(silent.terminated).toBe(true);
    expect(answering.pings).toBe(2);
  });
});

describe('market-wide ranking', () => {
  function setupRanking() {
    const switches = new Switches();
    let time = TEST_NOW;
    const local = new StreamHub({
      market: testMarket(),
      clock: () => time,
      log: createLogger('silent'),
      switches,
      chaos: testChaos(),
    });
    const connect = () => {
      const socket = fakeSocket();
      local.attach(socket as unknown as StreamSocket);
      return {
        socket,
        send: (message: object) =>
          socket.emit('message', JSON.stringify({ v: 1, ...message }), false),
        read: () => socket.sent.splice(0).map((data) => ServerMessage.parse(JSON.parse(data))),
      };
    };
    return {
      connect,
      switches,
      advanceClock: (ms: number) => {
        time += ms;
      },
      frame: (ms = 100) => {
        time += ms;
        local.frame();
      },
    };
  }
  it('shares leaders independently of quote demand and recovers a stalled replacement', () => {
    const { connect, switches, frame } = setupRanking();
    const one = connect(),
      two = connect();
    one.send({ type: 'subscribe_biggest_moves', requestId: 1 });
    const first = one.read().find((m) => m.type === 'biggest_moves')!;
    expect(first.kind).toBe('snapshot');
    two.send({ type: 'subscribe_biggest_moves', requestId: 2 });
    expect(two.read().at(-1)).toMatchObject({ requestId: 2, rise: first.rise, fall: first.fall });
    switches.replace({ ...switches.values, stall: true, hide: ['*'] });
    frame();
    expect(one.read()).toEqual([]);
    two.send({ type: 'unsubscribe_biggest_moves', requestId: 2 });
    switches.replace({ ...switches.values, stall: false });
    frame();
    expect(one.read()).toEqual([
      { v: 1, type: 'biggest_moves', kind: 'snapshot', requestId: 1, rise: null, fall: null },
    ]);
    expect(two.read()).toEqual([]);
    frame();
    expect(one.read()).toEqual([]);
  });
  it('promotes an unsubscribed stock and sends its quote only when the tile requests it', () => {
    const { connect, switches, frame } = setupRanking();
    const viewer = connect();
    viewer.read();
    viewer.send({ type: 'subscribe_biggest_moves', requestId: 1 });
    const first = viewer.read().find((message) => message.type === 'biggest_moves')!;
    expect(first.rise).toEqual(expect.any(String));
    switches.replace({ ...switches.values, hide: [first.rise!] });
    frame();
    const messages = viewer.read();
    expect(messages).toEqual([
      expect.objectContaining({ type: 'biggest_moves', kind: 'update', rise: expect.any(String) }),
    ]);
    const next = messages.find((message) => message.type === 'biggest_moves')!;
    expect(next.rise).not.toBe(first.rise);
    viewer.send({ type: 'subscribe', ids: [next.rise], requestId: 2 });
    expect(viewer.read()).toEqual([
      expect.objectContaining({
        type: 'snapshot',
        requestId: 2,
        quotes: [expect.objectContaining({ id: next.rise })],
      }),
    ]);
  });
  it('coalesces a suppressed first pair and acknowledges only the latest still-held quote request', () => {
    const { connect, switches, frame } = setupRanking();
    const viewer = connect();
    viewer.read();
    switches.replace({ ...switches.values, stall: true });
    viewer.send({ type: 'subscribe_biggest_moves', requestId: 1 });
    viewer.send({ type: 'subscribe', ids: ['AAPL', 'MSFT'], requestId: 2 });
    viewer.send({ type: 'unsubscribe', ids: ['MSFT'] });
    viewer.send({ type: 'subscribe', ids: ['AAPL'], requestId: 3 });
    viewer.send({ type: 'subscribe_biggest_moves', requestId: 4 });
    viewer.send({ type: 'unsubscribe_biggest_moves', requestId: 1 });
    expect(viewer.read()).toEqual([]);
    switches.replace({ ...switches.values, stall: false });
    frame(1);
    const [quotes, ranking] = viewer.read();
    expect(quotes).toMatchObject({ type: 'snapshot', requestId: 3, quotes: [{ id: 'AAPL' }] });
    expect(ranking).toMatchObject({ type: 'biggest_moves', kind: 'snapshot', requestId: 4 });
  });
  it('reports a stock hidden while a quote acknowledgement was stalled', () => {
    const { connect, frame, switches } = setupRanking();
    const viewer = connect();
    viewer.read();
    switches.replace({ ...switches.values, stall: true });
    viewer.send({ type: 'subscribe', ids: ['AAPL'], requestId: 9 });
    switches.replace({ ...switches.values, stall: false, hide: ['AAPL'] });
    frame();
    expect(viewer.read()).toEqual([
      { v: 1, type: 'snapshot', quotes: [], requestId: 9 },
      expect.objectContaining({ type: 'error', code: 'unknown_asset', ids: ['AAPL'] }),
    ]);
    frame();
    expect(viewer.read()).toEqual([]);
  });
  it('delivers the new reference even when the last trade is the same', () => {
    const { connect, frame } = setupRanking();
    const viewer = connect();
    const nextBar = 300_000 - (TEST_NOW % 300_000);
    frame(nextBar - 1);
    viewer.send({ type: 'subscribe', ids: ['AAPL'], requestId: 1 });
    const before = viewer.read().find((m) => m.type === 'snapshot')!.quotes[0]!;
    frame(1);
    const update = viewer.read().find((m) => m.type === 'snapshot')!;
    expect(update.requestId).toBeUndefined();
    expect(update.quotes[0]).toMatchObject({
      id: 'AAPL',
      ts: before.ts,
      reference24hTs: before.reference24hTs + 300_000,
    });
  });

  it('sends the new quote reference before a topic opened between the boundary and next frame', () => {
    const { connect, frame, advanceClock } = setupRanking();
    const viewer = connect();
    frame(300_000 - (TEST_NOW % 300_000) - 1);
    viewer.send({ type: 'subscribe', ids: ['TSLA'], requestId: 7 });
    const before = viewer.read().find((m) => m.type === 'snapshot')!.quotes[0]!;
    advanceClock(1);
    viewer.send({ type: 'subscribe_biggest_moves', requestId: 8 });
    expect(viewer.read()).toMatchObject([
      {
        type: 'snapshot',
        quotes: [{ id: 'TSLA', ts: before.ts, reference24hTs: before.reference24hTs + 300_000 }],
      },
      { type: 'biggest_moves', kind: 'snapshot', requestId: 8 },
    ]);
  });

  it('limits deferred unknown IDs to one protocol batch during a stall', () => {
    const { connect, switches } = setupRanking();
    const viewer = connect();
    switches.replace({ ...switches.values, stall: true });
    const close = vi.spyOn(viewer.socket, 'close');
    const ids = Array.from({ length: MAX_IDS_PER_MESSAGE }, (_, i) => 'MISSING-' + i);
    viewer.send({ type: 'subscribe', ids });
    viewer.send({ type: 'subscribe', ids: ['AAPL'] });
    expect(close).not.toHaveBeenCalled();
    viewer.send({ type: 'subscribe', ids: ['UNKNOWN'] });
    expect(close).toHaveBeenCalledWith(1008, expect.any(String));
  });
});
