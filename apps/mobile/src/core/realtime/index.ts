// Live prices and the connection, as the live data record, 0002, describes. Screens read prices
// with the hooks; the market container creates the store and the stream.
export {
  useBiggestMoves,
  useDayChange,
  useLiveQuote,
  useLiveStats,
  useMaxPriceDigits,
  useQuoteSubscription,
  useQuoteTail,
  useReconnectNow,
  useStreamStatus,
  type DayChange,
} from './hooks';
export {
  MarketStream,
  type AppStateLike,
  type SocketFactory,
  type SocketLike,
  type StreamState,
  type StreamStatus,
} from './MarketStream';
export {
  MOVE_MARGIN,
  MovesTracker,
  NO_LEADERS,
  pickMoves,
  type Leader,
  type Leaders,
  type Mover,
} from './moves';
export {
  QuoteStore,
  TAIL_MAX_POINTS,
  TAIL_STEP_MS,
  type Headline,
  type QuoteSource,
  type Stats,
  type Tail,
  type TailPoint,
} from './QuoteStore';
