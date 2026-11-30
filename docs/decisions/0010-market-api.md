# 0010: The market API: REST payloads and a versioned socket protocol

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-27 |
| Decided in | [004 Contracts and mock server](../../plans/004-contracts-mock-server.md) |
| Validated by | The protocol tests and the device probe in plan 004 |
| Extended by | [0013](0013-company-logos.md), for each asset's logo; [0015](0015-localized-descriptions.md), for the description's language, and [0016](0016-visible-quote-subscriptions.md) for ranking and quote acknowledgements |

## Context

The app reads the market in two ways, as [plan 000, section 7.2](../../plans/000-approach.md#72-data-flow) draws it: REST for the list, a stock's detail and its history, through TanStack Query; and a WebSocket for live quotes, through `MarketStream` and `QuoteStore`, as the [live data record](0002-live-data.md) decides. The mock server and the app share every payload through `@markets/contracts`, whose Zod schemas validate each one at the network boundary.

The design spec sets what the API must carry:

- a row, the long-press preview and the detail header's first frame render from the list alone, so the list carries each asset's sector, 24-hour reference and a 1D sparkline ([plan 002's hand-offs](../../plans/002-design-spec.md#hand-offs-to-later-plans));
- the 24-hour reference, high, low and volume move forward while the app runs;
- the 1D chart's high and low equal the 24-hour high and low tiles, and every chart ends at the live price ([`ux-foundations.md`, section 3](../design/ux-foundations.md#3-stock-detail));
- the server sends a heartbeat at least every second on every connection, so a quiet, healthy connection never shows "Reconnecting…".

Prices travel as decimal strings at each asset's precision, as the [numbers record](0007-numbers.md) decides.

## Decision

**REST.** Three endpoints:

| Endpoint | Response |
|---|---|
| `GET /assets` | `{ assets: AssetListItem[] }`, ordered by market cap as of the response, ties broken by id |
| `GET /assets/:id` | `AssetDetail` |
| `GET /assets/:id/history?range=1D\|1W\|1M\|3M\|1Y\|5Y` | `{ id, range, points: { ts, price }[] }`, in time order, ending at the current price |

- **An asset** is `{ id, symbol, name, assetClass, currency, precision, sector, marketCap }`. The id is uppercase and URL-safe, separate from the display symbol, such as `BRK-B` for `BRK.B`. `sector` is a code that the app translates, and `marketCap` is a whole-dollar decimal string as of the response.
- **A list item** adds the asset's `quote` and a `sparkline`, `{ start, step, points }`: the 1D series on a fixed 20-minute grid after the 24-hour reference. The app draws the reference, then those points, then the live price.
- **A detail** adds the asset's `description` and `quote`.
- **Errors** share one body, `{ error: { code, message } }`, with the codes `not_found`, `invalid_range`, `invalid_request`, for a request the server can't read, and `unavailable`. `message` is for logs and is never shown. Any id that isn't a known asset answers 404 `not_found`, before the range is checked.

**One quote shape everywhere.** A quote is a full 24-hour ticker: `{ id, price, ts, reference24h, reference24hTs, high24h, low24h, volume24h }`. The list, the detail, snapshots and quote frames all carry it.

**Ranges.** Each range samples one series per asset on its own grid, aligned to the Unix epoch, with steps that divide each other: 5 minutes for 1D, 30 minutes for 1W, 2 hours for 1M, 6 hours for 3M, a day for 1Y and a week for 5Y. `contracts` exports each range's window and step. The 1D history starts at the 24-hour reference, and includes the ticks where the 24-hour high and low occurred when no grid point reaches them.

**The socket.** One connection at `/stream` carries JSON messages, each with the protocol version `v: 1` and a `type`, validated by a discriminated union for each direction:

| Direction | `type` | Carries |
|---|---|---|
| Client | `subscribe`, `unsubscribe` | `ids`: 1 to 100 asset ids |
| Server | `snapshot` | The current quote of each known id in a `subscribe`, possibly none, sent at once for every `subscribe` |
| Server | `quotes` | The latest quote of each subscribed asset that ticked since the last frame, about every 100 ms |
| Server | `heartbeat` | `ts`, on connect and then every `HEARTBEAT_INTERVAL_MS`, 1 second, on every connection |
| Server | `error` | `code`, `message` and optional `ids`; the connection stays open |

- **A message the server can't use** gets an `error`, and the connection stays open:
  - a frame that isn't a client message: `invalid_message`;
  - a message with another version: `unsupported_version`;
  - an id that's malformed or unknown: `unknown_asset`. Ids are checked one by one, so the valid ones are still subscribed.
- **The connection:**
  - a heartbeat on connect is the first sign a connection works, and another follows every `HEARTBEAT_INTERVAL_MS`;
  - subscribing again to an id already subscribed returns a fresh snapshot, and unsubscribing an id that isn't subscribed does nothing;
  - the server pings every 15 seconds at the protocol level, which native sockets answer, and drops a connection that missed the last ping;
  - a connection whose unsent data passes 1 MB is dropped, so a client that stops reading can't grow the server's memory;
  - a message over 64 KB closes the connection with code 1009, and the server closes every connection with 1001 when it exits;
  - a lost network, simulated by chaos or `/dev/disconnect`, ends the connection with no close frame, so the client sees code 1006.
- **Additive within a version.** New fields are additive, because the schemas drop unknown ones. A client drops a message whose `type` it doesn't know. Sets that grow, such as error codes, sectors, asset classes and currencies, are strings with their known values exported. A breaking change bumps `v`.

## Why

- **One quote shape keeps the client to one path.** `QuoteStore` takes a quote the same way from the list, the detail, a snapshot or a frame. The 24-hour fields move forward with every tick rather than in a second message the app would have to join. Crypto exchanges, whose markets also run around the clock, send the same fields with each ticker update: Coinbase's `ticker` channel ([docs](https://docs.cdp.coinbase.com/exchange/websocket-feed/channels#ticker-channel)) and Binance's 24-hour ticker stream ([docs](https://developers.binance.com/docs/binance-spot-api-docs/web-socket-streams#individual-symbol-ticker-streams)).
- **The reference's time is in the quote,** so the app knows when a loaded 1D chart or sparkline starts before the window that the header and the tiles describe, and can refetch it.
- **Nested grids make ranges agree.** Every point of a coarser range that falls inside a finer one is a point of the finer one, so the last day of 1W matches 1D, and every sparkline point is a 1D point. Every range ends at the price a quote carries, as the same string.
- **The version is on every message,** so each frame describes itself in logs and tests, as the [contracts rule](../../.claude/rules/contracts.md) asks.
- **Errors leave the connection open,** so a client bug shows up as a logged error, not as a network failure the app would reconnect into. Checking ids one by one means one bad stored id never stops a whole watchlist.
- **A snapshot for every subscribe** gives fresh prices after a reconnect and acknowledges each request, even when none of its ids exist.
- **The heartbeat interval is a shared constant,** so the client's dead-connection timeout and the server's heartbeat come from one number. App-level heartbeats are needed because React Native's WebSocket never reports a pong to JavaScript.
- **Open strings for sets that grow** mean a new sector or asset class reaches older apps as data they can show generically, never as a payload they reject whole.

## Validation

Plan 004 checks the API in two places:

- **Tests:** the mock server's tests validate every response and every message it sends against the schemas in `contracts`, and check the range invariants.
- **On device:** a probe in the development build fetches the list and subscribes over the socket from Hermes, on the iOS simulator and the Android emulator, validating each payload with the same schemas.

**Results, 2026-11-27.** The tests pass, with every response and message valid. The probe's payloads were valid on both platforms, from every host it reached:

| Device | Hosts that answered | Hosts refused or cut |
|---|---|---|
| iOS 27.2 simulator | `localhost`, `127.0.0.1` and the Mac's network address | None |
| Pixel_10_Pro emulator, API 37 | `10.0.2.2` and the Mac's network address; `localhost` and `127.0.0.1` after `adb reverse tcp:4000` | `localhost` and `127.0.0.1` without `adb reverse`. Airplane mode cuts `10.0.2.2` and the network address, but not `localhost` through `adb reverse` |

Plan 005 starts its host resolution from these results; the [plan's Outcome](../../plans/004-contracts-mock-server.md#outcome) has the details.

## Alternatives considered

- **A separate `stats` message every few seconds,** with quotes carrying only the price and time. Frames are smaller, but the app joins two messages per asset, and the high and low lag behind a price that passes them.
- **Only the fields that changed, per connection.** Frames are smallest, but the server tracks what each client has seen, and a dropped frame leaves the app with wrong values until the next change.
- **The version in the URL,** such as `/v1/stream`, which lets one server serve two versions side by side. It can be added later without changing the messages.
- **Closing the connection on a malformed message,** with code 1008. A client bug would look like a network failure, and the app would reconnect into the same error.
- **Ignoring malformed messages silently.** The client would get no signal to log.
- **Enums for every set,** which give exhaustive types. A new sector or asset class would then fail the whole list in every installed app, and REST has no version to bump.
- **One fixed number of points for every range,** resampled on the server. The app already resamples each range to equal counts while keeping the high and low, so resampling twice would blur the extremes the chart shows.
- **Bare arrays from `GET /assets`,** which leave no room for fields beside the list, such as paging, without a breaking change.

## Consequences

- **Every tick changes the volume,** so `QuoteStore` notifies each subscriber only on the fields it reads, and a row doesn't re-render for a volume change alone.
- **The app validates list items one by one,** dropping and logging an invalid item, as it drops a bad frame. An unknown sector shows the name alone.
- **The 24-hour reference steps forward every 5 minutes,** so the app trims sparklines to start at the reference's time, and refetches an open 1D chart when it moves.
- **The development switches and control routes stay out of the API.** They are the mock server's own, so the app never depends on them.

## Revisit when

- A real market-data provider replaces the mock server. An adapter then maps its messages into these schemas, as the [live data record](0002-live-data.md) anticipates.
- Bandwidth matters, for example with thousands of assets or many subscribers per device. A `stats` message or changed-fields frames become worth their complexity.
- Two versions of the app must work against one server at once. The version then moves into the URL as well.
