<!-- BANNER: the animated banner in light and dark, with still versions for reduced motion (plan 012, task 4) -->

<p align="center"><b>Live stocks, a chart for every range, and a watchlist.</b><br>A mini trading app, native on iOS and Android, built with Expo and React Native.</p>

<p align="center">
  <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo_SDK-58-2E4BFF?logo=expo&logoColor=white">
  <img alt="React Native 0.88" src="https://img.shields.io/badge/React_Native-0.88-2E4BFF?logo=react&logoColor=white">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-2E4BFF?logo=typescript&logoColor=white">
  <img alt="iOS 26 and later" src="https://img.shields.io/badge/iOS-26+-2E4BFF?logo=apple&logoColor=white">
  <img alt="Android" src="https://img.shields.io/badge/Android-Material_3-2E4BFF?logo=android&logoColor=white">
  <img alt="English, Spanish and Arabic" src="https://img.shields.io/badge/EN_·_ES_·_AR-3_languages-2E4BFF">
</p>

<!-- VIDEOS: iOS in English and iOS in Arabic, side by side (plan 012, task 6) -->

<p align="center"><b>By the numbers:</b> 13 plans · 15 decision records · 14 pull requests · 1,106 tests · 4 end-to-end flows · 3 languages</p>

## ✨ Highlights

**🎨 Product and design**

