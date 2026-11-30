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
| `duration.press` | 100 ms | The star's press-in: shrinking, or dimming under reduced motion; in the Biggest moves card's fade-through variant, the outgoing stock fading out |
| `duration.fast` | 150 ms | Label, glyph, tone and arrow swaps; star fades; a scrub's start and end; capsule content swaps; a removed Watchlist row's action content fading, and the wait before its slot closes; a logo dissolving in over its empty circle (4.12) |
| `duration.standard` | 200 ms | Skeleton to content cross-fade, the splash screen's exit, the loading dim, a committed Watchlist row sliding out and its slot closing, the empty Watchlist fading in, the capsule leaving, a Biggest moves tile changing stock, reduced-motion cross-fades |
| `duration.morph` | 350 ms | The range morph |
| `duration.pulseReconnect` | 1200 ms | One loop of the connecting and reconnecting dot |
| `duration.shimmer` | 1300 ms | One skeleton sweep |
| `delay.dimLoading` | 300 ms | Wait before a slow load shows: dimming the old line, switching the header to the new period, and starting the shimmer |
| `delay.starPop` | 120 ms | Wait before the row's watched star pops in or out, so it lands as the row settles |
| `delay.scrubHold` | 150 ms | Hold before scrubbing starts |
| `delay.liveConfirm` | 1500 ms | How long "Live" shows |
| `delay.refreshNotice` | 3000 ms | How long "Couldn't refresh" shows |
| `delay.capsuleMinDwell` | 1000 ms | The shortest time a connection state stays in the capsule |
| `delay.leaderHold` | 5000 ms | How long a stock keeps a Biggest moves tile before another can take it |
| `interval.hapticMin` | 80 ms | The shortest time between two scrub haptics |

### Curves

Curves use Reanimated's `Easing` functions, passed to `withTiming` ([docs](https://docs.swmansion.com/react-native-reanimated/docs/animations/withTiming/)).

| Token | iOS | Android | Use |
|---|---|---|---|
| `easing.out` | `Easing.bezier(0.23, 1, 0.32, 1)` | `Easing.bezier(0.05, 0.7, 0.1, 1)`, Material's emphasized decelerate | Things entering and leaving; small swaps at `duration.fast` |
| `easing.move` | `Easing.bezier(0.2, 0, 0, 1)` | `Easing.bezier(0.2, 0, 0, 1)`, Material's standard curve | The range morph, the capsule leaving, and a removed Watchlist row's slot closing. One curve on both platforms, close to a critically damped spring: 10% of the way at 30 ms, 50% at 70 ms and 90% at 186 ms. The line starts with the native selector's thumb, and a quick second tap never stalls it. |
| `easing.fade` | `Easing.linear` | `Easing.linear` | Cross-fades and opacity changes over `duration.standard`: skeleton to content, the loading dim, the chart's line turning gray, reduced-motion cross-fades. A scrub's start and end, and the chart labels' fades in a range switch, use it over `duration.fast`. Opacity has no mass, and a linear fade reads as an even dissolve. |
| `easing.pulse` | `Easing.bezier(0.37, 0, 0.63, 1)` | `Easing.bezier(0.37, 0, 0.63, 1)` | The connecting and reconnecting dot's pulse |
| `easing.linear` | `Easing.linear` | `Easing.linear` | The shimmer |

No token uses an ease-in curve, because it delays the moment the user is watching. The pulse eases both ways because it loops, so there's no moment to delay.

### Springs

| Token | iOS | Android | Use |
|---|---|---|---|
| `spring.pop` | `{ duration: 350, dampingRatio: 0.55 }` | `{ stiffness: 800, damping: 34, mass: 1 }`, Material 3 Expressive's fast spatial spring, a damping ratio of 0.6 | The stars' scale, with a small overshoot |
| `spring.settle` | `{ duration: 300, dampingRatio: 1 }` | `{ stiffness: 1400, damping: 67, mass: 1 }`, Material's fast spatial spring | Unstarring; a canceled press returning to 1 |
| `spring.swipeReturn` | `{ duration: 300, dampingRatio: 1, overshootClamping: true }` | `{ stiffness: 1400, damping: 67, mass: 1, overshootClamping: true }` | A swiped row returning home, which never passes its resting position |
| `spring.digit` | `{ duration: 250, dampingRatio: 1, overshootClamping: true }` | `{ stiffness: 1400, damping: 75, mass: 1, overshootClamping: true }` | Rolling digits, and the slots shifting when the digit count changes, which never overshoot |
| `spring.capsule` | `{ duration: 400, dampingRatio: 0.85 }` | `{ stiffness: 700, damping: 48, mass: 1 }`, Material's default spatial spring | The capsule entering |

Each Android damping value is 2 × ratio × √(stiffness × mass), which makes it equal to Compose's `spring(dampingRatio, stiffness)` ([Material motion tokens](https://raw.githubusercontent.com/material-components/material-components-android/master/docs/theming/Motion.md)). Material's springs feel stiffer than iOS's, and each platform's own controls set what users expect there, so the values differ per platform.

## 3. Feedback map

