# 0004: Charts with Victory Native

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-26 |
| Decided in | [000 Approach](../../plans/000-approach.md) |
| Validated by | The spike in plan 003 |

## Context

The stock detail screen shows a price chart for ranges from 1D to 5Y. Its signature moments are a line that morphs between ranges, press-and-hold scrubbing with haptics, and live ticks extending the 1D chart, all on both platforms.

## Decision

Charts use Victory Native, drawing with Skia through the 2.x line of the new `react-native-skia` package.

## Why

- **Charting is a generic problem, so it goes to a library.** A chart looks simple but brings scales, curve math, gestures, and edge cases such as a single point, a flat line or gaps in the data. A trading app also grows into more chart types, such as portfolio performance, allocation donuts and volume bars. Victory Native already covers line, area, bar and pie charts, so colleagues extend a documented library instead of hand-built drawing code.
- **The look isn't limited.** Victory draws with Skia and accepts Skia elements as children, so the gradient fill, reference-price line, pulsing dot and crosshair all stay possible.
- **The range morph is solved before the chart.** Each range is resampled to the same number of points, a data step that keeps the morph smooth without owning the drawing.

## Validation

- **Validated before features depend on it.** The 003 spike tests Victory against five checks, within a fixed time box:
  1. It builds and renders on both platforms with SDK 58 and the new Skia package.
  2. Switching ranges morphs smoothly after resampling.
  3. Scrubbing follows the finger smoothly, fires Pulsar haptics from the UI thread, and updates the header price.
  4. Live ticks extend the 1D chart without the whole line wobbling.
  5. The gradient fill, reference-price line and pulsing dot render as designed.
- **If a check fails,** only that piece becomes a custom Skia element drawn on Victory's computed points. react-native-graph is the next option, with a similar look and less control. A fully custom chart is the last resort, used only if Victory blocks a core moment.
- **Moved on 2026-11-27** by [plan 003, Decision 1](../../plans/003-foundation.md#1-each-check-runs-where-its-answer-is-used):
  - The five checks open plan 007, on the real history and stream, with the range morph through a small hook on Victory's points, as [`motion.md`, section 4.4](../design/motion.md#44-range-switch-and-morph) describes.
  - Plan 006's fast-scrolling check, with one Skia sparkline per row, adds its result here too.
- **Plan 006's result,** on 2026-11-28: one `react-native-skia` 2.15.7 canvas per row, drawing a sparkline with d3-shape's monotone curve, keeps fast scrolling smooth on an Android release build, as [record 0001](0001-lists.md#validation) details: 3 late frames of 17 to 19 ms in ten flings, against 1 with the sparklines hidden. The canvases do add render-thread time in the emulator's GPU transport, about 1.4 seconds against 0.4 over the same flings, which plan 009 checks on a physical phone.

## Alternatives considered

- **A fully custom chart with Skia and d3** gives full control over the signature moments. But the app would own a generic, edge-case-heavy domain, every future chart type would be built by hand, and colleagues would extend specialized drawing code instead of a documented library.
- **react-native-graph** is built for exactly this look, with gradients, scrubbing and a pulsing live dot, and it is maintained. It only draws line graphs, offers less control over motion, and still uses the old Skia package. It stays the fallback.
- **wagmi-charts** is finance-specific, with candlesticks, but draws with SVG, which redraws more slowly on live updates, especially on Android.
- **gifted-charts, chart-kit and ECharts** draw with SVG or web-style rendering, so they look less native or are heavy.

## Consequences

- **Skia package:** Skia moved to the new `react-native-skia` package. The old `@shopify/react-native-skia`, which Expo SDK 58 lists, stops at 2.14. Victory requires the new package's 2.x line from 2.15.5, which is also where Skia's fixes land. Skia 3 is not adopted: Victory doesn't support it yet, and it requires Android 8 and Vulkan, a graphics API some Android phones lack, which would exclude those phones.

## Revisit when

- Victory supports Skia 3. Moving then is weighed against Skia 3's Android 8 and Vulkan requirement.
