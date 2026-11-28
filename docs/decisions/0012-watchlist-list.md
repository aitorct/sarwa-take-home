# 0012: The Watchlist's rows in one card, with removals animated on the UI thread

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-28 |
| Decided in | [008 Watchlist](../../plans/008-watchlist.md) |
| Validated by | The animated-rows check in plan 008 |

## Context

[Record 0001](0001-lists.md) chose Legend List v3 for both lists, partly because its Reanimated entry point could animate the Watchlist's rows in and out, a nice-to-have then. Aitor has since made the removal required: the removed row slides out, then the rows below and the card's bottom edge close the gap together, continuously, with no jump, blank frame, overlap or flicker, while the rows above, the title and the scroll position stay put.

The Watchlist differs from Stocks in ways that matter here:

- It holds at most the market's 40 stocks, and usually a handful.
- Every watched stock stays subscribed for the session through `HoldWatched`, so the list doesn't need to know which rows are visible.
- Rows leave it while it's in view; Stocks' rows never do.

## Decision

The Watchlist renders its rows in one card inside a Reanimated scroll view, with no virtualization. A removed row's slot animates its own height to 0 on the UI thread, so the rows below and the card's edge move in the same layout pass. Stocks stays on Legend List, as record 0001 decides.

## Why

- **The gap closes in one layout pass.** The rows below and the card's edge are laid out by Yoga on the UI thread from the slot's height, so they move together on every frame, with no handover between an animation and React. On both devices, the rows below sat against the closing slot within 0.5 points on every frame.
- **The card stays one shape.** One view draws the card's surface and corners and clips its rows, so removing the first or the last row never changes a corner. In Legend List each recycled cell draws its own slice of the card.
- **Legend List can't keep the slot filled.** When an item leaves its data, Legend List clears the item's container and moves it out of view in the same pass that repositions the others ([`react-native.mjs`](https://unpkg.com/@legendapp/list@3.9.1/react-native.mjs), `POSITION_OUT_OF_VIEW`), and `itemLayoutAnimation` animates only each container's `top`. Measured on device, a background gap of 62 points on iOS and 73 dp on Android opened inside the card the frame the row left the data, and the rows below slid into it.
- **Virtualization buys little here.** With at most 40 rows, all already subscribed, a plain scroll view mounts a bounded number of rows, and recycling, with the resets it requires, isn't needed.

## Validation

- **Plan 008's check,** on 2026-11-28, on the iOS 27.2 simulator (iPhone 18 Pro) and the Pixel_10_Pro emulator (API 37), with development builds: a middle row removed by swipe. Legend List's layout animation opened the gaps above; the card in a scroll view kept the slot filled, with nothing above moving and no gap. Plan 008 then measures every removal path and position frame by frame, and profiles release builds; its results are added here.
- **If a check fails** on the full matrix or the release profile, the work stops and Aitor chooses between another approach, a relaxed criterion or closing the gap at once.

## Alternatives considered

- **Legend List with `itemLayoutAnimation`,** record 0001's plan, set aside for the gap measured above.
- **Legend List with the rows below translated on the UI thread during the collapse,** then the data change. It keeps the per-cell card corners, and its handover from a translation to Legend List's positions would have to land in one frame, which nothing guarantees.
- **Reanimated's `exiting` and `layout` animations on rows in a scroll view.** The rows below and the card would each run their own transition from a snapshot of the old layout, so their sync depends on separate transitions starting together.
- **FlashList v2,** record 0001's fallback, which removes items the same way and also positions cells absolutely.

## Consequences

- **Every watched row mounts with the Watchlist,** and native tabs mount both tabs at launch, so up to 40 rows with their Skia sparklines mount at startup and re-render on their own ticks behind Stocks. Plan 008 profiles the cold start and the ticks with every stock watched; if the cost shows, the card renders its rows only once the tab is first focused.
- **Two list components** share the same row: `StockList` on Legend List and `WatchlistList` on a scroll view. The row, its swipe and its menus stay one implementation, and the rows' shared layout is measured from the whole market in both.
- **The removal runs on the UI thread from one call,** with no React state updates and no layout events during it, since a React commit in flight delays Reanimated's own commits.

## Revisit when

- The Watchlist can hold many more rows than the market's 40, such as a watchlist across asset classes.
- Legend List keeps a removed item's cell in place until an exit animation ends.
