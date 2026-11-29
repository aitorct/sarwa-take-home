# 012: Stream quotes for the stocks on screen

| | |
|---|---|
| Status | Done |
| Date | 2026-11-30 |
| Scope | Make quote subscriptions follow the visible stocks and deliver the market-wide Biggest moves ranking over the same WebSocket. |
| Depends on | [005 Realtime client](005-realtime-client.md), [006 Markets list](006-markets-list.md), [008 Watchlist](008-watchlist.md), [009 Brand and platform polish](009-brand-platform-polish.md) |
| Branch | `plan/012-visible-stock-subscriptions`, in a separate worktree based on `main` |
| Amended | The current row window and Watchlist tab behavior follow [decision 0017](../docs/decisions/0017-buffered-quote-windows.md). |

## Context

Before this change, Stocks subscribed to Legend List's viewable rows. Recycled rows could read the local cache without requesting network data. Biggest moves separately subscribed to the entire market to rank it on the phone. The root component `HoldWatched` also subscribed to every saved stock. Either owner could keep an off-screen stock streaming after its row released it.

The original list test supplied viewability events by hand and mounted the list without the movers card or the app root. The new regression test exercises the list and its header on the same connection. The native checks below also include the real app root. [List test](../apps/mobile/src/features/markets/__tests__/StockList.test.tsx)

## Original goal

Once scrolling or navigation settles, the quote IDs on the server connection equal the distinct stocks displayed in the focused viewport. A displayed AAPL row and AAPL tile need one quote subscription. AAPL leaves the stream when its last visible surface disappears. The server can still discover that an entirely off-screen stock has become the biggest mover.

## Non-goals

This change concerns ongoing socket traffic. The existing REST list can continue to seed `QuoteStore` with a price for each stock. Keep the existing cached prices, list recycling, Watchlist removal animation, status capsule and market simulation.

## Decisions

### 1. Publish the leaders as IDs on the existing socket

The server sees every market tick and can identify both leaders once for all interested clients. A visible card requests the pair of IDs. Each visible tile requests its own stock through the existing quote path. Identifying both leaders costs one small message when either changes, including when the new leader has no visible list row. A stacked card can therefore receive both IDs and stream just the one tile on screen. [Socket protocol](../docs/decisions/0016-visible-quote-subscriptions.md)

### 2. Give quote ownership to the surfaces the user sees

| Surface | Quote IDs while focused |
|---|---|
| Stocks list | Asset rows with positive intersection with the list viewport. Mounted buffer cells and placeholders contribute zero. |
| Biggest moves | The stock displayed by each intersecting tile. If just the heading is visible, there are zero tile holds. When both tiles scroll out, release the ranking topic as well. |
| Watchlist | Only intersecting saved rows. Saving, hydrating or removing a favorite changes membership independently of network demand. |
| Detail and iOS preview | The known stock shown by the focused detail or an open live preview. A prefetched detail, unpresented preview, unknown deep link or full-screen error contributes zero. |
| Background | The existing stream closes its socket. On return, it rebuilds demand from the current screen. |

Visibility means a positive overlap with the scroll viewport after fixed chrome and clipping. A partially visible row counts. The focused list samples geometry every 200 ms while scrolling or laying out. The stream batches wire changes for 250 ms. Allow both windows when comparing a settled viewport with the server's active IDs. A frame already in transit can still arrive.

**Considered.** Mount and unmount are cheap signals but include both recycled buffers and every row of the Watchlist's animated card. Replacing that card with another virtualized list would reopen the measured removal regression in [record 0012](../docs/decisions/0012-watchlist-list.md). Holding both leaders for the entire Stocks tab is cheaper than today's full market but still streams off-screen stocks.

## Design

**Ranking.** Move the pure selection logic and its cases from [moves.ts](../apps/mobile/src/core/realtime/moves.ts) to the server. Rank the displayed 24-hour percentage against the same reference and exact rounding as the app, use stable asset ID for ties, skip zero references and changes rounded to zero, and exclude hidden assets. Preserve the five-second hold and the strictly greater than 0.05 percentage-point margin for a challenger. Replace a missing or wrong-sign incumbent immediately and recompute on a 24-hour reference rollover. A snapshot gives the current published pair immediately, without starting a separate hold timer for each client. The [protocol record](../docs/decisions/0016-visible-quote-subscriptions.md) specifies the exchange and rollout.

