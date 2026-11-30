import type { Quote } from '@markets/contracts';
import * as fixtures from '@markets/contracts/fixtures';

import type { Logger } from '@/core/logging/logger';

import {
  DEAD_AFTER_MS,
  MarketStream,
  READY_TIMEOUT_MS,
  retryDelay,
  STABLE_AFTER_MS,
  SUBSCRIPTION_WINDOW_MS,
} from '../MarketStream';
import { QuoteStore } from '../QuoteStore';
import { createFakeSockets, FakeAppState, seededRandom } from '../testing';

const URL = 'ws://localhost:4000/stream';

function setup({ android = false, held = [] as string[], offset = { ms: 0 } } = {}) {
  const store = new QuoteStore();
  const release = held.length > 0 ? store.hold(held) : undefined;
  const sockets = createFakeSockets({ ignoreCloseWhileConnecting: android });
  const appState = new FakeAppState();
  const log: jest.Mocked<Logger> = {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };
  const stream = new MarketStream({
    url: URL,
    store,
    createSocket: sockets.create,
    appState,
    random: seededRandom(7),
    now: () => Date.now() + offset.ms,
    log,
  });
  return { store, release, sockets, appState, log, stream };
}

function quote(overrides: Partial<Quote> = {}): Quote {
  return { ...fixtures.quote, ts: Date.now(), ...overrides };
}
const heartbeat = () => ({ v: 1, type: 'heartbeat', ts: Date.now() });
const snapshot = (quotes: Quote[]) => ({ v: 1, type: 'snapshot', quotes });
const frame = (quotes: Quote[]) => ({ v: 1, type: 'quotes', quotes });

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(fixtures.FIXTURE_NOW);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('MarketStream', () => {
  describe('becoming ready', () => {
    it('is live on the first heartbeat when nothing is held', () => {
      const { stream, sockets } = setup();
      stream.start();
      expect(stream.getStatus()).toMatchObject({ state: 'connecting', everLive: false });
      expect(sockets.latest().url).toBe(URL);
      sockets.latest().open();
      expect(sockets.latest().sent).toEqual([]);
      sockets.latest().receive(heartbeat());
      expect(stream.getStatus()).toMatchObject({
        state: 'live',
        everLive: true,
        downSince: undefined,
      });
    });

    it('waits for the snapshot when ids are held, and applies it before going live', () => {
      const { stream, sockets, store } = setup({ held: ['AAPL'] });
      const seen: (string | undefined)[] = [];
      stream.subscribeStatus(() => seen.push(store.getHeadline('AAPL')?.price));
      stream.start();
      const socket = sockets.latest();
      socket.open();
      expect(socket.sent).toEqual([
        { v: 1, type: 'subscribe', requestId: expect.any(Number), ids: ['AAPL'] },
      ]);
      socket.receive(heartbeat());
      expect(stream.getStatus().state).toBe('connecting');
      socket.receive(snapshot([quote()]));
      expect(stream.getStatus().state).toBe('live');
      // The status listener already sees the snapshot's price when the stream goes live.
      expect(seen.at(-1)).toBe('189.23');
    });

    it('is live on the first quotes frame, as after a stall whose snapshot was dropped', () => {
      const { stream, sockets } = setup({ held: ['AAPL'] });
      stream.start();
      sockets.latest().open();
      sockets.latest().receive(heartbeat());
      sockets.latest().receive(frame([quote({ price: '189.30' })]));
      expect(stream.getStatus().state).toBe('live');
    });

    it('drops a socket that sends heartbeats but no snapshot within 5 seconds', () => {
      const { stream, sockets } = setup({ held: ['AAPL'] });
      stream.start();
      const first = sockets.latest();
      first.open();
      for (let second = 0; second < 5; second += 1) {
        first.receive(heartbeat());
        jest.advanceTimersByTime(999);
      }
      expect(stream.getStatus().state).toBe('connecting');
      jest.advanceTimersByTime(READY_TIMEOUT_MS - 5 * 999);
      expect(stream.getStatus().state).toBe('waiting');
      expect(first.closeCalls).toEqual([1000]);

      jest.advanceTimersByTime(250);
      const second = sockets.latest();
      expect(second).not.toBe(first);
      second.open();
      second.receive(heartbeat());
      second.receive(snapshot([quote()]));
      expect(stream.getStatus().state).toBe('live');
    });

    it('starts paused when the app launches in the background', () => {
      const { stream, sockets, appState } = setup();
      appState.currentState = 'background';
      stream.start();
      expect(stream.getStatus().state).toBe('paused');
      expect(sockets.sockets).toHaveLength(0);
      appState.set('active');
      expect(sockets.sockets).toHaveLength(1);
    });
  });

  describe('subscriptions', () => {
    it('resubscribes every held id after a reconnect, split at 100', () => {
      const ids = Array.from({ length: 150 }, (_, index) => `A${index}`);
      const { stream, sockets } = setup({ held: ids });
      stream.start();
      sockets.latest().open();
      sockets.latest().receive(snapshot([]));
      sockets.latest().drop(1006);
      jest.advanceTimersByTime(250);
      const socket = sockets.latest();
      socket.open();
      expect(
        socket.sent.flatMap((message) => ('ids' in message ? [message.ids.length] : [])),
      ).toEqual([100, 50]);
      expect(
        socket.sent.flatMap((message) => ('ids' in message ? message.ids : [])).sort(),
      ).toEqual([...ids].sort());
    });

    it('sends changes at the end of a fixed window from the first change', () => {
      const { stream, sockets, store } = setup();
      stream.start();
      const socket = sockets.latest();
      socket.open();
      socket.receive(heartbeat());

      const releaseAapl = store.hold(['AAPL']);
      jest.advanceTimersByTime(100);
      store.hold(['MSFT']);
      jest.advanceTimersByTime(SUBSCRIPTION_WINDOW_MS - 101);
      expect(socket.sent).toEqual([]);
      jest.advanceTimersByTime(1);
      expect(socket.sent).toEqual([
        { v: 1, type: 'subscribe', requestId: expect.any(Number), ids: ['AAPL', 'MSFT'] },
      ]);

      releaseAapl();
      jest.advanceTimersByTime(SUBSCRIPTION_WINDOW_MS);
      expect(socket.sent.at(-1)).toEqual({ v: 1, type: 'unsubscribe', ids: ['AAPL'] });
    });

    it('sends nothing when a hold and its release fall in one window', () => {
      const { stream, sockets, store } = setup();
      stream.start();
      sockets.latest().open();
      sockets.latest().receive(heartbeat());
      const release = store.hold(['AAPL']);
      jest.advanceTimersByTime(50);
      release();
      jest.advanceTimersByTime(SUBSCRIPTION_WINDOW_MS);
      expect(sockets.latest().sent).toEqual([]);
    });

    it('reports each refusal of unknown ids to its listeners, and no other error', () => {
      const { stream, sockets } = setup({ held: ['AAPL', 'ZZZZ'] });
      const refused: (readonly string[])[] = [];
      const stop = stream.onRefused((ids) => refused.push(ids));
      stream.start();
      const socket = sockets.latest();
      socket.open();
      socket.receive({ v: 1, type: 'error', code: 'invalid_message', message: 'Bad' });
      socket.receive({
        v: 1,
        type: 'error',
        code: 'unknown_asset',
        message: 'Unknown asset',
        ids: ['ZZZZ'],
      });
      expect(refused).toEqual([['ZZZZ']]);

      stop();
      socket.receive({
        v: 1,
        type: 'error',
        code: 'unknown_asset',
        message: 'Unknown asset',
        ids: ['YYYY'],
      });
      expect(refused).toEqual([['ZZZZ']]);
    });

    it('never resends an id the server refused on the same connection', () => {
      const { stream, sockets, store, log } = setup({ held: ['AAPL', 'ZZZZ'] });
      stream.start();
      const socket = sockets.latest();
      socket.open();
      socket.receive(snapshot([quote()]));
      socket.receive({
        v: 1,
        type: 'error',
        code: 'unknown_asset',
        message: 'Unknown asset',
        ids: ['ZZZZ'],
      });
      expect(log.info).toHaveBeenCalledWith(expect.stringContaining('ZZZZ'));
      expect(log.warn).not.toHaveBeenCalled();

      store.hold(['MSFT']);
      jest.advanceTimersByTime(SUBSCRIPTION_WINDOW_MS);
      expect(socket.sent.at(-1)).toEqual({
        v: 1,
        type: 'subscribe',
        requestId: expect.any(Number),
        ids: ['MSFT'],
      });
      expect(
        socket.sent
          .flatMap((message) => ('ids' in message ? message.ids : []))
          .filter((id) => id === 'ZZZZ'),
      ).toHaveLength(1);
    });
  });

  describe('timeouts', () => {
    it('drops a live socket after 2.5 seconds without a frame', () => {
      const { stream, sockets } = setup();
      stream.start();
      const socket = sockets.latest();
      socket.open();
      socket.receive(heartbeat());
      for (let second = 0; second < 10; second += 1) {
        jest.advanceTimersByTime(1000);
        socket.receive(heartbeat());
      }
      expect(stream.getStatus().state).toBe('live');
      jest.advanceTimersByTime(DEAD_AFTER_MS - 1);
      expect(stream.getStatus().state).toBe('live');
      jest.advanceTimersByTime(1);
      expect(stream.getStatus()).toMatchObject({
        state: 'waiting',
        downSince: Date.now() - DEAD_AFTER_MS,
      });
      expect(socket.closeCalls).toEqual([1000]);
    });

    it('gives a check that ran late one more interval, for frames queued behind a stall', () => {
      const offset = { ms: 0 };
      const { stream, sockets } = setup({ offset });
      stream.start();
      const socket = sockets.latest();
      socket.open();
      socket.receive(heartbeat());
      // The JavaScript thread stalled: the clock moved on, but no timer ran.
      offset.ms = 5000;
      jest.advanceTimersByTime(DEAD_AFTER_MS);
      expect(stream.getStatus().state).toBe('live');
      socket.receive(heartbeat());
      jest.advanceTimersByTime(DEAD_AFTER_MS - 1);
      expect(stream.getStatus().state).toBe('live');

      offset.ms = 20_000;
      jest.advanceTimersByTime(1);
      expect(stream.getStatus().state).toBe('live');
      jest.advanceTimersByTime(DEAD_AFTER_MS);
      expect(stream.getStatus().state).toBe('waiting');
    });
  });

  describe('closing', () => {
    it('closes a socket abandoned while connecting once it opens, as on Android', () => {
      const { stream, sockets } = setup({ android: true });
      stream.start();
      const abandoned = sockets.latest();
      jest.advanceTimersByTime(READY_TIMEOUT_MS);
      expect(abandoned.closeCalls).toEqual([1000]);
      expect(abandoned.isClosed).toBe(false);

      jest.advanceTimersByTime(250);
      const current = sockets.latest();
      current.open();
      current.receive(heartbeat());
      abandoned.open();
      expect(abandoned.closeCalls).toEqual([1000, 1000]);
      expect(sockets.open()).toEqual([current]);
      expect(stream.getStatus().state).toBe('live');
    });

    it('closes a connecting socket at once where the platform allows it', () => {
      const { stream, sockets } = setup();
      stream.start();
      const first = sockets.latest();
      jest.advanceTimersByTime(READY_TIMEOUT_MS);
      expect(first.isClosed).toBe(true);
      expect(stream.getStatus().state).toBe('waiting');
    });

    it.each([1006, 1001])('retries after the server closes with %i', (code) => {
      const { stream, sockets } = setup();
      stream.start();
      sockets.latest().open();
      sockets.latest().receive(heartbeat());
      sockets.latest().drop(code);
      expect(stream.getStatus()).toMatchObject({ state: 'waiting', attempt: 1 });
      jest.advanceTimersByTime(250);
      expect(sockets.sockets).toHaveLength(2);
    });

    it('ignores every event from a socket that is no longer current', () => {
      const { stream, sockets, store } = setup({ held: ['AAPL'] });
      stream.start();
      const old = sockets.latest();
      old.open();
      old.receive(snapshot([quote()]));
      old.drop();
      jest.advanceTimersByTime(250);
      const current = sockets.latest();
      current.open();
      current.receive(snapshot([quote({ price: '190.00' })]));

      old.receive(frame([quote({ price: '1.00', ts: Date.now() + 1 })]));
      old.drop();
      expect(store.getHeadline('AAPL')?.price).toBe('190.00');
      expect(stream.getStatus().state).toBe('live');
    });
  });

  describe('backoff', () => {
    it('keeps each delay within its bounds, capped at 5 seconds', () => {
      expect(retryDelay(0, 0)).toBe(0);
      expect(retryDelay(0, 0.999)).toBeLessThan(250);
      const bounds = [
        [250, 500],
        [500, 1000],
        [1000, 2000],
        [2000, 4000],
        [2500, 5000],
        [2500, 5000],
      ];
      bounds.forEach(([low, high], index) => {
        expect(retryDelay(index + 1, 0)).toBe(low);
        expect(retryDelay(index + 1, 0.999)).toBeLessThan(high!);
      });
    });

    it('waits out each delay between attempts, and counts them', () => {
      const { stream, sockets } = setup();
      stream.start();
      const gaps: number[] = [];
      for (let attempt = 0; attempt < 8; attempt += 1) {
        sockets.latest().drop();
        const droppedAt = Date.now();
        const count = sockets.sockets.length;
        while (sockets.sockets.length === count) jest.advanceTimersByTime(1);
        gaps.push(Date.now() - droppedAt);
      }
      gaps.forEach((gap, attempt) => {
        const random =
          (gap - retryDelay(attempt, 0)) / (retryDelay(attempt, 0.999999) - retryDelay(attempt, 0));
        expect(random).toBeGreaterThanOrEqual(0);
        expect(random).toBeLessThan(1.01);
      });
      expect(Math.max(...gaps)).toBeLessThanOrEqual(5000);
      expect(stream.getStatus().attempt).toBe(8);
    });

    it('resets the count after 5 seconds live, and not before', () => {
      const { stream, sockets } = setup();
      stream.start();
      for (let attempt = 0; attempt < 3; attempt += 1) {
        sockets.latest().drop();
        jest.advanceTimersByTime(5000);
      }
      sockets.latest().open();
      sockets.latest().receive(heartbeat());
      for (let second = 0; second < STABLE_AFTER_MS / 1000 - 1; second += 1) {
        jest.advanceTimersByTime(1000);
        sockets.latest().receive(heartbeat());
      }
      expect(stream.getStatus()).toMatchObject({ state: 'live', attempt: 3 });
      sockets.latest().drop();
      expect(stream.getStatus().attempt).toBe(4);

      jest.advanceTimersByTime(5000);
      sockets.latest().open();
      sockets.latest().receive(heartbeat());
      for (let second = 0; second < 5; second += 1) {
        jest.advanceTimersByTime(1000);
        sockets.latest().receive(heartbeat());
      }
      expect(stream.getStatus().attempt).toBe(0);
    });

    it('connects at once on reconnectNow while waiting, and does nothing otherwise', () => {
      const { stream, sockets } = setup();
      stream.start();
      stream.reconnectNow();
      expect(sockets.sockets).toHaveLength(1);
      for (let attempt = 0; attempt < 4; attempt += 1) {
        sockets.latest().drop();
        jest.advanceTimersByTime(5000);
      }
      sockets.latest().drop();
      expect(stream.getStatus()).toMatchObject({ state: 'waiting', attempt: 5 });
      stream.reconnectNow();
      expect(sockets.sockets).toHaveLength(6);
      expect(stream.getStatus()).toMatchObject({ state: 'connecting', attempt: 0 });
      sockets.latest().open();
      sockets.latest().receive(heartbeat());
      stream.reconnectNow();
      expect(sockets.sockets).toHaveLength(6);
    });
  });

  describe('the app’s state', () => {
    it('closes in the background, stays closed, and connects on return', () => {
      const { stream, sockets, appState } = setup();
      stream.start();
      const socket = sockets.latest();
      socket.open();
      socket.receive(heartbeat());

      appState.set('inactive');
      expect(socket.isOpen).toBe(true);

      appState.set('background');
      expect(socket.closeCalls).toEqual([1000]);
      expect(stream.getStatus().state).toBe('paused');
      jest.advanceTimersByTime(60_000);
      expect(sockets.sockets).toHaveLength(1);

      appState.set('active');
      expect(sockets.sockets).toHaveLength(2);
      expect(stream.getStatus()).toMatchObject({ state: 'connecting', downSince: Date.now() });
    });

    it('stops, then starts again', () => {
      const { stream, sockets } = setup();
      stream.start();
      sockets.latest().open();
      sockets.latest().receive(heartbeat());
      stream.stop();
      expect(stream.getStatus().state).toBe('idle');
      expect(sockets.latest().isClosed).toBe(true);
      jest.advanceTimersByTime(60_000);
      expect(sockets.sockets).toHaveLength(1);
      stream.start();
      expect(sockets.sockets).toHaveLength(2);
      expect(stream.getStatus()).toMatchObject({ state: 'connecting', everLive: true });
    });
  });

  describe('validation', () => {
    it.each([
      ['a frame that isn’t JSON', '{nope'],
      ['an invalid message', { v: 1, type: 'heartbeat', ts: -1 }],
      ['a message from another version', { v: 2, type: 'heartbeat', ts: 1 }],
      ['a message with no envelope', { hello: 'world' }],
    ])('drops %s, logs it, and counts it as alive', (_name, message) => {
      const { stream, sockets, log } = setup();
      stream.start();
      const socket = sockets.latest();
      socket.open();
      socket.receive(heartbeat());
      for (let second = 0; second < 5; second += 1) {
        jest.advanceTimersByTime(1000);
        socket.receive(message);
      }
      expect(log.warn).toHaveBeenCalled();
      expect(stream.getStatus().state).toBe('live');
    });

    it('drops a binary frame and a message of unknown type', () => {
      const { stream, sockets, log } = setup();
      stream.start();
      const socket = sockets.latest();
      socket.open();
      socket.onmessage?.({ data: new ArrayBuffer(4) });
      socket.receive({ v: 1, type: 'news', items: [] });
      socket.receive(heartbeat());
      expect(log.warn).toHaveBeenCalledTimes(1);
      expect(log.debug).toHaveBeenCalledWith(
        expect.stringContaining('news'),
        undefined,
        expect.anything(),
      );
      expect(stream.getStatus().state).toBe('live');
    });

    it('applies the valid quotes of a frame with one bad quote', () => {
      const { stream, sockets, store, log } = setup({ held: ['AAPL', 'MSFT'] });
      stream.start();
      const socket = sockets.latest();
      socket.open();
      socket.receive(
        snapshot([quote(), { ...quote({ id: 'MSFT' }), price: '1,000.00' } as unknown as Quote]),
      );
      expect(store.getHeadline('AAPL')?.price).toBe('189.23');
      expect(store.getHeadline('MSFT')).toBeUndefined();
      expect(log.warn).toHaveBeenCalledWith(
        expect.stringContaining('1 invalid quotes'),
        undefined,
        {
          key: 'salvaged',
        },
      );
      expect(stream.getStatus().state).toBe('live');
    });

    it('stays connecting on a frame whose every quote is invalid', () => {
      const { stream, sockets, store } = setup({ held: ['AAPL'] });
      stream.start();
      const socket = sockets.latest();
      socket.open();
      socket.receive(snapshot([{ ...quote(), price: '1,000.00' } as unknown as Quote]));
      expect(store.getHeadline('AAPL')).toBeUndefined();
      expect(stream.getStatus().state).toBe('connecting');
    });

    it('logs a server error other than an unknown asset as a warning', () => {
      const { stream, sockets, log } = setup();
      stream.start();
      sockets.latest().open();
      sockets.latest().receive({ v: 1, type: 'error', code: 'invalid_message', message: 'Bad' });
      expect(log.warn).toHaveBeenCalledWith(expect.stringContaining('invalid_message'), undefined, {
        key: 'error:invalid_message',
      });
    });
  });
});

