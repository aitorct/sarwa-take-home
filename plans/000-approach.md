# 000: Approach

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-25 |
| Scope | The product, its architecture, and how the work is split into plans, sequenced, verified and delivered |
| Platforms | iOS and Android, at parity |
| Repository | Private, shared with the reviewers |

## 1. Reading the brief

The brief is short, so the decisions live in what it leaves open. Read as a rubric:

| The brief says | What it implies |
|---|---|
| Prices update live over a socket | The core technical problem is streaming many updates into a list without jank or wasted renders. |
| Chart across periods (1D, 1W, 1Y…) | History must agree with the live price, and switching periods must feel instant. |
| Star favorites, reflected in the app | One source of truth, visible from list, detail and a dedicated view, persisted across launches. |
| Code a team will keep building on | Clear module boundaries, written conventions, tests on the logic that matters, a pre-commit hook. |
| Mock it, but behave like the real thing | Real network semantics: latency, serialization, disconnects, reconnection, subscriptions. |
| AI preferred, commit your setup | The AI configuration is a deliverable, and so is evidence of judgment while using it. |
| The UI is yours | Product polish is evaluated: native feel on each platform, motion and microinteractions, states, accessibility, dark mode. |

Consequence: depth over breadth. Effort goes into the realtime pipeline, the architecture, and native-quality UI and motion for the three requested features on both platforms. No trading, auth or portfolio features.

### 1.1 The product

Two native tabs, Markets and Watchlist, each opening a stock detail screen.

- **Markets** lists every stock in the simulated market, ordered by market cap. The order stays fixed while prices tick, so rows don't move while the user reads or taps them. Each row shows a colored monogram, the symbol and name, the live price, the day change as a pill, and a star.
- **Stock detail** has a header with the stock's name, its live price and the change over the selected range, plus a star. Below it come the chart, with ranges 1D, 1W, 1M, 3M, 1Y and 5Y and press-and-hold scrubbing, then the 24-hour high and low, market cap, volume, sector and a short description.
- **Watchlist** shows the starred stocks in the same rows as Markets, most recently starred first. When it's empty, it explains how to star a stock.
- **Starring** works from a row's star, the detail header and the long-press menu, and every screen reflects the change at once. Unstarring in the Watchlist removes the row.
- **Long-press** on a row opens a menu to star or unstar the stock and to open it. On iOS the menu comes with a preview of the detail screen.
- **Connection state:** a banner shows when prices are reconnecting or offline, and prices that may be stale are marked.

The design spec defines each screen's hierarchy, states and interactions precisely, as described in section 4.

## 2. Deliverables

1. **Repository** with the app, the mock server, a README (how to run, decisions, workflow, and a map of the AI setup), this `plans/` folder, decision records in `docs/decisions/`, the committed AI setup and QA flows.
2. **Design spec**: UX foundations, visual direction and tokens, and complete mockups of the key screens for iOS and Android, made before implementation, exported into `docs/design/` and linked from the README. After implementation, the README shows the spec next to the finished app.
3. **Demo**: one screen recording per platform in the README, walking through the three features, live updates and the signature motion moments.

## 3. Decision: native chrome, shared content

**Decision:** navigation and controls are native on each platform. The live price list and the chart are shared React Native and Skia code carrying one brand.

- **Navigation** uses Expo Router's native tabs and native stack. iOS gets the system tab bar with Liquid Glass and large titles. Android gets the Material 3 navigation bar and top app bar.
- **Controls** come from Expo UI. The period selector, menus, bottom sheets and switches render as SwiftUI on iOS and Jetpack Compose on Android. Universal components come first; platform-specific trees live in `.ios.tsx` / `.android.tsx` files behind one component API.
- **The live list stays in React Native.** Rows update several times per second, and render isolation is easier to guarantee and profile in React than across a native host per row.
- **The chart stays in Skia, through Victory Native.** It needs custom drawing, scrubbing gestures and live appends, and no native component offers that on both platforms.
- **Icons** are SF Symbols on iOS and Material Symbols on Android, through `expo-symbols`.
- **Platform conventions are followed, not mirrored.** On iOS, long-pressing a row opens a native context menu with a preview. On Android it opens a menu, with ripples and edge-to-edge layout throughout. Haptics use each platform's system feedback patterns through Pulsar.
- Considered: Expo UI's virtualized `List` for the markets list. A spike, a short time-boxed experiment, measures how it handles frequent prop updates before it's adopted.
- Considered: one fully custom cross-platform UI. Set aside, because native chrome is what makes the app feel at home on each platform.

## 4. Decision: a design spec before implementation

**Decision:** the UI is designed before any product UI code, as a spec in Claude's *Design System* and *Design* artifacts, exported to `docs/design/`. The spec settles the decisions upfront: hierarchy, visual language, tokens, states and interactions. Implementation then confirms on device what only a device can judge: native chrome, motion, haptics and live data.

### 4.1 What the spec contains

1. **UX foundations**, written for each screen: the question it answers for the user, what is most prominent, its states and its interactions. A `product-manager` and a `product-designer` subagent draft them from the brief and the product section, and they're refined before any mockup is made.
2. **Visual direction and tokens** in the Design System artifact, with the core components previewed.
   - **Principle:** one brand, native chrome. The brand lives in color, numeric typography, the row design and the chart. Chrome follows Apple's Human Interface Guidelines and Material 3.
   - **References:** the clarity and restraint of Trade Republic, and the warmth, depth and motion of Revolut, brought to the current iOS and Android design languages:
     - a near-monochrome base with generous whitespace and large, confident numbers;
     - green and red reserved for performance;
     - a clean line chart with a soft gradient and no gridlines;
     - rounded, grouped cards and one bold accent color;
     - quick spring motion, and depth through blur rather than shadows;
     - colored circles for stock logos or monograms.
   - **Identity:** an original app name, palette and identity, with no third-party branding.
   - **Tokens:** light and dark colors, semantic up/down/neutral at WCAG AA contrast, type scale per platform with tabular numerals, spacing, radii, motion durations, curves and springs.
   - **Components:** stock row, change pill, star toggle, range selector, chart card with scrub tooltip, connection banner, skeletons, empty and error states.
