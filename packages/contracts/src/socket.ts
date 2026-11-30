import { z } from 'zod';

import { AssetId } from './asset.ts';
import { Quote, Timestamp } from './quote.ts';

/** The protocol version every socket message carries. A breaking change bumps it. */
export const PROTOCOL_VERSION = 1;

/**
 * How often the server sends a heartbeat on every connection, with or without subscriptions.
 * The client's dead-connection timeout is set from the same number.
 */
export const HEARTBEAT_INTERVAL_MS = 1000;

/** The most ids one `subscribe` or `unsubscribe` may carry. */
export const MAX_IDS_PER_MESSAGE = 100;

/** Error codes the socket answers with; a client treats an unknown code as a generic error. */
export const SOCKET_ERROR_CODES = [
  'invalid_message',
  'unsupported_version',
  'unknown_asset',
] as const;
export type KnownSocketErrorCode = (typeof SOCKET_ERROR_CODES)[number];

const Version = z.literal(PROTOCOL_VERSION);

/**
 * The part every message shares, read before the full message, so another version can be told
 * apart from a malformed message.
 */
export const Envelope = z.object({ v: z.int(), type: z.string() });
export type Envelope = z.infer<typeof Envelope>;

// The server checks ids one by one, so a malformed id costs only itself, never the whole message.
const Ids = z.array(z.string()).min(1).max(MAX_IDS_PER_MESSAGE);

const RequestId = z.int().positive();
export const BIGGEST_MOVES = 'biggest_moves';

export const SubscribeMessage = z.object({
  v: Version,
  type: z.literal('subscribe'),
  ids: Ids,
  requestId: RequestId.optional(),
});
export type SubscribeMessage = z.infer<typeof SubscribeMessage>;

export const UnsubscribeMessage = z.object({
  v: Version,
  type: z.literal('unsubscribe'),
  ids: Ids,
});
export type UnsubscribeMessage = z.infer<typeof UnsubscribeMessage>;

/** What the client sends. */
export const ClientMessage = z.discriminatedUnion('type', [
  SubscribeMessage,
  UnsubscribeMessage,
  z.object({ v: Version, type: z.literal('subscribe_biggest_moves'), requestId: RequestId }),
  z.object({ v: Version, type: z.literal('unsubscribe_biggest_moves'), requestId: RequestId }),
]);
export type ClientMessage = z.infer<typeof ClientMessage>;

/** The current quote of each known id in a `subscribe`, possibly none, sent for every `subscribe`. */
export const SnapshotMessage = z.object({
  v: Version,
  type: z.literal('snapshot'),
  requestId: RequestId.optional(),
  quotes: z.array(Quote),
});
export type SnapshotMessage = z.infer<typeof SnapshotMessage>;

/** The latest quote of each subscribed asset that ticked since the last frame, about every 100 ms. */
export const QuotesMessage = z.object({
  v: Version,
  type: z.literal('quotes'),
  quotes: z.array(Quote).min(1),
});
export type QuotesMessage = z.infer<typeof QuotesMessage>;

/** Sent on connect, then every `HEARTBEAT_INTERVAL_MS`. */
export const HeartbeatMessage = z.object({
  v: Version,
  type: z.literal('heartbeat'),
  ts: Timestamp,
  topics: z.array(z.string()).optional(),
});
export type HeartbeatMessage = z.infer<typeof HeartbeatMessage>;

/** A message the server couldn't use. The connection stays open. */
export const ErrorMessage = z.object({
  v: Version,
  type: z.literal('error'),
  code: z.string().min(1),
  message: z.string(),
  ids: z.array(z.string()).optional(),
});
export type ErrorMessage = z.infer<typeof ErrorMessage>;

export const BiggestMovesMessage = z.object({
  v: Version,
  type: z.literal(BIGGEST_MOVES),
  requestId: RequestId,
  kind: z.enum(['snapshot', 'update']),
  rise: AssetId.nullable(),
  fall: AssetId.nullable(),
});
export type BiggestMovesMessage = z.infer<typeof BiggestMovesMessage>;

/** What the server sends. */
export const ServerMessage = z.discriminatedUnion('type', [
  SnapshotMessage,
  QuotesMessage,
  HeartbeatMessage,
  ErrorMessage,
  BiggestMovesMessage,
]);
export type ServerMessage = z.infer<typeof ServerMessage>;
