# CLAUDE.md

The guide for agents and contributors working in this repository.

## What this is

A mini trading app for iOS and Android, built from a take-home brief: a live stock list, a stock detail screen with a chart across ranges, and a watchlist. A local mock server streams a simulated market over a WebSocket. Read these first:

- [`docs/brief.md`](docs/brief.md): the brief, word for word.
- [`plans/000-approach.md`](plans/000-approach.md): the product, the architecture, and how the work is split into plans.
- [`docs/decisions/`](docs/decisions/README.md): one record for each lasting decision.
- [`docs/design/`](docs/design/README.md): the design spec, with the UX foundations, motion, tokens and mockups that feature plans build against.

## Order of authority

When sources disagree, the higher one wins:

1. The brief.
2. Accepted plans, the design spec in `docs/design/` they produce, and decision records. Where [`docs/design/README.md`](docs/design/README.md) lists a point on which an older record differs, the spec wins until that record is updated or replaced.
3. This file and the rules in `.claude/rules/`.
4. Third-party skills.

A skill that recommends another library or pattern yields to the decision record for that area. Changing a decision takes a new record that replaces the old one, never a quiet edit, as described in [plan 000, section 10](plans/000-approach.md#10-workflow-one-plan-one-pr).

Where an installed skill says otherwise, follow this project:

| Topic | Skills that differ | This project |
|---|---|---|
| Builds | `expo-native-ui` suggests Expo Go first, and EAS builds through `@expo/agent-cli` | Local development builds with `expo run:ios` and `expo run:android`, because MMKV and Unistyles need native modules that Expo Go doesn't include |
| Styles and colors | `expo-native-ui` suggests inline styles, and both it and `expo-router` suggest system colors | Unistyles `StyleSheet.create` with the theme tokens in `ui/theme`; brand colors are set explicitly, on Android too |
| Long lists | `expo-ui`, `expo-native-ui` and `react-native-best-practices` suggest FlatList or FlashList | Legend List v3 for Stocks, as the [lists record](docs/decisions/0001-lists.md) explains; the Watchlist's one card in a Reanimated scroll view, so a removed row's slot closes with the rows below, as [record 0012](docs/decisions/0012-watchlist-list.md) explains |
| Haptics | `expo-native-ui` and `expo-animation` use expo-haptics | Pulsar, through the feedback map in `ui/motion`; it fires from worklets directly |
| Storage | `expo-native-ui` covers AsyncStorage, SQLite and SecureStore | MMKV for client state, as the [client state record](docs/decisions/0003-client-state.md) explains |
| Profiling and device checks | `react-native-best-practices` uses agent-device | Argent and its profiler skills |
| Expo UI platform files | `expo-ui` places them in `components/` | `ui/native/` |
| Controls Expo UI lacks | `expo-ui` falls back to React Native's built-in components | The platform's own component through a small local Expo module in `apps/mobile/modules/`, as the Android range selector does; React Native only when the platform has none |
| Native tabs import | `expo-router` imports `NativeTabs` from `expo-router/unstable-native-tabs` | SDK 58's `expo-router/native-tabs`; lint rejects the old path |
| Pre-approved tools | `expo-ui` pre-approves some `node` and `npx` commands, and `react-native-unistyles-v3` pre-approves `npx` commands and file edits | Every `node` and `npx` command asks first, set in `.claude/settings.json`, because either can run arbitrary code. File edits stay reviewable in the diff. |

Each area's record:

| Area | Record |
|---|---|
| Lists | [0001](docs/decisions/0001-lists.md), and [0012](docs/decisions/0012-watchlist-list.md) for the Watchlist |
| Live data | [0002](docs/decisions/0002-live-data.md), [0016](docs/decisions/0016-visible-quote-subscriptions.md) for movers and quote freshness, and [0017](docs/decisions/0017-buffered-quote-windows.md) for row buffers and tab ownership |
| Client state and storage | [0003](docs/decisions/0003-client-state.md) |
| Charts | [0004](docs/decisions/0004-charts.md) |
| Styling | [0005](docs/decisions/0005-styling.md) |
| Localization | [0006](docs/decisions/0006-localization.md), [0014](docs/decisions/0014-arabic-rtl.md) for Arabic and the layout direction, and [0015](docs/decisions/0015-localized-descriptions.md) for descriptions in the app's language |
| Numbers | [0007](docs/decisions/0007-numbers.md) |
| Testing | [0008](docs/decisions/0008-testing.md) |
| Number formatting | [0009](docs/decisions/0009-number-formatting.md) |
| Market API | [0010](docs/decisions/0010-market-api.md), [0015](docs/decisions/0015-localized-descriptions.md) for the descriptions' language, and [0016](docs/decisions/0016-visible-quote-subscriptions.md) for the optional movers topic |
| Market reachability | [0011](docs/decisions/0011-market-reachability.md) |
| Company logos | [0013](docs/decisions/0013-company-logos.md) |

## Repository layout

This is the target layout; each plan adds its part.

```
apps/mobile/          Expo app with Expo Router
apps/mobile/modules/  Local Expo modules for native components Expo UI doesn't expose
apps/mobile/plugins/  Local config plugins, such as Android's network security config
apps/mock-server/     Simulated market: REST and WebSocket
packages/contracts/   Zod schemas and types for REST payloads and socket messages
plans/                One plan per unit of work, with an index
docs/                 Brief, decision records, AI workflow notes
docs/design/          Design spec: UX foundations, motion, tokens, the mark and PNG exports
.claude/              Settings, rules, skills and subagents
.agents/skills/       Installed skills, linked into .claude/skills/ and pinned in skills-lock.json
.argent/e2e/          Release QA flows and scripts for the mock market
.argent/demo/         Recording flows for the captioned overview and four platform demos
```

## Architecture rules

- **Native chrome, shared content.** Navigation and controls are native: Expo Router's native tabs and stack, Expo UI controls and `expo-symbols` icons, and, where Expo UI lacks a control, the platform's own component through a local Expo module, as Android's range selector and its large flexible app bar on Stocks and the Watchlist are. The live list and the chart are shared React Native and Skia code carrying one brand.
- **iOS 26 and later,** set by `ios.deploymentTarget` in `app.config.ts`. The design is built on Liquid Glass, and the headers rely on the system's scroll-edge effect. A production app would also support earlier versions, with a non-glass version of each glass surface built and checked there; this take-home targets iOS 26 to fit its time frame.
- **Module boundaries in `apps/mobile/src/`**, enforced by ESLint with eslint-plugin-boundaries:
  - routes in `app/` import features, and `core`, `ui` and `lib` for layouts and app-wide wiring; features import `core`, `ui` and `lib`;
  - each feature exposes a public `index.ts`, and other features import only from it;
  - `core` never imports a feature, so app-wide wiring lives in the root layout and the entry files, `src/index.ts` and `src/i18n.ts`;
  - `ui` and `lib` import neither `core` nor a feature, and `lib` imports nothing else in `src`, so shared code stays independent of the app;
  - only `ui/native` imports `@expo/ui/swift-ui` or `@expo/ui/jetpack-compose`.
- **Each kind of state has one home:**
  - fetched data in TanStack Query;
  - live quotes in `QuoteStore`, fed by `MarketStream`, never through Query or React state;
  - the connection's health and the status capsule's state in `core/status`, fed by `MarketStream` and `expo-network`;
  - global client state, such as the watchlist, in Zustand saved to MMKV;
  - the layout direction a reload asked for, in one MMKV key that `core/i18n` owns, so a device that ignores it never loops.
- **Naming:** the domain type is `MarketAsset`. "Assets" always means tradable things; holdings, if added, are positions. Each asset has a stable `id`, separate from its display `symbol`.

## Conventions

- **TypeScript strict.** Every inbound message and payload is validated against `contracts` before the app uses it.
- **Workspace packages:** `contracts` and the mock server ship TypeScript source that Node runs with type stripping, so relative imports name their `.ts` file, syntax stays erasable, with no enums, namespaces or parameter properties, and type imports say `import type`. `contracts` imports only Zod and no Node module, and `contracts` and the mock server declare what they import; lint enforces both. The API they share is in the [market API record](docs/decisions/0010-market-api.md).
- **Numbers:** prices and money travel as decimal strings at each asset's precision and are computed with big.js. Plain numbers appear only where exactness can't show, such as chart coordinates and animations. See the [numbers record](docs/decisions/0007-numbers.md).
- **Text:** every user-facing string, accessibility labels included, comes from the feature's English, Spanish and Arabic catalogs through typed i18next keys; Arabic plurals take all six forms. Stock descriptions are the one text the server translates: the API client sends the app's language as `Accept-Language` with every request, and the detail says which language its description came in, as the [descriptions record](docs/decisions/0015-localized-descriptions.md) decides. Prices, percentages and dates are formatted through the shared `Intl`-based module in `lib`, which writes a true minus sign, U+2212 (`MINUS`), for every negative number, so a fall never shows a hyphen. Arabic formats as ar-AE with Western digits, through the tag `ar-AE-u-nu-latn`. See the [localization record](docs/decisions/0006-localization.md), the [number formatting record](docs/decisions/0009-number-formatting.md) and the [Arabic record](docs/decisions/0014-arabic-rtl.md).
- **RTL-ready layout:**
  - styles use start and end, never left or right;
  - text alignment stays on its default, which React Native resolves to the layout's start whatever the script, so an English name or a number in Arabic still sits at the right; a box that sets `direction: 'ltr'`, such as the rolling digits, hugs its content at the start; a paragraph from the server takes its own language's direction through `textDirectionOf` in `core/i18n`, as both its `direction` and its `writingDirection`, since iOS aligns a paragraph by the app's language otherwise, so About's description reads right to left in Arabic and stays left to right when the server sends English; empty and error states center;
  - directional icons such as chevrons and back arrows mirror, while logos, checkmarks and the chart don't;
  - horizontal animations and swipe directions follow the layout direction;
  - prices, changes and percentages stay left to right inside RTL text: in a right-to-left locale `lib/format` returns them in a left-to-right isolate, and a line that composes an arrow with values goes through `inReadingOrder`, an English name inside an Arabic line through `isolated`;
  - the layout direction follows the app's language, not the phone's: `core/i18n` pins it on Android and reloads once behind the splash screen when it differs, and reloads when the app returns in another language;
  - a scroll view under an iOS large title spreads `largeTitleScroll` from `ui/navigation` into its styles, or iOS 26 draws the title mirrored in right-to-left layouts.
- **Accessibility:**
  - color is never the only signal: changes carry a sign and an arrow next to green and red;
  - up, down and text colors meet WCAG AA contrast in both themes;
  - touch targets are at least 44 points on iOS and 48 dp on Android;
  - ticking prices are not live regions, so screen readers read the price on focus.
- **Styling and motion:** Unistyles 3 with the theme tokens in `ui/theme`, and motion and haptic tokens in `ui/motion`. Every animation explains a change, runs on the UI thread and has a reduced-motion fallback, as described in [plan 000, section 5](plans/000-approach.md#5-decision-motion-is-part-of-the-product). The values come from [`docs/design/tokens.md`](docs/design/tokens.md) and [`docs/design/motion.md`](docs/design/motion.md), whose reduced-motion and haptics rules apply app-wide. A component that stays mounted while it renders nothing, and mounts a themed view later, reads that view's theme colors from `useUnistyles()` in render: the React Compiler keeps a style list that reads no theme value across a theme change, and Unistyles corrects kept styles only on plain views (the Android snackbar in `ui/status`). A nested `Text`'s style isn't updated on a theme change either, so it takes its theme colors from `useUnistyles()` in render too (the identity line in `features/asset-detail/header`). Inside a worklet, write loops rather than inline callbacks such as an arrow passed to `map`: the React Compiler hoists a pure callback out as `_temp`, which isn't a worklet, and the UI thread throws. An animated style's inputs are the shared values its closure captures, directly or inside a captured object; one that only a called helper captures isn't tracked, so pass the values in or read them in the style. A Skia `Canvas`'s children render through Skia's own reconciler, so they can't read React context: a hook that reads it, such as the skeleton shimmer's `useSkeletonSheen` in `ui/skeleton`, runs outside the Canvas and passes its values in.
- **Component gallery:** in development builds, `markets://gallery` shows each shared component in all its states, with controls for the states that are hard to reach on the real screens. Each plan adds a section for its components in `features/gallery/sections/`. Components that live in the native navigation bar get a screen of their own, such as `markets://gallery-title`, whose bar takes the detail screen's title options in each logo state. Sections that need prices run on the gallery's own market in `features/gallery/galleryMarket.tsx`, built from the test fakes, so their states are set by hand while the app's market runs on. Development builds report each haptic played through `onFeedbackPlayed` in `ui/motion`, which the gallery's swipe section shows and the root layout logs at `info`, such as `[haptics] scrubBoundary (selection)`, since a simulator can't play them. Its "Live data" section shows the connection, the capsule's state, live prices, and the language, formatting locale and layout direction as text, for checking connection and language states on device.
- **Logos:** each company's logo shows through `AssetLogo` in `ui/logo`, as the [company logos record](docs/decisions/0013-company-logos.md) decides: `expo-image`, cached in memory and on disk and keyed by the stock's id, so a recycled row never shows another stock's logo. While a logo loads, its circle shows `skeleton`; the monogram is only the fallback, after a failure or for a company without a logo. The list prefetches its logos when it arrives, and failed ones retry when prices are live again or on a pull, except a missing one, which isn't retried in the session.
- **Screen edges:** the empty Watchlist centers inside the native stack's safe area on iOS. That safe area includes the floating tab bar, and `useScreenBottomInset()` in `ui/overlay` gives other tab content its bottom inset. `useTabBarClearance()` measures from the window's bottom for the capsule and the Android Watchlist's maximum height. Android's root screens wrap their content in `RootAppBar` from `ui/navigation`, so their lists start below the large app bar on the first frame, though the stack mounts the bar a commit later.
- **Logging:** through `createLogger(scope)` in `core/logging`, never `console`. Expected events, such as a stopped server, log at `info`; `warn` and `error` mean a bug, which the device checks look for. Release builds write nothing, and `EXPO_PUBLIC_LOG_LEVEL` sets the level in development builds.
- **Dependencies:** a new library solves a generic problem, is a stable release, is maintained, and supports the New Architecture and React Compiler. Custom code covers only what's specific to this app.
- **Writing:** US English everywhere except quoted sources, such as the brief. Commits follow Conventional Commits, for example `feat(markets): add the swipe to watch`.

## Workflow

One plan, one pull request, as described in [plan 000, section 10](plans/000-approach.md#10-workflow-one-plan-one-pr). The `write-plan` skill holds the templates, numbering and lifecycle.

A small change that needs no architecture or product review may skip the plan, as that section allows: it goes on a branch named for its commit type and scope, such as `feat/localized-descriptions`, still adds a decision record when it changes a decision, and its pull request carries the AI notes and links that record, if there is one.

1. Draft the plan in plan mode, which writes into `plans/`, then refine and approve it. Plans that shape the architecture or the product are also reviewed by the `staff-engineer` and `product-manager` subagents.
2. Create the branch `plan/NNN-slug` and commit the plan first, with any decision records it adds.
3. Implement in small conventional commits on that branch.
4. Open the pull request from `.github/pull_request_template.md`.

**Definition of done:**

- typecheck, lint and tests pass;
- the change is checked with Argent on an iOS simulator and an Android emulator, with screenshots of both in the pull request;
- the plan's shared components and their states are in the gallery;
- Claude Code's built-in `/code-review`, for correctness bugs, and the `standards-reviewer` subagent, for the project's written standards, have reviewed the diff side by side, a person has reviewed it too, and the findings are fixed or answered;
- a changed lasting decision has a new record;
- this file and the area's rule reflect what changed;
- the plan's Outcome and AI notes are filled in.

## Agents, skills and tools

**Path-scoped rules** in `.claude/rules/` load when an agent works on matching files: docs and plans, the realtime layer, the Expo UI wrappers and local Expo modules, the mock server, contracts and tests. `argent.md` always loads.

**Subagents** in `.claude/agents/` start with a fresh context and are read-only: they advise and draft, and the main session makes the changes.

| Subagent | Use it to |
|---|---|
| `product-manager` | Check scope and product decisions against the brief; draft UX foundations with the designer |
| `product-designer` | Define screen hierarchy, states, interactions and platform conventions |
| `motion-designer` | Specify and review motion and haptics |
| `staff-engineer` | Challenge a plan's architecture and check technical claims against current sources |
| `standards-reviewer` | Review a diff against this file, the rules, the plan's acceptance criteria and the records, alongside Claude Code's built-in `/code-review`, which hunts correctness bugs |

**Project skills** in `.claude/skills/`:

- `write-plan` for plans and decision records;
- `verify-on-device` to build, launch and check the app on the iOS simulator and the Android emulator with Argent, in English, Spanish and Arabic, and to measure motion frame by frame with its scripts;
- `new-feature` to scaffold a feature folder that follows the conventions;
- `perf-check` to count React commits on development builds and measure frames, hangs and the cold start on release builds;
- `charts` for the current Victory Native API, its pitfalls and this app's chart patterns, before changing or adding a chart.

**Hooks** in `.claude/settings.json`: Prettier formats each code and config file Claude Code edits, and `pnpm typecheck` runs when a turn ends with code changes, handing any errors back. Markdown, `docs/`, `plans/` and `.claude/` are written by hand, so `.prettierignore` skips them. `pnpm typecheck`, `lint`, `test`, `format`, `server` and `market` run without asking.

**Third-party skills** are installed with the skills CLI, committed, and pinned to a commit in `skills-lock.json`:

- Expo: `expo-ui`, `expo-native-ui`, `expo-router` and `expo-animation`;
- Callstack: `react-native-best-practices`;
- Unistyles: `react-native-unistyles-v3`.

To move a skill to a newer version, read the new version first, because a skill is instructions an agent follows. Then reinstall it pinned to the new commit with `npx skills add <owner>/<repo>#<commit> --skill <name> --agent claude-code codex -y`. Those two agents give the shared layout: the files in `.agents/skills/`, linked from `.claude/skills/`.

**Argent** drives simulators, emulators and the app for checking, profiling and QA flows, through its MCP server and its `argent-*` skills. It is a pinned devDependency, so `pnpm install` sets it up, and Argent Lens is enabled for comparing design variants on the simulator. To upgrade it, change the pinned version, run `pnpm install`, then `node node_modules/@swmansion/argent/dist/cli.js init --local -y` to re-sync its skills and rules. Keep only the Claude Code configuration it writes.

## Library docs

- Legend List v3 is newer than most agents' training data, so read its [`llms-full.txt`](https://www.legendapp.com/open-source/list/v3/llms-full.txt) before changing a list.
- Victory Native 43 draws on Skia with `CartesianChart`, not the old SVG `VictoryLine` API most agents know; the `charts` skill keeps its current API and the pitfalls plan 007 found.

## Commands

Each plan adds the commands it introduces. Prerequisites:

- nvm, and pnpm 12, installed with `npm install -g pnpm@12.23.0`, because Node 26 doesn't bundle Corepack;
- Xcode with the iOS 27.2 simulator runtime, and CocoaPods;
- Android Studio, with `ANDROID_HOME` set to its SDK, `$HOME/Library/Android/sdk`, and `JAVA_HOME` to its runtime, `/Applications/Android Studio.app/Contents/jbr/Contents/Home`.

| Command | What it does |
|---|---|
| `nvm use` | Switches to the pinned Node version from `.nvmrc` |
| `pnpm install` | Installs dependencies, including Argent, and sets up the pre-commit hook |
| `pnpm ios` | Builds the development build, opens it on the booted iOS simulator and starts Metro |
| `pnpm android` | The same on the running Android emulator |
| `pnpm --filter @markets/mobile exec expo start` | Starts Metro alone, for a development build that's already installed |
| `pnpm server` | Starts the mock server on port 4000, restarting it when a file changes; its [README](apps/mock-server/README.md) lists the flags |
| `pnpm market <command>` | Changes the mock server's switches while it runs, drops its sockets, or prints a socket's frames |
| `pnpm e2e --platform ios` | Runs the four QA flows in `.argent/e2e/` on the booted device, `android` for the emulator, with `--device <id>` when several are booted; on a release build, as the flows' [README](.argent/e2e/README.md) describes |
| `pnpm exec node .argent/demo/run.mjs <flow> <device>` | Records the named demo on one simulator or emulator. See the [recording guide](.argent/demo/README.md) for device setup and output. |
| `pnpm dev` | Starts the mock server and Metro together; Metro then has no key commands |
| `pnpm typecheck` | Type-checks every package |
| `pnpm lint` | Runs ESLint, with the boundary, translation, right-to-left and import rules |
| `pnpm format` | Formats the workspace with Prettier |
| `pnpm test` | Runs every package's tests |
| `pnpm expo-doctor` | Runs Expo's project checks |

Start `pnpm server` in its own terminal before `pnpm ios` or `pnpm android`, so stopping the server for a reconnect check leaves Metro running. The app finds the server on the host of Expo's dev server, which on the Android emulator becomes `10.0.2.2` when that host is a loopback address; set `EXPO_PUBLIC_API_URL` in `apps/mobile/.env.local` for another host or port.

The pre-commit hook formats and lints the staged files only. Typecheck and tests stay out of it, so it stays fast.