3. **Complete mockups of the key screens** in the Design artifact. Each artboard settles a distinct set of decisions; combinations that would repeat them are covered by the tokens.

   | Mockup | Platform | Theme |
   |---|---|---|
   | Markets | iOS | Light |
   | Stock detail | iOS | Light |
   | Stock detail | iOS | Dark |
   | Stock detail | Android | Light |
   | Watchlist, filled and empty | iOS | Light |
   | Component states: skeleton, empty, offline banner, error | Both | Light |

   System chrome is layered over the designed content: a transparent status bar drawn as vector glyphs, glass tab bars and headers on iOS that blur the actual content behind them, and Material bars on Android. Every mockup therefore shows exactly the content that sits behind translucent chrome.
4. **The motion and haptics spec** from section 5, because motion is specified in writing and tuned on device.
5. **Text length:** key components are checked with Spanish strings, which often run longer than English.
6. **App icon and splash screen:** a simple mark used for both.

### 4.2 From spec to code

- **Tokens move into code once**, as Unistyles themes. From then on the code is the source of truth for tokens.
- **The first version is the design delivered with the project.** Until then the product keeps evolving, so a plan that changes the design updates the design system, the mockups and their exports in place, as [plan 009](009-brand-platform-polish.md) does, and git history keeps the earlier exports. From that delivery on, the spec keeps its version, and a structural change adds a new version of the affected artboard.
- **Screens are built to the spec.** Argent Lens settles details the spec leaves open, such as an accent shade or a gradient's opacity, by comparing variants on the simulator.
- **Refinements are deliberate and documented.** Small adjustments are recorded in the feature plan's Outcome section. Structural changes also update the affected artboard, so the spec stays a reliable picture of intent. Each refinement records its reason, such as how it feels on device, a platform convention, performance, or longer Spanish text.
- **The polish plan reviews every screen against the spec** on both platforms before submission.
- **The README's design section** shows the spec next to the finished app on both platforms and themes, with the main refinements and their reasons.

### 4.3 Tools and alternatives considered

- **Claude's Design System and Design artifacts were chosen.** They fit the AI-first brief, and Claude Code reads the design system when generating tokens, so the design-to-code handoff is part of the visible workflow.
- **Figma with Apple's and Google's official kits** offers the most faithful native components, including a glass effect. It would add a manual design tool next to an AI-first workflow, so the official kits serve as references for platform details instead.
- **Standalone Claude Design** (claude.ai/design) closes on 2026-12-14, so its links would stop working during review.
- **Mockups of every platform, theme and state** would repeat the same decisions across many artboards; the tokens already carry those variations.
- **Designing directly in the app** was set aside, because a spec settles the decisions before code and gives a clear reference to build and review against.
- **Sharing:** the design artifacts are shared by link so reviewers can check them, and every artboard is also exported as PNG or PDF into `docs/design/`, so the repository stays self-contained.

## 5. Decision: motion is part of the product

**Decision:** motion is designed and built with each feature, not added in a final pass. Every animation has a purpose, a token, a haptic pairing where it helps, and a reduced-motion fallback.

### 5.1 Principles

- **Purpose:** motion only explains change, such as what moved, what is live, or where something went.
- **Speed:** animations are short, interruptible, and run on the UI thread through Reanimated and Skia.
- **Platform feel:** spring settings are tuned per platform. Screen-to-screen transitions stay native, because custom ones work against each platform's conventions. Expo UI controls bring their own native motion.
- **Calm list, expressive detail:** rows update many times a second, so their motion stays subtle. The detail screen carries the signature motion.
- **Reduced motion:** every animation has a fallback, usually a cross-fade or an instant change.

### 5.2 Signature moments

| Moment | Motion | Haptic |
|---|---|---|
| Price tick in a row | A brief tint behind the price that fades, with no movement | None |
| Price in the detail header | Rolling digits; only the digits that changed move | None |
| Star toggle | The star fills with a small spring overshoot, in sync across list, detail and watchlist | Toggle feedback |
| Range switch | The indicator slides and the chart line morphs into the new shape | Selection |
| Chart scrubbing | The cursor follows the finger; the header shows the scrubbed price and springs back on release | Tick when crossing the high or low |
| Connection banner | Slides in, pulses while reconnecting, briefly shows "Live", then leaves | None |

Skeletons match the final layout and cross-fade into content, to avoid layout jumps while loading. Other secondary microinteractions are nice-to-haves: watchlist rows animating in and out, and a custom press animation on rows, beyond the platform's native highlight and ripple.

### 5.3 How it is built

- **Tokens:** durations, curves and spring configurations per platform, in `ui/motion`, next to the theme's color and spacing tokens.
- **Feedback map:** each interaction pairs a motion token with a Pulsar preset under one semantic name, so features ask for "toggle feedback" instead of a raw spring and preset.
- **Shared primitives:** an animated number with rolling digits and a change tint, built once in the foundation plan.
- **Spec:** the design system holds a motion and haptics page with the tokens and the table above, since static screens can't show motion.
- **Acceptance criteria:** each feature plan lists its microinteractions, written with the `motion-designer` subagent, so motion ships with the feature. Verification is described in section 8.

## 6. Decision: a real mock server, not in-app mocks

**Decision:** a small Node service in the same repo that serves REST and a WebSocket stream from a simulated market.

- "End to end" and "behave like the real thing" are best met with a real socket. Serialization, latency, disconnects and reconnection are then exercised by the actual client code.
- The client stays production-shaped, so moving to a real provider later is mostly an adapter change.
- Unit and component tests still run without a network, against a fake transport.
- Cost: two processes. Mitigated by one `pnpm dev` command that starts both, and by deriving the server host from the Expo dev server so simulator, emulator and device work without configuration.
- Real providers, such as Finnhub, Alpaca and Massive (formerly Polygon.io), were considered. They need API keys, have rate limits, and go quiet outside market hours, while the simulated market streams around the clock.

## 7. Architecture

### 7.1 Repository layout

pnpm workspace:

