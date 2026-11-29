# 0016: Publish Biggest moves on the market socket and stream each visible stock

| | |
|---|---|
| Status | Accepted. [0017](0017-buffered-quote-windows.md) amends list buffers and tab ownership. |
| Date | 2026-11-30 |
| Implemented in | [013 Stream quotes for the stocks on screen](../../plans/013-visible-stock-subscriptions.md) |
| Extends | [0010 Market API](0010-market-api.md), with an optional ranking topic on the existing connection |
| Revises | The full-market hold in plan 009 and the session-wide Watchlist subscription assumed by [0012](0012-watchlist-list.md) |
| Validation | Protocol and stream tests, plus iOS and Android release checks with server-side subscription traces. [Results](../../plans/013-visible-stock-subscriptions.md#outcome) |

## Context

Previously, the phone streamed every quote to identify two market leaders. The mock server already advances the whole market in batches and knows which assets are hidden. It can rank the eligible stocks once for every client. Each device separately knows which rows, tiles and detail it is displaying.

## Decision

Add an opt-in `biggest_moves` topic to WebSocket v1. The topic publishes the stable asset IDs of the largest displayed 24-hour rise and fall. The existing `subscribe` and `unsubscribe` messages remain the only way to change an individual stock's quote subscription. Ranking output never implicitly adds IDs to a connection's quote set.

Wire exchange, all on the existing connection:

| Direction | Example |
|---|---|
| Client opens a topic subscription | `{"v":1,"type":"subscribe_biggest_moves","requestId":7}` |
| Server replies immediately, even if neither side has a leader | `{"v":1,"type":"biggest_moves","requestId":7,"kind":"snapshot","rise":"AAPL","fall":"MSFT"}` |
| Server pushes a replacement pair when either ID changes | `{"v":1,"type":"biggest_moves","requestId":7,"kind":"update","rise":"NVDA","fall":null}` |
| Client releases the topic | `{"v":1,"type":"unsubscribe_biggest_moves","requestId":7}` |

- Use the shared contract's asset-ID schema and an explicit nullable field per side. A pair with two nulls is valid. A topic snapshot is complete, so receiving it never requires replaying missed updates. Preserve the existing no-fade reset on 24-hour reference rollover by sending a snapshot when a rollover changes the pair.
- Each connection has at most one active topic subscription. A new subscribe replaces the prior request and always returns the current pair, even if repeated. An unsubscribe clears only its matching request. An ID unique to each new period of interest lets the client ignore a queued event from before a rapid scroll away and back. Socket generation already separates physical connections.
- Calculate one pair for all interested connections. Seed from every eligible asset on first interest, then update from the server's frame clock. Account for hold expiry, a hidden or removed symbol and reference rollovers, including when the current leaders themselves did not tick. Bound ranking state by the asset universe, and suspend ranking when the last client releases it. A new listener joining an active topic receives the existing shared result and cannot reset the hold for other listeners. Quote traffic and normal heartbeats keep their existing cadence.
- Add an optional `topics` field on the initial and subsequent heartbeat, listing `biggest_moves` when supported. Older clients already ignore extra fields and never request the topic. A new client talking to an older server runs the stock list normally and omits the unsupported card. An unknown future topic in the capability list must not invalidate a heartbeat. Keep lack of capability, waiting for the first pair and an authoritative empty side distinct.
- `MarketStream` owns topic interest, socket generations and the latest validated ranking. On a new connection it restores current interest after discovering support, accepts only the active request's messages and exposes a stable snapshot to the card. Quote holders still drive the ordinary batched ID diff. A ranking message cannot mark an outstanding quote snapshot as received or change connection readiness. Heartbeats still support a healthy connection with zero quote subscribers. A tile can use an existing cached quote until its symbol snapshot arrives.

### Delivery after a brief stall

Keep the current request ID, the last pair successfully handed to the open socket and whether a complete snapshot is due. If `STALL` suppresses an initial reply or an update, leave a snapshot due. On the first writable frame send the latest complete pair, even if there are no quote IDs or no further leader changes. Coalesce intermediate pairs. Clear the pending state only after a successful send, or discard it when the request is replaced, released or the connection closes.

### Quotes at a reference rollover

The server aligns its 24-hour reference to five-minute boundaries. The first quote in a new window can carry the previous trade timestamp and a new reference. On rollover, send a quote snapshot for currently subscribed eligible IDs whose reference advanced, including stocks that did not tick. Queue it before a ranking snapshot calculated with that reference. A newly visible leader gets the same reference in its ordinary subscribe snapshot. Reconcile undelivered reference snapshots on recovery against the IDs still held before publishing a pending rank snapshot. Ordinary tick frames keep their existing meaning.

On the client, compare the trade timestamp first and the reference timestamp on a tie. At equal trade time a newer reference updates derived percentage, window statistics and chart reference, while preserving the last price and its change time. An identical snapshot may acknowledge the active quote subscription without rewriting cached values. Reject data that would move the trade or reference backward.

### Confirming a quote subscription

On each physical connection the client assigns a new positive integer `requestId` to each batch of quote IDs it subscribes to, including the first batch on open. A supporting server echoes that optional field on the direct `snapshot` reply. Unsolicited reference snapshots omit it. Existing clients can omit the field and receive the existing response shape. Server support ships together with the `biggest_moves` capability. Older servers ignore extra request fields and their heartbeats omit the capability. With those peers the app retains the existing connection-wide stale presentation.

For each ID, keep its latest sent request ID within the current socket generation. Only its matching, valid snapshot confirms a pending subscription. Ordinary ticks and unmatched snapshots can update the quote cache under the timestamp ordering rules above. They cannot acknowledge the new request. A batched handoff that sends no wire change preserves the existing confirmation. If output stalls before the reply, retain the newest pending request per still-subscribed ID and send current quotes grouped by their original request IDs on recovery. Remove pending entries on unsubscribe or close. This also covers an unchanged price after a brief stall.

## Why

Consider a visible AAPL row and a gainers tile that also shows AAPL. Scrolling the row away should keep AAPL's price live. Scrolling the tile away should release it. Making those two surfaces ordinary quote holders gives both outcomes through the existing reference count. The metadata topic lets a completely unseen challenger take the tile.

## Validation

Use a real hub with two test connections. Only one opts in, receives its initial pair and sees an off-screen challenger promoted. Assert that neither enabling the topic nor publishing an update changes either connection's quote IDs. Cover duplicates, a side becoming null, disabling and re-enabling, an unsupported peer, reconnect, stale responses and two subscribers joining at different times. Exercise a stall that ends before the dead-connection timeout and a reference rollover before the next trade, including repeated snapshots and an unsubscribed stock. Cross-check native viewport evidence as described in [plan 013](../../plans/013-visible-stock-subscriptions.md).

## Alternatives considered

| Approach | Trade-off |
|---|---|
| Poll a REST leaders endpoint | Small change to the query layer, but idle cards generate repeated requests and a leader change waits for the next poll. |
| Include leaders in the initial REST list | Gives a cheap first result, but leaders become stale between list fetches. Combining REST and socket rankings also requires ordering two sources. |
| Rank local visible rows or the entire quote cache | Visible rows can miss the market winner. Cached off-screen quotes have different ages, so comparing them can misidentify it. |
| Broadcast the pair to every connection or attach it to every heartbeat | Simpler than opt-in, but detail screens and hidden cards keep receiving rankings. Repeating the pair in heartbeats also creates traffic when it has not changed. |
| Let the server auto-subscribe to both leaders or continuously include their quotes in ranking messages | Reduces a subscribe round trip on handoff but streams off-screen tiles, duplicates the quote path and complicates overlap with row subscriptions. |
| Keep ranking from every live quote on the phone | Preserves the current implementation at the cost of a full-market subscription per focused Stocks screen. |

## Consequences

The server controls leader identity and the stabilization window. Clients can see the same pair while displaying different subsets of live prices. Each app still gets its first market snapshot over REST. Devices can temporarily display a cached price while a new quote subscription receives its snapshot. Navigation, scroll and press state now matter to quote ownership.

## Revisit when

Revisit server ranking if the asset universe grows enough that processing the market batch affects frame delivery, or if a real market provider already supplies an equivalent leaders feed.
