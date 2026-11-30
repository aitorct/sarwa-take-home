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

<p align="center"><a href="#-highlights">Highlights</a> · <a href="#-screens">Screens</a> · <a href="#-demos">Demos</a> · <a href="#-run-it">Run it</a> · <a href="#%EF%B8%8F-app-architecture">App architecture</a> · <a href="#-working-with-ai">Working with AI</a></p>

<table align="center" role="presentation">
  <tr>
    <td align="center" width="320">
      <video src="https://github.com/user-attachments/assets/fce990ae-6ffe-42bf-adbe-497e20ab1a69" controls></video>
    </td>
  </tr>
</table>

## ✨ Highlights

- 📱 **Native design on both platforms.** I designed Markets for iOS and Android around a shared visual language, using native components from [Expo UI](https://docs.expo.dev/versions/latest/sdk/ui/) and two Android modules I built with [Jetpack Compose](https://developer.android.com/compose).
- 〰️ **Motion and haptics.** I tuned animations with [Reanimated](https://docs.swmansion.com/react-native-reanimated/) to make price changes easy to follow and keep charts responsive under your finger. [Pulsar](https://docs.swmansion.com/pulsar/sdk/react-native/) delivers haptic feedback from the UI thread.
- 📡 **Live data that follows you.** A single WebSocket adjusts its subscriptions as you scroll and navigate. It streams nearby stocks ahead of time and shares one quote wherever a stock appears.
- 🛡️ **End-to-end data contracts.** The app and server share strict [TypeScript](https://www.typescriptlang.org/) types and [Zod](https://zod.dev/) schemas. Incoming market data is validated at runtime, and prices keep their decimal precision from API to display.
- 🌍 **Accessibility and localization.** Markets supports English, Spanish and Arabic, with right-to-left layouts, scalable text, screen-reader navigation and reduced motion.
- ⚡ **A performance-focused stack.** [Legend List](https://github.com/LegendApp/legend-list) handles scrolling and [Skia](https://github.com/wcandillon/react-native-skia) draws the charts. [MMKV](https://github.com/margelo/react-native-mmkv) and [Unistyles](https://github.com/jpudysz/react-native-unistyles) use blazing-fast [Nitro Modules](https://nitro.margelo.com/) for storage and theming.
- 🧪 **Tested under real conditions.** I built a repeatable mock market to test delays, outages and recovery on demand. [Jest](https://jestjs.io/) and [Vitest](https://vitest.dev/) covered unit tests, and [Argent](https://argent.swmansion.com/) ran [E2E regression tests for the four core journeys](.argent/e2e/README.md) on both platforms. I used Argent to profile React renders in development and trace release builds with Instruments on iOS and Perfetto on Android.
- 🤖 **Agentic development.** I used Claude Code and Codex with reusable [skills](.claude/skills/) and [specialist agents](.claude/agents/). The product manager checked plans against the brief, product and motion designers shaped the interactions, and a staff engineer and standards reviewer challenged architecture and code. [Argent](https://argent.swmansion.com/) autonomously checked the agents’ work in the running app, from behavior and design to performance. Its feedback guided revisions until each change met the plan’s acceptance criteria.

## 📱 Screens

> [!IMPORTANT]
> I designed the components, motion and screens before building the app. The [design spec](docs/design/README.md) and the app ship together as v1.
>
> **[Explore the design system](https://claude.ai/artifact/3eXEM19eUHrM6nH2j19EyU)** · **[View the iOS and Android mockups](https://claude.ai/artifact/S6AxbqfBrABGNyQCetfz1i)**

<table>
  <tr><td colspan="4" align="center"><b>Design mockups</b></td></tr>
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
<summary>Watchlist and larger text</summary>

| Watchlist on iOS | Watchlist on Android | Largest Dynamic Type on iOS |
|---|---|---|
| <img src="docs/screenshots/013-submission/watchlist-ios-light.png" alt="Apple and Microsoft on the Watchlist" width="180"> | <img src="docs/screenshots/013-submission/watchlist-android-dark.png" alt="Three watched stocks in dark mode" width="180"> | <img src="docs/screenshots/013-submission/watchlist-ios-largest-text.png" alt="Watchlist rows at the largest iOS text setting" width="180"> |

</details>

<details>
<summary>Spanish and Arabic screenshots</summary>

| Spanish on Android | Arabic on iOS | Arabic on Android |
|---|---|---|
| <img src="docs/screenshots/localized-descriptions/about-android-dark-es.png" alt="Apple’s company description in Spanish under Sobre la empresa on Android" width="180"> | <img src="docs/screenshots/013-submission/stocks-ios-arabic.png" alt="Stocks and its tab bar in Arabic on iOS" width="180"> | <img src="docs/screenshots/013-submission/detail-android-arabic.png" alt="NVIDIA detail with an Arabic header and a left-to-right chart on Android" width="180"> |

</details>

<a name="demos"></a>

## 🎬 Demos

<table>
  <thead><tr><th scope="col">iOS</th><th scope="col">Android</th></tr></thead>
  <tbody>
    <tr><th scope="rowgroup" colspan="2">English</th></tr>
    <tr>
      <td><video src="https://github.com/user-attachments/assets/4594b827-4140-4aef-8180-5355b00f866e" controls></video></td>
      <td><video src="https://github.com/user-attachments/assets/e535a508-2586-4bae-83d2-bf5c95625403" controls></video></td>
    </tr>
  </tbody>
  <tbody>
    <tr><th scope="rowgroup" colspan="2">Arabic · العربية</th></tr>
    <tr>
      <td><video src="https://github.com/user-attachments/assets/eadd1bfd-4cd4-4049-8042-a99858aae4e2" controls></video></td>
      <td><video src="https://github.com/user-attachments/assets/b55a055c-affd-4217-a8da-6ee692f2c1f7" controls></video></td>
    </tr>
  </tbody>
</table>

## 🚀 Run it

The setup below uses [nvm](https://github.com/nvm-sh/nvm) for Node 26.13.1 and installs pnpm 12.23.0. Choose your platform.

- **iOS** — macOS, Xcode (tested with 27.2), CocoaPods and an iOS 26 or later simulator.
- **Android** — Android Studio (tested with 2025.3) and an emulator (tested on API 37). Set `ANDROID_HOME` to the Android SDK and `JAVA_HOME` to the JDK. The [setup guide](CLAUDE.md#commands) gives the paths on macOS.

```sh
nvm install && npm install -g pnpm@12.23.0 && pnpm install
pnpm server     # terminal 1: keep the market running on port 4000 on the simulator or emulator host
pnpm ios        # terminal 2, with a simulator booted; or pnpm android, with an emulator running
```

> [!TIP]
> 🥚 **Hidden component gallery.** Explore the app’s components in different states on either platform with a development build.
>
> **iOS Simulator**
>
> ```sh
> xcrun simctl openurl booted markets://gallery
> ```
>
> **Android Emulator**
>
> ```sh
> adb shell am start -a android.intent.action.VIEW -d markets://gallery
> ```

**Prebuilt apps.** Once `v1.0.0` is published, download the build for your platform from [GitHub Releases](https://github.com/aitorct/sarwa-take-home/releases). Start `pnpm server`, then install and open Markets.

- **iOS:** Unzip the download and drag `Markets.app` onto the running iOS Simulator window, or run `xcrun simctl install booted Markets.app`.
- **Android:** Drag `markets.apk` onto the running Android Emulator screen, or run `adb install markets.apk`.

### Things to try

| Command | What to look for |
|---|---|
| `pnpm market switches '{"stall":true}'` | “Reconnecting…” changes to “Can’t reach the market” and prices are marked stale |
| `pnpm market switches '{"fail":["history:1W"]}'` | Select 1W on a stock you haven’t opened. The chart offers a retry while the price stays live |
| `pnpm market switches '{"delay":{"list":3000}}'` | Quit and reopen the app. Loading placeholders appear for three seconds before the stock list fades in |
| `pnpm market disconnect` | The stream reconnects within the three-second grace period, so prices resume without an outage notice |

Each `switches` call replaces the last one, and `pnpm market reset` turns them all off.

## 🏗️ App architecture

```mermaid
flowchart LR
  subgraph server [apps/mock-server]
    REST[REST: list, detail, history]
    WS[WebSocket: quotes and mover rankings]
  end
  REST -- validated by contracts --> Query[TanStack Query]
  WS -- validated by contracts --> Stream[MarketStream]
  Query -- seeds prices --> Store[QuoteStore]
  Stream -- live quotes --> Store
  Query -- names, history and descriptions --> UI[Stocks, Watchlist and stock detail]
  Store -- per-asset slices --> UI
  Stream --> Health[Connection health]
  Network[expo-network] --> Health
  Health --> Capsule[Status capsule]
  Health -- reachable or not --> Query
  Watch[Watchlist: Zustand on MMKV] --> UI
  UI -. visible, nearby and selected stocks .-> Store
  Store -. requested stock IDs .-> Stream
  Stream -. subscriptions .-> WS
  Stream -- mover rankings --> UI
```

The app's code lives in `apps/mobile/src/`, split into routes, features, `core`, `ui` and `lib`, with the boundaries between them [enforced by lint](CLAUDE.md#architecture-rules).

## 🤖 Working with AI

I built Markets with Claude Code and Codex, from the first design discussions through testing on iOS and Android. Here’s how a typical pull request came together.

1. **Plan.** Specialist agents reviewed the approach. I weighed the trade-offs and approved the plan.
2. **Build and verify.** Claude Code and Codex worked in small commits, using Argent to verify their work in the running app.
3. **Review.** Agents checked correctness and project standards before my final review. Each plan records what changed and why.

Read more about the process in the [workflow notes](docs/ai-workflow.md).

| Piece | Where | What it does |
|---|---|---|
| Guide and hooks | [`CLAUDE.md`](CLAUDE.md), [`.claude/settings.json`](.claude/settings.json) | The order of authority, architecture rules and conventions; Prettier on every edit and a typecheck when a turn changes code |
| Rules | [`.claude/rules/`](.claude/rules/) | Load when an agent works on matching files, such as the realtime layer or the mock server |
| Subagents | [`.claude/agents/`](.claude/agents/) | Product manager, product designer, motion designer, staff engineer and standards reviewer, read-only |
| Skills | [Project skills](docs/ai-workflow.md#project-skills), [`skills-lock.json`](skills-lock.json) | Five project skills for planning, device checks, scaffolding, performance and charts, plus pinned Expo, Callstack and Unistyles skills |
| Argent | [`.argent/`](.argent/) | Drives the simulators and emulators for checks, profiling, flows and these videos |
| Plans and records | [`plans/`](plans/README.md), [`docs/decisions/`](docs/decisions/README.md) | Plans capture outcomes and AI notes. Decision records explain the trade-offs. |

> [!NOTE]
> **Prompts to try in your clone.** Ask Claude Code or another agent to cite the code or project notes behind its answers.
>
> 1. Pick one product decision where Aitor challenged the agent’s first proposal. What alternatives did he weigh, and where can I see the result in the app?
> 2. If I save 40 stocks, which prices does my phone actually subscribe to as I scroll or switch tabs? How do the recorded device checks compare with what the code predicts?
> 3. Why did removing a stock from the Watchlist miss frames on Android? How did the agent use Argent to find the cause, and what did the same test show after the fix?
>
> The [AI workflow notes](docs/ai-workflow.md#prompts-to-try) include more prompts for the project’s agents and skills.
