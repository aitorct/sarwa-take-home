# 008: Watchlist

| | |
|---|---|
| Status | Done |
| Date | 2026-11-28 |
| Scope | The Watchlist tab: its order, states and empty state; removing a stock with a measured animation that closes the gap with no layout shift; the long-press menus on both platforms, with the iOS preview showing the week in the sparkline style; gallery sections and the spec updates they need |
| Depends on | [000 Approach](000-approach.md), [002 Design spec](002-design-spec.md), [003 Foundation](003-foundation.md), [004 Contracts and mock server](004-contracts-mock-server.md), [005 Realtime client](005-realtime-client.md), [006 Markets list](006-markets-list.md) |
| Branch | `plan/008-watchlist` |

## Context

Plan 006 built everything the Watchlist shares with Stocks: the row, the list on Legend List, the watchlist store saved to MMKV, `HoldWatched`, which keeps watched stocks live for the session, and the swipe with its `remove` variant, checked only in the gallery. The Watchlist tab still renders an empty scroll view under its native header. Long-press runs plan 006's development-only stand-ins: a one-action `Link.Menu` on iOS and a logged toggle on Android.

Plan 006 left two findings for this plan: the `remove` variant's exit fills the card with the accent and the cell disappears in one frame, and `StockList` has no Watchlist variant.

This plan builds against:

- **The spec:** [`ux-foundations.md`](../docs/design/ux-foundations.md) sections 4, 5.1, 5.2, 6 and 7; [`motion.md`](../docs/design/motion.md) sections 2, 4.3, 4.8, 4.10 and 4.11; [`tokens.md`](../docs/design/tokens.md); and the `long-press` and `empty-states` cards in [`exports/components/`](../docs/design/exports/components/).
- **Aitor's decisions, 2026-11-28:**
  - **Removing a stock must animate,** smoothly and with no layout shift, as Aitor asked. The kickoff spelled that out: the row slides out, then the rows below and the card's bottom edge close the gap together, continuously, while the rows above, the title and the scroll position stay put. Every way to remove is checked, and the result is measured frame by frame and profiled on release builds. This moves Watchlist rows animating out from the nice-to-haves in [plan 000, section 12.3](000-approach.md#123-nice-to-haves) to planned polish, and turns `motion.md` 4.11 from an optional moment into a required one. The fallback that [record 0001](../docs/decisions/0001-lists.md) and [plan 003](003-foundation.md) recorded, closing the gap at once, no longer applies. Rows animating in stay a nice-to-have.
  - **The iOS preview shows the week, not the day,** drawn in the sparkline style: the row already shows the 1D sparkline, so a 1D chart in the preview would repeat it in another color. The preview shows the 1W change with "Past week", so the number matches the line. This replaces `ux-foundations.md`'s "1D change and a static 1D chart" and plan 006's hand-off to draw plan 007's chart, so this plan no longer depends on plan 007.