```
apps/
  mobile/          Expo app (Expo Router)
  mock-server/     Simulated market: REST + WebSocket
packages/
  contracts/       Zod schemas and TS types for REST payloads and socket messages
plans/             One plan per unit of work
docs/              Brief, decision records, design spec exports, AI workflow notes
.claude/           Settings, rules, project skills, subagents
.github/           Pull request template
CLAUDE.md          Guide for agents and contributors
```

### 7.2 Data flow

```
 mock-server                                         mobile
 ┌──────────────────┐   REST: list, detail, history   ┌──────────────────────┐
 │ price engine     │ ──────────────────────────────▶ │ TanStack Query cache │──▶ screens
 │ (seeded GBM)     │   WS: batched quote frames      │ MarketStream         │
 │ history builder  │ ──────────────────────────────▶ │   └▶ QuoteStore ─────│──▶ useLiveQuote(id)
 └──────────────────┘ ◀── subscribe / unsubscribe ──  └──────────────────────┘
```

### 7.3 Mock server

- **REST:** `GET /assets`, `GET /assets/:id`, `GET /assets/:id/history?range=1D|1W|1M|3M|1Y|5Y`.
- **Asset model:** the API is built around assets rather than stocks, so a new asset class such as crypto adds data, not endpoints. Each asset has a stable `id`, such as `AAPL` or later `BTC-USD`, separate from its display `symbol`, because tickers aren't unique across asset classes or exchanges. It also carries an `assetClass`, `stock` for now, plus its currency and price precision.
  - **Considered and discarded:**
    - **Endpoints per asset class**, such as `/stocks` today and `/cryptos` later. Every new asset class would duplicate its endpoints, contracts, socket messages and client code, and a watchlist mixing stocks and crypto would need several sources.
- **Socket protocol:** the client sends `subscribe` / `unsubscribe` with asset ids. The server answers with a snapshot, then batched `quotes` frames about every 100 ms, plus heartbeats. Messages are versioned and validated through `contracts`.
- **Price engine:** geometric Brownian motion (GBM), a standard model of random price movement, per asset with per-asset volatility. Ticks are rounded to each asset's precision and sent as decimal strings, as described in 7.8. A seeded RNG keeps tests deterministic. Tick intervals are irregular so rows don't pulse in sync.
- **History:** one seeded price series per asset, sampled at each range's resolution, so overlapping ranges agree: the last day of 1W matches 1D. Live ticks extend the same series, so every range ends exactly at the current live price.
- **Realism knobs:** env flags for latency, tick rate, and a chaos mode with random disconnects and dropped frames, to demonstrate and test reconnection.
- **Universe:** 30–50 well-known US stocks with name, sector, market cap and a short description. The market is open around the clock and labeled "Simulated".
- **Day change and ranges:** because the market runs around the clock, day change compares with the price 24 hours earlier, as crypto apps do, and 1D shows the last 24 hours. The list and the 1D chart share that reference price, so they always show the same change. Timestamps display in the user's time zone.
- **Stack:** Fastify with `@fastify/websocket`, tested with Vitest.

### 7.4 Mobile stack

Four principles guide every choice in the stack:

- **Libraries for generic problems.** Custom code only covers what is specific to this app.
- **In place from the start.** What a production app needs eventually, such as global state and theming, is adopted now, so colleagues follow one established pattern.
- **Stable releases only.** Production code depends on stable, maintained releases, never on a pre-release such as a beta.
- **Built for current React Native.** Every library must support the New Architecture and React Compiler, which the app uses from the first commit.

The main choices each have a record in [`docs/decisions/`](../docs/decisions/README.md) with the full reasoning and the alternatives considered, linked from the table.

| Concern | Choice | Why |
|---|---|---|
| Framework | Expo SDK 58 with React Native 0.88, New Architecture, TypeScript strict, development builds | Latest stable; native tabs are stable in this release. Continuous Native Generation (CNG) creates the iOS and Android projects on demand, so they stay out of the repo. |
| Navigation | Expo Router: native tabs (Markets, Watchlist) and native stack (`asset/[id]`) | System tab bars, large titles, deep links. |
| Native controls | Expo UI (`@expo/ui`) | SwiftUI and Jetpack Compose controls from one codebase. |
| Icons | `expo-symbols` | SF Symbols on iOS, Material Symbols on Android. |
| Server state | TanStack Query | Fetched data only: cache per `(asset id, range)`, prefetch on press-in, instant period switching. Ticks don't go through it; see the [live data record](../docs/decisions/0002-live-data.md). |
| Live quotes | Custom `QuoteStore` on `useSyncExternalStore` | Per-asset subscriptions: a tick re-renders only rows showing that asset. See the [live data record](../docs/decisions/0002-live-data.md). |
| Realtime client | `MarketStream` on React Native's built-in WebSocket | Connection state machine, backoff with jitter, heartbeat timeout, resubscribe on reconnect, pause in background, ref-counted subscriptions. Socket libraries were considered; see the [live data record](../docs/decisions/0002-live-data.md). |
| Client state | Zustand with `persist` | Global client state, starting with the watchlist: per-row selector hooks, access outside React, versioned migrations. See the [client state record](../docs/decisions/0003-client-state.md). |
| Storage | MMKV | Synchronous, so saved state is there on the first render. See the [client state record](../docs/decisions/0003-client-state.md). |
| Lists | Legend List v3 | Actively maintained, with opt-in recycling and built-in Reanimated support for animated rows. FlashList was considered; see the [lists record](../docs/decisions/0001-lists.md). |
| Charts | Victory Native, drawing with Skia | Line and area, press-and-hold scrubbing, line morphs between ranges. Validated in the 003 spike against five checks; see the [charts record](../docs/decisions/0004-charts.md). |
| Animation | Reanimated | Every animation in section 5 runs on the UI thread, including springs and layout animations. |
| Haptics | Pulsar (`react-native-pulsar`) | System feedback presets, such as selection, impact and notification, on both platforms. Calls work inside Reanimated worklets, which run on the UI thread, so scrubbing ticks fire there. |
| Styling | Unistyles 3, with typed, platform-aware theme tokens | Light and dark without re-renders, and variants for up, down and neutral tones. Validated in the 003 spike; see the [styling record](../docs/decisions/0005-styling.md). |
| Localization | i18next with react-i18next, and expo-localization | English and Spanish catalogs per feature, typed keys, device-language detection. See the [localization record](../docs/decisions/0006-localization.md). |
| Decimal math | big.js | Exact change, percent change and tick direction from decimal-string prices. See 7.8. |
| Validation | Zod via `contracts` | Runtime checks at the network boundary, shared types end to end. |
| Testing | Jest with jest-expo and React Native Testing Library for the app, Vitest for the server and contracts, Argent QA flows end to end | Each layer uses the standard tool for its runtime, and end-to-end flows come out of the same tool agents use to check their work. See the [testing record](../docs/decisions/0008-testing.md). |

