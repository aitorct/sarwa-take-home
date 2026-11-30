---
paths:
  - "apps/mobile/src/core/realtime/**"
  - "apps/mobile/src/core/status/**"
  - "apps/mobile/src/core/market/**"
  - "apps/mobile/src/core/api/**"
---

# Realtime layer

`MarketStream` owns the connection and `QuoteStore` owns the prices. The reasons are in the [live data record](../../docs/decisions/0002-live-data.md), how the stream decides when the market is reachable in [record 0011](../../docs/decisions/0011-market-reachability.md), and the design in [plan 005](../../plans/005-realtime-client.md).

- **Both layers run without React.** The hooks in `core/realtime`, `core/status` and `core/api` are thin adapters on `useSyncExternalStore`, and read the services from `MarketProvider`. Screens act through hooks, such as `useReconnectNow()` and `useSetCapsuleInset()`, rather than calling the services from `useMarket()`. Ticks never go through TanStack Query or React state. Any value that changes outside React is read through `useSyncExternalStore` or an effect, never a plain call in render, which React Compiler would keep at its first value.
- **Reading and holding are separate.** `useLiveQuote(id)` and its siblings only read. `useQuoteSubscription(ids, active)` holds ids in `QuoteStore`, which ref-counts them and tells the stream when an asset gains its first holder or loses its last. The stream sends the difference at the end of a fixed 250 ms window, so quick scrolls don't churn.
- **Both lists prefetch quotes.** Count rows intersecting the unobscured viewport, then include up to half that count (rounded up) on each side in the list's display order. Mover tiles use their own visible bounds. Watchlist retains the last Stocks window and adds its own window, freezing its own membership during a row removal. A focused detail or open preview holds its displayed stock. [Record 0017](../../docs/decisions/0017-buffered-quote-windows.md)
- **The mock server ranks Biggest moves.** A visible tile requests a complete pair of IDs through the optional WebSocket topic. Tiles read prices from the quote store and hold only their displayed stock. The server filters hidden assets, ranks their rounded 24-hour changes, and applies the hold and margin in [record 0016](../../docs/decisions/0016-visible-quote-subscriptions.md).
- **An id the server refuses as unknown** reaches the market through `MarketStream.onRefused`, once per refusal. When the list still shows it, the market refetches the list without it, at most once per connection, so the row hides while the id stays in the watchlist.
- **Three slices per asset:** `headline`, with the price, the time and direction of its last change and the 24-hour reference; `stats`, with the high, low and volume; and `tail`. A volume-only tick re-renders only what reads `stats`. Newer wins by the server's time for every source, so a list refetch never replaces a newer streamed price.
- **Frames apply in one pass.** Listeners fire once per changed slice, never once per frame for every asset.
- **Rows don't animate on ticks.** `move` is the direction of a live frame's price change and drives the detail header's roll; snapshots, REST payloads and updates that change only the 24-hour reference set it to `none`, so they never roll. A recycled reader resubscribes to its new id and reads it in the same render.
- **The tail is bounded and sampled on the 1D grid:** one point per 5-minute boundary, trimmed to the 24-hour window and capped at 288 points. `gapAt` marks the latest gap no points cover, and stays set: a fetched series that ends after it covers the gap.
- **Every message is validated** against `contracts`: whole with `ServerMessage`, then quote by quote when a snapshot or quotes frame fails. A message that fails is dropped and logged; it never throws out of the stream. Any frame counts as a sign of life.
- **The connection is a state machine:** `idle`, `connecting`, `live`, `waiting` and `paused`.
  - It's ready on a snapshot or a quotes frame with at least one valid quote while ids are held, or on the first heartbeat when none are.
  - A socket gets 5 seconds to become ready, and a live one 2.5 heartbeats of silence.
  - Backoff waits 0 to 250 ms, then doubles from 500 ms with equal jitter up to 5 seconds, and resets after 5 seconds live.
  - It closes on purpose in the background and reopens on return. It closes only with 1000, and closes each socket it abandoned while connecting once that socket opens, since Android ignores `close()` until then.
- **Health and the capsule's state machine live in `core/status`.** Health follows the stream and `expo-network` after a 3-second grace period. The capsule follows `docs/design/motion.md`, section 4.9, takes its timing tokens from the root layout, and drives the stale marks and the announcements.
  - The device counts as offline only once it has reported no network for 2 seconds.
  - Reports that arrive in the background are ignored, since Android reports no network to an app there, and the network is read again on return.
  - When the network returns, the stream connects at once.
- **The query layer follows record 0011.** `onlineManager` follows health, and queries use `networkMode: 'offlineFirst'`. Failures while the stream isn't live retry every second without limit, pausing while the market is offline; 3 retries while it's live end in an error. The market's queries refetch only when the stream is back after more than 5 minutes without live prices, measured on the wall clock, since Android's monotonic clock stops while the device sleeps. Query data never holds prices: query functions seed `QuoteStore` and return the data without them. A range's history stays fresh for its step, or the 5-minute long absence if that's longer (`historyStaleTime`). While the detail screen shows a range other than 1D, that range also refetches once per step (`historyRefetchInterval`), so the still chart gains its newest point; 1D's refetches join one request through `useInvalidateHistory`, which never cancels a fetch in flight.
- **Per-stock freshness follows the wire.** On a supporting peer, only a matching quote snapshot confirms the current subscribe request for an ID. Reference-only updates and ordinary ticks may update cached data. The capsule monitors connection health independently.
- **Memory stays bounded.** Any buffer of quotes or chart points has a fixed limit, covered by a unit test.
- **Tests** drive both layers with `FakeSocket`, `FakeAppState` and Jest's fake timers, and components through `createTestMarket()`, so drops, reconnects and timeouts are deterministic.