- **The hand-offs this plan receives:**
  - [plan 006](006-markets-list.md#hand-offs-to-later-plans): the long-press menus and the iOS preview, replacing the development-only long-press; the Watchlist screen at its route or in `features/markets` (Decision 17), with the swipe's `remove` variant; whether its rows recycle; that a cell reused on screen after a removal shows no offset; and the preview in the same-commit test. Plan 006 also built `useAssetHistory` and `usePrefetch().history` into `core/api` and the watched ids held from the root layout, so the Watchlist needs no visibility tracking of its own;
  - [plan 004](004-contracts-mock-server.md#hand-offs-to-later-plans): `DELAY`, `FAIL` and `HIDE` reaching every state, `FAIL=history:1W` included;
  - [plan 003](003-foundation.md#hand-offs-to-later-plans): "Browse Stocks" links to `/`;
  - [plan 002](002-design-spec.md#hand-offs-to-later-plans): the Watchlist's empty state and its removal's acceptance criteria in section 4.

**Size.** [Plan 000, section 11](000-approach.md#11-plan-sequence) sized this plan as small. Plan 006 moved the long-press menus and the iOS preview here, and Aitor made the removal animation required, which with the kickoff's measurements brings it to a large medium.

**Plan 007 runs in parallel** on its own branch. The two plans touch some of the same files: `plans/README.md` (each its own row; plan 007 updates plan 009's), `CLAUDE.md`, the gallery's screen, the catalogs, the same-commit test and `RowA11y`. Each change here stays small in those files, so the merge stays mechanical.

## Goal

The Watchlist tab shows the starred stocks, newest first, in the same live rows as Stocks, with an empty state that explains how to add one. Removing a stock there, by swipe, long-press menu or screen-reader action, slides its row out and closes the gap with the rows below and the card's edge moving together, measured clean frame by frame on both platforms and on release builds. Long-press opens the native menu on both platforms, and on iOS a preview of the stock's week drawn like its sparkline.

## Non-goals

- **Plan 007's work:** the detail screen, its header star and chart. Tapping the preview opens the existing `asset/[id]` route, which plan 007 rebuilds, with no range parameter. A removal from the detail header is checked by whichever of the two plans merges second.
- **Plan 009's work:** palettes, the Biggest moves card, logos and header changes. The preview keeps the monogram.
- **Rows animating in.** A stock can only be added from another screen: Stocks, the detail screen or a menu in Stocks, so the Watchlist is never in view when it gains a row. Additions, and removals made elsewhere, apply at once.
- **Reordering and undo,** nice-to-haves in [plan 000, section 12.3](000-approach.md#123-nice-to-haves).
- **An Android preview:** the spec gives Android a menu only.
- **VoiceOver itself, and haptics felt on a physical phone,** in plan 009. VoiceOver doesn't run in the iOS simulator, so iOS is checked through the accessibility tree.
- **The QA flows,** in plan 010.

## Decisions

### 1. The animated-rows check decides how the Watchlist draws its list

**Decision:** the Watchlist renders its rows in one card inside a Reanimated scroll view, with no virtualization, and a leaving row's slot closes its own height on the UI thread, so the rows below and the card's edge move in the same layout pass on every frame. Stocks stays on Legend List. [Record 0012](../docs/decisions/0012-watchlist-list.md) records it, partly replacing [record 0001](../docs/decisions/0001-lists.md) for the Watchlist.

The check ran while this plan was drafted, on the real Watchlist on both devices, with a middle row removed by swipe; task 1 commits its first cut and its recordings:

| Approach | Result |
|---|---|
| (a) Legend List's `AnimatedLegendList` with `itemLayoutAnimation`, as record 0001 expected; recycling off; the leaving row kept in the data until it has slid out | **Fails.** In the frame the row leaves the data, Legend List clears its container and moves it out of view while it repositions the rest ([`react-native.mjs`](https://unpkg.com/@legendapp/list@3.9.1/react-native.mjs), `POSITION_OUT_OF_VIEW`), so a background gap opens inside the card, 62 points on iOS and 73 dp on Android, and the rows below slide into it over 5 to 6 frames. Each cell draws its own card corners, so the gap splits the card in two. |
| (b) One card in a scroll view, the slot's height animated on the UI thread | **Passes the geometry** on both devices: on every frame, the rows below sit against the closing slot within 0.5 points, the row above and the card's top don't move, and no gap opens. |
| (c) Legend List with the rows below translated on the UI thread, then the data change | Not built. It keeps the per-cell card corners, and its handover from a UI-thread translation to Legend List's positions would have to land in one frame, which nothing guarantees. |

- **Pass when,** for every case in Verification's removal matrix on both platforms, the criteria under Acceptance criteria › Removing hold: nothing above moves, the rows below and the card's edge move as one, the slot is filled until it closes, the motion follows its curves with no stall, jump or dropped frame, and the release profile shows no hang and no extra late frames.
- **Time box:** task 1 tunes (b) against those criteria. If (b) can't meet them, the work stops there and the recordings go to Aitor, who chooses between another approach, a relaxed criterion or the instant close. Nothing ships the instant close without that call.
- **What (b) costs:** every watched row mounts while the Watchlist is mounted, and native tabs mount both tabs at launch, so up to 40 rows with their sparklines mount at startup and re-render on their own ticks behind Stocks. Task 8 profiles the cold start and the ticks with every stock watched; if the cost shows, the card renders its rows only once the tab is first focused.
- **What (b) must keep from plan 006's checks:** the iOS large title collapsing with the list and the tab bar's scroll-edge effect, pull to refresh under the large title, the Android app bar's scrolled color, and the capsule's inset; each is in the acceptance criteria.

**Considered:**

- **A separate checks screen,** removed before merge. The removal needs the real card, insets, large title and stream, as plan 006's checks did.
- **Reanimated's `exiting` and `layout` animations** on rows in a scroll view. The rows below and the card would each run their own transition from a snapshot of the old layout, so their sync depends on separate transitions starting together, while (b) moves both in one layout pass.

### 2. The store updates at once; the Watchlist keeps a leaving row until it has gone

**Decision:** every removal updates the store when the user commits it: the swipe's release, the menu's action or the screen reader's action. Every other screen shows the change at once, as `ux-foundations.md` section 5.1 asks. The Watchlist keeps a leaving row on screen until its slot has closed.

- **The rows shown** are derived during render from the rows shown last time, the store's ids and the set of leaving ids, by a pure `withLeaving`, as `keepOrder` does for Stocks: each leaving id stays right after the row it followed, so no index is stored and two rows leaving side by side keep their order.
- **No blank frame:** the leaving id is recorded in the same callback that removes it from the store, so every commit holds the row until it reports gone. A test with React's `Profiler` checks every commit.
- **The leaving row is frozen:** it renders as it was, watched, with its star, its spoken value and its menu label unchanged, and takes no press, long-press or swipe. Every other instance of the stock switches at once.
- **Only the focused Watchlist animates.** A removal while the screen isn't focused, from Stocks, the detail screen or a menu in Stocks, applies at once, so the screen is already in its final state when the user returns to it.
- **A way out:** the leaving set clears when the screen blurs, and an entry that hasn't reported gone within twice its choreography clears on its own, so a lost callback, such as the app going to the background mid-animation, never keeps a row on screen.
- **Reduced motion:** the swipe and the screen-reader action remove the row in the commit that removes it from the store, with no leaving entry. A menu removal keeps its entry until the menu has closed, then drops it in one frame, so the system's preview never lands on another row.

**Considered:** removing from the store only once the row has gone. Every other screen would then show the old star for 350 ms, against the shared rule that every instance reflects a change at once.

### 3. The choreography: the slide, then the slot closes, in one UI-thread timeline

**Decision,** from the motion designer's timeline, with t = 0 the slide's first frame:

| Time | What happens |
|---|---|
| 0 ms | The row slides from where it is to the trailing edge over `duration.standard` with `easing.out`; from the menu or a screen reader it starts from rest. The action's icon and label stop following the offset, hold where they are, centered in the 88-point action or in the wider width revealed at release, and fade out over `duration.fast` with `easing.fade`. |
| 150 ms | The content has faded. The slot's height closes from its laid-out height to 0 over `duration.standard` with `easing.move`, clipping the accent band from its bottom edge; the rows below and the card's bottom edge follow in the same frames. |
| 200 ms | The slide ends, out of sight. |
| 350 ms | The slot reaches 0, and the row unmounts, which changes no pixel. |

- **One UI-thread call starts everything:** the swipe's release worklet, or a `scheduleOnUI` for the menu and screen-reader paths, starts the slide, the content's fade and the slot's `withDelay(duration.fast, withTiming(…))`, with `reduceMotion` passed explicitly. The slot's start height comes from `measure()` on the UI thread. Only the end goes back to JavaScript, to unmount the row. No `setState` runs during the motion, and no wrapper below the slot has an `onLayout`, since each would send an event every frame.
- **The card stays one shape:** one view draws the card's surface and corners and clips its rows, and nothing sits between rows, so its corners never change while a row remains. When the first row leaves, the next row's top hairline hides on the slide's first frame.
- **The only row** has nothing below to close the gap, so it gets no collapse: at 150 ms the card and the caption fade out over `duration.standard` with `easing.fade` while the empty state fades in over the same 200 ms, laid out in its own place. On Android the card sets `needsOffscreenAlphaCompositing` for that fade.
- **At the end of a scrolled list,** where the content would become shorter than the scroll offset needs, a spacer after the card grows by what the content loses below the offset, computed on the UI thread in the same frame from the scroll handler's values: `max(0, offset + viewport − content without the spacer)`. It only shrinks afterward, as the user scrolls away from the end, and resets when the screen blurs or refreshes; under reduced motion it's set in the removal's frame. The rows above and the offset therefore stay put, and the space shows under the card until the user scrolls up. This follows Aitor's rule literally; the product manager recommended the native behavior instead, where the rows above move down in the same frames, and it's listed for Aitor to confirm.
- **Rapid removals** run independently: the swipe group frees its slot at each commit, and the rows below move by the sum of the collapses above them.
- **Live ticks** keep updating every row without touching the motion, which runs on the UI thread. The leaving row's stock is released by `HoldWatched` at the commit, so its price stops within about 250 ms, which nobody sees under the accent.
- **Reduced motion:** the row, its slot and the accent go in one frame: within two frames of the release, once the menu has closed, or with the screen reader's action. The rows below are in place in that frame; for the only row, the caption goes and the empty state shows in it. Nothing moves afterward. The path is chosen at the commit.
- **Haptics:** `toggleOff` in the swipe's release frame, from its worklet, and at the menu's action on both platforms. None for the screen-reader action, the slide, the collapse or the empty state.

**Considered:**

- **The slide and the collapse in sequence,** as the draft had them, 400 ms long. The slide's last 100 ms move only the row's empty padding, so the slot stood still for 5 to 6 frames before closing, measured on device, and the content, still fading, was clipped as the slot shrank.
- **Tying the content's opacity to the slot's height,** which the product designer proposed. It holds the content to the slot, but the slot passes the content's height about 30 ms into the collapse, so the fade would last one or two frames.
- **Fading the slot to `surface` before closing it,** which adds a beat to a 350 ms moment.

### 4. The rows' shared layout comes from the whole market

**Decision:** the Watchlist measures its rows' shared layout, the price column's width and whether sparklines fit, from the list query's full data, the same input Stocks uses. A leaving row therefore never changes the layout, and a stock lays out the same in both tabs.

**Considered:** measuring from the Watchlist's own rows, which the staff engineer showed would narrow every row's price column when the only four-digit price leaves, moving every sparkline and name at once.

### 5. The Watchlist screen lives in `features/markets`

**Decision:** `WatchlistScreen` moves to `features/markets`, next to `StocksScreen`, as plan 006, Decision 17, allowed: it renders the market's rows, and `features/watchlist` can't import `features/markets` without a cycle. `features/watchlist` keeps the store, the swipe, the star and `HoldWatched`, and drops its placeholder screen.

- **Rows:** the list query's assets in the store's order, newest first, skipping ids the list doesn't have, which stay in storage, as section 4 asks.
- **The empty state** shows on the first frame with no fade, whatever the list query's state, with no placeholder, error view or refresh control; it fades in when it replaces the last row. `StateView` gains an `entering` option, `'fade'` or `'none'`, using `LayoutAnimationConfig`'s `skipEntering`, as `RollingNumber` does. Its container takes a `minHeight` rather than a height, and its bottom inset includes the capsule, so at the largest text sizes it scrolls and "Browse Stocks" stays reachable.
- **Pull to refresh** shares Stocks' behavior through a `useListRefresh` hook extracted from `StocksScreen`: a pull reconnects, then refreshes once with rows on screen, or refetches otherwise, posting "Couldn't refresh" for a failure while live. It isn't offered while the list is empty.
- **The caption,** "Simulated market · 24-hour change", shows above the card and hides while the list is empty.
- **The Android app bar** takes `app-bar-scrolled` once the list leaves its top, as Stocks does.
- **No visibility tracking:** `HoldWatched` already keeps every watched stock subscribed for the session.

**Considered:** composing the screen in its route file from `StockList` and `useWatchedIds()`. Route files stay thin wiring, as they are for every other screen.

### 6. The long-press menus replace plan 006's stand-ins

**Decision:**

- **iOS:** `Link.Menu` with one `Link.MenuAction`, "Add to Watchlist" with `star` or "Remove from Watchlist" with `star.slash`, not styled as destructive, since it's undone with one swipe and red is reserved for performance; and the `Link.Preview` from Decision 7. Tapping the preview opens `asset/[id]`.
- **Android:** one menu per screen, an Expo UI `DropdownMenu` wrapped as `RowMenu` in `ui/native`, hanging from a 1-point box at the long-pressed row's end edge spanning the row's height, measured when the long-press fires, so Compose places it under the row, aligned to that edge, or above it when there's no room. Its items, fixed when it opens, are "Add to Watchlist" or "Remove from Watchlist", then "Open". The long-press plays `menuOpen`, and the row stays pressed while its menu is open.
- **Android's icons** are Material Symbols vector drawables, `star`, `star` filled and `north_east`, from Google's [material-design-icons](https://github.com/google/material-design-icons/tree/master/symbols/android) repository under Apache 2.0, loaded through Metro as Expo UI's `Icon` documents. Expo UI's development-build parser ignores `autoMirrored`, so `north_east` is mirrored explicitly in right-to-left layouts. Labels use `text-primary` and icons `text-secondary` on `surface-elevated`, set explicitly, following Material 3's list tokens.
- **In Stocks** the action toggles the store at once, and the row's star switches at once, since the menu is still closing.
- **In the Watchlist** "Remove from Watchlist" updates the store at once, and once the menu has gone, the row slides out and its slot closes (Decision 3). Neither platform's API reports when its menu has finished closing: expo-router's `Link` exposes no close callback, and Expo UI's `DropdownMenu` only `onDismissRequest`. So each platform waits one constant, measured on device from the action to the last frame showing the menu, its preview or its dimming, with Reduce Motion off and on, keeping the larger value plus one frame. The first measurement on iOS, with a placeholder preview, put the dismissal at about 150 to 200 ms.
- **Both menus play `toggleOn` or `toggleOff` at the action,** as `motion.md` 4.3 asks.
- **When the Android menu closes without a removal,** TalkBack's focus returns to the row.
- The development-only long-press from plan 006, Decision 1, goes.

**Considered:**

- **One `DropdownMenu` per row,** which mounts a Compose host in every row.
- **Mounting the menu's host inside the long-pressed row only while it's open,** which the staff engineer suggested. It needs no window coordinates, but the screen-level menu worked on the first try on device, and it keeps the Compose host out of the row.

### 7. The iOS preview shows the week in the sparkline style

**Decision,** Aitor's: the preview shows the 1W range drawn like the row's sparkline.

- **Anatomy,** on `surface-elevated`: the row's own header, the monogram at 36 points, growing with the text as in the row, and the symbol in `row-symbol` with the watched star over the name in `row-name`, one line, truncating, so the bold word stays the same as the preview lifts out of the row; the live price in `price-display`, shrinking to fit rather than truncating; the 1W change, such as "▲ +3.10%", in `change-detail` in its tone, with "Past week" after it in `context-label` and `text-secondary`; then the week's line.
- **Spacing:** 16 points on every side; 12 below the header, 4 between the price and the change, 12 above the line. The line is 96 points tall at every text size, about 3.5:1 at full width, near the app's other charts. The preview is `min(370, window width − 32)` wide and 256 points tall at the default text size; its text scales up to the row's cap, and it grows taller, to 291 points, rather than shrinking the line. The header alone is 124 points.
- **The line** uses the sparkline's renderer: d3-shape's monotone curve through `drawSparkline` into a Skia path, stroked at 2 points with round caps, since 1.6 reads as a hairline next to a 40-point price, inset by half its stroke, with no fill, axes or dot, and time running left to right in every layout. Its tone comes from the week's displayed change, `up`, `down` or `neutral`.
- **The data:** `useAssetHistory(id, '1W')`. A pure `weekLine(history, headline)` appends the live price after the last point, at the later of its time and the last point's, so the line ends where the price is and its end follows ticks, as a sparkline's does; a new weekly high or low rescales it at once. The change compares the live price with the week's first point through `changeRatio`, so the number and the line always agree, and its tone comes from the displayed value, as record 0009 decides.
- **Loading:** press-in on iOS prefetches the 1W history with the detail and the 1D history. Until the week arrives, the change shows a block sized to "▲ +00.00%" and the line a still skeleton line, as one opaque layer over the content; "Past week" shows at once. Once the week has laid out, the layer fades over `duration.standard` with `easing.fade`, as `motion.md` 4.8 describes. The block shimmers after `delay.dimLoading`. A cached week shows with no skeleton. In dark mode the skeleton uses a new `skeleton-elevated` token, `#2B303A`, since `skeleton` nearly vanishes on `surface-elevated` (about 1.09:1); light keeps `skeleton`'s value.
- **Its size is decided at press-in and kept,** since iOS reads the preview's preferred size once, when it opens: the full layout when a week is cached or can still load, and the header only, sized to it, when nothing is cached and the capsule already shows a problem or the last request for the week failed. A request that fails while the preview is open keeps the full size, with the skeleton still and "—" for the change.
- **Stale:** the price, change and line in `stale`, with the clock after the price, as the row marks its price, in both layouts: 32 points, 0.8 of `price-display`'s size, the row's ratio, 8 points after it, scaling with the price to the row's cap. The row's clock sits before its end-aligned price and the preview's after its start-aligned one, each on the price's free side. The price always leaves the clock's slot free, so a change of state while the preview is open neither moves nor resizes it. "Past week" stays, since the week's change needs its period; the detail screen replaces the period with "Last updated" because its range selector names the range.
- **Screen readers:** the preview is one element, labeled "Apple Inc., AAPL", with the value "$187.42, up 3.10% over the past week", plus ", may be out of date" while stale, each tone a whole template; the arrow and the line are hidden.
- **Tapping it** opens `asset/[id]` with no range parameter, so the detail screen shows 1D, as every opening does.

**Considered:**

- **Plan 007's 1D chart,** which repeated the row's sparkline in another color and tied this plan to 007's.
- **The 24-hour change beside a 1W line,** where the number and the line would disagree.
- **A line with no live end,** which would stop short of the price shown above it.
- **Skeleton blocks for the whole line area,** a heavy slab standing in for a 2-point stroke.
- **The clock before "Past week",** as the detail header places it, where it leads "Last updated". Next to "Past week" it read as part of the period, it left the header-only layout's price marked by color alone, and it moved "Past week" when the state changed. Aitor asked why it differed from the row and found it too small; the product designer proposed the clock after the price.
- **A 56-point line in a 210-point preview,** about 6:1, which flattened the week next to the app's other charts at about 2:1. Aitor asked for more height after testing, and the product designer proposed 96.
- **The name over the symbol,** as plan 002's `long-press` card drew it, which swapped the row's bold word as the preview lifted. Aitor asked why it differed from the row, and the product designer found no reason for it.

### 8. A screen reader's removal moves focus once the row has gone and the confirmation has been spoken

**Decision:** on a Watchlist row, the screen-reader action "Remove from Watchlist" updates the store, announces "Removed from Watchlist", queued on iOS as the capsule's announcements are, and runs Decision 3's slide and collapse. The leaving row stays accessible meanwhile, so the screen reader's cursor isn't lost. Once the row has unmounted, and on iOS once `announcementFinished` has fired, focus moves through `AccessibilityInfo.sendAccessibilityEvent(ref, 'focus')` to the row that took its place, to the row above when the last row went, or to the empty state's title once its fade has ended. Rows register their accessible element by id with the screen.

**Considered:**

- **Moving focus at the action,** which moves the focused element during the collapse.
- **`AccessibilityInfo.setAccessibilityFocus`,** deprecated in React Native 0.88 in favor of `sendAccessibilityEvent`.

### 9. Where the pieces live

| Piece | Home | Why |
|---|---|---|
| `WatchlistScreen`, `WatchlistList`, `withLeaving`, the leaving row's `Collapse`, the end spacer, `RowPreview`, `weekLine`, the screen's menu and focus registries, `useListRefresh` | `features/markets` | They render the market's rows and read its hooks |
| `WatchSwipe`'s exit request, the store, `HoldWatched` | `features/watchlist` | Plan 006's home for watching |
| `SwipeRow`'s exit request, its held and fading content, `SwipeExit` | `ui/gestures` | Generic |
| `StateView`'s `entering` option | `ui/state` | Generic |
| `RowMenu`, `.android.tsx` with Expo UI and `.ios.tsx` rendering nothing, and its vector drawables | `ui/native` | Only `ui/native` imports Expo UI |

## Design

### Layout

```
apps/mobile/src/
  app/(watchlist)/watchlist.tsx         the route imports WatchlistScreen from features/markets
  features/
    markets/
      WatchlistScreen.tsx               rows from the store and the list, leaving rows, states
      useListRefresh.ts                 pull to refresh, shared with StocksScreen
      watchlist/WatchlistList.tsx       one card in a Reanimated scroll view, the end spacer
      watchlist/Collapse.tsx            a leaving row's slot closing on the UI thread
      watchlist/leaving.ts              withLeaving
      watchlist/removal.ts              the screen's removal for the menu and the screen reader
      menu/RowMenuProvider.tsx          one Android menu per screen
      preview/RowPreview.tsx            the iOS preview
      preview/weekLine.ts               the week's points and change
      row/StockRow.tsx, RowFrame.tsx    + a row inside a card that draws its own corners; variant,
                                          exit request and leaving
      row/RowA11y.tsx                   + Link.Menu and Link.Preview, Android's long-press, the
                                          frozen leaving row, the focus registry
    watchlist/
      WatchSwipe.tsx                    + the exit request
      WatchlistScreen.tsx               removed
      locales/{en,es}.json              + the empty state
    gallery/sections/                   + Watchlist removal, Long-press preview
  ui/
    gestures/SwipeRow.tsx, SwipeExit.tsx  + the exit request, the held and fading content, the
                                            UI-thread start of what follows
    state/StateView.tsx                 + entering: 'fade' | 'none'
    native/RowMenu.{android,ios}.tsx    + the Android menu, and icons/*.xml
    icons/                              + the empty Watchlist's outline star
    theme/                              + skeleton-elevated
```

No native dependency changes: Expo UI's `DropdownMenu` and `Icon` and expo-router's `Link.Preview` are already installed, so no rebuild is needed.

### Data flow

```
watchlist store ──▶ useWatchedIds ──┐
useAssetList ───────────────────────┼─▶ WatchlistScreen ─▶ withLeaving ─▶ WatchlistList ─▶ Collapse ─▶ StockRow
                                    └─▶ useRowLayout(all assets) ─────────────────────────────────────┘
removal (swipe, menu, screen reader) ─▶ leaving set + store.remove, one callback
   ─▶ UI thread: slide + content fade + withDelay(collapse) ─▶ scheduleOnRN(gone) ─▶ leaving set
RowA11y ─▶ press-in prefetch: detail, 1D, and 1W on iOS
        ─▶ Link.Preview ─▶ RowPreview ◀─ useAssetHistory(id, '1W'), useLiveQuote, useStale
        ─▶ Android long-press ─▶ RowMenuProvider ─▶ RowMenu (Expo UI DropdownMenu)
```

### States on the Watchlist

| State | What renders | Capsule and flags |
|---|---|---|
| Empty | `StateView` on the first frame with no fade, whatever the list query's state: the outline star at 48 points in `text-tertiary`, "Nothing on your Watchlist yet", "Swipe a stock, or open it and tap the star, to add it here." and "Browse Stocks", which opens Stocks; no caption, no refresh control | None |
| First load with starred stocks | The caption and one placeholder per starred id, capped at the screen, fading into rows as on Stocks; ids the list turns out not to have leave the card shorter at once | Nothing until the grace period |
| Loaded and live | The caption and rows, newest first | None |
| A starred id missing from the list | Its row is hidden and its id stays saved; the empty state shows when no row is visible. A row hidden by a refetch while the Watchlist is in view goes at once, since the server, not the user, removed it | None |
| Error while connected, with starred stocks | The error view with "Try again", which brings back one placeholder per starred id | `useFullScreenState(true)` while it shows |
| Refreshing, refresh failed, waiting, reconnecting, offline, back online | As on Stocks | As on Stocks |
| Removing | Decision 3's slide and collapse | None |
| The last row removed | The card and caption fade while the empty state fades in | None |

### The long-press preview

```
┌──────────────────────────────────────────┐
│ (A)  AAPL ★                              │  16 on every side; monogram 36; the row's identity:
│      Apple Inc.                          │  symbol in row-symbol with the star, name in row-name
│                                          │  12
│ $187.42                                  │  price-display, live, shrinks to fit
│ ▲ +3.10%  Past week                      │  4 above; change-detail in its tone, context-label
│                         ╭─╮   ╭──╮       │  12 above
│  ╭──╮     ╭───╮   ╭────╯  ╰───╯   ╰─     │  the week's line, 2 points, 96 tall
│ ─╯  ╰─────╯   ╰───╯                      │  16 bottom
└──────────────────────────────────────────┘
```

Header only: the monogram, symbol, name and price, 124 points. Stale: "$187.42 ◷", in the stale tone, in both layouts.

### Microinteractions

From `motion.md`, with the motion designer's review.

| Moment | Motion | Haptic | Reduced motion |
|---|---|---|---|
| Swipe to remove, 4.3 and 4.11 | Slides to the trailing edge over `duration.standard` with `easing.out`; the action's icon and label hold their place and fade over `duration.fast` with `easing.fade`; then the collapse | `toggleOff` in the release frame | The row and its slot go within 2 frames of the release, with the rows below in place in that frame |
| The collapse, 4.11 | Starts `duration.fast` after the slide, when the content has faded; the slot closes over `duration.standard` with `easing.move`, and the rows below and the card's edge move in the same frames; a spacer holds the offset at the list's end | None | None: one frame |
| Remove from the menu, Watchlist | At rest until the menu and preview have gone, one measured constant per platform, then the slide from rest and the collapse | `toggleOff` at the action | Held until the menu has gone, then removed in one frame |
| Remove from a screen reader | The slide from rest with no wait, then the collapse; focus moves once the row has gone and the confirmation has been spoken | None from the app | Removed in the action's commit |
| The only row | Slides out; then the card and the caption fade out over `duration.standard` with `easing.fade` while the empty state fades in over the same 200 ms; no collapse | None | All in one frame |
| Toggle from the menu, Stocks | The row's star switches at once | `toggleOn` or `toggleOff` at the action | The same |
| Removed or added elsewhere | The Watchlist is already in its final state when it shows | None | The same |
| Android long-press, 4.10 | Compose's menu motion; the row stays pressed while its menu is open | `menuOpen` | The system's |
| iOS long-press, 4.10 | The system lifts the preview | The system's | The system's |
| The preview's line loading | A block and a still skeleton line, the block shimmering after `delay.dimLoading`; once the week has laid out, they fade over `duration.standard` with `easing.fade` over the line; a cached week shows no skeleton; the size never changes while open | None | Still skeleton; the fade stays |
| A tick in the preview | The price, change and the line's end update in place; a new high or low rescales the line at once | None | The same |

### Strings

New keys, against [`ux-foundations.md`, section 7](../docs/design/ux-foundations.md#7-content-direction); the Spanish strings are proposals for Aitor to review.

| Namespace | English | Spanish |
|---|---|---|
| `watchlist` | Nothing on your Watchlist yet / Swipe a stock, or open it and tap the star, to add it here. / Browse Stocks | Aún no hay nada en Favoritos / Desliza una acción, o ábrela y toca la estrella, para añadirla aquí. / Explorar acciones |
| `markets` | Past week, as a period key `period.1W`, so plan 007's period labels can share it | Última semana |
| `markets` | {{price}}, up {{percent}} over the past week / {{price}}, down {{percent}} over the past week / {{price}}, unchanged over the past week | {{price}}, sube un {{percent}} en la última semana / {{price}}, baja un {{percent}} en la última semana / {{price}}, sin cambios en la última semana |
| `markets` | Open | Abrir |

### Spec refinements

Each in the commit of the task that needs it, and listed in the plan's Outcome for Aitor.

| Where | Change | From |
|---|---|---|
| `ux-foundations.md` §4 States | Empty with no fade on first appearance; Removing; The last row removed | Product designer |
| §4 Interactions | The swipe's and the menu's removal: the row slides out, then its slot closes with the rows below and the card's edge; the content fades first; at the end of a scrolled list, space opens below the card; reduced motion; removals made elsewhere apply at once; a screen reader's removal moves focus after the confirmation, to the row above when the last row goes | Aitor; Decisions 2, 3 and 8 |
| §4 Acceptance criteria | Removing by any path shows no blank frame, overlap, jump or row returning, and nothing above moves; under reduced motion it goes in one frame | Product designer |
| §5.1 Acceptance criteria | The same-commit test: each instance shows the new price, each its own change, and the stars update in the same render; the preview shows the watched star | Product designer |
| §5.2 | The table's Android component, Preview, Items (not destructive), Loading and Offline rows; why the preview shows the week; that opening shows 1D | Aitor; Decisions 6 and 7 |
| §6 Long-press preview, Empty and error states, Icons | The preview's anatomy, sizes and stroke; first appearance with no fade and scrolling at large sizes; the empty Watchlist's and the menus' icons | Product designer |
| §7 | "Past week" / "Última semana", "Open" / "Abrir", the preview's spoken value | Decision 7 |
| `motion.md` section 2 | `duration.fast`: a removed row's content fading; `duration.standard`: a removed row's slot closing, the empty Watchlist fading in; `easing.move`: a removed row's slot closing | Motion designer |
| `motion.md` 4 opening, 4.3, 4.8, 4.10, 4.11, 6 | 4.11 no longer optional, with its seven points from Decision 3; 4.3's Watchlist release points to it; 4.8 covers the preview's skeleton line; 4.10's line is the week's; section 6 adds the removal's feel checks | Aitor; motion designer |
| `tokens.md` and `tokens.json` | `skeleton-elevated`, with its contrast row | Product designer |
| `docs/design/README.md` | The "spec takes precedence" table gains the `long-press` card, whose export still shows the 1D chart | Product manager |

### Gallery

- **Watchlist removal:** a card of five sample rows on the gallery's market, through `WatchlistList` with its own ids and removal callback, so the real watchlist stays as it is; a swipe on any row, and a button that removes the first, a middle or the last row as the menu and the screen reader do; two removals in a row; the only row; a right-to-left card; and "Restore".
- **Long-press preview:** `RowPreview` loading, up, down, neutral, stale and header only, at the preview's size, at the largest text and in a right-to-left layout, on the gallery's market.
- **States:** the empty Watchlist, with and without its fade, next to plan 006's views.

### Tests

| Module | Covers |
|---|---|
| `withLeaving` | A leaving id kept after the row it followed; first and last rows; two leaving side by side or apart; one gone while another still leaves; one watched again; an empty store with one leaving |
| `WatchlistScreen` | The empty state on the first render with no placeholder and no fade, whatever the query; one placeholder per starred id; rows newest first; a missing id hidden and the empty state when none show; the caption hidden when empty; every commit holding a removed row until it reports gone (`Profiler`); a removal while blurred applying at once; reduced motion removing at once, and a menu removal under reduced motion held until the menu's constant; the leaving set clearing on blur and on timeout; no refresh control while empty |
| The shared layout | Removing the widest-price and the widest-symbol stock leaves the layout unchanged |
| The leaving row | Renders watched, with no actions and no press, after the store drops it |
| `SwipeRow` and `Collapse` | The exit request from rest; the content held and fading; the collapse starting `duration.fast` after the slide; the end reported once; all immediate under reduced motion |
| The end spacer | Its formula as a pure worklet: growing during a collapse at the end, zero elsewhere, only shrinking afterward, set at once under reduced motion |
| `weekLine` | The live price appended after the last point; a price older than the last point placed at the last point's time; a flat week; the change against the first point; four-decimal prices |
| `RowPreview` | The header, the change with "Past week" and the line once the week loads; the skeleton while loading; stale marks with the clock after the price, in both layouts, the price's position and size unchanged when the state flips; the header only when decided at press-in; the size kept when a request fails while open; one accessible element |
| Menus | iOS: one action whose label follows the state, frozen on a leaving row, toggling the store; Android: a long-press opening one menu at the row with `menuOpen`, its items fixed when it opens, "Open" navigating; in the Watchlist, the removal starting after each platform's constant |
| Screen readers | The action announcing once and moving focus, after the unmount and on iOS after `announcementFinished`, to the next row, the row above or the empty state's title |
| The same commit, `ux-foundations.md` 5.1 | Plan 006's test renders `RowPreview` directly and the Watchlist's real row: one tick shows the new price in the row, the Watchlist's row and the preview, and the preview's 1W change, in the same commit |

### Hand-offs to later plans

| Plan | Item |
|---|---|
| 007 | The preview opens `asset/[id]` with no range parameter; opening a preview preloads that screen and keeps it mounted after a dismiss, so the detail screen should be cheap while unfocused, holding its subscriptions only while focused; the detail header's 1W change uses the same reference and formula as the preview, the week's first point against the live price; "Past week" is the `period.1W` key; the detail header joins the same-commit test beside the preview; whichever plan merges second checks that unstarring from the detail header and going back shows the Watchlist without the row |
| 009 | The feel of the slide, the 150 ms overlap and the collapse, `easing.move`'s quick first 40 ms, the accent band's last frames and the label's fade on the menu path; both menu constants and the menu haptics on physical phones; VoiceOver's focus after a removal on a physical iPhone; the preview's monogram once logos arrive; negatives written with the true minus sign "−" (U+2212), as wide as "+", in the shared number formatting, so a falling week's change fills the preview's loading placeholder and "Past week" no longer moves about 3 points when the week arrives, with screen readers checked (Aitor, 2026-11-28) |
| 010 | The QA flow "star in Stocks, see it in the Watchlist, unstar it there" with the removal; the frame-checking script in `verify-on-device` for regression checks |

## Tasks

0. Save this plan as `plans/008-watchlist.md` with status Accepted, add [record 0012](../docs/decisions/0012-watchlist-list.md) with record 0001's "Partly replaced by" row and both indexes, and update `plans/README.md`'s 008 row: `docs(plans): add 008-watchlist`.
1. The animated-rows check: the Watchlist's first cut with the swipe's removal on approach (b), the shared layout from the whole market, and one confirmation recording of (a) on each platform: `feat(markets): add the Watchlist's first cut`. Add (a)'s result to record 0001's Validation: `docs(decisions): add the animated rows result`.
2. The leaving set, the frozen leaving row, the UI-thread timeline for every path, the only row, the end spacer, reduced motion, and their tests: `feat(markets): animate removals from the Watchlist`.
3. The Watchlist's states: the empty state with `StateView`'s `entering` option, placeholders, the shared pull to refresh, the caption and the Android app bar, with tests: `feat(markets): add the Watchlist's states`.
4. The menus: `RowMenu` with the vector drawables, the iOS menu, the Watchlist's removal after each measured constant, with tests: `feat(markets): add the long-press menus`.
5. The preview: `weekLine`, `RowPreview`, `skeleton-elevated`, the 1W prefetch, with tests: `feat(markets): add the long-press preview`.
6. The screen reader's removal and focus: `feat(markets): move focus after a removal`.
7. The gallery sections: `feat(gallery): add the Watchlist's components`.
8. The removal matrix on both devices, the release profile, the 40-row cold start and ticks, and the per-tick cost of the menus on rows, with any fix in its own commit.
9. The spec refinements in their own commit: `docs(design): update the Watchlist, removal and preview`; then `CLAUDE.md` (the lists row, the Watchlist), the rules and `verify-on-device`, with the frame-checking script: `docs: update the guide for the Watchlist`.

## Acceptance criteria

**The check:** approach (b) passes the removal criteria below on both platforms, and records 0001 and 0012 hold the result.

**Watchlist, on both platforms:**

- Starring B and then A in Stocks shows A above B in the Watchlist, and a visible price there changes within 3 seconds of opening the tab.
- With nothing starred, the empty state shows on the first frame with no placeholder and no fade, even with `FAIL=list`; "Browse Stocks" opens Stocks.
- With starred stocks and `DELAY=list:5000`, one placeholder per starred stock shows, then the rows fade in; with every stock starred, placeholders fill the screen and stop.
- With a starred stock hidden through `pnpm market switches '{"hide":[…]}'`, its row is hidden and its id stays saved; with every starred stock hidden, the empty state shows.
- After a force quit, the Watchlist shows the same rows in the same order on the first frame.
- Swiping a Watchlist row reveals "Remove" with the slashed star.
- Tapping a Watchlist row opens the stock in the Watchlist tab's stack; back returns at the same scroll position.
- The states shared with Stocks behave as on Stocks: pull to refresh with the spinner above the large title and no jump, "Couldn't refresh", the capsule and stale marks with the server stopped, the error view with `FAIL=list`, the last row fully above the capsule.
- On iOS the large title collapses with the list and the tab bar shows its scroll-edge effect; on Android the app bar takes `app-bar-scrolled` once the list scrolls.
- At the largest text sizes, in English and Spanish, "Browse Stocks" is reachable above the capsule.

**Removing, on both platforms,** from 60 fps recordings measured on their own frame times, t = 0 being the slide's first moving frame and a px one device pixel:

1. **Nothing above moves:** the rows above, the caption (except for the only row), the title and the tab bar move 0 px on every frame, until the user scrolls.
2. **The slide:** the row never moves back toward rest and leaves the card at 200 ms ± 1 frame. The icon and label move 0 px after the commit, are gone by 150 ms ± 1 frame, and show no pixel once the rows below have started moving.
3. **The collapse:** the rows below first move at 150 ms ± 1 frame; on every frame each row below and the card's bottom edge share one displacement within 1 px, which never decreases, never exceeds the slot's height plus 1 px, stays within 3 points of `easing.move` with its start fitted once, and is final within 1 px at 350 ms ± 1 frame; the unmount changes nothing.
4. **No drops:** while under 95% of the slot, no two consecutive frames show the same displacement and no step exceeds 40% of the slot; recorders that duplicate frames are checked on the release profile instead.
5. **The slot is filled:** until it closes, it shows only the leaving row, the accent and the fading content; no background inside the card's outline, nothing over the rows above, and the card's corners unchanged while a row remains.
6. **At the end of a scrolled list:** criterion 1 holds, and the card's edge stays where the collapse left it until the user scrolls; after five removals from the end, nothing above has moved.
7. **The only row:** the card and the caption are at 50% ± 10% opacity 100 ms into their fade, gone with the empty state fully in at 350 ms ± 1 frame; the card's size never changes, and the empty state's position matches its first-frame position within 1 px.
8. **Rapid removals:** a second removal committed while the first row is still sliding or closing moves the rows below by the sum of both curves, within 1 px.
9. **Live ticks:** criteria 1 to 5 hold at the default tick rate and with `TICK_RATE=20`.
10. **The menu:** the row stays at 0 px until the menu, its preview and its dimming have gone, and starts sliding 1 to 3 frames after the last frame that shows any of them.
11. **Reduced motion:** the slot goes between two consecutive frames, within 2 frames of the release, the menu's close or the action, with the rows below final in that frame and nothing moving after.
12. **Haptics:** one `toggleOff` per swipe or menu removal, in `dumpsys vibrator_manager` on Android and the gallery's haptic log on iOS, and none for the screen-reader path or during the motion.
13. **The release profile:** over 10 removals, including the first row of a 40-row Watchlist, no hang on iOS, and on Android late frames within a few percent of 10 swipes that return home, none over twice the frame budget.

Also on removing:

- (Test) Each path's commit updates the store and every mounted row for that id in one render. On device, switching to Stocks right after a removal shows the row without its star and with no star animation.
- A removal made in Stocks or from a menu in Stocks shows the Watchlist already without the row when it opens.

**Long-press:**

- iOS: long-pressing a row in either tab lifts the preview with one action; its label and icon follow the stock's state, and don't change while the menu closes; tapping the preview opens the stock; the preview's first visible frame shows its header with the live price, never an empty card.
- Android: long-pressing a row opens the menu anchored at the row's end edge, below it or above it near the screen's end, fully on screen, with the toggle and "Open"; one `menuOpen` per opening; "Open" opens the stock; dismissing it returns TalkBack's focus to the row.
- Starring or unstarring from either platform's menu in Stocks switches the star at once, with no pop, and plays one toggle haptic.
- At 200% font scale in English and Spanish, "Remove from Watchlist" and "Quitar de Favoritos" wrap rather than truncate.

**The preview:**

- It shows the monogram, the symbol with the watched star over the name, live price, the 1W change with "Past week" and the week's line, green for a rising week and red for a falling one, with no fill, axes or dot.
- The change equals the live price against the week's first point, and the line ends at the live price; both update with ticks.
- With `DELAY=history:1W:3000`, the skeleton shows, then fades into the line, and the preview's size doesn't change.
- With `FAIL=history:1W` set before the press, the preview shows the header only; set while it's open, the size holds and the change shows "—".
- With the server stopped within 5 minutes of a preview, that stock's week shows with stale marks and the clock after the price; a stock never previewed shows the header only, its price marked with the clock.
- In the accessibility tree, the preview is one element with its label and spoken value.

**Accessibility and text:**

- On iOS the row's accessibility tree offers "Remove from Watchlist" in the Watchlist; with TalkBack on Android, running it announces "Removed from Watchlist" once, uncut, and focus lands on the next row after the collapse, on the row above for the last row, or on the empty state's title for the only row.
- In Spanish at the default and largest text sizes: the empty state, "Quitar de Favoritos", "Abrir" and "Última semana" fit without truncation; the preview's price and change read like "1234,56 US$" and "▲ +3,10 %".
- The Android menu's text and icons on `surface-elevated`, the preview's up, down and stale text on `surface-elevated`, and `skeleton-elevated`, meet `tokens.md` in both themes; Android's menu items are at least 48 dp tall.

**Builds and tests:**

- The gallery shows each new component in its states.
- `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.

## Verification

| Criterion | How |
|---|---|
| Commands | `pnpm typecheck`, `pnpm lint` and `pnpm test` from the root |
| The removal matrix | Per platform, with live ticks: **swipe** on the first, a middle and the last row at the top of the list; a middle row with the list scrolled to its middle; the last row, and then five removals, with the list scrolled to its end; the only row; a second removal committed while the first is still moving; a middle row with `TICK_RATE=20`; the first row of a 40-row Watchlist; the only row at the largest text size. **Menu** on a middle and the last row. **Screen-reader action** on a middle row. **Reduced motion** on swipe, menu and screen reader on a middle row, and the only row. Not frame-stepped: an unwatch from Stocks and from a Stocks menu, a first-frame screenshot of the Watchlist |
| Recording and measuring | Android: `adb shell screenrecord`, which keeps a steady 60 fps, measured on its own frame times. iOS: `xcrun simctl io recordVideo`, whose variable frame times are too irregular for timing, so iOS recordings check the geometry, criteria 1, 3's shared displacement, 5, 6 and 7, and timing comes from Android and the release profiles. A script, committed with `verify-on-device` in task 9, scans three columns of each frame, the card's leading padding, the monograms and the trailing padding, and reports each criterion |
| Profile | The `perf-check` skill's native profiler steps on release builds, `expo run:ios --configuration Release` and `expo run:android --variant release`, over ten removals against ten swipes that return home; the cold start and React commits per tick with every stock watched and the Watchlist hidden; ticks on rows with the menus and previews in place; a dismissed preview's preloaded detail screen |
| Menus | Argent's long-press on rows in both tabs, the accessibility tree and screenshots; `adb shell dumpsys vibrator_manager` for `menuOpen` and the toggles; each menu's dismissal timed in recordings with Reduce Motion off and on; Android's anchor checked with the "Force RTL layout direction" developer option |
| Preview | Long-press with the server live, delayed, failing, stopped after a preview and stopped before any, compared against the gallery's states |
| States | Every state in light English through the mock server's switches; dark, Spanish and the largest text on the empty, loaded and stale states and the preview |
| Screen readers | The accessibility tree on iOS; TalkBack on the emulator for the action, the announcement, the focus and the Android menu |
| Logs | `debugger-log-registry` shows no warnings or errors from the app after the run |

## Risks

| Risk | Mitigation |
|---|---|
| Animating a height runs layout on the UI thread every frame, and a React commit in flight, from ticks, pauses Reanimated's own commits until it mounts, so frames can land late (Reanimated's [performance guide](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance/), [issue #6854](https://github.com/software-mansion/react-native-reanimated/issues/6854)) | No `setState` and no `onLayout` during the motion; the spacer in the scroll handler; the release profile at the default and the headroom tick rates |
| Every watched row mounts at launch, since native tabs mount both tabs | Task 8 profiles the cold start and ticks with every stock watched; the card renders its rows once the tab is first focused if the cost shows |
| Neither menu API reports when its menu has closed | One constant per platform, measured with Reduce Motion off and on; criterion 10 bounds the wait |
| `Link.Preview` mounts its content only once the preview opens, and preloads the detail screen at the same moment, so its first frame could be empty | The 1W prefetch on press-in, the header from the list's cache, a recording of the lift, and the 007 hand-off |
| Each tick re-renders `RowA11y`, which now also renders the menu and the preview's host | Task 8 measures it with `perf-check`; the prepared fix is a child that reads the spoken value itself |
| Simulator recordings have irregular frame times | Timing comes from Android's steady recordings and the release profiles; iOS recordings check the geometry |
| A vector drawable doesn't resolve in an Android release build | Metro bundles `xml` as a drawable resource and Expo UI loads it by name; the release build in task 8 opens the menu |
| Plan 007 changes the same files in parallel | Small, separate edits in shared files; each plan keeps its own README row |

## Outcome

The Watchlist tab shows the starred stocks, newest first, in the same live rows as Stocks, inside one card on a Reanimated scroll view. Removing a stock by swipe, long-press menu or screen-reader action slides its row out, then closes the gap, with the rows below and the card's edge moving together while nothing above moves. Long-press opens the native menu on both platforms and, on iOS, a preview of the stock's week drawn like its sparkline. Each piece is in the gallery. The checks below ran on the iOS 27.2 simulator "iPhone 18 Pro (008)" and the `Pixel_10_Pro_008` emulator on API 37, this plan's own devices beside plan 007's.

- **`features/markets`:**
  - `WatchlistScreen` and `WatchlistList`: the store's order over the list query's assets, the empty state on the first frame, placeholders, the error view, pull to refresh through the shared `useListRefresh`, the caption and Android's scrolled app bar;
  - the removal: `withLeaving` and `useLeaving`, the frozen leaving row, `Collapse` closing a slot on the UI thread, the closing channels and the end spacer in `closing.ts`, the only row's fade into the empty state, and `removal.ts` for the menu and screen-reader paths;
  - the menus: `RowMenuProvider` with one Android menu per screen, `Link.Menu` on iOS, and `menuCloseMs`, each menu's wait;
  - the preview: `RowPreview` and `weekLine`, with the 1W prefetch at press-in;
  - focus after a screen reader's removal, through `focus.ts` and the rows' registry;
  - `RowPressable` inside `RowA11y`, which reads the row's spoken value, so a tick no longer re-renders the menu and preview host.
- **`features/watchlist`:** `WatchSwipe`'s exit request and the frozen star; its placeholder screen is gone.
- **`ui`:** `SwipeRow`'s exit request and `SwipeExit` in `ui/gestures`; `StateView`'s `entering` option; `RowMenu` in `ui/native` with four Material Symbols drawables; the empty Watchlist's outline star; the `skeleton-elevated` token.
- **`core`:** `usePrefetch().historyState`, and `useCapsuleProblem` with its reader in `core/status`, so rows ask about the week and the capsule through hooks.
- **The gallery:** "Watchlist removal" and "Long-press preview" sections, and the empty Watchlist in States, on the gallery's own market.
- **Docs:** [record 0012](../docs/decisions/0012-watchlist-list.md), partly replacing record 0001 for the Watchlist, with this plan's results in its Validation; the spec refinements listed under Design, plus the preview's final anatomy in `ux-foundations.md` sections 5.2 and 6; `CLAUDE.md`, the Expo UI and testing rules, `perf-check`, and `verify-on-device` with two scripts that extract a recording's frames and measure a removal against the criteria.
- **Tests:** 634 in the app before plan 007 merged, and 723 after the rebase onto it, with plan 007's tests and one added below. The server's 114 and `contracts`' 66 are unchanged.

The differences from the plan, and why:

- **The preview's week has more room.** The first build gave the line what was left of a 210-point preview, about 56 by 338 points, roughly 6:1. Aitor found the week stretched out on device. The product designer proposed a 96-point line, about 3.5:1, in a 256-point preview that grows to 291 at the row's text cap, with 112 as the alternative, and Aitor chose 96. The iOS menu's wait still holds at the new size.
- **The preview leads with the row's identity.** It drew the name over the symbol, as plan 002's `long-press` card does, the reverse of the row. Aitor asked whether that was intentional. The product designer found it came from the card and was never decided, and proposed reusing the row's `Identity` and `Monogram`, so the bold symbol stays put as the preview lifts out of the row. Aitor chose to match the row.
- **The stale clock follows the preview's price, at 32 points.** The first build put a 13-point clock before "Past week". Aitor asked whether it should sit by the price, as in the row, and found it too small to notice. The product designer proposed the price's free side, after it, at the row's ratio of 0.8, with its slot always reserved so a change of state moves nothing, in both layouts. This also marks the header-only preview's stale price with more than color. Aitor chose that placement and size; "Past week" stays with no words added, the designer's recommendation.
- **The loading block covers only the change, 8 points before "Past week".** Decision 7 sized it to "▲ +00.00%". On device the block covered "Past week", since the loading change was one space wide. The block now covers a hidden one-digit change in the user's locale, such as "▲ +1.23%", so a usual week arrives in the same space. Aitor then asked for a gap between the block and "Past week", and the change's end margin moved outside the block. A falling week still moves "Past week" about 3 points, since "-" is narrower than "+"; Aitor handed the true minus sign to plan 009.
- **The header-only preview speaks only its price.** Aitor asked what happens when the connection returns while a header-only preview is open: it keeps its size, since iOS reads it once, its stale marks clear, and the week caches for the next long-press. Checking it on device showed its spoken value picking up the week's change once the week arrived, a change it doesn't show.
- **Each menu's wait follows the motion setting:** iOS 250 ms, or 330 ms under Reduce Motion; Android 130 ms, or none with animations off. Decision 6 asked for one constant per platform, the larger of the two settings plus a frame. Measured, iOS cross-fades its menu for about 330 ms under Reduce Motion against about 230 ms otherwise, and Android closes it in the next frame with animations off against about 116 ms otherwise, so one constant would either hold the row visibly or start it under the menu.
- **On Android, focus moves 500 ms after the removed row has gone.** TalkBack moves its own focus to the title once the focused row disappears, replacing the app's move. Waiting for it lands focus on the row that took the removed row's place, checked through TalkBack's Actions menu.
- **Under reduced motion, the menu and screen-reader paths keep a leaving entry until the row reports gone, in the same frame,** and only the swipe skips it; Decision 2 had the screen-reader path skip it too. A row waiting for its menu counts as staying, so the separator and the empty state wait with it.
- **Pull to refresh stays on a Watchlist emptied while in view,** until the screen blurs. Removing the refresh control remounted the scroll view's content and snapped the last row back before the card faded. The empty state on the first frame has none, as Decision 5 says.
- **A resting sparkline draws without shared values.** On Android's release build, Skia started a Reanimated mapper for every canvas render whose drawing held a shared value, and each mapper redrew its canvas on the main thread in the next frame. With 40 hidden Watchlist rows ticking, ten removals had 14 late frames. Sparklines now pass shared values only while they cross-fade, and the same removals had none.
- **Every watched row mounts at launch.** Decision 1 kept rendering the card's rows only after the tab's first focus as a fallback, should 40 mounted rows show a cost; the release cold start with 40 watched measured 104 to 117 ms, so it wasn't needed.

After plan 007 merged, the branch was rebased onto it. Both plans had changed `CLAUDE.md`, `plans/README.md`, `verify-on-device`, the design spec, the gallery's screen and catalogs, the icon set and the Watchlist feature's exports, and each conflict kept both plans' changes. Merging second, this plan ran the checks the two plans handed each other:

- **The detail header's 1W change uses the preview's formula,** the week's first point against the live price. On the iPhone both showed −4.19% at $264.07. The detail header joins the same-commit test on 1W, with Android's header star: one tick moves the rows, the preview and the header, and one star toggle changes all four stars.
- **Unstarring from the detail header and going back** shows the Watchlist without the row, on both platforms.
- **"Past week" comes from plan 007's shared period names,** in the common catalog, and the markets catalog drops its copy.
- **"Browse Stocks" opens the Stocks list itself.** It navigated to `/`, as plan 003's hand-off says, which pushed a second list over a detail left open in the Stocks tab, with a back button to it. It now pops the Stocks stack to its list before switching tabs, as the tab bar does when its selected tab is tapped; `router.dismissTo` doesn't cross tabs. The smoke test after the rebase found it, since plan 007's detail screen is the first screen that stays open in the Stocks tab.

Findings for later plans:

- **The true minus sign** is in plan 009's hand-offs: written app-wide, it keeps a falling week's change in the loading block's place.
- **A watch swipe in Stocks pops the star on the stock's new Watchlist row** in the hidden tab, since the swipe's mark is per stock. It shows only when switching tabs within the mark's 500 ms; scoping the mark to the swiped row would remove it.
- **Two results seen once in the smoke test, not reproduced:** on iOS, a detail screen opened from the preview listed the header price's rolling digits in the accessibility tree, which a second opening didn't, and is for plan 009's VoiceOver pass; on Android, two quick swipe removals on the Watchlist left both stocks back on it, in reverse order, which the same gestures didn't repeat in two more tries.
- **Tests the plan listed and the branch doesn't have:** every commit holding a removed row, checked with `Profiler`; no refresh control while empty; the placeholder count with every stock starred; and the layout unchanged when the widest stock leaves. The iOS menu's action is checked on device, since Jest's `Link.Preview` mock renders no menu; the Android menu's path is tested.

### Verification

| Check | Result |
|---|---|
| Commands | `pnpm typecheck` and `pnpm lint` pass; `pnpm test` passes 634 app tests, 114 server tests and 66 `contracts` tests, and 723 app tests after the rebase onto plan 007 |
| After plan 007 merged | On both devices, from the rebased branch: a stock starred from the detail header joins the Watchlist, and unstarred there leaves it on going back; the iOS preview's week and the detail header on 1W show the same change; the Android menu's Open reaches the detail screen; a swipe removal down to the empty state; and "Browse Stocks" with a detail left open in Stocks, on iOS before its fix and on both after it |
| The animated-rows check | (a) opened a background gap inside the card, 62 points on iOS and 73 dp on Android, the frame the row left the data; (b) kept the rows below against the closing slot on both. Records 0001 and 0012 hold the recordings' results |
| Removal geometry | iOS, middle row by swipe: the rows above moved 0.00 points, the rows below and the card's edge stayed within 0.17 and 0.33 points of the closing slot, and the collapse within 1.1 points of `easing.move`. The first row matched it, and the last row's rows above stayed within one device pixel. At the end of a scrolled 12-row list, nothing above moved and the spacer opened below. Android, middle row from the menu: nothing above moved, the rows below within 0.75 dp of the slot, the edge within 1.11 dp and the collapse within 1.8 dp of its curve. The only row from the menu stayed at rest until the menu had gone, then the card faded while the empty state faded in, with no overlap |
| Menus | iOS: the dimming is gone about 230 ms after the action, 228 ms at the preview's final size, and the row slides 2 to 3 frames later. Under Reduce Motion the cross-fade ends 315 to 340 ms after the action over three runs; a 340 ms wait started the row 3.4 frames after it, so the wait is 330. Android: the menu is gone about 116 ms after the tap; with animations off it closes in the next frame, and the row goes 2 frames after its last frame, in one frame |
| React commits | iOS development build, every stock watched, Stocks shown and the Watchlist hidden, 10 seconds at rest: `RowA11y` renders about 65 times a second, each row on its own ticks. Each tick also re-rendered the row's link, menu and preview host; after `RowPressable`, fiber renders fell from 35,492 to 16,667 and React's share of the time from 20% to 13% |
| Release builds, 2026-11-28, before the rebase onto plan 007 | iOS from `b4a48c7`, 40 watched: ten removals, including the first row six times, with no hang. Android from `b4a48c7`: 14 late frames of 6 to 44 ms over ten removals, against 1 over ten swipes that return home, so it failed; rebuilt from `bca280c` with the sparkline fix: none over ten removals, against 1 of 17 ms. Android cold start on that build: 89, 107 and 132 ms with 30 watched, and 104, 114 and 117 ms with 40 |
| Server states | `FAIL=list` shows the error view, and Try again brings the rows back; the preview with its week delayed, with the server stopped with and without a cached week, and with the connection returning while a header-only preview is open, recorded |
| Themes, languages and text | The Watchlist in light and dark on both, the iOS preview and the Android menu in dark; Spanish on both: "499,69 US$", "▼ -3,46 % Última semana", "Quitar de Favoritos" and "Abrir"; the largest text in Spanish on iOS and 200% on Android, with the preview growing taller and its line keeping its height |
| Screen readers | TalkBack: the row's "Remove from Watchlist" action from the Actions menu, focus on the row that took its place; iOS through the accessibility tree, with the preview as one element and its spoken value in both languages |
| Gallery | Both sections, with the right-to-left card and preview, two removals in a row and the preview's loading state |
| Logs | Nothing from the app at `warn` or `error`; only Legend List's "No unused container available" on Stocks, which `verify-on-device` lists |
| Not checked on device | From the removal matrix: a middle row with the list scrolled to its middle, five removals from the end, `TICK_RATE=20`, rapid removals frame by frame, the only row at the largest text, the screen-reader path frame by frame, and the only row under reduced motion, which is tested. Also the haptics, `DELAY=list`'s placeholders, a hidden starred stock, a force quit, `FAIL=history:1W`, the large title's collapse and pull to refresh on the Watchlist, the Android app bar's scrolled color, the Reduce Motion menu wait at the preview's final size, an iPhone SE and Display Zoom, and VoiceOver, which is plan 009's |
| Reviews | `/code-review` and the `code-reviewer` subagent, side by side. Fixed in `0184bd6` to `bbcc604`: the only row removed from the menu fading while the empty state already showed; a blank 150 ms before the empty state under reduced motion; the end spacer never resetting, and undercounting the scroll under iOS's large title; focus aimed at a hidden row, and moving at the end of any announcement; a Watchlist removal popping the Stocks star; the iOS menu's label changing while it closed; the loading placeholder's locale; rows reading the query client and the capsule's state directly rather than through hooks; the React Compiler skipping three components over lint suppressions; record 0012's results; the gallery writing to the real watchlist; and the nits. Answered: the Stocks swipe's star pop and the missing tests, under Findings |

### AI notes

- **How the plan ran:** Aitor asked for plans 007 and 008 to run in parallel as autonomous sessions, each in its own worktree with its own simulator and emulator, on plans Aitor pre-approved, stopping before the AI notes and the pull request for Aitor's review. An agent wrote each session's kickoff from that request. The kickoff added how to settle what the agent would normally ask: take the option easiest to change later and record it in the hand-off. Aitor then tested the branch on both devices with the agent.
- **Agents and tools:**
  - **Reviews of the draft:** the `staff-engineer`, `product-manager`, `product-designer` and `motion-designer` subagents, in parallel.
  - **During Aitor's testing:** the `product-designer` subagent, twice, on Aitor's questions.
  - **Skills and tools:** `write-plan`, `verify-on-device` and `perf-check`; Argent's recordings, React and native profilers, accessibility trees and log registry; `simctl` and `adb` screen recordings stepped frame by frame with ffmpeg and the measuring script now in `verify-on-device`; `adb` for TalkBack, the animation scales and cold starts, and `simctl` for Reduce Motion, text size and appearance.
  - **Reviews of the branch:** `/code-review` and the `code-reviewer` subagent, side by side; the Verification table's Reviews row lists what they found.
- **Decisions Aitor made:**
  - **Before the kickoff:**
    - **The removal animation is required,** no longer a nice-to-have: Aitor asked for removing a stock to animate smoothly, with no layout shift. The kickoff turned that into criteria: the row slides out, then the rows below and the card's edge close the gap together, with no jump, blank frame, overlap or flicker, while the rows above, the title and the scroll position stay put. It also set how to prove it: every way to remove and the hard cases, screen recordings stepped through with ffmpeg, a release profile, and other approaches if Legend List's layout animations couldn't do it cleanly.
    - **The iOS preview shows the week in the sparkline style:** Aitor pointed out that the row already shows 1D, so a 1D chart would repeat it in another color, and proposed the range after 1D. The kickoff added the 1W change with "Past week", so the number matches the line; a prefetch at press-in with a skeleton; and stale data offline, or the header alone. This removed the plan's dependency on plan 007, so the two plans ran side by side.
    - **The scope:** the kickoff kept out plan 009's palettes, card, logos and headers, which Aitor had moved to that plan, so the preview keeps the monogram.
  - **During testing,** each on the product designer's recommendation: a 96-point line, the row's identity order, and the clock after the price at 32 points. Then the true minus sign for plan 009.
- **What Aitor raised and challenged, and where each landed:**
  - **What was left to test.** The agent listed what needs a person: the removal's feel, the end of a scrolled list, the menu wait, VoiceOver and haptics on a phone, and the preview's states. Aitor started with the preview, and the agent ran the server states Aitor asked for.
  - **The preview's chart height.** Aitor felt the week looked stretched now that the preview showed 1W, and asked for more vertical space. The agent agreed, putting the line at about 6:1 against the row's 2:1, and asked the product designer, who proposed 96 or 112 points. Aitor chose 96.
  - **The preview's identity order.** Aitor asked why the preview put the company name first, in bold, over the ticker, the reverse of the list, and whether that was intentional. The agent first answered that Decision 7 specified it. The product designer traced it to plan 002's `long-press` card, never decided, and recommended the row's order. Aitor chose to match the row.
  - **The loading check, run at Aitor's request.** Aitor asked for the loading block to be 4 or 8 points shorter, with a gap in its place. The block had been covering the change's end margin; the margin moved out, leaving an 8-point gap. The agent flagged that a falling week still moves "Past week" about 3 points.
  - **The offline check, run at Aitor's request:** a cached week showed stale and an uncached one only its header, as the plan asked.
  - **The stale clock.** Aitor asked whether the clock should sit by the price, as in the list, and found it too small for a user to notice in the preview. The product designer agreed it belongs by the price, after it rather than before, at 32 points, and found two more issues in the agent's build: the header-only preview's stale price marked by color alone, and "Past week" jumping about 17 points when the clock appeared. Aitor chose the recommended placement and size.
  - **The connection returning.** Aitor asked what happens when the week isn't cached, the preview opens, and the connection comes back. The agent explained it from the code, checked it on the iPhone, and found the header-only preview speaking the week's change once it arrived; the fix is committed. Aitor asked to see the case, the agent recorded it, and Aitor approved it.
  - **The minus sign.** Aitor asked about the "-" in a falling change. The agent explained the hyphen against the true minus sign "−" and why switching is an app-wide change, and Aitor left it for plan 009.
  - **After plan 007 merged,** Aitor asked the agent to rebase and open the pull request, then for smoke tests on the devices and which conflicts had been hard. The smoke tests found "Browse Stocks" pushing a second Stocks list over a detail left open in that tab, now fixed and tested.
- **Choices the agent made in Aitor's place,** recorded in the plan for Aitor:
  - the Watchlist on approach (b), measured against (a), as record 0012;
  - at the end of a scrolled list, space opening below the card, following the kickoff's rule that nothing above moves, its reading of Aitor's request for no layout shift, where the product manager recommended the native behavior of moving the rows above down;
  - the leaving row keeping its look until it has gone; the closing slot showing the accent band; the only row fading into the empty state with no collapse;
  - the preview's 2-point stroke, its size decided at press-in, and the `skeleton-elevated` token;
  - a starred row hidden by the server vanishing at once;
  - the Spanish strings as the spec has them, such as "Explorar acciones" and "Última semana";
  - each menu's wait by the motion setting, and Android's 500 ms focus wait, each measured.
- **Suggestions accepted, changed or declined, and why:**
  - **The staff engineer:** the shared layout from the whole market, so a leaving row can't narrow every price column; the timeline on the UI thread, with no `setState` or `onLayout` while it runs; the leaving id recorded in the store's callback; the frozen leaving row; the preview's size fixed at open, decided at press-in; `Link.Preview` preloading the detail screen, handed to plan 007; profiling 40 mounted rows; dropping approach (c); `sendAccessibilityEvent` for focus; and the per-tick cost of the menus on rows, whose prepared fix task 8 used. Declined: mounting the Android menu inside the pressed row, since the screen-level menu anchored correctly on the first try.
  - **The product manager:** per-frame tolerances instead of a monotonic check, which would have passed stalls; a time box that stopped the work for Aitor if no approach passed; the end spacer named as a product call for Aitor; the rewritten removal matrix, the states' gaps and the 40-row profile; the plan 007 hand-offs; and the design README's precedence row for the outdated `long-press` card.
  - **The product designer, on the draft:** the action's content clipped as the slot closed; the empty state on the first frame with no fade, scrolling at large sizes; the preview as one accessible element; the skeleton as a change block and a still line rather than a slab; `skeleton-elevated`; the menu action not destructive; Android's icon colors. Changed: its fix for the clipping, the content's opacity tied to the slot's height, would have faded in one or two frames, so the motion designer's timeline solved it instead. Its first clock placement, before "Past week", was later replaced at Aitor's question.
  - **The motion designer:** the 350 ms timeline, with the collapse starting 150 ms into the slide, which replaced the agent's 400 ms sequence whose slot stood still for 5 to 6 frames, measured on device; the only row's fade; measuring each menu with Reduce Motion off and on; timing from the recordings' own frame times; and 13 frame criteria with `motion.md` 4.11's text.
- **AI mistakes caught:**
  - **By Aitor:**
    - the plan copied plan 002's name-over-symbol order without noticing it reversed the row, and the agent first answered that the plan specified it;
    - the clock's placement, whose review surfaced the header-only preview's color-only stale price and the 17-point jump;
    - the header-only preview's spoken week change, found by checking Aitor's question about the connection returning.
  - **By the agent on device:**
    - a content fade with no effect, since Reanimated tracks only the shared values a style worklet reads directly;
    - a worklet callback the React Compiler hoisted into a plain function the UI thread couldn't call;
    - the end spacer keeping space at the top of a short list, and the only row snapping back when the refresh control unmounted;
    - the preview's loading block covering "Past week";
    - one menu wait that couldn't meet both motion settings;
    - the Android menu opening in the previous theme after a runtime theme change, since it rendered nothing while closed and tracked no theme value;
    - TalkBack replacing the app's focus move;
    - the per-tick re-render of every row's menu and preview host, found by `perf-check`, and the sparklines' main-thread redraws, traced through the release profile's hang stacks;
    - "Browse Stocks" navigating to `/` without dismissing a detail open in Stocks, found in the smoke test after the rebase; the agent's first fix, `router.dismissTo`, did nothing across tabs, which the device showed before the second fix was committed.
  - **By the tests:** the agent committed task 6 with a failing test, because its command piped the test run through a filter that hid the failure. The next commit fixed the test, and the agent stopped chaining commits after test runs. A test spy that carried calls between tests now clears after each one.
  - **By the branch reviews:** the bugs in the Verification table's Reviews row, all in the agent's code.