Each interaction pairs a motion token with a haptic under one semantic name, so features ask for "toggle feedback" rather than a raw spring and preset. Haptics come from `react-native-pulsar` 1.7.0, through `import { Presets } from 'react-native-pulsar'`, and every preset can be called inside a worklet ([Pulsar docs](https://docs.swmansion.com/pulsar/sdk/react-native/)).

| Name | Moment | Motion token | iOS preset | Android preset | Fired from |
|---|---|---|---|---|---|
| `swipeThreshold` | A row swipe arming or disarming at its threshold | None | `Presets.System.selection()` | `Presets.System.Android.clockTick()` | A worklet, when the swipe arms or disarms |
| `toggleOn` | Watch, from the header star, the menu or a swipe | `spring.pop` | `Presets.System.impactLight()` | `Presets.System.Android.toggleOn()` | The press handler |
| `toggleOff` | Unwatch or remove | `spring.settle` | `Presets.System.impactLight()` | `Presets.System.Android.toggleOff()` | The press handler |
| `selection` | Range switch | `duration.morph` | `Presets.System.selection()` | `Presets.System.Android.segmentTick()` | The native control's change event |
| `scrubStart` | Holding starts a scrub | `duration.fast` | `Presets.System.impactLight()` | `Presets.System.Android.gestureStart()` | A worklet, when the gesture starts |
| `scrubBoundary` | Crossing the range's high or low | none | `Presets.System.selection()` | `Presets.System.Android.clockTick()` | A worklet |
| `menuOpen` | The Android long-press menu | native | none, because the system context menu plays its own | `Presets.System.Android.longPress()` | The long-press handler |

`scrubStart` is an addition to plan 000's moments, kept or dropped by feel on device.

- **iOS:** Pulsar maps these presets to `UIImpactFeedbackGenerator` and `UISelectionFeedbackGenerator` ([Pulsar iOS docs](https://docs.swmansion.com/pulsar/sdk/ios/)).
- **Android uses only `Presets.System.Android.*`.** Those presets call `performHapticFeedback` on the window's root view ([source](https://raw.githubusercontent.com/software-mansion/pulsar/main/Android/Pulsar/src/main/java/com/swmansion/pulsar/presets/SystemViewBasedPresets.kt)), Android's recommended way to play feedback ([Android docs](https://developer.android.com/develop/ui/views/haptics/haptic-feedback)). On Android 13 and later it respects the touch feedback setting. On Android 12 and earlier the call returns false while touch feedback is off ([Android 12 source](https://raw.githubusercontent.com/aosp-mirror/platform_frameworks_base/android12-release/services/core/java/com/android/server/policy/PhoneWindowManager.java)), and Pulsar then plays its fallback through `Vibrator`, which ignores that setting ([source](https://raw.githubusercontent.com/software-mansion/pulsar/v1.7.0/Android/Pulsar/src/main/java/com/swmansion/pulsar/presets/Player.kt)). Pulsar's cross-platform presets play Pulsar's own pattern through the `Vibrator` API instead ([source](https://raw.githubusercontent.com/software-mansion/pulsar/main/Android/Pulsar/src/main/java/com/swmansion/pulsar/presets/CompatibilityPresets.kt)).
- **Android plays only the system call.** At startup on Android, the app turns off Pulsar's own engine with `Settings.enableHaptics(false)`. The fallback then never plays, while the system presets keep playing through `performHapticFeedback` ([source](https://raw.githubusercontent.com/software-mansion/pulsar/v1.7.0/Android/Pulsar/src/main/java/com/swmansion/pulsar/haptics/HapticEngineWrapper.kt)), so every Android haptic respects the touch feedback setting on every version: where the system declines to play, nothing plays. Pulsar's cross-platform presets go silent with the engine off, and the feedback map never uses them.
- **Android versions:** `toggleOn`, `toggleOff` and `segmentTick` need Android 14 (API 34), and `gestureStart` needs Android 11 (API 30). On older versions those presets only reach Pulsar's fallback. Below Android 14 the feedback map therefore plays the presets that AndroidX's `HapticFeedbackConstantsCompat` falls back to ([reference](https://developer.android.com/reference/kotlin/androidx/core/view/HapticFeedbackConstantsCompat)): `contextClick` for `toggleOn` and `selection`, and `clockTick` for `toggleOff`. Below Android 11, `scrubStart` plays `virtualKey`. `clockTick`, `contextClick`, `virtualKey` and `longPress` have no version limit, which is also why the boundary tick uses `clockTick`. [Plan 003, Decision 3](../../plans/003-foundation.md#3-android-haptics-follow-androidxs-fallbacks-and-only-the-system-call) records the choice.
- **Rules for every haptic:**
  - it fires in the same frame as the visual change;
  - one haptic per state change, so a swipe plays one as it arms and one as it commits;
  - ticks, snapshots and entrance animations never fire one;
  - if a native SwiftUI or Compose control already plays a haptic, the app doesn't add its own;
  - every haptic comes with a visual change that works on its own.
- **Android's app bar plays none:** it collapses and settles as part of scrolling, which has no haptic (4.14).
- **Logos play none:** a logo arriving isn't the user's doing (4.12).
- **Latency:** the app preloads every preset in the feedback map once at startup with `Settings.preloadPresets`, by its native name, such as `'SystemSelection'` or `'SystemClockTick'` ([source](https://unpkg.com/react-native-pulsar@1.7.0/src/Presets.ts)). Preloading also turns on Pulsar's cache; without it, each play builds a new preset, and on iOS a new feedback generator.

## 4. Moments

Each moment lists its trigger, purpose, motion, choreography, haptic, reduced-motion fallback and acceptance criteria.

### 4.1 Price updates in a row

1. **Trigger:** a live `quotes` frame changes the asset's displayed price string.
2. **Purpose:** keeps the list current while staying calm, with about one tick per second per stock.
3. **Motion:** none. The price and the change update in place, in the same frame. Tabular figures keep the digits from shifting.
4. **Choreography:**
   - **The sparkline** takes a new point at most every few seconds, without animation, and its last point is always the current price. After more than 5 minutes away, it refetches and cross-fades, as the chart does in 4.4.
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
   - **Layout** comes from the formatting module's parts. Hermes doesn't define `NumberFormat.prototype.formatToParts` on iOS, and its iOS formatter ignores `notation: 'compact'` and `signDisplay` ([Hermes source](https://raw.githubusercontent.com/facebook/hermes/hermes-v260318099.0.5/lib/VM/JSLib/Intl.cpp), [Hermes Intl docs](https://github.com/facebook/hermes/blob/main/doc/IntlAPIs.md)). The module therefore takes parts, compact values and signs from FormatJS's `@formatjs/intl-numberformat` polyfill on both platforms, which also keeps iOS and Android output identical. Jest loads the same polyfill, and plan 003 compared the output on both platforms in en-US and es-ES, as [record 0009](../decisions/0009-number-formatting.md) records.
   - **Slots are keyed** by place value relative to the decimal separator, not by position in the string.
   - **When the digit count changes,** for example from 999.99 to 1,000.01, the new leading slot fades in over `duration.fast` while it rolls, and the existing slots shift by one digit width with `spring.digit`, so the number lands in one beat.
   - **Releasing a scrub:** the direction rule applies to live ticks only. On release, each changed slot rolls the shortest way, at most 5 places, with `spring.digit`, so a precise gesture doesn't end in a spin through every digit.
   - **Separators and currency symbols** never roll; they fade in and out over `duration.fast`.
   - **Locale grouping:** Spain writes 9999,99 but 10.000,00, so one tick can add a digit and a separator together. A test covers it, along with the "US$" suffix.
   - **The change line** doesn't roll. Its sign, arrow and tone change together over `duration.fast`, and its digits update at once. 0.00% shows no sign and stays neutral.
   - **A tick mid-roll** retargets the strip from wherever it is, keeping its speed.
   - **No roll** when the screen opens, on a snapshot, while stale, or when the displayed string is unchanged.
5. **Haptic:** none.
6. **Reduced motion:** the strips jump to the new digit. Tabular numerals keep the price steady.
7. **Acceptance criteria:**
   - A pure `diffSlots(prevParts, nextParts, mode)` function has tests for a digit count change, separators in en-US and es-ES, equal strings, and a scrub release, where each slot takes the shortest way.
   - Only the changed slots animate.
   - The digit glyphs are hidden from screen readers, and the container's label is the full formatted price. It isn't a live region.
   - The number stays left to right in right-to-left layouts.

**Considered:** swapping each glyph in and out. Set aside because every change would mount and unmount glyphs through React, while the strips move on the UI thread.

### 4.3 Watching: the header star, the row swipe and the watched star

1. **Trigger:** the user taps the detail header's star, picks the long-press menu action, or swipes a row toward the trailing edge past the threshold.
2. **Purpose:** confirms the stock was added or removed, at the place the user acted.
3. **Motion:**
   - **Header star, on iOS:** a standard bar button item with the SF Symbols `star` and `star.fill`, so it sits in the same glass circle as the back button and takes the system's own press response; the symbol swaps when the toggle commits, with no app animation, as iOS does for any toolbar button. A symbol morph or the system's bounce was tried in plan 007: both need a patched react-native-screens, the morph draws the new symbol in the old color, and the bounce grows the star to 124% for half a second, far stronger than the action.
   - **Header star, on Android:** on press-in it scales to 0.9 over `duration.press`, and a canceled press returns to 1 with `spring.settle`. When the toggle commits to watched, the filled glyph starts at scale 0.7 and springs to 1 with `spring.pop`, peaking at about 1.03. Its opacity goes from 0 to 1 over `duration.fast` with `easing.out`, because an opacity on an underdamped spring would overshoot and be clipped. The outline fades out over `duration.fast`. Removing is quieter but still visible: the filled glyph shrinks to 0.6 and fades out over `duration.fast` with `easing.out`, while the outline settles in from 0.85 with `spring.settle`, with no overshoot.
   - **Row swipe:** once the swipe activates, the row follows the finger 1:1 from that point, so it doesn't jump by the activation distance: its offset is the finger's travel minus about 12 points, and never below 0. It reveals the accent action from the leading edge until the action is fully shown at its width, about 88 points. That width is the threshold, and the swipe is capped there: for a finger d points past it, the row moves 20 × (1 − e^(−d/80)) points further. That starts at a quarter of the finger's travel and approaches 20 points without reaching them, so the row slows down instead of stopping dead, and it never travels further than the action needs. The action's icon and label stay centered in the revealed width and show only once they fit, so neither is ever cut off. The icon fades in from 24 points, or from its own width at larger text, over the next 16 points. The label fades in once the width reaches its own, or 40 points if that's more, over the next 12. This follows the offset, so it's the same while the row opens and while it returns.
   - **Arming:** the swipe arms when the row reaches 88 points and disarms only below 80, so a finger trembling at the threshold doesn't flicker. As the action opens, its icon grows with the offset, from 1 at 56 points to 1.15 at 88, and holds there. It reaches its full size where the swipe arms, together with the threshold haptic, so arming never jumps. Releasing while armed commits.
   - **Release in Stocks:** the row springs home with `spring.swipeReturn`, whichever side of the threshold it was on. It takes the release velocity only when the finger is moving toward home, since velocity away from home would carry it past the limit. It never passes its resting position, and the action only ever spans the revealed width from the leading edge, so no accent shows on the trailing side.
   - **Release in the Watchlist:** a commit slides the row from where it is to the trailing edge over `duration.standard` with `easing.out`, while the accent fills the space it leaves and the action's icon and label hold their place and fade. Then its slot closes, as 4.11 describes. A release before the threshold springs home, as in Stocks.
   - **Watched star in the row:** when a swipe adds the stock, the small star after the symbol starts at scale 0.4 and opacity 0, and after `delay.starPop` it springs to 1 with `spring.pop`, peaking at about 1.08 on iOS and 1.06 on Android as the row settles. Its opacity follows over `duration.fast` with `easing.out`. Removal plays the entrance spring and opacity curve backward, from the settled star through the same overshoot to scale 0.4 and zero opacity. With reduced motion, only the fade runs in reverse.
   - **From the long-press menu,** the watchlist updates when the action is chosen. The star in the originating Stocks row plays the same pop or fade once the native menu closes, including the preview on iOS. With reduced motion, the star only fades. In the Watchlist, "Remove from Watchlist" removes the row once the menu has closed, sliding out from rest, as 4.11 describes.
4. **Choreography:**
   - The store updates synchronously, so every mounted instance renders the new state at once. Only the place the user acted on animates; the others switch state immediately.
   - **Gestures:** the swipe activates only after about 12 points of horizontal movement with little vertical movement, so vertical scrolling always wins. A second finger or a scroll cancels it. Only one row is open at a time. In right-to-left layouts the swipe starts from the right, and the offset is mirrored.
   - **The action holds until it's hidden:** in Stocks, after a commit, the revealed action keeps its label and icon, such as "Watch" with its star at full size, while the row springs home. It switches to the next action, such as "Unwatch", only once the row covers it, so the user never sees the opposite action on the way back. By the time it switches, it has faded out. The row's own watched star changes as described above.
   - **Recycling:** a recycled row resets its offset to 0 with no animation, so a reused row never shows another stock's swipe.
   - **In the Watchlist,** the store updates at release, and the list keeps the leaving row until its slot has closed (4.11).
   - **The header star** is a `Stack.Toolbar.Button` on iOS: hosted through `Stack.Toolbar.View`, plan 007 found its glass item drawn as an oval beside the back button's circle. On Android it's hosted through `Stack.Toolbar.View`, where its animation runs in the top app bar.
5. **Haptic:** `swipeThreshold` each time the swipe arms or disarms, then `toggleOn` or `toggleOff` at a committed release. The header star and the menu fire only the toggle haptic, the menu's at the menu action.
6. **Reduced motion:** the row still follows the finger, because direct manipulation isn't decorative motion, but it returns over `duration.fast` with `easing.out`, and in the Watchlist a committed row is removed at release. The action's icon doesn't grow, and the threshold haptic alone marks arming; its fade with the revealed width stays. The stars cross-fade over `duration.fast`, with no scale, and on Android the header star's press-in dims it to 0.6 opacity over `duration.press` instead of shrinking it.
7. **Acceptance criteria:**
   - One toggle haptic per commit, and one threshold haptic each time the swipe arms or disarms. A finger held still at the threshold fires nothing more.
   - A swipe released before the threshold changes nothing.
   - The row doesn't jump when the swipe activates.
   - In Stocks, after a commit, the revealed action keeps showing the action just taken until the row covers it.
   - In the Watchlist, no frame after a committed release shows the row moving back toward rest.
   - Releasing never shows the action on the trailing side of the row.
   - No frame shows the action's icon or label cut off by the row, while it opens or returns.
   - The action's icon grows with the offset and doesn't change size on the frame the swipe arms.
   - The row never travels 20 points or more past the action's width, however far the finger moves.
   - On iOS, the header star's glass item matches the back button's, with a 44-point target.
   - On Android, the header star's scale goes above 1.0 once and settles at 1.0, with a 48 dp target.
   - Vertical scrolling never opens a swipe, and a recycled row never shows another stock's offset.
   - Screen readers get "Add to Watchlist" or "Remove from Watchlist" as an action on every row, so the swipe is never the only way.

### 4.4 Range switch and morph

1. **Trigger:** the native selector commits a new range.
2. **Purpose:** shows the same stock seen over another period.
3. **Motion:** the selector keeps its own native motion. The line and fill are Skia paths on Victory's computed points, animated by a small morph hook in `features/asset-detail` with `{ duration: duration.morph, easing: easing.move }` in a module-level configuration, and the reference line moves with the same timing. Victory Native 43.1.0's `animate` prop isn't used: switching it on remounts the path, so nothing morphs, and a retarget starts from the previous target ([Line.tsx](https://unpkg.com/victory-native@43.1.0/src/cartesian/components/Line.tsx), [useAnimatedPath.ts](https://unpkg.com/victory-native@43.1.0/src/hooks/useAnimatedPath.ts)).
4. **Choreography:**
   - **Different point counts:** Skia can only morph paths with the same number of points, so every range is resampled to the same count. The resampler keeps the true high and low points, so the chart, its labels and the boundary haptic agree.
   - **The curve:** the line uses monotone cubic interpolation, so it's smooth and never overshoots the real high or low. Both shapes of a morph use the same curve, so the morph stays smooth throughout.
   - **Live ticks never move the chart** (4.7). The hook animates only while a range switch is in flight; a refetch that keeps the body but brings a new last point redraws that point directly, so the line never wobbles as a whole, which meets the fourth check in the [charts record](../decisions/0004-charts.md).
   - **A second switch before the first settles** starts from the shape currently drawn: the hook snapshots the interpolated path as the new start. This is the charts record's fallback, chosen now.
   - **A late response** for a range the user has already left is ignored.
   - **Returning from the background:** the refetched line replaces the old one in one cross-fade over `duration.standard` with `easing.fade`, never a morph, so the time away doesn't animate as a change.
   - **Cross-fades** of every kind, a refetched line, the return from the background and reduced motion's switch, change the two shapes' opacities. Where the lines cross, they lighten to about 75% of their color halfway through the 200 ms fade. Adding the new shapes to the old with `plus` blending would hold the resting color, but its offscreen layers draw on every frame, morphs and scrubs included, and cost 14 late frames in plan 007's frame check on the Android emulator, so it waits for a way to draw them only during a fade. Identical data doesn't fade.
   - **The high and low labels** fade out over `duration.fast` as the morph starts, and the new range's labels fade in over the morph's last `duration.fast`, so they never ride the moving line. Both fades are linear, with `easing.fade`, so each spreads evenly across its frames; an ease-out did most of the change in the first frame, and the labels seemed to appear at once. Under reduced motion they cross-fade with the lines over `duration.standard`.
   - **The header:** the change and the context label keep the previous range until the new range's data arrives or `delay.dimLoading` passes, whichever comes first, so a fast load never flashes "—". When the data comes first, both cross-fade over `duration.fast` as the morph starts; otherwise 4.5 applies.
5. **Haptic:** `selection`, once per committed change, and none when the selected range is tapped again.
6. **Reduced motion:** the old and new lines cross-fade over `duration.standard` with `easing.fade`, as two paths in one canvas.
7. **Acceptance criteria:**
   - A cached range starts morphing within two frames of the selection event.
   - Tapping quickly across all six ranges never shows a jump.
   - One haptic per switch.

### 4.5 The line while a range loads

1. **Trigger:** the selected range isn't cached, and its data hasn't arrived after `delay.dimLoading`.
2. **Purpose:** shows that the request is in progress without clearing the chart.
3. **Motion:** the line and fill dim to 0.35 opacity over `duration.standard`, with `easing.fade`.
4. **Choreography:**
   - **Data before 300 ms:** no dim; the line morphs directly.
   - **Data after the dim:** the line morphs and returns to full opacity over the same `duration.morph`, as one movement.
   - **The header:** as the line dims, the context label switches to the new period and the change to "—", cross-fading over `duration.fast`. The change itself doesn't dim. When the data arrives, the change cross-fades to its value over `duration.fast` as the morph starts.
   - **Waiting for the connection:** the dimmed line cross-fades to the chart's skeleton over `duration.standard` with `easing.fade`, so no other range's line stands in for this one. Once the connection is back, the range fades in on its own, the same way.
   - **An error while connected:** the dimmed line cross-fades to the still skeleton line over `duration.standard` with `easing.fade`, and the chart shows its glyph, its message and a bordered Try again.
   - **Scrubbing** is disabled while the line is dimmed.
5. **Haptic:** none.
6. **Reduced motion:** the dim stays, because it's an opacity change, and the return to full opacity is a cross-fade with `easing.fade`.
7. **Acceptance criterion:** a component test with fake timers and a mocked API: a history response delayed by 200 ms never dims the line, and one delayed by 800 ms dims it at 300 ms, then morphs and brightens in one movement. On device the prefetch usually wins this race, so the feel is checked in plan 009.

### 4.6 Scrubbing

1. **Trigger:** holding on the chart for `delay.scrubHold`, through the app's own `Gesture.Pan().activateAfterLongPress`, passed to Victory Native as a custom gesture. Victory's own press state isn't used: it resets whenever the chart's data changes, which a refetch or a new 5-minute point does.
2. **Purpose:** lets the user read the past directly.
3. **Motion:**
   - **Entry:** the scrub dissolves in over `duration.fast` with `easing.fade`, everything on one value: the cursor line and dot and the time chip fade in, the line after the cursor dims and its fill drops, and the high and low labels fade out. A linear fade spreads the change evenly across the frames, where an ease-out did most of it in the first one and read as a snap. The cursor follows the finger 1:1, snapped to the nearest point, with no smoothing.
   - **The line shows where the reader is:** up to the cursor, the line and its fill stay in the accent; after it, the line dims to about 30% and the fill drops. The split moves with the cursor every frame, and it cross-fades in and out with the cursor.
   - **The cursor** is a 1-point line in the tertiary tone that fades out toward the baseline, starting just below the time chip. The dot is the accent with a ring in the card's color and a soft halo.
   - **The time chip** is a small capsule on the elevated surface, centered on the cursor and clamped so it never leaves the chart's edges.
   - **Exit:** on lift or cancel, the scrub dissolves out the same way, over `duration.fast` with `easing.fade`, the time chip keeping its last time until it's gone, the price rolls back to the live price with `spring.digit`, each slot the shortest way as 4.2 describes, and the change line and context label cross-fade back.
4. **Choreography:**
   - **Scrolling** locks while scrubbing. The detail scroll view is wrapped in the legacy `Gesture.Native()`, and the chart's pan blocks it with `blocksExternalGesture`. Every gesture that relates to the chart uses the legacy API, because Gesture Handler 3 can't relate hook-based gestures to legacy ones ([upgrade guide](https://docs.swmansion.com/react-native-gesture-handler/docs/guides/upgrading-to-3/)). Victory Native 42.0.0 fixed the pan offsets that 41.x wired to the X axis ([43.1.0 source](https://unpkg.com/victory-native@43.1.0/src/cartesian/utils/applyChartPressPanConfig.ts)), and 43.1.0 is the current release ([npm](https://registry.npmjs.org/victory-native/latest)).
   - **The header** jumps to the scrubbed point's price and change, with no roll, and the context label shows the point's time. The label on the chart shows only the time.
   - **Header updates:** when a range's data arrives, the JavaScript thread prepares each point's formatted price, change, percent, tone and time label with big.js and the formatter, as arrays indexed like the chart's points, as the [numbers record](../decisions/0007-numbers.md) requires. During a scrub the UI thread only picks the matched index, and the header re-renders at most once per change of the matched point, never once per frame.
   - **Live ticks** during a scrub update the store, not the header.
   - **Frozen at activation:** the prepared values and the range's high and low are frozen when the scrub starts, so a tick that sets a new high can neither change the values the header shows nor fire a haptic.
   - **Crossing the high or low** means the matched point reaches or passes the index of the range's high or low:
     - with tied values, the first occurrence counts;
     - the point where the finger lands doesn't fire;
     - firing again needs the cursor to move at least 2 series points away first;
     - a flat series never fires;
     - crossing both in one frame fires once.
   - **Haptic rate:** at most one scrub haptic per `interval.hapticMin`, through one gate that `scrubStart` and `scrubBoundary` share.
5. **Haptic:** `scrubStart`, if kept, and `scrubBoundary`, both from worklets. Release is silent.
6. **Reduced motion:** the cursor appears and disappears at once, and the header returns at once. Tracking the finger doesn't change, because direct manipulation isn't decorative motion.
7. **Acceptance criteria:**
   - A pure `boundaryCrossed(prevIndex, nextIndex, highIndex, lowIndex, armed)` function has tests for jumps, ties, flat series and the 2-point re-arm.
   - The React profiler shows the header and the time chip re-rendering at most once per change of the matched point during a scrub, and the rest of the screen only as the scrub starts and ends.
   - With a screen reader, each adjustment of the chart moves the cursor without animation and announces the time, price, change and, where it applies, "High" or "Low", with no haptic. The header returns to live 3 seconds after the last adjustment, or at once when an adjustment reaches the latest point, since React Native reports no event when focus leaves the chart.

### 4.7 The chart stays still

1. **Trigger:** any range is shown while prices tick.
2. **Purpose:** the chart shows history at the range's step and the header shows the live price, as finance apps do, so the line is calm to read and to scrub. A pulsing live dot moving with every tick belongs to a LIVE range, a nice-to-have, which would bring one back.
3. **Motion:** none on a tick. The line changes only when its data does:
   - **1D** gains a point when the stream's tail adds its 5-minute point, and refetches when its 24-hour reference moves, about every 5 minutes; each new body cross-fades, as 4.4 describes.
   - **Other ranges** refetch once per step while shown, every 30 minutes on 1W, and the new data cross-fades the same way, or redraws only the last point when the body is unchanged.
   - The line's end is the range's latest point: on 1D the tail's last point, otherwise the price when the range was fetched. It can trail the header by up to one step.
4. **Choreography:**
   - **While scrubbing,** nothing can change under the finger: new data waits for the release.
   - **When stale,** the line turns gray over `duration.standard` with `easing.fade`.
   - **The 1D high and low labels** read the 24-hour tiles, so they agree with them; when the price has set a new high or low and moved off it, 1D refetches so the line catches up.
5. **Haptic:** none.
6. **Reduced motion:** the same, since nothing moves; the line turns gray at once when stale.
7. **Acceptance criteria:** over 10 seconds of ticks, the header changes and the chart's pixels don't; the React profiler shows no render of `PriceChart` or its layers on a tick.

### 4.8 Skeletons and the cross-fade into content

1. **Trigger:** data isn't on hand when a screen first renders.
2. **Purpose:** avoids layout jumps while loading.
3. **Motion:** one shared clock per screen sweeps a band from `skeleton` to `skeleton-highlight` and back, from start to end over `duration.shimmer`, linear, flipping direction in right-to-left layouts. The blocks show on the first frame, but the shimmer starts only once loading has lasted `delay.dimLoading`, the same rule as the range dim, so a fast load goes from still blocks straight into the fade.
   - **Into content:** the content mounts underneath at full opacity and is never faded, except the detail chart, below. The skeleton sits on top as an opaque layer, its own surface behind the blocks, covering exactly the content's frame, with `pointerEvents="none"` and hidden from screen readers once the fade starts. It fades from 1 to 0 over `duration.standard` with `easing.fade`, then unmounts. Because the top layer is opaque, this is a true cross-fade, and the list, its recycled cells and live ticks never carry opacity.
   - **During the fade** the shimmer holds its frame, so only opacity changes. On Android the overlay sets `needsOffscreenAlphaCompositing` and `renderToHardwareTextureAndroid` for those 200 ms, so the blocks and their surface fade as one layer.
   - **From the splash screen:** a cold launch cross-fades from the splash screen into the app's first frame, Stocks with its skeleton or its content, over `duration.standard`: iOS with a cross-dissolve, Android with `expo-splash-screen`'s accelerating fade. Neither curve can be set, so both share the duration.
   - **The chart** fades in itself. A chart that arrives after the screen opened, such as a stock's first history landing during the push, fades in over `duration.standard` with `easing.fade` while its placeholder fades out, so it never appears in one frame. A chart on hand when the screen opens draws on the first frame and slides in with the screen. Fading the chart is safe where fading the list isn't: it isn't recycled, and it's still as prices tick (4.7).
   - **A cold deep link's detail screen** fades the same way. When the detail arrives on a screen that opened with nothing cached, its skeleton, About's title and card included, moves over the content, opaque: the same skeleton, so its chart line stays drawn while the content's first renders run. It fades from 1 to 0 over `duration.standard` with `easing.fade` once the content's layout has held for a frame, after the header's label line and the tiles' columns have settled. It takes no touches and stays out of the accessibility tree, and a fade whose end never reports drops it after twice its length. Plan 009 built it.
   - **The chart's skeleton line** shimmers with the screen's other skeletons: the same band, drawn along the line as a gradient, so it lines up with the blocks' sheen, under the same rules, after `delay.dimLoading` while the range loads, still while the capsule explains an outage and behind the chart's error. Plan 009 added it; plan 007 had kept the line still, leaving the chart the one still thing on a loading screen.
   - **The iOS preview's week** uses the same opaque layer over its change and its line: a block over the change's place, which holds a hidden one-digit change so "Past week" sits where it stays, and a skeleton line, both in `skeleton-elevated`, since `skeleton` nearly vanishes on `surface-elevated` in dark. Both shimmer on the preview's own clock, the line with the band drawn along it as the chart's does; plan 009 added the line's sheen. The layer fades once the week has laid out. A request that fails while the preview is open leaves the line still and shows "—" for the change.
   - **Alignment:** the overlay sits in the rows' coordinate space, including the iOS large-title inset. The recommended way is an opaque overlay inside each cell, over the rows that replace the placeholder rows, sharing one shimmer value, so it inherits the inset, scrolling and pull to refresh; a sibling laid over the list would have to track the content inset. Plan 006 confirms it.
4. **Choreography:** the skeleton blocks match the final layout, so nothing moves when content arrives. Rows don't stagger in. The fade starts once the content has laid out underneath and frames flow again, not when the request resolves, so it never fades onto an empty card. The list's arrival mounts its rows, the Biggest moves card, the logos and the sparklines, which held the UI thread for about 150 ms on an Android release build; a fade started at the first layout spent most of its 200 ms without a frame. It waits for two frames in a row within 25 ms of each other, which covers 60 and 120 Hz screens, or 300 ms at most, so the whole fade shows. Plan 009 added the wait. Cached data shows with no skeleton. While the connection is down nothing is loading, so the skeleton holds still and the status capsule explains why; the shimmer resumes when a request is in flight again. Placeholders returning after the error or empty view, as after Try again, fade in over `duration.standard` while that view goes at once: what appears fades in, and what it replaces goes.
5. **Haptic:** none.
6. **Reduced motion:** static blocks. The cross-fade stays, with `ReduceMotion.Never`. The splash screen's fade stays on iOS; on Android it follows the animator duration scale, so Remove animations hides it at once.
7. **Acceptance criteria:** a run with the server delayed shows no layout jump. The fade starts once content is laid out beneath it and frames flow, and no frame shows an empty card. The skeleton is at 50% ± 5% opacity 100 ms into the fade. A tap during the fade reaches the row. On a cold launch, the splash screen fades out over `duration.standard` ± 1 frame from the app's first frame, on both platforms.

### 4.9 Status capsule

1. **Trigger:** the connection state changes, or a pull to refresh fails while data stays on screen.
2. **Purpose:** says what's wrong with the prices, in one place, and that the app is already handling it.
3. **Motion:**
   - **Entering:** the capsule rises 16 points and fades in on one progress, driven by `spring.capsule`, so its opacity arrives with its position. On iOS, a wrapper fades the glass and its content together.
   - **On iOS,** the opacity of the `GlassView` itself never animates, because glass doesn't render at low opacity. Its `glassEffectStyle` animates from `'none'` to `'regular'`, or a wrapper view fades while the style changes, as Expo documents for iOS 26.1 and later ([Expo glass effect](https://docs.expo.dev/versions/v58.0.0/sdk/glass-effect/)). Below iOS 26, or when `isLiquidGlassAvailable()` is false, the solid fallback shows.
   - **On Android,** the snackbar rises the same way, with `spring.capsule`'s Android values.
   - **Leaving:** it moves down 16 points and fades to 0 on the same progress, over `duration.standard` with `easing.move`, so it never stands still while fading.
   - **Content swaps** cross-fade over `duration.fast`, while the capsule's width and height follow over `duration.fast`. The capsule sits outside the layout flow.
   - **The connecting and reconnecting dot** is gray and pulses its opacity from 1 to 0.35 and back over `duration.pulseReconnect`, with `easing.pulse`.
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
6. **Reduced motion:** the capsule fades over `duration.standard` with `easing.fade`, with no movement, the dot is static, and content still cross-fades while the capsule's width and height follow over `duration.fast`.
7. **Acceptance criteria:**
   - A pure state machine for the capsule has tests for every row of the table above.
   - Stopping and restarting the server shows "Reconnecting…", then "Live", then the capsule leaves, with no user action.
   - Launching with the server stopped shows "Connecting…" after the grace period, then "Can't reach the market".
   - Drops shorter than the stream's grace period show nothing.

### 4.10 Long-press

1. **Trigger:** a long-press on a row.
2. **Purpose:** offers the row's actions, and on iOS a preview of the stock, without leaving the list.
3. **Motion:** the system's own. On iOS the context menu lifts the preview; on Android the dropdown opens with Compose's menu motion, hanging from the row's end edge, after the native ripple, and the row stays pressed while its menu is open.
4. **Choreography:** the preview's price and the week's change update in place, as in 4.1, and the week's line ends at the live price, so its end follows ticks as a sparkline's does; a new weekly high or low rescales the line at once. Its logo is the row's, from memory, so it shows as the preview lifts, with no fade (4.12). Its size is fixed when it opens. In the Watchlist, a removal from the menu waits for the menu to close (4.11).
5. **Haptic:** none from the app on iOS, where the system context menu plays its own; `menuOpen` on Android when the menu opens.
6. **Reduced motion:** the system handles it on both platforms.
7. **Acceptance criterion:** each menu opening on Android fires one `menuOpen`, and iOS plays only the system's feedback.

### 4.11 Watchlist rows leaving

1. **Trigger:** a row leaves the focused Watchlist: a committed swipe, "Remove from Watchlist" in its menu, or the screen reader's action. A removal made elsewhere, from Stocks, the detail screen or a menu in Stocks, applies at once, so the Watchlist is already final when it shows, and so does a row the server stops listing.
2. **Purpose:** shows where the row went and lets the eye follow the rows below into its place, so the list never jumps.
3. **Motion,** with t = 0 the slide's first frame:
   - **0 ms:** the row slides from where it is to the trailing edge over `duration.standard` with `easing.out`; from the menu or a screen reader it starts from rest. The action's icon and label stop following the offset, hold where they are, and fade out over `duration.fast` with `easing.fade`.
   - **150 ms:** the content has faded. The slot's height closes from its laid-out height to 0 over `duration.standard` with `easing.move`, clipping the accent band from its bottom edge. The rows below and the card's bottom edge follow in the same frames.
   - **200 ms:** the slide ends, out of sight.
   - **350 ms:** the slot reaches 0, and the row unmounts, which changes no pixel.
   - **The only row** has nothing below it, so it gets no collapse: at 150 ms the card fades out over `duration.standard` with `easing.fade` while the empty state fades in over the same 200 ms, in its own place.
4. **Choreography:**
   - The store updates at the commit, so every other instance switches at once (4.3). The Watchlist keeps the leaving row, as it was and watched, until its slot has closed, and the row takes no touches meanwhile.
   - One UI-thread call starts the slide, the fade and the delayed collapse. The slot's start height is measured on the UI thread, and only the end goes back to JavaScript, to unmount the row. No `setState` and no `onLayout` run during the motion. Live ticks keep updating every other row.
   - One view draws the card's surface and corners and clips its rows, so its corners never change while a row remains.
   - **At the end of a scrolled list,** a spacer after the card grows by what the content loses below the offset, in the same frame, so the rows above and the offset stay put and space opens below the card, even when the rows left no longer fill the screen; Android's app bar keeps its collapse with the offset (4.14). It only shrinks afterward, as the user scrolls away from the end, and resets when the screen blurs or refreshes.
   - **Rapid removals** run independently, and the rows below move by the sum of the collapses above them.
   - **From the menu,** the row stays at rest until the menu, its preview and its dimming have gone, then slides from rest. Neither platform reports when its menu has closed, so each waits a constant measured on device, from the action to the last frame showing any of them, plus a frame: on iOS 250 ms, or 330 ms under Reduce Motion, where the menu cross-fades; on Android 130 ms, or none with Remove animations on, where the menu closes in the next frame.
   - **From a screen reader,** the slide starts at once. Once the row has unmounted, and on iOS once the queued "Removed from Watchlist" has been spoken, focus moves to the row that took its place, to the row above when the last row went, or to the empty state's title once its fade has ended.
5. **Haptic:** `toggleOff` in the swipe's release frame, from its worklet, and at the menu's action. None for the screen-reader action, the slide, the collapse or the empty state.
6. **Reduced motion:** the row, its slot and the accent go in one frame: within two frames of the release, of the menu's close, or with the screen reader's action. The rows below are in place in that frame; for the only row, the card goes and the empty state shows in it; at the end of a scrolled list, the spacer is set in that frame. Nothing moves afterward.
7. **Acceptance criteria,** from 60 fps recordings measured on their own frame times:
   - Nothing above the slot moves, and no frame shows background inside the card's outline, an overlap, or a row moving back.
   - The rows below and the card's bottom edge share one displacement within 1 px on every frame, which never decreases, stays within 3 points of `easing.move` and is final at 350 ms ± 1 frame.
   - The action's icon and label are gone by 150 ms ± 1 frame and show no pixel once the rows below move.
   - From the menu, the slide starts 1 to 3 frames after the last frame showing the menu, its preview or its dimming.
   - The only row's card is at 50% ± 10% opacity 100 ms into its fade, and the empty state lands at its first-frame position.
   - Under reduced motion the slot goes between two consecutive frames.
   - One `toggleOff` per swipe or menu removal, and none for the screen-reader path.

### 4.12 Logos

1. **Trigger:** a company's logo arrives for a row, the iOS preview or the detail bar, from the network or from disk.
2. **Purpose:** brings in the company's own mark without a pop, from a circle in the placeholder's color, while a logo already in memory shows at once, so scrolling and pushes never flicker.
3. **Motion:** `expo-image`'s cross-dissolve from the empty circle to the logo over `duration.fast` with `easing.fade`. A memory hit shows with no fade, through `skipOnCacheHit: 'memory'`.
4. **Choreography:**
   - While the logo loads, the circle is filled with `skeleton`, the color the list's placeholder showed there, and the logo dissolves in over it, in place. A logo that arrives after the list's fade comes in from what looks like the placeholder, never from a letter: plan 009 moved the monogram to the fallback after a failure or for a company without a logo. The ring is drawn over both, so the edge never changes, and nothing around the logo moves or resizes.
   - **Recycled rows** key their image by the stock's id, so a row reused for another stock never shows the previous stock's logo, even for a frame: it shows the empty circle until its logo is ready, or the logo at once from memory.
   - **Prefetch:** when the list arrives, every logo it names is prefetched, into memory and onto disk on iOS, and onto disk on Android, so rows further down load from the cache rather than the network. On iOS a row scrolled into view shows its logo at once. On Android, where Glide's memory cache is keyed by the image's size, a row seen for the first time since launch loads its logo from disk, and it dissolves in like any load that isn't a memory hit; from then on it shows at once.
   - **The detail bar** reuses the row's decoded image, so opened from a row its logo is in place on the push's first frame on both platforms: iOS caches each image by its address, and on Android the bar's image is laid out at the row's size and scaled down, which keeps Glide's size-keyed memory cache hitting.
   - **A failure** keeps the monogram, with no motion. A retry that succeeds dissolves in like a first load.
5. **Haptic:** none.
6. **Reduced motion:** the same cross-dissolve. It changes only opacity, with no movement, as 4.8's cross-fade keeps.
7. **Acceptance criteria:**
   - With the caches cleared and `DELAY=logos:3000`, the empty circle shows, then the logo dissolves in, 50% ± 10% of the way at 75 ms ± 1 frame and opaque at 150 ms ± 1 frame, in Android's 60 fps recording; the ring and the slot move 0 px.
   - Opened from a row, the iOS bar title's logo reports a memory hit and never shows its empty circle.
   - On a cold start after one launch, every visible logo is opaque by the end of the list's skeleton fade, and none starts fading after it.
   - Over ten flings through Stocks, no frame shows another stock's logo in a row. On iOS no row shows its empty circle or fades; on Android, rows seen for the first time since launch dissolve in on the first pass, and no row fades after it.

### 4.13 The Biggest moves card

1. **Trigger:** the card's leaders change, its stocks tick, or the list it heads loads.
2. **Purpose:** shows which stock now leads a tile without a flash at the most prominent spot on Stocks, and keeps the card as calm as the rows under it.
3. **Motion:**
   - **A tick** in a tile has none: the change and the sparkline's end update in place, in the row's commit, as 4.1 describes for rows.
   - **A new leader from a tick** fades through, after the stock has held the tile for `delay.leaderHold`: the outgoing stock fades out over `duration.press`, then the incoming, on an opaque `surface` layer, fades in over `duration.standard`, both with `easing.fade`. Two symbols and changes never blend, as they did in the cross-fade built beside it and set aside on the simulator: a new leader is another stock taking the slot, not a new value for the same one. Only the layers' opacity animates, never the sparkline's shared values, and the tile's frame, label and height move 0 px.
   - **A new leader from a snapshot,** at launch, on a reconnect, back from another screen or a new 24-hour reference, shows at once, as prices update on a snapshot with no roll.
4. **Choreography:**
   - **First load:** the card's placeholder shows its real header and tile labels, with blocks only for each stock's logo, symbol, change and sparkline, on the rows' shimmer. As the list arrives, each tile's stock wears an opaque overlay that fades with the rows' overlays, on the same progress (4.8).
   - **A pressed tile,** or one whose Android menu is open, keeps its stock until it's let go, so a tap opens the stock the user saw; a press also finishes a running fade.
   - **A fade whose end never reports,** as when the app goes to the background mid-fade, drops its outgoing layer after twice its length.
   - **A tile with no stock on its side** shows "No rises" or "No falls" at once, at the same height.
5. **Haptic:** none. A leader change isn't the user's doing, and pressing a tile plays nothing, as pressing a row doesn't.
6. **Reduced motion:** the blocks hold still, and the fades stay, with `ReduceMotion.Never`, as the app's other cross-fades do.
7. **Acceptance criteria:**
   - Over 5 minutes at `TICK_RATE=20`, no tile changes stock twice within `delay.leaderHold`.
   - With the leaders changed through the gallery, the outgoing stock is gone 100 ms ± 1 frame into the fade and the incoming at 50% ± 5% opacity at 200 ms ± 1 frame, and the tile's frame, label and height move 0 px.
   - After press-in, a leader change doesn't change the tile, and the tap opens the stock that was pressed.
   - On the first load, the card's overlays and the first row's stay within 2% of each other's opacity on every frame.

### 4.14 Android's app bar collapsing and settling

1. **Trigger:** Stocks' or the Watchlist's list scrolls on Android: a drag, a fling, a re-tap of the selected tab, which scrolls to the top, or a Watchlist removal that changes the offset.
2. **Purpose:** keeps the title large while the list is at its top, and gives the rows the room once the user scrolls, shrinking the header into a bar that reads as the same title.
3. **Motion:**
   - **Following:** the bar's collapse equals the distance scrolled, up to its full collapse, 56 dp at the default text size, in the frame the list draws at that position. The large title fades and clips and the small title fades in on Compose's own curves, and the color blends from `bg` to `app-bar-scrolled` with Compose's `FastOutLinearInEasing` over the collapse, reaching `app-bar-scrolled` at full collapse.
   - **Settling:** when the list comes to rest with the bar part-way, the list scrolls to the nearer end, collapsed from halfway on, on Compose's snap spring: the motion scheme's default effects spring, critically damped at stiffness 1600, about 165 ms. A release with no fling settles on the next frame; a fling settles once the list has held still for two frames.
   - **At the top,** a flick into the edge stretches the content while the bar stays expanded.
4. **Choreography:**
   - The local `large-app-bar` module reads the list's native scroll position in Kotlin and sets the bar's offset on the UI thread, so no JavaScript runs per frame, and the bar can't be dragged on its own.
   - A touch on the list stops the settle, and a touch that ends without a drag lets it settle again; anything else that scrolls the list, such as a tab re-tap, takes over.
   - The list's top inset, the refresh indicator and the empty and error views follow the bar's measured heights, so they stay right at every text size. The list starts below the bar on its first frame, with the default heights until the bar has measured, though the stack mounts the bar a commit later. A list that scrolls less than the collapse gets bottom room to scroll all of it, and one that can't scroll keeps the bar expanded.
   - The bar keeps its state through pull to refresh, a tab switch, a push and pop and a theme switch.
5. **Haptic:** none.
6. **Reduced motion:** following is unchanged, since the bar moves with the finger. The settle reads the system's animator duration scale, so with Remove animations on it reaches the nearer end in one frame, as Compose's own snap would.
7. **Acceptance criteria,** from 60 fps recordings measured on their own frame times:
   - On a slow drag, the bar's bottom edge equals the expanded height minus the distance scrolled within 1 px on every frame; on a fling it's never more than a frame behind, with no visible gap.
   - Released part-way, it reaches the nearer end within 250 ms of the last movement, stepping on every frame.
   - A flick into the top edge leaves it expanded, and the refresh indicator shows below it.
   - A Watchlist removal at the end of a scrolled list leaves the bar where it was.

## 5. Reduced motion and haptics settings

- **Where users set it:**
  - iOS: Settings › Accessibility › Motion › Reduce Motion. With Prefer Cross-Fade Transitions also on, system transitions cross-fade.
  - Android: Settings › Accessibility › Remove animations. React Native's event also fires when the transition animation scale is off ([React Native docs](https://reactnative.dev/docs/accessibilityinfo)).
- **App wiring:**
  - `useMotionPreference()` in `ui/motion` takes its first value from Reanimated's synchronous `useReducedMotion()`, which only reports the setting at launch ([docs](https://docs.swmansion.com/react-native-reanimated/docs/device/useReducedMotion/)).
  - It stays current through `AccessibilityInfo.addEventListener('reduceMotionChanged')`, and mirrors the value into a shared value so worklets can read it.
  - Every token helper passes `reduceMotion` explicitly: `ReduceMotion.Never` for the fallback fades, and the fallback configuration otherwise. That includes `withDelay`, `withRepeat`, `withSequence`, layout transitions through `.reduceMotion()`, and the chart's timing configuration. Nothing relies on the default `ReduceMotion.System`, which jumps straight to the end value and skips steps inside `withSequence` ([docs](https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/)).
  - The app-wide `ReducedMotionConfig` isn't used ([docs](https://docs.swmansion.com/react-native-reanimated/docs/device/ReducedMotionConfig/)).
- **Fallbacks:** listed in point 6 of each moment. Native controls and screen transitions follow the system on their own. Android's app bar keeps following the list, and its settle reads the animator duration scale, so Remove animations makes it jump (4.14).
- **Haptics under reduced motion:** unchanged. Reduce Motion is about visual motion, and each platform has its own switch for haptics.
- **Haptics switched off:**
  - iOS plays feedback only while the system Haptics setting is on, and Apple advises letting the system decide rather than checking the setting ([HIG: Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)).
  - Android's `performHapticFeedback` respects the touch feedback setting on Android 13 and later; section 3 covers Android 12 and earlier.
  - The app has no setting of its own, because the system switches already make haptics optional. An in-app switch would gate the feedback map itself, because on Android `Settings.enableHaptics` gates only Pulsar's own engine, not the system presets ([source](https://unpkg.com/react-native-pulsar@1.7.0/src/Settings.ts)).

## 6. Tuned by feel on a physical device

Plan 009 tuned the motion with Aitor on release builds on the iOS 27.2 simulator and the Android API 37 emulator, since no physical phone was available and the app is reviewed there, as [plan 000, section 8.1](../../plans/000-approach.md#81-performance-goals) records. Section 6.1 lists what that pass settled, timed from Android's 60 fps recordings and the frame times of the simulator's, and 6.2 what a pass on phones would add. The pass changed no token value.

### 6.1 Settled in plan 009

- **The skeleton fade on a fast load** (4.8): on the Android release build it lost most of its 200 ms to the first render, which held the UI thread, and showed two in-between frames. It now starts once frames flow again and shows about eight, with its duration and curve unchanged. Raising it to 250 ms wouldn't have helped, since the lost part was its start.
- **The Biggest moves card's placeholder** fades with the rows' (4.13), within 0.6 to 3.2% of the first row's opacity on every frame of an Android release recording, with its header still.
- **A new leader** fades out, then in (4.13), chosen by Aitor over a cross-fade from simulator recordings in real time and slowed five times. With `TICK_RATE=20` over 5 minutes, one tile changed stock once.
- **The cold link's skeleton** fades over the content as one opaque layer (4.8), on the linear 200 ms line in a recording of the Android development build, apart from a two-frame hitch while the screen's first renders ran.
- **The skeleton shimmer** runs along the chart's and the iOS preview's skeleton lines too (4.8), Aitor's call, since the still line was the only thing that didn't move.
- **The time chip** keeps its time while it fades out after a scrub (4.6), from Aitor's recording of an empty chip.
- **The splash screen** cross-fades into the app over `duration.standard` on both platforms (4.8), Aitor's call, where iOS had cut.
- **Android's app bar** follows the list on every frame and settles in 155 to 233 ms (4.14).
- **Logos** load from a circle in the placeholder's color, never from the monogram (4.12), Aitor's call after a monogram flashed during the list's fade.
- **`scrubStart` stays,** and **120 Hz stays off** on iOS ([plan 009, Decision 12](../../plans/009-brand-platform-polish.md#12-checks-run-on-the-simulator-and-the-emulator)).

### 6.2 What a pass on phones adds

On a release build, on a ProMotion iPhone and on a mid-range and a high-end Android phone:

- [ ] The swipe: the action's width as its threshold, the 8-point hysteresis, how the resistance past it feels, its activation distance against vertical scrolling, the threshold haptic, and whether the toggle haptic right after the threshold tick feels doubled.
- [ ] The overshoot of `spring.pop` on each platform, `delay.starPop` against the row settling, and whether the springs feel native next to the system controls.
- [ ] Rolling digits during fast ticks, at the largest text sizes, and in es-ES.
- [ ] Whether `duration.morph` feels instant, `easing.move` during rapid range switching, and the 300 ms dim with 800 ms of latency.
- [ ] `delay.scrubHold` against scrolling, how closely the cursor follows the finger, and the haptic timing at the high and low.
- [ ] Whether `scrubStart` helps or nags.
- [ ] Each preset's feel on Android 14 and later, against the AndroidX fallback presets below Android 14 on an Android 12 phone or emulator, and that nothing plays with touch feedback off.
- [ ] Silence with System Haptics off on iOS.
- [ ] First-play latency with and without preloading, and that Pulsar's audio stand-in is off in release builds.
- [ ] The cadence of the connecting pulse, and the chart's gray when stale.
- [ ] The capsule: the glass entering next to the tab bar, the snackbar's feel on Android, the minimum dwell, how long "Live" shows, and any jump when the padding shrinks at the end of a list.
- [ ] The animated star's press-in and pop in Android's top app bar.
- [ ] The shimmer's speed, its highlight in both themes, and flashes when loading is fast.
- [ ] The skeleton fade on a fast load, on a 120 Hz iPhone and a mid-range Android.
- [ ] Reduced motion switched on in the middle of a session, on both platforms.
- [ ] The Watchlist's removal: whether the 150 ms overlap of the slide and the collapse reads as one motion, the collapse's `easing.move` on a 120 Hz iPhone, and the space opening below the card at the end of a scrolled list, against the native behavior where the rows above move down.
- [ ] Each menu's wait before a Watchlist row slides out, with Reduce Motion off and on.
- [ ] No double haptic from the native range selector.
- [ ] VoiceOver through the rows, the Biggest moves card, the chart and the bar title, including the rolling digits and the hidden layers that Argent's tree lists on the simulator.
- [ ] "You're offline" on an iPhone in airplane mode, and reaching the mock server from a phone.

## 7. Showing motion in the design system

Static screens can't show motion, so the Design System artifact's Motion card has live demos in HTML, CSS and JavaScript, with a reduced-motion switch that also follows `prefers-reduced-motion`:

- rolling digits on ticks up and down;
- the header star's press and pop, and a row swipe with its threshold;
- the range morph, on paths with equal point counts;
- the live dot's pulse, and the dot going stale, kept for a LIVE range, since the app's chart is still (4.7);
- the skeleton shimmer and its fade into content;
- the capsule stepping through its states.

The scrub, the loading dim and the capsule's dwell times are specified in section 4 and checked on device. Haptics appear only in the demos' notes, because a browser's vibration doesn't represent how either phone feels.
