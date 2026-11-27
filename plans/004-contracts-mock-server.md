# 004: Contracts and mock server

| | |
|---|---|
| Status | Done |
| Date | 2026-11-27 |
| Scope | The shared contracts for every REST payload and socket message, the mock server with its simulated market, realism knobs and development switches, their tests, the scripts that run them, and the first check that both devices reach the server |
| Depends on | [000 Approach](000-approach.md), [002 Design spec](002-design-spec.md), [003 Foundation](003-foundation.md) |
| Branch | `plan/004-contracts-mock-server` |

## Context

[Plan 000, section 6](000-approach.md#6-decision-a-real-mock-server-not-in-app-mocks) chose a real mock server over in-app mocks, so serialization, latency, disconnects and reconnection run through the app's actual client code. [Section 7.3](000-approach.md#73-mock-server) sets its endpoints, protocol, price engine and universe, and [section 7.5](000-approach.md#75-realtime-details) sets what the protocol must support: ref-counted subscriptions, snapshots on reconnect, and validation of every message.

[Plan 002](002-design-spec.md#hand-offs-to-later-plans) added four rows for this plan: `GET /assets` carries each asset's sector, 24-hour reference and a downsampled 1D series; development-only failure switches; the 24-hour fields moving forward; and a heartbeat at least every second. [`ux-foundations.md`](../docs/design/ux-foundations.md) names the states those switches reach, from a slow load and a failing range to an empty market and the server stopped at launch.

[Plan 003](003-foundation.md) left the workspace with `apps/*` and `packages/*` already listed, the pre-commit hook, the boundary rules for the app, and the `verify-on-device` skill, which this plan extends with the mock server. The `packages/` folder doesn't exist yet, and nothing in the app talks to a network.

## Goal

`pnpm server` starts a simulated market of 40 US stocks on the development machine, serving `GET /assets`, `GET /assets/:id`, `GET /assets/:id/history` and a WebSocket stream, with every payload defined once in `@markets/contracts` and validated against it in tests. Every state in the design spec that depends on the server can be reached through a switch. The iOS simulator and the Android emulator both reach the server from the app's own runtime, so plan 005 starts from known hosts, and the app's Metro and Jest already consume the contracts package.

## Non-goals

- `MarketStream`, `QuoteStore`, the API client, host resolution, `core/logging` and big.js, in plan 005. This plan records which hosts each device reaches, and the hand-offs say what 005 takes from it.
- Allowing cleartext traffic to local hosts in release builds, as [plan 000, section 7.9](000-approach.md#79-security-and-privacy) requires; plan 005 owns the app's network configuration.
- Any screen or component, so the gallery gains no section.
- A hosted backend, real market data and authentication, out of scope in [plan 000, section 12.4](000-approach.md#124-out-of-scope).
- Asset classes other than stocks. The contracts keep `assetClass` open, so crypto stays a future data change.
- CI, which stays a nice-to-have.

## Decisions

### 1. Packages ship TypeScript source, and Node runs it with type stripping

**Decision:** the mock server runs its TypeScript directly on Node 26.13.1, whose type stripping is stable and on by default ([docs](https://nodejs.org/docs/latest-v26.x/api/typescript.html)): `node --watch src/main.ts`, with no build step or runner. `@markets/contracts` ships its source too: its `exports` point at `./src/index.ts` and `./src/fixtures.ts` as plain targets, and every consumer compiles it with its own toolchain.

- **Each package's `tsconfig.json` enforces type stripping's rules,** so `tsc` and editors catch what Node would reject: `module` and `moduleResolution` set to `nodenext`, which requires file extensions in relative imports; `allowImportingTsExtensions` with `noEmit`, so those extensions are `.ts`; `erasableSyntaxOnly`, so no enums, namespaces or parameter properties; and `verbatimModuleSyntax`, so type imports say `import type`. TypeScript 6 would otherwise default to bundler resolution, where an extensionless import type-checks and then fails in Node ([TypeScript 6.0](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/)). There are no `paths` aliases, because Node doesn't read `tsconfig.json`.
- **Workspace links:** Node doesn't strip types under `node_modules`, and pnpm links `@markets/contracts` there. Node resolves the link to its real path in `packages/contracts/src`, outside `node_modules`; the docs don't say which path the rule checks, so the server's first task confirms it.
- **How plan 005's app consumes it, settled now:**
  - **Metro:** Expo SDK 58 configures Metro for workspaces on its own ([monorepos guide](https://docs.expo.dev/guides/monorepos/)), and Metro's resolver tries the exact path before adding extensions, so `./decimal.ts` resolves (`metro-resolver` 0.87.3, `resolveSourceFile` in `resolve.js`).
  - **Jest:** with no Babel config file, jest-expo passes `babel-preset-expo` inline, so it compiles files outside the app too, and the real path sits outside the `node_modules` that `transformIgnorePatterns` skips. Zod loads through its CommonJS build.
  - **TypeScript:** the app's `tsconfig.json` gains `allowImportingTsExtensions`, which its `noEmit`, inherited from `expo/tsconfig.base`, permits.
  - **This plan adds `@markets/contracts` to the app's dependencies,** with a Jest test that keeps that path working and a probe on both devices, so plan 005 changes no packaging.
- **Vitest** compiles TypeScript through Vite and accepts the same imports.

**Considered:**

- **tsx as a runner,** which accepts any TypeScript and extensionless imports. It adds esbuild and its install script for a job Node now does itself.
- **A build step with `tsc`,** closest to a production service. It adds build output, a watch process, and a build of `contracts` before every consumer runs.

### 2. The market is a function of time

**Decision:** each asset's price is a deterministic function of the seed and the time, anchored at a fixed date. The server reveals that function as the clock moves, so a restart, a `--watch` reload or a second machine with the same seed shows the same prices and the same history at the same moment.

- **The anchor:** each asset's universe price is its price at `2026-11-01T00:00Z`. Before the anchor, a geometric Brownian motion (GBM) walk runs backward every 5 minutes for 90 days, then daily for five years and two weeks. After it, the walk runs forward every 5 minutes up to the present at startup, then one 5-minute step at a time as the clock reaches each boundary.
- **The walk** is GBM in log space with each asset's annual volatility and trend, scaled to a 365-day year because the market never closes. Its state stays unrounded, and each stored point is rounded to the asset's precision, as [record 0007](../docs/decisions/0007-numbers.md) requires.
- **Ticks** fall inside each 5-minute bar at irregular times, with gaps drawn per asset around a mean set by its market-cap rank, from about 0.4 seconds for the largest to about 1.5 seconds, and never more than 4 seconds. Each bar's last tick falls within 2 seconds before the next boundary and carries that boundary's price; the next bar's first tick falls within 2 seconds after it. The price at any moment is the last tick at or before it, so every history point is a price that traded.
- **Every row looks live:** inside each bar, ticks follow a Brownian bridge from the bar's opening price to its closing price, at a volatility of its own, set per asset so its shown price changes every one to three seconds. The bar's endpoints, and so every grid point and every range, stay those of the walk, so daily moves stay between about 1% and 3%. Without it, a $25 stock at 20% volatility would move a cent only every 20 seconds or more.
- **Randomness:** pure-rand's xoroshiro128+ ([repository](https://github.com/dubzzz/pure-rand)), imported by subpath, with a Box–Muller transform on `1 − u`, since `uniformFloat64` can return 0. Each asset's walk has its own stream, and each bar's ticks a stream whose full state comes from a splitmix-style mix of the seed, the asset's id and the bar's index, through `xoroshiro128plusFromState`. Bars can then be built in any order, consecutive bars draw unrelated values, and a new asset changes no other asset's prices.
- **Startup and catching up:** startup builds ticks only for the last 25 hours of bars, which the 24-hour high and low need. A gap longer than that, such as a laptop waking from sleep, rebuilds the window the same way rather than replaying every tick.
- **Testable by construction:** tests pass the seed, the anchor and a fixed clock, and ask for any moment directly.

**Considered:** a market that opens at the universe's prices each time the server starts and simulates forward from there. It is a little less code, but each restart returns prices to their opening values and redraws the chart's shape, which shows in the stop-and-restart journey of [plan 000, section 8](000-approach.md#8-quality-and-verification).

### 3. One series per asset, sampled on nested grids

**Decision:** each range samples the same series on a grid of its own step. The steps divide each other and align to the Unix epoch, so wherever two ranges overlap, every point of the coarser one is also a point of the finer one: the last day of 1W matches 1D point for point. `contracts` exports this table, so plan 007 extends a live chart with the same steps.

| Range | Window | Step | Grid points |
|---|---|---|---|
| 1D | 24 hours | 5 minutes | 289, plus the 24-hour high and low when they fall between grid points |
| 1W | 7 days | 30 minutes | 337 |
| 1M | 30 days | 2 hours | 361 |
| 3M | 90 days | 6 hours | 361 |
| 1Y | 365 days | 1 day | 366 |
| 5Y | 1,826 days | 1 week | 261 or 262, as the window starts on a different weekday |

- **Every range starts** at the grid point at or before the start of its window and **ends at the current price,** stamped with the request's time and added after the grid points unless the request falls on one, so every chart ends at the live price, as plan 000 requires.
- **The 24-hour reference** is the 1D history's first point, so the list's change and the 1D chart's change share it exactly. It moves forward every 5 minutes with the window, and each quote carries its time, so the app knows when a loaded 1D chart or sparkline starts before the reference.
- **The 24-hour high and low** cover every tick from the reference to now, the reference included, through 5-minute bars that keep each bar's high, low, their times, and its volume. The 1D history adds those two ticks when no grid point reaches them, so the chart's highest and lowest points equal the high and low, as [`ux-foundations.md`, section 3](../docs/design/ux-foundations.md#3-stock-detail) requires for its labels and tiles.
- **The sparkline in `GET /assets`** samples the 1D points on a fixed 20-minute grid after the reference, with a start time, the step and 72 or 73 decimal strings. The row draws the quote's reference first, then these points, then the live price. Every sparkline point is a 1D point, and a refetch keeps the same shape, because the grid doesn't move with the reference.
- **Storage stays bounded with one rule:** 5-minute points for the last 91 days, collapsed into daily points as they age, which reach five years and three weeks back; and the last 25 hours of bars in a fixed ring of 300.

**Considered:** one fixed number of points for every range, such as 300, resampled on the server. Plan 007 already resamples every range to equal counts on the device while keeping the high and low, so resampling twice would blur the extremes the spec asks the chart to show.

### 4. Every quote is a full 24-hour ticker

**Decision:** each quote carries the price and its time together with the 24-hour reference and its time, the high, the low and the volume. The same `Quote` shape appears in `GET /assets`, `GET /assets/:id`, snapshots and quote frames, so `QuoteStore` takes every one the same way.

- The 24-hour fields move forward with each tick, and every asset ticks at least every 4 seconds, so a new reference reaches the app within 4 seconds of each 5-minute step, as plan 002's hand-off asks.
- Crypto exchanges, whose markets also run around the clock, stream the same fields with each ticker update: Coinbase's `ticker` channel ([docs](https://docs.cdp.coinbase.com/exchange/websocket-feed/channels#ticker-channel)) and Binance's 24-hour ticker stream, which also carries its window's start time ([docs](https://developers.binance.com/docs/binance-spot-api-docs/web-socket-streams#individual-symbol-ticker-streams)).
- A quote is about 140 bytes. With batching, 40 assets ticking around once a second come to a few kilobytes a second.

**Considered:**

- **A separate `stats` message every few seconds,** with quotes carrying only the price and time. Frames are smaller, but the app joins two messages per asset, and the high and low lag behind a price that passes them.
- **Only the fields that changed,** per connection. Frames are smallest, but the server tracks what each client has seen, and a dropped frame leaves the app with wrong values until the next change.

### 5. A versioned socket protocol, defined in record 0010

**Decision:** one socket at `/stream` carries JSON messages that each hold the protocol version `v: 1` and a `type`, validated by two Zod discriminated unions in `contracts`. [Record 0010](../docs/decisions/0010-market-api.md), the market API, holds the protocol together with the REST payloads, the error body and the sparkline's format, because they outlast this plan.

| Direction | `type` | Fields | Sent |
|---|---|---|---|
| Client | `subscribe` | `ids`: 1 to 100 asset ids | When an asset gains its first viewer, and for every subscribed asset after a reconnect |
| Client | `unsubscribe` | `ids`: 1 to 100 asset ids | When an asset loses its last viewer |
| Server | `snapshot` | `quotes`: the current quote of each known id in the request, possibly none | At once, for every `subscribe`, including ids already subscribed, so a resubscribe always gets fresh prices and every subscribe is acknowledged |
| Server | `quotes` | `quotes`: the latest quote of each subscribed asset that ticked since the last frame | About every 100 ms, only when one ticked |
| Server | `heartbeat` | `ts` | On connect, then every second on every connection, with or without subscriptions |
| Server | `error` | `code`, `message`, optional `ids` | For a message the server can't use; the connection stays open |

- **Liveness:** the heartbeat on connect is the first sign that a connection works, so a client with nothing subscribed knows it's connected without a snapshot. `HEARTBEAT_INTERVAL_MS` is a protocol constant in `contracts`, so the server and plan 005's dead-connection timeout use the same number. App-level heartbeats are needed because React Native's WebSocket can send a ping from JavaScript but never reports a pong. The server also sends protocol pings every 15 seconds, which the native sockets answer, and closes a connection that doesn't, so clients that vanish don't keep their subscriptions.
- **Unknown or malformed client messages** get an `error` and leave the connection open, so one bad message never costs a client its stream, matching the app's own rule of dropping and logging a bad frame. The server reads a small envelope, `v` and `type`, before the full message:
  - a binary frame, text that isn't JSON, or JSON that isn't a client message: `invalid_message`;
  - a message with another `v`: `unsupported_version`;
  - ids are checked one by one and deduplicated, so an id that's malformed or doesn't exist gets `unknown_asset` with those ids, while the others are subscribed and in the snapshot; one bad stored id never silences a whole watchlist;
  - an `unsubscribe` for an asset that isn't subscribed does nothing;
  - a message over 64 KB closes the connection with code 1009, through `ws`'s `maxPayload`.
- **Additive within a version:** Zod objects drop unknown fields, so new fields are additive, and a client drops a message of an unknown `type`. Sets that grow, such as error codes, sectors, asset classes and currencies, are strings with their known values exported, so a new value never fails a payload; `range` stays an enum, because clients only ask for ranges they know.
- **Slow clients:** a connection whose unsent data passes 1 MB is closed, so a client that stops reading can't grow the server's memory.
- **Closing:** a lost connection, from chaos or `/dev/disconnect`, is a `terminate()` with no close frame, as a dropped network looks to the client. On exit the server closes every socket with code 1001.

**Considered:**

- **The version in the URL,** such as `/v1/stream`, which lets one server serve two versions side by side. It can be added later without changing the messages, and the rule in `.claude/rules/contracts.md` already puts the version on each message.
- **Closing the connection on a malformed message,** with code 1008. A client bug would then look like a network failure, and the app would reconnect into the same error.
- **Ignoring malformed messages silently.** The client would get no signal to log.

### 6. REST payloads built from the same schemas

**Decision:** three endpoints, with shapes in `contracts`:

| Endpoint | Response |
|---|---|
| `GET /assets` | `{ assets: AssetListItem[] }`: every asset with its quote and sparkline, ordered by market cap as of the response, ties broken by id |
| `GET /assets/:id` | `AssetDetail`: the asset, its description and its quote |
| `GET /assets/:id/history?range=1D` | `{ id, range, points: { ts, price }[] }` |

- **The asset:** `id`, `symbol`, `name`, `assetClass` (`stock`), `currency` (`USD`), `precision`, `sector` and `marketCap`, the current price times the shares outstanding, as a whole-dollar decimal string as of the response. Ids are uppercase and URL-safe, so Berkshire Hathaway is `BRK-B` with the symbol `BRK.B`, the case that keeps ids and symbols apart.
- **The order follows market cap at each response,** so it always agrees with the market cap the detail screen shows. The spec already lets the order change on a refresh or a launch, and it holds while the screen ticks.
- **Sector is a code,** such as `technology`, from the 11 GICS sectors, and the app shows it from its English and Spanish catalogs. Names and descriptions stay English server content, as [plan 000, section 12.4](000-approach.md#124-out-of-scope) says, while a fixed set of 11 sectors translates cleanly.
- **Precision is checked where it's known:** the list and detail schemas check that every price in the payload has exactly the asset's decimals. History and socket payloads check the decimal format, and the server's tests check their precision against the universe. The checks sit on the outer schemas, because Zod 4 doesn't let `pick` or `omit` derive from a refined object.
- **Errors** share one body, `{ error: { code, message } }`, with the codes `not_found`, `invalid_range` and `unavailable` exported from `contracts`; `message` is English for logs and never shown. Any id that isn't a known asset, lowercase or malformed included, answers 404 `not_found` on both detail and history, before the range is checked, so a deep link to an unknown stock always opens Stocks. A missing or unknown range answers 400 `invalid_range`. Fastify's own not-found and error handlers answer with the same body.
- **Latency:** each response waits between half and one and a half times `LATENCY_MS`, 150 ms by default, so loading states show as they would on a phone network. `/health` and `/dev/*` answer at once.

**Considered:** returning bare arrays from `GET /assets`, which leaves no room for fields beside the list, such as paging, without a breaking change.

### 7. Handlers parse inputs with `contracts`, and tests validate every output

**Decision:** route handlers parse params, query strings and socket messages with the Zod schemas from `contracts`, and build responses typed with the inferred types. Tests validate every response and message the server sends against the same schemas, as `.claude/rules/mock-server.md` requires, so the server doesn't spend time validating its own output while it runs.

**Considered:** `fastify-type-provider-zod`, which turns Zod schemas into Fastify's route validation and serialization. Three routes with one query parameter don't need the extra dependency.

### 8. Development switches: environment flags, a control route and a command

**Decision:** plan 002's failure switches are environment flags, off by default, and a control route changes any of them while the server runs, so a flow can turn a failure on, see the error, turn it off and tap Try again without a restart that would also drop the socket.

| Switch | Effect | Reaches |
|---|---|---|
| `FAIL=list,history:1W` | Those targets answer 503 with the error body. Targets: `list`, `detail`, `history`, `history:<range>`, `stream`, which refuses the socket's upgrade, and `*` | The connected error, the detail's inline error, a failing range, a stream that fails while the list loads |
| `DELAY=list:5000,history:1D:3000` | Adds that many milliseconds to a target's latency, with the same targets as `FAIL`; with `FAIL`, the request waits and then fails | The slow load, a held skeleton, the dimmed chart, a slow server that answers with an error |
| `HIDE=PLD,NEE` | Those ids disappear: left out of the list, 404 on detail and history, `unknown_asset` on subscribe; `*` empties the market | The empty list, a starred stock missing from the list |
| `STALL=1` | Keeps open and new sockets open but sends nothing, heartbeats included; turning it off brings heartbeats back within a second | A connection that looks open but is dead |
| `CHAOS=1` | Drops connections about every 30 seconds each and 5% of quote frames, never heartbeats, from its own seeded stream | Reconnection under random failures |

- **Every switch changes at runtime** through `PUT /dev/switches`, which replaces them as JSON and logs the change, and `GET /dev/switches` reads them; `POST /dev/disconnect` drops every socket at once, as a lost network would. The routes answer only requests from the machine itself, `127.0.0.1` or `::1`, with IPv4 addresses that arrive in IPv6 form normalized; the Android emulator reaches the Mac through that loopback too, which is harmless. `POST` and `PUT` need a JSON body, so a web page on the Mac can't send them. The routes stay out of `contracts`, as plan 002 asked.
- **`pnpm market`** wraps them, so flows and agents don't hand-write `curl`: `pnpm market switches '{"fail":["history:1W"]}'`, `pnpm market switches` to read them, `pnpm market reset`, `pnpm market disconnect`, and `pnpm market tail AAPL MSFT`, which prints a socket's frames, using Node's built-in `fetch` and `WebSocket`.
- **Realism knobs,** from plan 000: `LATENCY_MS` (150), `TICK_RATE` (1, a multiplier for the headroom run in plan 000, section 8.1), the chaos rates `CHAOS_DISCONNECT_MS` (30000) and `CHAOS_DROP_RATE` (0.05), `SEED`, `PORT` (4000) and `HOST` (`0.0.0.0`). The server listens on every interface because plan 005 derives its host from Expo's network address, which also lets a physical phone on the same network reach it; the data is simulated and holds nothing private.
- **Flags** are parsed with a Zod schema local to the server, and a `.env` file in `apps/mock-server`, ignored by git, is read when present.
- **`GET /health`** answers 200, so scripts and the skill can wait for the server.
- **Tests stay in fake time:** the latency and delays go through a delay function that `buildApp()` takes, and the jitter draws from a seeded stream, because Fastify's `inject` can hang under fake timers.

**Considered:** environment flags alone, which need a restart for every change; and failure switches inside `contracts`, where they would become part of the app's API.

### 9. The workspace's checks extend to both packages

**Decision:** typecheck, lint, tests and the pre-commit hook cover both packages without new tools.

- **Typecheck:** each package has `typecheck: tsc --noEmit` on `tsconfig.base.json`, picked up by the root's recursive script. `contracts` has no Node types, so it can't use a Node API by accident; the server has `@types/node`. Tasks 2 and 9 confirm that TypeScript 6's default `rootDir` raises nothing when the server or the app checks `contracts`' source.
- **Tests:** each package has `test: vitest run`, picked up by the root's recursive script, so `pnpm test` runs Vitest for both and Jest for the app.
- **Lint:** the root ESLint config adds Node globals for the server, points the TypeScript resolver at all three packages' `tsconfig.json`, and uses rules from eslint-plugin-import, which eslint-config-expo already brings:

  | Case | Rule |
  |---|---|
  | `contracts` imports something other than `zod` | `import/no-extraneous-dependencies`, with `includeTypes`, against its `package.json`, which declares only `zod` |
  | `contracts` imports a Node module | `import/no-nodejs-modules` |
  | A package reaches another by a relative path | `import/no-relative-packages` |
  | A package imports a workspace package it doesn't declare, such as the app importing the server | `import/no-unresolved`, because pnpm's isolated layout leaves it unresolvable |

  The lint test from plan 003 gains a failing case for each, in a fixture with each package's `package.json`, a stub dependency and the new `tsconfig.json` files.
- **Pre-commit:** lint-staged already formats and lints every staged TypeScript file in the workspace; it needs no change.
- **Settings:** `.claude/settings.json` allows `pnpm server` and `pnpm market` without asking, like `pnpm test`, because they run the repository's own code against the local server.

**Considered:** a separate ESLint config per package, which would repeat the shared settings; and eslint-plugin-boundaries for the packages, whose element rules fit folders inside one source tree better than whole packages.

### 10. Both devices reach the server from the app's own runtime

**Decision:** a development-only probe, committed and then removed like plan 003's checks screen, imports `@markets/contracts` and, for each candidate host, fetches `GET /assets`, opens the socket, subscribes to `AAPL`, and validates the response, the snapshot and the first quote frame with the schemas, on Hermes. It also logs the Expo dev server's host from `expo-constants`, from which plan 005 derives the server's host. Argent reads the results from the app's log on both devices.

| Host | iOS simulator | Android emulator | Airplane mode cuts it (Android) |
|---|---|---|---|
| `localhost` | Expected to work: the simulator shares the Mac's network | Only after `adb reverse tcp:4000 tcp:4000` | Recorded; `adb reverse` likely tunnels past it |
| `10.0.2.2` | Not applicable | The emulator's alias for the Mac's loopback ([docs](https://developer.android.com/studio/run/emulator-networking-address)) | Recorded |
| The Mac's network address | Recorded | Recorded | Recorded |

- The results, with HTTP and WebSocket separately, go into the Outcome and become plan 005's starting point. The airplane-mode column matters because `ux-foundations.md` section 5.3 checks "You're offline" on the emulator with airplane mode on.
- **A lasting guard:** a Jest test in `core/api`, where plan 005's client will live, parses every fixture from `@markets/contracts/fixtures`, so a change to the package's packaging fails the app's tests.
- **`verify-on-device` gains a mock server step:** start `pnpm server` in the background with its log in the scratchpad, wait for `/health`, make it reachable from each device the way the probe found, reach each server-dependent state through the switch in the Design's table, and reset the switches at the end.
- Plan 004 has no screens, so the pull request shows each device's probe log in place of screenshots.

**Considered:** opening `/health` in Safari and Chrome on the devices. It shows network reach but not the app's, which follows its own network security settings and runs on Hermes.

### 11. The server is run in its own terminal, and says what it's doing

**Decision:** the documented path is `pnpm server` in one terminal, then `pnpm ios` or `pnpm android` in another, so stopping the server for the reconnect journey leaves Metro running.

- **`pnpm dev`** starts both through pnpm's `--parallel`, which runs the same `dev` script in each package, for later sessions. Metro then runs without a terminal, so its key commands are off, which the README says ([pnpm run](https://pnpm.io/cli/run)).
- **A startup banner** prints the local and network URLs, the seed, and every flag that isn't at its default, with any failure switch flagged plainly, so a forgotten `.env` never makes the app look broken without a hint. Changes through the control route print a line too.
- **Readable logs:** request logs move to `LOG_LEVEL=debug`, and the server prints one line for each socket that opens or closes, each switch change and each chaos disconnect, so `CHAOS=1` shows what it does even when the app recovers silently.
- **A taken port** exits with a message that names `PORT`.
- **`apps/mock-server/README.md`** lists the flags, the `pnpm market` commands and the app state each switch reaches.

**Considered:** `pnpm dev` as the only path, which ties the server's lifetime to Metro's.

## Design

### Layout

```
packages/contracts/
  package.json         @markets/contracts: ES modules, exports "." and "./fixtures" as TypeScript source, depends on zod only
  tsconfig.json        type stripping's rules, no Node types
  src/
    index.ts           the public API
    decimal.ts         Decimal, Price, decimalPlaces(), hasPrecision()
    asset.ts           AssetId, ASSET_CLASSES, SECTORS, MarketAsset
    quote.ts           Quote
    history.ts         Range, RANGES with each window and step, HistoryPoint, SampledSeries, SPARKLINE_STEP_MS
    rest.ts            AssetListItem, AssetListResponse, AssetDetail, HistoryResponse, ApiError, API_ERROR_CODES
    socket.ts          PROTOCOL_VERSION, HEARTBEAT_INTERVAL_MS, MAX_IDS_PER_MESSAGE, SOCKET_ERROR_CODES, Envelope, ClientMessage, ServerMessage
    fixtures.ts        one valid example of every payload and message, for tests in every package
    *.test.ts
apps/mock-server/
  package.json         @markets/mock-server: dev, start, cli, typecheck, test
  tsconfig.json        type stripping's rules, Node types
  README.md            flags, commands and the states they reach
  .env                 optional local flags, ignored by git
  src/
    main.ts            reads the flags, builds the market and the app, listens, prints the banner, closes sockets on exit
    cli.ts             pnpm market: switches, reset, disconnect, tail
    config.ts          the flags, parsed with a local Zod schema
    log.ts             the banner and one-line event messages
    app.ts             buildApp(): routes and the socket for a given market, clock, delay function and switches
    universe.ts        the 40 stocks
    engine/
      random.ts        seeded streams, the state mix and normal draws
      grid.ts          alignment to the epoch, from the ranges in contracts
      series.ts        each asset's 5-minute and daily points
      bars.ts          the 300-bar ring: ticks, high, low, their times, volume
      market.ts        quote, list item, detail, history and the ticks between two moments
      decimal.ts       minor units to decimal strings
    rest.ts            the three endpoints, /health, and the not-found and error handlers
    stream.ts          /stream: connections, subscriptions, batching, heartbeats, errors
    dev/
      switches.ts      the switches, from the flags, changed by the control route
      control.ts       /dev/switches and /dev/disconnect, for the machine itself only
      chaos.ts         random disconnects and dropped frames
apps/mobile/
  package.json         adds @markets/contracts
  tsconfig.json        adds allowImportingTsExtensions
  src/core/api/contracts.test.ts   parses every fixture through the app's Jest
```

Tests sit next to the code they cover. Vitest runs with its defaults, so neither package needs a `vitest.config.ts` unless one turns out to be required.

### Versions

The latest stable releases on npm, each older than pnpm's one-day minimum release age, pinned exactly like plan 003's.

| Package | Version | Where |
|---|---|---|
| `zod` | 4.6.7 | `contracts` |
| `fastify` / `@fastify/websocket` / `@types/ws` | 5.12.8 / 11.3.7, which brings `ws` 8.23.0 / 8.18.2, which `@fastify/websocket`'s types need | `mock-server` |
| `pure-rand` | 8.4.2 | `mock-server` |
| `vitest` / `vite` | 5.1.2, which supports Node 26 / 8.4.0, its peer, pinned so pnpm doesn't pick one | both |
| `typescript` / `@types/node` | ~6.0.3, held at the app's version while TypeScript 7 is newer / 26.6.11 | both / `mock-server` |

Any build script these bring gets reviewed and an `allowBuilds` entry, as in plan 003.

### The contracts

```ts
Decimal         = string matching ^-?(0|[1-9]\d*)(\.\d+)?$, never negative zero   // record 0007's machine format
Price           = Decimal, not negative
AssetId         = string matching ^[A-Z0-9-]{1,20}$
MarketAsset     = { id, symbol, name, assetClass, currency, precision, sector, marketCap }
                  // assetClass and sector: strings, known values exported; currency: ^[A-Z]{3}$; marketCap: whole dollars, as of the response
Quote           = { id, price, ts, reference24h, reference24hTs, high24h, low24h, volume24h }
                  // prices are Price, times and volume integers; low24h ≤ price, reference24h ≤ high24h
SampledSeries   = { start, step, points: Price[] }
AssetListItem   = MarketAsset & { quote: Quote, sparkline: SampledSeries }   // precision checked here
AssetDetail     = MarketAsset & { description, quote: Quote }                // precision checked here
HistoryResponse = { id, range, points: { ts, price }[] }                     // at least two points, in time order
ApiError        = { error: { code, message } }
Envelope        = { v, type }
ClientMessage   = subscribe | unsubscribe                                    // each { v: 1, type, ids: string[] }
ServerMessage   = snapshot | quotes | heartbeat | error                      // each { v: 1, type, ... }
```

Types come from `z.infer`. `@markets/contracts/fixtures` gives one valid example of each, which the contracts' tests check against the schemas, so plan 005's fake transport and the app's Jest guard start from payloads known to be valid.

### The universe

40 stocks across the 11 GICS sectors, listed in `universe.ts`, each with its id and symbol, name, sector, shares outstanding, its price at the anchor, annual volatility and trend, average daily volume, and a description.

| Sector | Stocks |
|---|---|
| Technology | AAPL, MSFT, NVDA, AVGO, ORCL, AMD, CRM, ADBE, INTC |
| Communication services | GOOGL, META, NFLX, DIS |
| Consumer discretionary | AMZN, TSLA, HD, MCD, NKE |
| Consumer staples | WMT, COST, PG, KO, PEP |
| Health care | LLY, UNH, JNJ, MRK, PFE |
| Financials | BRK-B, JPM, V, MA, BAC |
| Energy | XOM, CVX |
| Industrials | CAT, BA |
| Materials | LIN |
| Real estate | PLD |
| Utilities | NEE |

- **Names** follow one short style, such as "Apple Inc.", without share classes, which BRK.B's symbol carries, and under about 24 characters.
- **Descriptions** are one or two factual sentences written for this app, with no rankings or figures, so they don't go out of date.
- **Prices:** volatility runs from about 15% for the steadiest, such as KO and PG, to about 55% for the most volatile, such as TSLA. A few stocks have negative long-run trends, so long ranges show losses as well as gains. At least one price sits above $1,000, such as COST, so the list shows digit grouping, as in "1,034.56" and "1034,56 US$". Every price has two decimals; the tests also run a fixture asset with four, so precision is never assumed.
- **A one-off check** prints each stock's 5Y start, low and high for the default seed, and the universe is tuned until every past price stays above about $1 and the charts look plausible.

### The stream

- **One clock drives everything.** Every 100 ms the hub asks the market for the ticks since its last frame, keeps each asset's latest, and sends each connection the quotes of its subscribed assets, never one older than that connection's snapshot. Tick times come from the market, not from the timer, so a late timer delays a frame but never changes a price.
- **Heartbeats** go to every connection each second from a second timer, and right after it connects.
- **The timers are injected,** so tests advance the hub's frames and heartbeats by hand, with no real time.
- **Chaos and stall** act on the hub, and chaos draws from its own seeded stream, so a chaos test is repeatable.

### Reaching each state

How a flow reaches every server-dependent state in `ux-foundations.md`, for `verify-on-device` and plan 010's flows:

| State | How |
|---|---|
| First load and slow load, on Stocks and Watchlist | `DELAY=list:5000` |
| Refreshing, and a failed refresh with data on screen | A delay or `FAIL=list` set at runtime, then pull to refresh |
| Error while connected, with no data | `FAIL=list` at launch; clear it and tap Try again |
| Empty market | `HIDE=*` |
| A slow server that answers with an error | `DELAY=list:5000` with `FAIL=list` |
| Waiting for the connection, and the server stopped at launch | Launch with the server stopped, then start it |
| The stream fails but the list loads | `FAIL=stream` |
| Reconnecting | Stop the server, or `STALL=1` at runtime |
| Can't reach the market | The server stopped, or stalled, for 10 seconds or more |
| You're offline | Airplane mode on the Android emulator, on a host it cuts; iOS on a phone in plan 009 |
| Back to live | Restart the server, or clear `STALL` |
| A drop that recovers within 3 seconds | `pnpm market disconnect` |
| Detail opened from a row, with its skeletons held | `DELAY=detail:5000,history:1D:5000` |
| A cold deep link | `DELAY=*:5000`, then `markets://asset/AAPL` |
| A range not cached yet | `DELAY=history:1W:5000`, then 1W |
| A range failed while connected | `FAIL=history:1W` |
| A range not cached while offline | A long 1W delay, then stop the server |
| Detail failed, list cache present | `FAIL=detail` |
| Nothing cached, connection down | A cold deep link with the server stopped |
| Everything failed while connected | `FAIL=*` with a cold deep link |
| Unknown id | `markets://asset/ZZZZ`, which answers 404 |
| A starred stock missing from the list | `HIDE=<its id>` |
| A live price extending the high or low | Not reachable on demand; plan 007 covers it with a component test |

### Tests

| Package | Covers |
|---|---|
| `contracts` | The decimal schema accepts `0`, `189.23`, `-1.5` and `0.00000123`, and rejects `1e5`, `1,000.00`, `+1`, `1.`, `.5`, `01`, `-0`, ` 1` and the empty string; precision checks in the list and detail schemas; each fixture parses; a message with `v: 2`, an unknown `type` and a subscribe with no ids or 101 ids fail; unknown fields are dropped; an unknown sector, asset class or error code still parses |
| `mock-server`, engine | Same seed, anchor and clock give identical output, and another seed gives another market; consecutive bars draw unrelated first values; every price has the asset's decimals, for the fixture asset too; every range ends at the quote's price, as the same string, with the exact grid counts above; overlapping ranges agree at every shared time; the 1D history starts at the reference, at `reference24hTs`, and its highest and lowest points equal the high and low; `low24h ≤ price ≤ high24h` and `low24h ≤ reference24h ≤ high24h`; every sparkline point is a 1D point; across a 5-minute boundary, each asset's next quote carries the new reference and its time, equal to the first point of a 1D history taken after it, within 4 seconds; a market started earlier answers the same for the same moment, the restart case; tick gaps vary and never pass 4 seconds, across bar boundaries too; over 10 simulated minutes with the default seed, every asset's shown price changes at least every 3 seconds on average and never stays the same for more than 15; `TICK_RATE=5` gives about five times the ticks; after 30 simulated days the stored points and bars stay within their limits |
| `mock-server`, REST | Through Fastify's `inject`, with an injected delay function: every response validates against `contracts`; 40 assets ordered by market cap; 404 for unknown, lowercase and malformed ids, before a bad range's 400, each with its code; each switch target, alone and combined; latency draws between 75 and 225 ms at the default setting, and none for `/health` and `/dev/*`; the control route answers the machine itself and refuses any other address with 403, and its changes apply to the next request |
| `mock-server`, socket | Through `@fastify/websocket`'s `injectWS`, with no port open and the message collector attached in `onInit`, so the connect heartbeat isn't missed: a heartbeat on connect and one each second with no subscriptions; subscribe gives a snapshot of the known ids, an empty one when none are; quote frames carry only subscribed assets, at most one quote per asset, and stop after unsubscribe; every message sent validates against `ServerMessage`; a binary frame, malformed JSON, a non-message, `v: 2` and an unknown or malformed id each get their error and the connection keeps working; `FAIL=stream` refuses the upgrade; `STALL` sends nothing until it's cleared; `HIDE` ids get `unknown_asset`; `/dev/disconnect` and chaos terminate sockets, and chaos with one seed drops the same frames |
| `mobile` | The Jest guard parses every fixture from `@markets/contracts/fixtures` |

### Hand-offs to later plans

| Plan | Item |
|---|---|
| 005 | The capsule's start and recovery: "Connecting" ends on the first message, the heartbeat on connect; after a problem, "Live" returns with the snapshot when something is subscribed, and with the first heartbeat when nothing is, as on an empty Watchlist. The matching wording for `ux-foundations.md` section 5.3 is proposed in that plan |
| 005 | The dead-connection timeout from `HEARTBEAT_INTERVAL_MS`; a backoff capped at a few seconds, so the stop-and-restart journey reaches "Live" promptly; development builds log the URL they can't reach |
| 005 | `QuoteStore` notifies each subscriber on the fields it reads, so a tick that only changes the volume doesn't re-render a row |
| 005 | `GET /assets` items are validated one by one, and an invalid item is dropped and logged, as a bad frame is; `unknown_asset` for a watched id leaves it in storage, with no retry loop |
| 005 | Host resolution starts from Decision 10's results; on the Android emulator, a host that airplane mode cuts, so the "You're offline" check holds |
| 005, 006 | A sparkline draws the quote's reference, then the sparkline's points after it, then the live price; points before a reference that moved are trimmed |
| 006 | `HIDE=*` reaches the empty list; flows find rows by label, not position, because the order follows market cap; the BRK.B row opens `asset/BRK-B` with the title "BRK.B" |
| 007 | The open 1D chart refetches when `reference24hTs` moves, once every 5 minutes, and cross-fades to the new line as after a return from the background; the live chart extends with the steps in `RANGES` |
| 007 | An unknown sector code shows the name alone; `DELAY=history:1W:5000` reaches the dimmed chart; a live price extending the high or low is covered by a component test |
| 007 | For that plan to weigh: every quote is a full ticker and the list carries the market cap, so the stat tiles could render from the list cache on the first frame, leaving only About to wait for the detail, a refinement of `ux-foundations.md` section 3's states |
| 008 | `HIDE=<id>` reaches a starred stock missing from the list |
| 009 | A physical phone reaches the server on the Mac's network address |
| 010 | QA flows set switches through `pnpm market` and reset them at the end |
| 011 | The README's run path: `pnpm server` in one terminal, then `pnpm ios` or `pnpm android`; `pnpm dev` for later sessions |

## Tasks

0. Save this plan as `plans/004-contracts-mock-server.md` with status Accepted, with record 0010 for the market API, and update both indexes: `docs(plans): add 004-contracts-mock-server`.
1. Add `packages/contracts` with its schemas, constants, fixtures, tests and scripts: `feat(contracts): add the REST and socket schemas`.
2. Scaffold `apps/mock-server`: Fastify, the flags, the banner and log lines, the port message, `/health`, a clean exit, `pnpm server` and `pnpm dev`, and a first import of `contracts` to confirm type stripping through pnpm's link and that `tsc` reports no `rootDir` error: `chore(mock-server): scaffold the Fastify server`.
3. Extend typecheck, lint and the lint test to both packages: `chore(tooling): check the contracts and the mock server`.
4. Add the universe: `feat(mock-server): add the stock universe`.
5. Add the price engine, with its tests, and tune the universe with the one-off seed check: `feat(mock-server): add the price engine`.
6. Add the REST endpoints, with their tests: `feat(mock-server): serve assets and history`.
7. Add the socket, with the protocol tests: `feat(mock-server): stream quotes over the socket`.
8. Add the realism knobs, the switches, the control route, `pnpm market` and the server's README, with their tests: `feat(mock-server): add the realism knobs and switches`.
9. Add `@markets/contracts` to the app's dependencies, `allowImportingTsExtensions` to its `tsconfig.json`, and the Jest guard: `chore(mobile): depend on the contracts package`.
10. Add the probe and run it on both devices: `chore(dev): add the server probe`.
11. Remove the probe once its results are recorded: `chore(dev): remove the server probe`.
12. Extend `verify-on-device` with the mock server, and allow `pnpm server` and `pnpm market` in `.claude/settings.json`: `chore(ai): start the mock server in the device checks`.
13. Update `CLAUDE.md` (the commands, the records table, the packages' TypeScript rules) and `.claude/rules/contracts.md`, `mock-server.md` and `testing.md`, and add `apps/mock-server/.env` to `.gitignore` if task 2 hasn't: `docs: update the guide for the contracts and mock server`.
14. Close the plan: Outcome, Verification and AI notes, status Done, `plans/README.md`: `docs(plans): close 004-contracts-mock-server`.

## Acceptance criteria

- **Checks:** `pnpm typecheck`, `pnpm lint` and `pnpm test` pass from the root, and `pnpm test` runs both Vitest suites and the app's Jest suite, the contracts guard included. Lint fails when `contracts` imports a package other than `zod` or any Node module, when a package reaches another by a relative path, and when a package imports a workspace package it doesn't declare.
- **Running:**
  - `pnpm server` starts the server on port 4000, prints the banner with any switch that's on, restarts when a file changes, and exits with a message naming `PORT` when the port is taken;
  - `pnpm dev` starts it with Metro;
  - `GET /health` answers 200 within 3 seconds of starting, with the clock a year past the anchor.
- **REST:**
  - `GET /assets` returns 40 assets ordered by market cap as of the response, each with its quote and a sparkline of 72 or 73 points;
  - `GET /assets/BRK-B` returns the symbol `BRK.B`;
  - an unknown, lowercase or malformed id answers 404 `not_found`, and an unknown range 400 `invalid_range`;
  - every response validates against `contracts`;
  - at the default latency each response waits 75 to 225 ms, and the six ranges of one stock requested together all answer within 300 ms.
- **Prices and history:**
  - every price string has exactly the asset's number of decimals;
  - every range ends at the current quote's price, with the grid counts in Decision 3;
  - overlapping ranges agree at every shared time, and every sparkline point is a 1D point;
  - the 1D history starts at the 24-hour reference and its time, and its highest and lowest points equal the 24-hour high and low;
  - `low24h ≤ price ≤ high24h`, and `low24h ≤ reference24h ≤ high24h`;
  - across a 5-minute boundary, each asset's next quote carries the new reference and its time within 4 seconds;
  - a 1D history fetched before a restart and one fetched after agree at every shared time, and the price is the one the market had at that moment.
- **Liveness:** over 10 simulated minutes with the default seed, every asset's shown price changes at least every 3 seconds on average and never stays the same for more than 15 seconds; a client subscribed to the 8 largest assets sees a changed price within 1 second.
- **Socket:**
  - a connection gets a heartbeat at once and at least every second, with or without subscriptions;
  - subscribe answers with a snapshot, an empty one when no id is known; quote frames about every 100 ms carry only subscribed assets; unsubscribe stops them;
  - a malformed message, another version and an unknown or malformed id each get their error, and the connection keeps streaming;
  - every message validates against `contracts`.
- **Switches:** each switch in Decision 8 reaches its effect, from the environment and through `pnpm market` while the server runs, with no restart; `FAIL` and `DELAY` combine; the control routes answer only the machine itself.
- **Devices:** on the iOS 27.2 simulator and the Pixel_10_Pro emulator, the probe's fetch and socket succeed from Hermes for at least one host each, with every payload validated by `contracts`. The Outcome names, for each device, a host that works with no manual step, or says what plan 005 must add, and whether airplane mode cuts each Android host. Metro bundles `@markets/contracts` on both platforms.
- **AI workspace:** a fresh session following `verify-on-device` starts, stops and restarts the server, reaches it from both devices, and sets and clears every switch through `pnpm market`.
- **Docs:** record 0010 holds the market API; `CLAUDE.md`, the three rules and the server's README describe the packages as built.

## Verification

- **Commands:** `pnpm typecheck`, `pnpm lint` and `pnpm test` from the root, pasted into the pull request.
- **Protocol:** the socket and REST tests above, which validate everything the server sends against `contracts`.
- **By hand:** `pnpm market tail` on the 8 largest assets for one minute, checking batching, heartbeats and how often prices change; the six ranges of one stock requested together; each switch through `pnpm market`; a restart, comparing the price and history for the same moment.
- **On device with Argent:** the probe on both devices, read through `debugger-log-registry`, with airplane mode on the Android emulator for each host; the logs go into the pull request.
- **Fresh session:** a new general-purpose subagent follows `verify-on-device` from a cold start, as in plan 003.
- **Reviews:** `/code-review` and the `code-reviewer` subagent on the branch; findings fixed or answered in the pull request.

## Risks

| Risk | Mitigation |
|---|---|
| Node doesn't strip types in `contracts` when it's reached through pnpm's link | Task 2 checks it first; if it fails, the server runs through tsx and the packages keep their source |
| Metro, Jest or TypeScript in the app rejects `.ts` in `contracts`' relative imports | Tasks 9 and 10 check all three; Metro's resolver already tries the exact path first. If one fails, `contracts` drops the extensions and the server runs through tsx |
| Zod 4 behaves differently on Hermes | Its runtime check uses `new Function`, which Hermes supports; the probe validates real payloads on Hermes on both platforms before plan 005 depends on it |
| Startup grows with the time since the anchor and with `TICK_RATE` | Ticks are built only for the last 25 hours; the ready-time criterion is measured, and moving the anchor is a one-line change with the universe's prices |
| The in-bar volatility makes some stock's high and low look too wide | The seed check prints each stock's 24-hour range as well; the volatility is per asset and tuned there |
| `injectWS` or `inject` misbehave under fake timers | The hub's timers and the REST delay are injected, so the tests advance them by hand without faking Node's timers |
| Port 4000 is taken on a reviewer's machine | `PORT` changes it, the server's message names it, and plan 005's host resolution reads the same setting |
| The server listens on every interface | The data is simulated and holds nothing private; the control routes answer only the machine itself and need a JSON body, and `HOST=127.0.0.1` keeps the server local |
| The plan grows past its M | The first cuts, in order: the slow-client cutoff, the protocol pings, `GET /dev/switches` and the chaos rate flags |
| Vitest 5 is a recent major version | It is a stable release with Node 26 in its supported engines, with Vite pinned beside it; the suites use only its core API |

## Outcome

The contracts and the mock server are in place.

- **`@markets/contracts`** defines every REST payload and socket message with Zod, with the shared constants, fixtures and 66 tests. Node runs it as TypeScript source, and so do Metro and Jest in the app, with no build step.
- **`pnpm server`** starts a simulated market of 40 US stocks that is a function of the seed and the time. A restart, a reload or a second machine shows the same prices and history for the same moment.
- **What it serves:** the three REST endpoints and the socket, as record 0010 describes, with every development switch the design spec needs. `pnpm market` changes the switches while the server runs and prints what the socket sends.
- **Tests:** 114 Vitest tests cover the engine, REST, the socket and the switches, and validate everything the server sends against `contracts`.
- **The app** depends on `@markets/contracts`, with a Jest guard in `core/api`.
- **Both devices reach the server** from the app's own runtime, with every payload valid on Hermes. The results, which plan 005 starts from, are in the Verification table and record 0010.

The differences from the plan, and why:

- **A stock's `trend` is its walk's median growth, not an arithmetic return.** Run backward from the anchor, an arithmetic return lets volatility's drag inflate the past prices of volatile stocks: Boeing's five-year chart started at $2,048 for a $205 stock. As median growth, the expected paths look like real ones; Intel's five-year start lands near $57, close to its real price five years ago.
- **Tick gaps are drawn between 0.3 and 1.7 times each stock's mean, not from an exponential.** The exponential's long tail held the slowest stocks still for up to 17 seconds, against the 15-second criterion. Bounded gaps keep ticks irregular, and the longest stall became 9 seconds. Inside each bar, ticks move the price by about 1.6 cents rather than 1.2.
- **The default seed was chosen rather than the universe tuned by hand.** The agent scored the first 120 seeds by how far each stock's one- and five-year starts stray from its trend. Seed 105 keeps every stock within two standard deviations, with no past price below $16, and four high trends were eased: NVIDIA, Broadcom, Eli Lilly and AMD. Tesla sits about 60% above its anchor price four weeks in, a rare draw from an unbiased walk, checked over 240 paths.
- **The modules differ from the planned layout:**
  - bars and their ticks live in `engine/market.ts`, kept in a map pruned by index rather than a fixed ring;
  - chaos lives in the hub, in `stream.ts`;
  - `errors.ts`, `latency.ts`, `testing.ts`, `cli-args.ts` and `log.test.ts` were added.
- **`contracts` gained more than the sketch:**
  - `HistoryQuery`;
  - `Timestamp` and `WholeAmount`;
  - `RANGE_IDS`;
  - an exact `compareDecimals`, negatives included;
  - checks that each quote's price and reference lie between its low and high;
  - `invalid_request` among the API's error codes, because a request the server can't read gets it on any route.
- **The server reads `apps/mock-server/.env` in its own code,** shared with `pnpm market`. Node's `--env-file-if-exists` printed ".env not found" twice on every start, once for the watcher and once for the server.
- **Fastify's JSON logger is off.** The server prints one readable line per event, with requests only at `LOG_LEVEL=debug`.
- **The banner:**
  - it shows the seed and the Android emulator's `10.0.2.2`;
  - it leaves out link-local addresses;
  - when the server listens on one interface, it names that interface.
- **REST responses send `cache-control: no-store`,** so iOS's URL cache never serves an old list.
- **Every bad id answers 404 `not_found`,** a badly encoded or very long one included, through Fastify's `frameworkErrors`.
- **Shutdown is bounded.** It closes sockets with 1001, drops any that don't answer within a second, and drops requests still waiting out a delay.
- **The heartbeat stays at exactly one second.** Timer jitter put up to 1,003 ms between heartbeats. The agent recommended leaving it, offering a 900 ms interval as the alternative, and Aitor kept it.
- **Startup time is checked by hand,** because the testing rule keeps real time out of tests: 310 ms now, and 532 ms a year past the anchor.
- **Lint:**
  - `no-redeclare` is off for `contracts` and the server, where each Zod schema shares its type's name;
  - the server's imports are checked against its manifest, like `contracts`' imports;
  - the lint test's fixture gained a `package.json` for the app, which one import rule needs.
- **`verify-on-device` and the server's README** gained the steps a fresh session found missing: stopping the server, waiting for it, how long a switch change lasts, a log file per start, and the order to finish in.
- **Record 0010** gained the connection's rules plan 005 relies on, such as the close codes, pings and the slow-client cutoff, and `invalid_request`.

### Verification

| Check | Result |
|---|---|
| Commands | `pnpm typecheck` and `pnpm lint` pass; `pnpm test` passes 66 contracts tests, 114 server tests and 231 app tests |
| Lint rules | The lint test's 55 cases include a failing case for `contracts` importing a package other than Zod, importing a type from one, importing a dev dependency outside its tests, and importing a Node module; a package reaching another by a relative path; the server importing an undeclared package; and the app importing the server |
| Type stripping | `node src/main.ts` imports `contracts` through pnpm's link at runtime. `tsc` rejects an extensionless relative import and an enum in the packages. Neither the server nor the app reports a `rootDir` error when it checks `contracts`' source |
| Running | `pnpm server` listens on 4000, prints the banner, restarts on a file change, names `PORT` when the port is taken and names each invalid flag. `pnpm dev` started the server and Metro together, Metro without key commands. `/health` answers 200. The market started in 310 ms, and in 532 ms a year past the anchor. With a request waiting out a 60-second delay, the server exited 0.06 s after SIGINT |
| REST | Tests: 40 assets in market-cap order with 72 or 73 sparkline points; `BRK-B` returns `BRK.B`; 404 `not_found` for unknown, lowercase, malformed, very long and badly encoded ids, before the range; 400 `invalid_range`; every body valid against `contracts`; latency between 75 and 225 ms. By hand: `/assets` is 41 KB in 177 ms, Alphabet has passed Apple since the anchor, and one stock's six ranges requested together all answered within 250 ms |
| Prices and history | Engine tests cover determinism, a restart, unrelated bars, exact decimals including an asset with four and one with eight at $60,000, grid counts, ranges ending at the quote, overlapping ranges agreeing, the 1D reference and extremes, low and high ordering, sparkline points, and the reference moving within 4 seconds of each boundary. On the live server, a 1D history fetched before a restart matched one fetched after at all 289 grid points |
| Liveness | Over 10 simulated minutes, every stock's price changes at least every 3 seconds on average and never holds for 15, and the 8 largest change within every second. One live minute of `pnpm market tail` on the 8 largest: 487 quote frames about 123 ms apart, 60 heartbeats at most 1,003 ms apart, and price changes every 0.5 to 0.7 seconds |
| Socket | Through `injectWS`: a heartbeat on connect and every second, snapshots for every subscribe including an empty one, frames carrying only subscribed assets and stopping after unsubscribe, every error case with the connection kept, 1009 over 64 KB, 1001 on exit, the slow-client cutoff, pings, and every message valid. On the live server, `curl` upgraded with 101 and received a heartbeat at once, then every second |
| Switches | Tests cover each target alone and combined, `DELAY` adding to the latency, `HIDE` across the list, detail, history and subscriptions, `STALL`, `DELAY` and `FAIL` on the stream, `/dev/disconnect`, chaos dropping about its rate of frames and never a heartbeat, and the control routes answering only the machine itself with a JSON body. Every switch was also changed on the live server through `pnpm market` |
| Devices | See the table below. Metro bundled `@markets/contracts` for both platforms, 2,155 modules for iOS and 2,157 for Android, and the app's Jest guard parses every fixture |
| Fresh session | A fresh general-purpose subagent, following `verify-on-device`, started, stopped and restarted the server, reached it from both devices, and set and cleared every switch. It passed every step and reported six gaps in the skill and the README and four rough edges in `pnpm market tail`, all since fixed |
| Reviews | `/code-review` reported 4 bugs and 9 nits. The `code-reviewer` subagent found 1 must-fix item, this close, plus 6 should-fix items and 11 nits. Every finding was fixed, as the AI notes describe |

From the app's runtime on Hermes, with every payload validated against `contracts`:

| Device and setup | `localhost` | `127.0.0.1` | `10.0.2.2` | The Mac's network address |
|---|---|---|---|---|
| iOS 27.2 simulator | Works | Works | Not applicable | Works |
| Pixel_10_Pro emulator, API 37 | Refused | Refused | Works | Works |
| The emulator with `adb reverse tcp:4000` | Works | Works | Works | Not probed |
| The emulator in airplane mode, with `adb reverse` | Works | Works | Cut | Cut |

- **Hosts:** Expo's `hostUri` gave Metro's host: the Mac's network address, or `localhost:8081` once the development client was opened through `adb reverse`.
- **"You're offline":** `adb reverse` bypasses airplane mode, so the emulator's check reaches the server on `10.0.2.2` or the network address.
- **Cleartext:** iOS's settings allow local networking. Android allows cleartext traffic only in debug builds, so plan 005's release builds need a network security config.

### AI notes

- **Agents and tools:**
  - **Reviews of the draft:** the `staff-engineer` subagent checked every version and API against npm, package source and the official docs, with 28 findings. The `product-manager` subagent then checked scope and every server-dependent state in the spec, with 12 findings and 8 questions. They ran one at a time, and the agent brought both reviews to Aitor before changing the draft.
  - **Skills:** `write-plan` for the plan and record 0010, `verify-on-device` and Argent's tools for the device checks, and Argent's debugger to read the probe's results and run it again.
  - **Device checks:** the probe, and the airplane-mode run, used Argent's `restart-app`, `debugger-log-registry`, `debugger-evaluate` and `open-url`, with `adb` for port forwarding and airplane mode.
  - **Fresh session:** a fresh general-purpose subagent followed `verify-on-device` from a cold start and checked device reach from the app's runtime.
  - **Reviews of the branch:** `/code-review`, then the `code-reviewer` subagent, with the findings brought to Aitor before any fix.
- **Working pattern:** Aitor approved each task before the next began. The agent showed task 13's changes to `CLAUDE.md` and the rules before committing them; one smaller change to approved text that came with the review fixes, `invalid_request` in record 0010, was reported to Aitor after it was committed.
- **Decisions Aitor made, and where each landed:**
  - **After the draft reviews,** Aitor chose the agent's recommended option on four questions:
    - variance inside each bar so quiet stocks look live, rather than a one-cent bounce or leaving them quiet;
    - the reference's time in each quote, with the range table exported from `contracts`;
    - the list ordered by market cap as of each response;
    - every other finding applied.

    Aitor then approved the revised plan unchanged.
  - **Record 0010:** Aitor reviewed the agent's summary of the new record before it was committed, and later approved adding the connection's rules to it.
  - **Metro:** the probe found the running Metro unable to resolve the newly linked package, and Claude Code's safety check blocked the agent from stopping a Metro an earlier session had started. The agent asked, and Aitor chose a restart.
  - **The heartbeat:** the agent measured gaps of up to 1,003 ms and recommended keeping the one-second interval, offering 900 ms as the alternative. Aitor kept it as it is.
  - **The fresh-session findings:** Aitor chose to fix all ten, the agent's recommendation.
  - **The code reviews:** Aitor chose the agent's recommended option on four questions:
    - fix every finding;
    - add the connection's rules to record 0010;
    - move the startup check from the tests to Verification, as the testing rule asks;
    - make `compareDecimals` handle negative decimals rather than restrict it to prices.
- **Suggestions accepted, changed or declined, and why:**
  - **The agent's proposals Aitor accepted:**
    - Node's type stripping over tsx or a build step, with `contracts` shipping its source;
    - the market as a function of time, over a market that restarts at the seed's prices;
    - every quote as a full 24-hour ticker;
    - a versioned protocol in record 0010;
    - sectors as codes the app translates;
    - the universe of 40 stocks with `BRK-B` and `BRK.B`;
    - a probe in the app's own runtime;
    - two terminals as the documented run path.
  - **Settling the reviewers' disagreement:** the product manager wanted the sparkline to start at the reference, and the staff engineer noted that sampling from the reference shifts its points on every refetch. The agent proposed a fixed 20-minute grid, with the app drawing the quote's reference first, which meets both.
  - **What the product manager's review added:**
    - the `HIDE` switch and `FAIL=stream`, so every server-dependent state is reachable;
    - the liveness criteria;
    - heartbeat-based liveness for an empty watchlist, handed to plan 005;
    - the startup banner and readable logs;
    - the server's README;
    - the hand-offs table;
    - negative trends, and a price above $1,000 to show digit grouping.
  - **The agent's own additions:**
    - `cache-control: no-store`;
    - the `pnpm market` command, rather than hand-written `curl`;
    - the seed search, the median-growth trend and the bounded tick gaps.

    It also turned the probe into one that could run again from the debugger, which gave the airplane-mode results.
- **AI mistakes caught:**
  - **In the draft, by the staff engineer:**
    - `@types/ws` was missing, and Vitest's Vite peer would have installed unpinned.
    - The tsconfigs didn't enforce the `.ts` extensions under TypeScript 6's defaults.
    - pure-rand 8's API differs from what the draft assumed, and its plain seeding would have given consecutive bars nearly the same first draw.
    - React Native's WebSocket can send pings, though it never reports pongs, while the draft said it couldn't send them.
    - `injectWS` needs `onInit` to catch the heartbeat sent on connect, and fake timers can hang Fastify's `inject`.
    - `pnpm dev` runs Metro without a terminal.
    - One lint rule skips imports it can't resolve.
    - Two point counts were wrong.
    - Closed enums contradicted the plan's own promise that crypto would be a change of data.
  - **In the draft, by the product manager:**
    - the moving 24-hour window would have broken the spec's chart criterion;
    - two states were unreachable;
    - quiet stocks would have looked frozen;
    - an empty watchlist had no liveness signal;
    - the plan had no hand-offs table.
  - **During the work, by the agent:**
    - the volatility drag behind implausible five-year paths;
    - the exponential gaps behind long stalls;
    - its own test that 1D and 5Y always share a point, which isn't so;
    - a chaos test that would have passed with no drops;
    - a probe that reported a host twice;
    - `tail` misreading a dropped socket as unreachable;
    - an invalid key in its own `curl` check of the socket.
  - **By the fresh session:** six gaps in the skill and the README, and four rough edges in `tail`.
  - **By the reviews of the branch:**
    - `tail` dropped its first id without `--seconds`, a case the agent's live checks, all run with `--seconds`, never hit;
    - very long and badly encoded ids got Fastify's own bodies;
    - the command line ignored `.env`'s `PORT`;
    - shutdown could wait on silent clients;
    - `compareDecimals` was wrong for negatives, and a new test then caught a negative zero in its fix;
    - the probe's results weren't yet in the plan or the record.
  - **Commands outside the rules:** the fresh-session subagent ran `node --version` once, against the project's rule that `node` asks first. It changed nothing, and the subagent reported it.