Run path: development builds on both platforms with `expo run:ios` and `expo run:android`.

### 7.5 Realtime details

- Screens declare what they need. `useLiveQuote(id)` increments a ref-count. The stream sends `subscribe` on 0→1 and `unsubscribe` on 1→0, debounced.
- Rows subscribe only while they are visible and their screen is focused. Native tabs and the native stack keep hidden screens mounted, so rows on a hidden tab or under an open detail screen stop listening, and catch up from the store or the server's snapshot when they return. Viewability callbacks track visible rows, and the detail screen subscribes to its own asset.
- Watched assets stay subscribed for the whole session, so the Watchlist opens with live prices. The root layout wires the watchlist store to `MarketStream`, so `core` never imports a feature.
- Incoming frames are applied to `QuoteStore` in one pass. Listeners fire once per changed asset.
- A message that fails validation is dropped and logged, so one malformed frame never interrupts the stream.
- Rows are safe under list recycling, where careless reuse would tint a row in the wrong direction or carry a running animation over to another stock. `QuoteStore` records each asset's last tick direction and time; a row animates only when its own asset's price has just changed, and resets when recycling gives it a different asset, so a reused row never shows another stock's tint.
- Connection status is a hook that drives a banner ("Reconnecting…", "Offline") and marks stale quotes.
- On reconnect the stream resubscribes and the server sends a fresh snapshot, so no stale price survives a drop.
- Live ticks extend the 1D chart in place and move the last point of the other ranges, so every chart ends at the live price. Ranges refetch on focus when stale.

### 7.6 Code organization (mobile)

```
src/
  app/              Routes and the root layout; each route composes a feature screen
  features/
    markets/        List screen, row
    asset-detail/   Header, chart, period selector, stats
    watchlist/      Store, star toggle, screen
  core/
    api/            HTTP client, query keys, query hooks
    realtime/       MarketStream, QuoteStore, hooks
    config/         Env and host resolution
    storage/        MMKV instance and the Zustand storage adapter
    i18n/           i18next setup, plural rules check, device-language detection
    logging/        Leveled logger, silent in release builds
  ui/
    native/         Expo UI wrappers: one API, *.ios.tsx and *.android.tsx implementations
    theme/          Unistyles themes and tokens, platform-aware typography
    motion/         Motion and haptic tokens, feedback map, animated primitives
    ...             Shared primitives
  lib/              Locale-aware formatting and pure helpers
```

Each feature keeps its English and Spanish strings in its own catalog, loaded as an i18next namespace.

Boundaries, enforced with ESLint import restrictions:

- Routes import features. Features import `core`, `ui` and `lib`.
- Each feature exposes a public `index.ts`, and other features import only from it, for example the star toggle that markets and detail take from watchlist.
- `core` never imports a feature. App-wide wiring, such as keeping watched assets subscribed, lives in the root layout.
- Only `ui/native` may import `@expo/ui/swift-ui` or `@expo/ui/jetpack-compose`. Features stay platform-agnostic, and a wrong-platform import can't crash the app.

Naming: the domain type is `MarketAsset`, so it never collides with `expo-asset`'s `Asset` or the project's `assets/` folder. If a portfolio is added, holdings are called positions, so "assets" always means tradable things.

### 7.7 UX quality bar

- **Both platforms:** loading skeletons as described in section 5, empty watchlist state, errors with retry, pull to refresh, dark mode, English and Spanish, locale-aware formatting, and an RTL-ready layout as described in the [localization record](../docs/decisions/0006-localization.md).
- **Prices:** tabular numerals so digits don't jitter, with change motion as described in section 5.
- **Error handling:** data errors offer a retry. Each route has an error boundary that shows a recovery screen if a component fails while rendering.
- **Watchlist:** optimistic star toggle everywhere the stock appears, with haptic feedback.
- **iOS:** large titles, Liquid Glass tab bar, context menu with preview on long-press, Dynamic Type.
- **Android:** Material 3 components, edge-to-edge, ripples, long-press menu, system font scaling.
- **Accessibility:**
  - labels on rows, stars and a chart summary, verified through the accessibility tree;
  - color is never the only signal: changes carry a sign and an arrow next to green and red;
  - up, down and text colors meet WCAG AA contrast in both themes;
  - touch targets are at least 44 points on iOS and 48 dp on Android, the star included;
  - ticking prices are not live regions, so screen readers read the current price when a row gets focus instead of announcing every tick;
  - reduced motion is respected.

### 7.8 Numbers and decimals

**Decision:** money, prices and quantities travel as decimal strings and are computed exactly with big.js. Values that are naturally whole travel as integers. Plain JavaScript numbers appear only where exactness can't show, such as chart coordinates and animations.

- Precision is per asset, and each string carries exactly that many decimals.
- The app derives change and percent change, because chart scrubbing needs the same formula.
- The same format carries crypto later, from eight-decimal prices to 18-decimal quantities.

The [numbers record](../docs/decisions/0007-numbers.md) covers the float pitfalls this avoids, the wire format and the alternatives considered.

### 7.9 Security and privacy

- **No credentials or personal data.** The app has no accounts, and the watchlist holds only asset ids on the device.
- **Every inbound message is validated** against `contracts` before the app uses it.
- **Transport:** plain `ws://` and `http://` are allowed only to local development hosts. A production version uses secure WebSockets and HTTPS.
- **Storage:** MMKV holds non-sensitive preferences only. Tokens, once accounts exist, belong in the platform's secure storage: the iOS Keychain and the Android Keystore.

## 8. Quality and verification

Every plan that changes the app is verified on an iOS simulator and an Android emulator before it closes. The reasons for each testing tool are in the [testing record](../docs/decisions/0008-testing.md).

