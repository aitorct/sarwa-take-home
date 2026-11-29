import { describe, expect, it } from 'vitest';

import {
  biggestMovesSnapshot,
  errorMessage,
  heartbeatMessage,
  quotesMessage,
  snapshotMessage,
  subscribeMessage,
  unsubscribeMessage,
} from './fixtures.ts';
import { ClientMessage, Envelope, MAX_IDS_PER_MESSAGE, ServerMessage } from './socket.ts';

describe('ClientMessage', () => {
  it('parses subscribe and unsubscribe', () => {
    expect(ClientMessage.parse(subscribeMessage)).toEqual(subscribeMessage);
    expect(ClientMessage.parse(unsubscribeMessage)).toEqual(unsubscribeMessage);
  });

  it('rejects another version, an unknown type, and no ids or too many', () => {
    expect(ClientMessage.safeParse({ ...subscribeMessage, v: 2 }).success).toBe(false);
    expect(ClientMessage.safeParse({ ...subscribeMessage, type: 'ping' }).success).toBe(false);
    expect(ClientMessage.safeParse({ ...subscribeMessage, ids: [] }).success).toBe(false);
    const tooMany = Array.from({ length: MAX_IDS_PER_MESSAGE + 1 }, (_, index) => `A${index}`);
    expect(ClientMessage.safeParse({ ...subscribeMessage, ids: tooMany }).success).toBe(false);
  });

  it('keeps a malformed id, which the server answers on its own', () => {
    const message = { ...subscribeMessage, ids: ['AAPL', 'brk.b'] };
    expect(ClientMessage.parse(message)).toEqual(message);
  });
});

describe('ServerMessage', () => {
  it('parses every message the server sends', () => {
    for (const message of [snapshotMessage, quotesMessage, heartbeatMessage, errorMessage]) {
      expect(ServerMessage.parse(message)).toEqual(message);
    }
  });

  it('accepts an empty snapshot, the answer to a subscribe with no known id', () => {
    expect(ServerMessage.safeParse({ ...snapshotMessage, quotes: [] }).success).toBe(true);
  });

  it('rejects an empty quotes frame, which the server never sends', () => {
    expect(ServerMessage.safeParse({ ...quotesMessage, quotes: [] }).success).toBe(false);
  });

  it('rejects another version and an unknown type', () => {
    expect(ServerMessage.safeParse({ ...heartbeatMessage, v: 2 }).success).toBe(false);
    expect(ServerMessage.safeParse({ ...heartbeatMessage, type: 'trade' }).success).toBe(false);
  });

  it('accepts error codes it doesn’t know, and drops fields it doesn’t know', () => {
    expect(ServerMessage.safeParse({ ...errorMessage, code: 'rate_limited' }).success).toBe(true);
    expect(ServerMessage.parse({ ...heartbeatMessage, region: 'eu' })).not.toHaveProperty('region');
  });
});

describe('Envelope', () => {
  it('reads the version and type of any message, so another version can be told apart', () => {
    expect(Envelope.parse({ v: 2, type: 'subscribe', symbols: ['AAPL'] })).toEqual({
      v: 2,
      type: 'subscribe',
    });
    expect(Envelope.safeParse({ type: 'subscribe' }).success).toBe(false);
    expect(Envelope.safeParse('subscribe').success).toBe(false);
  });
});

describe('the optional ranking topic', () => {
  it.each(['subscribe_biggest_moves', 'unsubscribe_biggest_moves'])(
    'requires a positive request ID for %s',
    (type) => {
      expect(ClientMessage.safeParse({ v: 1, type, requestId: 1 }).success).toBe(true);
      for (const requestId of [0, -1, 1.2, undefined])
        expect(ClientMessage.safeParse({ v: 1, type, requestId }).success).toBe(false);
    },
  );
  it('accepts a complete nullable pair, tagged snapshots and future topic names', () => {
    expect(ServerMessage.parse(biggestMovesSnapshot)).toEqual(biggestMovesSnapshot);
    expect(ServerMessage.safeParse({ ...biggestMovesSnapshot, fall: undefined }).success).toBe(
      false,
    );
    expect(ServerMessage.safeParse({ ...biggestMovesSnapshot, rise: 'bad symbol' }).success).toBe(
      false,
    );
    expect(ServerMessage.parse({ ...snapshotMessage, requestId: 4 })).toHaveProperty(
      'requestId',
      4,
    );
    expect(ServerMessage.parse({ ...heartbeatMessage, topics: ['future'] })).toHaveProperty(
      'topics',
      ['future'],
    );
  });
});
