# 006: Markets list

| | |
|---|---|
| Status | Done |
| Date | 2026-11-28 |
| Scope | The Stocks screen: the list checks that plan 003 moved here, live rows with sparklines on Legend List, the swipe to watch with the watchlist store, the status capsule, every list state, the route error view, gallery sections, the first profile with the `perf-check` skill, and the first release builds |
| Depends on | [000 Approach](000-approach.md), [002 Design spec](002-design-spec.md), [003 Foundation](003-foundation.md), [004 Contracts and mock server](004-contracts-mock-server.md), [005 Realtime client](005-realtime-client.md) |
| Branch | `plan/006-markets-list` |

## Context

Plan 005 left the app's market client in place: `QuoteStore` with its `headline`, `stats` and `tail` slices, `MarketStream`, health and the capsule's state machine in `core/status`, the query hooks in `core/api`, and `createTestMarket()` for component tests. No product screen shows any of it yet. Stocks and Watchlist render an empty scroll view under their native headers, and the gallery's "Live data" section shows the market as text.

This is the first plan that renders product UI. It builds against:

- **The spec:** [`ux-foundations.md`](../docs/design/ux-foundations.md) sections 1, 2, 5.1, 5.3 to 5.5, 6 and 7, with section 4 where the Watchlist shares Stocks' rows; [`motion.md`](../docs/design/motion.md) sections 3 and 5 and moments 4.1, 4.3, 4.8 and 4.9; [`tokens.md`](../docs/design/tokens.md); and the Stocks mockups and the `stock-row`, `status-capsule`, `skeleton` and `empty-states` cards in [`exports/`](../docs/design/exports/).
- **Plan 002's decisions:** the capsule above the tab bar (Decision 2), rows that update in place with no tint (Decision 9), the watched star and the swipe to watch (Decision 10), and colored change text (Decision 11).
- **The hand-offs this plan receives:**
  - [plan 002](002-design-spec.md#hand-offs-to-later-plans): the watchlist store, the swipe and the watched star, exported from `features/watchlist`; the first profile with a full screen of sparklines on Android, which hides the sparklines if it misses the goals; the skeleton's fade as an opaque overlay inside each cell; the capsule; and the sparkline's tail;
  - [plan 003](003-foundation.md#hand-offs-to-later-plans): the list checks as this plan's first task, the route error view, the gallery's redirect in a release build, and one Android release cold start as plan 010's startup baseline; and `CapsuleSlot`, which sits 8 points or dp above the tab bar, measured on Android by `TabContent`;
  - [plan 004](004-contracts-mock-server.md#hand-offs-to-later-plans): sparklines from the reference, the points after it and the live price; `HIDE=*` reaching the empty list; flows that find rows by label, because the order follows market cap; and the BRK.B row opening `asset/BRK-B`;
  - [plan 005](005-realtime-client.md#hand-offs-to-later-plans): the capsule's component from `useCapsule()`, `useAnnouncement()` and `useSetCapsuleInset()`; the stale marks from `useStale()`; skeletons that shimmer or hold still; visible ids held through `useQuoteSubscription` and watched ids held from the root layout; readers on hidden screens; pull to refresh through `useReconnectNow()`; `useFullScreenState` only while focused; press-in prefetch through `usePrefetch()`; the order kept through refetches; `unknown_asset` refetching the list; the route error view's error callback; the sparkline's gap; the same-commit test; and release builds on both devices.

**Size.** [Plan 000, section 11](000-approach.md#11-plan-sequence) sizes this plan as medium. Plans 002, 003 and 005 have since moved the list checks, the watchlist store, the swipe, the route error view and the first release builds into it. The long-press menus and the iOS preview move to plan 008, as Non-goals describes, which brings this plan to a large medium and plan 008 from small to medium.

## Goal

Stocks opens on skeleton rows that fade into a live list ordered by market cap, where each row's price, change and sparkline update in place, a swipe toward the trailing edge watches or unwatches a stock with haptics, and the status capsule explains any connection problem while every price is marked stale. Every state in `ux-foundations.md` section 2 is reachable through the mock server's switches and checked on the iOS simulator and the Android emulator. The list checks pass on an Android release build, and the first profile shows a tick re-rendering only the rows whose asset changed.

## Non-goals

- **Long-press menus and the iOS preview,** in plan 008. They are planned polish ([plan 000, section 12.2](000-approach.md#122-planned-polish)); the brief's "star and see it reflected" is met here by the swipe and the screen-reader action, and from plan 007 by the header star. Plan 008 needs the same menu with "Remove from Watchlist" and its slide-out, and its preview can draw plan 007's chart. The recycled-row check here still includes a long-press, so a conflict between the menu and the swipe shows now (Decision 1).
- **The Watchlist tab:** its order, empty state and the removal flow, in plan 008. This plan builds the store, the shared row and the swipe with its `remove` variant, checked in the gallery.
- **The detail screen and its header star,** in plan 007. Tapping a row opens the existing detail route; its title, "BRK.B" for `asset/BRK-B`, arrives with plan 007's header.
- **Watchlist rows animating in and out,** plan 008's nice-to-have check.
- **VoiceOver itself, and motion and haptics felt on a physical phone,** in plan 009. VoiceOver doesn't run in the iOS simulator, so iOS is checked through the accessibility tree here.
- **Search, sorting and opening offline with the last list,** nice-to-haves in [plan 000, section 12.3](000-approach.md#123-nice-to-haves).
- **A right-to-left language.** The layout follows the right-to-left conventions, and the gallery shows one mirrored row.
- **The QA flows and the performance check against every goal,** in plan 010. This plan adds the `perf-check` skill and the first profile.

## Decisions

### 1. The checks open the plan, on the list's first cut

**Decision:** the first task installs the libraries and builds the list's first cut on the real stream: recycled rows in the grouped card with the monogram, symbol, name, price, change and sparkline, a bare pan that moves the row and resets on recycling, a tap that opens the detail route, and a long-press: a one-action `Link.Menu` on iOS and a logged long-press on Android, kept behind `__DEV__` until plan 008's menus replace them, so the features that ship stay the same on both platforms. Every check plan 003 moved here runs on it before later code depends on those libraries, and the first cut then grows into the finished row.

| Check | Pass when | Fallback | Result goes to |
|---|---|---|---|
| Fast scrolling, Android release build | Ten flings through the full list of 40 stocks with live prices and one Skia canvas per row show no blank rows in a screen recording; the native profiler's late frames stay within a few percent of a run with sparklines hidden, since emulator timings measure the Mac | In order: Legend List's `drawDistance` and size estimates tuned; the sparkline's live point following the price at most once every few seconds; sparklines hidden, as plan 002 recorded. If Legend List itself misses, the list moves to FlashList v2 behind `StockList` | Records 0001 and 0004 |
| Pull to refresh under the iOS large title | The spinner appears above the large title, which follows the pull and settles back with no jump; once the refresh ends, the top scroll-edge effect no longer covers the caption; on Android the indicator shows under the top app bar in the theme's colors | Legend List's `refreshControl` prop with React Native's `RefreshControl` | Record 0001 |
| The iOS tab bar's scroll-edge appearance | Content scrolling under the glass tab bar shows the system's scroll-edge effect, as with a plain `ScrollView` | Make Legend List's scroll view the screen's first descendant through `renderScrollComponent`; otherwise record the difference, since `disableTransparentOnScrollEdge` has no effect from iOS 26 | This plan's Outcome |
| One recycled row | After scrolling far enough that rows are reused, on one row: a tap opens detail, a swipe moves only the row, a long-press opens the menu on iOS and logs on Android, and a vertical drag scrolls; none triggers another; a row reused after a swipe shows no offset, and a reused row never keeps another position's card corners | The swipe's activation and failure offsets are tuned; the menu moves to the row's inner view | This plan's Outcome |
| The swipe and Android's back gesture | With gesture navigation, at the default and highest back sensitivity, drags that start 10, 20 and 30 dp from the screen's edge trigger back and never move the row, and drags from 40 dp swipe it | The row ignores drags that start within 32 dp of the leading edge, the card's margin plus the row's padding, through a negative leading `hitSlop` | This plan's Outcome |
| Icons on Android | The icon component from Decision 15 draws the watched star filled on a recycled row's first frame and on a cold start's first frame, and at 200% font scale grows with the text up to 1.5 times its size, inside its box | Larger boxes sized from the font scale | This plan's Outcome |
| A theme switch reaching recycled rows | Switching the system appearance while the list runs, then scrolling, shows every row, recycled ones included, in the new theme: card, text, tones, sparkline colors and the refresh control | Record 0005's fallback, plain `StyleSheet` with a small theme hook | Record 0005, check 2 |
| Release builds | Both devices run a release build with live prices on screen and a socket in the server's log, through plan 005's cleartext configuration; `markets://gallery` opens Stocks; one Android release cold start is recorded with `adb shell am start -W` | A failure in the cleartext plugin is fixed there and its test extended | This plan's Outcome, and the baseline in plan 010's hand-off |

- **The checks run where their answer is used,** as [plan 003, Decision 1](003-foundation.md#1-each-check-runs-where-its-answer-is-used) decided, on the real stream and the real list.
- **Each fallback changes one component,** so a failed check costs no rework in the rest of the plan.
- **The Android release build is profileable:** a release-only config plugin adds `<profileable android:shell="true"/>`, which Argent's native profiler needs to capture call stacks.
- **The first cut is the finished app's structure:** `GestureHandlerRootView` wraps the tabs and the capsule's slot in the root layout, since Gesture Handler 3 requires it and the app had no gestures before.

**Considered:** a separate checks screen like plan 003's, removed before merge. The checks need the real list's recycling and insets, so a separate screen would duplicate the list and then be deleted.

### 2. One list component, with recycled rows whose parts read their own data

**Decision:** `StockList` in `features/markets` wraps Legend List v3 from `@legendapp/list/react-native` with `recycleItems`, `keyExtractor` returning the asset's id, and `renderItem` returning `<StockRow asset={item} position={…} />`, as v3 requires for rows with hooks. Its data is the ordered array of `ListedAsset`, which changes only when the list's order or content does (Decision 9), so a tick never re-renders the list.

```
StockRow (asset, position)            static: card slice, monogram, symbol, name
└─ WatchSwipe (id, resetKey=id)       pan, action layer, haptics; resets when the id changes
   └─ RowA11y (id) { children }       the one accessible element: label, live value, actions
      ├─ Monogram (symbol, id)
      ├─ Identity (symbol, name) ─ WatchedStar (id)          useIsWatched
      ├─ Sparkline (id, series)                              useLiveQuote, useQuoteTail, useStale
      └─ PriceColumn (id, precision)                         useLiveQuote, useDayChange, useStale
```

- **Each part reads only what it shows.** A price tick re-renders that row's `RowA11y`, `PriceColumn` and `Sparkline`; a star change re-renders `WatchedStar` and `RowA11y`; a stale change re-renders the parts that read `useStale()`. `StockRow` creates the parts and passes them to `RowA11y` as `children`, so the accessible wrapper re-renders on a tick without re-rendering them. Static parts take props from the asset and never subscribe.
- **One accessible element per row.** `RowA11y` carries the button role, the label, the value built from the live price, the change, the watched state and the stale flag, and the watch action. The swipe's action layer and every measuring text are hidden from screen readers, so the tree has exactly one element per row.
- **Recycling-safe:** every hook is keyed by the row's `id`, and a recycled row reads its new id in the same render, as plan 005's hook tests show. Each part with local state resets from its own `resetKey={id}` in a layout effect, skipped on first mount: the swipe's offset, armed state, icon scale and shown action; the watched star's scale, opacity and pending pop; and the sparkline's fade, dropping the old path. Legend List's `useRecyclingEffect` runs after commit, and again when its callback or the item changes, so a commit or a refetch could otherwise reset a row mid-return.
- **The grouped card in a recycled list:** each cell draws its slice of the card: `surface`, 16-point margins, `radius-card` on the first cell's top corners and the last cell's bottom corners from `position`, `overflow: 'hidden'` and `borderCurve: 'continuous'` on iOS, clipping the swipe's action, the row's content and the ripple. Each row but the first draws its separator at its top edge inside the moving layer, from the text column to the card's end edge, in `separator` at a hairline, so separators move with the swipe. No `ItemSeparatorComponent`, which wouldn't.
- **One component for both lists:** `StockList` takes its assets and a `variant`, `stocks` or `watchlist`, which picks the swipe's action; plan 008 renders the Watchlist with it.

**Considered:**

- **Ids as the list's data,** with rows looking up their asset in a map. The asset changes only on a refetch, so passing it as the item costs nothing on ticks.
- **One component reading every hook,** which re-renders the whole row, monogram and gesture wrappers included, on each tick.
- **`useRecyclingEffect` for the resets,** as plan 002's hand-off named it, set aside for the reason above.
- **`recycleItems` off,** which mounts fresh rows while scrolling. Rows are recycling-safe and recycling is the point of the fast-scrolling check; plan 008 decides for the Watchlist.

### 3. The list holds the rows Legend List reports as visible, while its screen is focused

**Decision:** `StockList` collects the ids from `onViewableItemsChanged` in a ref and commits them to state at most once every 250 ms, matching the stream's batching window, and when scrolling ends. It calls `useQuoteSubscription(visibleIds, isFocused)` with `useIsFocused()` from Expo Router. Legend List counts a row as visible as soon as any part of it is on screen, its default.

- **A fling re-renders the list at most four times a second,** and the stream subscribes only the rows it settles on.
- **Rows drawn beyond the viewport** show the last price in the store, seeded by the list request, and catch up from the snapshot once they're visible, within about a second.
- **Focus follows navigation:** pushing the detail screen or switching tabs blurs the list, which releases its ids; the detail screen and the watched ids keep their own holds.

**Considered:**

- **Committing on every viewability change,** which re-renders the list for each row crossing the edge during a fling, on the thread that drives the list.
- **Each row holding its own id through Legend List's `useViewability`,** which puts subscription state in every recycled row, against plan 005, Decision 1's split between the list, which knows visibility, and the rows, which only read.

### 4. Sparklines: one Skia canvas per row, curved with d3-shape's monotone curve

**Decision:** each row draws its sparkline in its own `Canvas` from `react-native-skia`, the 2.x line [record 0004](../docs/decisions/0004-charts.md) chose, as one path stroked at 1.6 points with round caps in the tone of the day's change, inset by half the stroke so peaks aren't clipped. d3-shape's `line()` with `curveMonotoneX` writes the curve through a small adapter into Skia's `PathBuilder`, which 2.15 uses because its paths are immutable, mapping `bezierCurveTo` to `cubicTo`. The sparkline uses the same curve as plan 007's Victory chart and never overshoots the real high or low.

- **Rebuilt only when its inputs change:** the series, the tail, the live price and the size. A tick rebuilds one path of about 75 points, well under a millisecond.
- **The y-range** spans the line's own low and high, so a live price beyond them rescales the line, as the chart does.
- **The canvas stays non-opaque,** so the row's ripple and the skeleton's fade show through it.
- **Hidden from screen readers;** the change already says which way the day went.
- **The fallbacks** are Decision 1's, in order.

**Considered:**

- **One canvas for the whole list,** drawing every sparkline in one surface. It would have to follow scrolling, recycling and insets by hand.
- **react-native-svg,** which redraws more slowly on live updates, especially on Android, as record 0004 found for charts.
- **A hand-written monotone curve,** about 30 lines of Fritsch–Carlson, a generic problem a library already solves.
- **Victory Native for the sparkline,** whose axes, scales and gestures a 46-point line doesn't use, and which plan 007 validates first.

### 5. A sparkline always draws the reference, the fetched series, the tail and the live price

**Decision:** a pure `sparklineSeries` in `features/markets/sparkline` assembles the points, as plans 004 and 005 handed off:

1. the 24-hour reference at `reference24hTs`;
2. the list's fetched points after it, at `start + i × step`, dropping any at or before the reference, which trims the line when the reference moves;
3. the tail's points after the last fetched point;
4. the live price, at the later of its last change and the last point's time, so the line never runs backward.

- **A gap is drawn as one segment.** The list's points are 20 minutes apart, so a gap shorter than that joins the live price within about 0.6 points of a 46-point line. After more than 5 minutes away, the line may join its last point to the live price for the moment before the refetched series lands.
- **A new series cross-fades in** over the old one in the same canvas, over `duration.standard` with `easing.fade`, driven by a shared value, only when the series object changes. TanStack Query's structural sharing keeps that object when the data is the same, so a pull to refresh with unchanged data dissolves nothing. A recycled row never fades from another stock's line.
- **The spec changes to match** for sparklines only, shown to Aitor before it's committed: `ux-foundations.md` section 5.3's background bullet reads "…each new line replaces the old one in one cross-fade over `duration.standard`. The chart holds its earlier line until then; a sparkline, whose points are 20 minutes apart, joins its last point to the live price." Plan 007's chart keeps its hold.
- **Tests** cover the order of the parts, the trimming, the tail after the series, the live point's time, a single point, a flat line and four-decimal prices.

Aitor chose this over holding the earlier line after a long absence, which the motion designer proposed and the staff engineer and product manager advised against.

**Considered:** holding the earlier line while the refetch after a gap is in flight, as plan 005 handed off. It adds a subscription to the list's fetching state and local state to every recycled sparkline for a moment after long absences.

### 6. The swipe is a custom pan on Gesture Handler 3 and Reanimated

**Decision:** `SwipeRow` in `ui/gestures` is a pan from Gesture Handler 3's `usePanGesture` on a `GestureDetector`, with `maxPointers: 1`, driving shared values on the UI thread, following `motion.md` 4.3. Its math lives in a pure `swipeMath` module that returns the offset and which haptic to play, so the arming and commit rules are unit-tested.

- **Activation:** `activeOffsetX` of 12 points toward the trailing edge, one constant the offset math also subtracts, and `failOffsetY` of ±10, so vertical scrolling always wins. From activation the row follows the finger 1:1, offset by the activation distance, so it doesn't jump. A row caught mid-return resumes from its current offset, inverting the resistance above 88.
- **The cap:** the action is fully shown at its width, about 88 points; for a finger `d` points past it, the row moves `20 × (1 − e^(−d/80))` points further.
- **Arming:** at 88 points, disarming below 80, detected only in the active gesture's `onUpdate`, so the return never fires a haptic. Each change plays `swipeThreshold` from the worklet and springs the action's icon to 1.15 or back with `spring.pop`.
- **Release in Stocks:** the row springs home with `spring.swipeReturn`, taking the row's own velocity, the finger's velocity times the slope of the resistance, and only toward home. A release while armed plays `toggleOn` or `toggleOff` from the release worklet in the same frame, then calls `onCommit` through `scheduleOnRN`. A cancel, from the system, a scroll or a second finger, springs home with no commit and no haptic. The store and any toggle helper never play a haptic.
- **The shown action** is a shared value set at activation and frozen at commit, released once the row covers the action again, so the revealed action keeps showing what was just done and the commit haptic matches it.
- **The action layer:** a full-width `accent` layer under the opaque row, which slides over it, clipped by the card slice. The icon sits above the label, in `on-accent`, centered in the revealed width by a transform. The layer is hidden from screen readers.
- **The `remove` variant,** for plan 008: a commit slides the row to the trailing edge over `duration.standard` with `easing.out` from its current offset, disables the gesture, and calls `onExited` once the timing finishes. It keeps showing "Remove" while it leaves. Under reduced motion it's removed at release. The gallery checks it.
- **Direction:** toward the trailing edge, from `useLayoutDirection()` in `ui`, which defaults to `I18nManager.isRTL` and which the gallery's right-to-left row overrides, since React Native doesn't mirror transforms.
- **One active swipe per list,** through a shared slot; another row's swipe can't start while one returns.
- **Android's back gesture:** the system takes a drag within its back-gesture inset, about 30 dp by default, before the row's 12-point activation, so the row needs no rule of its own unless Decision 1's check shows otherwise.
- **Reduced motion:** the row still follows the finger and returns over `duration.fast` with `easing.out`. The icon doesn't scale; it shows at 0.6 opacity until armed and at 1 when armed, so arming still has a visual.

`ui/gestures` holds the generic gesture and its math, and `features/watchlist` exports `WatchSwipe`, which gives it the watch and unwatch actions, their labels and icons, the store toggle and the screen-reader action.

**Considered:** Gesture Handler's `ReanimatedSwipeable`. It snaps open and stays open, with linear friction and fixed thresholds, while the spec asks for a row that always springs home, an exponential cap, arming with hysteresis and haptics from the worklet, and an activation offset subtracted from the travel.

### 7. The watchlist store: Zustand's `persist` on MMKV, validated on every load

**Decision:** `features/watchlist/store.ts` builds a Zustand v5 store with `persist`, as [record 0003](../docs/decisions/0003-client-state.md) decides:

- **State:** `{ ids: string[] }`, newest first, so the Watchlist's order is the array's order.
- **Actions:** `toggle(id)`, `add(id)` and `remove(id)`, each a synchronous update that `persist` saves at once.
- **Hooks:** `useIsWatched(id)`, a boolean selector, so starring one stock re-renders only that row's star and accessible element; and `useWatchedIds()`. The store's `getState` and `subscribe` serve code outside React.
- **Saving:** under the key `watchlist`, through `createJSONStorage` over a three-function MMKV adapter in `core/storage`, whose `getItem` returns `getString(key) ?? null`. MMKV is synchronous, so the store is hydrated when it's created and stars show on the first frame.
- **Validation in `merge`,** which runs on every load: it parses whatever was saved with a Zod schema, keeps valid ids once each in their order, and starts empty otherwise. Zustand calls `migrate` only when a saved version differs from the current one, so a corrupt value at the current version would otherwise reach the store unchecked.
- **`version: 1`,** with `migrate` for real version steps, starting with version 0's.
- **Tests** build the store through a factory with an in-memory adapter, because hydration happens at creation, and cover saving, loading on the first render, toggling, the order, migrating from version 0, a bad shape at the current version, a missing version and malformed JSON.

**Considered:** timestamps per id, `{ id, starredAt }`, which would only re-derive the array's order until a feature such as syncing needs them; a version can add them then.

### 8. The root layout holds watched ids, and core refetches the list for an unknown id

**Decision:** the root layout renders a small `HoldWatched` component inside `MarketProvider` that calls `useQuoteSubscription(useWatchedIds())`, so watched stocks stay live for the session while `core` never imports the feature. Routes may import features, so the wiring stays in the root layout, as plan 000, section 7.6, places it.

**For an `unknown_asset`,** `MarketStream` reports the ids it refused through an `onRefused` listener, and `createMarket` invalidates the list query when one of them is still in the cached list, so its row hides after the refetch while the id stays in storage, as `ux-foundations.md` section 4 asks. The stream resets refused ids per connection and never resends them, so this refetches at most once per connection.

**Considered:**

- **Passing a source of watched ids into `createMarket`,** which holds them without React. It adds a second way to hold ids beside `useQuoteSubscription`, which already holds new ids before releasing old ones.
- **Refetching on every refused id,** which would refetch on each reconnect while a stored id the market no longer has stays in the watchlist.

### 9. The order is set at launch and on pull to refresh, and kept through other refetches

**Decision:** a pure `keepOrder(current, incoming, adopt)` in `features/markets` returns the ids in the order the list shows. With no current order, an empty one, or `adopt` set by a pull to refresh, it takes the server's market-cap order. Otherwise it keeps the current order, drops ids the response no longer has and appends new ones at the end. The Stocks screen derives the order during render, keeping the previous data and order in state and recomputing when the data changes, so new data never shows in the old order for a frame.

- **Rows move only at launch and on pull to refresh,** at once, with no motion, never on the refetch after a long absence, as `ux-foundations.md` section 2 says.
- **Tests** cover each case, including an id that leaves and returns, and `HIDE=*` followed by a reset.

**Considered:** sorting by market cap on every refetch, which reorders rows under the user's finger after a long absence; and keeping the order in an effect, which shows one frame of the new data in the old order.

### 10. Pull to refresh reconnects, then refreshes the way the screen's state needs

**Decision:** a pull always calls `reconnectNow()`, then:

- **With rows on screen,** `useRefreshAssetList()` in `core/api` fetches the list once through `fetchAssetList(api, signal)`, the same validating and seeding function the query uses, exported from `queries.ts`, and writes it to the cache with `setQueryData`. Success adopts the new order (Decision 9) and cross-fades changed sparklines in the same commit that ends the spinner. A failure while the stream is live, which `RequestError.whileLive` records, posts "Couldn't refresh" through `usePostNotice()` in the commit that ends the spinner, and keeps the rows. A failure while the stream isn't live ends the spinner with no notice, because the capsule already explains the outage; prices catch up from the snapshot when the stream is back, and the series and order stay until the next pull or the refetch after a long absence.
- **With skeletons, the error view or the empty view on screen,** a pull calls the query's `refetch()`. The spinner ends once the request completes or pauses, and skeletons and the capsule stay while it waits.
- **The spinner's upper bound** is the client's 10-second timeout.
- **The refresh control's colors** are set explicitly from the theme on both platforms, since Legend List's default control isn't themed.

This answers plan 005's question: a manual refresh doesn't retry before "Couldn't refresh", so the notice shows within about a second of a failure, and the person pulling can pull again.

**The spec changes to match,** shown to Aitor before it's committed: section 2's row reads "Refresh failed while connected, with data on screen"; section 5.3's table reads "A pull to refresh failed while the stream was live and data stays on screen"; and its announcements bullet reads "'Couldn't refresh' is announced each time it shows."

**Considered:**

- **`refetch()` with the query's policy for every pull,** which retries 3 times while live, so the spinner would turn for about 7 seconds before "Couldn't refresh".
- **`fetchQuery`,** which returns cached data while it's fresh, 5 minutes here, unless `staleTime` is 0, and joins a fetch already in flight with its retries.

### 11. "Try again" shows skeleton rows while it retries

**Decision:** the error while connected renders `StateView` as the list's empty component, so pull to refresh still works there. "Try again" replaces it with skeleton rows at once, shimmering after 300 ms or holding still while the capsule shows a problem, and calls `refetch()`. `useFullScreenState` is true only while the error view itself is on screen and the screen is focused, so the capsule explains any outage during the retry. The empty response sets no flag.

**Considered:** keeping the error view while the retries run, about 7 seconds with nothing visibly happening after the tap.

### 12. The capsule renders from `ui`, connected in the root layout, with its motion in the component

**Decision:** `StatusCapsule` in `ui/status` is a presentational component with `.ios.tsx` and `.android.tsx` files sharing one props type: the content to show, a mark and its text, or nothing; and `onInsetChange`. The root layout connects it inside `CapsuleSlot`:

- it maps `useCapsule().message` to a mark and a `common` string;
- it announces each `useAnnouncement()` key with `AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true })` on iOS, so a row being read isn't cut off, and `announceForAccessibility` on Android;
- it passes `useSetCapsuleInset()` as `onInsetChange`.

**The component owns the motion,** from `motion.md` 4.9, on the UI thread, while `core/status` keeps deciding what shows and for how long:

- **Entering:** it mounts 16 points low with its content at opacity 0, measures itself, reports its height plus 8 points, then rises with `spring.capsule` while its content fades in over `duration.fast` with `easing.out`, in the same frame. It reports again whenever a swap or a text size changes its height.
- **Swapping:** the content cross-fades over `duration.fast`; a mark shared by both messages stays still. On iOS the width follows with a layout transition over `duration.fast` with `easing.out`, kept under reduced motion so the width never clips the text; the full-width Android snackbar changes only its height when text wraps.
- **Leaving:** it moves down 16 points over `duration.standard` with `easing.out` while fading with `easing.fade`, keeping its last content. Only a finished leave reports 0 and drops the content. A message that arrives mid-leave re-enters from the current position with the entering tokens, so the inset never reaches 0 under a visible capsule.
- **What fades:** on iOS only the content fades; the `GlassView` and its wrapper never carry opacity. The glass mounts at `'none'` and switches to `{ style: 'regular', animate: true, animationDuration: 0.15 }` in the commit that starts the rise, and to `{ style: 'none', animate: true, animationDuration: 0.2 }` to leave, then unmounts; with no Liquid Glass, or with Reduce Transparency on, it shows the solid `surface-elevated` fallback. On Android the whole snackbar fades with its content, with `needsOffscreenAlphaCompositing` and `renderToHardwareTextureAndroid` while it animates.
- **The connecting and reconnecting dot** pulses from 1 to 0.35 and back over `duration.pulseReconnect`, 600 ms each way, with `easing.pulse`; it stops when the capsule leaves.
- **Reduced motion:** it fades over `duration.standard` with no movement, and the dot holds still at 1.

**Its look,** from `ux-foundations.md` sections 5.3 and 6 and the `status-capsule` card:

- **iOS:** about 40 points tall on one line, with the text in `capsule` and `text-primary`, the dot in `text-tertiary`, `wifi.slash` in `text-secondary` and the Live dot in `accent`; with two lines in Spanish it keeps its shape and widens its padding to 20 points.
- **Android:** a Material 3 snackbar, full width with 16 dp margins, 48 dp tall on one line and 68 on two, 16 dp of horizontal padding and 12 between the mark and the text, on `inverse-surface` with `radius-snackbar` and `shadow-overlay`, with the text in `on-inverse-surface` and the marks in `on-inverse-secondary` and `inverse-accent`.
- **Both:** text scales up to 1.5 times and two lines; never red or green.

**Its accessibility:** one static-text element whose label is the visible text, or the announcement's longer text for "You're offline" and "Can't reach the market"; the mark is hidden; no live region, so "Connecting…" stays silent; it absorbs touches, so a tap on it never opens the row underneath. It renders after `NativeTabs`, so screen readers reach it after the tabs; the spec changes to match (Spec refinements). If TalkBack on API 37 doesn't speak an announcement, the fallback is a polite live region on the text, set only for the messages the spec announces.

Lists read `useCapsuleInset()` and add it to their bottom padding and scroll indicator inset, below a base 16 points under the card, so every row stays reachable.

**Considered:** the component in a feature, which would make a feature the root layout's dependency for app-wide chrome; its motion in `core/status`, which can't import `ui/motion`'s tokens and holds no views; and Expo UI's Compose `Snackbar` on Android, which is built to be shown and dismissed with an action, while this one stays for as long as the outage, takes no action and shares its motion with the iOS capsule.

### 13. Skeletons: an opaque overlay inside each row, with one shimmer clock per screen

**Decision:** while the list has no data, `StockList` renders `SkeletonRow` placeholders with their own keys and item type, enough to fill the screen, under the caption. A `SkeletonRow` uses the row's own layout with transparent text in each slot, such as "AAPL", "Apple Inc." and "$000.00", and draws its blocks inside those slots, so placeholders match real rows at every text size.

- **Into content:** when the list arrives, every real row rendered during the fade draws the same `SkeletonRow` over itself as an opaque overlay on its own `surface`, with `pointerEvents="none"` and hidden from screen readers. One shared progress value fades every overlay from 1 to 0 over `duration.standard` with `easing.fade`, starting on the UI frame after the first real row's `onLayout` and after the price column is measured (Design › The row), then the overlays unmount. The list and its rows never carry opacity. On Android the overlay sets `needsOffscreenAlphaCompositing` and `renderToHardwareTextureAndroid` for its whole short life.
- **The shimmer:** each block clips one child about a third of the screen wide, a linear gradient through React Native 0.88's `backgroundImage` from `skeleton-highlight` at alpha 0 to opaque and back. One clock per screen in a `SkeletonProvider` moves the band's center from beyond the start edge to beyond the end over `duration.shimmer`, linear, and each block translates its child by the band's position minus its own x, measured once on layout. The band reads as a sheen crossing the blocks, every block keeps its outline, and the loop restarts with nothing lit. It flips in right-to-left layouts.
- **When it moves:** blocks show on the first frame and hold still; the band starts once loading has lasted `delay.dimLoading` and runs while the request is fetching. While the capsule shows a problem the band fades out over `duration.standard` and its clock stops, then re-enters from the start edge once a request is in flight again. During the fade into content it freezes. Under reduced motion it never runs. The clock pauses while the screen isn't focused.
- **Screen readers** get one "Loading" element, the first placeholder's only accessible content.
- **Into the error or empty view,** the placeholders go at once and the view fades in over `duration.standard`.
- **Cached data shows with no skeleton.**

**Considered:**

- **One overlay laid over the whole list,** which would have to track the iOS large-title inset, scrolling and pull to refresh, as `motion.md` 4.8 notes.
- **Fading the rows in,** which would put opacity on recycled cells and live ticks.
- **Blending each block's color toward `skeleton-highlight` by its distance from the band,** which needs no gradient, but in light mode `skeleton-highlight` and `surface` are both white, so blocks would vanish into the card one after another.

### 14. Hidden screens aren't frozen; their lists release their ids

**Decision:** nothing freezes. Expo Router 58's native stack sets `freezeOnBlur` to false whatever the option says, and native tabs never freeze hidden tabs. A hidden list releases its visible ids on blur (Decision 3), so while the detail screen or the Watchlist tab covers Stocks, only the rows of watched stocks keep rendering, each once per tick of its own asset. That meets plan 000, section 8.1's goal that a tick updates only the rows that changed, and it answers plan 005's question.

- **Plan 007 profiles** the rolling header and the scrub with about 10 watched stocks ticking under the detail screen.

**Considered:**

- **`freezeOnBlur` on both stacks,** which has no effect in Expo Router 58.
- **`Freeze` from `react-freeze` around each tab's root, frozen while unfocused,** which would suspend in the blur render itself, so the list would never render with focus off and its prices would stay subscribed while hidden; it also hides the content and can show a blank frame on return, since native tabs switch before JavaScript learns of the new focus.
- **Reads that follow focus,** a context that pauses `useLiveQuote` and its siblings on hidden screens, which adds a pause path to every hook in `core/realtime` to save renders nobody sees.

### 15. Icons go through one `ui` component, with Android's fonts embedded at build time

**Decision:** `Icon` in `ui/icons` takes one meaning, such as `watched`, `stale`, `offline` or `error`, and draws it per platform from `ux-foundations.md` section 6's table:

- **iOS:** SF Symbols through `expo-symbols`.
- **Android:** a `Text` glyph from the Material Symbols fonts, the regular and the `_Filled` 400 weights from `@expo-google-fonts/material-symbols`, embedded through `expo-font`'s config plugin, so the glyph is there on a cold start's first frame and on every recycled row. Its box is sized from the font scale, and `maxFontSizeMultiplier` caps it at 1.5 times.

`expo-symbols` on Android renders an empty view until its font loads, on every mount, and its glyph grows past its box at large text, so the check plan 002 handed over would fail by construction; this is its recorded fallback, adopted from the start. The native tabs keep `expo-symbols` through Expo Router's trigger icons.

**Considered:** `expo-symbols` on Android, for the reasons above.

### 16. The row's text grows up to about 1.3 times, then holds

**Decision:** one `rowTextScaleCap`, starting at 1.3, is passed as `maxFontSizeMultiplier` to the symbol, name, price, change and the row's icons, and the monogram and its letter scale with it. The row keeps its one line of columns at every text size, growing taller, and the cap is confirmed in the gallery at 360 dp in Spanish with LLY's price, the widest, then recorded in the Outcome. `ux-foundations.md` section 2's "at every text size" changes to "up to about 1.3 times, then holds", shown to Aitor before it's committed.

- **Why a cap:** at accessibility sizes a 15-point price grows by 1.8 to more than 3 times, wider than the space beside the monogram on a 375-point phone, and the widest symbol with its star binds before the name does.

Aitor chose the cap over a stacked row at accessibility sizes.

**Considered:** stacking the price and change under the symbol and name at accessibility sizes, Apple's recommended pattern, which scales without a cap but adds a second row layout to build, measure and check on both platforms.

### 17. Where the shared pieces live

**Decision:**

| Piece | Home | Why |
|---|---|---|
| `StockList`, `StockRow`, `RowA11y`, sparklines, skeleton rows, `keepOrder` | `features/markets` | The row reads the market's hooks and the watchlist's, so it can't live in `ui` |
| The store, `useIsWatched`, `useWatchedIds`, `WatchSwipe`, `WatchedStar` | `features/watchlist`, through its `index.ts` | Plan 002's hand-off; markets imports them |
| `SwipeRow` and `swipeMath`, `useLayoutDirection`, `SkeletonBlock` and its clock, `StatusCapsule`, `StateView`, `RouteError`, `Icon` | `ui` | Generic and free of the market |
| `Button`, on Expo UI | `ui/native` | Only `ui/native` imports Expo UI |

- **`features/watchlist` can't import `features/markets`** without an import cycle, which lint rejects, so plan 008 either composes the Watchlist screen at its route from `StockList` and `useWatchedIds()`, or moves the screen into `features/markets`.
- **`ui` components take their text as props,** already translated, including `RouteError`.

**Considered:** a third feature for the shared row, which still imports the watchlist store, so the cycle returns as soon as the Watchlist screen imports the row.

### 18. One route error view, logged through an error callback

**Decision:** `RouteError` in `ui/feedback` renders "Something went wrong" with "Try again", which calls Expo Router's `retry`, and calls its `onError` callback once per error. Every screen route file, both `asset/[id]` routes and the gallery included, exports `ErrorBoundary` rendering it with its `common` strings and `reportRenderError` from `core/logging`, which logs at `error`, since a render failure is a bug. The gallery gains a development-only "Fail this screen" control, so the view is checked here; plan 007 adds the chart's trigger.

**Considered:** a boundary in the root layout only, which would replace the tabs and headers too, against `ux-foundations.md` section 5.5.

### 19. The `perf-check` skill arrives with the first profile

**Decision:** `.claude/skills/perf-check/` holds the procedure for this app's performance checks, used now and by plans 007 and 010:

- **Commits per tick,** with Argent's React profiler on a development build, on both devices: 10 seconds of Stocks at rest, then the commit count, the components each commit rendered and their causes. The goal: each tick's commit renders only the changed rows' `RowA11y`, `PriceColumn` and `Sparkline`, never `StockList` or `StocksScreen`.
- **A fling:** commits of `StockList` at most every 250 ms.
- **Hidden screens:** with the detail screen pushed, and with the Watchlist tab open, only watched rows render, once per tick of their asset, and the hidden list holds no visible ids.
- **Frames,** with Argent's native profiler on a profileable release build: late frames on Android during flings, compared with a run with sparklines hidden, and hangs on iOS.
- **A swipe:** no React commit until release, and the release commit renders only that row's `WatchSwipe` and the stars for that id.
- **Cold start** on an Android release build, with `adb shell am start -W`.

It records each result with the build, device, OS version and date, and the README summarizes them in plan 011.

## Design

### Layout

```
apps/mobile/
  app.config.ts                    + expo-font with the Material Symbols fonts, the profileable plugin
  plugins/with-profileable.js      Android release builds: <profileable android:shell="true"/>
  jest.config.js                   + d3-shape and d3-path transformed; react-native-skia mocked
  src/
    app/
      _layout.tsx                  + GestureHandlerRootView, HoldWatched, the capsule's connection
      (stocks)/…, (watchlist)/…    every screen route exports ErrorBoundary
    features/
      markets/
        StocksScreen.tsx           the query, order, states, pull to refresh, full-screen flag
        StockList.tsx              Legend List, visible ids, insets, skeleton phase, widths
        order.ts                   keepOrder
        row/                       StockRow, RowA11y, Monogram, Identity, PriceColumn, ChangeLabel
        sparkline/                 series.ts, path.ts, Sparkline.tsx
        skeleton/                  SkeletonRow, SkeletonOverlay
        locales/{en,es}.json
      watchlist/
        store.ts, hooks.ts         the store, useIsWatched, useWatchedIds
        WatchSwipe.tsx, WatchedStar.tsx
        locales/{en,es}.json       actions, their spoken labels and confirmations
      gallery/sections/            StockRow, Sparkline, Swipe, Skeleton, Capsule, States
    core/
      realtime/MarketStream.ts     + onRefused
      market/createMarket.ts       + the list refetch for a refused id still in the list
      api/                         + fetchAssetList, useRefreshAssetList
      storage/                     + the Zustand storage adapter
      logging/                     + reportRenderError
      i18n/locales                 + the route error's and Try again's strings
    ui/
      gestures/                    SwipeRow, swipeMath, useLayoutDirection
      status/                      StatusCapsule.ios.tsx, .android.tsx, types.ts
      skeleton/                    SkeletonBlock, SkeletonProvider
      feedback/                    StateView, RouteError
      icons/                       Icon.ios.tsx, Icon.android.tsx, the meaning table
      native/                      Button.ios.tsx, Button.android.tsx
      navigation/                  + the Android app bar's scrolled color
.claude/skills/perf-check/SKILL.md
```

### Versions

The latest stable releases older than pnpm's one-day release age, pinned exactly; Expo's packages already installed stay on SDK 58.1.0's ranges.

| Package | Version | Why |
|---|---|---|
| `@legendapp/list` | 3.9.2, published 2026-11-27, with scroll-performance fixes; 3.9.1 if the release age still holds it at install | The list, [record 0001](../docs/decisions/0001-lists.md) |
| `react-native-skia` | 2.15.7 exactly, the `release-2.x` tag; peers React 19 and React Native 0.78 or later, Reanimated 4 and Worklets 0.7 or later. Its `latest` tag is 3.13.1, which Victory Native rejects, so it's never installed unpinned | Sparklines, [record 0004](../docs/decisions/0004-charts.md). Expo 58.1.0 lists the old `@shopify/react-native-skia` 2.14.0, below Victory Native 43's range of 2.15.5 to below 3 |
| `d3-shape` / `@types/d3-shape` | 3.2.1 / 3.2.0; ES modules only, transformed in Jest | The monotone curve; Victory Native 43 depends on `d3-shape` ^3.2.0 |
| `zustand` | 5.1.0; its peer dependencies are optional | The watchlist store, [record 0003](../docs/decisions/0003-client-state.md) |
| `@expo-google-fonts/material-symbols` | 0.4.55, published 2026-11-25; the two 400-weight fonts add about 2.4 MB to the Android app | Android icons, Decision 15 |
| Installed: `react-native-gesture-handler` / `react-native-reanimated` / `react-native-worklets` / `react-native-pulsar` / `expo-symbols` / `expo-glass-effect` / `expo-font` / `@expo/ui` / `expo-router` | ~3.3.0 / 4.7.1 / 0.13.0 / 1.7.0 / ~58.0.5 / ~58.0.6 / ~58.0.12 / ~58.0.30 / ~58.0.33 | The swipe, its haptics, the icons, the capsule, the button and the routes |

Skia, the embedded fonts and the profileable plugin change native code, so both development builds are rebuilt once in the first task.

### Data flow

```
useAssetList ─▶ keepOrder ─▶ StockList(assets) ─▶ StockRow(asset)
                                 │                   ├─ RowA11y ◀─ useLiveQuote, useDayChange, useStale, useIsWatched
                                 │                   ├─ PriceColumn ◀─ useLiveQuote, useDayChange, useStale
                                 │                   ├─ Sparkline ◀─ asset.sparkline + useQuoteTail + useLiveQuote
                                 │                   └─ WatchedStar ◀─ useIsWatched ◀─ watchlist store ◀─ MMKV
                                 └─ onViewableItemsChanged ─▶ ref ─▶ every 250 ms ─▶ useQuoteSubscription(visible, focused)
root layout: HoldWatched ─▶ useQuoteSubscription(watched ids)
             Capsule ◀─ useCapsule, useAnnouncement ─▶ StatusCapsule ─▶ useSetCapsuleInset ─▶ list padding
MarketStream.onRefused ─▶ createMarket ─▶ invalidate the list when the id is in it
```

### The row

- **Anatomy,** from `ux-foundations.md` sections 2 and 6: a 36-point monogram whose circle takes one of eight tokens from a hash of the id, its letter in `row-symbol` and `monogram-ink`; the symbol in `row-symbol` with the watched star 4 points after it, over the name in `row-name` and `text-secondary`, one line, truncating; the sparkline, 46 × 24 at every text size; and the price in `price-row` over the change in `change-row`, aligned to the end, with tabular figures. Card padding 16, vertical padding 12, 12 between columns and 4 between price and change make 64 points on iOS; Android centers the content in its 72 dp. Rows grow with text up to the cap in Decision 16.
- **Widths:** the list measures, once per locale and text size, with hidden texts, the price column as the widest of: the widest formatted price across the cached list plus one tabular digit; the change template, "▼ -00.00%" or "▼ -00,00 %"; and the widest price with the clock glyph and its 4-point gap. Every row takes that width, so prices align, a tick never shifts the layout, and going stale moves nothing; a price wider than the reserve grows the column for every row at once. On rows at least 380 points wide the sparkline sits 24 points from the price column, and 12 on narrower rows. Sparklines hide across the list when the identity column would be narrower than the wider of the widest symbol with its star and 8 characters of `row-name`, "Alphabet"; names truncate after that, and symbols never do.
- **The change** reads "▲ +1.25%" in `up`, "▼ -0.41%" in `down`, keeping `Intl`'s hyphen-minus as plan 003 decided, and "0.00%" in `neutral` with no arrow, from `formatPercent` and `toneOf` on `useDayChange`'s ratio, so the tone comes from the displayed value. The arrows are hidden from screen readers.
- **Stale:** the price, change and sparkline switch to `stale` at once, the change keeps its sign and arrow, and a clock glyph sits at the price's start inside the reserved width.
- **Press:** on iOS the row shows `surface-pressed` after 100 ms of press-in, or at once on a quick tap, and clears as soon as a scroll or the swipe takes over. On Android a bounded ripple in `text-primary` at 10%, Material 3's pressed layer, drawn in the foreground and clipped by the card slice. Tap opens `asset/[id]` in the current tab's stack; press-in prefetches the detail and the 1D history through `usePrefetch()`, failing silently offline.
- **Screen readers,** on `RowA11y`: the button role; the label "Apple Inc., AAPL"; the value "$187.42, up 1.25% over 24 hours", "down 0.41%" with no sign, or "$412.10, unchanged over 24 hours", then ", on your Watchlist" and ", may be out of date" when they apply, each tone a whole template so Spanish word order works; and the action "Add to Watchlist" or "Remove from Watchlist", which toggles the store, plays no app haptic, since screen readers give their own feedback, and announces "Added to Watchlist" or "Removed from Watchlist". Prices aren't live regions.
- **Right-to-left:** the row mirrors through start and end styles, prices and percentages stay left to right, the arrows don't mirror, and the sparkline keeps time flowing left to right.

### Android's app bar

`ux-foundations.md` section 2 asks Android's top app bar to change color on scroll, and this is the first screen that scrolls. The Stocks header switches from `bg` to a new `app-bar-scrolled` token, one step off `bg` and distinct from `surface`, once the list leaves its top, and back at the top. iOS keeps the system's scroll-edge effect.

### States on Stocks

| State | What renders | Capsule and flags |
|---|---|---|
| First load | Skeleton rows under the caption, shimmering after 300 ms while fetching | Nothing until the grace period |
| Loaded and live | Rows in the card, ordered by market cap | None |
| Refreshing | The native refresh control over live rows | None |
| Refresh failed while connected, data on screen | The rows stay | "Couldn't refresh" for 3 seconds, announced |
| Waiting for the connection, no data | Skeleton rows, holding still; the list loads on its own | The capsule's problem |
| Error while connected, no data | `StateView` on `bg`, with no caption, centered between the title and the tab bar: `exclamationmark.triangle` or `warning` at 48 points in `text-tertiary`, "Couldn't load the market" as a header, "Something went wrong on our side." and "Try again"; Try again shows skeleton rows while it retries (Decision 11) | `useFullScreenState(true)` while the view shows and the screen is focused |
| Empty response | `StateView` with no caption: `chart.line.uptrend.xyaxis` or `show_chart`, "No stocks to show", "Pull down to check again." and a "Check again" screen-reader action | None |
| Reconnecting, offline or unreachable | Rows with their last prices, marked stale | The capsule's problem |
| Back online | Rows; the marks clear as "Live" shows | "Live", then hidden |

`StateView` follows `ux-foundations.md` section 6: the symbol, title, body and at most one action, 16, 8 and 24 points apart, at most about 300 points wide, in balanced lines. Its button is Expo UI's: on iOS the bordered prominent style at the large control size, tinted `accent` with its label in `on-accent`, since the system's white label on the dark theme's accent reaches only 3.22:1; on Android a filled Material 3 button with `accent` and `on-accent` passed explicitly.

### Microinteractions

From `motion.md`, with the motion designer's review.

| Moment | Motion | Haptic | Reduced motion |
|---|---|---|---|
| A tick in a row, 4.1 | None; price, change and sparkline update in place in one commit | None | The same |
| Stale marks | Switch at once | None | The same |
| Row press | iOS highlight after 100 ms or at once on a quick tap; Android's bounded ripple | None | The same |
| The swipe, 4.3 | 1:1 after a 12-point activation, capped at 88 with resistance, arming at 88 and disarming at 80 with the icon at 1.15 by `spring.pop`, home with `spring.swipeReturn` from the row's velocity | `swipeThreshold` per arm and disarm; `toggleOn` or `toggleOff` on a committed release | Follows the finger; the icon at 0.6 opacity until armed, then 1; returns over `duration.fast` |
| The `remove` variant | Slides to the trailing edge over `duration.standard` with `easing.out` | `toggleOff` on release | Removed at release |
| A recycled row | Resets with no animation or haptic | None | The same |
| The watched star after a swipe, 4.3 | Starts `delay.starPop` after the release frame; from 0.4 to 1 with `spring.pop`, peaking at about 1.076 on iOS and 1.056 on Android, opacity over `duration.fast` with `easing.out`; removing shrinks to 0.4 and fades over `duration.fast` with `easing.out` after the same delay, then unmounts | None beyond the toggle | Opacity only, after the same delay |
| The star from anywhere else | Switches at once | None | The same |
| Skeleton into rows, 4.8 | The overlay fades over `duration.standard` with `easing.fade`; the band freezes | None | The band never runs; the fade stays |
| Skeleton into the error or empty view | The view fades in over `duration.standard` | None | The same |
| A sparkline's new series | Cross-fades over `duration.standard` with `easing.fade`, only when the series changed | None | The cross-fade stays |
| The capsule, 4.9 | As Decision 12 | None | Fades with no movement; the dot holds still |
| Pull to refresh | The native control; the new order and the sparkline fades land in the commit that ends it, and rows move at once | None from the app | The system's |

The watched star animates only on the row the user swiped: the release worklet writes `{ id, committedAt }`, the next star change for that id consumes it, and the recycle reset and any new swipe clear it. A mount, a recycle, a menu, another screen or another row switches the star at once.

### Strings

New keys, against [`ux-foundations.md`, section 7](../docs/design/ux-foundations.md#7-content-direction); the Spanish strings are proposals for Aitor to review.

| Namespace | English | Spanish |
|---|---|---|
| `markets` | Simulated market · 24-hour change | Mercado simulado · Variación en 24 horas |
| `markets` | Couldn't load the market / Something went wrong on our side. | No se pudo cargar el mercado / Algo salió mal por nuestra parte. |
| `markets` | No stocks to show / Pull down to check again. / Check again | No hay acciones que mostrar / Desliza hacia abajo para comprobarlo de nuevo. / Comprobar de nuevo |
| `markets` | {{name}}, {{symbol}} | {{name}}, {{symbol}} |
| `markets` | {{price}}, up {{percent}} over 24 hours / {{price}}, down {{percent}} over 24 hours / {{price}}, unchanged over 24 hours | {{price}}, sube un {{percent}} en 24 horas / {{price}}, baja un {{percent}} en 24 horas / {{price}}, sin cambios en 24 horas |
| `markets` | , on your Watchlist / , may be out of date / Loading | , en tus Favoritos / , es posible que no esté actualizado / Cargando |
| `watchlist` | Watch / Unwatch / Remove | Añadir / Quitar / Quitar |
| `watchlist` | Add to Watchlist / Remove from Watchlist | Añadir a Favoritos / Quitar de Favoritos |
| `watchlist` | Added to Watchlist / Removed from Watchlist | Se añadió a Favoritos / Se quitó de Favoritos |
| `common` | Something went wrong / Try again | Algo salió mal / Reintentar |

### Spec refinements

The build refines the spec in these places, each shown to Aitor before it's committed, in the task that needs it:

| Where | Change | From |
|---|---|---|
| `ux-foundations.md` §1 | "Full-screen error states appear only when there is nothing to show" | Product designer |
| §2 Layout and Prominence | Android's app bar uses `app-bar-scrolled` once the list scrolls | Product designer |
| §2 States, §5.3 table and announcements | "Couldn't refresh" only for a failure while connected (Decision 10) | Product manager |
| §2 Accessibility | Focus order: title, caption, rows, the tabs, then the capsule; the screen-reader action's confirmations | Product designer |
| §2 Largest text sizes | Up to about 1.3 times, then holds (Decision 16) | Aitor |
| §5.3 Returning from the background | The sparkline wording in Decision 5 | Aitor |
| §6 Sparkline and Icons | The list-wide hiding rule and its threshold; the swipe actions' icons: `star.fill` for Watch and `star.slash` for Unwatch and Remove on iOS, an outline `star` for Watch and a filled `star` for Unwatch and Remove on Android; the empty market's symbol | Product designer |
| §6 Swipe action | The label in a new `action-label` style, 13/18 at 600, up to two lines within 88 points | Product designer |
| `tokens.md` and `tokens.json` | `surface-pressed`, light `#ECEEF1` and dark `#22262E`; `app-bar-scrolled`; their contrast rows | Product designer |
| `motion.md` §4.3 | Under reduced motion, the swipe icon's opacity marks arming, and the star keeps its delay | Motion designer |
| `motion.md` §4.9 | The width transition stays under reduced motion | Motion designer |

### Gallery

Sections for this plan's shared components, each in light and dark and the device's language:

- **Stock row:** live, watched, neutral, stale, pressed, skeleton and a right-to-left row; a control that marks prices stale; and a width control at 296, 311 and 343 points of content, to check the sparkline-hiding rule and the largest text without switching devices.
- **Swipe:** one interactive row in each variant, with a log of the haptics it played.
- **Sparkline:** up, down, neutral, stale, a single point, a flat line, and a control that replaces the series to show the cross-fade.
- **Skeleton:** a list loading, with controls to hold the band and to start the fade.
- **Status capsule:** every message from `StatusCapsule`'s props, with controls to show, swap and hide it; the "Live data" section shows the real one for comparison.
- **States:** the error and empty views, the route error view, and "Fail this screen".

### Tests

| Module | Covers |
|---|---|
| Watchlist store | Saving, loading on the first render, toggling, the order, migrating from version 0, a bad shape at the current version, a missing version, malformed JSON |
| `keepOrder` | Adopting at launch and on refresh, keeping the order otherwise, ids leaving and returning, an empty order |
| `sparklineSeries` and `sparklinePath` | The order of the parts, trimming at the reference, the tail after the series, the live point's time, a single point, a flat line, four decimals; the path through a recording context, never leaving the y-range |
| `swipeMath` | The offset after activation; the cap's resistance staying below 108 points after 10,000 points of travel; arming at 88 and disarming at 80; the haptic for each arm, disarm, armed release, unarmed release, cancel and recycle, and none for a finger held near the threshold; the release velocity; resuming mid-return above 88; the direction in right-to-left |
| `SwipeRow` | The shown action held from commit until covered; the `remove` variant's `onExited`; a new `resetKey` resetting every value, and the same key re-rendering at commit leaving the return alone; reduced motion |
| `WatchedStar` | The pop after a swipe with its delay and peak; the exit, then unmount; switching at once otherwise; reduced motion |
| Rows, through `createTestMarket()` | Name, symbol, price and change on the first render; a tick updating them; a volume-only tick rendering nothing; a recycled row showing its new asset in its first render; the stale glyph and value; exactly one accessible element, with its label, value and action; the action toggling the store; pressing BRK.B navigating to `/asset/BRK-B` |
| The same commit, `ux-foundations.md` 5.1 | A Stocks row and the same row as the Watchlist renders it, for one id: one tick shows the new price and change in both in the same commit, and a star from one shows in the other in the same render. Plans 007 and 008 add the detail header and the preview |
| `StockList` | Holding the visible ids while focused, committing them at most every 250 ms, and releasing them on blur |
| `StocksScreen` | Skeletons then rows; the empty and error views; Try again showing skeletons; the full-screen flag only while the error view shows and the screen is focused; a refresh failure while live posting the notice, and one while not live posting none; a refetch keeping the order and a pull adopting it |
| Skeletons | The band's intensity at 0 until 300 ms, stopping while stale, never running under reduced motion; the overlay opaque until the first real row's layout, at 0.5 ± 0.05 at 100 ms and 0 at 200 ms |
| Capsule | Each message's mark and text; each announcement once; the inset written on entering, re-written on a height change and cleared only after a finished leave; a message mid-leave re-entering; the dot's pulse and its stop |
| `core` | `onRefused` reaching `createMarket`, the list refetching only for an id it holds; `useRefreshAssetList`'s success and its failures while live and not live; a watched id staying held while Stocks is blurred, and released once unwatched |
| `RouteError` | Rendering, "Try again" calling `retry`, `onError` called once |

Component tests mock `react-native-skia`, whose own Jest environment needs CanvasKit, and Pulsar through its published mock.

### Hand-offs to later plans

| Plan | Item |
|---|---|
| 007 | The detail header joins the same-commit test; the detail title from the list's cached symbol, "BRK.B" for `asset/BRK-B`; a profile of the rolling header and the scrub with about 10 watched stocks ticking underneath (Decision 14); the chart keeps its hold after a gap |
| 008 | The long-press menus and the iOS preview, as planned polish: iOS `Link.Menu` with one action and a custom `Link.Preview` drawing plan 007's chart, and on Android one Expo UI `DropdownMenu` per screen anchored to a zero-width box at the long-pressed row's end edge that spans the row's height, with `menuOpen`, "Open" and vector-drawable icons; they replace the development-only long-press from Decision 1, and add the preview to the same-commit test. The Watchlist screen at its route or in `features/markets` (Decision 17), with the swipe's `remove` variant; whether its rows recycle, and that a cell reused on screen after a removal shows no offset |
| 009 | VoiceOver on a physical iPhone, including a tick announcing nothing while a row has focus; the swipe, the star, the shimmer, the capsule and the press delay tuned by feel; the haptics felt, including whether the threshold tick and the toggle feel doubled below Android 14 |
| 010 | The cold start recorded here as the startup baseline; the QA flows find rows by label |

## Tasks

0. Save this plan as `plans/006-markets-list.md` with status Accepted, and update `plans/README.md`'s 006 and 008 rows: `docs(plans): add 006-markets-list`.
1. Install Legend List, `react-native-skia@2.15.7`, d3-shape and the Material Symbols fonts; add `GestureHandlerRootView`, the `Icon` component and the profileable plugin; rebuild both development builds; build the list's first cut and run every check in Decision 1 on both devices, with release builds and the cold start: `feat(markets): add the live list's first cut`. Record the results in records 0001, 0004 and 0005: `docs(decisions): add the list check results`.
2. Add the watchlist store with Zustand, the MMKV adapter, `HoldWatched` and their tests: `feat(watchlist): add the watchlist store`.
3. Add `onRefused` and the list refetch in `core`, with tests: `feat(realtime): refetch the list for an unknown id`.
4. Add `surface-pressed` and `app-bar-scrolled` to the tokens and themes, shown to Aitor first: `feat(theme): add the pressed and scrolled colors`.
5. Finish the row: card slices, monogram, identity, watched star, price column, change, stale marks, `RowA11y`, widths and the text cap, with tests: `feat(markets): add the stock row`.
6. Add the sparkline's series, path and canvas with the cross-fade, and tests: `feat(markets): add the sparkline`.
7. Add `SwipeRow`, `swipeMath` and `WatchSwipe`, with both variants and their tests: `feat(watchlist): add the swipe to watch`.
8. Add the Stocks screen: order, viewability, skeletons and their fade, the empty and error views with Try again, pull to refresh with `useRefreshAssetList`, the Android app bar's color, and their tests: `feat(markets): add the Stocks screen`.
9. Add the status capsule and its connection in the root layout, with tests: `feat(ui): add the status capsule`.
10. Add `RouteError` and every route's `ErrorBoundary`: `feat(ui): add the route error view`.
11. Add the gallery sections: `feat(gallery): add the list's components`.
12. Add the `perf-check` skill and run the first profile: `docs(skills): add perf-check`, with any fix in its own commit.
13. Check every criterion on both devices. Apply the spec refinements, shown to Aitor first, and update `CLAUDE.md`, the realtime rule and `verify-on-device`: `docs: update the guide for the markets list`.

## Acceptance criteria

**Checks:** every check in Decision 1 passes on its devices, or its fallback is in place and recorded.

**Stocks, on both platforms:**

- A cold launch shows the caption and skeleton rows on the first frame. With `DELAY=list:5000` they hold still for 300 ms, then shimmer. Rows replace them through the fade with no layout jump, and a visible price changes within 3 seconds of the rows appearing.
- Comparing rows by label, rows keep their order through 60 seconds of ticking and through the refetch after 5 minutes in the background.
- A change of 0.00% is neutral with no arrow; every other change has a sign and an arrow, and keeps both while stale.
- With the server stopped, the capsule and the stale marks show within about 3 seconds; restarting it shows "Live", clears the marks and resumes prices with no user action; after about 15 seconds stopped, "Can't reach the market".
- With the server stopped at launch: skeletons at once, "Connecting…" within about 3 seconds and "Can't reach the market" after about 10; starting it loads the list and shows "Live".
- With `FAIL=stream`, rows show with the list's prices, and after about 3 seconds every price, change and sparkline is stale with the clock glyph.
- With airplane mode on in the Android emulator, Stocks shows "You're offline" and the stale marks; turning it off shows "Live" and never "Can't reach the market".
- After 30 seconds in the background, returning shows no capsule and no cross-fade. After 5 minutes, it shows no capsule, prices update within about 3 seconds, every sparkline cross-fades to its refetched line, and rows keep their order.
- With `FAIL=list` at launch: the error view with "Try again" and no capsule message; after a reset, "Try again" shows skeleton rows, then the list. With `DELAY=list:5000` and `FAIL=list`, skeletons shimmer, then the error view shows. With `HIDE=*`: "No stocks to show".
- With `fail: ["list"]` set at runtime while live, a pull keeps every row and ends its spinner within about 1 second, then "Couldn't refresh" shows for about 3 seconds, announced once. With "Can't reach the market" showing, a pull ends with no notice and the capsule keeps its message. With the server down 30 seconds, starting it and pulling at once shows "Live" within about 1 second.
- No connection state shows a button.
- With the capsule showing, scrolling to the end shows the last row fully above it, at the default and the largest text size; after it leaves, the end of the list has no extra gap.
- With INTC watched, `pnpm market switches '{"hide":["INTC"]}'` then `pnpm market disconnect` hides the INTC row within a few seconds; after `pnpm market reset` and a pull, it returns with its watched star.
- Pressing BRK.B opens `asset/BRK-B`; back returns to Stocks at the same scroll position.
- On Android, the app bar changes to `app-bar-scrolled` once the list scrolls and back at the top.

**Watching:**

- Swiping a row until its action is fully shown and releasing adds it to the watchlist, and its watched star pops in; swiping again removes it. On Android, `dumpsys vibrator_manager` shows one `CLOCK_TICK` per arm and per disarm and one toggle constant per commit; on iOS, the gallery's haptic log shows the same sequence.
- Stars survive a force quit and show on the first frame after relaunch; starring with the server stopped works and is saved.
- A watched id stays held while Stocks is blurred and its row is off screen, and is released once unwatched (test).

**Microinteractions, from the motion designer** (recordings at 60 fps unless a test is named):

- **The swipe:** on a slow drag, the first frame after activation shows an offset of 2 points or less, the row tracks the finger within 1 point up to 88, and at 300 points of travel it's below 108. After a commit, every frame shows the action just taken until the row covers it, no frame shows the accent on the trailing side, and the offset never goes below 0. Returning home takes up to 450 ms on iOS and 200 ms on Android, and 150 ms under reduced motion with the armed icon at full opacity against 0.6. A vertical drag with up to 10 points of horizontal drift never moves a row, and 40 points of vertical drift during a swipe doesn't scroll the list.
- **Recycling:** a fling within 100 ms of a commit, then scrolling back, shows no frame with another stock's offset, held action, star pop or sparkline fade.
- **The watched star** (test): after a swipe it starts at 0.4 and opacity 0, begins 120 ms after the release frame, peaks at 1.076 ± 0.01 on iOS and 1.056 ± 0.01 on Android, and has full opacity by 270 ms; removing waits 120 ms, then shrinks and fades over 150 ms and unmounts; anywhere else it shows its final state in the same render.
- **Skeletons:** with `DELAY=list:5000`, in light and dark, the last placeholder frame and the first overlay frame match within 0.5 points, no text moves during the fade, no frame shows an empty card, the band reads as a sheen with every block's outline intact, and a tap during the fade opens the detail screen. The shimmer causes no React commits.
- **Sparklines:** a pull to refresh with unchanged data shows no flicker.
- **The capsule:** on iOS no frame shows solid or blank glass, and the glass starts changing in the frame the rise starts; on Android no frame shows the snackbar at full opacity at its starting offset. Swaps cross-fade over 150 ms, a shared mark stays still, and the stale marks and the capsule's first visible frame are within one frame of each other. Under reduced motion nothing translates.
- **Reduced motion mid-session:** turning it on while the app runs changes the next swipe return, star, capsule and shimmer with no restart.

**Accessibility and text:**

- On iOS, the accessibility tree shows one element per row with the button role, the label "Apple Inc., AAPL", the value "$187.42, up 1.25% over 24 hours", with ", on your Watchlist" and ", may be out of date" when they apply, and the action "Add to Watchlist" or "Remove from Watchlist". With TalkBack on the Android emulator, focusing a row reads the same, and its actions menu offers the watch action, announcing its confirmation.
- The capsule's announcements appear once each in the gallery's "Live data" log, and a capsule test asserts each call; TalkBack on API 37 speaks them.
- The accessibility tree orders the title, the caption, the rows, the tabs, then the capsule.
- At the largest text size, on the narrowest iPhone simulator available and the 360 dp emulator, or in the gallery's 343-point container, every row shows its full price and symbol and at least 8 characters of its name, or all of it.
- In Spanish at the default and largest text sizes: "No se puede conectar con el mercado" fits the capsule in at most two lines; "Añadir" and "Quitar" fit the 88-point action in at most two lines; prices read like "1234,56 US$" and changes like "▲ +1,25 %"; only names truncate.
- Colors meet the contrast in `tokens.md`, the new tokens included, in both themes; touch targets are at least 44 points or 48 dp.

**Errors, performance and builds:**

- In the gallery, "Fail this screen" shows "Something went wrong" with "Try again" inside the Stocks tab; the header, back and tabs keep working, Try again restores the gallery, and the log shows one `error` line, the only one in the run.
- The first profile, on both devices, shows each tick's commit rendering only the changed rows' `RowA11y`, price column and sparkline, never `StockList` or `StocksScreen`; with the detail screen pushed or the Watchlist tab open, only watched rows render, once per tick of their asset.
- Release builds run on both devices with live prices, `markets://gallery` opens Stocks, and the Android cold start is recorded.
- The gallery shows each new component in its states.
- `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.

## Verification

| Criterion | How |
|---|---|
| Commands | `pnpm typecheck`, `pnpm lint` and `pnpm test` from the root |
| The checks | Decision 1's table, on the iOS 27.2 simulator and the Pixel_10_Pro emulator in gesture navigation, with Argent's screen recordings and native profiler, release builds through `expo run:ios --configuration Release` and `expo run:android --variant release`, and `adb shell am start -W` for the cold start |
| States | Every state on both platforms in light English, through the mock server's switches per its README's table, each checked by screenshot and accessibility tree, with the capsule compared against the gallery's "Live data" section; dark, Spanish, the largest text and the screen readers on the loaded, stale, error and capsule states |
| Rows and order | `describe` reads rows by label, never by position; 60 seconds of screenshots compare the order; a 5-minute background checks the refetch |
| Swipe and star | Argent's `gesture-custom` drags at measured offsets, with 60 fps recordings for the cap, the held action and the star; `adb shell dumpsys vibrator_manager` for Android's haptics and the gallery's log on iOS; the feel waits for plan 009 |
| Text and languages | The largest Dynamic Type size and Android's 200% font scale, and the gallery's width control; Spanish through `verify-on-device`'s launch arguments and app locales |
| Screen readers | The accessibility tree on both platforms; TalkBack on the Android emulator for the row's reading, its action and the announcements |
| Profile | The `perf-check` skill's steps, with the results in the Outcome |
| Stars after a force quit | `restart-app` after starring |
| Logs | `debugger-log-registry` shows no warnings or errors after the run, besides the one "Fail this screen" error |

## Risks

| Risk | Mitigation |
|---|---|
| One Skia canvas per row misses the frame budget on Android | The first task measures it before any other code depends on it, and the recorded fallbacks change only the list's settings or the sparkline |
| Native tabs miss the scroll-edge effect with Legend List, as Expo documents for FlatList | The first task checks it, with `renderScrollComponent` as the fix |
| The swipe, the native context menu and the scroll view compete for one touch | The recycled-row check runs on the first cut with a real iOS menu, before plan 008 builds the menus |
| iOS 27's scroll-edge effect keeps the refresh control's height after a refresh, as reported on Apple's forums | The pull-to-refresh check looks for it, and the Outcome records it if it shows |
| Legend List has a single maintainer and a fast release pace | The version is pinned exactly, the list sits behind `StockList`, and FlashList v2 stays the recorded fallback |
| `react-native-skia`'s `latest` tag is 3.13.1, which Victory rejects | Task 1 installs 2.15.7 exactly, and the Versions table says why |
| Android deprecates accessibility announcements | TalkBack on API 37 checks them, with a polite live region on the announced messages as the fallback |
| The embedded Material Symbols fonts add about 2.4 MB to the Android app | Two weights only; a subset of the glyphs the app uses is a later optimization |

## Outcome

Stocks is a live list: every stock in market-cap order on Legend List, with recycled rows that read their own prices, a Skia sparkline per row, the swipe to watch with a watchlist saved to MMKV, the status capsule over every screen, every list state, and the route error view. Each piece is in the gallery, and every acceptance criterion was checked on the iOS 27.2 simulator (iPhone 18 Pro) and the Pixel_10_Pro emulator on API 37.

- **`features/markets`:** `StocksScreen` and `StockList` on Legend List 3.9.1, with the order kept through refetches, the visible ids held while focused, skeleton rows and their fade, the empty and error views and pull to refresh; the row (`RowA11y`, `Identity`, `Monogram`, `PriceColumn`, `ChangeLabel`, the shared layout measured by `RowMeasure`); the sparkline on `react-native-skia` 2.15.7 with d3-shape's monotone curve and its two-slot cross-fade; and `StockRowsPreview` for the gallery.
- **`features/watchlist`:** the store on Zustand with MMKV, validated on load, `HoldWatched` in the root layout, `WatchSwipe` and the watched star with its pop and exit.
- **`ui`:**
  - `ui/gestures`: `SwipeRow` and `SwipeGroup`, with both variants, arming at 88 points with haptics from the worklet;
  - `ui/status`: the status capsule, Liquid Glass on iOS and a Material 3 snackbar on Android;
  - `ui/state`: `StateView` and `RouteError`;
  - `ui/skeleton`: the blocks and one shimmer band per screen;
  - `ui/icons`: one `Icon`, SF Symbols on iOS and the embedded Material Symbols fonts on Android;
  - `ui/direction`, and `onFeedbackPlayed` in `ui/motion` for the gallery's haptic log;
  - the `surface-pressed` and `app-bar-scrolled` color tokens and the `action-label` type style.
- **`core`:** `MarketStream.onRefused` and the list refetch for an id the server no longer knows; `reportRenderError` for the route error view.
- **Routes:** every screen route exports the same `ErrorBoundary`, which a Node test enforces.
- **The gallery:** sections for prices, the row, the sparkline, skeletons, the swipe with its haptic log, the capsule and the states, on the gallery's own market built from the test fakes.
- **The `perf-check` skill,** with the first profile.
- **Tests:** 571 in the app. The server's 114 and `contracts`' 66 are unchanged.

The differences from the plan, and why:

- **The capsule's glass, position and opacity move together on iOS.** Decision 12 faded only the content. On device, UIKit dissolved the glass in about three frames while the text faded over 200 ms, and a swap jumped the glass's width. The capsule now fades a wrapper around the glass, as Expo documents for iOS 26.1 and later, an invisible copy measures the next size, and one progress drives the rise and the fade. Aitor asked for it after watching the leave, and `motion.md` 4.9 says so.
- **The capsule's marks sit on measured offsets.** Aitor asked whether the dot and glyph were centered on the text; measured against the capitals, they sat up to 0.7 points low. Each platform now has its own offsets and glyph size (iOS 18, Android 14), within 0.15 points after.
- **The swipe action's content follows the offset.** Aitor saw the clipped star and label as a row closed. The product designer and the motion designer each proposed a fade; Aitor chose the icon, then the label, the icon growing to its full size at 88 points as the swipe arms, and no dimming before it. Android's pop became Material 3 Expressive's fast spatial spring. `motion.md` and `ux-foundations.md` section 6 describe it.
- **The price column fits the widest price with one digit to spare,** and the stale clock uses that spare room before the column grows. Aitor's spacing feedback took three rounds; the final column matches the mockup Aitor picked in task 1.
- **The watched star is lifted half a point,** and Android's glyph is drawn whole at 1.08 em, after Aitor saw it cropped and sitting low.
- **Placeholders draw their price column from the first frame,** from templates known before anything is measured, so a cold launch shows no 33 ms jump.
- **Placeholders returning after Try again fade in.** Aitor found the swap abrupt; `motion.md` 4.8 now says so.
- **The error and empty views center in the visible area,** after Aitor saw the error view sit too low on iOS.
- **The swipe holds its action from its commit,** not from its activation, so a swipe makes no React commit before the release, as the first profile asks.
- **The tab bar is measured from the focused tab only.** At Android's 200% font scale, the hidden Watchlist tab laid out at full height and put the capsule over the navigation bar.
- **The Android snackbar reads its surface color in render.** After a runtime theme change, a snackbar that mounted later kept the previous theme's surface under the new text: the React Compiler kept its style list, and Unistyles' fix for kept styles ([#1386](https://github.com/jpudysz/react-native-unistyles/issues/1386), in 3.9.0) doesn't reach this animated view. `CLAUDE.md` now carries the rule.
- **The row stays opaque under `Link`.** `Link asChild` spreads the row's style function to an empty object, so the background and the pressed color moved to a view inside it. The row also sets `role="button"`, since `Link` gives it the link role.
- **Gallery links open Stocks outside development builds** through `Stack.Protected` and `+native-intent`, since the first redirect pushed Stocks onto Stocks.
- **The Jest setup follows the libraries' docs:** Gesture Handler's `jestSetup.js` with two upstream mocks until 3.5.0, and d3 through Jest's transform, after Aitor asked for the documented way.
- **`RouteError` lives in `ui/state`,** next to `StateView`, rather than `ui/feedback`.
- **The gallery's width control sets the card's width** (343, 311 and 296 points), so 343 fits the 402-point simulator.
- **The gallery's row section has no watch button.** A button would toggle the star without the swipe's pop, and Aitor asked to remove it.
- **The release frame check compares with task 1's run without sparklines** rather than a second build.
- **A swipe's mark lasts 500 ms after the release,** rather than until the next star change for that stock uses it up. It's simpler and tested, and a menu toggle or a recycled row of the same stock within that window is hard to reach. The review raised it, and Aitor kept it.
- **Development builds' Android long-press toggles the watchlist** as well as logging, as iOS's one-action menu does, until plan 008's menus replace both. The iOS menu's label follows the state.
- **The gallery's live values stay on one line** and shrink to fit, after Aitor saw lines switch between one and two lines and move the content below them.

Findings for later plans:

- **The remove variant's exit** fills the card and the cell disappears in one frame. Aitor deferred it to plan 008, to design with the real Watchlist.
- **iOS's accessibility tree lists each stale clock as its own image** inside the row. VoiceOver can't run in the simulator; Aitor left it as is.
- **While placeholders show, TalkBack's next element after "Loading" scrolls the list,** then lands on the title rather than the tabs. Aitor kept the list scrollable.
- **A sparkline's cross-fade dims identical lines mid-fade,** since two half-transparent strokes overlap. Aitor kept the fade.
- **The skeleton overlay has the snackbar's pattern** (a themed style on an animated view mounted later); no case was seen.
- **An Android font-scale change recreates the activity,** so the app mounts again and loses its query cache; offline, Stocks returns to placeholders.
- **The Android cold start rose from 93–98 ms in task 1 to 131–148 ms,** with the watchlist store, the fonts and the full screen; plan 010 starts from these numbers.
- **Legend List places rows at the 64-point estimate for two frames** before the real 65; the 1-point shift was left.
- **Development builds log library warnings:** React Native's "no listeners registered" lines after sockets drop, and Legend List's "No unused container available" once per launch. `verify-on-device` lists them.
- **The gallery's market is built from the test fakes,** which ship in the release bundle, unreachable there; plan 010 can leave them out.
- **`StockList` has no Watchlist variant yet;** plan 008 adds it with the remove swipe.

### Verification

| Check | Result |
|---|---|
| Commands | `pnpm typecheck` and `pnpm lint` pass; `pnpm test` passes 571 app tests, 114 server tests and 66 `contracts` tests |
| Decision 1's checks | Task 1, on both devices: the scroll-edge effect over the list, one recycled row taking a tap, a swipe, a long-press and a vertical drag without conflict, the back gesture, Android's icons on the first frame, and a release build with Android cold starts of 93, 97 and 98 ms; records 0001, 0004 and 0005 hold the results |
| States | Cold launch, delayed list, server stopped mid-session and at launch, `FAIL=stream`, airplane mode, `FAIL=list` with Try again, delayed failure, `HIDE=*`, runtime failure with a pull, a pull over "Can't reach the market", the server back after 30 seconds, the capsule at the list's end at default and largest text, INTC hidden and returned, BRK.B's detail, Android's app bar |
| Background | 4.5 minutes away: no capsule, same order. Across a 20-minute sparkline point: every sparkline cross-faded over about 200 ms with no capsule, prices updating at once, same order |
| Watching | Swipes and haptics on both (`dumpsys vibrator_manager` and the gallery's log), stars after a force quit, starring with the server stopped |
| Motion | The swipe's cap and return, held action, reduced motion turned on mid-session, a drag with 10 points of drift, a swipe with 40 points of drift, recycling after a commit, a pull with no sparkline flicker, the capsule's choreography |
| Accessibility | One element per row with its label, value and actions; TalkBack reads the row, offers and runs the watch action, and skips hidden text; contrast for all 41 rows of `tokens.md` in both themes; touch targets |
| Text and languages | 200% and the largest Dynamic Type size, and Spanish at both sizes: the capsule in two lines, "Añadir" and "Quitar" on one, "199,80 US$" and "▼ -1,85 %" |
| Themes | Loaded, stale, capsule and error views in dark on both |
| Logs | The app's logger reported nothing at `warn` or `error` except the gallery's deliberate route failure |
| First profile | Development builds: each tick renders only the changed rows' `RowA11y`, price column and sparkline; `StockList` renders at most every 250 ms in a fling; hidden screens render only watched rows |
| Release builds | Both run with live prices and open Stocks for `markets://gallery`. Android cold start 148, 139 and 131 ms; ten flings, 2 late frames of 21 and 19 ms. iOS ten flings, no hangs |
| Reviews | `/code-review` and the `code-reviewer` subagent, side by side. Fixed in `368e06e` to `f2b0050`: a pull that never ended when another write replaced the list first; the shimmer's 300 ms wait not restarting after Try again; a swipe caught on its way home keeping the old action; the gallery's market setting the whole app offline; the empty view's screen-reader action, which iOS treated as a plain double tap; the change column measured from a fall; the clock's and star's boxes on Android; the star's delay skipped under reduced motion; other forms of the gallery link in release builds; the development menu's label; five tests the plan asked for; the test setup's notes; and two out-of-date passages of `ux-foundations.md` section 6. Not reproduced on device: price isolation in right-to-left rows, and TalkBack re-reading a focused row as it ticks. Answered: Legend List 3.9.1, which the plan allows; no opacity cue at arming, as Aitor chose; the swipe mark's 500 ms; the test fakes in the release bundle, for plan 010; the gallery's copy of the capsule's mapping, since a feature can't import a route; and the Watchlist's list variant, for plan 008 |

### AI notes

- **Agents and tools:**
  - **Reviews of the draft:** the `staff-engineer`, `product-manager`, `product-designer` and `motion-designer` subagents. The agent first ran them one at a time; Aitor asked for them in parallel whenever their feedback doesn't depend on each other, in this plan and later ones, and the last two ran together.
  - **During the work:** the `product-designer` and `motion-designer` subagents ran in parallel on the swipe action's content, at Aitor's request.
  - **Skills:** `write-plan`, `verify-on-device` and the `perf-check` skill this plan added. Argent's screen recordings, React and native profilers, accessibility trees, native view inspection and log registry, with frame-by-frame measurements of the recordings, `adb` for haptics, font scale, airplane mode, TalkBack and the animation scales, and `simctl` for appearance and text size.
  - **Reviews of the branch:** `/code-review` and the `code-reviewer` subagent ran side by side; the Verification table's Reviews row lists what they found and how each was handled. The agent checked two findings on device before changing anything, and neither reproduced.
- **Working pattern:** Aitor approved the reviewed plan with no edits and gave the go-ahead before every task. Aitor watched both devices while the agent worked and raised what showed on them, often mid-task. The agent showed every change to approved text before committing it: the swipe action's spec (`9594335`), the capsule's motion (`0ac1aeb`), the two color tokens (`fe1795f`), task 13's refinements (`4c12a95`) and the review's two section 6 passages (`f2b0050`).
- **Decisions Aitor made:**
  - **Before approval,** in one set of questions, each on the agent's recommendation except the deadline:
    - the long-press menus and the iOS preview move to plan 008, and the remove swipe is built here;
    - the deadline had moved, so the plan kept its reviewed scope, with `perf-check`, the app bar's color and the refetch for an unknown id;
    - sparklines always draw through to the live price; the spec changes for sparklines only;
    - the row's text caps at about 1.3 times rather than stacking at accessibility sizes.
  - **Task 1:** 12 points between the sparkline and the price column, from three mockups.
  - **The swipe action,** in one set of questions: the icon fades in, then the label; the icon grows to its full size at the threshold, then lights up; Android's pop becomes Material's spring. Then, when the dimmed star didn't match the label: no dimming.
  - **Task 4:** the two color tokens as shown.
  - **The capsule:** the coupled choreography as recorded, approved as it was, keeping the swap's cross-fade.
  - **The gallery:** no watch button in the row section; the remove exit waits for plan 008.
  - **Task 13:** keep the sparkline's fade, leave the stale clock's accessibility, don't file an upstream Unistyles issue, commit the twelve spec refinements and nine guide changes, and skip the placeholder scrolling change.
  - **The review,** each on the agent's recommendation: update section 6's sparkline row and Android icons paragraph to match the code, and keep the swipe mark's 500 ms as a recorded difference.
- **What Aitor raised and requested, and where each landed:**
  - **Planning:** a kickoff with the reading list, the scope and the working rules: a go-ahead before each task, a check before changing approved text, no push or pull request unless asked, and running notes for these AI notes. Aitor also asked for parallel reviews, as above.
  - **Task 1:**
    - Whether the agent's changes to the Jest setup were hacks. The agent replaced its workarounds with Gesture Handler's documented setup, two upstream mocks to remove with 3.5.0, and Jest's transform for d3.
    - More space between the price and the sparkline. The agent deferred it, and Aitor asked again what happened. The agent mocked 12, 16 and 24 points; the image didn't show inline, so the agent sent the file, and Aitor chose 12.
    - Blue corners around the row in the iOS context menu's lift. The action layer now hides at rest.
  - **Task 2:** the Android star looked misaligned, then cropped at its lower right. The glyph was drawn at 1.2 em inside its box; it's now whole.
  - **Before task 3:** whether the star sat lower than the symbol. A 1-point lift made Android look worse to Aitor; the final fix calibrates Android's glyph to 1.08 em with a half-point lift, which Aitor approved.
  - **Task 5:** the monograms had broken. The agent's write of the row had failed while the new monogram expected a scale; the write was redone.
  - **During task 6:** the spacing again: Aitor asked whether it should be smaller, as in the designs. The agent dropped the column's reserves; Aitor found iOS off and asked for more. The agent then checked the transcript for the mockup Aitor had picked in task 1 and sized the column to it, which Aitor approved.
  - **After task 7:**
    - The swipe's clipped star and label as a row closes: Aitor asked whether they should fade too, with the product designer or the motion designer if needed. Both designers reviewed it, and Aitor chose from their options.
    - Android's color seemed to flicker during a slow swipe: the agent measured the accent as constant, and Aitor traced the flicker to the display rather than the app.
    - The star jumped to its full size the moment the action was fully open, on Android and then on iOS too. The step became a growth with the offset.
    - The label's opacity didn't match the star's: the dimming was dropped, and Aitor approved the result on both platforms.
    - Whether the threshold still has a haptic: it does; only its motion pairing changed.
  - **Task 8:**
    - The placeholders' sparkline-to-price spacing didn't match the rows. Placeholders now size the column from the rows' templates.
    - The error view sat far too low on iOS. It now centers in the visible area.
    - Whether the skeleton-to-error transition should cross-fade. The agent explained the spec and recommended keeping it.
    - Try again swapped the skeleton in at once, which felt abrupt to Aitor. Returning placeholders now fade in, a task 13 refinement.
  - **Task 9:**
    - Whether the capsule's dot and glyph align with the text, and whether the glyph should be larger, then that the text sat a little high. The agent measured both platforms and set per-platform offsets and a larger iOS glyph.
    - Whether the capsule is Liquid Glass. The agent confirmed the native view and, comparing it with the tab bar, removed a clip that cut the glass's rim.
    - Aitor asked to see the capsule on iOS for 5 seconds and then animate out, then found the exit slightly off. The glass dissolved before the text; the fix fades a wrapper and measures the next size.
    - Aitor asked to watch the capsule's whole cycle, then pointed out that the entrance didn't animate and that the leave moved fast but stood still while fading, so the two had to move as one choreography. One progress now drives both, and Aitor approved it.
  - **Task 11:**
    - The gallery's watch button didn't pop the star like the list. The agent explained that only the swiped row pops; Aitor asked to remove the button.
    - The remove variant filled with blue on release and then vanished at once. The agent built a slide-and-collapse exit; Aitor deferred it to plan 008 since the gallery isn't a real list, and the agent dropped the uncommitted change.
  - **Task 13:**
    - After 5 minutes away, a sparkline looked broken. The agent traced it to its own edit being saved while the iPhone was in the background, reproduced it, and redid the check across a 20-minute sparkline point.
    - Aitor asked to check the Unistyles repository's issues about the snackbar's stale surface, which found #1386, and declined filing a new issue.
    - Asked what was left in the plan, approved the documentation, and asked for these notes to cover everything discussed.
  - **During the reviews:** gallery lines that switched between one and two lines as their values changed, moving the content, which Aitor asked to keep to one line each. Live values now stay on one line and shrink to fit. Aitor's report that they still wrapped came while the app still ran the old code; a restart loaded it, checked at a larger text size on iOS and on Android.
- **Suggestions accepted, changed or declined, and why:**
  - **The staff engineer's draft review:** freezing hidden tabs does nothing in Expo Router 58, so hidden lists release their ids instead; Zustand's `migrate` runs only on a version change, so loads are validated in `merge`; a `GestureHandlerRootView`; recycling resets keyed by id; Android's `expo-symbols` is blank until its font loads, so the app embeds the fonts; the row's value re-rendering per tick; Skia 2.15's immutable paths; pinning Skia 2.15.7; d3 in Jest; `profileable` for Android release profiling; the 30 dp back-gesture area.
  - **The product manager's draft review:** stating the menu cut outright; VoiceOver's absence from the simulator; gaps in pull to refresh; skeletons for Try again; a gallery trigger for the route error; rewritten criteria and a smaller verification matrix.
  - **The product designer's draft review:** the row's text cap; the grouped card in a recycled list; the iOS refresh spinner's position; two accessibility leaks; the dark "Try again" contrast; the pressed and scrolled colors; the swipe's icons and label style; the capsule's sizes and focus order.
  - **The motion designer's draft review:** the recycling reset that would snap a row home after each commit; the return spring using the row's velocity; the haptics' firing points; one gradient band instead of a per-block shimmer; the capsule re-entering mid-leave; the star's exit and its delay; the microinteraction criteria.
  - **The agent's calls where reviewers disagreed,** told to Aitor before approval: plan 003's hyphen-minus over U+2212; no app haptic on the screen-reader action; no back-gesture rule until the check; "Couldn't refresh" only while live; the spec's 13/18 capsule text.
  - **Declined by Aitor:** additive blending to stop the sparkline fade dimming; scrolling off while placeholders show; an upstream Unistyles issue; a fade-through for the capsule's swaps; the slide-and-collapse remove exit, for now.
- **AI mistakes caught:**
  - **By Aitor:**
    - the agent ran the draft reviews one at a time;
    - it deferred the spacing request until Aitor asked again, and its mockup didn't show inline;
    - its failed write broke the monograms;
    - it guessed twice at what matching the designs meant, instead of checking the mockup Aitor had picked;
    - the Android star drawn cropped, the blue corners in the iOS menu lift, the placeholders' spacing and the error view's position;
    - the capsule's entrance and leave on iOS, which didn't move together until Aitor asked to watch them;
    - the broken sparkline after 5 minutes away, caused by the agent editing while the iPhone was in the background.
  - **By the agent on device:**
    - Android rows at half width, since `Link` without `asChild` wraps children in text;
    - a crash from building a spring inside a worklet;
    - the row transparent under `Link`, its lag behind the finger, and a group slot stuck when a row unmounted mid-swipe;
    - a duplicate React key in the capsule, and a Reanimated warning from its own capsule fix;
    - the placeholders' first-frame jump, and a 64-to-69-point bounce from its first fix, caught by measuring frames;
    - the capsule's size jumping under reduced motion;
    - the Android capsule over the navigation bar at 200%, and the dark snackbar's stale surface;
    - a 5-minute check that came back after 4.5 minutes, since a long wait was blocked, and a cross-fade measurement on the wrong rows; both were redone.
  - **By the branch reviews:** the bugs and missing tests in the Verification table's Reviews row, all in the agent's code.
  - **By lint, the type checker and the tests:** a component prop the translation rule flagged, a type React Native doesn't export, React Native Testing Library's async render, Node types in the app's test project, Legend List mounting past the first row only after native measurement, and a resistance curve that reached 108 points at 10,000.