**Stocks.** Use Legend List's viewable IDs as candidates. Its callback can report the same candidates on either side of an opaque app-bar edge. On scroll, layout, focus and inset changes, intersect candidate row bounds with the unobscured viewport, using a common coordinate system. An overlap of zero pixels releases the row. Use measured heights for both header tiles, including their placeholders, so the first visible tile can request ranking metadata before a leader is known. Publish only changes to the resulting IDs.

**Watchlist.** Remove the root hold and keep the animated scroll view. Measure row slots and card origin at initial layout and intersect them with the viewport on scroll and layout changes. During a removal, keep the previous visible set through the animation. Reconcile once the last closing slot settles, using the final geometry even if no scroll event fires. Focus loss releases demand immediately at the screen level. This preserves the UI-thread removal and bounds the delay for a newly revealed row to the animation plus the normal batching window.

**Shared quote ownership.** Row, detail, preview and tile holds feed the existing reference counts. A pressed tile or open preview holds the displayed ID until it changes. The outgoing decorative fade layer can use its cached quote. A row handing an ID to a tile, or briefly leaving and returning within the batching window, can keep the same wire subscription throughout.

**Price freshness.** Derive freshness per ID from the current socket and the subscription actually sent. A cached, off-wire price can be drawn immediately with its stale treatment when displayed again. On a server supporting the new protocol extension, the snapshot that echoes the latest quote subscribe request confirms each returned ID, even if its price and timestamp match the cache. Until then ticks can advance the cached price and the stock stays pending. The record specifies compatibility with older servers. A coalesced handoff preserves freshness until an unsubscribe is actually sent. REST can seed the cache but cannot acknowledge a socket request. An acknowledgement from an earlier request or socket cannot clear the pending state. Apply the same per-ID state to visual and spoken prices. Keep the capsule and its announcements tied to connection health.

**Failure and recovery.** Distinguish a ranking that has not arrived from an authoritative pair with an empty side. Use the existing placeholders for initial loading, the last known pair while disconnected, and “No rises” or “No falls” only for a confirmed null side. Apply first and recovery snapshots without a handoff animation. Keep the existing rule that a market with fewer than two listed stocks has no card. A rank ID absent from the list cannot acquire a quote through a missing tile. Reconcile list metadata once through the existing refetch path if needed, without retrying on every tick. The gallery should feed the new ranking messages through its fake market so its controls exercise the same rendering path.

## Tasks

1. Accept the plan and protocol record. Add a debug trace of the server's effective subscriptions and capture the current behavior on both platforms before changing it.
2. Prove viewport geometry on a device, including a row crossing the app-bar edge while Legend List's candidates stay unchanged. Capture a release-build Watchlist removal and fling baseline with 40 saved stocks.
3. Add the topic and fixtures to the shared contracts. Implement the server's ranking, stall recovery and reference-rollover delivery with deterministic socket tests.
4. Add topic reconciliation and quote freshness to the client. Replace the full-market ranking hook, including the gallery's fake feed.
5. Wire visibility to the row, tile, detail and presented-preview holds. Remove `HoldWatched`. Run the full screen-to-server checks, compare animation performance and update the current behavior in the project rules.

## Acceptance criteria

