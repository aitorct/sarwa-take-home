---
name: charts
description: The current Victory Native API and this app's chart patterns, for the stock detail chart and any new chart. Covers Victory Native 43 on react-native-skia 2.15, the pitfalls plan 007's checks found, the resampled series, the morph hook, the app's own scrub gesture, labels over the canvas, and how charts are tested and checked on device. Use before changing or adding a chart.
---

# Charts

The app draws charts with Victory Native on Skia, as the [charts record](../../../docs/decisions/0004-charts.md) decides. [Plan 007](../../../plans/007-stock-detail.md) built the detail chart and ran the record's checks; this skill keeps what they found. The code lives in `apps/mobile/src/features/asset-detail/chart/`.

## 1. The library, as installed

- **`victory-native` 43.1.0**, pinned exactly, on **`react-native-skia` 2.15.7**, the new package's 2.x line. Never `@shopify/react-native-skia`, which stops at 2.14, and never Skia 3, which Victory doesn't support.
- **This is not the old Victory.** `VictoryLine`, `VictoryChart`, `VictoryAxis` and anything from `victory` or `victory-native` before version 36 draw with SVG and don't exist here. The API is `CartesianChart` with a render function and Skia children.
- **What the app uses:** `CartesianChart` with `data`, `xKey`, `yKeys`, `explicitSize`, `padding`, `customGestures`, `renderOutside`, `onScaleChange`, and `xAxis`, `yAxis` and `frame` set to draw nothing; `useLinePath` and `useAreaPath` with `curveType: 'monotoneX'`.
- **Skia 2.15's paths are immutable:** build them with `Skia.PathBuilder.Make()` and `build()`. `Skia.Path.Interpolate(a, b, weight)` returns `a` at a weight of 1, the opposite of its documentation, needs paths with the same verbs, and returns null otherwise.

## 2. Pitfalls in Victory Native 43.1.0

Each was found in its source or on device; the fix is what the app does.

| Pitfall | Fix |
|---|---|
| The y scale is always rounded to "nice" values, even with `domain`, leaving up to a fifth of the plot empty | Pass y values normalized to 0–1 over the series' low and high; a flat series sits at 0.5. Prices stay exact elsewhere |
| `domainPadding` widens the domain before the rounding, so it's rounded too | Use `padding`, which shrinks the plot instead |
| Default axes draw grid lines | `xAxis={{ tickCount: 0, lineWidth: 0, labelColor: 'transparent' }}`, the same for `yAxis`, and `frame={{ lineWidth: 0 }}` |
| Children render inside `<Group clip={chartBounds}>`, cutting dots, halos and strokes at the edges | Draw in `renderOutside`, and return `null` from the children function |
| The press state resets whenever `data` changes, so a live chart ends a scrub at its first tick; `useChartPressState` also keeps whether a press is active in React state, and its pan only takes simultaneous relations | Use the app's own legacy `Gesture.Pan().activateAfterLongPress(150)` through `customGestures`, matching the finger against a shared array of the points' x positions |
| `animate` on a path remounts it, so nothing morphs, and `useAnimatedPath` restarts from its previous target | Morph with the app's own hook on shared values (section 4) |
| It sorts `data` in place | Give it its own, unfrozen array |
| It draws nothing until it measures its layout | Pass `explicitSize` |

## 3. The series

