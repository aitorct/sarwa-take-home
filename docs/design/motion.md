# Motion and haptics

This document specifies every animation and haptic in the app: its purpose, its tokens, what moves with it, its haptic, its reduced-motion fallback and how it's tested. The `motion-designer` subagent drafted it from [plan 000, section 5](../../plans/000-approach.md#5-decision-motion-is-part-of-the-product), and [plan 002](../../plans/002-design-spec.md) records the decisions behind it. Plan 003 moves the tokens and the feedback map into `ui/motion`, feature plans take their microinteraction acceptance criteria from here, and plan 009 tunes the values by feel on physical devices.

The screens and states these moments belong to are defined in [`ux-foundations.md`](ux-foundations.md).

## 1. Principles

- **Purpose:** motion only explains change: what moved, what is live, where something went.
- **Speed:** animations run on the UI thread through Reanimated and Skia. Anything a finger drives uses a spring, so a new input interrupts it smoothly.
- **Platform feel:** iOS springs use the same two settings as SwiftUI, a duration and a damping ratio. Android springs use Material 3's stiffness and damping values. Screen transitions and Expo UI controls keep their own native motion.
- **Calm list, expressive detail:** rows update in place without animation, and the detail screen carries the movement.
- **Reduced motion:** every moment has a fallback, described in [section 5](#5-reduced-motion-and-haptics-settings).

## 2. Motion tokens

These live in `ui/motion`. Expo SDK 58 ships `react-native-reanimated` 4.7.1 ([Expo docs](https://docs.expo.dev/versions/v58.0.0/sdk/reanimated/)), so Reanimated 4's rules for `withSpring` apply ([docs](https://docs.swmansion.com/react-native-reanimated/docs/animations/withSpring/)):

- `duration` with `dampingRatio` can't be combined with `stiffness` and `damping`; when both are set, `duration` wins.
- `duration` is the perceived duration, and the full run takes 1.5 times longer.
- `mass` defaults to 4, so the Android springs set `mass: 1` to match Compose.

### Durations, delays and intervals

| Token | Value | Use |
|---|---|---|
| `duration.press` | 100 ms | The star shrinking on press-in |
| `duration.fast` | 150 ms | Label, glyph, tone and arrow swaps; the scrub cursor fading in and out; capsule content swaps |
| `duration.standard` | 200 ms | Skeleton to content cross-fade, the loading dim, reduced-motion cross-fades |
| `duration.morph` | 350 ms | The range morph |
| `duration.capsuleExit` | 200 ms | The capsule leaving |
| `duration.pulseLive` / `duration.pulseReconnect` | 1600 / 1200 ms | One loop of the live dot's halo and of the reconnecting dot |
| `duration.shimmer` | 1300 ms | One skeleton sweep |
| `delay.dimLoading` | 300 ms | Wait before dimming the old line while a range loads |
| `delay.scrubHold` | 150 ms | Hold before scrubbing starts |
| `delay.liveConfirm` | 1500 ms | How long "Live" shows |
| `delay.refreshNotice` | 3000 ms | How long "Couldn't refresh" shows |
| `delay.capsuleMinDwell` | 1000 ms | The shortest time a connection state stays in the capsule |
| `interval.hapticMin` | 80 ms | The shortest time between two scrub haptics |

### Curves

| Token | iOS | Android | Use |
|---|---|---|---|
| `easing.out` | `Easing.bezier(0.23, 1, 0.32, 1)` | `Easing.bezier(0.05, 0.7, 0.1, 1)`, Material's emphasized decelerate | Things entering; small swaps at `duration.fast` |
| `easing.move` | `Easing.bezier(0.77, 0, 0.175, 1)` | `Easing.bezier(0.2, 0, 0, 1)`, Material's standard curve | The range morph |
| `easing.fade` | `Easing.linear` | `Easing.linear` | Cross-fades and opacity changes over `duration.standard`: skeleton to content, the loading dim, the live dot turning gray, reduced-motion cross-fades. Opacity has no mass, and a linear fade reads as an even dissolve. |
| `easing.linear` | `Easing.linear` | `Easing.linear` | The shimmer and the halo |

No token uses an ease-in curve, because it delays the moment the user is watching.

### Springs

| Token | iOS | Android | Use |
|---|---|---|---|
| `spring.pop` | `{ duration: 350, dampingRatio: 0.55 }` | `{ stiffness: 1400, damping: 45, mass: 1 }`, a damping ratio of about 0.6 | The star filling, with a small overshoot |
| `spring.settle` | `{ duration: 300, dampingRatio: 1 }` | `{ stiffness: 1400, damping: 67, mass: 1 }`, Material's fast spatial spring | Unstarring, the cursor dot |
| `spring.digit` | `{ duration: 250, dampingRatio: 1, overshootClamping: true }` | `{ stiffness: 1400, damping: 75, mass: 1, overshootClamping: true }` | Rolling digits, which never overshoot |
| `spring.capsule` | `{ duration: 400, dampingRatio: 0.85 }` | `{ stiffness: 700, damping: 48, mass: 1 }`, Material's default spatial spring | The capsule entering, digit slots shifting |

Each Android damping value is 2 × ratio × √(stiffness × mass), which makes it equal to Compose's `spring(dampingRatio, stiffness)` ([Material motion tokens](https://raw.githubusercontent.com/material-components/material-components-android/master/docs/theming/Motion.md)). Material's springs feel stiffer than iOS's, and each platform's own controls set what users expect there, so the values differ per platform.

## 3. Feedback map

Each interaction pairs a motion token with a haptic under one semantic name, so features ask for "toggle feedback" rather than a raw spring and preset. Haptics come from `react-native-pulsar` 1.7.0, through `import { Presets } from 'react-native-pulsar'`, and every preset can be called inside a worklet ([Pulsar docs](https://docs.swmansion.com/pulsar/sdk/react-native/)).

| Name | Moment | Motion token | iOS preset | Android preset | Fired from |
|---|---|---|---|---|---|
| `swipeThreshold` | A row swipe crossing its threshold | `spring.pop` | `Presets.System.selection()` | `Presets.System.Android.clockTick()` | A worklet, when the threshold is crossed |
| `toggleOn` | Watch, from the header star, the menu or a swipe | `spring.pop` | `Presets.System.impactLight()` | `Presets.System.Android.toggleOn()` | The press handler |
| `toggleOff` | Unwatch or remove | `spring.settle` | `Presets.System.impactLight()` | `Presets.System.Android.toggleOff()` | The press handler |
| `selection` | Range switch | `duration.morph` | `Presets.System.selection()` | `Presets.System.Android.segmentTick()` | The native control's change event |
| `scrubStart` | Holding starts a scrub | `duration.fast` | `Presets.System.impactLight()` | `Presets.System.Android.gestureStart()` | A worklet, when the gesture starts |
| `scrubBoundary` | Crossing the range's high or low | none | `Presets.System.selection()` | `Presets.System.Android.clockTick()` | A worklet |
| `menuOpen` | The Android long-press menu | native | none, because the system context menu plays its own | `Presets.System.Android.longPress()` | The long-press handler |

`scrubStart` is an addition to plan 000's moments, kept or dropped by feel on device.

- **iOS:** Pulsar maps these presets to `UIImpactFeedbackGenerator` and `UISelectionFeedbackGenerator` ([Pulsar iOS docs](https://docs.swmansion.com/pulsar/sdk/ios/)).
- **Android uses only `Presets.System.Android.*`.** Those presets call `performHapticFeedback` on the window's root view ([source](https://raw.githubusercontent.com/software-mansion/pulsar/main/Android/Pulsar/src/main/java/com/swmansion/pulsar/presets/SystemViewBasedPresets.kt)), which respects the user's touch feedback setting and is Android's recommended way to play feedback ([Android docs](https://developer.android.com/develop/ui/views/haptics/haptic-feedback)). Pulsar's cross-platform presets play Pulsar's own pattern through the `Vibrator` API instead ([source](https://raw.githubusercontent.com/software-mansion/pulsar/main/Android/Pulsar/src/main/java/com/swmansion/pulsar/presets/CompatibilityPresets.kt)).
- **Android versions:** `toggleOn`, `toggleOff` and `segmentTick` need Android 14 (API 34), and `gestureStart` needs Android 11 (API 30). On older versions, or whenever the system call returns false, Pulsar plays its fallback pattern. `clockTick` and `longPress` have no version limit, which is why the boundary tick uses `clockTick`.
- **Rules for every haptic:**
  - it fires in the same frame as the visual change;
  - one user action fires one haptic;
  - ticks, snapshots and entrance animations never fire one;
  - if a native SwiftUI or Compose control already plays a haptic, the app doesn't add its own;
  - every haptic comes with a visual change that works on its own.
- **Latency:** `Settings.preloadPresets` preloads the scrub presets when a detail screen opens. Plan 003 confirms the names it accepts.

## 4. Moments

Each moment lists its trigger, purpose, motion, choreography, haptic, reduced-motion fallback and acceptance criteria.

### 4.1 Price updates in a row

1. **Trigger:** a live `quotes` frame changes the asset's displayed price string.
2. **Purpose:** keeps the list current while staying calm, with about one tick per second per stock.
3. **Motion:** none. The price and the change update in place, in the same frame. Tabular figures keep the digits from shifting.
4. **Choreography:**
   - **The sparkline** takes a new point at most every few seconds, without animation.
   - **Stale:** the price and change switch to the tertiary tone with a clock glyph.
5. **Haptic:** none.
6. **Reduced motion:** the same, since nothing moves.
7. **Acceptance criteria:**
   - A tick re-renders only the rows whose asset changed, with no animation.
   - A recycled row shows its own asset's price on its first frame.

**Considered:** a green or red tint behind the price on each tick. At about one tick per second per stock, a screen of rows would flash several times a second, against the calm list. Limiting it to one flash per row every few seconds would make it inconsistent: a tick would sometimes flash and sometimes not. So rows don't flash, and liveness shows through the changing numbers and the sparkline.

### 4.2 Rolling digits in the detail header

1. **Trigger:** a live tick changes the displayed price; releasing a scrub also rolls it back to the live price.
2. **Purpose:** shows which digits changed and in which direction.
3. **Motion:** each digit slot is clipped to one line height and holds a vertical strip of the digits 0 to 9, twice over. A changed digit moves its strip with `spring.digit`: up on an up tick and down on a down tick, wrapping around like an odometer. Once the roll settles, the strip jumps back to its first copy, out of sight. Line height is measured with `onLayout`, never hard-coded, because of Dynamic Type and font scaling.
4. **Choreography:**
   - **Layout** comes from the formatting module's `formatToParts` output. Plan 003 checks that Hermes supports it.
   - **Slots are keyed** by place value relative to the decimal separator, not by position in the string.
   - **When the digit count changes,** for example from 999.99 to 1,000.01, the new leading slot fades in over `duration.fast` while it rolls, and the existing slots shift by one digit width with `spring.capsule`.
   - **Separators and currency symbols** never roll; they fade in and out over `duration.fast`.
   - **Locale grouping:** Spain writes 9999,99 but 10.000,00, so one tick can add a digit and a separator together. A test covers it, along with the "US$" suffix.
   - **The change line** doesn't roll. Its sign, arrow and tone change together over `duration.fast`, and its digits update at once. 0.00% shows no sign and stays neutral.
   - **A tick mid-roll** retargets the strip from wherever it is, keeping its speed.
   - **No roll** when the screen opens, on a snapshot, while stale, or when the displayed string is unchanged.
5. **Haptic:** none.
6. **Reduced motion:** the strips jump to the new digit. Tabular numerals keep the price steady.
7. **Acceptance criteria:**
   - A pure `diffSlots(prevParts, nextParts)` function has tests for a digit count change, separators in en-US and es-ES, and equal strings.
   - Only the changed slots animate.
   - The digit glyphs are hidden from screen readers, and the container's label is the full formatted price. It isn't a live region.
   - The number stays left to right in right-to-left layouts.

**Considered:** swapping each glyph in and out. Set aside because every change would need a React render, and scrubbing needs updates on the UI thread.

### 4.3 Watching: the header star, the row swipe and the watched star

1. **Trigger:** the user taps the detail header's star, picks the long-press menu action, or swipes a row toward the trailing edge past the threshold.
2. **Purpose:** confirms the stock was added or removed, at the place the user acted.
3. **Motion:**
   - **Header star:** on press-in it scales to 0.9 over `duration.press`. When the toggle commits to watched, the filled glyph starts at scale 0.7 and opacity 0 and springs to 1 with `spring.pop`, peaking at about 1.04 to 1.08, while the outline fades out over `duration.fast`. Removing is quieter but still visible: the filled glyph shrinks to about 0.6 and fades out over about 220 ms while the outline settles in from 0.85 with `spring.settle`, with no overshoot.
   - **Row swipe:** the row follows the finger 1:1, revealing the accent action from the leading edge, until the action is fully shown at its width, about 88 points. That width is the threshold, and the swipe is capped there: beyond it the row resists, moving a quarter as far as the finger and never more than about 20 points further, so it never travels further than the action needs. At the threshold the action's star scales to 1.15 with `spring.pop` to show the release will commit. On release the row springs home with `spring.settle`, whichever side of the threshold it was on. It never passes its resting position, and the action only ever spans the revealed width from the leading edge, so no accent shows on the trailing side.
   - **Watched star in the row:** when a swipe or the menu adds the stock, the small star pops in after the symbol from scale 0 with `spring.pop` as the row settles. Removing shrinks it to 0 and fades it over about 200 ms as the row settles.
4. **Choreography:**
   - The store updates synchronously, so every mounted instance renders the new state at once. Only the place the user acted on animates; the others switch state immediately.
   - **Gestures:** the swipe activates only after about 12 points of horizontal movement with little vertical movement, so vertical scrolling always wins. A second finger or a scroll cancels it. Only one row is open at a time. In right-to-left layouts the swipe starts from the right.
   - **The action holds until it's hidden:** after a commit, the revealed action keeps its label and icon, such as "Watch" with the popped star, while the row springs home. It switches to the next action, such as "Unwatch", only once the row covers it, so the user never sees the opposite action on the way back. The row's own watched star changes at once.
   - **Recycling:** a recycled row resets its offset to 0 with no animation, so a reused row never shows another stock's swipe.
   - **In the Watchlist,** a committed swipe removes the row at once.
   - **The header star** is hosted through `Stack.Toolbar.View`. If plan 003's spike finds that animation doesn't run there, the header falls back to `Stack.Toolbar.Button` swapping `star` for `star.fill` with no animation.
5. **Haptic:** `swipeThreshold` each time the swipe crosses the threshold in either direction, then `toggleOn` or `toggleOff` at the commit. The header star and the menu fire only the toggle haptic.
6. **Reduced motion:** the row still follows the finger, because direct manipulation isn't decorative motion, but it returns with `duration.fast` and no overshoot. The stars cross-fade over `duration.fast`, with no scale.
7. **Acceptance criteria:**
   - One toggle haptic per commit, and one threshold haptic per crossing.
   - A swipe released before the threshold changes nothing.
   - After a commit, the revealed action keeps showing the action just taken until the row covers it.
   - Releasing never shows the action on the trailing side of the row.
   - The row never travels more than about 20 points past the action's width, however far the finger moves.
   - The header star's scale goes above 1.0 once and settles at 1.0; its touch target is at least 44 points on iOS and 48 dp on Android.
   - Vertical scrolling never opens a swipe, and a recycled row never shows another stock's offset.
   - Screen readers get "Add to Watchlist" or "Remove from Watchlist" as an action on every row, so the swipe is never the only way.

### 4.4 Range switch and morph

1. **Trigger:** the native selector commits a new range.
2. **Purpose:** shows the same stock seen over another period.
3. **Motion:** the selector keeps its own native motion. Victory Native's `animate` gets `{ type: 'timing', duration: duration.morph, easing: easing.move }` for the line and the area fill ([Victory Native docs](https://nearform.com/open-source/victory-native/docs/animated-paths/)), and the reference line moves with the same timing.
4. **Choreography:**
   - **Different point counts:** Skia can only morph paths with the same number of points, so every range is resampled to the same count. The resampler keeps the true high and low points, so the chart, its labels and the boundary haptic agree.
   - **The curve:** the line uses monotone cubic interpolation, so it's smooth and never overshoots the real high or low. Both shapes of a morph use the same curve, so the morph stays smooth throughout.
   - **Live ticks never trigger a morph.** Morphing is on only while a range switch is in flight, which meets the fourth check in the [charts record](../decisions/0004-charts.md): no whole-line wobble.
   - **A second switch before the first settles** starts from the shape currently drawn. If Victory restarts from the previous target instead, that piece becomes a custom interpolation on Victory's points, as the charts record's fallback describes.
   - **A late response** for a range the user has already left is ignored.
   - **The header's** change and context label cross-fade over `duration.fast`.
5. **Haptic:** `selection`, once per committed change, and none when the selected range is tapped again.
6. **Reduced motion:** the old and new lines cross-fade over `duration.standard` with `easing.fade`, as two paths in one canvas.
7. **Acceptance criteria:**
   - A cached range starts morphing in the frame after the tap.
   - Tapping quickly across all six ranges never shows a jump.
   - One haptic per switch.

### 4.5 The line while a range loads

1. **Trigger:** the selected range isn't cached, and its data hasn't arrived after `delay.dimLoading`.
2. **Purpose:** shows that the request is in progress without clearing the chart.
3. **Motion:** the line and fill dim to 0.35 opacity over `duration.standard`, with `easing.fade`.
4. **Choreography:**
   - **Data before 300 ms:** no dim; the line morphs directly.
   - **Data after the dim:** the line morphs and returns to full opacity over the same `duration.morph`, as one movement.
   - **The header's change line** dims too.
   - **Waiting for the connection:** the dimmed line cross-fades to the chart's skeleton over `duration.standard` with `easing.fade`, so no other range's line stands in for this one. Once the connection is back, the range fades in on its own, the same way.
   - **An error while connected:** the line stays dimmed and the chart shows its message with Retry.
   - **Scrubbing** is disabled while the line is dimmed.
5. **Haptic:** none.
6. **Reduced motion:** the dim stays, because it's an opacity change, and the return to full opacity is a cross-fade with `easing.fade`.
7. **Acceptance criterion:** with the server's latency flag at 0 ms the line never dims; at 800 ms it dims, then morphs and brightens in one movement.

### 4.6 Scrubbing

1. **Trigger:** holding on the chart for `delay.scrubHold`, through Victory Native's `chartPressConfig.pan.activateAfterLongPress` ([chart gestures](https://nearform.com/open-source/victory-native/docs/cartesian/chart-gestures)).
2. **Purpose:** lets the user read the past directly.
3. **Motion:**
   - **Entry:** the cursor line and dot fade in over `duration.fast`. The cursor follows the finger 1:1, snapped to the nearest point, with no smoothing. On 1D, the live dot's pulse pauses.
   - **The line shows where the reader is:** up to the cursor, the line and its fill stay in the accent; after it, the line dims to about 30% and the fill drops. The split moves with the cursor every frame, and it cross-fades in and out with the cursor.
   - **The cursor** is a 1-point line in the tertiary tone that fades out toward the baseline, starting just below the time chip. The dot is the accent with a ring in the card's color and a soft halo.
   - **The time chip** is a small capsule on the elevated surface, centered on the cursor and clamped so it never leaves the chart's edges.
   - **Exit:** on lift or cancel, the cursor fades out over `duration.fast`, the price rolls back to the live price with `spring.digit`, and the change line and context label cross-fade back.
4. **Choreography:**
   - **Scrolling** locks while scrubbing. Plan 007 checks how the current Victory Native release handles the gesture's offsets, which were reported wired to the wrong axis in 41.20.2 ([source](https://cdn.jsdelivr.net/npm/victory-native@41.20.2/src/cartesian/CartesianChart.tsx)).
   - **The header** jumps to the scrubbed point's price and change, with no roll, and the context label shows the point's time. The label on the chart shows only the time.
   - **Header updates** come from shared values on the UI thread, at most once per change of the matched point, and never as one React render per frame.
   - **Live ticks** during a scrub update the store, not the header.
   - **Crossing the high or low** means the matched point reaches or passes the index of the range's high or low:
     - with tied values, the first occurrence counts;
     - the point where the finger lands doesn't fire;
     - firing again needs the cursor to move at least 2 points away first;
     - a flat series never fires;
     - crossing both in one frame fires once.
   - **Haptic rate:** at most one scrub haptic per `interval.hapticMin`.
5. **Haptic:** `scrubStart`, if kept, and `scrubBoundary`, both from worklets. Release is silent.
6. **Reduced motion:** the cursor appears and disappears at once, and the header returns at once. Tracking the finger doesn't change, because direct manipulation isn't decorative motion.
7. **Acceptance criteria:**
   - A pure `boundaryCrossed(prevIndex, nextIndex, highIndex, lowIndex, armed)` function has tests for jumps, ties, flat series and the 2-point re-arm.
   - The React profiler shows no React renders during a scrub.
   - With a screen reader, each adjustment of the chart moves the cursor without animation and announces the time, price, change and, where it applies, "High" or "Low", with no haptic. When focus leaves the chart, the header returns to live.

### 4.7 Live dot on 1D

1. **Trigger:** 1D is shown and the stream is live.
2. **Purpose:** marks "now" and shows that the line is still moving.
3. **Motion:** a halo grows from 1 to 2.5 times the dot's size while fading from 0.35 to 0, over `duration.pulseLive`, linear and repeating. Skia draws it from shared values.
4. **Choreography:** the pulse keeps its own rhythm, independent of ticks, so it stays calm. It pauses during a scrub. **When stale,** the dot turns gray over `duration.standard` with `easing.fade`, and the halo finishes its fade and stops.
5. **Haptic:** none.
6. **Reduced motion:** a static dot that turns gray at once when stale.
7. **Acceptance criterion:** the pulse stops within one loop of going stale and starts again on the first live tick.

### 4.8 Skeletons and the cross-fade into content

1. **Trigger:** data isn't on hand when a screen first renders.
2. **Purpose:** avoids layout jumps while loading.
3. **Motion:** one shared clock per screen sweeps a gradient band from start to end over `duration.shimmer`, linear, flipping direction in right-to-left layouts.
   - **Into content:** the content mounts underneath at full opacity and is never faded. The skeleton sits on top as an opaque layer, its own surface behind the blocks, covering exactly the content's frame, with `pointerEvents="none"` and hidden from screen readers once the fade starts. It fades from 1 to 0 over `duration.standard` with `easing.fade`, then unmounts. Because the top layer is opaque, this is a true cross-fade, and the list, its recycled cells and live ticks never carry opacity.
   - **During the fade** the shimmer holds its frame, so only opacity changes. On Android the overlay sets `needsOffscreenAlphaCompositing` and `renderToHardwareTextureAndroid` for those 200 ms, so the blocks and their surface fade as one layer.
   - **The chart** fades its skeleton line and the real line with complementary linear opacities, in one Skia canvas.
   - **Alignment:** the overlay sits in the rows' coordinate space, including the iOS large-title inset. Plan 006 settles how.
4. **Choreography:** the skeleton blocks match the final layout, so nothing moves when content arrives. Rows don't stagger in. The fade starts on the first frame the content has laid out underneath, not when the request resolves, so it never fades onto an empty card. Cached data shows with no skeleton. While the connection is down nothing is loading, so the skeleton holds still and the status capsule explains why; the shimmer resumes when a request is in flight again.
5. **Haptic:** none.
6. **Reduced motion:** static blocks. The cross-fade stays, with `ReduceMotion.Never`.
7. **Acceptance criteria:** a run with the server delayed shows no layout jump. The fade starts on the first frame with content laid out beneath it, and no frame shows an empty card. The skeleton is at 50% ± 5% opacity 100 ms into the fade. A tap during the fade reaches the row.

### 4.9 Status capsule

1. **Trigger:** the connection state changes, or a pull to refresh fails while data stays on screen.
2. **Purpose:** says what's wrong with the prices, in one place, and that the app is already handling it.
3. **Motion:**
   - **Entering:** the capsule rises 16 points with `spring.capsule` as its content fades in over `duration.fast`.
   - **On iOS,** the opacity of the `GlassView` itself never animates, because glass doesn't render at low opacity. Its `glassEffectStyle` animates from `'none'` to `'regular'`, or a wrapper view fades while the style changes, as Expo documents for iOS 26.1 and later ([Expo glass effect](https://docs.expo.dev/versions/v58.0.0/sdk/glass-effect/)).
   - **On Android,** the snackbar rises the same way, with `easing.out`.
   - **Leaving:** down and out over `duration.capsuleExit`.
   - **Content swaps** cross-fade over `duration.fast`, while the capsule's width follows with a layout transition. The capsule sits outside the layout flow.
   - **The reconnecting dot** is gray and pulses its opacity from 1 to 0.35 and back over `duration.pulseReconnect`.
   - **The mark swaps with the content:** the gray dot, the Wi-Fi-slash glyph and the accent dot for "Live" cross-fade with the text over `duration.fast`. None of them is red or green.
4. **Choreography:**

   | From | To | Behavior |
   |---|---|---|
   | Hidden | Any message | Enters |
   | One connection state | Another | Content swaps, once the current one has shown for `delay.capsuleMinDwell` |
   | A problem | "Live" | Content swaps, holds for `delay.liveConfirm`, then leaves. A new drop cancels the exit. |
   | Hidden or a connection state | "Couldn't refresh" | The notice takes the capsule for `delay.refreshNotice`, then the connection state returns if it still applies. The stale marks on prices cover the gap. |
   | Any message | Hidden | Leaves, then the list's bottom padding shrinks |

   - **Bottom padding** grows when the capsule starts entering and shrinks after it finishes leaving, so it never covers a row.
   - **Navigation** doesn't make it re-enter, because it's rendered once at app level.
   - **A full-screen state** hides it.
5. **Haptic:** none.
6. **Reduced motion:** the capsule fades over `duration.standard` with `easing.fade`, with no movement, the dot is static, and content still cross-fades.
7. **Acceptance criteria:**
   - A pure state machine for the capsule has tests for every row of the table above.
   - Stopping and restarting the server shows "Reconnecting…", then "Live", then the capsule leaves, with no user action.
   - Drops shorter than the stream's grace period show nothing.

### 4.10 Long-press

- **iOS:** the system context menu provides the motion and the haptic. The compact preview's price updates in place, as in 4.1, and its 1D chart is static.
- **Android:** `menuOpen` fires when the menu opens, with the native ripple.
- **Reduced motion:** the system handles it on both platforms.

### 4.11 Optional: Watchlist rows animating in and out

A nice-to-have from [plan 000, section 12.3](../../plans/000-approach.md#123-nice-to-haves): rows enter and leave through Legend List's Reanimated layout support, with an instant change under reduced motion.

## 5. Reduced motion and haptics settings

- **Where users set it:**
  - iOS: Settings › Accessibility › Motion › Reduce Motion. With Prefer Cross-Fade Transitions also on, system transitions cross-fade.
  - Android: Settings › Accessibility › Remove animations. React Native's event also fires when the transition animation scale is off ([React Native docs](https://reactnative.dev/docs/accessibilityinfo)).
- **App wiring:**
  - `useMotionPreference()` in `ui/motion` takes its first value from Reanimated's synchronous `useReducedMotion()`, which only reports the setting at launch ([docs](https://docs.swmansion.com/react-native-reanimated/docs/device/useReducedMotion/)).
  - It stays current through `AccessibilityInfo.addEventListener('reduceMotionChanged')`, and mirrors the value into a shared value so worklets can read it.
  - Every token helper passes `reduceMotion` explicitly: `ReduceMotion.Never` for the fallback fades, and the fallback configuration otherwise. Nothing relies on the default `ReduceMotion.System`, which jumps straight to the end value and skips steps inside `withSequence` ([docs](https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/)).
  - The app-wide `ReducedMotionConfig` isn't used.
- **Fallbacks:** listed in point 6 of each moment. Native controls and screen transitions follow the system on their own.
- **Haptics under reduced motion:** unchanged. Reduce Motion is about visual motion, and each platform has its own switch for haptics.
- **Haptics switched off:**
  - iOS plays feedback only while the system Haptics setting is on, and Apple advises letting the system decide rather than checking the setting ([HIG: Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)).
  - Android's `performHapticFeedback` respects the touch feedback setting.
  - The app has no setting of its own, because the system switches already make haptics optional. `Settings.enableHaptics` is where one would plug in.

## 6. Tuned by feel on a physical device

A checklist for plan 009, on a release build, on a ProMotion iPhone and on a mid-range and a high-end Android phone:

- [ ] The swipe: the action's width as its threshold, how the resistance past it feels, its activation distance against vertical scrolling, and the threshold haptic.
- [ ] The overshoot of `spring.pop` on each platform, and whether the springs feel native next to the system controls.
- [ ] Rolling digits during fast ticks, at the largest text sizes, and in es-ES.
- [ ] Whether `duration.morph` feels instant, rapid range switching, and the 300 ms dim with 800 ms of latency.
- [ ] `delay.scrubHold` against scrolling, how closely the cursor follows the finger, and the haptic timing at the high and low.
- [ ] Whether `scrubStart` helps or nags.
- [ ] Each preset's feel. On Android 14 and later compared with older versions: whether Pulsar's fallback pattern is acceptable, and whether it stays silent with touch feedback off. If not, those names move to presets with no version limit.
- [ ] Silence with System Haptics off on iOS.
- [ ] First-play latency with and without preloading, and that Pulsar's audio stand-in is off in release builds.
- [ ] The cadence of both pulses, and the gray when stale.
- [ ] The capsule: the glass entering next to the tab bar, the snackbar's feel on Android, the minimum dwell, how long "Live" shows, and any jump when the padding shrinks at the end of a list.
- [ ] The animated star inside the detail header on both platforms.
- [ ] The shimmer's speed, and flashes when loading is fast.
- [ ] The skeleton fade on a fast load, on a 120 Hz iPhone and a mid-range Android. If it still reads as a cut, raise it to 250 ms and keep the curve.
- [ ] Reduced motion switched on in the middle of a session, on both platforms.
- [ ] No double haptic from the native range selector.
- [ ] 120 Hz unlocked on iOS through `CADisableMinimumFrameDurationOnPhone`.

## 7. Showing motion in the design system

Static screens can't show motion, so the Design System artifact's motion page combines live demos and timing diagrams.

- **Live demos in HTML, CSS and JavaScript,** each with a reduced-motion switch that also follows `prefers-reduced-motion`:
  - rolling digits, with an en-US and es-ES switch and a digit count change;
  - the header star's pop, and a row swipe with its threshold;
  - the range morph, on paths with equal point counts;
  - the live dot's pulse;
  - the skeleton shimmer and its cross-fade;
  - the capsule stepping through its states.
- **Timing diagrams** show what a demo can't show accurately:
  - the scrub's entry, crossings and exit, with haptic markers;
  - the loading dim's timeline;
  - the capsule's state machine and dwell times.
- **Haptics** appear only as markers, because a browser's vibration doesn't represent how either phone feels.