These criteria describe the original visible-only window. Decision 0017 replaces the row and tab limits below. The current criteria are to prefetch half the visible row count on each side, keep acknowledged prices current as those rows scroll into view, and retain the last Stocks window while Watchlist is open. Direct entry into an empty Watchlist has zero demand. An empty Watchlist reached from Stocks retains the measured Stocks window. [Amendment and results](#subscription-window-update)

- With all 40 stocks saved, launching Stocks sends subscriptions only for visible rows and displayed tile IDs. Overlapping IDs occur once. No transient startup message subscribes to the entire list.
- While scrolling, a symbol leaving a row remains subscribed if a tile still shows it. Leaving the last surface sends an unsubscribe. With the header fully off screen, the active set equals just the visible rows. At large text size, scrolling one stacked tile away releases only its quote if nothing else shows it.
- An unseen stock can become a leader without ever having had a quote subscription. A rank change reaches a visible tile, the new ID receives a snapshot, and an outgoing ID is released if no other surface needs it. A pressed tile still opens the stock that was pressed.
- Switching to Watchlist with all stocks saved subscribes only its visible rows. Removing a row can reveal a new one without scrolling. An empty Watchlist has zero quote IDs and continues to receive heartbeats. Opening detail leaves just the selected stock. Going back restores the visible set.
- After backgrounding or a forced disconnect, reconnecting while scrolled away from the card restores the visible rows only. Returning to the card requests a fresh ranking. Late messages or callbacks from a previous screen or connection cannot reintroduce an off-screen hold.
- A stall shorter than the dead-connection timeout can suppress either the first ranking snapshot or the only leader change. Once sending resumes, the same connection receives the current complete pair, including with zero quote IDs and no subsequent change. Leaving the topic during the stall cancels that delivery.
- At the five-minute boundary before the next tick, held quotes and a newly subscribed tile use the same 24-hour reference as the published ranking. A reference-only update changes the percentage without rolling the price or moving its last-trade time.
- With AAPL continuously subscribed across a batched row-to-tile handoff, its price stays current. After a real unsubscribe and resubscribe, an unchanged-price snapshot clears the stale indication. Deliver an old snapshot and an in-flight tick on the same socket after a real resubscribe but before its matching reply. Neither clears pending freshness. Also cover a concurrent REST response, an unsolicited rollover snapshot and a reply from an obsolete connection.

## Verification

Use contracts tests for message shape and server Vitest tests for eligibility, rounding, tie-breaking, hold expiry and rank changes. Drive the real stream with fake time and sockets to replay its outgoing subscribe/unsubscribe messages into a set. Mount the screen with its header and navigation in Jest. Assert sets and message sequences for overlapping owners, flings, blur, empty states and reconnects, including a case where local quotes would imply a different winner than the server announced.

For the native check, add a development-level mock-server trace of each connection's **effective** quote IDs and movers-topic state after applying each change. With all 40 stars already persisted, start the trace **before the real app root connects** and cold-launch it. Repeat on iOS and Android. An isolated Stocks test cannot detect a subscription acquired by the app root. Save the screen and corresponding trace at the top, mid-list, with one stacked tile showing, on Watchlist after removal, and on detail. Compare actual IDs, not just counts. Include the exact app-bar edge, a tab change, long press and reconnect. Repeat the baseline fling and overlapping Watchlist removals on comparable release builds and check late frames or hangs against the baseline. A screenshot verifies what fits on screen; the trace verifies the wire. `pnpm market tail` opens a different connection and cannot supply that evidence. Run `pnpm typecheck`, `pnpm lint` and `pnpm test` for the implementation.

## Risks

| Risk | Mitigation |
|---|---|
| A native header, negative iOS offset or shrinking Watchlist row makes a mounted stock appear visible in layout calculations. | Start with a geometry check on both platforms, including zero-pixel intersections, initial layout before the first drag and the largest supported text size. Compare the visible IDs with the server trace. |
| A rapid leave and return accepts a delayed ranking or an old layout callback. | Scope callbacks to the active screen and socket generation, and distinguish a fresh topic subscription from the previous one. Test both event orders. |
| The server and UI disagree on the rounded sign or change. | Use identical display-boundary vectors, including both signs of the 0.005% rounding boundary and zero references, on both sides. |

## Outcome

With 40 stocks saved, opening Stocks went from 40 quote subscriptions on `main` to 13 on both platforms. Eight rows were visible, four more were already receiving quotes below them, and one mover added a distinct stock. Opening Watchlist kept those 13 live and brought the total to 22. Opening Apple detail held AAPL alone. The [subscription window checks](#subscription-window-update) cover scrolling, tab changes and reconnects.

### Initial visible-only implementation

The mock server now publishes market-wide leader IDs on the existing socket. The focused viewport owns live quotes. Multiple visible surfaces showing the same stock share one subscription. Quotes are confirmed by the matching subscription snapshot after reconnect or a genuine unsubscribe and resubscribe.

Argent drove an iOS simulator and an Android emulator through the same release-build journeys on `main` and the feature branch. A test fixture seeded 40 saved stocks for the comparison. The server trace started before cold launch. Fresh installs without the fixture verified the empty state.

| Settled screen | Effective subscriptions on the server |
|---|---|
| Stocks at launch | `main` held all 40 on both platforms. The feature held 9 on both. The 8 rows were AAPL, AMZN, AVGO, GOOGL, META, MSFT, NVDA and TSLA. The rise tile shared TSLA with its row. The fall tile added DIS. No startup batch held 40. |
| Stocks after scrolling | Both released the ranking topic. Android held AMZN, AVGO, BRK-B, GOOGL, JPM, LLY, META, MSFT, ORCL, TSLA and WMT. iOS also held the partially visible V row. Returning from the background while scrolled restored row subscriptions with the topic off. |
| Large text | Android stacked the tiles at maximum font and display size. With the rise tile behind the fixed bar and the TSLA row below the viewport, the server held AAPL, DIS, GOOGL, MSFT and NVDA. The fall tile kept the topic active. On the wider iOS screen the compact tiles fit side by side. |
| Watchlist | Both held AAPL, ADBE, AMD, AMZN, AVGO, BA, BAC, BRK-B, CAT and COST. After removing Apple, CRM entered. Removing Adobe without scrolling released ADBE and brought in CVX when the animation settled. |
| Detail and empty Watchlist | Opening AMD left only AMD. Back restored the ten visible Watchlist rows. An empty Watchlist held zero quote IDs and released the ranking topic on both platforms. The server heartbeat test covers this zero-demand connection. |

The iOS long press opened Disney's weekly preview and Android opened its stock menu. The comparable row and tile accessibility frames matched at the top of Stocks and Watchlist before and after the change. [Stocks on iOS](../docs/screenshots/012-visible-stock-subscriptions/stocks-ios.png) · [One stacked tile visible on Android](../docs/screenshots/012-visible-stock-subscriptions/stacked-fall-android.png)

One matched release replay per platform covered a Watchlist removal followed by a fling. Android reported six missed frame deadlines on `main` and one on the feature branch (17 ms). Instruments reported no UI hang in either iOS replay. These measurements cover the tested simulator gesture.

The suite covers promotion of an off-screen stock, row and tile overlap on the same socket, independent tile visibility, an unchanged-price acknowledgement, late replies, short stalls, and reference rollover. Typecheck and lint passed. All 1,119 tests passed across contracts (77), server (165) and mobile (877).

### Subscription window update

Aitor requested that a slow scroll reveal live prices and that visiting Watchlist keep the Stocks screen warm. The revised window includes half the visible row count above and half below, rounding each side up and stopping at the ends of the list. Watchlist combines its own window with the last measured Stocks window. The previously visible mover slots keep following their server-reported leaders. [Decision 0017](../docs/decisions/0017-buffered-quote-windows.md)

Argent drove release bundles on iOS and Android with 40 saved stocks. The mock server traced effective quote subscriptions throughout each journey.

| Check | iOS | Android |
|---|---|---|
| Stocks at launch | 8 visible rows, 4 ahead and 1 additional mover, for 13 distinct IDs | Same |
| Slow scroll on Stocks | BRK-B and JPM were already subscribed before entering view | Same |
| Switch to Watchlist from the top of Stocks | All 13 Stocks IDs stayed subscribed. Together the tabs held 22 distinct IDs and the movers topic stayed active. | Same |
| Switch after scrolling away from the Stocks header | All 24 Stocks IDs stayed subscribed, for 29 across both tabs. The movers topic stayed off. | All 23 Stocks IDs stayed subscribed, for 29 across both tabs. The movers topic stayed off. |
| Open Apple detail and go Back | Detail held AAPL alone. Back restored the prior combined window. | Same |
| Background and resume from a scrolled Watchlist | The new connection restored the same 30 distinct IDs. The movers topic stayed off. | Same |

The regression tests exercise exact row IDs in the middle and at both boundaries, unmounted neighbors, an odd visible count, overlapping tab subscriptions, a retained mover changing, and direct entry into Watchlist before Stocks has a window. All 1,122 tests passed across contracts, server and mobile. Typecheck and lint passed.

### Pre-PR review

| Codex review | Finding and disposition |
|---|---|
| Staff engineer | A retained mover missing from the cached catalog stayed cold on Watchlist. The two screen owners now share a one-shot metadata refresh for each active missing leader. A market with fewer than two assets releases mover interest. Each list has a regression test that acknowledges a buffered price before it scrolls into view and checks that it stays fresh without another subscription. The staff engineer re-reviewed the changes and approved them for PR. |
| Product manager | Approved the symmetric buffer and tab handoff subject to the tracked fixes. The acceptance criteria now distinguish direct entry into an empty Watchlist from returning there with a measured Stocks window. |
| Correctness review | A ranking request between the five-minute boundary and the next frame could arrive ahead of the held quotes' new reference. The server now reconciles rollover quotes before either type of ranking delivery. A deterministic socket test covers the original ordering. The reviewer rechecked the fixes and cleared the finding. |
| Standards reviewer | The server now reserves at most one protocol batch for deferred unknown IDs while allowing valid catalog subscriptions. Its test checks the overflow close. The contributor guide links both records, and decision 0017 records its validation, alternatives and revisit conditions. The reviewer confirmed the findings were resolved. |

For the native regression, TSLA was hidden at launch on an isolated mock server. While both devices displayed Watchlist, the server restored TSLA and promoted it. Each client fetched the updated catalog once and added TSLA to its existing connection before returning to Stocks. Both Stocks screens then showed Tesla as the biggest rise with a live percentage. [iOS Stocks](../docs/screenshots/012-visible-stock-subscriptions/stocks-ios-light.png) · [Android Stocks](../docs/screenshots/012-visible-stock-subscriptions/stocks-android-light.png) · [iOS Watchlist](../docs/screenshots/012-visible-stock-subscriptions/watchlist-ios-light.png) · [Android Watchlist](../docs/screenshots/012-visible-stock-subscriptions/watchlist-android-light.png)

Both devices also showed live mover values in Spanish and Arabic in dark mode, with the rise and fall slots mirrored in Arabic. After the fixes, `pnpm typecheck` and `pnpm lint` passed, and `pnpm test` passed all 1,126 tests (77 contracts, 167 server and 882 mobile).

### AI notes

- Aitor traced the full-market subscription to Biggest moves and asked whether the server could send the biggest rise and fall on the existing socket. The agent had started a REST polling implementation before comparing the alternatives. After Aitor challenged the choice, the agent reverted it and used the project’s `write-plan` skill to document the options. A single opt-in socket topic lets the server send a new pair when the leaders change and lets the phone share a quote when a row and a tile show the same stock.
- Aitor changed the original visible-only rule after considering a slow scroll and a return from Watchlist. He specified half the visible row count above and half below and asked to keep the last Stocks window live on Watchlist. The agent used Argent on both platforms and checked the mock server’s subscriptions. BRK-B and JPM were receiving prices before either row entered view, and switching tabs preserved the Stocks subscriptions.
- Aitor requested Codex for all project reviews after the agent tried invoking Claude for the written-plan review. The Codex staff engineer and product manager identified native viewport boundaries, partially visible and pressed tiles, and the difference between a pending and an empty ranking. Implementation review also caught a ranking update discarded during a quick scroll away and back, tile relayout, and a deferred subscription refusal during a stall.
- The agent reported the buffer amendment as finished before running its required reviews. Aitor caught the omission and asked for the staff engineer’s verdict before opening the PR. The staff engineer found a promoted stock could stay stale on Watchlist, the correctness reviewer caught a five-minute rollover ordering bug, and the standards reviewer found deferred unknown IDs needed a bound. The product manager clarified direct entry to an empty Watchlist. The agent fixed the findings, added regression tests and repeated the promoted-stock scenario with Argent. The staff engineer cleared the revised implementation for a PR. [Review findings and fixes](#pre-pr-review)
