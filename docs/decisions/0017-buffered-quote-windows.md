# 0017: Buffer list quotes and keep Stocks live on Watchlist

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-30 |
| Amends | The viewport ownership rules in [0016](0016-visible-quote-subscriptions.md) and [plan 012](../../plans/012-visible-stock-subscriptions.md) |

## Context

A row subscribed only after entering view has to wait for its first socket snapshot. Switching tabs used to release the Stocks window even when the user immediately returned to it.

## Decision

Slow scrolling should reveal quotes that have already received their socket snapshot. Stocks and Watchlist each count the asset rows intersecting the unobscured viewport. For `n` visible rows, each list also holds up to `ceil(n / 2)` adjacent rows above and the same number below. A window with ten visible rows in the middle holds twenty. The same ten at the top hold fifteen. Each side stops at the list boundary. Placeholders, headings and mover tiles do not increase the row count.

The list's display order identifies neighboring IDs, including rows that have yet to mount. The existing measurement and socket batching intervals still apply. A row moving from the buffer onto the screen keeps its subscription and its acknowledged price. The Watchlist keeps its last measured window during a closing animation and measures again when the animation finishes.

Switching to Watchlist keeps the last measured Stocks window live and adds the Watchlist's own window. If a Stocks mover tile was visible, Watchlist keeps the ranking topic and the quote for the leader in that slot current. If both tiles were outside the Stocks viewport, the topic stays off. The shared quote store deduplicates overlapping IDs. The inactive Stocks screen does not measure its detached native view.

A direct launch into Watchlist has no previous Stocks window. An empty Watchlist adds zero quote IDs of its own. Detail holds its selected stock, and Back restores the applicable list windows. Backgrounding closes the connection and returning restores active demand. The gallery keeps its independent test market.

## Why

An equal buffer in each direction covers slow scrolling and a change of direction. Holding the union across tabs keeps shared prices current through a tab switch.

## Validation

The market tests deliver a snapshot for a buffered row before it enters view on each list and check that it stays fresh without another subscribe. The iOS and Android checks compare the actual rows and server subscriptions before and after scrolling and switching tabs. [Plan 012 results](../../plans/012-visible-stock-subscriptions.md#subscription-window-update)

## Alternatives considered

- The original visible-only window kept the smallest stream but exposed snapshot latency as rows appeared.
- A forward-only buffer would leave rows cold on a direction change. Holding every saved symbol would make demand depend on the size of the saved list.

## Consequences

On a large display two disjoint windows can legitimately cover the catalog. Each window remains bounded by its visible rows and neighbors. Socket batching and network latency still determine how soon a newly requested price becomes live.

## Revisit when

Revisit the buffer fraction if device measurements show slow scrolling overtaking the buffer, or if subscription limits or market-data costs change.