- **Unit tests (Jest, jest-expo):** QuoteStore, MarketStream reconnection with fake timers and a fake socket, ref-counting, formatters, chart transforms, decimal derivations and formatting edge cases, and the watchlist store's saving, loading and migration.
- **Component tests (React Native Testing Library):** a row updates on tick, a star shows in list, detail and watchlist, period switching, empty and error states. A fake transport and mocked API are injected through providers.
- **Server tests (Vitest):** engine determinism, history continuity with the live price, prices matching each asset's precision, protocol behavior.
- **End to end:** Argent QA flows for the core journeys on both platforms, committed to the repo.
- **Performance evidence:** the performance goals below are checked on both platforms, and the README summarizes what was checked and how.
- **Motion review:** each signature moment is checked on both platforms and tuned on release builds on the simulator and the emulator. [`motion.md`, section 6](../docs/design/motion.md#6-tuned-by-feel-on-a-physical-device) lists what a pass on physical phones would add, such as haptics felt.
- **Pre-commit hook:** formats and lints staged files only, so it stays fast.
- **Tooling:** ESLint flat config, Prettier, TypeScript strict, conventional commits.
- **Reproducible setup:** a pinned Node version, pnpm pinned through the `packageManager` field, the expected Xcode and Android Studio versions listed in the README, an `expo-doctor` check, and a `.gitignore` from the first commit.

Core journeys covered by QA flows:

1. The Markets list loads and prices change within a few seconds.
2. Open a stock, switch through every period, scrub the chart.
3. Star from the list, see it on detail and in Watchlist, unstar from Watchlist.
4. Stop the server and see the banner; restart it and see prices resume.

### 8.1 Performance goals

| Area | Goal | How it's checked |
|---|---|---|
| Live list | Scrolling stays smooth while prices tick. A tick updates only the rows that changed, not the whole list. | Argent's React profiler, on the iOS simulator and Android emulator |
| Interactions | Starring, switching ranges and scrubbing the chart feel instant, with no visible delay or stutter. | Hands-on on the simulator and the emulator, and screen recordings |
| Animations | The signature motion runs smoothly on both platforms, with no visible hangs or dropped frames. | Argent's native profiler: hangs on iOS, late frames on Android |
| Startup | The app opens straight into the Markets screen, and skeletons cover loading instead of the splash screen waiting for the network. | Hands-on, plus one run with the server delayed |
| Memory | Memory stays stable during a long live session, because quote and chart data are bounded. | Unit tests for the bounds, plus a profiler check on Android |

Smooth means a target of 60 fps on both the UI and JavaScript threads during scrolling and animations, with no visible hangs or dropped frames.

- **Builds:** render checks use development builds, where the React profiler runs. Smoothness and startup are judged on release builds, since development builds are slower.
- **Devices:** the app is built and reviewed on the simulator and the emulator, as reviewers run it. Feel on a physical phone, such as haptics, a ProMotion display and a mid-range Android phone, is listed in [`motion.md`, section 6](../docs/design/motion.md#6-tuned-by-feel-on-a-physical-device) for a pass on phones.
- **Headroom:** one run at a higher tick rate shows the design has room to spare.

**Outside these goals:**

- **JavaScript bundle size:** its main effect is on store download size, which applies once the app is distributed. Startup, where bundle size shows first, is covered above.
- **Battery use:** meaningful measurement needs long sessions on physical devices, and bounded work per tick already covers its main driver.
- **Low-end Android devices:** a device matrix belongs with a real release.

## 9. AI setup (committed)

- **`CLAUDE.md`:** product context, commands, architecture rules, conventions including translation and RTL-ready layout, definition of done, plan workflow. Conventions for a single area live in path-scoped rules instead.
- **Path-scoped rules in `.claude/rules/`**, next to Argent's rules file: each loads only when an agent works on matching files, such as the realtime rules for `core/realtime`, the Expo UI wrapper rules for `ui/native` and the server rules for `apps/mock-server`. This keeps `CLAUDE.md` short.
- **`docs/brief.md`:** the original brief, so every agent session can check scope against it.
- **Decision records:** `CLAUDE.md` points agents to the record for the area they're changing, and asks for a new record instead of a quiet change to a decision.
- **`.claude/settings.json`:** permission allowlist for workspace scripts, `plansDirectory: "./plans"` so plan mode writes here, format and typecheck hooks, enabled plugins.
- **Agents and skills:** subagents hold perspectives where judgment differs, such as product, design, motion and architecture. Skills hold repeatable procedures, such as planning, verifying on device and profiling. A long procedure can still run in its own subagent to keep context small.
- **Project skills in `.claude/skills/`:**
  - `write-plan`: template, numbering and lifecycle for plans and decision records, including closing a plan: its Outcome and AI notes, drafted from notes kept during the work and checked against the session transcripts.
  - `verify-on-device`: start server and Metro, launch with Argent on both platforms, reach a screen, check it by screenshot and accessibility tree.
  - `new-feature`: scaffold a feature folder that follows the conventions.
  - `perf-check`: the Argent profiling procedure for the list and the chart, built on Argent's profiling skills. It runs in a separate subagent to keep the main session's context small: profiler traces and render data are long, so only a ranked report comes back.
  - `charts`: the current Victory Native API and this app's chart patterns, because agents often mix it up with the older SVG-based Victory API.
- **Subagents in `.claude/agents/`**, each starting with a fresh context and reading the brief, `CLAUDE.md` and the relevant plan and records. They are read-only: they advise and draft, and the main session makes the changes.
  - `product-manager`: checks scope and product decisions against the brief, and drafts the UX foundations with the designer;
  - `product-designer`: a staff UI/UX product designer for screen hierarchy, states, interactions and platform conventions;
  - `motion-designer`: specifies and reviews motion and haptics, covering purpose, tokens, springs, choreography and reduced-motion fallbacks, while feel is judged on device by a person;
  - `staff-engineer`: challenges a plan's architecture and checks its technical claims against current sources;
  - `standards-reviewer`: checks a diff against `CLAUDE.md`, the plan's acceptance criteria and the relevant decision records, alongside Claude Code's built-in `/code-review`.
- **Third-party skills:** Expo's official skills, including its Expo UI skill, Callstack's React Native best-practices skills, and Unistyles' official version 3 skill, referenced so a fresh clone gets them.
- **Library docs for agents:** `CLAUDE.md` links Legend List v3's `llms-full.txt`, because version 3 is newer than most agents' training data.
- **Argent Lens:** enabled for the project, so design details the spec leaves open are chosen by comparing variants on the simulator.
- **Argent:** installed with `argent init --local`, so the MCP server, skills and rules arrive with `pnpm install` instead of living in one machine's global config.
- **`docs/ai-workflow.md`:** how the work was done, what was delegated and what was decided, where the AI was wrong and how that was caught, summarized from each plan's AI notes.
- **README's "Working with AI" section:** a map from each part of the setup to where it lives and why, and one paragraph on the loop: plan, agent review, implementation, verification on device with Argent, code review and outcome.

## 10. Workflow: one plan, one PR

1. Draft the plan in Claude Code plan mode; the agent explores and proposes.
2. Refine it: challenge decisions, cut scope, sharpen acceptance criteria. Plans that shape the architecture or the product are also reviewed by the `staff-engineer` and `product-manager` subagents.
3. Create the plan's branch and commit the plan first, with any decision records it adds, for example `docs(plans): add 005-realtime-client`.
4. Implement on that branch in small conventional commits.
5. Verify with typecheck, lint and tests, then with Argent on both platforms. Screenshots of each go in the PR.
6. Review the diff with Claude Code's built-in `/code-review` for correctness bugs and the `standards-reviewer` subagent for the project's conventions, acceptance criteria and decision records, then do a human pass and fix the findings.
7. Fill in the plan's **Outcome** section with what changed and why, and its AI notes, then merge.

Plan template: Context · Goal · Non-goals · Decisions (with alternatives) · Design · Tasks · Acceptance criteria · Verification · Risks · Outcome, with AI notes.

**Small changes:** a change that fits one small pull request and needs no architecture or product review, such as translating the stock descriptions, may go straight to a pull request without a plan, on a branch named for its commit type and scope, such as `feat/localized-descriptions`. It still follows steps 4 to 6, adds a decision record when it changes a decision, and writes its AI notes in the pull request, which links that record, if there is one, in place of a plan.

**AI notes:** each plan's Outcome records the agents and skills used, which suggestions were accepted, changed or declined and why, and any AI mistakes caught and how. They are noted as the work happens and finalized from the session transcripts, not from a summary of them. They name Aitor and the agent in the third person and say who raised each change: what the agent proposed, what Aitor challenged and what Aitor decided. `docs/ai-workflow.md` summarizes them in the same voice, together with the AI notes of pull requests made without a plan.

**Pull requests** follow `.github/pull_request_template.md`: the plan, the changes, verification with screenshots on both platforms, review findings and fixes, and AI notes summarized from the plan's Outcome. They are squash-merged with the PR title as a conventional commit message, so `main` gets one commit per pull request, and the pull request keeps every original commit.

**Decision records:** a plan is finished once its PR merges, while a decision holds until something replaces it, so lasting decisions live in `docs/decisions/` rather than in a plan. Small decisions stay in their plan, with their alternatives. Lasting ones, such as a library, protocol or data format, get a record, linked from the plan. A record is proposed with its plan and accepted with it. Accepted records aren't rewritten: a changed decision gets a new record that replaces the old one, and a spike's result is added to the record it validates.

Record template: Context · Decision · Why · Validation, where a spike applies · Alternatives considered · Consequences · Revisit when.

## 11. Plan sequence

| # | Plan | Main output | Size |
|---|---|---|---|
| 000 | Approach | This document | n/a |
| 001 | AI workspace | CLAUDE.md, `.claude/`, path-scoped rules, project subagents, Argent local install, plan and record templates, pull request template, brief | S |
| 002 | Design spec | UX foundations, visual direction and tokens, key-screen mockups for iOS and Android, exports in `docs/design/` | M |
| 003 | Foundation | Workspace, Expo app, tooling, pre-commit hook, theme and motion tokens, shared motion primitives, i18next with English and Spanish catalogs. Development builds running on both platforms, plus a spike validating native tabs and one Expo UI control on both platforms, and the checks for Victory Native (five), Unistyles (three) and Legend List (two) listed in their decision records | L |
| 004 | Contracts and mock server | REST, socket protocol, price engine, tests | M |
| 005 | Realtime client | MarketStream, QuoteStore, hooks, tests | M |
| 006 | Markets list | Live rows with price tint, long-press menus, connection banner, states, first profile | M |
| 007 | Stock detail | Chart with range morph and scrubbing haptics, rolling header price, native period selector, live 1D, stats | L |
| 008 | Watchlist | Zustand store saved to MMKV, star toggle motion, Watchlist tab | S |
| 009 | Brand and platform polish | Cobalt day and night palettes, the Biggest moves card on Stocks, company logos from the API, the corrected iOS header mockups and Android's large flexible app bar, the true minus sign, the app icon and splash screen, motion tuning, and a review of every screen against the design spec on both platforms and themes, covering accessibility and the reconnect experience | L |
| 010 | QA and performance | Argent flows on both platforms, and a check against the performance goals | S |
| 011 | Arabic and right-to-left | Arabic catalogs, ar-AE formatting with Western digits, a right-to-left layout that follows the app's language, Arabic text styles, and every screen checked in Arabic on both platforms | M |
| [012](012-visible-stock-subscriptions.md) | Stream quotes for the stocks on screen | Buffered quote subscriptions, Stocks retention on Watchlist, and market-wide movers on the existing WebSocket | M |
| 013 | Submission | README with the map of the AI setup, `docs/ai-workflow.md` summarized from the AI notes of the plans and of pull requests made without one, the demo and platform tours in English and Arabic, an animated banner, prebuilt binaries, final review | M |

002 runs in parallel with 003–005 and finishes before 006, the first plan that renders product UI. Its tokens replace the foundation's starter theme as soon as they are final. The spike in 003 exists so native-component and chart risks surface before any feature depends on them.

## 12. Scope

### 12.1 Core

- The three features with live data on iOS and Android at parity.
- Native navigation and controls on both platforms, as decided in section 3: system tab bars, native headers and Expo UI controls.
- The mock server, a persisted watchlist, README and the committed AI setup.
- Tests on the realtime logic, Argent QA flows for the core journeys, and the pre-commit hook.
- The signature motion moments from section 5, with haptics and reduced-motion fallbacks.
- Dark mode, following the system appearance.
- The reconnect and offline experience, through the connection banner.
- English and Spanish through i18next, with an RTL-ready layout from day one.
- An app icon and a splash screen on both platforms.
- Accessibility basics: color is never the only signal, contrast meets WCAG AA, touch targets are comfortable, and live prices work with screen readers.
- A route error boundary on every screen.
- A reproducible setup, with pinned toolchain versions and a quick start tested from a fresh clone.

### 12.2 Planned polish

- Platform-specific touches from the UX quality bar, such as long-press context menus with previews on iOS and long-press menus on Android.
- Accessibility refinements beyond the core basics.
- Performance evidence against the goals in 8.1.
- The brand refresh in [plan 009](009-brand-platform-polish.md): cobalt day and night palettes, the Biggest moves card, which answers the Stocks screen's own question, company logos served by the API, and Android's large flexible app bar.

### 12.3 Nice-to-haves

In the order they would be picked up. Once the core app was built, Aitor moved the right-to-left language to the top of the list:

1. **An RTL language such as Arabic or Hebrew:** a third catalog with right-to-left layout, verified on both platforms. The digit and chart-direction decisions in the [localization record](../docs/decisions/0006-localization.md) apply. Done as Arabic for the UAE in [plan 011](011-arabic-rtl.md).
2. **Motion on the splash screen:** a short animated handoff from the splash screen into the app.
3. **CI on pull requests:** typecheck, lint and tests on Linux runners. It reports on each PR but is not a required check, so it never blocks a merge.
4. **Secondary microinteractions:** watchlist rows animating in and out, and a custom press animation on rows, beyond the platform's native highlight and ripple.
5. **Opening offline with last known data:** the last stock list is cached in MMKV, so a cold start without the server shows the last known prices, marked as stale.
6. **Search on the Markets list**, using the native header search field.
7. **LIVE range:** a rolling real-time chart next to the fixed ranges. The brief doesn't ask for it, and it behaves differently from 1D or 1W, so it needs its own product and technical design. Revisited in the stock detail plan.
8. Sorting, watchlist reordering, home-screen widgets, and custom Liquid Glass surfaces beyond the system ones.

### 12.4 Out of scope

| Item | Why |
|---|---|
| Deploying the backend | The local server starts with one command and behaves identically on every machine, which suits a review better than a hosted service. |
| TestFlight and Play Store releases | The app is built for review, not distribution. Local builds give reviewers the same experience without store review cycles or a hosted backend. |
| Real market data | Covered by the mock server decision in section 6. |
| Authentication | Not in the brief; the watchlist is stored per device. |
| Order placement and portfolio | Not in the brief. Focus stays on depth and polish in the requested features. |
| Push notifications | They depend on a hosted backend and store builds, both outside this scope. |
| Translating company names | Names come from the server as the companies write them. Descriptions come in the app's language since [record 0015](../docs/decisions/0015-localized-descriptions.md). |
| Product analytics | Most valuable once real users and product questions exist. A typed event layer, with screen views taken from navigation, would be the plug-in point. |
| Crash reporting and monitoring | Quality is verified with tests, Argent profiling and QA flows. The app's logger, its route error boundaries and the realtime layer's connection events are where a tool such as Sentry would plug in. |

## 13. Risks

| Risk | Mitigation |
|---|---|
| An Expo UI component is missing or behaves differently on one platform | Universal components first, platform files second; fall back to a React Native component and record it in the plan. |
| Android parity slips to the end | Both platforms are part of every plan's definition of done. |
| Unistyles fails a spike check | Fall back to plain StyleSheet with a small theme hook; the style code barely changes. |
| Victory Native fails a spike check | Build only that piece as a custom Skia element on Victory's points, then consider react-native-graph, and build a fully custom chart only if a core moment is blocked. |
| The app can't reach the mock server | Derive the host from the Expo dev server; default to `localhost` on the iOS simulator and `10.0.2.2` on the Android emulator when no dev server is present; `EXPO_PUBLIC_API_URL` override; allow cleartext `ws://` to local hosts only. |
| Android's dynamic color overrides brand colors in native tabs | Set tab and indicator colors explicitly from the theme. |
| Reviewers hit native build problems on a clean clone | Pinned versions and a quick start tested from a fresh clone on both platforms. |
| Haptic feel can't be judged on simulators | Pulsar plays an audio stand-in there, development builds log each haptic, and Android's vibrator record counts them; [`motion.md`, section 6](../docs/design/motion.md#6-tuned-by-feel-on-a-physical-device) lists the feel checks for a pass on physical phones. |
| Legend List fails a spike check | Move that list to FlashList, a change to one internal component, since rows are recycling-safe. |
| A Legend List update introduces a regression | The version is pinned exactly and upgraded deliberately, with a list profile attached to the upgrade PR. |
| Motion work grows beyond its value | Signature moments come first, each with a clear definition of done; secondary microinteractions stay nice-to-haves. |
| Row motion turns noisy or costly under tick load | Tint only, no movement, throttled per row, and profiled with Argent. |
| Hermes lacks `Intl.PluralRules` on one platform | FormatJS polyfill with detection, loaded before i18next starts. |
| Spanish text breaks layouts | The design spec and QA check key screens in both languages; rows and buttons handle wrapping and truncation. |
| Adding an RTL language later forces rework | RTL-ready conventions in `CLAUDE.md` from the first commit, reviewed in every PR. |
| Float rounding shows a price or change a cent off, or differently per platform | Decimal strings on the wire, big.js for derived values, tone from the rounded value, and formatting tests on boundary cases. |
| Screens evolve during implementation | Refinements are deliberate and documented in each plan's Outcome section, structural changes update the artboard, and the polish plan reviews every screen against the spec. |
| Abstractions outgrow a small brief | Every abstraction earns its place with a stated reason in the README, and simplicity wins ties. |
| `plansDirectory` ignored at project level, a reported bug | Verify in 001; otherwise copy plans out of plan mode by hand. |

## 14. Outcome

Claude Code, called the agent below, wrote the first draft in one pass, and it was a starting point. Aitor then reviewed each major decision, challenging it in discussion, asking for the alternatives and having the facts checked against current sources before keeping it. Most sections changed substantially along the way, and the lasting decisions now live in [decision records](../docs/decisions/README.md).

### AI notes

- **Agents and tools:** the agent drafted and edited the plan, and checked facts against npm and official documentation. At Aitor's request, fresh staff engineer agents reviewed the performance goals and the list decision, and a staff engineer agent and a product manager agent reviewed the final draft. Those roles became the committed `staff-engineer` and `product-manager` subagents. A last fresh agent, reading as a senior React Native engineer new to the project, checked the plan and records for consistency and accuracy before acceptance.
- **Working pattern:** Aitor discussed decisions before edits, often telling the agent to check back before changing the plan. When a recommendation seemed weak, Aitor offered counterarguments and challenged it to see whether it held, and asked how confident the agent was. Big calls went to fresh-context review agents, and facts were checked against npm and official docs. Mechanical changes were verified too: Aitor asked for the move into decision records to be done cautiously, and scripts checked that every moved line and link landed intact. The same applied to the agent's own reporting: this Outcome was first written from a summary of the session, and Aitor had it rewritten from the full transcript.
- **Where the agent added most:** fast, broad comparisons of options with current release data, runnable examples such as the float pitfalls behind the decimals decision, the realtime design with per-asset subscriptions and recycling-safe rows, and the catches from the final review.
- **Decisions Aitor challenged, and where each landed:**
  - **Lists:** the first draft chose FlashList v2, citing Shopify's maintenance. Aitor pointed out that Shopify had announced its move to native in September 2026. When the agent then recommended switching, Aitor challenged that too: a widely used library that still works may well find a new owner, so uncertainty about its ownership might not justify a switch, and the drop-in argument could defend FlashList just as well. A staff engineer agent weighed both sides and found that no new steward had been named and the repository had merged one pull request since the announcement. That evidence outweighed Aitor's counterargument, and Aitor chose Legend List, with maintenance as the stated reason.
  - **Client state:** Aitor questioned the first draft's choice of Zustand: why not Legend State, whether benchmarks mattered, and whether a library was needed at all. Aitor's rule of no pre-release dependencies in production ruled out Legend State 3. The agent switched to a custom store, then reversed when Aitor asked how confident it was: a custom store broke the agent's own rule of using libraries for generic problems. Aitor asked for a full comparison and chose Zustand, the first draft's pick, now backed by that comparison and by Aitor's scalability argument: production apps keep adding global state, such as settings and preferences.
  - **Charts:** Aitor asked what had been considered besides Victory Native, which turned out to be a default pick. The agent then recommended a custom Skia chart, partly on a mistaken argument about Expo's Skia package. Aitor challenged that as overengineering that colleagues would have to maintain, which led back to Victory, the first draft's pick, now with a spike to validate it.
  - **Styling:** Aitor asked why the plan used plain StyleSheet rather than Unistyles. It turned out to be left over from an early Expo Go assumption that no longer applied, so the choice moved to Unistyles. Aitor then asked whether any other decision still rested on Expo Go, and none did.
  - **API shape:** Aitor asked how crypto would fit, since the endpoints were designed around stocks and crypto would have needed its own. That led to an asset-based API, and Aitor chose the name "assets" over the agent's proposed "instruments".
  - **Design:** Aitor raised the risk that upfront designs drift from the built app. The agent's first answer was to skip mockups and design in the app. Aitor pushed back: design decisions should visibly come before code, without days of design work, which led to the spec-first approach. Aitor also rejected placeholder chrome and pointed out that screenshots of native chrome can't work because Liquid Glass is transparent, which led to layered chrome. Aitor's question about designs drifting during the build led to the versioned spec with documented refinements.
  - **Performance:** Aitor raised that the plan set no performance bar, including for the frame rate of animations and transitions. The agent proposed one with a 120 fps target, and after a staff engineer agent review it added internal measures with no visible effect for users, such as one React commit per tick. Aitor pushed back that users can't perceive those, so the goals now track what users perceive. Aitor also pointed out that the tools in this setup, the simulators and React Native's performance monitor, can't measure above 60 fps, so the target is 60 fps on both the UI and JavaScript threads.
- **Gaps in the first draft that Aitor raised:**
  - motion and microinteractions as a designed system;
  - localization and RTL readiness, which the draft had set aside;
  - exact decimal handling and the crypto case;
  - the app icon and splash screen;
  - analytics and monitoring as explicit scope decisions;
  - the reasons behind the testing tools;
  - other essentials: since the draft had missed basics like those above, Aitor asked for a check of what else had been overlooked, and the agent found the day-change reference, finance-specific accessibility, error boundaries and a reproducible setup.
- **Scope corrections Aitor made:** CI moved from core to a non-blocking nice-to-have, with the pre-commit hook as the essential check. Prebuilt apps and a demo clip for every motion moment were dropped. Search, which the brief doesn't ask for, moved to the nice-to-haves. Native navigation moved from polish to core, and skeleton cross-fades from the nice-to-haves into the UX quality bar.
- **Factual errors caught:** the final review found a claim about Expo's guidance for Expo UI's list, the React version, two release dates and a Pulsar preset that doesn't exist. Aitor's question about the digits choice surfaced a sixth: Arabic's default digits depend on the region. The version, dates and preset were confirmed on npm and the digits against current locale data before fixing, and the list claim was removed.
- **Final review, with Aitor's calls:**
  - accepted: consistent scope tiers, public feature entry points, focus-aware subscriptions, one seeded history series per asset, softer wording for absolute claims, a product section, and plan 003 sized as large;
  - changed: moving the library comparisons out became decision records that keep the full reasoning, and a scope cut line became an ordered list of nice-to-haves;
  - declined: prebuilt app builds, since they would still need the local mock server, which the tested quick start already covers; and removing Spanish from core, since it is the early test of layout robustness.
