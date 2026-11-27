# 0001: Lists with Legend List v3

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-26 |
| Decided in | [000 Approach](../../plans/000-approach.md) |
| Validated by | The spike in plan 003 |

## Context

The Markets list shows 30–50 stocks whose prices update several times a second. The Watchlist shows the starred stocks and gains or loses rows as stars change. Both lists need to scroll smoothly on iOS and Android while prices tick.

## Decision

Both lists, Markets and Watchlist, use Legend List v3.

## Why

- **Both candidates, Legend List and FlashList, are built for fast, large lists**, and either handles this app's 30–50 rows comfortably. The list receives a fixed array of asset ids, and ticks go straight to each row's own subscription, so the list itself never re-renders on a tick. The choice rests on maintenance and on fit with the app's animated rows.
- **Maintenance decides it.** In September 2026, Shopify announced it is moving its own apps to native Swift and Kotlin. FlashList now receives only critical compatibility fixes while Shopify looks for a company to take over its long-term stewardship. As of November 2026, no new steward has been named, and the repository has merged one pull request since the announcement. Legend List v3 has been a stable release line since May 2026 and is actively developed, with frequent releases. For a codebase a team will keep building on, the actively maintained library is the sound starting point.
- **It fits the animated rows.** Recycling is opt-in in Legend List: the Markets list can reuse rows, while the Watchlist can keep each row mounted for enter and exit animations. Its Reanimated entry point animates neighboring rows into place. Those animations are a nice-to-have, and the 003 spike confirms them early so the list choice keeps them within reach. One library covers both lists.
- **Rows are recycling-safe by design**, as described in [plan 000, section 7.5](../../plans/000-approach.md#75-realtime-details), so either recycling mode is safe with live prices.
- **Same author as Legend State, different status.** Legend List and Legend State are separate libraries. Legend List v3 is a stable release line, while Legend State v3 is still a pre-release, so the rule against pre-release dependencies treats them differently.

## Validation

- The 003 spike checks fast scrolling with live price tints on an Android release build, and watchlist rows animating in and out on both platforms.
- **If a check fails,** that list moves to FlashList, a change to one internal component, since rows are recycling-safe.
- **Moved on 2026-11-27** by [plan 003, Decision 1](../../plans/003-foundation.md#1-each-check-runs-where-its-answer-is-used):
  - The fast-scrolling check opens plan 006, on an Android release build with live prices and one Skia sparkline per row, because rows have no tint ([plan 002, Decision 9](../../plans/002-design-spec.md#9-rows-update-in-place-with-no-tint)).
  - The check for watchlist rows animating in and out opens plan 008. Those animations are a nice-to-have, so if it fails, the rows close the gap at once and Legend List stays.

## Alternatives considered

- **FlashList v2 was considered:** a proven, pure-JavaScript list built for the New Architecture, widely adopted, and the version Expo SDK 58 bundles. It remains a drop-in alternative. Both libraries share a FlatList-style API and rows are recycling-safe, so moving a list to FlashList, for example once a company takes over its stewardship, touches one internal component.

## Consequences

- **Managing its risk.** Legend List has a single maintainer and a fast release pace. The version is pinned exactly and upgraded deliberately, with a list profile attached to the upgrade PR, and each feature's list sits behind one internal component.

## Revisit when

- A company takes over FlashList's stewardship and active development resumes.
- Legend List's maintenance slows down.