- 🧭 **Native on each platform:** the system's Liquid Glass tab bar and segmented control on iOS 26, and Material 3's large flexible app bar and connected button group on Android, through [two local Jetpack Compose modules](apps/mobile/modules/).
- 🌊 **A calm list and an expressive detail screen:** rows update in place without flashing, and the detail screen carries the motion: rolling digits, a morph between ranges, and a scrub with haptics.
- 📶 **Honest about the connection:** one quiet status capsule driven by [the stream's health](docs/decisions/0011-market-reachability.md), with stale prices marked. The app never asks the user to retry; it reconnects on its own.
- 🌍 **English, Español, العربية:** [Arabic](docs/decisions/0014-arabic-rtl.md) right to left with Western digits, a layout that follows the app's language, and [descriptions the server sends in that language](docs/decisions/0015-localized-descriptions.md).
- ♿ **Accessible by default:** a sign and an arrow beside every color, [AA contrast](docs/design/tokens.md) in both themes, 44 pt and 48 dp touch targets, and the chart as one adjustable element for screen readers.

**⚙️ Engineering**

- ⚡ **A tick re-renders only the rows it changed:** quotes live in a store outside React, split per asset into slices read through `useSyncExternalStore`, and only rows on screen subscribe ([plan 005](plans/005-realtime-client.md#2-quotestore-keeps-each-assets-quote-in-three-slices)).
- 🧮 **Money stays exact:** prices travel as [decimal strings](docs/decisions/0007-numbers.md) and are computed with big.js, negatives carry a true minus sign, and [FormatJS](docs/decisions/0009-number-formatting.md) supplies the `Intl` features Hermes lacks on iOS.
- 📈 **Charts on Skia:** [Victory Native 43](docs/decisions/0004-charts.md), with every range resampled to 240 points that keep its high and low, and the morph and the scrub on the UI thread.
- 🧩 **A current stack on the New Architecture:** React 19 with the React Compiler, Reanimated 4 and worklets, MMKV and Unistyles 3 on Nitro Modules, Pulsar haptics fired from worklets, and [Legend List v3](docs/decisions/0001-lists.md).
- 🧱 **Boundaries that hold:** [Zod contracts](packages/contracts/) shared by the app and the server, strict TypeScript, typed translation keys, and module boundaries and right-to-left rules enforced by lint.
- 🛰 **A mock that behaves like a market:** a [seeded, deterministic market](apps/mock-server/README.md) with irregular ticks, a [versioned socket protocol](docs/decisions/0010-market-api.md), and a switch for every failure.

**🔁 Refined on evidence**

- **The chart stays still and ticks move the header,** as finance apps do ([plan 007](plans/007-stock-detail.md#outcome)).
- **Rows stopped flashing on ticks,** so the list reads calmly ([plan 002](plans/002-design-spec.md#9-rows-update-in-place-with-no-tint)).
- **Watching moved from a star in every row to a swipe,** leaving dense rows with fewer targets ([plan 002](plans/002-design-spec.md)).
- **Connection banners became one capsule** that explains the connection in one place ([plan 002](plans/002-design-spec.md)).
- **The Biggest moves leaders change only past a margin and a hold,** so the tiles never flicker ([plan 009](plans/009-brand-platform-polish.md#3-the-leaders-follow-the-whole-market-with-a-margin-and-a-hold)).

**✅ Proof**

- 1,106 tests, four Argent flows that pass twice in a row on release builds of both platforms, and [performance measured](#-quality) against the goals.
- The [design spec](docs/design/README.md) came before the code, every unit of work has a [plan](plans/README.md), and every pull request was reviewed by agents and checked on device.

## 📱 Screens

The design spec next to the finished app. The spec is the [Markets design system](https://claude.ai/artifact/3eXEM19eUHrM6nH2j19EyU) and its [mockups](https://claude.ai/artifact/S6AxbqfBrABGNyQCetfz1i), and what ships with the project is its v1.

<!-- SCREENS: design spec, app and Arabic rows for Stocks and the detail screen on iOS light and Android dark (plan 012, task 7) -->

<!-- VIDEO: Android (plan 012, task 6) -->

<sub>Prices are simulated. The logos identify the companies and belong to their owners.</sub>

## 🚀 Run it

You need [nvm](https://github.com/nvm-sh/nvm), pnpm 12 (`npm install -g pnpm@12.23.0`), Xcode with the iOS 27.2 simulator runtime and CocoaPods, and Android Studio with `ANDROID_HOME` and `JAVA_HOME` set, as [`CLAUDE.md`](CLAUDE.md#commands) lists.

```sh
nvm use && pnpm install
pnpm server     # terminal 1: the simulated market on port 4000
pnpm ios        # terminal 2: builds and opens the app; or pnpm android
```

⚡ **No native build?** With `pnpm server` running, install the prebuilt [`v1.0.0` release](../../releases/latest) on a booted iOS 26+ simulator (`xcrun simctl install booted Markets.app`) or an Android emulator (`adb install markets.apk`).

**🎛 Things to try** while the app runs:

| Command | What you'll see |
|---|---|
| `pnpm market disconnect` | The socket drops and comes back within seconds |
| `pnpm market switches '{"stall":true}'` | "Reconnecting…", then "Can't reach the market" with stale prices; `pnpm market reset` brings it back |
| `pnpm market switches '{"fail":["history:1W"]}'` | The 1W chart fails on its own while every other range works |
| `pnpm market switches '{"delay":{"list":3000}}'` | Skeletons on a pull to refresh |
| `xcrun simctl openurl booted markets://gallery` | Every shared component in every state (development builds) |

<details>
<summary>🌍 Spanish and Arabic</summary>

- **iOS:** Settings › Apps › Markets › Language, or launch with `-AppleLanguages "(ar)" -AppleLocale ar_AE`.
- **Android:** `adb shell cmd locale set-app-locales com.aitorct.markets --locales ar-AE`, or `es-ES`.

The app follows its own language, not the phone's. When the language changes, the app applies it on return, reloading once to flip the layout's direction. The agent wrote and reviewed the Arabic copy ([plan 011](plans/011-arabic-rtl.md#9-the-agent-writes-and-reviews-the-arabic-copy)).
</details>

<details>
<summary>🧰 More commands</summary>

| Command | What it does |
|---|---|
| `pnpm dev` | The server and Metro together, without Metro's key commands |
| `pnpm typecheck`, `pnpm lint`, `pnpm test` | Every package's checks |
| `pnpm e2e --platform ios` | The four Argent flows on a release build, as [their README](.argent/e2e/README.md) describes |
| `pnpm market tail AAPL --seconds 30` | Prints a socket's frames |

The mock server's [README](apps/mock-server/README.md) lists every flag and how to reach each state.
</details>

## 🧭 Decisions

Each lasting decision has a [record](docs/decisions/README.md) with the alternatives considered.

| Area | Decision | Why |
|---|---|---|
| App | Expo SDK 58 with development builds | MMKV, Unistyles and the local Compose modules need native code that Expo Go doesn't include |
| Chrome | Native tabs and stack, Expo UI controls, local modules where Expo UI stops | The app feels at home on each platform ([plan 000](plans/000-approach.md#3-decision-native-chrome-shared-content)) |
| Live data | WebSocket, `MarketStream` and `QuoteStore` outside React | Ticks never pass through React state or the query cache ([0002](docs/decisions/0002-live-data.md), [0011](docs/decisions/0011-market-reachability.md)) |
| API | REST plus a versioned socket protocol, Zod contracts shared with the server | Every payload is validated at the boundary ([0010](docs/decisions/0010-market-api.md)) |
| Lists | Legend List v3 for Stocks; one animated card for the Watchlist | Fast flings on Stocks; removals that close up on the UI thread ([0001](docs/decisions/0001-lists.md), [0012](docs/decisions/0012-watchlist-list.md)) |
| Charts | Victory Native on Skia, with the app's own morph and scrub | Custom drawing and gestures on both platforms ([0004](docs/decisions/0004-charts.md)) |
| State | TanStack Query for fetched data, Zustand on MMKV for the watchlist | Each kind of state has one home ([0003](docs/decisions/0003-client-state.md)) |
| Styling | Unistyles 3 with tokens from the design spec | A theme switch updates native views without re-rendering the live rows ([0005](docs/decisions/0005-styling.md)) |
| Numbers | Decimal strings with big.js, formatted by FormatJS | Money is never a float ([0007](docs/decisions/0007-numbers.md), [0009](docs/decisions/0009-number-formatting.md)) |
| Languages | i18next, ar-AE with Western digits, a direction that follows the app's language | Three languages from one catalog per feature ([0006](docs/decisions/0006-localization.md), [0014](docs/decisions/0014-arabic-rtl.md), [0015](docs/decisions/0015-localized-descriptions.md)) |
| Logos | From the API, cached by `expo-image` and keyed by the stock's id | A recycled row never shows another company's logo ([0013](docs/decisions/0013-company-logos.md)) |
| Testing | Jest, Testing Library, Vitest, and Argent flows on release builds | Logic in tests, journeys on devices ([0008](docs/decisions/0008-testing.md)) |

## 🏗 How it fits

```mermaid
flowchart LR
  subgraph server [apps/mock-server]
    REST[REST: list, detail, history]
    WS[WebSocket: quotes]
  end
  REST -- validated by contracts --> Query[TanStack Query]
  WS -- validated by contracts --> Stream[MarketStream]
  Query -- seeds --> Store[QuoteStore]
  Stream --> Store
  Stream --> Status[Connection health]
  Store -- per-asset slices --> UI[Rows, header and chart]
  Status --> Capsule[Status capsule]
  Watch[Watchlist: Zustand on MMKV] --> UI
```

The app's code lives in `apps/mobile/src/`, split into routes, features, `core`, `ui` and `lib`, with the boundaries between them [enforced by lint](CLAUDE.md#architecture-rules).

## 🤖 Working with AI

Built with Claude Code, one plan at a time: 📝 plan, 🧑‍⚖️ agent reviews, 🔨 small commits, 📱 checks on device with Argent, 🔍 code review, 🧾 Outcome and AI notes. [`docs/ai-workflow.md`](docs/ai-workflow.md) tells how it went, including where the AI was wrong and how that was caught.

| Piece | Where | What it does |
|---|---|---|
| Guide | [`CLAUDE.md`](CLAUDE.md) | The order of authority, architecture rules and conventions every agent follows |
| Rules | [`.claude/rules/`](.claude/rules/) | Load only when an agent edits matching files, such as the realtime layer or the mock server |
| Subagents | [`.claude/agents/`](.claude/agents/) | Product manager, product designer, motion designer, staff engineer and standards reviewer, read-only |
| Skills | [`.claude/skills/`](.claude/skills/) | Writing plans, checking on device, scaffolding features, performance checks and charts |
| Third-party skills | [`skills-lock.json`](skills-lock.json) | Expo, Callstack and Unistyles, pinned to a commit |
| Hooks | [`.claude/settings.json`](.claude/settings.json) | Prettier on every edit, a typecheck at the end of each turn |
| Argent | [`.argent/`](.argent/) | Drives the simulators and emulators for checks, profiling, flows and these videos |
| Plans and records | [`plans/`](plans/README.md), [`docs/decisions/`](docs/decisions/README.md) | Every unit of work planned, reviewed and closed with its AI notes |

**💬 Prompts to try** in your own clone, with Claude Code or any agent:

| Prompt | Needs |
|---|---|
| Read the AI notes in each plan's Outcome. Where was the AI wrong, and how was each mistake caught? | The clone |
| Which decisions did Aitor challenge or overrule, and what changed as a result? Cite the plans. | The clone |
| Trace one live price from `apps/mock-server` to a row on the Stocks screen. Which files does it pass through, and where is it validated? | The clone |
| Check the README's highlights against the code, the records and the measured numbers. Is anything overstated? | The clone |
| Use the `staff-engineer` subagent to challenge record 0002 against current sources. | Claude Code |
| Use the `standards-reviewer` subagent on the diff of pull request #9. | Claude Code, `gh` |
| With the server and the app running, use the `verify-on-device` skill to check the detail screen in Arabic on the iOS simulator. | Claude Code, Argent, a simulator |

## ✅ Quality

- 🧪 **1,106 tests:** 885 in the app, 147 in the mock server and 74 in the contracts.
- 🧱 **Lint as architecture:** module boundaries, translation keys, start and end over left and right, and import rules, run on every commit.
- 🤖 **Four Argent flows,** one per core journey, passing twice in a row on release builds of both platforms with `pnpm e2e`.
- 📱 **Checked on the iPhone 18 Pro simulator (iOS 27.2) and the Pixel 10 Pro emulator (API 37).** A pass on phones would add the feel of the haptics and springs, as [`motion.md`](docs/design/motion.md#62-what-a-pass-on-phones-adds) lists.

<details>
<summary>⚡ Performance on release builds</summary>

<!-- PERFORMANCE: plan 010's table, with the iOS detail trace re-run (plan 012, task 8) -->

</details>

## 🗺 Where to look

| Time | Start here |
|---|---|
| 2 minutes | The videos and the highlights |
| 10 minutes | [Plan 000](plans/000-approach.md), then one plan end to end, such as [007, the stock detail](plans/007-stock-detail.md) with its [pull request](https://github.com/aitorct/sarwa-take-home/pull/8), and [`docs/ai-workflow.md`](docs/ai-workflow.md) |
| Deep dive | The [decision records](docs/decisions/README.md), the [design spec](docs/design/README.md), [`CLAUDE.md`](CLAUDE.md) and [`.claude/`](.claude/) |

<details>
<summary>📁 Repository layout</summary>

```
apps/mobile/          The Expo app, with Expo Router
apps/mobile/modules/  Local Expo modules: Android's connected button group and large app bar
apps/mock-server/     The simulated market: REST and WebSocket
packages/contracts/   Zod schemas and types shared by the app and the server
plans/                One plan per unit of work, with its Outcome and AI notes
docs/                 The brief, decision records, the design spec and the AI workflow
.claude/              Settings, rules, subagents and skills
.argent/              End-to-end flows and the demo recordings' flows
```
</details>
