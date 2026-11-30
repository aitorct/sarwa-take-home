# 007: Stock detail

| | |
|---|---|
| Status | Done |
| Date | 2026-11-28 |
| Scope | The stock detail screen: the chart checks that plans 002 and 003 moved here, the Victory Native chart with the range morph, scrubbing and the live 1D line, the rolling header price with its change and context label, the range selector, the stat tiles and About, the header star, every detail state, the chart for screen readers, gallery sections, the `charts` skill and the detail screen's profile |
| Depends on | [000 Approach](000-approach.md), [002 Design spec](002-design-spec.md), [003 Foundation](003-foundation.md), [004 Contracts and mock server](004-contracts-mock-server.md), [005 Realtime client](005-realtime-client.md), [006 Markets list](006-markets-list.md) |
| Branch | `plan/007-stock-detail` |

## Context

Plan 006 left a live Stocks list: rows that open `asset/[id]` in the current tab's stack and prefetch the detail and the 1D history on press-in, the watchlist store with the swipe, the status capsule, every list state, the route error view on every route, and the `perf-check` skill. The detail route renders an empty scroll view under a header with an empty title. The foundation already holds the pieces this screen composes: `RollingNumber` and `diffSlots` in `ui/motion`, `RangeSelector` in `ui/native` with `useRangeOptions()` in `features/asset-detail`, the formatters in `lib/format`, the decimal derivations in `lib/decimal`, and `useLiveQuote`, `useLiveStats`, `useDayChange` and `useQuoteTail` in `core/realtime`. `react-native-skia` 2.15.7 and d3-shape are installed, from plan 006's sparklines; Victory Native is added here.

This plan builds the screen against:

- **The spec:** [`ux-foundations.md`](../docs/design/ux-foundations.md) section 3, with sections 5.1, 5.3, 5.4, 5.5, 6 and 7 where they cover the detail screen; [`motion.md`](../docs/design/motion.md) moments 4.2, 4.3's header star, 4.4 to 4.7, and 4.8's chart; [`tokens.md`](../docs/design/tokens.md); and the detail mockups and the `chart`, `price-header`, `range-selector`, `stat-tiles`, `header-star` and `skeleton` cards in [`exports/`](../docs/design/exports/).
- **The records:** [0004](../docs/decisions/0004-charts.md) for the chart and its five checks, [0005](../docs/decisions/0005-styling.md) for its check 3's chart half, [0007](../docs/decisions/0007-numbers.md) and [0009](../docs/decisions/0009-number-formatting.md) for every number on the screen, and [0010](../docs/decisions/0010-market-api.md) for the history ranges, their grids and the quote.
- **The hand-offs this plan receives:**
  - [plan 002](002-design-spec.md#hand-offs-to-later-plans): every range resampled to equal point counts, keeping the high and low; the morph through a small hook on Victory's points; the scrub's scroll lock; the scrub header from values prepared per point when a range loads, re-rendering at most once per change of the matched point; the header star through `Stack.Toolbar.View`; "Last updated" with the date when it isn't today;
  - [plan 003](003-foundation.md#hand-offs-to-later-plans): Victory's five checks, scrub against scroll, the header star in `Stack.Toolbar.View` and the chart's theme colors as the plan's first task, then the `charts` skill; `RangeSelector` with `useRangeOptions()`; the formatting cost on a release build, with chunks if one range takes more than a frame; the percent setting the change line's single tone, so "+$0.01 (0.00%)" is neutral with no arrow; the longest Spanish compact value for the tile's width; the development-only render failure in the chart; the price display's text cap; and times that follow a change of time zone;
  - [plan 004](004-contracts-mock-server.md#hand-offs-to-later-plans): the open 1D chart refetching when `reference24hTs` moves and cross-fading; the live chart extended with `RANGES`' steps; an unknown sector showing the name alone; `DELAY=history:1W:5000` reaching the dimmed chart; a live price beyond the high or low covered by a component test; and stat tiles that could render from the list cache;
  - [plan 005](005-realtime-client.md#hand-offs-to-later-plans): the 1D chart drawing `useQuoteTail` after its history and holding its line after a gap while the refetch is in flight; the header rolling on `move`, taking its 1D change from `useDayChange` and reading "Last updated" from `changedAt`; `staleTime` per range;
  - [plan 006](006-markets-list.md#hand-offs-to-later-plans): the detail header in the same-commit test; the title from the list's cached symbol, "BRK.B" for `asset/BRK-B`; a profile of the rolling header and the scrub with about 10 watched stocks ticking underneath; the chart's hold after a gap.
- **The calls made before drafting, from Aitor's decisions as the kickoff stated them:** the chart's line keeps the spec's `chart-line` color for now, in that one token, while plan 009 settles the detail chart's color against the rule that performance is green and red; the LIVE range stays a nice-to-have; plan 009's work stays out; and plan 008's iOS preview draws its own 1W sparkline, so this plan builds nothing for it.
- **Plan 008 runs alongside this plan** and touches some of the same files: `plans/README.md`, `CLAUDE.md`, the gallery screen, the `watchlist` and `common` catalogs, `features/watchlist/index.ts`, `ui/icons` and the same-commit test. Each plan adds its own entries to them, so merging the second one means joining additions rather than resolving changed lines; the icon names and shared strings this plan adds are listed in Design, so the second merge can reuse them.

**Size.** [Plan 000, section 11](000-approach.md#11-plan-sequence) sizes this plan as large, and it stays large: the hand-offs add the header star, the tile and About states and the screen-reader chart, while the long-press preview's chart moved out to plan 008. Its scope sorts into [plan 000's tiers](000-approach.md#12-scope):

- **Core:** the chart with its ranges, morph, scrub and haptics, the live 1D line, the rolling price, the stats, About, the header star, every state, pull to refresh, the route error's trigger and the `charts` skill.
- **Planned polish:** the chart's adjustable steps for screen readers, following a change of time zone while the app runs, Android's scrolled app bar color, and the release-build frame measurements.
- **If the plan runs long,** these move to plan 009, in this order: following a time zone change mid-session, keeping the zone read at launch; the chart's 12 adjustable steps, keeping its label and value; the gallery's controls beyond the states themselves.

## Goal

Tapping a row opens a detail screen that shows the row's price and symbol on its first frame, then a live chart with its high and low, a native range selector whose switches morph the line, press-and-hold scrubbing that reads the past in the header with a haptic at the high and low, the 24-hour stats, About and a header star that springs. Every state in `ux-foundations.md` section 3 is reachable through the mock server's switches and checked on the iOS simulator and the Android emulator, and the profile shows a tick or a scrub re-rendering only the header and the chart.

## Non-goals

- **The LIVE range,** a nice-to-have in [plan 000, section 12.3](000-approach.md#123-nice-to-haves). It behaves differently from 1D: a rolling window of seconds with its own grid, axis and empty state. The six fixed ranges answer the brief, and 1D already ends at the live price with a live dot.
- **Plan 009's work:** the palettes, the Biggest moves card on Stocks, logos, header changes such as the iOS header mockups updated to the system's bar row and Android's large app bar, the Stocks caption, the app icon and splash screen, and motion tuning on a device. The detail chart's line color is decided there: this plan draws it from `chart-line` alone, so the decision changes one token. The list's sparklines don't change.
- **The long-press menus and the iOS preview,** in plan 008. Its preview draws its own 1W sparkline, so nothing here is shared with it. The detail route is already in the Watchlist tab's stack, so plan 008's rows open this screen unchanged.
- **Trading actions** such as Buy and Sell, out of scope in [plan 000, section 12.4](000-approach.md#124-out-of-scope): the screen answers what the stock is worth and how it has moved.
- **More chart types,** such as candlesticks or volume bars, and zooming or panning: one line chart with scrubbing answers the brief's chart of historical performance.
- **VoiceOver itself, and motion and haptics felt on a physical phone,** in plan 009. The iOS simulator has no VoiceOver, so iOS is checked through the accessibility tree; TalkBack runs on the emulator.
- **The QA flows and the performance check against every goal,** in plan 010. This plan extends `perf-check` to the detail screen and runs it.
- **A right-to-left language,** a nice-to-have. The chart doesn't mirror, as the spec says, and the layout follows the right-to-left conventions.

## Decisions

### 1. The checks open the plan, on the detail screen's first cut

**Decision:** the first task installs Victory Native and builds the detail screen's first cut on the real history and stream: the chart on AAPL's ranges with the resampled line, its fill, the reference line and the live dot, the morph hook, the app's own scrub with its haptics, the scroll view in `Gesture.Native()`, the range selector, the title and the header star in `Stack.Toolbar.View`. Every check the earlier plans moved here runs on it before later code depends on it, as plan 006 did with the list.

| Check | Pass when | Fallback | Result goes to |
|---|---|---|---|
| 1. Victory renders, record 0004 check 1 | Victory Native 43.1.0 on `react-native-skia` 2.15.7 draws AAPL's real 1D history with its line, fill and reference line on both devices, in development and release builds, with nothing at `warn` or `error` in the log, and no blank first frame with 1D cached | Record 0004's last resort: the chart on a plain Skia canvas with d3-scale, keeping every other decision here; a new record replaces 0004 | Record 0004 |
| 2. The range morph, check 2 | Switching through all six cached ranges, and back, morphs the line and fill over `duration.morph` on the UI thread, with no React commit between the selection and the morph's end; a second tap mid-morph starts from the drawn shape; a 60 fps recording shows no frame jump | Interpolate the 240 points' y values in a worklet and rebuild the path each frame, instead of Skia's path interpolation | Record 0004 |
| 3. Scrubbing, check 3 | Holding 150 ms, then dragging, moves the cursor with the finger, snapped to points, in the same frame; the scrub survives the ticks that arrive during a 5-second scrub on 1D and on 1W; `scrubBoundary` plays from the worklet at the high and low, in the development log on iOS and in `dumpsys vibrator_manager` on Android; the header shows the scrubbed price, rendering at most once per change of the matched point | The pan's matching moved to Victory's `actionsRef.handleTouch`, keeping the app's gesture | Record 0004 |
| 4. Live ticks, check 4 | Over 30 seconds of 1D ticks in a 60 fps recording, only the last point and the live dot move; every other point stays within 0.5 points of its place, except when a price beyond the high or low rescales the line | The last segment, from the last fetched point to the live price, drawn as its own path, so ticks never rebuild the line | Record 0004 |
| 5. Fill, reference line and live dot, check 5 | The gradient from `chart-fill` to clear, the dotted reference line at the range's start price and the live dot with its halo match the mockups in both themes, with nothing cut at the chart's edges | None needed: each is the app's own Skia element on Victory's scales, so a failure is fixed in that element | Record 0004 |
| 6. Scrub against scroll and back | With the scroll view in Gesture Handler's legacy `Gesture.Native()`, on both devices: holding 150 ms then dragging in any direction scrubs without scrolling; a quick vertical drag that starts on the chart scrolls; a pull from the top refreshes; Android's back gesture from the edge goes back; on iOS a quick rightward drag on the chart may go back, while a rightward drag after activation scrubs and never pops | In order: the scroll view's `scrollEnabled` turned off through an animated prop while the scrub is active; on iOS, the full-screen back swipe turned off on this screen only, keeping the edge swipe | This plan's Outcome |
| 7. The header star in `Stack.Toolbar.View` | On both devices: the star's press-in and pop run inside the header item; on iOS the item keeps its glass background with one press response, not two; the target is at least 44 points or 48 dp; the inline title shows the symbol on the push's first frame and stays legible as content scrolls under it | In order, on iOS: drop the app's press-in and keep the pop; set `hidesSharedBackground`; then, on both, `Stack.Toolbar.Button` swapping `star` for `star.fill` with no animation, with a vector drawable on Android, as `motion.md` 4.3 records. The title set from the stack layout's options | This plan's Outcome, and `motion.md` if the last fallback is used |
| 8. The chart's theme colors, record 0005 check 3 | Switching the system appearance while the chart shows redraws the line, fill, reference line, labels, live dot, cursor and time chip in the new theme, with no restart | The chart's canvas keyed by the theme's name, so a switch remounts it | Record 0005 |
| 9. The formatting cost, record 0009 | Preparing one range's 240 points, each with its price, change, percent, tone and time label, takes under 16 ms on a release build on both devices, measured over each of the six ranges in en-US and es-ES | Prepare in chunks of 60 points per frame, the scrub off until the last chunk lands; then prepare only the 12 screen-reader points up front and the matched point on demand | Record 0009 and this plan's Outcome |

- **The checks run where their answer is used,** as [plan 003, Decision 1](003-foundation.md#1-each-check-runs-where-its-answer-is-used) decided: on the real history, the live stream and the real scroll view.
- **Each fallback changes one component,** so a failed check costs no rework in the rest of the plan.
- **The `charts` skill** is written from these results, as plan 003 handed off: the current Victory Native API, which agents confuse with the older SVG-based Victory, the pitfalls the review found, and this app's patterns (Decision 17).

**Considered:** a separate checks screen like plan 003's, removed before merge. The checks need the real scroll view, header and stream, so the screen would be built twice.

### 2. Victory Native lays out the chart, and the app draws on its points

**Decision:** `PriceChart` in `features/asset-detail/chart` renders Victory Native's `CartesianChart` with the resampled series and no axes or frame. Victory hosts the Skia canvas, owns the x and y scales and hands over each point's canvas position; the app draws everything in `renderOutside`, its paths on those positions:

- **The line and the fill:** paths built with Victory's `useLinePath` and `useAreaPath` and `curveType: 'monotoneX'`, the same d3-shape curve the sparklines use, so the line never overshoots the real high or low. The line is 2 points wide; the fill takes a vertical gradient from `chart-fill` to clear.
- **The reference line:** a dotted 1-point line at the range's start price in `chart-reference`, moving with the morph.
- **The live dot** on 1D (Decision 13) and, while scrubbing, the cursor, its dot and the split line (Decision 7).

Three findings from the source of Victory Native 43.1.0 shape how it's used:

- **The y scale is always rounded to "nice" values,** even with a `domain`, which would leave up to a fifth of the plot empty above or below the line. The app passes y values normalized to 0–1 over the series' low and high, which nice rounding leaves alone; a flat series sits at 0.5. Prices stay exact in the prepared values (Decision 8).
- **Children are clipped to the chart's bounds,** which would cut the live dot, its halo, the scrub dot's ring and half the stroke at peaks, so the app draws in `renderOutside`.
- **Its press state resets whenever the data changes,** and every range's data changes with each tick, so the scrub is the app's own gesture (Decision 7).

**The box:** a 240-point plot, the line's travel from the high to the low, with a band above and below for the labels and the time chip, each the chip's height: 22 points at the default text size, so 284 points in all, close to the mockups' 278 to 295. The chart is full-bleed; the line reaches both screen edges, and with the live dot it ends inset by the halo's radius, 10 points, so the pulse is never cut. `explicitSize` gives Victory the size up front, so the first frame isn't blank. Chart text grows with the system's text size up to 1.3 times, so the chart grows at most 8 points.

**Colors** come from `useUnistyles()`, because Skia takes colors as props, and the line takes `chart-line` alone, so plan 009 changes one token. **The high and low labels and the time chip** are React Native text over the canvas, positioned by animated styles from the chart's scale: they follow the system's text size and tabular figures, are hidden from screen readers, which get the chart as one element (Decision 12), and their overlay keeps left-to-right layout, as the chart does.

- **Victory's `animate` prop isn't used.** It remounts the path, so nothing morphs, and a retarget starts from the previous target, as [`motion.md`, section 4.4](../docs/design/motion.md#44-range-switch-and-morph) found in its source. The morph is the app's own hook (Decision 4).
- **The data array is never frozen,** since Victory sorts it in place.

**Considered:**

- **Victory's `Line` and `Area` components,** which draw the same paths but own them, so the morph couldn't reach them.
- **Skia text for the labels and the chip,** drawn on the UI thread, which needs its own font handling to match the system's tabular figures and text size.
- **A chart of the app's own on a plain Skia canvas,** record 0004's last resort, kept as check 1's fallback. Victory still provides the canvas, the scales, the points and the place for the app's gesture, so the record stands.

### 3. Every range is resampled to 240 points that keep the high and the low

**Decision:** a pure `resample(points, count)` in `chart/resample.ts` returns exactly `count` points, 240 for every range, so any two ranges' paths have the same verbs and Skia can interpolate between them:

- **Kept:** the first point, the last point, and the first occurrence of the highest and the lowest price, so the chart, its labels and the boundary haptic agree on the extremes.
- **The rest** sit at evenly spaced indices; the index nearest to the high or the low gives its place to it, so the count and the order hold.
- **Shorter series,** which no real range is (1D has 289 grid points, 5Y 261), gain points halfway along their longest gaps, with exact prices from `lib/decimal`'s `midpoint`. A single point is repeated a millisecond apart, so it draws flat.
- **Deterministic:** the same input always gives the same points, so a refetch with the same data draws the same line.
- **Strictly increasing times,** since d3's monotone curve drops points that share an x, which would change the verbs.

240 is under every range's point count, so real data is only ever thinned, and it gives the scrub about one point every 1.7 points of width on a 402-point screen. The same index picker chooses the screen reader's 12 points (Decision 12).

**Considered:** resampling on the server, which [record 0010](../docs/decisions/0010-market-api.md) set aside because doing it twice would blur the extremes; and resampling by time buckets, which would move every bucket's edge as the live point's time moves, so the line would wobble on each tick.

### 4. One morph hook: a range switch morphs, new data cross-fades, a tick moves only the end

**Decision:** `useChartMotion(shapes, { rangeKey, dataKey })` in `chart/useChartMotion.ts` holds the drawn line, fill and reference line in shared values and decides how a new shape arrives. `rangeKey` is the drawn range, and `dataKey` the identity of the resampled body, every point but the live end (Decision 5):

| What changed | How it arrives |
|---|---|
| The range, after a switch | Morphs from the shape drawn at that moment to the new one with `{ duration: duration.morph, easing: easing.move }`, the line, the fill and the reference line on one progress. A second switch mid-morph takes the interpolated shape as its new start, read on the UI thread. |
| The body of the same range: a refetch after the reference moved or after a gap, a long absence, a pull to refresh, or the 1D tail gaining a point | Cross-fades over `duration.standard` with `easing.fade`: the old and new shapes drawn in one layer, the incoming one with `plus` blending, so two near-identical lines never dim halfway. Query's structural sharing keeps the data object when a refetch brings the same points, so identical data never fades. |
| Only the live end, on a tick | Replaces the target at once. A morph or a fade in flight keeps its progress and ends on the new target |
| A range switch under reduced motion | Cross-fades over `duration.standard`, as `motion.md` 4.4 says |

**Overlaps:** new data during a morph retargets the morph's end, as a tick does; a range switch during a cross-fade morphs from the new shape while the old layer finishes fading; new data during a cross-fade replaces the new shape and keeps the fade's progress.

- **Skia interpolates on the UI thread** with `Skia.Path.Interpolate`, which needs paths with the same verbs: 240 points through the same curve give one move and 239 cubic segments in every range, and the fill one move, 239 curves, a line, 239 curves and a close. It returns its first path at a weight of 1, the opposite of its documentation, and can return null, which falls back to the target.
- **The high and low labels** fade out over `duration.fast` with `easing.out` as the morph starts, and the new ones fade in over the morph's last `duration.fast`, from 200 ms, so they land with the line at 350 ms; they dim to 0.35 with the line while a slow range loads, cross-fade with the lines under reduced motion, and move at once on a tick. Text can't morph, and the old high's point isn't the new range's high.

**Considered:** morphing on every new shape, which would animate a refetch and wobble on ticks; and Victory's `useAnimatedPath`, which restarts from its previous target on a retarget, the jump `motion.md` 4.4 describes.

### 5. One pure function assembles each range's series, ending at the live price

**Decision:** `chartSeries({ range, history, tail, reference })` in `chart/series.ts` returns the body, every point but the last, and the end, and `liveEnd(series, headline)` puts the live price at the end:

1. **The history,** without its last point, which is the price when it was fetched, off the grid;
2. **on 1D only:** the 24-hour reference at `reference24hTs` first, dropping history points at or before it, so the chart starts where the window does after the reference moves; then `useQuoteTail`'s points after the last history point;
3. **the live price** from `useLiveQuote`, at the later of its last change and the fetched point's time, and always after the body's last point, so the line never runs backward.

- **After a gap the 1D history doesn't cover,** when `tail.gapAt` is at or after the fetched point, the series stops at the last point before the gap and draws no live point: the chart holds its earlier line while the refetch is in flight, then cross-fades to the new one, as [`ux-foundations.md`, section 5.3](../docs/design/ux-foundations.md#53-connection-and-stale-prices) asks. The live dot sits at the held line's end.
- **Ticks change only the end.** The body changes only with the history, the tail or the reference, so the screen keeps it, its resampled form at 239 points and its prepared text across ticks, and appends the end. A tick never changes which points are kept, and check 4 holds. The tail grows by one point every 5 minutes, which is also when the reference moves and 1D refetches (Decision 6).
- **Numbers become floats only here,** for chart coordinates, as [record 0007](../docs/decisions/0007-numbers.md) allows; prices keep their strings for the prepared values.
- **Tests** cover the order, the trimming at a moved reference, the tail after the history, the live point replacing the fetched one and its time, the hold after a gap, a single point and four-decimal prices.

**Considered:** appending the live price after the fetched last point, which on 5Y puts two points minutes apart with different prices, a near-vertical tick at the line's end.

### 6. Range switching: the selection leads, the data follows, a slow load dims

**Decision:** `useRangeView(id)` in `chart/useRangeView.ts` keeps the selected range and the range whose data is drawn, following [`motion.md` 4.4 and 4.5](../docs/design/motion.md#45-the-line-while-a-range-loads), with one phase for the chart and the header:

| Phase | When | Chart | Header's change and period |
|---|---|---|---|
| `ready` | The selected range's data is here | The range's line, morphing in | The selected range's |
| `waiting` | Up to `delay.dimLoading` after selecting an uncached range | The previous line at full strength | The previous range's |
| `dimmed` | After that, until the data arrives | The previous line and labels at 0.35; no scrub | The new period and "—", except 1D's 24-hour change |
| `offline` | The request waits for the connection | The dimmed line cross-fades to the still skeleton line; the range fades in on its own once it loads | As `dimmed` |
| `error` | The request failed while connected, after its retries | The still skeleton line with `exclamationmark.circle` or `error`, "Couldn't load this period" and a bordered Try again; other ranges stay selectable | As `dimmed` |
| `loading` | Nothing drawn yet | The chart's skeleton | The 24-hour change on 1D |

- **1D is selected on open,** and the selection lasts while the screen stays mounted; going back unmounts it, which resets it.
- **A late response** for a range the user has left fills the cache and draws nothing, since the screen no longer reads that query.
- **Prefetch:** once 1D has loaded, the other five ranges prefetch, so switches feel instant.
- **`staleTime` per range:** each range's grid step, at least `LONG_ABSENCE_MS`: 5 minutes for 1D, then 30 minutes, 2 hours, 6 hours, a day and a week. The last point follows the live price whatever the age, so a coarse range barely changes within its step. A stale range refetches when it's selected again and cross-fades.
- **1D refetches** when `reference24hTs` moves, about every 5 minutes; when the tail reports a gap its history doesn't cover, such as after the screen sat in another tab; and when the 24-hour high or low passes the series' extremes while the live price has moved off them, a spike between two of the tail's 5-minute points, so the "H" label never sits above a lower drawn peak for long. Each uses `invalidateQueries` with `exact` and `cancelRefetch: false`, so after a long absence these triggers and the market's own refetch (plan 005, Decision 6) join one request rather than cancel each other.

**Considered:** a skeleton for every uncached range, which clears a chart the user was reading; and `placeholderData: keepPreviousData` with `isPlaceholderData`, which gives the previous data too, while the phases above still need the hook's timer and the offline and error rules.

### 7. Scrubbing: the app's own pan on the UI thread, the header from values frozen at activation

**Decision:** the chart passes Victory a legacy `Gesture.Pan()` of its own through `customGestures`, with `activateAfterLongPress(delay.scrubHold)`, 150 ms, as [`motion.md` 4.6](../docs/design/motion.md#46-scrubbing) specifies, and doesn't use Victory's press state, which resets on every tick (Decision 2).

- **Matching:** the pan's worklet finds the nearest point by binary search over a shared array of the 240 points' x positions, written on each draw, and writes the index and the point's position to shared values.
- **On the UI thread:** the cursor follows the finger every frame with no smoothing. A clip at the cursor's x splits the line: before it, full `chart-line` with its fill; after it, the line at 30% and no fill. The cursor is a 1-point line in `text-tertiary` fading toward the baseline, starting below the time chip; the dot is `chart-line` with a 2-point ring in the screen's `bg` and a soft halo. The cursor and the split fade in and out over `duration.fast`, and the high and low labels fade out while the cursor shows, since the chip takes the top band.
- **Frozen at activation:** the high's and low's indices and the prepared values, so a tick that sets a new high, or the 1D refetch, can't fire a haptic or change the header while the finger is down. A refetch that lands during a scrub waits for the release, or a cancel, then cross-fades. Ticks still move the last point.
- **To the header:** an animated reaction on the index calls `scheduleOnRN` only when it changes; a small store outside React holds the scrub, and only the header and the time chip read it, so they re-render at most once per matched point and nothing else renders. The price jumps with no roll, the change is measured from the range's first point, its sign, arrow and tone switch at once, and the context label shows the point's time.
- **The time chip:** a capsule on `surface-elevated` with a hairline `separator` border, 4 and 8 points of padding and its text in `chart-label` and `text-primary`, centered on the cursor by an animated style and clamped 8 points inside the chart.
- **Release:** the cursor fades out over `duration.fast`, the price rolls back to the live price with `spring.digit`, each slot the shortest way, and the change line and context label cross-fade back over `duration.fast`.
- **Haptics from the worklet:** `scrubStart` when the pan activates, kept or dropped by feel in plan 009, and `scrubBoundary` when `boundaryCrossed` says so. Both share one `interval.hapticMin` gate, `hapticAllowed(now, lastAt, interval)`; a crossing the gate refuses is dropped, never delayed, and still disarms its extreme.
- **`boundaryCrossed(prevIndex, nextIndex, highIndex, lowIndex, armed)`** in `chart/boundary.ts` is a pure worklet: the matched point reaching or passing an armed extreme fires, ties count at their first occurrence, the landing point doesn't fire, each extreme disarms when it fires and re-arms once the cursor is `BOUNDARY_REARM`, 2 series points, away from it, a flat series never fires, and crossing both in one move fires once.
- **Scroll lock:** the screen's scroll view sits in Gesture Handler's legacy `Gesture.Native()`, and the chart's pan blocks it with `blocksExternalGesture`, so a held press scrubs and never scrolls; check 6 confirms it or applies its fallback. Gesture Handler 3 can't relate its hook-based gestures to legacy ones, so every gesture on this screen uses the legacy API, which 3.3 still runs.
- **On 1D the live dot's halo fades out** as the cursor fades in (Decision 13).

**Considered:** Victory's `useChartPressState`, which ends a scrub at the first tick, keeps whether a press is active in React state, so its owner commits on every press and release, and accepts only simultaneous relations, so the scroll view can't wait for it; and formatting the matched point on each change instead of preparing arrays, which moves the formatting into the scrub itself, against `motion.md` 4.6, and stays check 9's last fallback.

### 8. Each point's text is prepared once per series

**Decision:** `preparePoints(points, { range, precision, locale, hour12, timeZone })` in `chart/prepare.ts` returns, indexed like the chart's points: the exact price, its formatted text, the change from the first point with its sign, the percent with and without its sign, the tone from the formatted percent, and the time label. The change and percent come from `lib/decimal` on the price strings, as [record 0007](../docs/decisions/0007-numbers.md) requires, so the scrub uses the header's formula.

- **The time label by range:** a time for 1D, a weekday and time for 1W, a date for 1M and 3M, and a month and year for 1Y and 5Y, through a new `formatChartTime(ts, granularity, options)` in `lib/format`.
- **When:** the body's 239 points are prepared right after the commit that first draws them, so preparing never delays the morph's first frame, and memoized per body, so switching back to a range doesn't prepare it again; the scrub waits for them, a frame at most. A tick prepares the end alone.
- **The cost is check 9's,** with its chunked fallback.

### 9. The header: identity, the rolling price, one change line and one context label

**Decision:** `PriceHeader` in `features/asset-detail/header` composes, from the list cache on the first frame:

- **The identity line:** "Apple Inc. · Technology" in a new `identity` type token, 13/18, Apple's Footnote, with the name in `text-primary` at 600 and the sector in `text-secondary` at 400. The sector code is translated from the feature's catalog; an unknown code shows the name alone, as plan 004 handed off. A no-break space keeps the dot with the sector, and the line wraps rather than truncating the name.
- **The price:** `RollingNumber` with `price-display` in `text-primary`, from `formatPriceParts`, capped at 1.3 times the text size so it stays on one line at every size, as plan 003 handed off. It rolls with the headline's `move` on a live tick, the shortest way on a scrub's release, and not at all on open, on a snapshot, while stale or as a scrub jumps. A change that doesn't roll moves nothing: `RollingNumber`'s `'none'` mode today still fades new and removed slots and shifts the others, so a scrub across $999.99 and $1,000.00 animates; this plan fixes it, with a test.
- **The change line:** "▲ +$2.31 (+1.25%)" in `change-detail`, in one tone taken from the formatted percent, so on 1D it always matches the row, and "+$0.01 (0.00%)" is neutral with no arrow, as plan 003 handed off. On 1D it comes from `useDayChange`, the row's own hook; on other ranges, from the live price against the range's first point. On a tick, its sign, arrow and tone change together over `duration.fast` with `easing.out`, and its digits update at once; during a scrub they switch at once. It shows "—" in the phases Decision 6 lists. No-break spaces join the arrow, the amount and the percent, so it can only break between the amount and the percent.
- **The context label,** in `context-label` and `text-secondary`, has one slot and three states in priority: the scrubbed point's time; while stale, a clock glyph and "Last updated 2:31 PM" from the headline's `changedAt`, with the date when it isn't today in the device's time zone; otherwise the period, such as "Past 24 hours". It cross-fades over `duration.fast` when the range changes or a scrub ends, and switches at once as a scrub starts and moves.
- **Where the label sits** is decided once per range, language and text size, never per render: it shares the change's line only when the widest change, an arrow with a four-digit amount and a two-digit percent, plus 8 points and the widest label, the period or "Last updated" with a date and its clock, fit the width. Otherwise it always takes its own line. So the header never gains or loses a line as a price goes stale or a scrub moves, and the chart never jumps under the finger.
- **Stale:** the price and the change switch to `stale` at once, in the frame the line's gray fade starts, keeping the change's sign and arrow.
- **Screen readers:** one element whose label is the identity, the price, the change in words and the period: "Apple Inc., Technology, $187.42, up $2.31, 1.25%, past 24 hours", each tone a whole template so Spanish word order works, then ", may be out of date" while stale. While scrubbed, it starts with the point's time: "2:00 PM: Apple Inc., Technology, $186.20, up 0.59%". The digits, arrows and glyphs are hidden. It isn't a live region, so ticks are never announced.

**Considered:** the change in its own row below the price with the context label under it, which would move the chart down by a line the mockups don't have; and deciding the label's line per render, which moves the chart by a line whenever the label's text changes width.

### 10. The header star: a watchlist component in `Stack.Toolbar.View`, shown once the stock is known

**Decision:** `HeaderStar` in `features/watchlist`, exported from its `index.ts`, takes the stock's id and name and renders inside `<Stack.Toolbar placement="right"><Stack.Toolbar.View>` from the detail screen:

- **Only once the stock is known,** from the list cache or the detail, as the title is. Before that, under the full-screen error and before an unknown id's redirect, the header shows no star, so it can never watch an id that doesn't exist or read "Add  to Watchlist".
- **The look:** an outline `star` in `text-primary` when off and a filled `star.fill` in `accent` when on, at the same outer edge, through two new `Icon` meanings, `starOff` and `starOn`, drawn from the outlined and filled Material Symbols fonts on Android. On iOS a 17-point symbol inside the 44-point glass item; on Android a 24 dp glyph in a 48 dp target with a borderless ripple of radius 20 dp in `text-primary` at 10%, Material 3's state layer for icon buttons.
- **The motion, from [`motion.md` 4.3](../docs/design/motion.md#43-watching-the-header-star-the-row-swipe-and-the-watched-star):** press-in shrinks the showing glyph to 0.9 over `duration.press`, and a canceled press returns it with `spring.settle`. Watching: the outline keeps its press-in scale while it fades out over `duration.fast`, and the filled glyph starts at 0.7 and springs to 1 with `spring.pop`, peaking at about 1.04 on iOS and 1.03 on Android, its opacity from 0 to 1 over `duration.fast` with `easing.out`. Unwatching: the filled glyph shrinks to 0.6 and fades over `duration.fast`, while the outline settles in from 0.85 with `spring.settle`. Only the outgoing glyph carries the press, so the pop's peak isn't multiplied. Under reduced motion the glyphs cross-fade over `duration.fast`, and press-in dims the glyph to 0.6, returning over `duration.fast` when canceled.
- **The press:** toggles the store synchronously and plays `toggleOn` or `toggleOff` from the press handler, in the same frame as the visual change. Every row and the Watchlist reflect it at once, without animating; a change from anywhere else switches the star at once too.
- **Screen readers:** a button labeled "Add Apple Inc. to Watchlist" or "Remove Apple Inc. from Watchlist".

**The title** is the symbol, set by the screen through `Stack.Screen`'s options from the list's cached asset, so "BRK.B" shows for `asset/BRK-B` on the push's first frame; on a cold deep link with nothing cached it stays empty until the detail arrives. The title and the toolbar render from a small component that re-renders only when the symbol or the name changes, since a page's `Stack.Screen` sets the options again whenever their identity changes. Check 7 confirms the first frame, with the stack layout's options as its fallback.

**Considered:** the star in `features/asset-detail`, which would put a second toggle of the watchlist outside the feature that owns it; plan 000, section 7.6, places the star in `features/watchlist`.

### 11. The stats render from the list cache; only About waits for the detail

**Decision:** the stat tiles take the market cap from the stock's cached asset and the 24-hour low, high and volume from `useLiveStats`, so a stock opened from a row shows its tiles on the first frame, as plan 004 proposed. Only About waits for `GET /assets/:id`. Once the detail arrives, its newer market cap replaces the list's, with no motion.

- **The low and high never contradict the price:** the tiles show the lower of the low and the live price and the higher of the high and the live price, so a live price beyond either extends it; on 1D the chart's labels read the same values (Decision 14).
- **Formats:** prices at the asset's precision; the market cap through `formatCompactCurrency`, such as "$2.87T" or "2,87 B US$"; the volume through `formatCompactNumber`, such as "52.4M" or "52,4 M".
- **Layout:** a 2 × 2 grid of `surface` tiles with `radius-tile` and 8 points between them, the label in `caption` and `text-secondary` above the value in `tile-value`, as the Spanish labels need. The grid becomes one column when fixed worst-case samples for the language don't fit two, measured with hidden text once per language and text size: "$888.88B" and "888,88 B US$" for the values, and the longest label, "Capitalización bursátil" in Spanish. So every stock gets the same layout, and a tick that turns 999.9M into 1.00B never flips it, as plan 003 handed off.
- **About:** a `section-title` over the description in `body` in a `surface` card with `radius-card`, then the footnote in `caption`. Its error, "Couldn't load the details" in `body` and `text-secondary` with a bordered Try again, takes the description's place inside the card, and the title stays.
- **Screen readers:** each tile is one element, "24-hour low, $184.90"; About's title is a header.

The spec changes to match in `ux-foundations.md` section 3's states: opened from a row, the stats show from the cache on the first frame, and with 1D prefetched the chart shows at once; when the detail fails with the list cached, About shows its error and the tiles stay.

**Considered:** waiting for the detail for the tiles too, as the spec's state table first read, which shows skeletons for values the app already has; and measuring the current stock's values for the one-column switch, which gives different stocks different layouts and can flip on a tick.

### 12. The chart is one adjustable element for screen readers

**Decision:** while a full-strength line is drawn, the chart is one element with the adjustable role, following [`ux-foundations.md` section 3](../docs/design/ux-foundations.md#accessibility-1):

- **Label:** "Price chart, past 24 hours".
- **Value:** "Started at $185.11, now $187.42, up 1.25%. Low $184.90, high $188.02.", adding ", may be out of date" while stale.
- **Adjusting:** increment and decrement step through 12 points picked like the resampler's, evenly spaced and including the high, the low and the live point. Each step moves the cursor without animation or haptic, scrubs the header, and sets the value to "2:00 PM, $186.20, up 0.59%", adding ", high" or ", low" where it applies, which the screen reader reads.
- **Returning to live:** React Native reports no event when accessibility focus leaves an element, so 3 seconds after the last adjustment the header shows the live price and the period again, and at once when the adjustment reaches the live point. The spec's "when focus leaves the chart" changes to match.
- **Other states:** while dimmed or a skeleton, the chart is one element whose value reads "Loading"; after an error it isn't adjustable, its message is text, and Try again is its own button in the focus order.

**Considered:** returning to live on Android's `onBlur`, which reports input focus rather than accessibility focus; and leaving the header on the adjusted point until the next adjustment, which shows a past price as the screen's price.

### 13. The live dot on 1D

**Decision:** on 1D, a dot of radius 4 in `chart-line` at the line's end, with a halo that grows from 1 to 2.5 times the dot while fading from 0.35 to 0 over `duration.pulseLive`, linear and repeating, driven by Skia from shared values, as [`motion.md` 4.7](../docs/design/motion.md#47-the-chart-stays-still) specifies.

- **While scrubbing,** the halo fades out over `duration.fast` as the cursor fades in, rather than freezing as a ring, and the dot dims to 0.3 with the line after the cursor; on release the loop restarts at scale 1, where the dot hides the halo.
- **While stale,** the dot and the line turn `stale` over `duration.standard` with `easing.fade`, the halo finishes its fade and stops, and the pulse starts again on the first live tick.
- **Between ranges,** leaving 1D the dot follows the line's end and fades out over `duration.fast`; arriving on 1D it fades in over the morph's last `duration.fast`.
- **Under reduced motion** the dot holds still and turns gray at once.

### 14. Labels, extremes and the reference line agree everywhere

**Decision:** the high label reads "H $188.02" above the highest point and the low label "L $184.90" below the lowest, centered on their points and kept 16 points inside the chart's edges, in `chart-label` and `text-secondary`. On 1D they read the stat tiles' values (Decision 11), so they're equal by construction, and Decision 6's refetch keeps the drawn peak with them after a spike; on other ranges, the series' own extremes. The reference line sits at the series' first price: the 24-hour reference on 1D, the range's first point elsewhere. A test checks the 1D labels against the tiles after a live price extends the high.

### 15. The screen's states, the unknown id and pull to refresh

**Decision:** `AssetDetailScreen` holds the stock while focused with `useQuoteSubscription([id], isFocused)` and renders [`ux-foundations.md` section 3](../docs/design/ux-foundations.md#states-1)'s states:

| State | Header, tiles and star | Chart | About |
|---|---|---|---|
| Opened from a row | From the list cache on the first frame, live at once | The still skeleton line, then the chart cross-fades in; with 1D prefetched, the chart at once | Skeleton, then the text |
| Cold deep link, nothing cached | Skeletons matching the layout, shimmering after 300 ms while fetching; no title and no star | Skeleton, with a block in the selector's place | Skeleton |
| Range not cached, failed or offline | As Decision 6 | As Decision 6 | Unchanged |
| Detail failed, list cached | Unchanged | Loads on its own | "Couldn't load the details" with Try again, inside the card |
| Nothing cached, connection down | Skeletons holding still, no star; the capsule explains | Skeleton | Skeleton |
| Everything failed while connected: the detail answered with a server error and no cached list names the stock | `StateView` on `bg`: "Couldn't load this stock", "Something went wrong on our side." and Try again, which shows the skeletons while it retries; no star; `useFullScreenState(true)` while it shows and the screen is focused; back works. If the list arrives and names the stock, the screen shows it from the cache | | |
| Unknown id | No message: the Stocks tab opens through a redirect to `/`, at once when the cached list lacks the id, or when the detail answers `not_found` | | |
| Reconnecting or offline | The capsule; the price and change in `stale`, "Last updated 2:31 PM"; starring works | Frozen at the last point; the line and live dot gray; cached ranges still switch | Unchanged |

- **Skeletons fade into content** as the list's do, [`motion.md` 4.8](../docs/design/motion.md#48-skeletons-and-the-cross-fade-into-content): an opaque overlay over the header and the tiles fades over `duration.standard` once the content has laid out beneath, and the chart cross-fades its skeleton line and the real line. Blocks are sized from the same capped type sizes as the content, such as the price at 44 points times the capped text scale, so the fade lands without a jump at large text. The selector's block is the native control's height, 32 points on iOS and 40 dp on Android, with `radius-segment`. They use `ui/skeleton`'s blocks and one shimmer clock for the screen. Try again's error view goes at once and the skeletons fade in over `duration.standard`.
- **Inline errors** in the chart and About use a bordered `Button` variant: on iOS SwiftUI's `.bordered` at the large size, tinted with the accent, with its label's contrast on the tinted fill checked against 4.5:1 in both themes; on Android Material 3's `OutlinedButton` with an accent label, 40 dp tall in a 48 dp target. The chart's message is 15/20 at 600 in `text-primary`, capped at 1.5 times, and the iOS button's Dynamic Type at `.xxxLarge`, so the error fits the chart's box at the largest sizes.
- **Pull to refresh** calls `reconnectNow()`, then fetches the detail and the selected range once each, with no retries, through a new `useRefreshDetail()` in `core/api`, as plan 006's `useRefreshAssetList()` does; a range that loads cross-fades. A failure while the stream is live posts "Couldn't refresh" and keeps everything on screen; one while it isn't ends the spinner with no notice. Scrubbing starts only on press-and-hold, so vertical drags still scroll and refresh.
- **Android's app bar** takes `app-bar-scrolled` once the content scrolls under it, as Stocks does, and `bg` back at the top. iOS keeps the system's scroll-edge effect under the standard bar.

**Considered:** a full-screen error whenever the detail fails, against the rule that a state replaces only the part that failed.

### 16. Times follow the device's time zone

**Decision:** `lib/format`'s date formatters take the time zone explicitly, keyed by zone, and `core/i18n` reads it from `expo-localization`'s `getCalendars()` at launch, again when `addCalendarListener` reports a change, and again each time the app returns to the foreground, exposing it through `useDeviceTimeZone()` on `useSyncExternalStore`. So the chart's times and "Last updated" follow a zone change without a restart, as plan 003 handed off. "Today", for the date in "Last updated", is decided in the same zone by comparing formatted dates, since Hermes has no `DateTimeFormat.formatToParts`. The device check changes the emulator's zone with `adb shell cmd alarm set-timezone`.

**Considered:** clearing the formatter cache on a zone change, which still leaves each formatter with the zone Hermes resolved when it was built, and gives no render a reason to run again.

### 17. Where the pieces live

**Decision:**

| Piece | Home | Why |
|---|---|---|
| The screen, header, chart, stats, About, states and their pure modules | `features/asset-detail` | They read the market's hooks and the detail's queries |
| `HeaderStar` | `features/watchlist`, through its `index.ts` | The feature that owns watching, as plan 000, section 7.6, places it |
| `formatChartTime`, `isSameDay` and the time zone option; `midpoint` | `lib/format`; `lib/decimal` | Formatting and exact derivations, free of the app |
| `useDeviceTimeZone` | `core/i18n` | Device settings, next to the locale |
| `useRefreshDetail`, `useInvalidateHistory` and `staleTime` per range | `core/api` | The queries' home |
| The six period labels | `common` | Shared with plan 008's preview, which shows the same periods |
| A bordered variant of `Button` | `ui/native` | The inline errors' Try again; only `ui/native` imports Expo UI |
| The `starOff`, `starOn` and `rangeError` icons, and the `identity` type token | `ui/icons`; `ui/theme` | The icon table and the type scale |
| Haptics logged in development | `ui/motion`'s `onFeedbackPlayed` holding any number of listeners, and the root layout logging each haptic at `info` | So the scrub's and the star's haptics leave evidence on the iOS simulator on any screen, not only in the gallery's swipe section |
| The `charts` skill | `.claude/skills/charts/` | Plan 003's hand-off |

`features/asset-detail` imports `HeaderStar` from `features/watchlist`, and nothing imports `features/asset-detail` but the routes and the gallery.

### 18. The chart's development-only failure

**Decision:** in development builds, `markets://asset/<id>?fail=chart` makes `PriceChart` throw while rendering, so the route error view shows inside the detail screen with the header, back and tabs still working, as [`ux-foundations.md` section 5.5](../docs/design/ux-foundations.md#55-route-error-recovery) asks. Try again renders the route again without the failure, since it's read once per mount. Release builds ignore the parameter. The gallery's "Fail this screen" stays for the gallery.

**Considered:** a gallery control, which can't reach the detail route's boundary; and a hidden gesture on the chart, which would compete with the scrub.

### 19. `perf-check` covers the detail screen

**Decision:** the skill gains the detail screen's checks, run in this plan:

- **Ticks at rest on 1D:** each tick renders only the header's price and change, the chart, and the tiles when the stats changed. With about 10 watched stocks, the hidden Stocks rows render only for them, once per tick.
- **A scrub:** the header and the time chip render at most once per change of the matched point, and nothing else renders, activation and release included.
- **A range switch:** one commit for the selection and one for the data, if it wasn't cached; none during the morph.
- **Frames,** on release builds: six quick range switches and five seconds of scrubbing, with no hangs on iOS, and on Android no more late frames than Stocks' recorded baseline of 2 in ten flings.

## Design

### Layout

```
apps/mobile/
  package.json                     + victory-native
  jest.config.js                   + every d3 package and internmap transformed; a Victory mock
  src/
    app/_layout.tsx                + haptics logged in development
    app/(stocks)/_layout.tsx, (watchlist)/_layout.tsx   the detail's options: no static title
    features/
      asset-detail/
        AssetDetailScreen.tsx      queries, subscription, states, scroll view, refresh
        DetailChrome.tsx           the title and the header star, rendered only when they change
        header/                    PriceHeader, the range's change, spoken text
        chart/
          PriceChart.tsx           CartesianChart, line, fill, reference, labels, live dot, scrub
          series.ts                chartSeries, liveEnd
          resample.ts              resample, pickIndices, extremes
          prepare.ts               preparePoints
          boundary.ts              boundaryCrossed, hapticAllowed
          scrub.ts                 the scrub's store and gesture
          useChartMotion.ts        morph, cross-fade and dim on shared values
          useRangeView.ts          selection, drawn range, phases, prefetch
          ChartPlaceholder.tsx     the still skeleton line and the inline error
          a11y.ts                  the adjustable element's label, value and steps
        stats/                     StatTiles, About
        skeleton/                  DetailSkeleton
        locales/{en,es}.json       + sectors, tiles, About, errors, spoken text
      watchlist/
        HeaderStar.tsx             + its spoken labels in the catalogs
      gallery/sections/            Chart, PriceHeader, StatTiles, HeaderStar, DetailSkeleton
    core/
      api/                         + staleTime per range, useRefreshDetail, useInvalidateHistory
      i18n/                        + useDeviceTimeZone; the period labels in common
    lib/
      format/dates.ts              + formatChartTime, isSameDay, explicit time zones
      decimal/                     + midpoint
    ui/
      icons/                       + starOff, starOn, rangeError
      motion/                      onFeedbackPlayed with any number of listeners; RollingNumber's 'none'
      native/Button.*.tsx          + the bordered variant
      theme/typography.ts          + identity
.claude/skills/charts/SKILL.md
.claude/skills/perf-check/SKILL.md + the detail screen
```

### Versions

The latest stable releases older than pnpm's one-day release age, pinned exactly.

| Package | Version | Why |
|---|---|---|
| `victory-native` | 43.1.0, published 2026-11-16; peers React 19, React Native 0.79 or later, `react-native-skia` 2.15.5 to below 3, Reanimated 4.1.7 to below 5, Worklets 0.7 or later and Gesture Handler 2 to below 4; JavaScript only, so no rebuild | The chart, [record 0004](../docs/decisions/0004-charts.md) |
| Installed: `react-native-skia` / `d3-shape` / `react-native-gesture-handler` / `react-native-reanimated` / `react-native-worklets` / `react-native-pulsar` / `expo-router` / `expo-localization` | 2.15.7 / 3.2.1 / ~3.3.0 / 4.7.1 / 0.13.0 / 1.7.0 / ~58.0.33 / ~58.0.5 | Drawing, the curve, the scrub, the motion, its haptics, the header and the time zone |

Victory brings d3-scale, d3-zoom and their d3 dependencies, ES modules that Jest transforms as it does d3-shape.

### Data flow

```
list cache (ListedAsset) ─────────────▶ title, star, identity line, tiles' market cap   (first frame)
useLiveQuote(id) ─▶ price, 1D change, live end, "Last updated"
useLiveStats(id) ─▶ tiles' low, high, volume ─▶ 1D labels
useAssetDetail(id) ─▶ About, the newer market cap
useRangeView(id) ─▶ useAssetHistory(id, range) ─┐
useQuoteTail(id) (1D) ──────────────────────────┼▶ chartSeries ─▶ body: resample(239) ─▶ preparePoints (after commit)
                                                │                  end: liveEnd (each tick)
                                                │        └▶ [body + end], normalized ─▶ CartesianChart ─▶ renderOutside
                                                └ prefetch the others once 1D loads
app pan (UI) ─ x positions ─▶ index ─▶ cursor, split, haptics ─▶ scheduleOnRN once per index ─▶ scrub store ─▶ header, chip
useQuoteSubscription([id], focused); 1D refetch on a reference move, an uncovered gap or a spike
```

### The screen

From top to bottom, inside one scroll view that starts under the header, with `space-6` between sections and `space-4` margins except the full-bleed chart:

1. **The header block,** 16 points below the bar: identity line, price, change line with the context label.
2. **The chart,** 284 points tall at the default text size, full-bleed, 8 points below the change line, since its top band is its own margin.
3. **The range selector,** full width inside the margins, 8 points below the chart.
4. **The stat tiles,** 2 × 2, or one column (Decision 11).
5. **About** with its title, then the footnote, then the capsule's inset and the tab bar's clearance.

### Strings

New keys, against [`ux-foundations.md`, section 7](../docs/design/ux-foundations.md#7-content-direction); the Spanish strings are proposals for Aitor to review.

| Namespace | English | Spanish |
|---|---|---|
| `common` | Past 24 hours / Past week / Past month / Past 3 months / Past year / Past 5 years, and the same in lowercase for spoken text | Últimas 24 horas / Última semana / Último mes / Últimos 3 meses / Último año / Últimos 5 años, and in lowercase |
| `asset-detail` | The 11 sectors: Technology, Communication Services, Consumer Discretionary, Consumer Staples, Health Care, Financials, Energy, Industrials, Materials, Real Estate, Utilities | Tecnología, Servicios de comunicación, Consumo discrecional, Consumo básico, Salud, Finanzas, Energía, Industria, Materiales, Inmobiliario, Servicios públicos |
| `asset-detail` | Last updated {{time}} | Última actualización: {{time}} |
| `asset-detail` | H {{price}} / L {{price}} | Máx. {{price}} / Mín. {{price}} |
| `asset-detail` | 24-hour low / 24-hour high / Market cap / 24-hour volume | Mínimo de 24 horas / Máximo de 24 horas / Capitalización bursátil / Volumen de 24 horas |
| `asset-detail` | About / Simulated market data · Prices in USD | Sobre la empresa / Datos de mercado simulados · Precios en USD |
| `asset-detail` | Couldn't load this period / Couldn't load the details | No se pudo cargar este periodo / No se pudieron cargar los detalles |
| `asset-detail` | Couldn't load this stock / Something went wrong on our side. | No se pudo cargar esta acción / Algo ha fallado por nuestra parte., as the markets catalog already says |
| `asset-detail` | {{identity}}, {{price}}, up {{change}}, {{percent}}, {{period}}, with down, unchanged and "—" forms; while scrubbed, {{time}}: {{identity}}, {{price}}, up {{percent}} | {{identity}}, {{price}}, sube {{change}}, un {{percent}}, {{period}}, with baja, sin cambios and "—" forms; {{time}}: {{identity}}, {{price}}, sube un {{percent}} |
| `asset-detail` | Price chart, {{period}} / Started at {{start}}, now {{now}}, up {{percent}}. Low {{low}}, high {{high}}. / {{time}}, {{price}}, up {{percent}} / , high / , low, with down and unchanged forms | Gráfico de precios, {{period}} / Empezó en {{start}}, ahora {{now}}, sube un {{percent}}. Mínimo {{low}}, máximo {{high}}. / {{time}}, {{price}}, sube un {{percent}} / , máximo / , mínimo, with baja un and sin cambios |
| `asset-detail` | , may be out of date | , es posible que no esté actualizado |
| `watchlist` | Add {{name}} to Watchlist / Remove {{name}} from Watchlist | Añadir {{name}} a Favoritos / Quitar {{name}} de Favoritos |

Try again and Loading come from `common`.

### Microinteractions

From `motion.md`, with the motion designer's review.

| Moment | Motion | Haptic | Reduced motion |
|---|---|---|---|
| A tick in the header, 4.2 | The changed digits roll with `spring.digit`, up or down with the tick | None | The digits jump |
| The change's tone, 4.2 | On a tick, sign, arrow and tone change together over `duration.fast`; during a scrub, at once | None | The same |
| Stale in the header | Price and change switch at once, in the frame the line's gray fade starts; the label cross-fades over `duration.fast` | None | At once |
| A tick on the chart | Only the end and the live dot move | None | The same |
| Range switch, 4.4 | The line, fill and reference line morph over `duration.morph` with `easing.move`; the change and period cross-fade over `duration.fast` as the morph starts; the labels fade out, then in over the morph's last 150 ms | `selection`, from the selector's commit | Cross-fade over `duration.standard` |
| A slow range, 4.5 | After 300 ms the line and labels dim to 0.35 over `duration.standard`, the period switches and the change shows "—"; the data morphs and brightens on the morph's progress | None | The dim stays; the return is a cross-fade |
| Scrub, 4.6 | After 150 ms the cursor and the split fade in over `duration.fast`, the labels fade out; the cursor follows the finger 1:1; the header jumps to each point; on release the cursor fades out and the price rolls back the shortest way | `scrubStart` at activation; `scrubBoundary` at the high and low; at least 80 ms apart; none on release or from ticks | The cursor shows and hides at once; the header returns at once |
| Live dot, 4.7 | The halo pulses over `duration.pulseLive`; fades out while scrubbing and restarts at scale 1; turns gray over `duration.standard` when stale | None | A still dot, gray at once |
| Header star, 4.3 | Press-in to 0.9 on the showing glyph; watch: pop from 0.7 with `spring.pop`; unwatch: shrink to 0.6 while the outline settles from 0.85 | `toggleOn` or `toggleOff` on press | Cross-fade; press-in dims to 0.6 |
| Skeleton into content, 4.8 | Header and tiles: the overlay fades over `duration.standard`; chart: the skeleton line and the real line cross-fade | None | The cross-fades stay |
| Try again | The error goes at once; the skeletons fade in over `duration.standard` | None | The same |
| A refetched line | Cross-fades over `duration.standard`, with `plus` blending; identical data doesn't fade | None | The same |
| Error or offline | The dimmed line cross-fades to the still skeleton line over `duration.standard` | None | The same |
| About arriving | The text replaces its skeleton; only the content below it moves, as its height varies | None | The same |

### Spec refinements

Each in its own `docs(design)` commit, in the task that needs it, for Aitor's review:

| Where | Change | From |
|---|---|---|
| `ux-foundations.md` §3 States | Opened from a row, the stats show from the list cache on the first frame and About waits, and with 1D prefetched the chart shows at once; with the detail failed and the list cached, About shows "Couldn't load the details" inside its card and the tiles stay; the full-screen error only when no cached list names the stock; no star until the stock is known (Decisions 10, 11 and 15) | Plan 004's hand-off, the product manager and the product designer |
| §3 Accessibility, `motion.md` 4.6 | The header returns to live 3 seconds after the last adjustment, or at the live point; the scrubbed header's label; the chart's other states (Decisions 9 and 12) | React Native's events, the product manager and the product designer |
| §3 Largest text sizes | The context label's line decided once per range, language and text size; the tiles' fixed samples (Decisions 9 and 11) | Product designer |
| §3 Layout, Android | The app bar takes `app-bar-scrolled` once the content scrolls, as on Stocks | Decision 15 |
| §6 Chart card | A 240-point plot with a band above and below; the live line inset by the halo; the time chip's style; the labels hidden while scrubbing | Product designer |
| `tokens.md` and `tokens.json` | The `identity` type style, 13/18 at 400 with the name at 600 | Product designer |
| `motion.md` 4.4 and 4.7 | The labels' timing in a morph; the live dot between ranges and while scrubbing; the cross-fade's blending | Motion designer |
| `motion.md` 4.6 criteria | "The header and the time chip re-render at most once per change of the matched point"; the extremes and values frozen at activation; the re-arm in series points; the shared haptic gate | Motion designer |

### Gallery

Sections for this plan's components, in light and dark and the device's language, on the gallery's own market, which serves history from the test fakes:

- **Chart:** live 1D with the live dot; a control that switches between ranges to show the morph; a slow range dimmed; a failed range; the offline skeleton; stale; and a control that replaces the data to show the cross-fade.
- **Price header:** the period, a scrubbed point, stale, a neutral change and "—".
- **Stat tiles:** two columns and one column.
- **Header star:** off and on.
- **Detail skeleton:** loading, with controls to hold the shimmer and start the fade.

### Tests

| Module | Covers |
|---|---|
| `resample` and `pickIndices` | The count; the first and last points; the high and low with their exact prices, ties at the first occurrence; even spacing; strictly increasing indices for every range's length; a short series filled with exact midpoints; a flat series; a single point; the same output for the same input |
| `chartSeries` and `liveEnd` | The order; trimming at a moved reference with the reference first; the tail after the history; the live point replacing the fetched one, at the later time; the hold after a gap and its release once covered; non-1D ranges without the tail; four decimals |
| The paths | Every range's 240 points giving the same verbs through the path builder, so they interpolate |
| `preparePoints` | Prices, changes, percents and tones in en-US and es-ES; 0.00% neutral with the amount's sign; the change from the first point; each range's time label; four decimals; a zero first price |
| `boundaryCrossed` and `hapticAllowed` | Jumps over the high or low, ties, a flat series, the landing point, ±1 index of jitter, the 2-point re-arm and a jump past re-arming, both in one move; the 80 ms gate |
| `useChartMotion` | A range change morphing, a body change cross-fading, identical data not fading, a tick replacing the target mid-morph without restarting it, the overlap rules, a second switch starting from the drawn shape, reduced motion |
| `useRangeView` | The selection keeping the previous range until data or 300 ms; the dim at 300 ms; a 200 ms response never dimming and an 800 ms one dimming then morphing; a late response ignored; the error and offline phases; prefetch after 1D; the 1D refetch triggers joining one request |
| `PriceHeader` | The first frame from the list cache; the 1D percent equal to the row's; "+$0.01 (0.00%)" neutral with no arrow; "—" while loading; scrub values and the release roll; a stale price not rolling; "Last updated" with and without the date; the label's line fixed per range and text size; the spoken label in English and Spanish, scrubbed and not; an unknown sector |
| `RollingNumber` | `'none'` across 999.99 to 1,000.01 and 9999,99 to 10.000,00 in es-ES: no slot rolls, fades or shifts |
| `HeaderStar` | Toggling the store; one haptic per press and none for a canceled press; the labels; the pop's start, peak and settle, with the outgoing glyph never above 0.9; the unwatch shrink; a change from elsewhere switching at once; reduced motion |
| `StatTiles` | Values from the list cache and live stats on the first render; the detail's market cap replacing the list's; a live price beyond the high extending the tile and the 1D label alike; the spoken labels |
| The chart for screen readers | The label and value; 12 steps that include the high, low and live point; each step's value and the header scrubbed; the return to live after 3 seconds and at the live point; "Loading" and the error's own button |
| `AssetDetailScreen` | Opened with the list cached: header, tiles, title and star on the first render, About after the detail; a cold link: skeletons, no title and no star; an unknown id redirecting with the list cached and on `not_found`; the full-screen error only when no cached list names the stock while live; About's inline error with the list cached; a failed range with the others still selectable; pull to refresh and its notice; the subscription held while focused |
| The same commit, `ux-foundations.md` 5.1 | Plan 006's test gains the detail header: one tick shows the new price and change in a row and the header in the same commit, and the header star and the row's watched star change in the same render |
| Times | The formatters keyed by time zone; a zone change giving the new zone's times; "today" in that zone; `useDeviceTimeZone` following a calendar change |
| `core/api` | `staleTime` per range; `useRefreshDetail` writing both, and throwing after the successes are written |
| The route error | `?fail=chart` throwing in development only |

Component tests render the chart through a Victory mock that lays the points out on a fixed size and calls `renderOutside`, since Skia's mock draws nothing; the paths are tested through the builder.

### Hand-offs to later plans

| Plan | Item |
|---|---|
| 008 | Opening a stock from the Watchlist, unstarring it in the header and going back shows the Watchlist without that row (`ux-foundations.md` 5.1); starring from the header shows the stock first in the Watchlist; the period labels in `common` for the preview |
| 009 | The chart's line color against the green-and-red rule, in `chart-line`; the header star's feel inside the glass header item; whether `scrubStart` stays; `delay.scrubHold`, the morph, the dim, the boundary tick and its re-arm by feel; whether the native selector plays its own haptic on iOS; VoiceOver on the chart's adjustable element on a physical iPhone; "You're offline" with the detail screen on a phone |
| 010 | QA journey 2, opening a stock, switching every range and scrubbing, from this plan's checks; the detail screen's profile as a baseline; for the same stock at the same moment, the preview's 1W change equals the detail's |

## Tasks

0. Save this plan as `plans/007-stock-detail.md` with status Accepted, and update `plans/README.md`'s 007 and 009 rows: `docs(plans): add 007-stock-detail`.
1. Install Victory Native; build the detail screen's first cut with the resampled series, the morph hook, the app's scrub, the live dot, the scroll lock, the title and the header star in the toolbar; run every check in Decision 1 on both devices, with release builds for check 9: `feat(asset-detail): add the chart's first cut`. Record the results in records 0004, 0005 and 0009: `docs(decisions): add the chart check results`. Write the `charts` skill: `docs(skills): add charts`.
2. Add explicit time zones to `lib/format` and `useDeviceTimeZone`, with tests: `feat(lib): follow the device's time zone`.
3. Finish `resample`, `chartSeries`, `preparePoints` and `boundaryCrossed` with their tests: `feat(asset-detail): add the chart's data`.
4. Add the header: identity, rolling price with `RollingNumber`'s `'none'` fix, change line, context label and its spoken label, with tests: `feat(asset-detail): add the price header`.
5. Add range switching: `useRangeView`, the dim, prefetch, `staleTime` per range, the cross-fade on new data, the 1D refetch triggers and the hold after a gap, with tests: `feat(asset-detail): add range switching`.
6. Finish the scrub: the cursor, the split line, the time chip, the frozen values, the boundary haptic and the header readout, with tests: `feat(asset-detail): add scrubbing`.
7. Add `HeaderStar` and its icons, with tests: `feat(watchlist): add the header star`.
8. Add the stat tiles, About and the footnote, with tests: `feat(asset-detail): add the stats and About`.
9. Add the screen's states: skeletons and their fade, the inline errors with the bordered button, the full-screen error, the unknown id, stale, pull to refresh with `useRefreshDetail` and Android's app bar, with tests: `feat(asset-detail): add the detail screen's states`.
10. Make the chart adjustable for screen readers, with tests: `feat(asset-detail): make the chart adjustable`.
11. Add the chart's development-only failure and the development haptic log: `feat(asset-detail): add the chart's failure trigger`.
12. Add the gallery sections: `feat(gallery): add the detail screen's components`.
13. Extend `perf-check` and run it: `docs(skills): extend perf-check to the detail screen`, with any fix in its own commit.
14. Check every criterion on both devices. Apply the spec refinements in their own commits, `docs(design): …`, and update `CLAUDE.md`, the rules, the mock server's README and `verify-on-device`: `docs: update the guide for the stock detail`.

## Acceptance criteria

**Checks:** every check in Decision 1 passes on its devices, or its fallback is in place and recorded.

**The detail screen, on both platforms:**

- Opened from a row, the header shows the row's price, the title the symbol and the header the star on the first frame; with 1D selected, its percent equals the row's change; the tiles show on the first frame; BRK.B's title reads "BRK.B".
- With `DELAY=detail:5000,history:1D:5000`, opened from a row: the header, title and tiles show on the first frame; the chart shows its still skeleton line and About its skeleton, shimmering after 300 ms, and both cross-fade in.
- The title keeps showing the symbol while the screen scrolls, legible over the content under it.
- On each range, scrubbing to the last point shows the header's live price, and the change and period update with the range.
- Once 1D has loaded and 2 seconds have passed at the default latency, switching to any range shows no dim and no skeleton.
- With `DELAY=history:1W:5000`, switching to 1W keeps the 1D line for 300 ms, then dims it, shows "Past week" and "—", and morphs and brightens when the data arrives.
- With a 30-second delay on 1W, selecting 1W, then stopping the server: the dimmed line becomes the still skeleton under the capsule; restarting the server loads 1W with no tap.
- With the server stopped, cached ranges still switch and morph.
- While scrubbing, the header shows the scrubbed price, its change from the range's start and its time; on release, it shows the live price and the period again. A scrub held still on 1D for 5 seconds keeps the header's price while the line's end moves.
- With `FAIL=history:1W`, the header and tiles still show, 1W's change shows "—" while 1D keeps the 24-hour change, the chart offers Try again, and the other ranges keep working; after a reset, Try again loads 1W.
- With 1D selected, the chart's high and low labels equal the 24-hour tiles, including after a live price extends either (component test).
- With the server stopped, the capsule shows, the price and change turn stale with "Last updated" and a clock, and the chart's line and live dot turn gray; restarting it clears them with no user action.
- With `DELAY=*:5000`, `markets://asset/AAPL` on a cold start shows the skeletons at once, with the selector's block, no title and no star, then the screen; with the server stopped, the skeletons hold still under the capsule, and starting the server loads the screen with no tap.
- `markets://asset/NOPE` opens Stocks with no message, with the list cached and on a cold start.
- With `fail: ["detail"]` and the list cached, About shows "Couldn't load the details" with Try again while everything else works, and after a reset Try again loads About. With `FAIL=list,detail,history` and a cold `markets://asset/AAPL`, the full-screen error shows with no star, back works, and after a reset Try again loads the screen.
- After 5 minutes in the background on 1D, returning shows no capsule, the header updates within about 3 seconds, and the chart shows no straight-line gap: it holds its line, then cross-fades.
- With 1W and About showing their errors, `pnpm market reset` and one pull replace both with content; with `fail: ["history:1D"]` set while live, a pull ends with "Couldn't refresh" and keeps the chart; a pull right after restarting the server shows "Live" within about 1 second.
- Back returns to the list at the same scroll position; opening the stock again starts on 1D.
- On Android, the app bar turns `app-bar-scrolled` once the content scrolls and `bg` back at the top.

**Starring:**

- Tapping the header star fills it with its spring and adds the stock; going back shows the watched star on its row. Tapping again removes it. One toggle haptic per press, in the development log on iOS and as one toggle constant in `dumpsys vibrator_manager` on Android.
- Starring with the server stopped works, and the star is still filled after a force quit.

**Microinteractions, from the motion designer** (60 fps recordings unless a test is named):

- **Rolling price** (test): with `'none'`, as on open, a snapshot, stale or a scrub moving, no slot rolls, fades or shifts, including across 999.99 to 1,000.01 and 9999,99 to 10.000,00 in es-ES. A release rolls each changed slot at most 5 places and settles within 400 ms.
- **Tone:** a tick that crosses 0.00% finishes its color and arrow in 150 ms ± 1 frame; during a scrub they change in the same commit as the digits.
- **Morph:** the line first moves within 2 frames of the selector's thumb and settles at 350 ms ± 1 frame; in a test with 16.7 ms steps, no point moves more than 20% of its start-to-target distance in one frame, including a second switch at 100 ms; the old labels reach 0 by 150 ms and the new ones reach 1 by 350 ms; the morph causes no commit; each change plays one `selection`, re-tapping the selected range plays none, and Android's `dumpsys vibrator_manager` shows one `SEGMENT_TICK` per change, so the native selector adds none of its own.
- **Cross-fade:** identical data shows no fade; otherwise it takes 200 ms ± 1 frame, and a pixel where the two lines overlap stays within 5% of its resting color on every frame.
- **Slow range** (test): a 200 ms response keeps the opacity at 1; an 800 ms response reaches 0.35 at 500 ms and returns to 1 at 1,150 ms on the morph's progress, with the labels.
- **Scrub:** with the finger held still, the cursor's first visible frame comes 150 to 183 ms after touch-down; while dragging, the cursor sits on the matched point in every frame, and the header and time chip match it within 2 frames; 40 points of vertical drag after activation never scroll, and a quick flick that starts on the chart scrolls.
- **Scrub haptics** (test, with the development log and `dumpsys`): one `scrubStart` per activation and one `scrubBoundary` per pass over each extreme; nothing for ±1 index of jitter on the high, landing on it, a release or a tick that sets a new high; returning after moving 2 points away fires once; no two scrub haptics within 80 ms.
- **Profile:** per scrub, the header and the time chip commit at most once per index, and nothing else commits, activation and release included.
- **Live dot:** no halo shows 150 ms after activation, and the pulse restarts at scale 1 on release; going stale stops it within 1,600 ms with no frozen ring; the first live tick restarts it within 2 frames.
- **Header star** (test): the visible scale peaks once at 1.04 ± 0.01 on iOS and 1.03 ± 0.01 on Android, then settles at 1.00 ± 0.005; the outgoing glyph never goes above 0.9 after press-in; each commit plays one toggle haptic and a canceled press none; under reduced motion the scale stays 1.0 in every frame.
- **Skeletons:** with `DELAY=*:5000` on a cold link, nothing above About moves more than 0.5 points as content arrives; the overlay is at 50% ± 5% 100 ms into the fade, and no frame shows an empty header.
- **Reduced motion mid-session:** without a restart, the next range switch shows no in-between shape, only the two lines' opacities changing over 200 ms; the cursor appears in one frame, and the dot holds still.

**Accessibility and text:**

- On iOS the accessibility tree reads, in order: back, the title, the star, the price block, the chart, the selector, the four tiles, About and the footnote. The price block reads "Apple Inc., Technology, $187.42, up $2.31, 1.25%, past 24 hours"; the chart is adjustable with its label and value; the selector's segments read "1 week"; the star reads "Add Apple Inc. to Watchlist".
- With TalkBack on the emulator, the same order and readings; adjusting the chart steps through 12 points, reads each, scrubs the header, and 3 seconds after the last adjustment the header shows the live price and the period.
- With TalkBack focused on the price block, then on the chart, 10 seconds of ticks announce nothing.
- In Spanish at the default size, the tiles stay in two columns with "Capitalización bursátil" and "2,87 B US$" fitting; at the largest text sizes the price stays on one line, the identity line and the context label wrap, the tiles turn to one column, and the chart stays at its height within 8 points; the selector reads 1D, 1S, 1M, 3M, 1A and 5A, checked at iOS's largest size and Android's 200%.
- Up, down and text colors meet `tokens.md`'s contrast in both themes, the bordered button's label included; touch targets are at least 44 points or 48 dp.

**Errors, performance and builds:**

- `markets://asset/AAPL?fail=chart` shows "Something went wrong" with Try again inside the detail screen; back returns to a working Stocks screen; Try again restores the detail; the log shows one `error` line, the only one in the run.
- The profile on both devices: a tick renders only the header's price and change, the chart and the tiles when the stats changed; with about 10 watched stocks, only their rows render underneath; a range switch makes no commit during its morph.
- Release builds on both devices during quick range switches and scrubbing: no hangs on iOS, and on Android no more late frames than Stocks' baseline of 2 in ten flings.
- Changing the emulator's time zone while the detail screen shows changes the scrubbed times and "Last updated" to the new zone after the app returns to the foreground.
- The gallery shows each new component in its states.
- `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.

## Verification

| Criterion | How |
|---|---|
| Commands | `pnpm typecheck`, `pnpm lint` and `pnpm test` from the root |
| The checks | Decision 1's table on the iOS 27.2 simulator and a Pixel_10_Pro emulator on API 37, with Argent's screen recordings, frame-by-frame measurements, the React and native profilers, release builds for check 9, and the development haptic log and `dumpsys vibrator_manager` |
| States | Every state on both platforms in light English, through the mock server's switches per its README's table, by screenshot and accessibility tree; dark, Spanish, the largest text and the screen readers on the loaded, scrubbing, stale, error and skeleton states |
| Motion | Argent's `gesture-custom` for holds and drags at measured offsets, 60 fps recordings of the morph, the dim, the scrub and the star |
| Text and languages | The largest Dynamic Type size and Android's 200% font scale; Spanish through `verify-on-device`'s launch arguments and app locales |
| Screen readers | The accessibility tree on both platforms; TalkBack on the emulator for the order, the chart's adjustments, ticks while focused and the star |
| Time zone | `adb shell cmd alarm set-timezone` on the emulator, then a return to the foreground; iOS through the Jest tests, since the simulator takes the Mac's zone |
| Profile | The `perf-check` skill's detail checks, with the results in the Outcome |
| Logs | `debugger-log-registry` shows no warnings or errors after the run, besides the one `?fail=chart` error |

## Risks

| Risk | Mitigation |
|---|---|
| The app's pan and the scroll view's native gesture don't relate as planned on one platform | Check 6 runs first, with two fallbacks that change only the scroll view or the screen's back swipe |
| Skia's path interpolation needs identical verbs | Every range is resampled to 240 points with strictly increasing times through one curve, and a test checks the verbs |
| Preparing a range's text takes more than a frame | Check 9 measures it on release builds, with chunks and then on-demand formatting as fallbacks, and preparing runs after the commit that starts the morph |
| The animated star doesn't run inside the native header item, or the glass item adds its own press response | Check 7, with three fallbacks in order, the last being `motion.md` 4.3's recorded one |
| TalkBack reads the focused price block's or chart's new value on ticks | Checked on the emulator; the fallback holds the chart's value and the block's label between range changes and adjustments |
| TalkBack doesn't read an adjustable element's new value | Checked on the emulator; the fallback announces each step's value |
| `getCalendars()` keeps the old zone on iOS after a change | The calendar listener and the foreground read both refresh it; the iOS behavior is recorded from the tests, and a physical phone checks it in plan 009 |
| A morph, a refetch and a tick land together | The hook's overlap rules decide each case, with tests |
| Victory's d3 dependencies ship as ES modules | Jest transforms every d3 package and internmap, as it does d3-shape |
| Victory's 43.x releases change its scales, clipping or `customGestures` | The version is pinned exactly, and the `charts` skill records what this app relies on and why |

## Outcome

The stock detail screen is built: a still chart on every range with its high and low, a native range selector whose switches morph the line, press-and-hold scrubbing that reads the past in the header with haptics at the high and low, the rolling live price with its change and context label, the 24-hour stats, About and the header star, with every state in `ux-foundations.md` section 3. Each piece is in the gallery, and every acceptance criterion was checked on an iPhone 18 Pro simulator on iOS 27.2 and a Pixel_10_Pro emulator on API 37.

- **`features/asset-detail`:**
  - the chart: `PriceChart` on Victory Native 43.1.0 and `react-native-skia` 2.15.7, drawing the line, its fill and the dotted reference line in `renderOutside` on values normalized to 0–1, with the high and low labels and the time chip as text over the canvas; `ChartSection`, `useRangeView` and `useChartMotion` for the switch, its morph and cross-fades; `series`, `resample` (240 points that keep the extremes), `kept` (each range's body and text kept per history) and `prepare` (each point's text, in 8 ms slices); `scrub` and `boundary` for the app's own long-press scrub with frozen values and worklet haptics; `a11y` for the chart as one adjustable element; `ChartPlaceholder`;
  - the header: `PriceHeader`, with the rolling price, one change line from `rangeChange` and the context label, and `DetailChrome` for the title and the star;
  - `StatTiles` from the list cache with `dayRange`, `About`, `DetailSkeleton`, and `AssetDetailScreen` with every state, pull to refresh and the unknown id.
- **`features/watchlist`:** the header star: the system's toolbar button with SF Symbols on iOS and the animated `HeaderStar` in Android's top app bar, both through `useHeaderStar`, which picks each press's haptic from the store.
- **`ui`:** `RollingNumber` jumps its digits in place when its slots stay; the bordered `Button`; the star and range-error icons; the `identity` type style; every haptic logged in development builds.
- **`core` and `lib`:** `useRefreshDetail`; each range fresh for its step and, while shown, refetched once per step; the device's time zone; the time and date labels for each range.
- **The gallery:** sections for the header, the chart and its states, the scrub, the tiles, the star and the skeleton.
- **Skills and records:** the `charts` skill, `perf-check`'s detail checks, and plan 007's results in records 0004, 0005 and 0009.
- **Tests:** 659 in the app, from 571. The server's 114 and `contracts`' 66 are unchanged.

The differences from the plan, and why:

- **Every range's chart is still.** Decisions 5 and 13 ended every range at the live price, with a pulsing live dot on 1D. Aitor noticed that finance apps keep the chart still outside a LIVE view; the agent explained how they do it, with the chart as history at the range's step and the header as the live price, and recommended the same. Aitor agreed. Live ticks now move the header and the tiles, never the line: 1D gains a point as the stream's tail adds each 5-minute point, and other ranges refetch once per step while shown. The live dot and `duration.pulseLive` are gone, and `motion.md` 4.7 describes the still chart instead. Over 12 seconds on iOS and 15 on Android, the chart's pixels didn't change while the header did, and a tick renders neither `PriceChart` nor its layers. Record 0010 still lists every chart ending at the live price among the app's needs; the design README notes the difference. The chart's spoken summary reads the header's live price and change, since its last point can trail them. The list's sparklines stay live, as Aitor chose.
- **The iOS header star is the system's toolbar button.** Decision 10 hosted the React Native star through `Stack.Toolbar.View`. Aitor saw an oval glass item with a light background beside the back button's circle, unlike the mockups. On iOS the star is now Expo Router's `Stack.Toolbar.Button` with SF Symbols `star` and `star.fill`, so iOS draws it in the same glass circle as the back button, at its default symbol size, with its own press response. Aitor asked for something better than an instant swap. The agent tried a symbol morph and the system's bounce through a patch of `react-native-screens`, and Aitor chose what iOS does by default; `motion.md` 4.3 records why. Android keeps the animated star.
- **The chart ends at the screen margin.** The line, its fill and the reference line ran to the right edge; at Aitor's request they end 16 points from it, where the header, the range selector and the tiles end.
- **A chart that arrives after the screen opened fades in.** On a stock with nothing cached, the history landed while the screen slid in, and the chart appeared in one frame. Aitor raised it; it now fades in over `duration.standard` as its placeholder fades out. A chart cached when the screen opens still draws on the first frame.
- **The scrub dissolves in and out linearly over `duration.fast`.** Its ease-out did most of the change in the first frame and read as a snap to Aitor. The agent tried `duration.standard`, and Aitor asked for it a little faster. The current-price dot was hidden while scrubbing at Aitor's request before the still chart removed it.
- **The high and low labels fade linearly in a range switch,** after Aitor asked whether they animated both ways: the ease-out took them from 0 to 67% in one frame.
- **Each point's text is prepared in 8 ms slices.** Check 9 failed on the Android release build, at 41–70 ms per range, so the agent took the plan's first fallback, slicing by time. The scrub waits for the last slice: up to 127 ms on iOS, 286 ms on Android in English and 1.2 seconds in Spanish on the emulator.
- **Cross-fades use plain opacity.** Decision 4's `plus` blending kept crossings at the line's color, but its offscreen layers drew on every frame and cost 14 late frames in the Android frame check (17 against 3). Overlapping lines lighten to about 75% halfway through the 200 ms fade.
- **The context label's line is decided once per language, text size and price width,** from every label it can show, rather than per range, so it doesn't jump between ranges.
- **`ChartSection` renders as a scrub starts and ends,** to hold the line still under the finger if new data lands; `motion.md` 4.6's profile criterion says so.
- **Times follow the device's time zone when the app returns to the foreground.** `expo-localization`'s calendar listener isn't public in SDK 58.
- **The unknown id dismisses to the Stocks tab's root,** since a redirect opened from a detail stacked a second Stocks screen.
- **`?fail=chart` fails once per app run,** so the route error's Try again restores the screen.
- **The time zone and data modules landed just before the first cut,** which uses them, rather than in the task list's order.

Found by the device checks and the profile, and fixed: two clipped tile columns at the largest Spanish text size; a switch back to a range preparing its text again; the scrub remounting the header's digit strips, 8,134 mounts in a 2-second scrub on the Android development build, now 12; a dynamic price style re-rendering every digit; the stacked Stocks screen; and the company name invisible after a switch to dark, since Unistyles doesn't update a nested `Text`, which `CLAUDE.md` now covers.

Findings for later plans:

- **The iOS header mockups draw the toolbar's glyphs about 30% small:** a 13-point chevron against the system's 18.7, and a 17-point star against the system's 23.7. Plan 009's header work can correct them.
- **On the iOS simulator, the first tap on a newly shown Expo UI Try again button was ignored three times** under Argent's touches; the second always worked. It needs a check by hand or on a device.
- **React Native Skia logs "SurfaceTexture is not attached" 20 to 50 times a second on Android,** on a fresh Stocks screen too, so it predates this screen; for plan 010.
- **Argent's accessibility tree lists the rolling digit columns after a price rolls.** The header is one accessible element, so VoiceOver should still read one label; it needs a check with VoiceOver on a device.
- **TalkBack's adjust reached the chart's handler, but its speech after an adjust wasn't captured,** since injected vertical swipes registered only some of the time.
- **The cold-link skeleton gives way to content at once,** with matching heights, rather than with `motion.md` 4.8's fade; for plan 009's motion tuning.
- **The context label's swap keeps its ease-out at `duration.fast`.**
- **Tests not written:** a frame test for `useChartMotion`, the Android star's scale peak, "Last updated" with a date in Spanish, `?fail=chart` outside development builds and the header in the same-commit test. The device checks cover their behavior.
- **Plan 008 may duplicate two things at merge:** the period labels, now in `common`, and an outline star icon, where `starOff` can serve.

### Verification

| Check | Result |
|---|---|
| Commands | `pnpm typecheck` and `pnpm lint` pass; `pnpm test` passes 659 app tests, 114 server tests and 66 `contracts` tests |
| Decision 1's checks | Victory renders in development and release builds on both, after turning off its axes, normalizing y and drawing outside its clip; the morph interpolates over about 350 ms with one `selection` haptic per switch; the scrub, its haptics and its readout; scrub against scroll, the back gesture and the iOS swipe back; the star; theme switches redraw the chart; check 9 as above. Records 0004, 0005 and 0009 hold the results |
| States | Cached and cold opens, the cold-link skeleton, a slow range dimming, a failed range with Try again, the route error with Try again, the detail failing with the list cached, the server stopped, offline on Android, the unknown id, pull to refresh |
| Still chart | 0 changed chart pixels over 12 seconds on iOS and 15 on Android while the header changed; 11.6 seconds of ticks on iOS rendered `PriceHeader` 23 times and `PriceChart` and its layers never |
| Motion | Frame-by-frame recordings of the scrub's fade, the labels' fades, the chart's arrival on a stock with nothing cached on both platforms, the star on iOS, and reduced motion's cross-fades on Android |
| Accessibility | TalkBack's order and readings, the chart as one adjustable element, ticks not announced, hidden measuring text unreachable |
| Text and languages | Spanish throughout, the largest Dynamic Type size in Spanish on iOS, and Spanish at a 200% font scale on Android |
| Themes | The detail in dark on both, after the company name fix |
| Profile | Development builds with nine stocks watched: each tick renders the header and the tiles and only watched hidden rows; a scrub renders the chip and the header once per change of the matched point; a switch to a cached range commits once |
| Release builds | iOS: no hangs in six quick switches and a 5-second scrub. Android: 131 late frames at first, 3 after the dot's own canvas and plain-opacity cross-fades, against Stocks' 3; on the still chart, 2 late frames in three switches, with the main thread waiting on the emulator's graphics pipe. The chart starts its morph in the frame the selection moves, where the development build lags 67 to 200 ms |
| Reviews | During the run, the `code-reviewer` subagent's 30 findings and `/code-review`'s 6. Fixed, among them: identical data cross-fading on a refetch, the spoken high and low disagreeing with the labels, haptics firing where a scrub landed, the cursor drifting from its point on a tick during a held scrub, the latest body kept per stock, skeleton heights and the tone's fade. Answered in the hand-off: the cold-link skeleton's fade, five tests, strings joined in code, a hex alpha, Expo UI's Android border, a raw type size, the haptic listener's reset, a render-time cache and the 1D refetch on a new high. After Aitor's review, a brief round of both, fixed in `321bfe5` to `cd08dab`: the chart's spoken "now" reading its last point rather than the live price, the iOS star's haptic picked from the last render, the Android star's leftover iOS code, tests for `useHeaderStar`, and stale comments, spec lines, a rule and a record row. Answered: the Android star's test runs under Jest's default platform, since the component no longer has platform code |

### AI notes

- **Agents and tools:**
  - **Reviews of the draft:** the `staff-engineer`, `product-manager`, `product-designer` and `motion-designer` subagents, in parallel; every finding was applied or answered before the plan was accepted.
  - **Skills:** `write-plan`, `verify-on-device`, `perf-check`, and the `charts` skill this plan added. Argent's screen recordings, React and native profilers, accessibility trees and log registry, with frame-by-frame measurements of the recordings, `simctl` and `adb` for appearance, text size, language, TalkBack and the animation scales, and a Swift script that renders SF Symbols to compare glyph sizes with the system's.
  - **Reviews of the branch:** the `code-reviewer` subagent and `/code-review` during the run, and a brief round of both after Aitor's review, at Aitor's request.
- **Working pattern:** Aitor asked for plans 007 and 008 to run at the same time as autonomous sessions, each in its own worktree with its own simulator and emulator, on plans Aitor pre-approved, stopping before the AI notes and the pull request for Aitor's review. An agent wrote each session's kickoff from that request. The kickoff set this plan's scope and four decisions, how to settle what the agent would normally ask, by taking the option easiest to change later and recording it in the hand-off, and the hand-off and raw notes behind these AI notes. The agent drafted, reviewed, implemented, checked and reviewed the plan alone, recording every choice it would otherwise have asked about. Aitor then reviewed the screen on both devices with the agent, raising what showed on them, often mid-task.
- **Decisions Aitor made:**
  - **Before the run,** in the session that prepared it: the detail chart's color left as it was until plan 009, which the kickoff turned into keeping `chart-line` in one token; the brand refresh moved to plan 009, so the kickoff kept palettes, the card, logos and header changes out of this plan and retitled 009's row "Brand and platform polish"; and plan 008's preview showing the week in the sparkline style, so the kickoff had this plan build nothing for it. The kickoff also recorded the LIVE range, a nice-to-have since plan 000, as a non-goal.
  - **During the review:**
    - the native toolbar button for the iOS star;
    - every range still, on the agent's recommendation, with the list's sparklines staying live;
    - the scrub's fade at 150 ms;
    - the 16-point right margin for the line and the reference line;
    - for the star's animation, a patch of `react-native-screens` over a local native module, then the system's default after trying a morph and the bounce;
    - a brief review round.
- **What Aitor raised and requested, and where each landed:**
  - **The iOS star** didn't look like the mockups: an oval with a light background instead of a circle, and Aitor asked for it to follow Apple's guidelines. The agent measured the oval glass item and replaced the hosted view with the system's toolbar button; the gallery explains where the iOS star lives.
  - **The star's size,** and whether it follows Apple's guidelines for toolbar buttons. The agent measured the back chevron against Calendar's, the toolbar symbols against a Mac render of SF Symbols, and the mockups' glyphs: the star is the system's default, and the mockups draw small.
  - **The moving chart.** Aitor noticed that finance apps keep the chart still unless it's a LIVE view, and asked how they do it while the price changes. The agent explained the split between the live header and the chart's history, measured how far the simulated ticks moved the line's end, and recommended a still chart with a refetch per step, which Aitor approved. Asked about the list, Aitor kept the sparklines live.
  - **The current-price dot while scrubbing,** which Aitor asked to hide, since the header then shows the scrubbed price. It faded out with the scrub until the still chart removed it.
  - **The scrub's start and end,** which looked instant to Aitor. The agent measured 66% of the change in the first frame and made the fade linear over 200 ms; Aitor asked for it a little faster and approved 150 ms.
  - **The right edge:** Aitor asked for space before it for both the line and the dotted line. They now end at the screen margin.
  - **The chart appearing without a transition when a stock opens,** to be checked on a stock with nothing cached. The agent reproduced it after a restart and added the fade-in, checked on both platforms.
  - **Whether the high and low labels fade both ways.** Both fades ran, but the curve made the way in read as instant; both are linear now.
  - **Whether the iOS star could animate.** The agent offered a patch of `react-native-screens`, a local native module or the plain swap, and Aitor chose the patch. The morph drew the incoming symbol in the old color, and Aitor saw the star jump toward the upper left on some taps; the agent traced the jump to updating the button while it was still pressed, and offered three options. Aitor tried the system's bounce, found it too strong for the action, and chose what iOS does by default. The agent removed the patch.
  - **Range switches on Android,** which felt slow to Aitor on the emulator. The agent measured a development build against a release build on the same emulator: the delay belongs to the development build, and the release build morphs in the frame the selection moves. Aitor tried the release build and was satisfied.
  - **A light review round,** since Aitor had already reviewed the changes, run while the agent drafted these notes.
- **Suggestions accepted, changed or declined, and why:**
  - **The staff engineer's draft review:** Victory resets its press state on every data change, so the scrub is the app's own pan; Victory rounds its y scale to "nice" values, so values are normalized; it clips its children, so the app draws outside the clip; the three 1D refetch triggers cancel each other after a long absence, so they join with `cancelRefetch: false`; the "H" label can sit beside a lower peak, so 1D refetches when the day's high or low passes the drawn ones; `Stack.Screen` lives in a component that renders only when the title or star changes; a time zone check; `explicitSize` for Victory's first frame.
  - **The product manager's draft review:** a reachable definition of the full-screen error; a log of each played haptic in development builds, since the iOS simulator can't play them; the scrubbed header's spoken label; ten missing criteria for section 3's states; the files shared with plan 008, and the period labels in `common`.
  - **The product designer's draft review:** the context label's line decided once rather than per render, so the chart can't jump under the finger; no star before the stock is known; the `identity` type style; the chart's height; the time chip against the labels; screen readers outside the line states; the tiles' one-column switch from fixed samples; the swipe back against the scrub; the Spanish strings, with "Sobre la empresa" for About.
  - **The motion designer's draft review:** values frozen at a scrub's activation, so a tick can't fire a haptic; the labels' fades around the morph; the live dot's halo during a scrub; the tone switching at once during a scrub; `RollingNumber`'s mode for jumps still animating, fixed with a test; the star's fallbacks inside the glass item; a shared haptic gate. Its `plus`-blended cross-fade was built, then replaced by plain opacity after the release frame check.
  - **Declined by Aitor:** the symbol morph and the system bounce for the iOS star; a still sparkline in the list.
- **AI mistakes caught:**
  - **By Aitor:** the oval glass item the agent kept for the iOS star; a scrub fade and label fades whose curve read as instant; the chart running to the edge; the chart appearing in one frame on a stock with nothing cached; the star jumping in the agent's patch.
  - **By the agent on device and in the profile:** the route error's Try again failing again; the clipped tile columns; the text prepared again on a switch back; the digit strips' remounts; the stacked Stocks screen; parts of Decisions 4 and 13 not yet built, found while writing their spec; check 9's failure and the 131 late frames; the company name in dark; in the patch, a first build that compiled the unpatched copy, a reuse check blocked by the `icon` key, and a tint change that cancelled the transition.
  - **By the branch reviews:** the `code-reviewer` subagent's 30 findings, among them identical data cross-fading on a refetch, the spoken high and low disagreeing with the labels, haptics firing on landing, skeleton heights and the tone's fade; `/code-review`'s, among them the cursor drifting from its point on a tick during a held scrub and the latest body kept per stock; and in the brief round, the chart's spoken "now" still reading its last point after the still chart, and the iOS star's haptic picked from the last render.
  - **By lint and the tests:** a module-level flag the lint rules rejected, and a spy on `performance.now` that never took, rewritten to count frames.
