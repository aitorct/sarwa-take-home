# 0005: Styling with Unistyles 3

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-26 |
| Decided in | [000 Approach](../../plans/000-approach.md) |
| Validated by | The spike in plan 003 |

## Context

The app needs light and dark themes built from the design tokens, platform-aware typography, and up, down and neutral tones for prices, on screens whose rows update several times a second.

## Decision

Styles use Unistyles 3, with typed, platform-aware theme tokens.

## Why

- **Theming is a generic problem, so it goes to a library.** Plain StyleSheet can do light and dark: read `useColorScheme`, keep light and dark tokens, and build each component's styles for the current theme in a small hook. But that hook is custom code for a generic problem, every themed component must call it, a theme switch re-renders the whole tree including the live rows, and conditional styles such as up, down and neutral tones are built by hand.
- **It scales with the product.** A production app needs real theming support eventually, so it is adopted from the start, as with [client state](0003-client-state.md). Version 3 has been stable since July 2025 and is actively released.
- **It stays readable.** Styles are written with `StyleSheet.create(theme => ...)` imported from Unistyles, so colleagues who know StyleSheet can read them immediately.
- **What it adds:**
  - light and dark follow the system appearance and update native views from its C++ core, without re-rendering React components;
  - variants for up, down and neutral tones, used by the change pill and the price tint;
  - Reanimated helpers that animate theme and variant colors, used by the price tint;
  - typed themes, so the design-system tokens are defined once and checked by TypeScript;
  - runtime values such as safe-area insets and font scale, usable directly in styles;
  - support for React Compiler, and an official agent skill for version 3 that stops agents from mixing in the version 2 API.

## Validation

- **Validated in the 003 spike** against three checks:
  1. Unistyles and MMKV build together on one Nitro Modules version.
  2. Switching the theme updates list rows, including recycled ones.
  3. The chart and Expo UI controls pick up theme colors through Unistyles' hook.
- **If a check fails,** the app uses plain StyleSheet with a small theme hook. The style code barely changes, so the switch is mechanical.
- **Results from plan 003,** on 2026-11-27, on the iOS 27.2 simulator and the Pixel_10_Pro emulator (Android 17, API 37):
  1. **Passed.** The lockfile holds one `react-native-nitro-modules`, 0.37.2, shared by Unistyles 3.9.0 and MMKV 4.3.2. Both platforms build, and a value MMKV saved on the checks screen showed again after a force quit and a relaunch.
  2. **Moved to plan 006,** which runs it on the real list, where rows are recycled.
  3. **The Expo UI half passed.** Switching the system appearance while the app ran updated the screens, headers, native tabs and range selector on both platforms, without a restart. The status bar stayed legible, and screen recordings of a push and a pop in dark showed no white frame. On Android the range selector is Material's connected button group, from a local module hosted in Expo UI's `Host`, and it takes its colors from the theme the same way. The chart half moves to plan 007.
- **Check 2 passed in plan 006,** on 2026-11-28, on the same devices: switching the system appearance while the Stocks list ran, then scrolling through rows the list had reused, showed every row in the new theme on both platforms: the card, text, monogram circles, sparkline colors and the refresh control.
- **Check 3's chart half passed in plan 007,** on 2026-11-28, on the same devices: switching the system appearance while the detail screen showed redrew the chart's line, fill, reference line, labels, live dot, cursor and time chip in the new theme on both platforms, without a restart. Skia takes colors as props, so the chart reads them from Unistyles' `useUnistyles()`.

## Alternatives considered

- **Plain StyleSheet** stays the fallback, for the reasons in the first point under Why.
- **NativeWind** is more widely used, but its Tailwind class model differs from StyleSheet, and it fits poorly with tokens shared across native SwiftUI and Compose controls.
- **Tamagui** brings its own component kit and compiler, which clashes with using Expo UI for native controls.

## Consequences

- **Trade-offs:**
  - its Metro setup swaps React Native's components for its own, which the team needs to understand when debugging styles;
  - components that take colors as props, such as the Victory chart, Expo UI controls and native tab colors, read the theme through its hook and re-render on a theme change, which is rare;
  - it depends on Nitro Modules, like MMKV 4, so both must agree on one Nitro version;
  - it requires a development build, which the app already uses.

## Revisit when

- Another Nitro-based library needs a Nitro Modules version that Unistyles and MMKV can't share.
