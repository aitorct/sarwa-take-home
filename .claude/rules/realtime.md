---
paths:
  - "apps/mobile/src/core/realtime/**"
---

# Realtime layer

`MarketStream` owns the connection and `QuoteStore` owns the prices. The reasons are in the [live data record](../../docs/decisions/0002-live-data.md), and the behavior in [plan 000, section 7.5](../../plans/000-approach.md#75-realtime-details).

- **Both layers run without React.** Hooks such as `useLiveQuote(id)` and the connection status hook are thin adapters on `useSyncExternalStore`. Ticks never go through TanStack Query or React state.
- **Subscriptions are ref-counted.** The stream sends `subscribe` when an asset gains its first viewer and `unsubscribe` when it loses its last, debounced so quick scrolls don't churn.
- **Rows listen only while visible and focused.** Watched assets stay subscribed for the whole session, wired in the root layout, because `core` never imports a feature.
- **Frames apply in one pass.** Listeners fire once per changed asset, never once per frame for every asset.
- **Every message is validated** against `contracts`. A message that fails is dropped and logged; it never throws out of the stream.
- **Rows are recycling-safe.** `QuoteStore` records each asset's last tick direction and time. A row animates only when its own asset's price has just changed, and resets when recycling gives it a different asset.
- **The connection is a state machine:** backoff with jitter, a heartbeat timeout for connections that look open but are dead, a deliberate close in the background and a reopen on return. Reconnecting resubscribes, and the server's fresh snapshot replaces any stale price.
- **Memory stays bounded.** Any buffer of quotes or chart points has a fixed limit, covered by a unit test.
- **Tests** drive both layers with a fake socket and fake timers, so drops, reconnects and timeouts are deterministic.
