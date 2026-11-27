# 002: Design spec

| | |
|---|---|
| Status | Done |
| Date | 2026-11-26 |
| Scope | UX foundations, the motion and haptics spec, visual direction and tokens, and key-screen mockups for iOS and Android, exported into `docs/design/` |
| Depends on | [000 Approach](000-approach.md), [001 AI workspace](001-ai-workspace.md) |
| Branch | `plan/002-design-spec` |

## Context

[Plan 000, section 4](000-approach.md#4-decision-a-design-spec-before-implementation) decides that the UI is designed before any product UI code, and [section 5](000-approach.md#5-decision-motion-is-part-of-the-product) that motion is specified in writing and tuned on device. Plan 001 committed the `product-manager`, `product-designer` and `motion-designer` subagents for this work. No app code exists yet, and plan 003 takes this plan's tokens straight into its Unistyles themes.

The three subagents drafted the foundations in sequence, each building on the previous draft. The product manager settled each screen's question, content, state matrix and interactions. The product designer settled hierarchy, anatomy, components and platform conventions, checked against Apple's and Google's current guidance. The motion designer wrote the motion and haptics page, checked against Reanimated 4, Pulsar and Expo SDK 58. Aitor then settled the open questions recorded under Decisions.

## Goal

`docs/design/` holds a spec that a reviewer or agent can build against: UX foundations for every screen, a motion and haptics spec, a design system with tokens and component previews, and seven mockups for iOS and Android, all consistent with each other. Plan 003 can move the tokens into code with no design question left open.

## Non-goals

- Themes and motion tokens in code, which belong to plan 003.
- Implementing the app icon and splash screen, which belongs to plan 009. This plan designs the mark only.
- The LIVE range, decided in plan 007, and search, a nice-to-have.
- Mockups of every combination of platform, theme and state, set aside in [plan 000, section 4.3](000-approach.md#43-tools-and-alternatives-considered).
- Full Spanish catalogs, which arrive with each feature. This plan checks the length of the key strings.

## Decisions

### 1. Written specs live in the repository; visuals live in artifacts

**Decision:** the UX foundations and the motion and haptics spec are Markdown files in `docs/design/`. The Design System artifact holds the tokens, component previews, live motion demos and the app mark. The Design artifact holds the artboards. Every artboard and design system page is also exported as PNG into `docs/design/exports/`.

- The written specs are reviewed line by line in the pull request, versioned with the code, and readable by agents in later plans without network access.
- The artifacts show what text can't: color, type, layout and motion.

**Considered:** keeping everything inside the artifacts. Set aside because text inside an HTML page can't be reviewed line by line in a pull request.

### 2. Connection status is an app-level capsule above the tab bar

**Decision:** a status capsule is rendered once at app level and floats above the tab bar on every screen.

- **iOS:** a Liquid Glass capsule. It sits next to the glass tab bar without overlapping it, the same arrangement Apple uses for the tab bar's bottom accessory, such as the Music mini player.
- **Android:** a Material 3 snackbar, 8 dp above the navigation bar, full width with 16 dp margins. It uses the inverse surface color, the snackbar's small corners and a shadow, and it stays up for as long as the outage lasts.
- **It informs, and asks nothing of the user.** The stream reconnects on its own with backoff, so the capsule has no button.
- **Together with the stale marks** on every price, it says that all of the app's data is stale.
- **Nothing moves when it appears:** rows and headers stay in place, and the list's bottom padding grows so every row stays reachable.

This replaces the connection banner in plan 000, sections 1.1, 4.1, 5.2, 7.5, 8 (the fourth journey) and 12.1.

**Considered:**

- **A strip at the top of the app,** between the status bar and the navigation bar. It shifts the whole app, native headers included, each time it appears, and it needs custom layout around the native navigators.
- **The iOS 26 tab bar bottom accessory** (`NativeTabs.BottomAccessory`). It's built for persistent controls such as a mini player, it exists only on iOS, and developers report that it won't hide on iOS 26.1 ([Apple forums](https://developer.apple.com/forums/thread/803404)).
- **An inline row at the top of a list.** It reads as part of one list, while the state covers the whole app.
- **A banner pinned under the navigation bar.** It sits inside the iOS scroll-edge blur and has to follow the collapsing large title.

### 3. The detail star is a native header item that hosts the shared animated star

**Decision:** the detail screen's star sits in the native header, as the trailing toolbar item on iOS and an app bar action on Android. It is rendered through `Stack.Toolbar.View`, which hosts a React Native view as a native header item ([Expo SDK 58 docs](https://docs.expo.dev/versions/v58.0.0/sdk/router/stack.md)). That item hosts the animated star from `features/watchlist`, the app's only star button since Decision 10.

- **Considered:**
  - `Stack.Toolbar.Button` with SF Symbols `star` and `star.fill` on iOS, and a vector drawable image on Android, where its icon takes only an image source. It offers no symbol animation, so the swap would be instant. It stays as the fallback if the spike finds that animation doesn't run inside a header view.
  - A star in the screen's content. Set aside because the header is where both platforms put this kind of action.

### 4. The range selector is native, with six segments

**Decision:**

- **iOS:** a full-width segmented control from Expo UI's SwiftUI layer.
- **Android:** Expo UI's single-choice `SegmentedButton` row. SDK 58's Expo UI has no button group, and its `ToggleButton` takes no shape, so connected shapes would need a custom Compose view. The selected segment shows Compose's default checkmark. If six labels plus the checkmark don't fit at 360 dp and 200% text, the fallback is a row of Expo UI `ToggleButton`s, Material's standard button group. Plan 003's spike settles which, and the Android mockup, which shows a connected group, is updated to match. The staff engineer found this.

Six segments is one more than Apple's guidance of about five and Material's two to five, and the designer accepts it: the labels are two characters each and equal in width, about 55 points per segment.

**Considered:**

- A custom row of text buttons. It carries more brand, but it would reverse plan 000's decision on native controls.
- A custom Compose view for a connected button group on Android. It matches the first mockup, but it adds native code to maintain.

### 5. Unstarring in the Watchlist has no undo

**Decision:** the row leaves at once, with the toggle haptic, as [plan 000, section 1.1](000-approach.md#11-the-product) describes.

- Watching it again is one swipe away in Stocks, or one tap on the detail screen.
- **Considered:** an "Undo" message in the capsule after removal. Set aside to keep the capsule dedicated to the connection.

### 6. Seven artboards

**Decision:** the product designer's revision of the list in [plan 000, section 4.1](000-approach.md#41-what-the-spec-contains). Each artboard settles decisions no other one covers.

| Artboard | Platform | Theme | What it settles |
|---|---|---|---|
| Markets | iOS | Light | Large title, rows, caption, Liquid Glass tab bar |
| Markets, context menu with preview | iOS | Light | Preview layout and the menu item |
| Markets, long-press menu open | Android | Light | Top app bar, row measurements with Roboto, menu anchoring |
| Stock detail | iOS | Light | Header, chart, selector, stats |
| Stock detail, scrubbing | iOS | Dark | Dark theme, scrub readout, cursor and labels |
| Stock detail | Android | Light | App bar star, button group, Material layout |
| Watchlist, empty | iOS | Light | Empty state in context |

A component board covers:

- the stale row and stale detail header;
- the status capsule in each of its states, shown in context above the tab bar on both platforms;
- the inline chart error, skeletons, the waiting-for-connection state and the route error;
- a row at the largest text size;
- Spanish variants of the row, the stats card and the capsule.

### 7. Visual direction is chosen from three proposals

**Decision:** the product designer proposes three directions on one comparison page in the Design System artifact. Each sets an app name, an accent, a numeric typeface, the monogram palette and the chart style. Aitor picks one, and only then are the tokens finalized.

**Considered:** a single proposal, which leaves no real choice, and Argent Lens, which compares variants in a running app and is reserved for details on device ([plan 000, section 4.2](000-approach.md#42-from-spec-to-code)).

### 8. Android haptics go through the system feedback call

**Decision:** on Android, the feedback map uses only Pulsar's `Presets.System.Android.*` presets.

- Those presets call `performHapticFeedback`, Android's recommended way to play feedback. On Android 13 and later it respects the touch feedback setting. On older versions, and below Android 14 for the toggles and `segmentTick`, Pulsar plays its fallback pattern, as `motion.md` section 3 describes; plan 003 settles that case, as the hand-offs list.
- iOS uses the system presets backed by UIKit's feedback generators.

**Considered:** Pulsar's cross-platform presets, which play Pulsar's own vibration pattern on Android in every case rather than the system's feedback.

This was found by the motion designer and refined by the staff engineer.

### 9. Rows update in place, with no tint

**Decision:** a live tick updates a row's price and change in place, in the same frame, with no tint and no movement. Tabular figures keep the digits still, and liveness shows through the changing numbers and the 1D sparkline. The detail screen's rolling digits stay the one expressive moment for a single number. This replaces the row tint in [plan 000, section 5.2](000-approach.md#52-signature-moments) and the change tint among section 5.3's shared primitives.

**Considered:**

- **A tint behind the price on each tick,** as plan 000 planned. At about one tick per second per stock, a screen of rows would flash several times a second, against the calm list.
- **At most one flash per row every few seconds,** proposed by the agent to keep the tint but quiet it. Set aside because a tick would sometimes flash and sometimes not, which reads as inconsistent.

Aitor raised the noise of the flashing rows and chose to remove the tint rather than throttle it.

### 10. Rows show the watched state, and watching from a list is a swipe

**Decision:** rows carry no star button. A watched stock shows a small filled star after its symbol, and an unwatched one shows nothing. From a list, a stock is watched with a swipe toward the trailing edge, capped at the action's width, or from the long-press menu, and screen readers get the same action on every row. The detail screen's header star stays the visible way to star.

- **Why:** a star on every row is a touch target for an occasional action, and rows stay calmer without it. Swiping is how both platforms' mail apps handle row actions.
- **Discoverability:** the swipe can't be seen until it's tried, so the header star stays visible, the empty Watchlist names both ways to add a stock, and plan 011's demo recordings show the swipe. A first-run hint was set aside as new scope.
- **What it replaces in plan 000:** the row star in sections 1.1 and 5.2. Section 7.7's star touch target now applies to the header star, and section 8's third journey becomes "Swipe a row in Stocks to star it, see it on detail and in Watchlist, remove it from Watchlist."
- **Sequence:** plan 006's swipe and watched star need the watchlist store, and plan 007's header star needs it too, so the store, the swipe and the watched star move into 006, and the header star into 007. Plan 008 keeps the Watchlist tab. This replaces those rows of plan 000, section 11.

**Considered:** a star button on every row, as plan 000 planned. Set aside because it puts a control on every row for something people do occasionally.

Aitor proposed the swipe while choosing the visual direction. The product manager found that the change had never been recorded, and that the store was scheduled after the plans that need it.

### 11. The app is Markets, its first tab is Stocks, and the change is colored text

**Decision:** the app is named Markets in every language. Its first tab is Stocks, "Acciones" in Spanish, and the Watchlist tab is "Favoritos" in Spanish, because "Lista de seguimiento" doesn't fit a tab label. In each row, the 24-hour change sits under the price as colored text, with its sign and arrow, rather than in a pill.

- **Why:** "Stocks" matches the brief and the list's content exactly, and leaves the app's own name free. The colored text comes with the rich-rows layout chosen in the layout round, which pairs the price and its change in one column next to the sparkline.
- **What it replaces in plan 000:** the "Markets" tab in section 1.1 and in section 8's first journey, and the change pill in sections 1.1 and 4.1.

**Considered:**

- **Assets** for the first tab. It matches the asset-based API, but in finance apps it often reads as holdings.
- **Explore,** which is neutral and ready for other asset classes, but says less about what's inside.
- **A change pill,** as in the grouped-rows layout, set aside with that layout.

Aitor named the app Markets, and chose Stocks, the agent's recommendation, for the first tab.

## Design

### Deliverables

| Path or artifact | Contents |
|---|---|
| `docs/design/README.md` | Index: links to the artifacts, the exports and the hand-offs below |
| `docs/design/ux-foundations.md` | Shared rules, one section per screen and per cross-cutting flow, the component specs, accessibility, text robustness and acceptance criteria |
| `docs/design/motion.md` | Principles, tokens per platform, the feedback map, each moment in seven points, reduced motion, the on-device tuning checklist |
| `docs/design/tokens.md` | Token tables for plan 003: colors in light and dark with contrast ratios, the type scale per platform, spacing, radii, motion |
| Design System artifact | README, the three directions with the chosen one marked, tokens, component previews, live motion demos, the app mark |
| Design artifact | The seven artboards and the component board, with system chrome layered over the content as plan 000 describes |
| `docs/design/exports/` | A PNG of every artboard and design system page |

### UX foundations, in short

**Shared rules:**

- **One number, one source:** a stock shows the same price, change and star everywhere, in the same frame.
- **Failures stay local:** data the user already has is never cleared.
- **App-wide problems use the status capsule;** full-screen states appear only when there is nothing to show, and the capsule hides while one is on screen.
- **Connection problems recover on their own:** no connection state has a button. Content that can't load while the connection is down shows its skeleton, holding still, because the capsule already says why. A manual "Try again" appears only when a request fails while the app is connected, after its automatic retries.
- **Live but calm:** in lists, prices update in place on every tick with no tint, as Decision 9 explains. The detail screen's price rolls its digits.

| Screen | The question it answers | First | Second | Third |
|---|---|---|---|---|
| Stocks | How are stocks doing right now, and which one do I want to look at? | Symbol and live price | The 24-hour change as colored text: percent only, with a sign and an arrow, neutral at 0.00% | The 1D sparkline, then the name, monogram and watched star |
| Stock detail | What is this stock worth now, and how has it moved over the period I care about? | Live price with rolling digits | Change over the range, absolute and percent, then a context label | A chart-first layout, edge to edge, with the range selector below it; 1D on every open |
| Watchlist | How are the stocks I follow doing? | The same rows, most recently starred first | | |

**Stocks and Watchlist:**

- A caption scrolls above both lists: "Simulated market · 24-hour change".
- Stocks keeps its market-cap order while prices tick.
- **Rows carry no star button,** as Decision 10 explains. A watched stock shows a small filled star after its symbol. A swipe toward the trailing edge, capped at the action's width, watches or unwatches a stock in Stocks and removes it in the Watchlist. The long-press menu and the detail screen's star do the same.
- Pull to refresh works on every screen except the empty Watchlist. It also reconnects the stream immediately.

**Stock detail:**

- The symbol is the header's title on both platforms, shown at all times, and a small identity line, such as "Apple Inc. · Technology", sits above the price.
- The context label shows one of three things, in this order of priority: the scrubbed point's time, "Last updated 2:31 PM" while stale, or the period, such as "Past week".
- Below the chart:
  - the range selector;
  - a 2 × 2 grid of stat tiles: 24-hour low and high, market cap and 24-hour volume;
  - About, in a card;
  - a footnote, "Simulated market data · Prices in USD".

**Watchlist empty state:** "Nothing on your Watchlist yet", "Swipe a stock, or open it and tap the star, to add it here.", and "Browse Stocks".

**States:**

- **Loading:** skeletons match the final layout. The detail header renders at once from the list cache, and cached data shows with no skeleton.
- **Waiting for the connection:** content that can't load shows its skeleton, holding still, with the capsule explaining why, and loads on its own once the connection is back.
- **Errors while connected:**
  - the list failing with no data on screen shows a full-screen error with Try again, after automatic retries;
  - a range's history failing shows "Couldn't load this period" with Try again inside the chart, while the header and stats stay;
  - a deep link to an unknown stock opens the Stocks tab instead, with no error;
  - a render failure shows the route's recovery view, while the header, back and tabs keep working.

**Connection:**

- Drops that recover within 3 seconds show nothing. Problem states come from the stream, and the network status only picks the wording.
- **Connecting:** at first launch, "Connecting…" with a pulsing gray dot after 3 seconds without prices.
- **Reconnecting:** "Reconnecting…" with the same dot.
- **Still down:** "You're offline" when the device has no network, or "Can't reach the market" after about 10 seconds when it has one, each with a Wi-Fi-slash glyph. Neither has a button, and the app keeps reconnecting with backoff.
- **Recovered:** "Live" with an accent dot for a moment, then the capsule leaves, and data that failed to load refetches on its own.
- **Never red or green:** both stay reserved for performance, so the mark carries the state.
- **Stale marks:** while the capsule shows a problem, every price is marked stale. Rows switch the price, change and sparkline to the tertiary tone with a clock glyph; the detail screen shows "Last updated 2:31 PM", and its chart line and live dot turn gray. Screen readers add "may be out of date".
- **Failed refresh:** if a pull to refresh fails while data stays on screen, the capsule briefly shows "Couldn't refresh".

**Long-press:**

- **iOS:** a context menu with a compact live preview showing the monogram, name, price, 1D change and a static 1D chart. Its one action is "Add to Watchlist" or "Remove from Watchlist", and tapping the preview opens the stock.
- **Android:** a dropdown anchored to the row, with the watchlist item and "Open".

**Accessibility:**

- **Rows:** each row is one element, and watching is a custom action on it, so the swipe is never the only way.
- **Chart:** an adjustable element with about 12 steps, each updating the header as a scrub would.
- **Range segments:** read as full words, such as "1 week".
- **Live updates:** ticks are never announced. The capsule announces going offline or losing the market, and recovering.

**Text robustness:**

- **Largest text sizes:** the row keeps its single-line layout and grows taller. The price never truncates: the name truncates to about 8 characters, then the sparkline hides, then the name truncates further.
- **Spanish:** stat tile labels sit above their values, and price columns are sized from each locale's formatted values. One short Spanish term, "Favoritos", is used in the tab, the menu and the empty state.

### Platform chrome

| | iOS | Android |
|---|---|---|
| Lists | Large title over a transparent bar with the scroll-edge effect; Liquid Glass tab bar | Top app bar; Material 3 navigation bar with the indicator color set explicitly; edge-to-edge |
| Detail header | Glass back button, the symbol as the inline title at all times, the star as the trailing item | Back arrow (mirrors in RTL), the symbol as title, the star as an action |
| Range selector | SwiftUI segmented control | `SegmentedButton`, or a row of toggle buttons |
| Long-press | `Link.Menu` with `Link.Preview` | Expo UI `DropdownMenu`, one per screen, anchored to the measured row |
| Press feedback | Highlight | Bounded ripple |
| Status capsule | Liquid Glass capsule above the tab bar (`expo-glass-effect`) | Material 3 snackbar above the navigation bar |

### Motion and haptics, in short

| Moment | Motion | Haptic |
|---|---|---|
| Price tick in a row | None: the price and change update in place, as Decision 9 explains. The sparkline takes a new point at most every few seconds. | None |
| Detail price | Rolling digits: only the digit slots that changed roll, and separators fade. Releasing a scrub rolls each slot back the shortest way. | None |
| Header star | Press-in to 0.9, then a spring with a small overshoot; removing settles without one | `toggleOn` / `toggleOff` |
| Row swipe | The row follows the finger, capped at the action's width with resistance beyond it, and arms at the threshold. In Stocks it springs home without overshoot, and the row's star pops in or out; in the Watchlist a committed row slides out. A menu action switches the star at once. | `swipeThreshold` as the swipe arms or disarms; `toggleOn` / `toggleOff` on commit |
| Range switch | The native selector's own motion, plus a 350 ms line morph over equal point counts. If data hasn't arrived after 300 ms, the old line dims and the header shows the new period with "—". | `selection` |
| Scrub | Starts after a 150 ms hold and locks scrolling; the cursor follows the finger 1:1; the header rolls back on release | `scrubBoundary` when crossing the high or low; `scrubStart` is judged on device |
| Live dot on 1D | A slow halo pulse that stops and turns gray when stale | None |
| Skeleton | One shared shimmer per screen, starting once loading has lasted 300 ms. The opaque skeleton then fades out over the content in 200 ms, linear. | None |
| Status capsule | Rises 16 points with a spring as its content fades in; the dot pulses while connecting or reconnecting; "Live" holds for 1.5 s, then the capsule leaves. On iOS the glass style animates in rather than the view's opacity, because glass doesn't render at low opacity. | None |

- **Springs:** iOS springs use a duration and a damping ratio, like SwiftUI's springs. Android springs use Material 3 stiffness and damping values with `mass: 1`, because Reanimated defaults to `mass: 4`.
- **Curves:** none eases in. Cross-fades are linear, so they read as even dissolves, and the range morph uses one curve on both platforms.
- **Reduced motion:** `useMotionPreference()` stays current through `AccessibilityInfo` events. Every animation passes `reduceMotion` explicitly, because Reanimated's default jumps straight to the end value and would turn the fallback fades into instant changes. Haptics don't change under reduced motion, and they follow the system's own haptics switches.
- **The motion spec covers the hard cases:** a digit count change, Spanish grouping, ticks arriving mid-roll, a second range switch before the first settles, late responses, a finger held at the swipe's threshold, and repeated haptics at the high and low.

### Hand-offs to later plans

| Plan | Item |
|---|---|
| 003 spike | The status capsule floats above the native tab bar on every screen, including detail, with the list's bottom padding growing to match; on iOS, `GlassView` enters and leaves cleanly next to the system tab bar |
| 003 spike | `Stack.Toolbar.View` runs the star's animation, keeps the glass background and a 44 pt or 48 dp target; the inline title stays legible as content scrolls under it |
| 003 spike | Expo UI on Android: `SegmentedButton` with its checkmark at 360 dp and 200% text, or a row of `ToggleButton`s; the Android mockup follows the result |
| 003 spike | Legend List's pull to refresh under the iOS large title |
| 003 spike | The iOS tab bar as the system lays it out for two tabs, with a screenshot against the mockup |
| 003 spike | Shared routes: `asset/[id]` inside each tab's stack under `NativeTabs`, so the tab bar and the capsule stay on the detail screen, and a cold deep link opens on top of Stocks |
| 003 spike | Scrub and scroll, with the scroll view in the legacy `Gesture.Native()`: holding 150 ms then dragging scrubs without scrolling, a quick vertical drag scrolls, and pull to refresh still works, on both platforms |
| 003 spike | One recycled row: tap, swipe, long-press and vertical scroll each work, none triggers another, and recycling resets the swipe offset with `useRecyclingEffect` |
| 003 spike | Fast scrolling on an Android release build with live prices and one Skia sparkline canvas per row across the full Stocks list. This replaces the lists record's check with live price tints, and the result is added to records 0001 and 0004. |
| 003 spike | `expo-symbols` on Android: filled glyphs from the `_Filled` Material Symbols font, no blank first frame on a recycled row, and glyph size at 200% font scale. If a check fails, an Android icon wrapper in `ui` draws the font itself with `allowFontScaling={false}`. |
| 003 | Number formatting on Hermes through FormatJS's `@formatjs/intl-numberformat` polyfill (`formatToParts`, compact notation, signs) on both platforms, checked on device in en-US and es-ES. A new record for number formatting, linked from record 0006, records the choice and the spike's result. |
| 003 | Pulsar below Android 14: map the toggles and the range switch to presets with no version limit, or accept and record the fallback, including Android 12 and earlier with touch feedback off; preload every preset at startup by its native name |
| 003 | `jest-expo` is ~58.0.16 for SDK 58.1.0 ([bundled modules](https://unpkg.com/expo@58.1.0/bundledNativeModules.json)), while the testing record names 58.0.15 |
| 004 | `GET /assets` carries each asset's sector, 24-hour reference and a downsampled 1D series taken from the same seeded series as the 1D history, as decimal strings at the asset's precision with a start time and a fixed step, about 48 to 96 points, so a row, the long-press preview and the detail header's first frame render from the list alone. The 24-hour high and low come from the series the 1D history samples, and the 1D history includes both extreme points. |
| 004 | Development-only failure switches, off by default, as environment flags; an optional control route exists only in development, listens only on the development host and stays out of `contracts`. They make `GET /assets`, `GET /assets/:id` or one range of `GET /assets/:id/history` answer with a 5xx, or delay a single endpoint, so Argent flows reach the connected-error and slow-load states. |
| 004, 005 | The 24-hour reference, high, low and volume keep moving forward, so they reach the app with the quotes or with periodic snapshots. This was found by the product manager. |
| 004, 005 | The server sends a heartbeat at least every second on every connection, including one with no subscriptions. The client counts any message as alive and sets the dead-connection timeout from the same numbers, so a quiet, healthy connection never shows "Reconnecting…". |
| 005 | Problem states come from the stream, and the network status only picks the wording: "You're offline" or "Can't reach the market". `expo-network`'s `isConnected`, through `addNetworkStateListener`, picks "You're offline"; NetInfo is set aside because it probes a Google endpoint by default ([source](https://unpkg.com/@react-native-community/netinfo@12.0.1/src/internal/defaultConfiguration.ts)). The plan checks that airplane mode on the Android emulator cuts the route to the host. |
| 005, 006 | The capsule's state machine and its inputs live in `core`: the `MarketStream` status, notices that features post, such as a failed refresh, and a full-screen flag that features set. The root layout renders it from `ui`, and lists read its height from `core`. Its strings and announcements live in a shared `common` namespace next to the features' namespaces, because the capsule renders from `ui`. |
| 005 | Update `.claude/rules/realtime.md`: rows don't animate on ticks, the tick direction drives the detail header's roll, `QuoteStore` keeps a bounded, sampled sparkline tail, and the capsule's state machine lives in `core` |
| 005 | Returning from the background: the snapshot updates prices without a roll, and the open chart and sparklines refetch |
| 005, 006 | A sparkline's last point is always the current price. It adds a point at most every few seconds, a row that comes back on screen draws the missed time as one segment to the current price, pull to refresh replaces the series, and a list refetch never replaces a newer streamed price. `QuoteStore` keeps a bounded, sampled tail of points for each subscribed asset, with a test for the cap, and sparklines and the 1D chart draw the fetched series plus that tail. |
| 006 | The watchlist store, saved to MMKV and ordered by when each stock was starred, with the row swipe and the watched star, exported from `features/watchlist`, as Decision 10 explains; the long-press menu's watchlist item; the Android menu anchored to the measured row |
| 006 | The first profile includes a full screen of sparklines on Android. If it misses plan 000's performance goals, the sparklines are hidden. |
| 006 | The skeleton's fade into content: an opaque overlay inside each cell, sharing one shimmer value, as `motion.md` 4.8 recommends |
| 007 | Resampling every range to equal point counts while keeping the high and low; the range morph through a small hook on Victory's points; the scrub's scroll lock, as `motion.md` 4.4 and 4.6 describe |
| 007 | The scrub header from values prepared per point when a range loads, re-rendering at most once per change of the matched point |
| 007 | The header star through `Stack.Toolbar.View`; "Last updated" with the date when it isn't today, through the formatter in `lib` |
| 008 | The Watchlist tab: its order, empty state and removal from the swipe, the menu and screen readers, with the criteria in `ux-foundations.md` sections 4 and 5.1 |
| 009 | Whether to unlock 120 Hz on iOS, weighed against plan 000's 60 fps target and battery |

## Tasks

0. Save this plan as `plans/002-design-spec.md` with status Accepted, and add it to `plans/README.md`: `docs(plans): add 002-design-spec`.
1. Write `docs/design/ux-foundations.md` from the product manager's and the designer's drafts, with the decisions above: `docs(design): add UX foundations`.
2. Write `docs/design/motion.md` from the motion designer's draft, updated for a capsule without buttons, the header star and no undo: `docs(design): add motion and haptics spec`.
3. Create the Design System artifact with the three visual directions. Aitor picks one.
4. Complete the Design System artifact:
   - the README and tokens, with a contrast table;
   - the component previews, with Spanish variants;
   - live motion demos that follow `prefers-reduced-motion`;
   - the app mark.

   Write `docs/design/tokens.md`: `docs(design): add design system and tokens`.
5. Create the Design artifact with the seven artboards and the component board: `docs(design): add key-screen mockups`.
6. **Review:**
   - the `product-designer` checks the mockups against the foundations and platform guidance;
   - the `motion-designer` checks the motion page and its demos;
   - the `product-manager` checks the acceptance criteria against the brief;
   - the `staff-engineer` checks every API, preset and version named in the specs.

   Fix the findings: `docs(design): apply review findings`.
7. Export the PNGs into `docs/design/exports/`, and write `docs/design/README.md` with the artifact links and hand-offs. Add `docs/design/` to the layout in `CLAUDE.md`: `docs(design): add exports and index`.
8. Close the plan: Outcome and AI notes, status Done, `plans/README.md`: `docs(plans): close 002-design-spec`.

## Acceptance criteria

- **UX foundations:** `ux-foundations.md` gives every screen and flow its question, prominence order, states, interactions and acceptance criteria. Every state it lists appears on an artboard or the component board.
- **Contrast:** every text color and every up, down and neutral pair meets WCAG AA in both themes: 4.5:1 for text and 3:1 for controls and the unstarred star. The tokens page shows the ratios.
- **Accent:** the accent isn't green, red or yellow. The monogram palette leaves out the performance hues.
- **Mockups:** the seven artboards exist with system chrome layered over the content. On iOS, the tab bar and headers blur the content actually drawn behind them.
- **Spanish:** the Spanish variants of the row, stats card and capsule show prices and percentages in full, with no truncation.
- **No manual recovery for connection problems:** no connection state on any artboard or in the specs has a button.
- **Motion:**
  - `motion.md` specifies every moment in seven points, with tokens per platform and a reduced-motion fallback;
  - every Pulsar preset and Reanimated API it names is linked to its source;
  - the live demos honor `prefers-reduced-motion`.
- **Identity:** the app has an original name and mark, with no third-party branding.
- **Self-contained:** the repository works without the artifacts: the Markdown specs and PNG exports cover everything, and the README links the artifacts.

## Verification

- **No app code changes,** so no Argent check applies. The device checks come in plan 003's spike and in each feature plan.
- **Contrast:** ratios are computed from the token values on the tokens page, and checked again by the product designer.
- **Review:** the four subagent reviews in task 6, with every finding fixed or answered in the pull request.
- **Facts:** the staff engineer checks every API, preset and version named in the specs against current docs or npm.
- **Visual check:** the artifacts are viewed in light and dark, and at phone width.
- **Consistency:** every state in `ux-foundations.md` maps to an artboard or a component-board variant.
- **Aitor's review:** the direction choice in task 3 and the final spec.

## Risks

| Risk | Mitigation |
|---|---|
| A custom glass capsule next to the system tab bar doesn't look native, or doesn't animate cleanly | Plan 003's spike checks it, using the glass style animation that `expo-glass-effect` documents. The fallback is a solid capsule in the theme's elevated surface color. |
| Animation doesn't run inside `Stack.Toolbar.View` | `Stack.Toolbar.Button` with an instant swap and the toggle haptic; the rows' watched star keeps its pop |
| HTML mockups can't reproduce Liquid Glass exactly | Chrome is layered over the actual content, with Apple's and Google's official kits as references for platform detail |
| An API named in the specs changes or doesn't exist | The staff engineer verifies them in task 6; plan 003's spike checks the ones that affect the build |
| Six segments at the largest text sizes | Checked at the largest iOS size and at 200% on Android in the spike; the labels stay two characters |
| Designs change during the build | A versioned spec with documented refinements, and a review against the spec in plan 009, as [plan 000, section 4.2](000-approach.md#42-from-spec-to-code) describes |

## Outcome

The spec is in place. `docs/design/` holds the UX foundations, the motion and haptics spec, the tokens, the app mark and PNG exports, indexed in [`docs/design/README.md`](../docs/design/README.md). The Markets design system holds the brand book, tokens, component previews and live motion demos, and the Markets mockups hold the four key screens. The differences from the plan, and why:

- **Four artboards instead of seven, and no separate component board.** By the time the mockups started, the design system's component cards already showed the context menu, the long-press menu, scrubbing, the empty Watchlist and every state, in both themes and in Spanish. The artboards show what the cards can't: whole screens, with the native chrome, hierarchy and spacing on each platform. They are Stocks and Stock detail, on iOS in light and on Android in dark. The plan's Goal, Deliverables, task 5 and its mockup acceptance criterion describe the original seven; this Outcome replaces them.
- **The visual direction took three rounds.** Three palettes, then variations of the chosen one, then four layouts. The result is a cool, restrained look with one cobalt accent and the system numerals, with rich rows that carry a 1D sparkline, and a chart-first detail screen. The brand book explains each choice in a short "How it was chosen" section, and a longer write-up with image strips was left out of the repository.
- **Names:** the app is Markets in every language, and its first tab is Stocks, as Decision 11 records.
- **Starring:** rows show the watched state and carry no star button. Watching from a list is a swipe toward the trailing edge, capped at the action's width, plus the long-press menu, as Decision 10 records. The watchlist store, the swipe and the watched star move into plan 006, and the header star into 007.
- **Rows update in place with no tint,** as Decision 9 records.
- **Connection:** the status capsule floats above the tab bar with no buttons, as Decision 2 describes.
  - Content that can't load while the connection is down shows its skeleton, not a message.
  - The capsule never uses red or green.
  - "Connecting…" covers the first launch, and "Can't reach the market" shows after about 10 seconds.
- **The detail screen leads with its chart,** with the symbol as the header's title on both platforms, edge to edge, with the high and low labeled at their points, stat tiles, and About in a card. The line and fill reach the screen's edge.
- **Decisions updated for later plans:** Decision 2 now names the banner it replaces in plan 000. Decision 3 now names the star from `features/watchlist` and a vector drawable for its Android fallback. Decision 4 now names Expo UI's `SegmentedButton` or a row of toggle buttons on Android, because Expo UI in SDK 58 has no connected button group; the Android mockup follows plan 003's spike. Decision 8 now says when Android's haptics respect the touch feedback setting. Decision 11 records the names and the change shown as colored text. Decisions 5 and 6 describe this plan's first scope, which the points above update.
- **Motion:**
  - skeletons fade into content linearly, with an opaque skeleton over content that never fades itself;
  - the swipe arms with hysteresis, resists toward its limit and returns without overshoot;
  - the range morph uses one curve on both platforms;
  - the header keeps the previous range's values until new data arrives or 300 ms pass;
  - a committed Watchlist row slides out toward the trailing edge, instead of leaving at once.
- **Technical corrections, made before any code:**
  - number formatting goes through FormatJS's `NumberFormat` polyfill on both platforms, because Hermes on iOS has no `formatToParts`, compact notation or sign display;
  - the range morph is a small hook on Victory's points, because Victory's `animate` prop remounts the path;
  - the scrub prepares each point's values when a range loads, and the header renders at most once per matched point.

  Plan 003 gains eight checks, six of them in its spike, listed in the hand-offs.
- **Decision records written before this spec:** six records predate it on points such as the tint, the banner and number formatting. `docs/design/README.md` lists each one and what the spec decided, and the plans that validate them add their results.

### Verification

| Check | Result |
|---|---|
| Contrast | All 33 text and control pairs in `tokens.md` pass WCAG AA in both themes, computed from the token values; the tightest margin is 1.08 times the threshold |
| States | Every state in `ux-foundations.md` appears on a mockup or a component card, except the empty market and the stats' inline error, which reuse the empty-state and inline-error layouts |
| Spanish | The row, the stat tiles, the capsule and the empty states have Spanish variants on their cards, with prices and percentages in full |
| Motion demos | Checked in headless Chrome on real time: the skeleton is at 50% at 100 ms; the morph reaches 10%, 50% and 90% at 30, 70 and 186 ms; the swipe ignores a finger held at its threshold and never reaches 20 points past it |
| Visual check | Every design system and mockup change was rendered locally in light and dark, and at narrow widths, before publishing |
| Reviews | The product designer, motion designer, product manager and staff engineer each reviewed the spec, and the `code-reviewer` subagent reviewed the branch; every finding was fixed or answered, as the AI notes below describe |
| Facts | The staff engineer checked versions, APIs and presets against npm, official docs and package source; what couldn't be verified became plan 003 spike checks |
| Self-contained | `docs/design/` holds the specs and 32 PNG exports, and every link in its README resolves |

### AI notes

- **Agents and tools:**
  - **Drafting:** the `product-manager`, `product-designer` and `motion-designer` subagents drafted the UX foundations and the motion spec in sequence, run one at a time at Aitor's request. The product designer then proposed the visual directions.
  - **Building:** the agent built the Design System and Design artifacts, checked every change locally in headless Chrome, and drove Chrome over its DevTools protocol to check the motion demos on real time.
  - **Review:** the four subagents reviewed the finished spec one at a time, at Aitor's request. The agent brought each review's findings to Aitor with a recommendation before fixing anything. The `code-reviewer` subagent then reviewed the branch before the pull request.
- **Working pattern:** Aitor reviewed the design system card by card from screenshots, across dozens of rounds of refinement, and approved each deliverable before the next began.
- **Decisions Aitor challenged, and where each landed:**
  - **Connection status:**
    - The product designer proposed a capsule above the tab bar. Aitor asked how glass would look over a transparent tab bar, and set aside a status row inside the list, because the outage concerns the whole app. Aitor then chose a strip at the top of the app, the agent's recommendation.
    - The agent's draft of the plan recorded Aitor's question as a rejection of the capsule. At plan review, Aitor corrected it, preferred the capsule, and asked how it would look on Android, which led to the snackbar.
    - Aitor ruled that no connection state has a button, because the app reconnects on its own. Later Aitor decided that content which can't load while offline shows skeletons rather than a message.
  - **The header star:** the agent offered a native header button without animation, or a custom star in the content. Aitor asked whether the native item itself could animate, which led to `Stack.Toolbar.View` hosting the animated star.
  - **The direction:**
    - Aitor asked for visual previews instead of a text comparison, and chose the cool palette.
    - Aitor then asked for more personality and found the agent's palette variations too similar, so Aitor asked for variations of the interface itself. That became the layout round, where Aitor chose rich rows and the chart-first detail screen.
  - **The row star:** Aitor judged a star on every row a mistake, too much space for an occasional action, and suggested a swipe as in Mail and Gmail. Aitor then shaped the swipe:
    - capped at the action's width, with resistance;
    - the action keeps its label until the row covers it;
    - no accent showing on the trailing side.
  - **The tint:** Aitor questioned a flash on every tick at about one tick per second per stock. The agent proposed limiting it to one flash per row every few seconds. Aitor rejected that as inconsistent and removed the tint.
  - **The brand book:** Aitor pushed the overview from a wall of text to a designed page with the screens. Aitor also asked for the reasoning behind each choice, a stronger voice section, and no duplicated color and type text. Aitor rejected calling the sparkline series a "trade-off", since it's a feature.
  - **The iOS header:** Aitor noticed that the iOS detail screen named the stock only in a small caption, while Android showed the symbol in its app bar. The product designer agreed, citing Apple's guidance that each screen has a useful title, and recommended the symbol as the inline title at all times, which costs no space. The agent added the sector to the screen reader's label. Aitor chose that option after seeing it rendered.
  - **Error states:** after the code review, Aitor asked for a less explicit route error, and for a deep link to an unknown stock to open Stocks rather than an error screen. The agent explained that the route error appears only when a screen fails while rendering, so it became a generic "Something went wrong", and the not-found state was removed.
  - **Details Aitor caught on the cards:**
    - the sparkline's spacing against the price on narrow rows, and smoother lines;
    - the star's filled and outline sizes, and the monogram's aspect ratio;
    - the chart's cursor and time chip, and the skeleton line's width;
    - a compact iOS tab bar;
    - keeping one row layout at the largest text sizes.
- **Suggestions accepted, changed or declined, and why:**
  - **Accepted from the agent:**
    - no undo in the Watchlist;
    - the designer's revised artboard list, later cut to four once the cards covered the rest;
    - "Stocks" for the first tab, after Aitor named the app Markets;
    - marks instead of red and green in the capsule. Aitor had asked whether red and green should mark the states, and the agent advised against it, because both colors mean performance, red overstates a problem that fixes itself, and the pair is the one color-blind users confuse most.
  - **Declined:** the agent's proposal to replace the reconnecting dot with a spinner. Aitor kept the pulsing dot.
  - **Product designer's review:**
    - Aitor had every visual and text fix applied, but kept the single-line larger text, the tight iOS title and the empty Watchlist text.
    - The agent checked two findings, the swipe's contrast in dark and the cover icon, and found them not to apply.
    - Aitor suggested moving the Android swipe to the other side, to avoid the back gesture. The agent explained that the gesture works from both edges, so drags from the edge zone are ignored instead, with a spike check.
  - **Motion designer's review:**
    - Aitor noticed that the skeleton's fade felt instant in the demo and had the question added to its brief. The motion designer traced it to the curve, and the fade became linear.
    - Aitor approved its twelve other findings, including the Watchlist row sliding out and the swipe's hysteresis.
  - **Product manager's review:**
    - It found that the row star's removal and the tint were never recorded as decisions, and that the watchlist store came after the plans that need it.
    - It also found gaps in the hand-offs, a cold-start path that contradicted itself, error states that couldn't be tested, and empty-state text that pointed to a star rows no longer have.
    - Aitor approved every finding with the agent's five recommendations. That included keeping "Watch" and "Unwatch" on the swipe rather than its "Add" and "Remove", because "Remove" on a Stocks row could read as deleting the stock.
  - **Staff engineer's review:**
    - It verified versions, APIs and presets, and found five things the spec had wrong or that couldn't be built as written: number formatting on iOS, Victory's morph, the Android selector, haptics on Android 12 and earlier, and the gesture wiring.
    - Aitor approved every fix with the agent's two recommendations: a header render per matched point, and leaving the Android selector to the spike.
  - **Code reviewer's review of the branch:**
    - It found Decision 8 out of date after the staff engineer's fixes, the two specs disagreeing on a range that fails while connected, and points where the spec replaced plan 000 without saying so.
    - Aitor accepted every finding with the agent's five recommendations: Decision 11 for the names, the design spec in `CLAUDE.md`'s order of authority, a number-formatting record written in plan 003, the realtime rule updated in plan 005, and "Añadir" and "Quitar" kept in Spanish, because they match the Spanish menu items.
- **AI mistakes caught:**
  - **The directions page:** the agent's first comparison had no visual previews, and the first previews failed because the component bundle wasn't published. Aitor caught both.
  - **"Bolder":** the agent read Aitor's request for a bolder direction as heavier type. Aitor clarified that it meant more personality.
  - **The exploration write-up:** the agent committed it with its image strips, then removed it in a new commit. Aitor asked for both commits to be dropped, so it never reached the history, and for nothing to be rushed while the design system was still being refined. From then on, the agent waited for Aitor's go-ahead before each task.
  - **The cover:** while reworking the overview, the agent changed the brand cover without being asked. Aitor had it restored.
  - **The chart's edge:** the chart left a blank strip at the screen's right edge in the design system and the mockups. Aitor caught it, and the line and fill now reach the edge.
  - **Errors in the spec caught by reviewers:**
    - the sample change of "+1.24%", which rounds to +1.25%, found by the product manager;
    - `formatToParts` on iOS and Victory's `animate`, found by the staff engineer.

    All were fixed before any code depended on them.