describe('correlated subscriptions', () => {
  it('keeps a handoff fresh and waits for the new request after a real unsubscribe', () => {
    const { store, stream, sockets, release } = setup({ held: ['AAPL'] });
    stream.start();
    const socket = sockets.latest();
    socket.open();
    const caps = { ...heartbeat(), topics: ['biggest_moves'] };
    socket.receive(caps);
    const ack = (requestId: number) => ({ ...snapshot([quote()]), requestId });
    expect(stream.isQuotePending('AAPL')).toBe(true);
    socket.receive(ack(1));
    expect(stream.isQuotePending('AAPL')).toBe(false);
    release!();
    const tile = store.hold(['AAPL']);
    jest.advanceTimersByTime(250);
    expect(socket.sent).toHaveLength(1);
    expect(stream.isQuotePending('AAPL')).toBe(false);
    tile();
    jest.advanceTimersByTime(250);
    store.hold(['AAPL']);
    jest.advanceTimersByTime(250);
    socket.receive(frame([quote()]));
    socket.receive(snapshot([quote()]));
    socket.receive(ack(1));
    store.apply([quote()], 'rest');
    expect(stream.isQuotePending('AAPL')).toBe(true);
    socket.receive(ack(2));
    expect(stream.isQuotePending('AAPL')).toBe(false);
    socket.drop();
    stream.reconnectNow();
    const next = sockets.latest();
    next.open();
    next.receive(caps);
    socket.receive(ack(3));
    expect(stream.isQuotePending('AAPL')).toBe(true);
    next.receive(ack(3));
    expect(stream.isQuotePending('AAPL')).toBe(false);
    stream.stop();
  });
  it('ignores a replaced ranking and restores only current interest after reconnect', () => {
    const { stream, sockets } = setup();
    const leave = stream.holdRanking();
    stream.start();
    const socket = sockets.latest();
    socket.open();
    const caps = { ...heartbeat(), topics: ['biggest_moves'] };
    socket.receive(caps);
    const pair = (requestId: number, rise: string) => ({
      v: 1,
      type: 'biggest_moves',
      kind: 'snapshot',
      requestId,
      rise,
      fall: null,
    });
    leave();
    socket.receive(pair(1, 'AAPL'));
    const coalesced = stream.holdRanking();
    jest.advanceTimersByTime(250);
    expect(stream.getRanking()?.rise?.id).toBe('AAPL');
    expect(socket.sent).toHaveLength(1);
    coalesced();
    jest.advanceTimersByTime(250);
    const leaveAgain = stream.holdRanking();
    jest.advanceTimersByTime(250);
    socket.receive(pair(1, 'TSLA'));
    expect(stream.getRanking()?.rise?.id).toBe('AAPL');
    socket.receive(pair(2, 'MSFT'));
    expect(stream.getRanking()?.rise?.id).toBe('MSFT');
    leaveAgain();
    socket.drop();
    stream.reconnectNow();
    const next = sockets.latest();
    next.open();
    next.receive(caps);
    expect(next.sent).toEqual([]);
    next.receive(heartbeat());
    expect(stream.getRanking()).toBeNull();
    stream.stop();
  });
});
