# 0011: The stream decides when the market is reachable

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-27 |
| Decided in | [005 Realtime client](../../plans/005-realtime-client.md) |
| Validated by | The connection tests and the gallery's device checks in plan 005 |

## Context

The app reads the market over REST, through TanStack Query, and over a WebSocket, through `MarketStream`, as the [live data record](0002-live-data.md) decides. The server sends a heartbeat on every connection each second, as the [market API record](0010-market-api.md) describes, so the stream knows within seconds whether the market answers.

The design spec sets how the app behaves when it doesn't ([`ux-foundations.md`, section 1](../design/ux-foundations.md#1-shared-rules)):

- connection problems recover on their own, and no connection state has a button;
- content that can't load while the connection is down shows its skeleton, not a message, and loads on its own once the connection is back;
- "Try again" appears only when a request fails while the app is connected, after its automatic retries.

Problem states come from the stream, and the device's network only picks the wording: "You're offline" or "Can't reach the market" ([plan 002's hand-offs](../../plans/002-design-spec.md#hand-offs-to-later-plans)). TanStack Query needs to know the same thing, through its `onlineManager`, to pause retries while the market is unreachable and resume them when it's back.

## Decision

The stream's health decides whether the market is reachable, for the status capsule, the stale marks and TanStack Query alike. `onlineManager` is online while health reports no problem, and offline once a problem shows, after the 3-second grace period. Queries use `networkMode: 'offlineFirst'`; their retries continue without limit, a second apart, while the stream isn't live, and after 3 retries while it is live, the next failure ends in an error. `expo-network` only tells "You're offline" from "Can't reach the market".

## Why

- **It gives the spec's rules directly:**
  - a request that fails while the market is offline pauses its retries, so its skeleton holds still ([network mode](https://tanstack.com/query/latest/docs/framework/react/guides/network-mode));
  - `onlineManager` going online continues every paused retry at once, so content loads on its own when the stream is back;
  - failures while the stream is live count toward the 3 retries, so "Try again" appears only while connected.
- **The heartbeat measures the market itself,** every second, at no extra cost. The device's network can't: it can report a connection while the server is down, and report none while a local server still answers, as the Android emulator does through `adb reverse`.
- **One signal everywhere:** the capsule, the stale marks and the query layer never disagree about whether the market is reachable.

## Alternatives considered

- **`onlineManager` on the device's network,** TanStack Query's documented React Native setup with NetInfo or `expo-network` ([docs](https://tanstack.com/query/latest/docs/framework/react/react-native#online-status-management)). With the server down and the network up, queries would exhaust their retries and show errors with "Try again", against the spec's rule that connection problems recover on their own.
- **`networkMode: 'online'`,** which doesn't start a query at all while offline, so a list the server could serve would wait on a broken socket.
- **`networkMode: 'always'` with retries every few seconds,** which keeps every request independent of the socket, but polls a stopped server and resumes up to one retry delay after the stream is back rather than at once.
- **A separate health check,** such as polling `/health`. It duplicates the heartbeat with a second signal that can disagree with the stream.

## Consequences

- **Each query's first attempt runs even while the market is offline,** so a request the server can serve still succeeds when only the socket is down. Its retries wait for the stream: a request that fails once during an outage shows its skeleton until the stream is live again.
- **Only failures while the stream is live count toward the retry limit,** so a cold launch with the server stopped waits without an error for as long as it takes.
- **Mutations, when the app gains any, default to `networkMode: 'online'`** and wait for the market the same way.
- **The query layer reacts at once, and the screens follow the capsule.** `onlineManager` follows health with no delay, while the stale marks follow what the capsule shows, so a mark never clears while "Reconnecting…" is still on screen.
- **A network that blocks WebSockets but allows HTTP** loads every first request, while the capsule says the prices aren't live.

## Revisit when

- The app talks to a backend whose REST API and stream fail independently, such as separate services. Reachability would then need a signal per service.
- The app gains mutations that must reach the server while the stream is down, such as orders, which would set their own network mode.
