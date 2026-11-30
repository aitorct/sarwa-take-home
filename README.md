<picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/design/exports/brand/banner-dark.png">
  <source media="(prefers-color-scheme: dark)" srcset="docs/design/exports/brand/banner-dark-animated.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/design/exports/brand/banner-light.png">
  <img alt="Markets: live stocks, a chart for every range, and a watchlist" src="docs/design/exports/brand/banner-light-animated.png">
</picture>

<p align="center">
  <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo_SDK-58-2E4BFF?logo=expo&logoColor=white">
  <img alt="React Native 0.88" src="https://img.shields.io/badge/React_Native-0.88-2E4BFF?logo=react&logoColor=white">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-2E4BFF?logo=typescript&logoColor=white">
  <img alt="iOS 26 and later" src="https://img.shields.io/badge/iOS-26+-2E4BFF?logo=apple&logoColor=white">
  <img alt="Android" src="https://img.shields.io/badge/Android-Material_3-2E4BFF?logo=android&logoColor=white">
  <img alt="English, Spanish and Arabic" src="https://img.shields.io/badge/EN_·_ES_·_AR-3_languages-2E4BFF">
</p>

<p align="center"><a href="#tours">Tours</a> · <a href="#arabic">Arabic</a> · <a href="#-run-it">Run it</a> · <a href="#-decisions">Decisions</a> · <a href="#-working-with-ai">Working with AI</a></p>

https://github.com/user-attachments/assets/28f2d51e-7eb7-4be6-aa52-f9e9fd1cb7eb