- **Every range is drawn with 240 points** (`resample.ts`): the first and last points, the first high and low, and evenly spaced points between. Equal counts through one curve give equal verbs, so any two ranges interpolate. Times must strictly increase: d3's monotone curve drops points that share an x, which changes the verbs.
- **The body and the end** (`series.ts`): `chartSeries` returns every point but the last, and the end, the range's latest real point: the tail's last 5-minute point on 1D, otherwise the price when the range was fetched. Both change only with the history, the tail or the 24-hour reference, never with a tick, so the chart is still and the header carries the live price ([`motion.md`, section 4.7](../../../docs/design/motion.md#47-the-chart-stays-still)). Keep the body's resampled and prepared forms until it changes, and append the end. Ranges other than 1D refetch once per step while shown (`historyRefetchInterval`). Nothing the chart draws may read the live quote per tick, or the chart re-renders on every tick.
- **On 1D,** the line starts at the 24-hour reference and draws the tail after the history; after a gap the history doesn't cover, it holds its earlier end until the refetch lands.
- **Prepared text** (`prepare.ts`): each point's price, change, percent, tone and time, formatted once per body on the frame after it's drawn, so a scrub only picks an index.

## 4. Motion

- **`useChartMotion`** decides how a shape arrives: a new range morphs from the shape drawn at that moment, read on the UI thread; a new body for the same range cross-fades; a new end alone only moves the target, and a morph or a fade in flight keeps its progress. The hook times the morph and the fade on the JavaScript side rather than reading shared values back, so an interrupted animation can't leave it stuck.
- **Worklets can't call JavaScript functions.** Build `timing(...)` and `spring(...)` configs, and layout animation builders, at module level, and capture them; calling the token helpers inside a worklet throws "Tried to synchronously call a Remote Function".
- **`useAnimatedReaction` takes no dependency array on native;** passing one logs a warning.

## 5. The scrub

- **The gesture** writes the matched index and the point's position to shared values on the UI thread. An animated reaction plays the haptics, gated together at `interval.hapticMin`, and calls `scheduleOnRN` once per change of index.
- **A small store outside React** (`scrub.ts`) holds the scrub, with the prepared values frozen at activation; only the header and the time chip read it. The extremes freeze at activation too, so a tick that sets a new high can't fire a haptic.
- **The time chip keeps its last time while it fades out,** through `useHeld` in `chart/held.ts`: the scrub's point clears at release, before the chip's fade ends, which left an empty bubble fading until plan 009.
- **The scroll view sits in a legacy `Gesture.Native()`,** and the pan blocks it with `blocksExternalGesture`. Gesture Handler 3 can't relate its hook-based gestures to legacy ones, so every gesture on the screen uses the legacy API.

## 6. Text over the canvas

The high and low labels and the time chip are React Native text laid over the canvas, positioned by animated styles from the chart's scales, which `onScaleChange` writes into shared values. They follow the system's text size up to 1.3 times, use the system's tabular figures, sit in an overlay with `direction: 'ltr'`, since the chart doesn't mirror, and are hidden from screen readers. Give each label its own width value: two writes to one shared object on the JavaScript thread can overwrite each other.

## 7. Tests

- Skia's mock draws nothing, so `jest.setup.js` replaces `victory-native` with a stand-in that lays the points out on `explicitSize` and calls `renderOutside`. Test paths through their builder, and the pure modules directly: `resample`, `chartSeries`, `preparePoints` and `boundaryCrossed` carry the logic.
- Victory's d3 dependencies are ES modules; the stand-in keeps them out of Jest.
- **The skeleton line** in `ChartPlaceholder` shimmers with the screen's band through `useSkeletonSheen` in `ui/skeleton`, read outside the Canvas, since a Canvas's children render through Skia's own reconciler and can't read React context. Jest's Skia mock is made of plain views, where context does reach them, so check the shimmer on device.

## 8. Checking on device

- **Development builds log every haptic** at `info` (`[haptics] scrubBoundary (selection)`); read them with `debugger-log-registry` on the iOS simulator, and with `adb shell dumpsys vibrator_manager` on Android.
- **Motion:** record with Argent, extract frames with `ffmpeg -vf fps=30`, and compare crops. Two full-resolution captures 10 seconds apart, differenced over the chart, show that ticks move nothing while the header changes.
- **A scrub** is a `gesture-custom` press held for 400 ms, then moves; end every sequence with an `Up`, or the finger stays down.
