---
name: perf-check
description: Run the Markets app's performance checks with Argent on the iOS simulator and the Android emulator. Counts React commits per tick at rest, during a fling, on hidden screens and during a swipe on development builds; measures frames and hangs on profileable release builds; times an Android release cold start; and records each result with its build, device, OS version and date. Use for plan 006's first profile, plan 007's detail screen and plan 010's performance pass, and whenever a change touches the list, its rows or the realtime layer.
---

# Performance check

Plan 006, Decision 19, defines these checks. They answer one question each: does a live price redraw only what changed, and does the list stay smooth while it scrolls? Argent's own skills cover the tools in depth: `argent-react-native-profiler`, `argent-native-profiler` and `argent-react-native-optimization`. Set up the devices, Metro and the mock server with `verify-on-device`.

## 1. Before profiling

- **Devices:** the iPhone 18 Pro simulator on iOS 27.2 and the `Pixel_10_Pro` emulator on API 37, unless the plan names others.
- **Builds:** the React checks (section 2) run on development builds; frames, hangs and the cold start (sections 3 and 4) run on release builds, which are profileable on Android through `plugins/with-profileable.js`. Build a release build from `apps/mobile`, writing the output to a log and checking the exit code:
  - iOS: `CI=1 pnpm exec expo run:ios --device <udid> --configuration Release --no-bundler > <log> 2>&1; echo "exit=$?"`
  - Android: `CI=1 pnpm exec expo run:android --device Pixel_10_Pro --variant release --no-bundler > <log> 2>&1; echo "exit=$?"`. Prefixing `ORG_GRADLE_PROJECT_reactNativeArchitectures=arm64-v8a` builds only the emulator's architecture, which shortens the build several times.
  - A release build replaces the development build. Afterwards, install the development build again with `expo run`, or reinstall its build and open the Metro link, as the `verify-on-device` skill describes.
- **The market:** `pnpm market reset`, so every switch is off and prices tick. Note how many stocks each device watches: the hidden-screen checks depend on it. To watch every stock on a development build, `debugger-evaluate` can find the store's module by its path in `globalThis.__r.getModules()`, require it with `globalThis.__r(<id>)`, and set `watchlistStore` to the ids from the server's `/assets`; a release build installed over it keeps them.
- **The screen:** Stocks at the top, in light, with the capsule hidden.

## 2. React commits, on development builds

For each check, call `react-profiler-start` with the device's id, do the action, call `react-profiler-stop`, then read `profiler-commit-query` with mode `render_counts`. Components compiled by the React Compiler show as `Forget(Name)`; filter with that name.

| Check | Action | Goal |
|---|---|---|
| Ticks at rest | 10 seconds of Stocks, untouched | Each tick's commit renders only the changed rows' `RowA11y`, `PriceColumn` with its `ChangeLabel`, and `Sparkline`. `StockList` and `StocksScreen` never render. |
| A fling | Four flings, 1.5 seconds apart | `StockList` renders at most every 250 ms: about four times per fling |
| Hidden screens | A stock's detail pushed, then the Watchlist tab open, 10 seconds each | Only watched rows render, once per tick of their stock. The row render rate drops from about 17 per second to about 1.7 per watched stock. |
| A swipe | One slow swipe that commits | No React commit before the release. `SwipeRow`'s renders all come at or after the release, `WatchSwipe` renders once, and `WatchedStar` renders only for that id. |

How to read the results:

- **Commits under 16 ms aren't stored with their props,** so the profiler can't name which rows rendered. Compare render rates instead: rows at rest against rows on a hidden screen, against the number of watched stocks. Unit tests cover which ids the list holds.
- **Development builds render about three times slower** than release builds, and some CPU time is development-only overhead, such as `errorStackGetter`, `ErrorConstructor` and `stringPrototypeRepeat`. Judge counts here, and leave time to the release-build checks.
- **Commits over 16 ms at the start of a fling** are rows recycling: each recycled row renders its new stock. Whether they cost frames is answered in section 3.
- **The report's "stabilize props" suggestions** don't apply to recycling, where the props change because the row shows another stock.

### The detail screen

Plan 007, Decision 19, adds these. Watch about 10 stocks first, so the hidden Stocks list has rows that tick, and open a stock on 1D.

| Check | Action | Goal |
|---|---|---|
| Ticks at rest on 1D | 10 seconds of the detail screen, untouched | Each tick renders `PriceHeader` and `ChartSection` once, the section under a millisecond since it only reads the quote, and `StatTiles` when the stats changed, which the volume does on most ticks. `PriceChart` and `ChartLayers` never render: the chart is still. `AssetDetailScreen` never renders. The hidden Stocks rows render only for the watched stocks, once per tick. |
| A scrub | Hold 400 ms, then drag across most of the chart for 2 seconds, and release | `TimeChip` renders once per change of the matched point, and `PriceHeader` once per change or tick. Nothing mounts: the header's digits jump in place. |
| A range switch | Three switches between cached ranges, a second apart | One commit per switch, from `AssetDetailScreen`. The first visit to a range prepares its text in one more commit, a frame later; a later visit prepares nothing. |

How to read them:

- **`ChartSection` renders once as a scrub starts and once as it ends,** to hold the line still under the finger if new data lands. Ticks during a scrub render the section and the tiles, never the chart.
- **Ticks keep arriving during every check,** so tell them apart by component: a commit with `RowA11y` and `DigitColumn` in it is a tick.
- **Editing a file that exports anything besides components reloads the app** to Stocks instead of refreshing it. Open the stock again before the next profile.

## 3. Frames and hangs, on release builds

- **Android:** start `native-profiler-start` on the emulator, make ten flings through the full list with live prices, then stop and call `native-profiler-analyze`. Count the late frames and their lengths. Then make a second release build with the sparkline returning its empty frame, a temporary edit that is never committed, and repeat. The goal: late frames within a few percent of the run without sparklines, since emulator timings reflect the Mac rather than a phone. A screen recording of the flings shows no blank rows.
- **iOS:** the same flings on the simulator's release build with `native-profiler-start`, looking for hangs.
- **The detail screen,** on both: six quick range switches through cached ranges, then five seconds of scrubbing. The goal: no hangs on iOS, and on Android no more late frames than Stocks' baseline of 2 in ten flings.
- **The formatting cost,** plan 007's check 9: a temporary log around `preparePoints` in `ChartSection`, never committed, prints each range's time on the release build. Switch through all six ranges in English, then relaunch in Spanish and switch again; each must take under 16 ms. Read the log with `xcrun simctl spawn <udid> log stream --predicate 'process == "Markets"'` on iOS and `adb -s <serial> logcat -s ReactNativeJS` on Android.

## 4. Cold start, on the Android release build

Run it three times and keep each `TotalTime`:

```sh
adb -s <serial> shell am force-stop com.aitorct.markets
adb -s <serial> shell am start -W -n com.aitorct.markets/.MainActivity
```

## 5. Record the results

Record each result in the running plan's Outcome, with:

- the date, and the commit the build came from;
- the build: development or release;
- the device and its OS version;
- the check, the numbers, and whether the goal was met.

A goal that isn't met gets a fix in its own commit and a second run of the same check, compared with the first. Plan 012's README summarizes the results across plans.