**Reviewing?** 2 minutes: the videos and the highlights · 10 minutes: [`docs/ai-workflow.md`](docs/ai-workflow.md), then [plan 007's Outcome](plans/007-stock-detail.md#outcome) with [pull request #8](https://github.com/aitorct/sarwa-take-home/pull/8) · Deep dive: [plan 000](plans/000-approach.md), the [decision records](docs/decisions/README.md), the [design spec](docs/design/README.md) and [`CLAUDE.md`](CLAUDE.md)

**By the numbers:** 17 decision records · 1,137 tests · 4 end-to-end flows

## ✨ Highlights

**Product and design**

- 📲 **Native on each platform:** Liquid Glass tabs and segmented control on iOS 26; on Android, Material 3's large flexible app bar and connected button group, through [two local Compose modules](apps/mobile/modules/).
- 🌊 **A calm list and an expressive detail screen:** rows update in place without flashing, and the detail screen carries the motion: rolling digits, ranges that morph, and a scrub with haptics. [Motion spec](docs/design/motion.md)
- 🔗 **One stock, one truth:** a tick reaches the row, the Watchlist and the long-press preview in the same commit, and a star set anywhere shows everywhere at once. [Starring behavior](docs/design/ux-foundations.md#51-starring)
- 📶 **Honest about the connection:** one quiet status capsule, driven by [the stream's health](docs/decisions/0011-market-reachability.md), with stale prices marked. No connection state has a button: the stream reconnects on its own.
- 🌍 **English, Español, العربية:** [Arabic](docs/decisions/0014-arabic-rtl.md) right to left with Western digits, a layout direction that follows the app's language, and [descriptions sent in that language](docs/decisions/0015-localized-descriptions.md).
- ♿ **Accessible:** a sign and an arrow beside every color, [AA contrast](docs/design/tokens.md) in both themes, ticking prices read on focus rather than announced, and the chart as one adjustable element.

**Engineering**

- ⚡ **Among list rows, a tick updates only those whose stock changed:** quotes live in a store outside React, split per asset into slices read through `useSyncExternalStore`, so the list itself never re-renders on a tick ([plan 005](plans/005-realtime-client.md#2-quotestore-keeps-each-assets-quote-in-three-slices)).
- 🧮 **Money stays exact:** prices travel as [decimal strings](docs/decisions/0007-numbers.md), computed with big.js and formatted by [FormatJS](docs/decisions/0009-number-formatting.md) without a float, with a true minus sign for every fall.
- 📈 **Charts on Skia:** [Victory Native 43](docs/decisions/0004-charts.md), each range drawn with 240 points so the line can morph between ranges; the morph, the scrub's cursor and its haptics run on the UI thread.
- 🧩 **Each library for a reason:** [Legend List v3](docs/decisions/0001-lists.md), maintained and safe to recycle while rows tick; MMKV on Nitro Modules for synchronous storage; Unistyles 3 for typed theme tokens; Reanimated 4 and Pulsar, so haptics fire from worklets; and React 19 with the React Compiler.
- 🧱 **Boundaries that hold:** [Zod contracts](packages/contracts/) shared by the app and the server, strict TypeScript, typed translation keys, and module boundaries and right-to-left rules enforced by lint.
- 🛰️ **A mock that behaves like a market:** a [seeded, deterministic market](apps/mock-server/README.md) with irregular ticks, a [versioned socket protocol](docs/decisions/0010-market-api.md), and runtime switches that fail, delay, hide, stall or drop any part of it.

**Refined on evidence**

- **A moving chart → a still one:** ticks move the header while the line stays put, as finance apps do; 0 changed chart pixels over 12 seconds of ticks ([plan 007](plans/007-stock-detail.md#outcome)).
- **A star button in every row → swipe to watch,** as in Mail, so dense rows keep fewer targets ([plan 002](plans/002-design-spec.md#10-rows-show-the-watched-state-and-watching-from-a-list-is-a-swipe)).
- **A tint on every tick → rows that update in place,** since a flash per second per stock was noise ([plan 002](plans/002-design-spec.md#9-rows-update-in-place-with-no-tint)).
- **Segmented buttons with checkmarks → Material 3's connected button group,** rendered through a local module once the emulator showed Expo UI's version reading like a filter ([plan 003](plans/003-foundation.md#ai-notes)).
- **14 late frames → none:** resting sparklines dropped their shared values after a release profile traced Android's late frames during Watchlist removals to Skia redraws ([plan 008](plans/008-watchlist.md#outcome)).

## 📱 Screens

The design spec came first, and the app was built to it; both ship as v1. The spec lives in [`docs/design/`](docs/design/README.md), with its [design system](https://claude.ai/artifact/3eXEM19eUHrM6nH2j19EyU) and [mockups](https://claude.ai/artifact/S6AxbqfBrABGNyQCetfz1i).

<table>
  <tr><td colspan="4" align="center"><b>Design spec, before the code</b></td></tr>
  <tr>
    <td><img src="docs/design/exports/mockups/stocks-ios-light.png" alt="Stocks on iOS in light, from the design spec" width="180"></td>
    <td><img src="docs/design/exports/mockups/stock-detail-ios-light.png" alt="Stock detail on iOS in light, from the design spec" width="180"></td>
    <td><img src="docs/design/exports/mockups/stocks-android-dark.png" alt="Stocks on Android in dark, from the design spec" width="180"></td>
    <td><img src="docs/design/exports/mockups/stock-detail-android-dark.png" alt="Stock detail on Android in dark, from the design spec" width="180"></td>
  </tr>
  <tr><td colspan="4" align="center"><b>The app, as it ships</b></td></tr>
  <tr>
    <td><img src="docs/screenshots/013-submission/stocks-ios-light.png" alt="Stocks on iOS in light mode" width="180"></td>
    <td><img src="docs/screenshots/013-submission/detail-ios-light.png" alt="Apple detail on iOS in light mode" width="180"></td>
    <td><img src="docs/screenshots/013-submission/stocks-android-dark.png" alt="Stocks on Android in dark mode" width="180"></td>
    <td><img src="docs/screenshots/013-submission/detail-android-dark.png" alt="NVIDIA detail on Android in dark mode" width="180"></td>
  </tr>
</table>

<details>
<summary>Watchlist, Spanish and larger text</summary>

| Watchlist on iOS | Watchlist on Android | Spanish on Android | Largest Dynamic Type on iOS |
|---|---|---|---|
| <img src="docs/screenshots/013-submission/watchlist-ios-light.png" alt="Apple and Microsoft on the Watchlist" width="180"> | <img src="docs/screenshots/013-submission/watchlist-android-dark.png" alt="Three watched stocks in dark mode" width="180"> | <img src="docs/screenshots/009-brand-platform-polish/detail-android-dark-es.png" alt="Stock detail in Spanish" width="180"> | <img src="docs/screenshots/013-submission/watchlist-ios-largest-text.png" alt="Watchlist rows at the largest iOS text setting" width="180"> |

</details>

<sub>Prices are simulated. The logos identify the companies and belong to their owners, as [their sources](apps/mock-server/logos/SOURCES.md) record.</sub>

## Tours

Start with an empty Watchlist, add stocks three ways, scrub a price chart and switch to dark mode. Each tour ends on Stocks as live prices resume after an outage. [MP4 files for the demo and all four tours](docs/design/exports/videos/).

| iOS | Android |
|---|---|
| <video src="https://github.com/user-attachments/assets/bb478e11-4c7f-4969-8376-041040e3d2c4" controls></video> | <video src="https://github.com/user-attachments/assets/323946d0-f6eb-48d1-8ba3-a1f90cbff872" controls></video> |

## Arabic

The tabs, swipe actions and menus follow Arabic reading direction. Prices use Western digits, and time on the chart still runs from left to right. [Arabic design decisions](docs/decisions/0014-arabic-rtl.md)

| iOS · العربية | Android · العربية |
|---|---|
| <video src="https://github.com/user-attachments/assets/b14b6e25-861d-4c3c-add8-d17e8d625877" controls></video> | <video src="https://github.com/user-attachments/assets/de2de7b0-30b9-4ffe-9a3e-29d58c4f507d" controls></video> |

<details>
<summary>Arabic screenshots</summary>

<img src="docs/screenshots/013-submission/stocks-ios-arabic.png" alt="Stocks and its tab bar in Arabic on iOS" width="200"> <img src="docs/screenshots/013-submission/detail-android-arabic.png" alt="NVIDIA detail with an Arabic header and a left-to-right chart on Android" width="200">

</details>

## 🚀 Run it

You need macOS with [nvm](https://github.com/nvm-sh/nvm), Xcode 27.2 with an iOS 26 or later simulator, and Android Studio 2025.3 with an emulator (checked on API 37), with `ANDROID_HOME` and `JAVA_HOME` set as [`CLAUDE.md`](CLAUDE.md#commands) lists.

```sh
nvm install && npm install -g pnpm@12.23.0 && pnpm install
pnpm server     # terminal 1: the simulated market on port 4000
pnpm ios        # terminal 2, with a simulator booted; or pnpm android, with an emulator running
```

The prebuilt iOS simulator app and Android APK are scheduled for the [releases page](https://github.com/aitorct/sarwa-take-home/releases) after the submission merges.

**Things to try:**

| Try | What you'll see |
|---|---|
| Swipe a row toward the trailing edge, or tap the star on a stock's screen | It joins the Watchlist, and its star shows everywhere at once |
| Long-press a row | The row's menu, and on iOS the week's preview |
| Press and hold the chart, then slide | The price at any moment, with haptics at the high and low on a phone |
| Switch the system to dark | The theme follows, live |
| `pnpm market switches '{"stall":true}'` | "Reconnecting…", then "Can't reach the market" with prices marked stale; `pnpm market reset` brings it back |
| `pnpm market switches '{"fail":["history:1W"]}'`, then pick 1W on a stock you haven't opened | "Couldn't load this period" with Try again, after a few retries, while the header stays live |
| `pnpm market switches '{"delay":{"list":3000}}'`, then quit and reopen the app | Skeletons for 3 seconds, fading into the rows |
| `pnpm market disconnect` | Nothing, by design: the stream reconnects within the 3-second grace, so prices keep ticking |
| `xcrun simctl openurl booted markets://gallery` | Every shared component in every state, on a development build |

Each `switches` call replaces the last one, and `pnpm market reset` turns them all off.

<details>
<summary>Spanish and Arabic</summary>

- **iOS:** Settings › Apps › Markets › Language, or `xcrun simctl launch booted com.aitorct.markets -AppleLanguages "(ar)" -AppleLocale ar_AE`.
- **Android:** `adb shell cmd locale set-app-locales com.aitorct.markets --locales ar-AE`, or `es-ES`.

The layout direction follows the app's language, not the phone's. A change of language applies when you return to the app, which reloads once to flip the direction. The Arabic copy follows Apple's Arabic terms; the agent wrote it and reviewed it on screenshots of every screen ([plan 011](plans/011-arabic-rtl.md#9-the-agent-writes-and-reviews-the-arabic-copy)).
</details>

<details>
<summary>More commands</summary>

| Command | What it does |
|---|---|
| `pnpm dev` | The server and Metro together, without Metro's key commands |
| `pnpm typecheck`, `pnpm lint`, `pnpm test` | Every package's checks |
| `pnpm e2e --platform ios` | The four Argent flows on a release build, as [their README](.argent/e2e/README.md) describes |
| `pnpm market tail AAPL --seconds 30` | Prints a socket's frames |
| `adb shell am start -a android.intent.action.VIEW -d markets://gallery` | The gallery on Android |

The mock server's [README](apps/mock-server/README.md) lists every flag and how to reach each state.
</details>

## 🏗️ How it fits

```mermaid
flowchart LR
  subgraph server [apps/mock-server]
    REST[REST: list, detail, history]
    WS[WebSocket: quotes]
  end
  REST -- validated by contracts --> Query[TanStack Query]
  WS -- validated by contracts --> Stream[MarketStream]
  Query -- seeds prices --> Store[QuoteStore]
  Stream --> Store
  Query -- names, history and descriptions --> UI[Rows, header and chart]
  Store -- per-asset slices --> UI
  Stream --> Health[Connection health]
  Network[expo-network] --> Health
  Health --> Capsule[Status capsule]
  Health -- reachable or not --> Query
  Watch[Watchlist: Zustand on MMKV] --> UI
  UI -- visible rows and neighboring buffer --> Stream
  Stream -- mover rankings --> UI
```

The app's code lives in `apps/mobile/src/`, split into routes, features, `core`, `ui` and `lib`, with the boundaries between them [enforced by lint](CLAUDE.md#architecture-rules).

## 🧭 Decisions

Each lasting decision has a [record](docs/decisions/README.md) with the alternatives considered.

| Area | Decision | Why |
|---|---|---|
| Platforms | iOS 26 and later, and Android | The design is built on Liquid Glass and iOS 26's scroll-edge effect; earlier versions would each need a non-glass surface |
| App | Expo SDK 58 with development builds | Expo Router's native tabs and Expo UI's native controls, with the native modules Expo Go doesn't include ([plan 000](plans/000-approach.md#3-decision-native-chrome-shared-content)) |
| Backend | A local mock server, seeded and deterministic | It behaves like a real provider, with latency, irregular ticks, reconnects and failure switches, and shows the same market on every machine ([0010](docs/decisions/0010-market-api.md)) |
| Live data | WebSocket, with `MarketStream` and `QuoteStore` outside React | Buffered list windows and the selected detail stock share subscriptions. Watchlist keeps the last Stocks window live ([0017](docs/decisions/0017-buffered-quote-windows.md)). Quotes bypass the query cache ([0002](docs/decisions/0002-live-data.md), [0011](docs/decisions/0011-market-reachability.md)) |
| API | REST plus a versioned socket protocol, with Zod contracts shared by both sides | Every payload is validated at the boundary ([0010](docs/decisions/0010-market-api.md)) |
| Lists | Legend List v3 for Stocks; one animated card for the Watchlist | Actively maintained, with opt-in recycling; removals that close up on the UI thread ([0001](docs/decisions/0001-lists.md), [0012](docs/decisions/0012-watchlist-list.md)) |
| Charts | Victory Native on Skia, with the app's own morph and scrub | Custom drawing and gestures on both platforms ([0004](docs/decisions/0004-charts.md)) |
| State | TanStack Query for fetched data, Zustand on MMKV for the watchlist | Each kind of state has one home ([0003](docs/decisions/0003-client-state.md)) |
| Styling | Unistyles 3 with the design spec's tokens | Typed tokens and up and down variants, with light and dark reaching plain views from its C++ core ([0005](docs/decisions/0005-styling.md)) |
| Numbers | Decimal strings with big.js, formatted by FormatJS | Money is computed and formatted exactly; floats only place chart points ([0007](docs/decisions/0007-numbers.md), [0009](docs/decisions/0009-number-formatting.md)) |
| Languages | i18next with typed keys; ar-AE with Western digits | Each feature owns its catalogs, and the layout direction follows the app's language ([0006](docs/decisions/0006-localization.md), [0014](docs/decisions/0014-arabic-rtl.md), [0015](docs/decisions/0015-localized-descriptions.md)) |
| Logos | From the API, cached by `expo-image` and keyed by the stock's id | The backend owns each company's mark, and a recycled row never shows another's logo ([0013](docs/decisions/0013-company-logos.md)) |
| Testing | Jest, Testing Library, Vitest, and Argent flows on release builds | Logic in tests, journeys on devices ([0008](docs/decisions/0008-testing.md)) |

## 🤖 Working with AI

Built with Claude Code and Codex, one plan per pull request, some in parallel worktrees with their own devices: plan → agent reviews → small commits → checks on device with Argent → code review → Outcome and AI notes. [`docs/ai-workflow.md`](docs/ai-workflow.md) tells how it went, where the loop was scaled down, and where the AI was wrong and how that was caught.

| Piece | Where | What it does |
|---|---|---|
| Guide and hooks | [`CLAUDE.md`](CLAUDE.md), [`.claude/settings.json`](.claude/settings.json) | The order of authority, architecture rules and conventions; Prettier on every edit and a typecheck when a turn changes code |
| Rules | [`.claude/rules/`](.claude/rules/) | Load when an agent works on matching files, such as the realtime layer or the mock server |
| Subagents | [`.claude/agents/`](.claude/agents/) | Product manager, product designer, motion designer, staff engineer and standards reviewer, read-only |
| Skills | [`.claude/skills/`](.claude/skills/), [`skills-lock.json`](skills-lock.json) | Plans, device checks, scaffolding, performance and charts; Expo, Callstack and Unistyles skills pinned to a commit |
| Argent | [`.argent/`](.argent/) | Drives the simulators and emulators for checks, profiling, flows and these videos |
| Plans and records | [`plans/`](plans/README.md), [`docs/decisions/`](docs/decisions/README.md) | Every unit of work planned and closed with its AI notes, and every lasting decision recorded |

**Prompts to try** in your own clone, with Claude Code or another agent:

```text
Read the AI notes in each plan's Outcome. Where was the AI wrong, and how was each mistake caught?
```

```text
Trace one live price from apps/mock-server to a row on the Stocks screen. Which files does it pass through, and where is it validated?
```

```text
Check the README's highlights against the code, the records and the measured numbers. Is anything overstated?
```

<details>
<summary>More prompts, using the project's subagents and skills</summary>

| Prompt | Needs |
|---|---|
| Which decisions did Aitor challenge or overrule, and what changed as a result? Cite the plans. | The clone |
| Use the `staff-engineer` subagent to challenge record 0002 against current sources. | Claude Code, with web access |
| Use the `standards-reviewer` subagent on the diff from `88dc8a3` to `0164f6b`. | Claude Code |
| With the server and the app running, use the `verify-on-device` skill to check the detail screen in Arabic on the iOS simulator. | Claude Code, and a simulator running the development build from `pnpm ios` |
| Use the `write-plan` skill to draft a plan for search on Stocks, then have the `product-manager` subagent review it. | Claude Code |
</details>

## ✅ Quality

- **1,137 tests:** 893 in the app with Jest and Testing Library, 167 in the mock server and 77 in the contracts with Vitest.
- **Lint as architecture:** module boundaries, raw strings, start and end over left and right, and imports, checked on every commit.
- **Four Argent flows,** one per core journey. Each passed twice on iOS and Android release builds in [plan 010](plans/010-qa-performance.md#outcome).
- **Checked on the iPhone 18 Pro simulator (iOS 27.2) and the Pixel 10 Pro emulator (API 37).** A pass on phones would add the feel of the haptics and springs, and VoiceOver on a device, as [`motion.md`](docs/design/motion.md#62-what-a-pass-on-phones-adds) lists.

<details>
<summary>Performance on release builds</summary>

| Release-build check | Measurement |
|---|---|
| Android cold start | 112, 129 and 122 ms over three launches |
| Ten flings through Stocks | iOS recorded zero hangs. Android had one late frame at 25 ms |
| Detail ranges and chart scrub, iOS | Zero hangs in a 34.46 s Instruments trace on November 30. The earlier 20 s report did not recur |
| Detail ranges and chart scrub, Android | Two late frames at 19 and 37 ms |
| Android memory on Stocks | Total PSS was 310 MB at launch and 325–330 MB over the next four minutes |

The measurements come from the iPhone 18 Pro simulator and Pixel 10 Pro emulator. See the [original performance pass](plans/010-qa-performance.md#performance) and the [iOS detail rerun](plans/013-submission.md#ios-detail-trace).

</details>

<details>
<summary>Repository layout</summary>

```
apps/mobile/          The Expo app, with Expo Router
apps/mobile/modules/  Local Expo modules: Android's connected button group and large app bar
apps/mobile/plugins/  Local config plugins, such as Android's network security config
apps/mock-server/     The simulated market: REST and WebSocket
packages/contracts/   Zod schemas and types shared by the app and the server
plans/                One plan per unit of work, with its Outcome and AI notes
docs/                 The brief, decision records, the design spec and the AI workflow
.claude/              Settings, rules, subagents and skills
.agents/skills/       Installed third-party skills, pinned in skills-lock.json
.argent/              The end-to-end flows and the flows that record the demo videos
.github/              The pull request template
```
</details>
