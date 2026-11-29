# 0017: Buffer list quotes and keep Stocks live on Watchlist

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-30 |
| Amends | The viewport ownership rules in [0016](0016-visible-quote-subscriptions.md) and [plan 013](../../plans/013-visible-stock-subscriptions.md) |

## Decision

Slow scrolling should reveal quotes that have already received their socket snapshot. Stocks and Watchlist each count the asset rows intersecting the unobscured viewport. For `n` visible rows, each list also holds up to `ceil(n / 2)` adjacent rows above and the same number below. A window with ten visible rows in the middle holds twenty. The same ten at the top hold fifteen. Each side stops at the list boundary. Placeholders, headings and mover tiles do not increase the row count.

The list's display order identifies neighboring IDs, including rows that have yet to mount. The existing measurement and socket batching intervals still apply. A row moving from the buffer onto the screen keeps its subscription and its acknowledged price. The Watchlist keeps its last measured window during a closing animation and measures again when the animation finishes.

Switching to Watchlist keeps the last measured Stocks window live and adds the Watchlist's own window. If a Stocks mover tile was visible, Watchlist keeps the ranking topic and the quote for the leader in that slot current. If both tiles were outside the Stocks viewport, the topic stays off. The shared quote store deduplicates overlapping IDs. The inactive Stocks screen does not measure its detached native view.

A direct launch into Watchlist has no previous Stocks window. An empty Watchlist adds zero quote IDs of its own. Detail holds its selected stock, and Back restores the applicable list windows. Backgrounding closes the connection and returning restores active demand. The gallery keeps its independent test market.
