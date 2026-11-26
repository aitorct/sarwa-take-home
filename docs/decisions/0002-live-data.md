# 0002: Live data on the built-in WebSocket

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-26 |
| Decided in | [000 Approach](../../plans/000-approach.md) |

## Context

The mock server pushes batched quote frames over a WebSocket about every 100 ms. Every screen that shows a stock needs its live price, the connection has to survive mobile networks and background transitions, and a tick should re-render only the rows showing that stock.

## Decision

React Native's built-in WebSocket carries the stream, with two custom layers on top: `MarketStream` owns the connection and `QuoteStore` owns the prices.

## Why

- **Nothing is written from scratch at the protocol level.** React Native's built-in WebSocket carries plain JSON messages, the same shape real market feeds use. The custom code is two thin layers on top, shown in the data flow in [plan 000, section 7.2](../../plans/000-approach.md#72-data-flow).
- **`MarketStream` owns the connection**, because most of that work is specific to this app. Reconnecting with backoff is the smallest part; the rest is:
  - subscribing and unsubscribing as stocks appear on and leave the screen, and resubscribing after a reconnect;
  - a heartbeat that detects dead connections which still look open, common on mobile networks;
  - closing on purpose in the background and reopening on return;
  - the connection status behind the "Reconnecting…" and "Offline" banner;
  - validating every message against `contracts`.
- **`QuoteStore` owns the prices**, because they are pushed, not fetched. It applies each frame in one pass, notifies only rows whose stock changed, records each tick's direction and time, and tells `MarketStream` when a stock gains its first viewer or loses its last.

## Alternatives considered

- **Socket.IO** adds its own protocol on top of WebSockets, so the server must speak it too. The client would not carry over to real market feeds, which use plain WebSockets, and that works against "behave like the real thing".
- **React WebSocket hooks**, such as react-use-websocket, put each message into React state, so components re-render on every message. They also tie the connection to a mounted component, while the app needs one shared connection across screens, outside React.
- **Reconnect wrappers**, such as partysocket, are maintained and would be a reasonable choice, but they only cover the reconnect loop. Their automatic reconnecting would conflict with the deliberate close in the background, leaving two state machines to coordinate. The older reconnecting-websocket has had no release since 2020.
- **TanStack Query for ticks** is built for request and response. Its caching, staleness, refetching and retries don't apply to a stream and would all be switched off. Each cache write compares data and notifies subscribers, which suits occasional updates, not many per second. One cache entry for all quotes would notify every row on each tick, and one entry per stock would carry timers and retry logic for each. Query still loads the stock list with its last prices, the detail screen and chart history; the quote store takes over from those last prices.
- **A state library for quotes** would not remove the custom code. Zustand checks every subscriber on every update, which repeats many times a second here, so it holds client state only, as described in the [client state record](0003-client-state.md). Jotai, the closest fit, would still need the same batching, tick-direction and subscription logic. Legend State is ruled out by its version situation, as described in the [Legend State note](0003-client-state.md#legend-state-note-why-neither-version-fits).

## Consequences

- **Both layers run without React.** Tests drive them with a fake socket and fake timers, so drops, reconnects, heartbeat timeouts and background transitions are deterministic.

## Revisit when

- A screen needs thousands of updates per second, such as an order book, where fine-grained rendering starts to matter.
- A real market-data provider requires its own SDK or protocol. `MarketStream` would then wrap that client instead of the built-in WebSocket.
