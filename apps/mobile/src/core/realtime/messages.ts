// Reads what the server sends, as plan 005, Decision 3, describes. Each message is parsed whole
// with `ServerMessage`. When a snapshot or a quotes frame fails, its quotes are checked one by one,
// so one bad quote costs only itself. Another version is reported, and an unknown type is dropped,
// as the additive protocol in record 0010 asks.
import {
  Envelope,
  PROTOCOL_VERSION,
  Quote,
  ServerMessage,
  type ServerMessage as ServerMessageType,
} from '@markets/contracts';

const KNOWN_TYPES = new Set<string>(['snapshot', 'quotes', 'heartbeat', 'error', 'biggest_moves']);

export type ParsedMessage =
  | { kind: 'message'; message: ServerMessageType }
  /** A snapshot or quotes frame that failed as a whole, with the quotes that passed. */
  | {
      kind: 'salvaged';
      type: 'snapshot' | 'quotes';
      quotes: Quote[];
      requestId?: number;
      dropped: number;
    }
  | { kind: 'other-version'; version: number }
  | { kind: 'unknown-type'; type: string }
  | { kind: 'invalid'; reason: string };

export function parseServerMessage(data: unknown): ParsedMessage {
  if (typeof data !== 'string') return { kind: 'invalid', reason: 'a binary frame' };
  let json: unknown;
  try {
    json = JSON.parse(data);
  } catch {
    return { kind: 'invalid', reason: 'a frame that isn’t JSON' };
  }

  const message = ServerMessage.safeParse(json);
  if (message.success) return { kind: 'message', message: message.data };

  const envelope = Envelope.safeParse(json);
  if (!envelope.success) return { kind: 'invalid', reason: 'a frame with no version or type' };
  const { v, type } = envelope.data;
  if (v !== PROTOCOL_VERSION) return { kind: 'other-version', version: v };
  if (!KNOWN_TYPES.has(type)) return { kind: 'unknown-type', type };

  const quotes = (json as { quotes?: unknown }).quotes;
  if ((type === 'snapshot' || type === 'quotes') && Array.isArray(quotes)) {
    const valid: Quote[] = [];
    for (const candidate of quotes) {
      const parsed = Quote.safeParse(candidate);
      if (parsed.success) valid.push(parsed.data);
    }
    const { requestId } = json as { requestId?: number };
    const tagged = type === 'snapshot' && Number.isSafeInteger(requestId) && requestId! > 0;
    return {
      kind: 'salvaged',
      type,
      quotes: valid,
      ...(tagged ? { requestId } : {}),
      dropped: quotes.length - valid.length,
    };
  }
  return { kind: 'invalid', reason: `an invalid ${type} message` };
}
