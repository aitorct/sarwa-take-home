# 003: Foundation

| | |
|---|---|
| Status | Done |
| Date | 2026-11-27 |
| Scope | The pnpm workspace and the Expo app, tooling, themes, motion tokens and the rolling-digit number, translation and number formatting, development builds on both platforms, the skills for checking on device and scaffolding features, and the checks the foundation rests on |
| Depends on | [000 Approach](000-approach.md), [001 AI workspace](001-ai-workspace.md), [002 Design spec](002-design-spec.md) |
| Branch | `plan/003-foundation` |

## Context

No app code exists yet. [Plan 000, section 11](000-approach.md#11-plan-sequence) gives this plan the workspace, the Expo app, tooling, theme and motion tokens, the shared motion primitives, translation and a spike. [Plan 001](001-ai-workspace.md) leaves it the `verify-on-device` and `new-feature` skills, and the Claude Code hooks and allowlist that run the new tools. [Plan 002](002-design-spec.md) finished the design spec: [`tokens.json`](../docs/design/tokens.json) holds the tokens, [`motion.md`](../docs/design/motion.md) the motion tokens and feedback map, and its hand-offs added thirteen checks for this plan, ten of them for the spike. With the records' own checks, the spike held about 25 device checks, so Aitor decided where each one runs, as Decision 1 records.

Two records that predate the spec are settled here: number formatting moves to FormatJS's `NumberFormat` on both platforms, in a new record, and the testing record's jest-expo version is confirmed, as the [design spec's README](../docs/design/README.md#hand-offs) lists.

## Goal

A fresh clone installs with `pnpm install` and runs on an iOS simulator and an Android emulator as development builds: native tabs for Stocks and Watchlist, a shared detail route, light and dark themes from the tokens, English and Spanish, with typecheck, lint, tests, the pre-commit hook and the project's device-check skill in place. Every library and pattern the foundation rests on has passed its check on both platforms, with each result in its record or in this plan's Outcome.

## Non-goals

- The mock server and contracts, in plan 004; `MarketStream`, `QuoteStore`, decimal derivations with big.js, the API client, host resolution and `core/logging`, in plan 005.
- Lists, rows, sparklines, the watchlist store, the capsule's states and the route error view, in plan 006, with the route error's trigger in plan 007. This plan places the capsule over the tab bar; 005 and 006 build it.
- The chart, scrubbing and the header star, in plan 007; the Watchlist tab's content, in plan 008.
- The checks that Decision 1 moves into plans 006, 007 and 008, and the `perf-check` and `charts` skills, which arrive in 006 and 007 with the first list profile and the chart.
- Formatting locales beyond en-US and es-ES, such as es-MX. Decision 2 makes adding one a change of data.
- Tablets, and layouts where the system moves the tab bar, such as iPad and iPhone Duo.
- A right-to-left language. The layout stays RTL-ready, as record 0006 requires.
- The app icon and splash screen, in plan 009. CI stays a nice-to-have.

## Decisions

### 1. Each check runs where its answer is used

**Decision:** this plan runs the checks the foundation and the app shell rest on. The list and chart checks open the plans that build those features, as their first task, before any code depends on the library they check.

| Check | Runs in | Validates |
|---|---|---|
| Native tabs, the iOS tab bar for two tabs, shared routes and the cold deep link | 003 | Plan 000, section 3; plan 002 hand-offs |
| The status capsule over the native tab bar on every screen, with `GlassView` entering and leaving | 003 | Plan 002 hand-offs |
| One Expo UI control: the range selector, settling the Android control | 003 | Plan 000, section 3; plan 002 Decision 4 |
| Unistyles and MMKV on one Nitro Modules version; theme colors in native tabs and Expo UI controls | 003 | Record 0005, checks 1 and 3 |
| Number formatting and plural rules on Hermes, in en-US and es-ES | 003 | Records 0006 and 0009 |
| Pulsar below Android 14, and preloading | 003 | `motion.md`, section 3 |
| jest-expo's version | 003 | Record 0008 |
| Fast scrolling on an Android release build with live prices and one Skia sparkline per row | 006 | Record 0001, check 1; record 0004 |
| Pull to refresh under the iOS large title; the recycled row's gestures; the swipe ignoring Android's back-gesture edge | 006 | Plan 002 hand-offs |
| `expo-symbols` filled glyphs on Android | 006 | Plan 002 hand-offs |
| A theme switch reaching recycled rows | 006 | Record 0005, check 2 |
| Watchlist rows animating in and out, a nice-to-have | 008 | Record 0001, check 2 |
| Victory Native's five checks, with the range morph on Victory's points | 007 | Record 0004 |
| Scrub against scroll, and the header star in `Stack.Toolbar.View` | 007 | Plan 002 hand-offs |
| The chart picking up theme colors | 007 | Record 0005, check 3 |

The hand-offs below quote each moved check in full.

- **Every check still runs before code depends on it.** A list or chart check runs before the list or chart is built, so switching a library then costs no rework.
- **The list and chart checks run on the real stream and history** from plans 004 and 005, rather than on ticks and series made up for a spike, so their evidence is the app's own.
- **Each moved check has a fallback that changes one component,** already recorded: FlashList for a list, a custom Skia element on Victory's points, `Stack.Toolbar.Button` for the header star. Plan 008's check protects a nice-to-have, so if it fails, Watchlist rows close the gap at once and Legend List stays.
- **What it replaces:**
  - the spike scope of plan 003 in [plan 000](000-approach.md): section 11's row and the sentence under its table, and section 7.4's Charts and Styling rows;
  - the `charts` skill's row in [plan 001, Decision 2](001-ai-workspace.md), which now arrives in plan 007;
  - the "003 spike" rows of plan 002's hand-offs that the table moves.

  Those plans aren't edited, as plan 002 did for plan 000. Records 0001 and 0004 keep plan 003 in their header, and gain a dated note in their Validation sections naming the plans that now run their checks; record 0005's results say the same for checks 2 and 3. Where the design spec names plan 003's spike for a moved check, it's updated to name the new plan.

**Considered:**

- **Every check in this plan,** as plan 000 planned. It retires every risk before plan 004, but the list and chart checks would run on synthetic data in screens built only for the spike, in one extra-large pull request.
- **The spike as its own plan.** Inserted as 004, it renumbers plans 004 to 011 and about 60 references in accepted plans, records and the design spec; numbered 012, it runs out of order.

Aitor chose this split from the agent's three options.

### 2. Number formatting uses FormatJS's `NumberFormat`, by locale, starting with en-US and es-ES

**Decision:** `@formatjs/intl-numberformat` is force-loaded on both platforms and in Jest, before any formatting. Its prerequisites, `getCanonicalLocales`, `Locale` and `PluralRules`, load with FormatJS's detection, as [record 0006](../docs/decisions/0006-localization.md) describes. Numbers and dates format by locale, from a list of supported formatting locales that starts with en-US and es-ES:

- the device's locale is used when it's on the list;
- otherwise, the default of the app's language is: es-ES for Spanish, en-US for English, so a German phone in English formats as en-US;
- only the listed locales' data ships.

The record is [0009](../docs/decisions/0009-number-formatting.md), new with this plan.

- **Hermes lacks what the app needs.** In the Hermes that React Native 0.88.1 ships, `formatToParts` is left out on iOS, the iOS formatter ignores compact notation and `signDisplay`, and both platforms convert every input to a float ([Intl.cpp](https://github.com/facebook/hermes/blob/hermes-v260318099.0.5/lib/VM/JSLib/Intl.cpp), [PlatformIntlApple.mm](https://github.com/facebook/hermes/blob/hermes-v260318099.0.5/lib/Platform/Intl/PlatformIntlApple.mm)). The rolling digits need parts, market caps need compact notation, changes need signs, and prices arrive as decimal strings that must stay exact.
- **The same implementation everywhere.** FormatJS's detection would load the polyfill on both platforms anyway, since Hermes also lacks `formatRange` and exact string input there. Forcing it means Jest runs the same `NumberFormat` the devices run.
- **By locale, so a region is a change of data.** The module works with full locales from the start, so adding a region such as es-MX takes its locale data and its entry in the list, with no change to the formatters or their callers. One resolved locale drives numbers and dates, so a screen never mixes conventions.
- **Two locales to start** keep the locale data small, about 100 KB per locale. A phone set to Spanish in Mexico shows Spain's conventions, such as `12.345,67 US$`.
- **Record 0006:** this narrows its point that numbers and dates follow the device's full locale: they follow it among the supported locales. 0006 stays Accepted, and its header table gains one row, "Partly replaced by 0009, for number and date formatting", with no other change. Aitor chose this way of recording it over a new record replacing all of 0006.

Aitor chose formatting by locale, starting with en-US and es-ES.

**Considered,** in the record: Hermes's own `Intl`; FormatJS's detection alone, which differs only in Jest; one fixed locale per language; more regional locales from the start, such as es-MX and en-GB; FormatJS's native Hermes Intl SDK, which its docs recommend for Hermes ([guide](https://formatjs.github.io/docs/guides/react-native-hermes)); and formatting by hand.

### 3. Android haptics follow AndroidX's fallbacks and only the system call

**Decision:**

- **Below Android 14,** the feedback map uses the presets [AndroidX's `HapticFeedbackConstantsCompat`](https://developer.android.com/reference/kotlin/androidx/core/view/HapticFeedbackConstantsCompat) maps to: `toggleOn` plays `contextClick()`, `toggleOff` plays `clockTick()`, and `selection` plays `contextClick()`. Below Android 11, `scrubStart` plays `virtualKey()`. Android 14 and later keep `toggleOn`, `toggleOff`, `segmentTick` and `gestureStart`. The map picks once, from `Platform.Version`.
- **At startup on Android,** the app calls `Settings.enableHaptics(false)`. That turns off only Pulsar's own engine, which plays its fallback pattern through `Vibrator` whenever a system call returns false; the system presets call `performHapticFeedback` directly and keep playing ([Player.kt](https://raw.githubusercontent.com/software-mansion/pulsar/v1.7.0/Android/Pulsar/src/main/java/com/swmansion/pulsar/presets/Player.kt), [HapticEngineWrapper.kt](https://raw.githubusercontent.com/software-mansion/pulsar/v1.7.0/Android/Pulsar/src/main/java/com/swmansion/pulsar/haptics/HapticEngineWrapper.kt)).

- Every Android haptic then respects the touch feedback setting, on every version, with no native code: where the system declines to play, nothing plays. That matters most on Android 12 and earlier, where the system call returns false while touch feedback is off.
- `contextClick`, `clockTick` and `virtualKey` have no version limit in Pulsar 1.7.0 ([source](https://raw.githubusercontent.com/software-mansion/pulsar/v1.7.0/Android/Pulsar/src/main/java/com/swmansion/pulsar/presets/SystemViewBasedPresets.kt)).
- Pulsar's cross-platform presets go silent on Android with its engine off, so the feedback map never uses them, as [plan 002, Decision 8](002-design-spec.md#8-android-haptics-go-through-the-system-feedback-call) already decides.

**Considered:** keeping the Android 14 presets everywhere with Pulsar's fallback on, which vibrates below Android 14 even with touch feedback off.

The staff engineer found the AndroidX mapping and the engine switch.

### 4. Tokens move into code once, as typed theme modules

**Decision:** a one-time conversion turns `tokens.json` into typed modules in `ui/theme`, with the token names from `tokens.md`, aliases resolved and platform type styles split. From then on the code is the source of truth, as [plan 000, section 4.2](000-approach.md#42-from-spec-to-code) decides. A unit test computes the WCAG contrast of every pair in `tokens.md`'s contrast table from the theme values, so a later token change can't break AA.

**Considered:** importing `tokens.json` at runtime, which keeps the design export as a second source of truth and parses pixel strings on every launch; and a generator kept in the repository, which implies the JSON stays the source.

### 5. Module boundaries are enforced with eslint-plugin-boundaries

**Decision:** [eslint-plugin-boundaries](https://www.jsboundaries.dev/) classifies `app`, `features`, `core`, `ui`, `ui/native`, `lib` and the entry files, and its `boundaries/dependencies` rule enforces plan 000's four rules. With the TypeScript resolver configured, it resolves `@/` aliases and relative imports alike; without one it would treat aliased imports as external and skip them ([settings](https://www.jsboundaries.dev/docs/settings/)). `boundaries/no-unknown-files` keeps new files from escaping classification. This plan adds two rules so shared code stays independent of the app: `ui` and `lib` import neither `core` nor a feature, and `lib` imports nothing else in `src`.

**Considered:** ESLint's `no-restricted-imports`, which matches import strings and misses relative paths; and `import/no-restricted-paths`, which eslint-config-expo already brings, but which needs a zone per feature to allow only each feature's `index.ts`.

### 6. ESLint 9, with Expo's flat config and the project's conventions as rules

**Decision:** ESLint 9.39, the version Expo SDK 58's `expo lint` installs (`eslint@^9.0.0`), with `eslint-config-expo/flat` and Prettier through eslint-config-prettier. Three conventions from `CLAUDE.md` become rules:

- **Translation:** i18next's `no-literal-string`, as [record 0006](../docs/decisions/0006-localization.md) requires, in `jsx-only` mode and also checking `accessibilityLabel`, `accessibilityHint`, `title` and `label`, so accessibility labels can't be hard-coded either.
- **Right-to-left layout:** `no-restricted-syntax` flags style properties named for left or right, such as `marginLeft` or `left`, and `textAlign` set to left or right, inside `StyleSheet.create`.
- **Imports:** `no-restricted-imports` bans `expo-router/unstable-native-tabs`, deprecated in SDK 58.

React Compiler's rules come with eslint-plugin-react-hooks 7, which eslint-config-expo includes.

- **Why ESLint 9:** eslint-config-expo 58.0.4 brings eslint-plugin-react 7.37.5 and eslint-plugin-import 2.32.0, whose peer ranges end at ESLint 9, and eslint-plugin-react 7.37.5 fails to load its rules under ESLint 10 ([issue](https://github.com/jsx-eslint/eslint-plugin-react/issues/4018)), with the fix not yet released.
- **ESLint 9 reached end of life on 2026-08-06** ([version support](https://eslint.org/version-support/)). It's development tooling and never ships in the app, and the setup moves to ESLint 10 once eslint-config-expo supports it.

**Considered:**

- **ESLint 10.15, composed without eslint-config-expo,** from typescript-eslint, eslint-plugin-react-hooks, eslint-plugin-expo and eslint-plugin-import-x, which all support it. It diverges from Expo's documented setup, which colleagues and agents expect.
- **ESLint 10 with `@eslint/compat` around Expo's config,** whose coverage of the methods ESLint 10 removed is unverified.

The agent found ESLint 9's end of life while installing it; Aitor chose to stay on Expo's setup.

### 7. The pre-commit hook uses husky and lint-staged

**Decision:** husky runs lint-staged, which formats staged files with Prettier and lints staged TypeScript with ESLint, fixing what it can. Typecheck and tests stay out of the hook, so it stays fast.

- lint-staged hides the unstaged changes of partly staged files while it runs and restores them after, by default, so a partly staged file commits only what was staged ([README](https://github.com/lint-staged/lint-staged#readme)).
- The pair is the most familiar to React Native teams and agents.

**Considered:** lefthook, a single fast binary with one YAML file, whose `stage_fixed` option runs `git add` on each fixed file ([docs](https://lefthook.dev/configuration/stage_fixed.html)).

### 8. One entry file sets up the runtime before the router

**Decision:** `apps/mobile/src/index.ts` is the app's entry. It loads the FormatJS polyfills, configures Unistyles' themes and starts i18next, in that order, then imports `expo-router/entry`.

- Formatting and plural rules need their polyfills before any module formats, and Unistyles must be configured before the first `StyleSheet.create` runs. Unistyles' [Expo Router guide](https://www.unistyl.es/v3/guides/expo-router) imports its configuration after `expo-router/entry`, which also works because routes load when first rendered; importing it first holds for any module, whatever it imports.

**Considered:** setting them up in the root layout, where import order would decide whether each setup runs before the code that needs it.

### 9. Two tab stacks share only the detail route

**Decision:** `src/app/(stocks)/` and `src/app/(watchlist)/` each hold one stack, anchored on their root screen with `unstable_settings` ([router settings](https://docs.expo.dev/router/advanced/router-settings.md)). `asset/[id]` is a one-line route in each group, composing the same feature screen, so the tab bar and the capsule stay on the detail screen.

- **Deep links:** a cold link to a route in both groups renders the first alphabetical match, so `markets://asset/AAPL` opens in the `(stocks)` stack, over Stocks; navigation inside the app keeps the current group ([shared routes](https://docs.expo.dev/router/advanced/shared-routes.md)).
- **Links across tabs:** `/` and `/watchlist` each exist in one tab, so a link to either switches tabs, such as plan 008's "Browse Stocks".
- **Android back** from the Watchlist root returns to Stocks, through `backBehavior="initialRoute"`, because Android treats the start destination as the last screen before the app exits.

**Considered:**

- **Array groups,** `(stocks,watchlist)/`, which copy every route into both tabs. A cold `markets://watchlist` would then open the Watchlist screen inside the Stocks tab, and every link across tabs would have to name its group.
- **A root stack that pushes the detail screen over the tabs.** It hides the tab bar and the capsule on detail, against [plan 002, Decision 2](002-design-spec.md#2-connection-status-is-an-app-level-capsule-above-the-tab-bar).

### 10. The device checks run on a development-only screen that leaves before merge

**Decision:** a checks screen, `(stocks)/checks.tsx`, reachable only in development builds through `markets://checks`, hosts what the shell can't show yet: the rolling-digit number with controls, the formatting table with a timing row, each haptic, the MMKV round trip and the sample capsule. It lives inside a tab's stack because expo-router 58.0.33 opens the first tab instead of any route without a tab trigger. The last code commit removes it, so it never reaches `main`, and the pull request keeps its commits and screenshots.

**A development-only gallery stays:** after the checks, Aitor decided to keep a gallery, `(stocks)/gallery.tsx`, reachable only in development builds through `markets://gallery`. It shows each shared component in all its states, with controls for the states that are hard to reach on the real screens, such as loading, offline, stale, empty and long Spanish text. It starts with the rolling-digit number and the range selector, and each later plan adds its components. Themes and language come from the device, and colors and type stay in the design system.

**Considered:** keeping the checks screen itself as the gallery. Its formatting table, haptics and storage rows only serve this plan's checks, so it still leaves, and the gallery starts with components only.

## Design

### Layout

```
pnpm-workspace.yaml        packages, release-age exclusions, allowed build scripts
package.json               root scripts, Prettier, ESLint, husky, lint-staged
tsconfig.base.json         strict settings shared by every package
eslint.config.js           flat config for the workspace
.claude/
  settings.json            format and typecheck hooks, allowlist for the workspace's checks
  skills/verify-on-device/ build, launch and check a screen with Argent on both platforms
  skills/new-feature/      scaffold a feature folder that follows the conventions
apps/mobile/
  app.config.ts            Markets, scheme markets, app IDs, phone only, languages, React Compiler, typed routes
  metro.config.js          withUnistylesConfig, applied last
  tsconfig.json            the @/ alias and the jest types
  src/
    index.ts               entry: polyfills, Unistyles, i18next, then expo-router/entry
    i18next.d.ts           typed keys from every English catalog
    app/
      _layout.tsx          NativeTabs, the navigation theme, the capsule's overlay
      +not-found.tsx       redirects to Stocks
      (stocks)/
        _layout.tsx        the Stocks stack, anchored on index
        index.tsx          Stocks
        asset/[id].tsx     Stock detail
        checks.tsx         the checks screen, removed before merge
        gallery.tsx        the development-only component gallery
      (watchlist)/
        _layout.tsx        the Watchlist stack, anchored on watchlist
        watchlist.tsx      Watchlist
        asset/[id].tsx     Stock detail
    features/
      markets/             index.ts, screen, locales/{en,es}.json
      watchlist/           index.ts, screen, locales/{en,es}.json
      asset-detail/        index.ts, screen, locales/{en,es}.json
      gallery/             index.ts, screen, a section per component, locales/{en,es}.json
    core/
      i18n/                i18next setup, language and locale resolution, the common catalog
      storage/             the MMKV instance
    ui/
      theme/               themes, tokens, Unistyles configuration and types
      motion/              tokens, feedback map, useMotionPreference, RollingNumber, diffSlots
      native/              RangeSelector.ios.tsx, RangeSelector.android.tsx, shared props
    lib/
      format/              Intl formatting and the polyfill loader
```

The `ios/` and `android/` folders are generated by Continuous Native Generation and ignored by git. Each route file only composes its feature's screen. In this plan, Stocks and Watchlist render their native header with the same title as their tab, over an empty scroll view that their feature plans fill; the detail header's title stays empty until plan 007 shows the symbol.

### Versions

The SDK-managed versions come from [Expo 58.1.0's bundled modules](https://unpkg.com/expo@58.1.0/bundledNativeModules.json) and its default template; the others are the latest stable releases on npm, pinned exactly in `package.json`.

| Package | Version |
|---|---|
| `expo` / `react-native` / `react` | 58.1.0 / 0.88.1 / 19.3.0 |
| `expo-router` / `@expo/ui` / `expo-symbols` / `expo-glass-effect` / `expo-localization` / `expo-dev-client` | ~58.0.33 / ~58.0.30 / ~58.0.5 / ~58.0.6 / ~58.0.5 / ~58.0.22 |
| Kept from the template: `expo-system-ui` / `expo-font` / `expo-linking` / `expo-constants` / `expo-status-bar` / `react-native-safe-area-context` | ~58.0.7 / ~58.0.12 / ~58.0.17 / ~58.0.16 / ~58.0.5 / ~5.11.1 |
| `react-native-reanimated` / `react-native-worklets` / `react-native-gesture-handler` / `react-native-screens` | 4.7.1 / 0.13.0 / ~3.3.0 / ~4.30.1 |
| `react-native-unistyles` / `react-native-nitro-modules` / `react-native-mmkv` | 3.9.0 / 0.37.2 / 4.3.2 |
| `react-native-pulsar` | 1.7.0 |
| `i18next` / `react-i18next` | 27.2.9 / 18.0.3 |
| `@formatjs/intl-numberformat` / `-pluralrules` / `-locale` / `-getcanonicallocales` | 10.1.2 / 7.1.2 / 5.5.2 / 3.4.2 |
| `typescript` / `@types/react` | ~6.0.3 / ~19.3.0, from the template; typescript-eslint supports TypeScript below 6.1 |
| `eslint` / `eslint-config-expo` / `eslint-plugin-boundaries` / `eslint-import-resolver-typescript` / `eslint-plugin-i18next` / `eslint-config-prettier` / `prettier` | 9.39.5 / 58.0.4 / 7.4.5 / 4.4.5 / 6.1.5 / 10.1.8 / 3.10.1 |
| `husky` / `lint-staged` | 9.1.7 / 17.6.2 |
| `jest-expo` / `jest` / `@types/jest` / `@react-native/jest-preset` / `test-renderer` / `@testing-library/react-native` | ~58.0.16 / 30.5.2 / 30.0.0 / 0.88.1 / 1.3.0, as jest-expo pins / 14.1.0 |
| `expo-doctor` | 1.21.9 |

- **Release age:** pnpm holds back releases younger than a day ([settings](https://pnpm.io/settings/dependency-resolution)), and Expo 58.1.0 and its packages were published on 2026-11-26. `pnpm-workspace.yaml` gains `minimumReleaseAgeExclude` entries for them, each with a note to remove it once the version is older than the limit, as for Argent.
- **Build scripts:** pnpm fails an install on any dependency build script not yet reviewed ([settings](https://pnpm.io/settings/build)), so each one gets an `allowBuilds` entry after review.
- **Layout:** pnpm's default isolated layout, which [Expo's monorepo guide](https://docs.expo.dev/guides/monorepos/) supports from SDK 54.
- **Toolchain:** Xcode 27.2 with the iOS 27.2 simulator runtime; Android Studio 2025.3 with its bundled JDK; the Pixel_10_Pro emulator on API 37 as the main Android device, and an Android 12 image (API 32) for the Pulsar check, which wasn't installed, as the Outcome records. `CLAUDE.md` lists the Xcode and Android Studio setup, and the `verify-on-device` skill names the devices.

### App config

- **Identity:** the name Markets, the scheme `markets`, and `com.aitorct.markets` as the iOS bundle identifier and the Android package, so builds run without a prompt. `ios.supportsTablet` is off.
- **Languages:** expo-localization's plugin declares `supportedLocales: ['en', 'es']`, so iOS Settings and Android 13 and later offer a per-app language ([docs](https://docs.expo.dev/versions/v58.0.0/sdk/localization.md)), and `supportsRTL: false`, so a device in a right-to-left language doesn't mirror the English interface before an RTL language ships.
- **Runtime:** React Compiler and typed routes on. expo-dev-client with `toolsButton: false` and `showMenuAtLaunch: false`, so its controls stay out of screenshots ([docs](https://docs.expo.dev/versions/v58.0.0/sdk/dev-client.md)).

### Theme

- `ui/theme/colors.ts` holds `light` and `dark` with every color token in camelCase, such as `textPrimary` and `chartFill`; aliases such as `neutral` resolve to their target.
- `ui/theme/typography.ts` holds each style from `tokens.md` per platform: SF Pro sizes on iOS, the same sizes in sp with Roboto on Android, except `largeTitle` at 22/28 and `segment` at 14/20 medium. Numeric styles set `fontVariant: ['tabular-nums']`, and `priceDisplay` sets its −1 tracking.
- `ui/theme/spacing.ts`, `radius.ts` and `shadow.ts` hold the rest, with `rowMinHeight` and `touchTarget` per platform.
- `ui/theme/unistyles.ts` calls `StyleSheet.configure` with both themes and `adaptiveThemes: true`, so the app follows the system appearance, and declares the themes' types for `react-native-unistyles`.
- **Native chrome takes colors as props,** set explicitly so dynamic color can't replace the brand:
  - **iOS:** the tabs' colors are `DynamicColorIOS({ light, dark })` values, which adapt to the glass and the appearance without a re-render. `tintColor` colors only the selected icon and label, and `backgroundColor` has no effect from iOS 26.
  - **Android:** `iconColor` and `labelStyle` for the default and selected states, `indicatorColor` from `nav-indicator`, `rippleColor` and `backgroundColor`, read through `useUnistyles()`.
  - The stacks get a navigation theme built from the tokens.

### Translation and formatting

- **Catalogs:** each feature keeps `locales/en.json` and `es.json` as its namespace, and `core/i18n` holds the `common` namespace for app-wide strings such as the capsule's. Features export their catalogs from `index.ts`, and the root layout registers them, so `core` never imports a feature. `i18next.d.ts` types every key from the English catalogs.
- **Language and locale,** from `expo-localization`'s `getLocales()`:
  - the first of the device's preferred locales whose language the app has a catalog for sets the language, and English otherwise; i18next starts synchronously with the bundled catalogs (`initAsync: false`);
  - that same locale sets the formatting locale when it's in the supported list, en-US and es-ES for now; otherwise the default of the app's language does, so es-MX formats as es-ES and a German phone in English as en-US;
  - numbers and dates both use the formatting locale, and times follow the device's 24-hour setting from `getCalendars()`.
  - A unit test covers the resolution: es-ES, es-MX, en-GB, a German device that prefers Spanish second, and a German device alone.
- **This plan's strings,** against [`ux-foundations.md`, section 7](../docs/design/ux-foundations.md#7-content-direction):

  | Key | English | Spanish |
  |---|---|---|
  | Stocks screen title, used by its tab and its header | Stocks | Acciones |
  | Watchlist screen title, used by its tab and its header | Watchlist | Favoritos |
  | Range labels | 1D 1W 1M 3M 1Y 5Y | 1D 1S 1M 3M 1A 5A |
  | Spoken range labels, as plural keys | 1 day, 1 week, 1 month, 3 months, 1 year, 5 years | 1 día, 1 semana, 1 mes, 3 meses, 1 año, 5 años |
  | Range selector's label for screen readers | Chart period | Periodo del gráfico |
  | Capsule, in `common` | Reconnecting… / Can't reach the market | Reconectando… / No se puede conectar con el mercado |

  The spoken labels are i18next plural keys, so they exercise `PluralRules` on device; Spanish adds the `_many` form, which the catalog test allows. The capsule's keys are the spec's final strings and stay for plans 005 and 006.
- **The polyfill loader** in `lib/format` uses static imports with `.js` subpaths, in FormatJS's order: `getCanonicalLocales`, `Locale` and `PluralRules` through their detecting `polyfill.js`, then `NumberFormat` through `polyfill-force.js`, each followed by the data of every supported formatting locale. The polyfill also replaces `Number.prototype.toLocaleString`.
- **`lib/format`** takes decimal strings and the formatting locale, and returns strings or parts:
  - `formatPrice` and `formatPriceParts`, at the asset's precision in US dollars;
  - `formatChange` and `formatPercent`, with `signDisplay: 'exceptZero'` and a tone taken from the `plusSign` and `minusSign` parts, not from characters, so a value that rounds to zero is neutral. Negative values keep `Intl`'s hyphen-minus, and `ux-foundations.md`'s "−12,34 %" example changes to match;
  - `formatCompactCurrency` for market caps and `formatCompactNumber` for volume. In Spanish, compact values use forms such as "mil M" and "B" for *billón*; the check confirms them on device;
  - `formatTime` and `formatDateTime`, on Hermes's own `DateTimeFormat` with the same locale, unless the check finds a gap.

  Each formatter is cached per locale and options, because building a `NumberFormat` is the expensive step.

### Motion

- **`ui/motion/tokens.ts`:** every duration, delay, interval, curve and spring in [`motion.md`, section 2](../docs/design/motion.md#2-motion-tokens), with iOS and Android values through `Platform.select`. Android springs set `mass: 1`.
- **`ui/motion/feedback.ts`:** the feedback map in [section 3](../docs/design/motion.md#3-feedback-map), one semantic name per interaction with its motion token and its preset, with Decision 3's Android mapping. Every play function runs inside a worklet. At startup the app preloads every preset in the map by its native name with `Settings.preloadPresets`, and on Android turns off Pulsar's engine.
- **`useMotionPreference()`** reads one shared store in `ui/motion`, with a single `AccessibilityInfo` listener for `reduceMotionChanged`. Its first value comes from Reanimated's `useReducedMotion()`, and it mirrors the value into one shared value made with `makeMutable`, read and written with `.get()` and `.set()` so worklets and React Compiler both see it, as [section 5](../docs/design/motion.md#5-reduced-motion-and-haptics-settings) describes. The token helpers pass `reduceMotion` explicitly.
- **`RollingNumber`,** built to [`motion.md`, section 4.2](../docs/design/motion.md#42-rolling-digits-in-the-detail-header) with no change tint ([plan 002, Decision 9](002-design-spec.md#9-rows-update-in-place-with-no-tint)). It takes `formatPriceParts`' output and a direction: up or down for a tick, the shortest way for a scrub release, none for a snapshot. A pure `diffSlots(prevParts, nextParts, mode)` keys slots by place value from the decimal separator. Each changed slot moves its strip of digits with `spring.digit`; separators fade over `duration.fast`; line height comes from `onLayout`; the container's label is the full price, the glyphs are hidden from screen readers, it isn't a live region, and it stays left to right in right-to-left layouts. Under reduced motion the strips jump.

### The capsule's overlay

The root layout renders one overlay after `NativeTabs`, with `pointerEvents="box-none"` and an explicit `zIndex`, as Expo's SDK 58 template does ([template](https://unpkg.com/expo-template-default@58.0.36/src/app/_layout.tsx)). Plans 005 and 006 put the status capsule there, so it floats 8 points or dp above the tab bar on every screen and never re-enters on navigation.

- **Its offset:** native tabs don't expose the tab bar's height ([known limitations](https://docs.expo.dev/router/advanced/native-tabs.md#known-limitations)), so the offset is the tab bar's height per platform plus the window's bottom safe-area inset, as the template's `BottomTabInset` does with 50 points on iOS and 80 dp on Android ([theme.ts](https://unpkg.com/expo-template-default@58.0.36/src/constants/theme.ts)). The check measures both values on iOS 27.2 and Android from screenshots.
- **If it can't hold on both platforms,** the capsule renders at the bottom of each tab's content instead, with its state kept in `core` so navigation doesn't replay its entrance. That changes "rendered once at app level" in [plan 002, Decision 2](002-design-spec.md#2-connection-status-is-an-app-level-capsule-above-the-tab-bar) and [`ux-foundations.md`, section 5.3](../docs/design/ux-foundations.md#53-connection-and-stale-prices), so the Outcome records it and the spec is updated.
- **The sample capsule:** on iOS a `GlassView` whose `glassEffectStyle` animates in, with the solid fallback when `isLiquidGlassAvailable()` or `isGlassEffectAPIAvailable()` is false; on Android a snackbar on `inverse-surface`. It shows the capsule's two `common` strings.

### The range selector

`ui/native/RangeSelector` exports one component and one props type: six options with their visible and spoken labels, the selected key, a label for screen readers and a change handler. Expo UI's own [segmented control replacement](https://unpkg.com/@expo/ui@58.0.30/src/community/segmented-control/SegmentedControl.android.tsx) is the reference implementation.

- **iOS:** Expo UI's SwiftUI `Picker` with the `pickerStyle('segmented')` modifier, full width.
- **Android:** Expo UI's `SingleChoiceSegmentedButtonRow` with `SegmentedButton` and explicit `colors` from the theme. Its only slot is the label, so Compose's checkmark stays. If six labels and the checkmark don't fit at 360 dp and 200% font scale, a row of `ToggleButton`s, Material's standard button group, as [plan 002, Decision 4](002-design-spec.md#4-the-range-selector-is-native-with-six-segments) describes.
- The change handler plays `selection`, once per committed change and never for the selected range, unless the native control already plays its own.

Plan 007 uses it unchanged.

### Tooling

- **TypeScript:** `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride` and `noFallthroughCasesInSwitch` in `tsconfig.base.json`. The app's own `tsconfig.json` holds the `@/` alias for `src` and adds `jest` to `types`, because TypeScript 6 defaults `types` to none. The `typecheck` script generates Expo Router's types first, as the [typed routes docs](https://docs.expo.dev/router/reference/typed-routes.md) describe, so a fresh clone typechecks without starting the dev server.
- **ESLint:** Decisions 5 and 6. Only `ui/native` may import `@expo/ui/swift-ui` and `@expo/ui/jetpack-compose`. A Jest test lints sample code with `ESLint#lintText(code, { filePath })` and expects each of these to fail: every boundary rule in its aliased and relative forms, a platform Expo UI import outside `ui/native`, the deprecated native tabs import, a raw JSX string, a hard-coded accessibility label and a left or right style.
- **Jest:** jest-expo's preset with `@react-native/jest-preset`, React Native Testing Library, Reanimated's test setup, and `@formatjs/.*` added to the transformed modules in Expo's pnpm form, because FormatJS ships only ES modules. The setup loads the same polyfill loader as the app, and the test script pins `TZ`.
- **Root scripts:** `ios`, `android`, `typecheck`, `lint`, `format`, `test` and `expo-doctor`, named after the tool because pnpm has a built-in `doctor` command of its own.

### AI workspace

- **`verify-on-device`,** which every later plan's definition of done uses: start Metro, build or launch the app with Argent on the iOS simulator and the Android emulator, open a screen by deep link, and check it by screenshot and accessibility tree, in light and dark and in both languages. Plan 004 extends it with the mock server.
- **`new-feature`:** scaffold a feature folder with its `index.ts`, screen and English and Spanish catalogs, register the catalogs in the root layout and `i18next.d.ts`, and add its route files, within the boundary rules.
- **`.claude/settings.json`:** a hook that formats each file Claude Code edits with Prettier, a hook that runs `pnpm typecheck` when a turn ends, and an allowlist for `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm format`. Every `node` and `npx` command still asks first.

### Checks in this plan

Each check runs with Argent on the iOS 27.2 simulator and the Pixel_10_Pro emulator, in light and dark, unless the row names another device. Dynamic Type, font scale, language, appearance and reduced motion are set through Argent where it supports them, and through `xcrun simctl` or `adb` otherwise: appearance through `xcrun simctl ui … appearance` and `adb shell cmd uimode night`, because the native chrome follows only the system setting.

| Check | Pass when | Result goes to |
|---|---|---|
| Native tabs | Both tabs show their label and symbol in English and Spanish; the iOS 27.2 tab bar's layout for two tabs, with `minimizeBehavior="never"`, is compared side by side with the Stocks mockup, and each difference is listed; on Android, with a wallpaper whose dynamic color isn't blue, the selected tab still uses `accent` and `nav-indicator` | This plan's Outcome |
| Shared routes | Detail opens inside the tab it was opened from, with that tab selected and the tab bar visible, and back returns to it; a cold `markets://asset/AAPL` opens detail with Stocks selected; `markets://watchlist` opens the Watchlist tab; a link to `/watchlist` from Stocks switches tabs; an unknown route opens Stocks; Android back from the Watchlist root shows Stocks | This plan's Outcome |
| Capsule over the tab bar | The sample capsule sits 8 points or dp ±1 above the tab bar on Stocks, Watchlist and detail, measured on screenshots, with Android's gesture and three-button navigation and in Spanish at the largest text size; it stays put while screens push and pop and never replays its entrance; taps beside it reach the content and the tabs; an iOS screen recording shows no solid or blank glass frame as it enters and leaves | This plan's Outcome, and the offset in the hand-offs |
| Range selector | Six segments with the labels above; every label shows in full at the largest iOS accessibility size and at 360 dp and 200% on Android, in brand colors in both themes; screen readers read "1 week" and "1 semana" with the selected state; each change plays one haptic, tapping the selected range plays none, and the native control adds none of its own | This plan's Outcome; the Android mockup and the RangeSelector card |
| Unistyles and MMKV | The lockfile holds one `react-native-nitro-modules`, both build, and a value saved on the checks screen shows again after a force quit and relaunch | Record 0005, check 1 |
| Theme colors in native chrome | Switching the system appearance while the app runs updates screens, headers, the tabs and the range selector without a restart, with no white frame during a push and a legible status bar | Record 0005, check 3, its Expo UI half |
| Number formatting on Hermes | The checks screen lists every Jest case with its expected value and a match mark, and shows "all N match" in en-US, in es-ES, and on a device set to es-MX, which shows es-ES values; dates compare after normalizing spaces; the Spanish compact values are recorded | Record 0009 |
| Plural rules | `describe` reads "1 month", "3 months", "1 mes" and "3 meses" from the spoken range labels on both platforms | Record 0006's plural rules check |
| Formatting cost | The timing row formats 1,000 prices to parts in a development build, and each platform's time is recorded | Record 0009, and the hand-off to 007 |
| Pulsar | On the iOS simulator, each haptic plays Pulsar's simulator sound with no warning in the log; `adb shell dumpsys vibrator_manager` shows the Android 14 presets on the Pixel_10_Pro, and AndroidX's fallbacks on the Android 12 emulator; with touch feedback off on Android 12, nothing plays | This plan's Outcome; the feel is judged in plan 009 |
| jest-expo | The installed version matches SDK 58.1.0's ~58.0.16 | This plan's Outcome |
| Rolling digits | Up and down ticks roll only the changed slots, in their direction; 999.99 to 1,000.01 and 9999,99 US$ to 10.000,01 US$ add the new slot and separator, and every slot settles together; a scrub release rolls each slot at most five places; an unchanged price or a snapshot doesn't roll; VoiceOver and TalkBack read the whole price as one element, and a tick while it has focus announces nothing | This plan's Outcome |
| Reduced motion | Turning Reduce Motion or Remove animations on while the app runs makes the next price change jump, and turning it off restores the roll, without a restart | This plan's Outcome |
| Checks screen removed | After the removal commit, `markets://checks` opens Stocks, and none of the checks screen's files or catalog keys remain | This plan's Outcome |

### Hand-offs to later plans

| Plan | Item |
|---|---|
| 005 | `core/logging`, the leveled logger in plan 000, section 7.6, which the realtime layer and the route error boundary report to |
| 005, 006 | The capsule's overlay: `CapsuleSlot` in `ui/overlay`, rendered once in the root layout, takes the capsule as its children and sits 8 points or dp above the tab bar, measured on Android by `TabContent` around each tab's stack; the offsets this plan measured are in the Verification table. The list's bottom padding grows when the capsule appears, as plan 002's capsule row says |
| 006 | As the plan's first task, plan 002's rows in full: fast scrolling on an Android release build with live prices and one Skia sparkline canvas per row across the full Stocks list, with the result added to records 0001 and 0004; Legend List's pull to refresh under the iOS large title; one recycled row where tap, swipe, long-press and vertical scroll each work, none triggers another, and recycling resets the swipe offset with `useRecyclingEffect`; the swipe ignoring drags that start in Android's back-gesture edge; `expo-symbols` on Android: filled glyphs from the `_Filled` Material Symbols font, no blank first frame on a recycled row, and glyph size at 200% font scale, with an Android icon wrapper in `ui` as the fallback; and a theme switch reaching recycled rows, record 0005's check 2. Native tabs document that scroll-edge detection can fail with FlatList ([known limitations](https://docs.expo.dev/router/advanced/native-tabs.md#known-limitations)), so the check includes the iOS tab bar's scroll-edge appearance over Legend List; `disableTransparentOnScrollEdge` has no effect from iOS 26 |
| 006 | The route error view in `ui`, exported as `ErrorBoundary` from every route file, both `asset/[id]` routes included, logging to `core/logging`; one cold start on the Android release build, recorded as plan 010's startup baseline |
| 006 | The gallery's redirect outside development builds, checked on the first release build |
| 007 | As the plan's first task, plan 002's rows in full: Victory Native's five checks in record 0004, with the range morph on Victory's points; scrub against scroll, with the scroll view in the legacy `Gesture.Native()`, where holding 150 ms then dragging scrubs without scrolling, a quick vertical drag scrolls, and pull to refresh still works, on both platforms; `Stack.Toolbar.View` running the star's animation, keeping the glass background and a 44 pt or 48 dp target, with the inline title legible as content scrolls under it; and the chart picking up theme colors, record 0005's check 3. Then the `charts` skill from those checks |
| 007 | `RangeSelector` from `ui/native`, with its options from `useRangeOptions()` in `features/asset-detail`, which the gallery already uses; the formatting cost this plan measured, with the points prepared in chunks if one range takes more than a frame on a release build; the percent setting the detail change line's single tone, so on 1D the header always matches the row, and "+$0.01 (0.00%)" is neutral with no arrow; the longest Spanish compact value, for the stat tile's width; the development-only render failure in the chart, with [`ux-foundations.md`, section 5.5](../docs/design/ux-foundations.md#55-route-error-recovery)'s criterion |
| 007 | The price display caps its text scaling: at iOS's largest accessibility size, `RollingNumber` clipped a Spanish price to "189,2…" on the checks screen |
| 007 | Times follow a change of the device's time zone: `lib/format` caches each date formatter with the zone the app started in, so the chart's times need the cache cleared when the zone changes |
| 008 | Watchlist rows animating in and out, before the tab's list is built; if it fails, rows close the gap at once and Legend List stays. "Browse Stocks" links to `/`, which switches tabs |
| 006 to 010 | The development-only gallery at `markets://gallery`: each plan adds its shared components and their states |
| 009 | On Android, the window shows the system's gray instead of the theme's background for the moment before the first render, most visibly in dark mode; the splash screen sets it |
| 009 | With VoiceOver and TalkBack on physical phones, a price tick announces nothing while the rolling number has focus |

## Tasks

0. Save this plan as `plans/003-foundation.md` with status Accepted. Add record 0009, the "Partly replaced by 0009" row in record 0006's header, both indexes, and in `plans/README.md` the 003 row without "library spike" and plans 006 to 008's rows naming the checks they now open with, 008's as a check for a nice-to-have: `docs(plans): add 003-foundation`.
1. Align the spec and records with this plan: a dated note in the Validation sections of records 0001 and 0004; `motion.md` section 3 with Decision 3's mapping and engine switch, and section 4.3's header star check under plan 007; the 0001 row in `docs/design/README.md`; and `ux-foundations.md`'s "−12,34 %" example with the hyphen-minus: `docs: align the spec with plan 003`.
2. Create the pnpm workspace and the Expo app from SDK 58's default template, trimmed to the layout above, with the app config, the entry file, the ignored native folders, the release-age exclusions and the allowed build scripts: `chore(mobile): scaffold the Expo app`.
3. Add TypeScript strict, ESLint with the boundary, string, right-to-left and import rules, Prettier, Jest, and the pre-commit hook, with the lint test: `chore(tooling): add typecheck, lint, format, tests and the pre-commit hook`.
4. Convert the tokens into `ui/theme` and configure Unistyles, with the contrast test: `feat(ui): add the themes from the design tokens`.
5. Add MMKV in `core/storage` on the shared Nitro version: `chore(core): add MMKV storage`.
6. Add the polyfill loader and `lib/format`, with tests on rounding boundaries, tiny negatives, sub-dollar precision, large market caps, es-ES grouping, the "US$" suffix, Spanish compact forms and times in both clock settings: `feat(lib): add locale-aware number and date formatting`.
7. Add i18next with typed catalogs, the `common` namespace, and language and locale resolution, with tests for the resolution and for English and Spanish having the same keys: `feat(core): add translation with English and Spanish catalogs`.
8. Add the motion tokens, the feedback map with preloading and the engine switch, and `useMotionPreference()`, with tests for the Android damping values, the preset mapping by Android version and the preference updates: `feat(ui): add motion tokens and the feedback map`.
9. Add `RollingNumber` and `diffSlots`, with tests for a digit count change, en-US and es-ES separators, equal strings and a scrub release: `feat(ui): add the rolling-digit number`.
10. Add the native tabs, both stacks, the detail routes, the not-found redirect, Android's back behavior and the themed chrome: `feat(app): add native tabs with a shared detail route`.
11. Add the capsule's overlay in the root layout: `feat(app): add the overlay for the status capsule`.
12. Add `RangeSelector` in `ui/native`: `feat(ui): add the native range selector`.
13. Add the `verify-on-device` and `new-feature` skills, and the hooks and allowlist in `.claude/settings.json`: `chore(ai): add the device check and feature skills, and the editing hooks`.
14. Add the checks screen and run every check on both platforms: `chore(dev): add the foundation checks screen`.
15. Record the results in records 0005, 0006 and 0009: `docs(decisions): add the foundation check results`. Update the Android detail artboard and the RangeSelector card, re-export their PNGs, and update the range selector in `docs/design/README.md`, `ux-foundations.md`, and `radius-group-inner` in `tokens.json` and `tokens.md`, plus the README's 0006 and 0008 rows: `docs(design): settle the Android range selector`.
16. Remove the checks screen: `chore(dev): remove the foundation checks screen`.
17. Add the development-only component gallery: `chore(dev): add the component gallery`.
18. Update `CLAUDE.md`: the commands and toolchain; the boundary list with the two rules this plan adds; the project skills that now exist; the gallery, which each plan adds its components to; and the `expo-router` skill's native tabs import, `expo-router/unstable-native-tabs`, against SDK 58's `expo-router/native-tabs` ([docs](https://docs.expo.dev/router/advanced/native-tabs.md)): `docs: update the guide for the foundation`.
19. Close the plan: Outcome, Verification and AI notes, status Done, `plans/README.md`: `docs(plans): close 003-foundation`.

## Acceptance criteria

- **Fresh clone:** in a new clone, after `nvm use` and `pnpm install`, `CI=1 pnpm ios` and `CI=1 pnpm android` finish without a prompt and open the app on Stocks on the iOS 27.2 simulator and the Pixel_10_Pro emulator, and `pnpm expo-doctor` reports no problems.
- **Checks:** `pnpm typecheck`, `pnpm lint` and `pnpm test` pass. An import across any boundary, aliased or relative, an import of `@expo/ui/swift-ui` or `@expo/ui/jetpack-compose` outside `ui/native`, an import of `expo-router/unstable-native-tabs`, a raw string in JSX, a hard-coded accessibility label, or a left or right style fails lint.
- **Pre-commit:** committing a misformatted staged file formats it, an unstaged change in the same file stays unstaged, and a lint error stops the commit.
- **Navigation:**
  - In English and Spanish, the tabs show "Stocks" and "Watchlist", or "Acciones" and "Favoritos", with their symbols, and each tab's header shows the same title: a large title on iOS, the top app bar's title on Android.
  - Opened from either tab, detail pushes inside that tab with the tab bar visible and that tab selected, and back returns to it; its header shows no title yet.
  - A cold `markets://asset/AAPL` opens detail with Stocks selected, and back shows Stocks.
  - `markets://watchlist` opens the Watchlist tab, and an unknown route opens Stocks.
  - On Android, back from the Watchlist root shows Stocks.
- **Themes:**
  - In light and dark, every screen, header and tab bar uses that theme's tokens, with no white frame during a push and a legible status bar.
  - Switching the appearance while the app runs updates the screens, headers, tabs and range selector without a restart.
  - On Android, with a wallpaper whose dynamic color isn't blue, the selected tab still uses `accent` and `nav-indicator`.
  - The contrast test passes for all 33 pairs in `tokens.md`.
- **Storage:** the lockfile holds one `react-native-nitro-modules`, and a value saved on the checks screen shows again after a force quit and relaunch, on both platforms.
- **Range selector:**
  - Six segments, 1D 1W 1M 3M 1Y 5Y in English and 1D 1S 1M 3M 1A 5A in Spanish.
  - Every label shows in full at the largest iOS accessibility size, and at 360 dp and 200% on Android, in brand colors in both themes.
  - Screen readers read "1 week" and "1 semana", with the selected state.
  - Each change plays one haptic, and tapping the selected range plays none.
- **Formatting:**
  - The checks screen shows "all N match" in en-US, in es-ES, and on a device set to es-MX, which shows es-ES values.
  - Screen readers read "1 month" and "3 months", and "1 mes" and "3 meses".
  - Each platform's time for 1,000 prices is recorded in record 0009.
- **Rolling digits:**
  - Up and down ticks roll only the changed slots, in their direction.
  - 999.99 to 1,000.01, and 9999,99 US$ to 10.000,01 US$, add the new slot and separator, and every slot settles together.
  - A scrub release rolls each slot at most five places, and an unchanged price or a snapshot doesn't roll.
  - VoiceOver and TalkBack read the whole price as one element, and a tick while it has focus announces nothing.
- **Reduced motion:** turning Reduce Motion or Remove animations on while the app runs makes the next price change jump, and turning it off restores the roll, without a restart.
- **Haptics:**
  - On the iOS simulator, each haptic plays Pulsar's simulator sound with no warning in the log.
  - `dumpsys vibrator_manager` shows the Android 14 presets on the Pixel_10_Pro, and AndroidX's fallbacks on the Android 12 emulator.
  - With touch feedback off on Android 12, nothing plays.
- **Capsule:**
  - It sits 8 points or dp ±1 above the tab bar on Stocks, Watchlist and detail, measured on screenshots, with Android's gesture and three-button navigation, and in Spanish at the largest text size.
  - It stays put while screens push and pop and never replays its entrance, and taps beside it reach the content and the tabs.
  - An iOS screen recording shows no solid or blank glass frame as it enters and leaves.
- **AI workspace:** editing a file in Claude Code formats it, typecheck runs when a turn ends, and `verify-on-device` reaches Stocks and its screenshot on both platforms from a fresh session.
- **Checks screen removed:** after the removal commit, `markets://checks` opens Stocks, and none of its files or catalog keys remain.
- **Gallery:** in a development build, `markets://gallery` opens the gallery in the Stocks tab, with the rolling-digit number's cases and the range selector, in English and Spanish, on both platforms. Outside development builds the route redirects to Stocks.
- **Records:** 0005, 0006 and 0009 hold their results, 0001 and 0004 name the plans that run their checks, and the Android mockup and the RangeSelector card show the settled control.

## Verification

- **Commands:** `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm expo-doctor` from the root, pasted into the pull request.
- **Pre-commit:** a scripted run in a scratch commit: a misformatted staged file, a partly staged file, and a lint error.
- **Fresh clone:** a clean clone into a temporary folder, `pnpm install`, then `CI=1 pnpm ios` and `CI=1 pnpm android`.
- **On device with Argent:** the checks table above, with screenshots of both platforms in the pull request. The Android 360 dp width comes from `adb shell wm density`, and 200% from `font_scale`. The Pulsar check also runs on the Android 12 emulator.
- **Accessibility tree:** Argent's `describe` confirms the tab labels, the range segments' spoken labels and the rolling number's single label.
- **Reviews:** `/code-review` and the `code-reviewer` subagent on the branch; findings fixed or answered in the pull request.

## Risks

| Risk | Mitigation |
|---|---|
| The tab bar's height can't be read at runtime, so the capsule's offset comes from per-platform values | The check measures them on iOS 27.2 and Android; if they don't hold, the capsule renders per tab with its state in `core`, and the spec records the change |
| MMKV 4.3.2 was generated with Nitro 0.35.9, while Unistyles 3.9.0 needs Nitro 0.37.1 or later | Record 0005's first check builds both on 0.37.2; if MMKV fails, MMKV 3.3.3, which doesn't use Nitro, keeps the same synchronous storage |
| The `expo-router` skill names the deprecated native tabs import | Lint bans it, and `CLAUDE.md`'s table of skill differences gains the SDK 58 path |
| A native module doesn't link under pnpm's isolated layout | Switch the workspace to the hoisted layout and record it in the Outcome |
| Unistyles' Metro integration swaps React Native's components in every package, Expo UI's included | The theme check covers native tabs and Expo UI; a component that misbehaves is wrapped with `withUnistyles` or imported from `react-native/index.js`, as the [Unistyles skill](../.agents/skills/react-native-unistyles-v3/references/setup-guide.md) describes |
| The Android fallback for the range selector, `ToggleButton`, wraps Compose's Material 3 Expressive API, which Compose marks experimental | Expo UI itself is a stable release, and `ToggleButton` is used only if `SegmentedButton` doesn't fit; the Outcome records it if so |
| The FormatJS polyfill adds parse time at startup, and per-point formatting in plan 007 could be slow | Only two locales' data load; the timing row gives plan 007 an upper bound, and plan 006 records a release cold start as the startup baseline |
| Dates come from each platform's formatter, while Jest uses Node's | Jest pins `TZ`, the table passes an explicit time zone, and dates compare after normalizing spaces |
| Six segments don't fit at 360 dp and 200% on Android | A row of `ToggleButton`s, already the recorded fallback |
| Haptic feel can't be judged on simulators | This plan checks which preset plays; plan 009 judges the feel on physical phones |
| A moved check fails in plan 006, 007 or 008 | Each has a recorded fallback that changes one component, and it runs before that feature's code depends on the library |
| Plan 006's theme check finds that a switch misses recycled rows | Record 0005's fallback, plain StyleSheet with a small theme hook, is a mechanical change |
| ESLint 9 receives no more fixes | It lints development code only; the upgrade to ESLint 10 follows eslint-config-expo's support for it |

## Outcome

The foundation is in place. A fresh clone installs with `pnpm install`, passes `pnpm expo-doctor`, and opens on Stocks as a development build on the iOS 27.2 simulator and the Pixel_10_Pro emulator. The app has:

- native tabs for Stocks and Watchlist, with one detail route in both stacks;
- light and dark themes built from the tokens;
- English and Spanish catalogs with typed keys, and formatting through FormatJS by locale;
- the motion tokens, the feedback map and the rolling-digit number;
- MMKV storage;
- the overlay where plans 005 and 006 place the status capsule;
- the native range selector;
- a development-only component gallery.

Typecheck, lint with the boundary, string, right-to-left and import rules, the tests and the pre-commit hook run from the root. The `verify-on-device` and `new-feature` skills and the editing hooks are in place. Every check this plan kept ran on both platforms. Six parts couldn't be observed on simulators or development builds, as the Verification table reports: the two Android 12 checks, iOS's own segmented-control haptic, the simulator's haptic sound, whether a tick announces anything while the price has focus, and the gallery's redirect in a release build. `motion.md`'s checklist for plan 009 covers the haptics, and the hand-offs give the other two to plans 006 and 009.

The differences from the plan, and why:

- **Android's range selector is Material 3's connected button group, from a local Expo module.**
  - The plan's first choice, Expo UI's `SegmentedButton` row, worked, but it puts a checkmark on every segment, which suits a set of filters rather than one choice of range, and it didn't match the design system's card.
  - Expo UI 58's `ToggleButton` takes no connected shapes, and its Compose primitives animate color but not corner radii, so a version built from them changed shape with no motion.
  - Material 3's own `ToggleButton`s with `ButtonGroupDefaults`' connected shapes morph on press and on selection, and Expo UI already ships that Material 3 version, 1.5.0-beta01. So `apps/mobile/modules/connected-button-group` is one Kotlin file that renders them inside Expo UI's `Host`, pinned to the Compose and Material 3 versions Expo UI uses, so the app carries one copy of each.
  - Each segment draws at 40 dp with a 48 dp touch target, as Material's buttons do. The shape morphs over about 300 ms, and the color switches at once, as in Material's own control.
  - It takes the place of the custom Compose view that plan 002 had set aside. The spec, the card, `tokens.json`, the Expo UI rule and `CLAUDE.md` now describe it.
- **iOS keeps the segmented control at the system's 32 points,** below the 44-point target. SwiftUI's next native size, `controlSize('large')`, gives 49 points, which looked too large on device, and there's no native size between them. `ux-foundations.md` records the exception. The control also keeps the system's thumb colors, because the `surface-elevated` thumb that `tokens.md` names almost disappeared into the track in dark mode.
- **The capsule's offset is measured on Android.** The template's fixed 80 dp held at default settings, but at 200% font scale Material's navigation bar grows by about 12 dp, and the capsule overlapped it by about 3 dp. Each tab's stack now reports where its content ends, through `measureInWindow`, and the capsule sits 8 dp above that. iOS's tab bar doesn't grow with text size, so iOS keeps the fixed 50 points. The capsule is still rendered once at app level, so plan 002's Decision 2 holds and the per-tab fallback wasn't needed.
- **Dates follow each platform's wording.** Only `NumberFormat` is polyfilled, so dates come from Hermes's own `DateTimeFormat`. In en-US, iOS writes "Nov 26 at 2:31 PM" where Android and Node write "Nov 26, 2:31 PM". The shared test cases accept both, and record 0009 records it.
- **The modules differ from the planned layout in places:**
  - `ui/navigation` holds the native chrome's colors and header options, and `ui/overlay` holds the capsule's slot, `CapsuleSlot`, with `TabContent` and `useTabBarClearance` for its offset;
  - `ui/theme` keeps spacing, sizes, radii and shadows in `layout.ts`, and the two themes in `themes.ts`, rather than in three files;
  - the lint test runs ESLint's command line once over a temporary folder of sample files, because Jest's module system breaks eslint-plugin-i18next, rather than calling `ESLint#lintText`.
- **Feature catalogs register in `src/i18n.ts`,** which the entry file imports before Expo Router, rather than in the root layout. Translation is ready before the first route renders, and the boundary rules let entry files import features, while `core` can't. The `new-feature` skill follows the code.
- **A development-only gallery stays.** Decision 10 had set one aside. After the checks screen left, Aitor asked for a screen showing the shared components, so `markets://gallery` shows the rolling-digit number and the range selector with controls for their hard-to-reach states, in development builds only. Each later plan adds its components. Decision 10, the tasks and the acceptance criteria were amended before it was built.
- **ESLint stays on version 9, which reached end of life on 2026-08-06.** Decision 6 first called it maintained. Expo SDK 58's `expo lint` still installs ESLint 9 with `eslint-config-expo`, whose React plugin breaks on ESLint 10, so Decision 6 now says so and names when to revisit it.
- **The doctor script is `pnpm expo-doctor`,** because pnpm 12 has a built-in `doctor` command.
- **The Android 12 checks didn't run:** AndroidX's haptic fallbacks below Android 14, and silence with touch feedback off. The emulator image wasn't installed. Unit tests cover the mapping by Android version, and on API 37 each feedback name played its expected constant through the system call.
- **The app runs on iOS 26 and later.** The code review found that iOS headers are transparent, which only works where iOS 26 draws its scroll-edge effect, while the deployment target was still Expo's default, iOS 16.4. A production app would also support earlier versions, with a non-glass version of each glass surface, such as the headers, the tab bar and the capsule, built and checked on those versions. This take-home sets `ios.deploymentTarget` to 26 to fit its time frame, as `CLAUDE.md` records.
- **Five new hand-offs,** in the table above: plan 006 checks the gallery's redirect on its release build; plan 007 caps the price display's text scaling and follows a change of time zone; and plan 009 sets Android's window background before the first render and checks a focused price with screen readers on physical phones.

### Verification

| Check | Result |
|---|---|
| Commands | `pnpm typecheck`, `pnpm lint` and all 218 tests pass; `pnpm expo-doctor` passes 20 of 20 checks |
| Lint rules | The lint test fails every boundary rule in its aliased and relative forms, a platform Expo UI import outside `ui/native`, the deprecated native tabs import, a raw JSX string, a hard-coded accessibility label, a literal title in screen options, and a left or right style in a style sheet, an inline style or a style option such as `headerStyle` |
| Pre-commit | On a scratch branch, a misformatted staged file was formatted, an unstaged change in the same file stayed unstaged, and a lint error stopped the commit |
| Fresh clone | A clean clone of the branch installed with no prompt and passed typecheck, lint, the tests and `pnpm expo-doctor`; `CI=1 pnpm ios` and `CI=1 pnpm android` built with no prompt and opened on Stocks |
| AI workspace | The format hook formatted a file on a real edit, and the typecheck hook ran when turns ended. A fresh subagent with only `verify-on-device` reached Stocks and its screenshot on both platforms |
| Native tabs | Both tabs show their labels and symbols in English and Spanish, and each header shows the tab's title. Against the Stocks mockup on iOS 27.2: the specified `chart.line.uptrend.xyaxis` symbol draws axes and an arrow where the mockup drew a bare line; the tab bar is about 190 points wide against about 196; unselected icons and labels use the system's primary color, not `text-secondary`; labels and icons keep the system's sizes. On Android, a green dynamic palette leaves the selected tab in `accent` and `nav-indicator` |
| Shared routes | Detail opens inside the tab it was opened from, with that tab selected, and back returns to it. A cold `markets://asset/AAPL` opens detail with Stocks selected, and back shows Stocks. `markets://watchlist` from Stocks switches tabs. An unknown route opens Stocks. Android back from the Watchlist root shows Stocks |
| Themes | Switching the appearance while the app runs updates screens, headers, tabs, the range selector and the status bar on both platforms. No frame of a recorded push and pop in dark mode averages brighter than 16 of 255. The contrast test passes for all 33 pairs |
| Storage | The lockfile holds one `react-native-nitro-modules`, 0.37.2, and a value saved by MMKV shows again after a force quit and relaunch on both platforms |
| Range selector | Six segments in both languages. Every label shows in full at iOS's largest accessibility size and at 360 dp and 200% in Spanish on Android. VoiceOver and TalkBack read "1 week" and "1 semana" with the selected state. On Android each change plays one `SEGMENT_TICK` and tapping the selected range plays none, with nothing added by Material's control; whether iOS's native control plays its own haptic can't be observed on the simulator |
| Formatting | All 24 number cases match on both platforms in en-US, es-ES and es-MX, and es-MX shows es-ES values. Dates match except iOS's en-US wording above. Spanish compact values and the timing of 1,000 prices, about 20 to 31 ms in development builds, are in record 0009 |
| Plural rules | Both platforms read "1 month", "3 months", "1 mes" and "3 meses" |
| Haptics | On the iOS simulator each preset played with no warning in the log; the simulator's sound couldn't be heard by the agent. On API 37, `dumpsys vibrator_manager` showed each feedback name's constant through the system call, such as `SEGMENT_TICK` for `selection` and `GESTURE_START` for `scrubStart`. Android 12: not run |
| jest-expo | 58.0.16, matching SDK 58.1.0's ~58.0.16 |
| Rolling digits | On both platforms, ticks roll only the changed slots in their direction; 999.99 to 1,000.01 and 9999,99 US$ to 10.000,01 US$ add the slot and separator and settle together; a scrub release rolls the changed slots and fades removed ones; a snapshot or an unchanged price doesn't roll; screen readers get one element with the full price. Whether a tick announces anything while focused can't be tested on simulators |
| Reduced motion | Turning Reduce Motion or Remove animations on while the app runs makes the next change jump, and turning it off restores the roll, with no restart, on both platforms |
| Capsule | 8.7 points above the tab bar on iOS and 8.0 dp on Android, the same on Stocks, Watchlist and detail; 8.0 dp with three-button navigation; 8.7 points on iOS at its largest text size in Spanish; 7.9 dp on Android at 360 dp and 200% in Spanish, after the fix. It stays put through pushes and pops, taps beside it reach the content and the tabs, and an iOS recording shows no solid or blank glass frame |
| Checks screen removed | `markets://checks` opens Stocks on both platforms, and the routes, catalogs and features match their state before the checks screen was added |
| Gallery | `markets://gallery` opens in the Stocks tab with both sections, in English and Spanish, on both platforms. The redirect outside development builds comes from the route's `__DEV__` guard; no release build ran in this plan |
| Records and spec | Records 0005, 0006 and 0009 hold their results, and 0001 and 0004 name the plans that run their checks. The RangeSelector card and its PNG exports show the connected group, which the Android mockup already drew |
| Reviews | `/code-review` reported 4 bugs and 9 nits; on checking, all but one held, and that one, a midnight hour shown as "24:05", didn't reproduce on either device. The `code-reviewer` subagent found the code following the conventions, and 18 places where the docs, rules and this plan lagged behind it. Every finding was fixed or answered, as the AI notes describe, and the fixes were checked on both devices |

### AI notes

- **Agents and tools:**
  - **Reviews of the draft:** the `staff-engineer` subagent checked the plan against npm, package source and official docs, with 23 findings. The `product-manager` subagent then checked scope, owners and acceptance criteria, with 19 findings and 8 questions. They ran one at a time, and the agent brought each review's findings to Aitor with a recommendation before changing the draft.
  - **Skills:** `write-plan` for the plan and record 0009, `expo-ui` for the range selector, Argent's app workflow and emulator skills, and `update-config` for the hooks. The agent wrote the `verify-on-device` and `new-feature` skills in task 13.
  - **Device checks:** the agent ran every check through Argent: full-resolution screenshots for measurements, accessibility trees for labels and touch targets, screen recordings for motion, and Metro's log. `xcrun simctl` and `adb` set the appearance, language, display density, font scale, navigation mode and animation scales, and `dumpsys vibrator_manager` showed which haptic played.
  - **Fresh session:** a fresh general-purpose subagent, given only the `verify-on-device` skill, reached Stocks on both platforms. It reported what the skill left unclear: the device names, what each Metro status means, how to tell a rebuild is needed, where screenshots go, and restarting the app before checking. The agent proposed fixes, and Aitor had them applied before task 15.
  - **Reviews of the branch:** `/code-review` hunted for bugs, then the `code-reviewer` subagent checked the conventions. The agent checked every finding before bringing it to Aitor with a recommendation: it ran the hour-cycle claim on both devices, read Reanimated's source for the reduced-motion and exit-animation claims, and confirmed the rest in the files.
- **Working pattern:** Aitor approved each task before the next began, and the agent reported every result and waited.
- **Decisions Aitor challenged, and where each landed:**
  - **The Android range selector:**
    - The agent first built Expo UI's `SegmentedButton` row, as the plan said. On the emulator, Aitor found it looked nothing like the design system's card, and judged a checkmark on each segment bad UX for a tabbed choice of range.
    - The agent then rebuilt the card from Expo UI's Compose primitives. Aitor confirmed it matched the spec, but noticed that the shape and color changed at once, with no motion.
    - The agent found that Expo UI 58 can't animate corner radii, and that Material 3's connected button group, already bundled with Expo UI, morphs on its own. It offered four options.
    - Aitor chose Material's group in a local Expo module, the agent's recommendation, judging that rendering the platform's actual component is worth the extra native code. The Expo UI rule and `CLAUDE.md` now name that path for controls Expo UI lacks.
  - **The gallery:** after the checks screen was removed, Aitor asked whether the app would have a screen with all the design system's components. The agent pointed to Decision 10, which had set a gallery aside, and recommended keeping it that way, since the design system and its exports show every state, while describing a development-only route and Storybook. Aitor chose the development-only route, then the agent's recommended options: building it now, in this plan, with components and their states.
  - **The iOS segment height:** the agent found the native control 32 points tall, under the 44-point rule, and recommended trying a larger native size. Aitor judged `controlSize('large')`'s 49 points too large on device, so the system size stays as a recorded exception.
  - **Dates:** the agent recommended formatting the date and the time separately and joining them, so both platforms match. Aitor chose to keep each platform's own wording.
  - **Locales:** the staff engineer found that loading only English and Spanish data couldn't follow the device's full locale. The agent recommended six locales. Aitor first chose languages only, then decided to format by locale but ship only en-US and es-ES. Record 0009 partly replaces 0006 through a row in 0006's header, which the agent recommended over a full replacement record.
  - **The minus sign:** the product manager found that the spec writes a true minus where `Intl` gives a hyphen-minus. The agent recommended switching to the true minus; Aitor chose `Intl`'s hyphen-minus, and the spec's example changed.
  - **The iOS floor:** `/code-review` found that iOS headers rely on iOS 26's scroll-edge effect while the deployment target was still iOS 16.4. The agent recommended targeting iOS 26 and later, and Aitor chose it, asking the docs to say that a production app would also support earlier versions, and that this take-home targets iOS 26 to fit its time frame, because Liquid Glass would need a non-glass version of each surface, checked on those versions.
  - **The midnight hour:** `/code-review` suspected that a time just after midnight could show as "24:05". The agent found that it didn't reproduce on either device and recommended only adding test cases. Aitor asked for the fix anyway, so times now name their hour cycle, and the tests cover midnight and noon.
  - **The thumb token:** while closing the plan, the agent noticed that the spec still named `surface-elevated` for the iOS range selector's thumb, and the code reviewer confirmed it. Aitor chose to update the usage text, leaving the design system's card as it is.
  - **Smaller calls:**
    - Aitor asked for the checks screen's buttons to size to their text.
    - Aitor declined installing the Android 12 emulator image, so those checks are recorded as not run.
    - For the fresh-session check, the agent recommended that Aitor open a new session; Aitor chose a fresh subagent instead.
- **Suggestions accepted, changed or declined, and why:**
  - **Accepted from the agent:**
    - splitting the spike's checks by where each answer is used, from three options, so each runs on real data before the code that depends on it;
    - keeping `RollingNumber` in this plan, where the staff engineer had suggested moving the component to plan 007;
    - running the checks on iOS 27.2, which Aitor had already started downloading;
    - ESLint 9 with Expo's config, after the agent found ESLint 9 past its end of life during install;
    - handing the route error boundary to plans 005 to 007;
    - "No se puede conectar con el mercado" for the capsule's Spanish, the product manager's draft;
    - measuring the capsule's offset on Android rather than rendering the capsule per tab;
    - the agent's additions to the product manager's review: Android back returning to Stocks, per-app languages, `supportsRTL: false`, the percent setting the detail line's tone, and a threshold for the formatting cost.
  - **Staff engineer's review:** Aitor approved every other finding with the agent's recommendations. They included AndroidX's haptic mapping with Pulsar's engine off on Android, the TypeScript resolver for the boundary rules, the checks screen inside a tab's stack, app IDs for non-interactive builds, and pnpm's release-age exclusions for the Expo packages published the day before.
  - **`/code-review`:** besides the iOS floor and the midnight hour, it found that the rolling number's fades and shifts followed the setting Reanimated reads at launch rather than the app's, two glyphs of a Spanish compact value sharing a key, exit fades when the whole number unmounts, a startup race in the motion preference, a new digit spinning nine places on a down tick, and four gallery issues. Aitor approved the agent's recommendation for each: fix them all, and hand the date formatters' fixed time zone to plan 007.
  - **`code-reviewer` subagent:** it found that the Outcome named fewer unchecked parts than the Verification table, that `motion.md` and the token usage text lagged behind the code, that `CLAUDE.md`, the testing rule and this plan didn't describe what was built, that the gallery read the detail screen's catalog directly, that Argent's recordings weren't ignored by git, and that the string and right-to-left lint rules missed screen options. Aitor approved the agent's recommendation for each, which added `useRangeOptions()` to `features/asset-detail`, two lint rules with tests, and two hand-offs. One nit stays: the motion preference reads Reanimated's launch value through its hook, because Reanimated offers no other reader.
  - **Product manager's review:** it found that the project skills, the hooks and the route error boundary had no owner, that the Pulsar check targeted an Android version where it would pass either way, that moved checks had lost parts, and that some acceptance criteria couldn't be observed. Aitor approved every finding with the agent's recommendations. They included the rewritten criteria and two tab groups sharing only `asset/[id]`, which the agent proposed after the reviewer found that `markets://watchlist` would open inside Stocks.
- **AI mistakes caught:**
  - **In the draft, by the staff engineer:**
    - Decision 3 reversed two of AndroidX's three haptic fallbacks.
    - Record 0009 said FormatJS's detection would load the polyfill on iOS alone, when Hermes lacks the same features on both platforms.
    - A checks route at the root would have silently opened Stocks.
    - Decision 9 credited the first anchor for where cold links land, where Expo Router takes the first match alphabetically.
    - The app config lacked the app IDs a non-interactive build needs.

    All were fixed before the plan was accepted.
  - **In the Outcome, by the code reviewer:** the first draft said every check ran except the two Android 12 ones, though the Verification table listed four more parts that couldn't be observed. The sentence now names all six, and two hand-offs own the ones no plan covered.
  - **In the spec, by the code reviewer:** task 1 left a line in `motion.md` saying Jest runs on Node's `Intl`, after Decision 2 had Jest load the same polyfill as the devices.
  - **ESLint 9:** the plan called ESLint 9 maintained, and the review didn't catch it. The agent found it past its end of life while installing it, and Decision 6 was corrected before Aitor chose to keep it.
  - **A hidden build failure:** a background build piped through `tail` hid an Xcode error 65. The agent caught it, and builds now log to a file and report their exit code, as `verify-on-device` says.
  - **Build output in a commit:** the range selector's first commit included the local module's Gradle build folder. The agent caught it before pushing, amended the commit, and added an ignore rule.
  - **Commands outside the rules:** twice the agent ran a `node` command without asking first, against the project's rule: once inside a compound search command, and once to check the version before the fresh clone. Neither changed anything, and the agent told Aitor both times.
