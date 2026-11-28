# 009: Brand and platform polish

| | |
|---|---|
| Status | Done |
| Date | 2026-11-28 |
| Scope | The cobalt day and night palettes; the Biggest moves card on Stocks; company logos from the API in the rows, the card, the iOS preview and the detail screen's bar; Android's large flexible app bar on Stocks and the Watchlist, and the corrected iOS header mockups; the list caption and the detail footnote removed; the true minus sign; the app icon and the splash screen; motion tuning and a review of every screen against the spec on the simulator and the emulator; the reviewer rename and the AI notes tidy |
| Depends on | [000 Approach](000-approach.md), [002 Design spec](002-design-spec.md), [003 Foundation](003-foundation.md), [004 Contracts and mock server](004-contracts-mock-server.md), [005 Realtime client](005-realtime-client.md), [006 Markets list](006-markets-list.md), [007 Stock detail](007-stock-detail.md), [008 Watchlist](008-watchlist.md) |
| Branch | `plan/009-brand-platform-polish`, with `plan/009-android-bar` and `plan/009-logos` merged into it |

## Context

Plans 006 to 008 built the three screens to plan 002's spec: live rows with monograms and sparklines, the stock detail screen with its chart, and the Watchlist with its animated removal and long-press menus. Running the app, Aitor noticed that the brand's cobalt barely shows beyond the tab bar, and on 2026-11-28 explored a refresh on a copy of the mockups, the [Markets color exploration](https://claude.ai/artifact/LfjyUyfguAJgurx3MGboK8) canvas, leaving the approved design system and mockups as they were while plans 007 and 008 ran. Over 14 rounds, Aitor chose:

- **the palettes** (Rounds 1 to 2): cobalt day for light, with blue-tinted neutrals, and cobalt night for dark, with navy surfaces; cobalt stays the accent;
- **a Biggest moves card on Stocks** (Rounds 2 to 6): the biggest 24-hour rise and fall in two tiles, each with the list's own sparkline, inside a light cobalt "tonal frame";
- **corrected headers** (Round 7): the iOS mockups gain the 54-point bar row that iOS 26 draws, and Android moves to Material 3 Expressive's large flexible app bar;
- **company logos instead of monograms** (Rounds 8 to 11), served by the backend and cached by the app, with a rule for the icon files rather than an app-wide style;
- **the logo in the detail screen's bar** (Rounds 12 to 14), option D, so the company the user tapped keeps its mark on the push.

Two findings from the merged plans join them: Aitor's request in plan 008 to write negatives with the true minus sign, and plan 007's measurement that the iOS mockups draw the toolbar's glyphs about 30% small. Plan 009 was already the polish plan, with the app icon, the splash screen, motion tuning and a review against the spec, so the refresh joins it here rather than becoming a plan of its own.

This plan builds against:

- **The canvas:** Round 6's tonal frame (`Tonal-Light-Frame`, `Tonal-Dark-Frame`), Round 7's headers (`Hdr-iOS`, `Hdr-Android`), Round 9's leading 24-point tile logo, Round 10's "Long moves · As now", Round 11's real-logo mix, and Round 14's bar title (`LogoD-iOS`, `LogoD-Android`).
- **The spec:** [`ux-foundations.md`](../docs/design/ux-foundations.md) sections 1 to 7, [`motion.md`](../docs/design/motion.md), [`tokens.md`](../docs/design/tokens.md) and the [mark](../docs/design/mark/).
- **The records:** [0001](../docs/decisions/0001-lists.md) for the scroll profile with logos, [0004](../docs/decisions/0004-charts.md) for the chart, [0005](../docs/decisions/0005-styling.md) for the themes, [0009](../docs/decisions/0009-number-formatting.md) for the minus sign, [0010](../docs/decisions/0010-market-api.md), which the new [record 0013](../docs/decisions/0013-company-logos.md) extends, and [0012](../docs/decisions/0012-watchlist-list.md) for the Watchlist's scroll view.
- **Aitor's decisions while this plan was drafted, 2026-11-28:**
  - the detail chart keeps its cobalt line and fill (Decision 9);
  - the list caption and the detail footnote go, with nothing in their place (Decision 8);
  - the plan keeps its whole scope, built by three parallel streams merged into one branch (Decision 15);
  - the checks run on the simulator and the emulator, and the results from plans 003 to 008 stand (Decision 12);
  - the design system and the mockups change in place: the design's first version is the one delivered with the project, and until then it keeps evolving (Decision 13);
  - logos show as each company serves them, red and green marks included (Decision 4);
  - no increased-contrast variants (Decision 14);
  - after the reviews: on narrow screens the tiles drop their sparklines before they stack; a leader holds its tile for at least 5 seconds; tiles get the rows' long-press menus; and the card's copy (Design, Strings).
- **Aitor's rules from the exploration:** green means up and red means down for every number, sparkline and tile; a stock's sparkline looks the same wherever it appears; only layout, background and container vary; the chrome stays native on both platforms.
- **The hand-offs this plan receives** from plans 002 to 008, each mapped to where it lands in Design › Hand-offs received.

**Size.** [Plan 000, section 11](000-approach.md#11-plan-sequence) sized 009 as medium; the brand refresh, the logos and the Android app bar bring it to large, and this plan's first commit records that there. Three streams build it in parallel. Its scope sorts into [plan 000's tiers](000-approach.md#12-scope):

- **Core:** the app icon and the splash screen (section 12.1), and the review against the spec.
- **Planned polish:** the palettes, the Biggest moves card, which answers the Stocks screen's own question, the logos, the headers, the minus sign and motion tuning. The first commit adds them to section 12.2 with that reason.
- **If the plan runs long,** these move to plan 010, in this order: the leader-change fade, keeping an instant swap; the gallery's controls beyond the states themselves.

## Goal

Stocks opens on cobalt day or cobalt night with a Biggest moves card above the list; every row, tile, preview and detail bar shows the company's own logo or its monogram; Android's Stocks and Watchlist use Material 3 Expressive's large flexible app bar; falling changes read "−"; and the app has its icon and splash screen. Every screen matches the updated spec on the iOS simulator and the Android emulator, in both themes and both languages, and the design system and mockups show the same design.

## Non-goals

- **Checks that need a physical phone.** The app is built and reviewed on the simulator and the emulator, as reviewers run it ([plan 000, section 12.4](000-approach.md#124-out-of-scope)), and the results from plans 003 to 008 stand. `motion.md` section 6 keeps a separate list of what a pass on phones would add: haptics felt, touch against a thumb, a ProMotion display, a mid-range Android phone, VoiceOver, "You're offline" on an iPhone, and reaching the server from a phone.
- **Unlocking 120 Hz on iOS** (Decision 12).
- **Increased-contrast variants** of the custom colors (Decision 14).
- **Dark variants of logos.** White icons stay light circles in dark mode, as Aitor approved on Round 11; a dark file per company can be added later through the same field.
- **Motion on the splash screen,** a nice-to-have in [plan 000, section 12.3](000-approach.md#123-nice-to-haves).
- **The single review skill** that runs both reviewers side by side.
- **Plan 010's QA flows and performance goals,** which pick up the card, the logos and the app bar, and the tests plans 007 and 008 listed and didn't write.

## Decisions

### 1. Cobalt day and cobalt night

**Decision:** light becomes cobalt day, with blue-tinted neutrals, and dark becomes cobalt night, with navy surfaces. The accent, `text-primary`, `up` and `down` keep their values, so cobalt stays the one brand color and green and red stay reserved for performance.

| Token | Light, from → to | Dark, from → to |
|---|---|---|
| `bg` | `#F3F4F6` → `#EEF1FA` | `#0B0D11` → `#080B19` |
| `surface` | `#FFFFFF` | `#16191F` → `#121834` |
| `surface-elevated` | `#FFFFFF` | `#1F232B` → `#1A2142` |
| `surface-pressed` | `#ECEEF1` → `#E8ECF8` | `#22262E` → `#1E2649` |
| `app-bar-scrolled` | `#E9EBEE` → `#E6EAF6` | `#12151A` → `#0E1328` |
| `separator` | `#E3E5E9` → `#DEE2F0` | `#272B33` → `#222A4A` |
| `text-secondary` | `#4A515C` → `#475070` | `#A3A9B4` → `#A6AECB` |
| `text-tertiary` | `#656B78` → `#5E6684` | `#8E95A1` → `#8A93B4` |
| `skeleton` | `#ECEEF1` → `#E8ECF8` | `#252A33` → `#202950` |
| `skeleton-highlight` | `#FFFFFF` | `#313743` → `#2C3663` |
| `skeleton-elevated` | `= skeleton` | `#2B303A` → `#28315C` |
| `inverse-surface` | `#262A31` → `#232A45` | `#E6E8EC` → `#E4E8F6` |
| `on-inverse-surface` | `#F3F4F6` → `#EEF1FA` | `#16191F` → `#121834` |
| `on-inverse-secondary` | `#B8BDC6` → `#B4BBD4` | `#4A515C` → `#475070` |
| `nav-indicator` | `#DDE3FF` | `#232E66` → `#26326E` |
| `on-accent` | `#FFFFFF` | `#0B0D11` → `#080B19` |
| `tonal-frame`, new | `#DFE5FF` | `#1B2560` |
| `on-tonal-frame`, new | `#2438D9` | `#B4C2FF` |
| `logo-ring`, new | `#0E11161A` | `#F3F4F624` |
| `chart-fill-stale`, new | `#5E668429` | `#8A93B43D` |

- **Contrast,** from the canvas's values with the WCAG 2 formula: every text pair in `tokens.md` stays at 4.5:1 or more, the lowest being the accent on `surface-pressed` in dark at 4.56; `on-tonal-frame` reaches 6.35 and 8.18 on its frame and `text-secondary` 6.34 and 6.44; the accent on `nav-indicator` 4.63 and 3.69 against its 3:1 need. The product designer proposed the derived values above; the existing contrast test in `ui/theme/__tests__/contrast.test.ts` gains every new pair and checks them all before the spec commit.
- **Monograms take four cool circles per theme** from the canvas, `#D9E8F7`, `#DCE2FF`, `#E3E0FB` and `#E0E6EF` in light and `#1B2456`, `#1A2A5E`, `#21265C` and `#16305A` in dark: with logos they show only while a logo loads or where a company has none, and the warm circles clashed with the tinted neutrals.
- **The stale chart fill** becomes `chart-fill-stale`, with its alpha set per theme, in place of the alpha the chart appended to `stale` in code, as plan 007 handed over.
- **New type and radius tokens:** `card-title`, 15/20 at 600, for the card's header; `nav-title` as a real token, 17/22 at 600 on iOS and Title Large 22/28 at 500 on Android; Android's `large-title` as Display Small 36/44 at 500; `radius-frame` 20 and `radius-frame-tile` 12, concentric across the frame's 8-point padding.
- **Fixed before the streams split,** in one commit, so every stream builds on the same values.

**Considered,** on the canvas: a cobalt thread, with tinted monograms and cobalt sparklines, which breaks the green-and-red rule; watched stocks in solid cobalt; cobalt cards; a full-bleed cobalt header; and a full cobalt background, where the tab bar's cobalt tint falls to 1.1–3.6:1 over blue and Apple's guidance prefers system backgrounds and a monochrome bar over colorful content.

### 2. The Biggest moves card

**Decision:** Stocks opens with one card above the list: the biggest 24-hour rise and the biggest fall in two tiles inside a tonal frame.

- **Why this content:** it answers the Stocks screen's question in `ux-foundations.md` section 2, "how are stocks doing right now, and which one do I want to look at?", with two stocks the user can open. The app has no headline number of its own, since portfolios are out of scope.
- **The frame:** `tonal-frame` with `radius-frame` corners and 8 points of padding at the sides and bottom, under a header with "Biggest moves" in `card-title` and `on-tonal-frame` and "Past 24 hours" in `caption` and `text-secondary`, baseline-aligned at the two ends; "Past 24 hours" drops to its own line, start-aligned, where the two don't fit, decided once per language and text size. The tiles sit on `surface` with `radius-frame-tile` corners, so green and red sit on white or the list's surface, as in the list.
- **A tile,** from Rounds 9 and 10: the label, "Biggest rise" or "Biggest fall", in `caption` and `text-secondary`, with the stale clock's slot reserved at its end; then the 24-point logo, 8 points, the symbol in `row-symbol` over the change in `change-row`, in its tone with its sign and arrow, and the stock's sparkline at the end, from the row's component and data.
- **Narrow screens and large text,** Aitor's order, decided once per language, text size and window width from hidden samples, "▼ −88.88%" or "▼ −88,88 %" beside the widest symbol in the list:
  1. two tiles with sparklines;
  2. two tiles without sparklines, as a row hides its sparkline first;
  3. one column with sparklines, at the largest text sizes.
- **Double-digit moves** at the default size on a 402-point screen leave about 1 point beside the sparkline, which Aitor accepted as is; the fallback order covers anything wider.
- **No watched star in tiles:** the tile shows the move, while the row below, the preview and the menu's label show the watch state.
- **Interactions,** the row's, by Aitor's call: a tap opens the stock, press-in prefetches, and long-press opens the row's menu, iOS's `Link.Menu` with the week preview and Android's menu hanging from the tile's end edge, with the screen-reader watch action.

**Considered:**

- **Content:** a market average, which Aitor found arbitrary; a breadth bar with how many stocks rose and fell, which Aitor removed as noise.
- **Layout:** one split card and list-style rows, against the two tiles Aitor chose.
- **Tile colors:** solid cobalt tiles, which clashed with the white list; cobalt chart lines, ruled out by the green-and-red rule; tonal tiles, which sat blue on blue at 1.05:1 against cobalt day's background; tonal tiles inside the list card.
- **Inside the tile:** the logo in the top corner; the sparkline beside the symbol or beside the label; the change under the sparkline, Aitor's own proposal, mocked and then set aside by Aitor in favor of the layout as it was.
- **On narrow screens:** stacking at once, which keeps every sparkline but makes the card twice as tall on most phones; tightening the gaps, which crowds Spanish and double-digit moves.
- **Tiles that only open the stock,** with no menu: a context menu offered on a row but not on the same stock's tile leaves people unsure where menus work, as Apple's guidelines note.

### 3. The leaders follow the whole market, with a margin and a hold

**Decision:** while Stocks is focused, the card holds every listed stock's quote and picks the largest displayed 24-hour rise above 0.00% and the largest fall below it. Once a stock takes a tile, it keeps it for at least `delay.leaderHold`, 5 seconds, Aitor's call, and then loses it only to a stock whose change beats it by more than 0.05 percentage points.

- **At once, ignoring the hold and the margin:** when the leader leaves its side of zero or the list stops listing it, and when the leaders arrive with a snapshot, at launch, on a reconnect, back from another screen or back to the foreground, which apply with no fade, as prices update on a snapshot with no roll.
- **Seeded from the list response,** so the first snapshot doesn't swap a tile.
- **A pressed tile, or one whose menu or preview is open, keeps its stock,** so a tap opens the stock the user saw.
- **No rises, no falls:** that tile shows its label and "No rises" or "No falls" at the same height, not as a button; both tiles stretch to the taller one. When every stock is unchanged, both show their messages and the card stays.
- **The card shows** once the list has at least two stocks; the error view, the empty market and an empty response have none.
- **Where:** a pure `pickMoves(changes, shown, now)` in `core/realtime`, computed with big.js on the displayed percentages, and a small tracker outside React that recomputes in `QuoteStore`'s listener, so `useBiggestMoves(ids)` renders only when a tile's stock changes, as `useMaxPriceDigits` does. Each tile then reads its stock through the row's hooks, so a tick re-renders the tile, not the card.
- **Subscriptions:** Stocks subscribes its visible rows today; the card adds the rest of the list while Stocks is focused. A stream frame carries only the stocks that ticked, so the whole market adds about 45 quotes a second, plus rows Legend List keeps beyond the screen re-rendering on their ticks. `.claude/rules/realtime.md`'s "lists hold only their visible ids" gains the card's exception.

**Considered:**

- **Leaders from the list response alone,** refreshed on pull: the card would contradict the live rows below it within seconds.
- **A movers endpoint on the server,** which moves product logic into the mock server and would still need live updates.
- **The margin alone, or a 1-second hold:** two close stocks would trade places every few seconds at the most prominent spot on the screen.

### 4. Company logos come from the API and are cached with expo-image

**Decision,** [record 0013](../docs/decisions/0013-company-logos.md), from Aitor's request that logos come from the backend and be cached by the app:

- **The API:** each `MarketAsset` gains an optional `logoUrl`, so the list and the detail both carry it and a cold deep link's bar gets its logo. `contracts` checks it as an absolute `http` or `https` URL with a pattern, as `core/config` checks the API's URL, and `.catch(undefined)` drops a bad URL without dropping the stock. Zod's `url()` would accept almost anything on device, since React Native's `URL` barely validates.
- **The mock server** builds each URL from the request's host, so the emulator's `10.0.2.2` and the simulator's `localhost` each get a URL they can reach, as a real API returns a CDN's. It serves `GET /logos/:file` outside the asset routes, so logos skip their latency and `no-store` header, from a map of known files only, with a content hash in each name, so a changed logo reaches the app under a new URL. `logos` joins the `FAIL` and `DELAY` targets, and `*` includes it.
- **The files,** under Aitor's asset rule from Round 11: one square, full-bleed, fully opaque PNG per company at 256 × 256 pixels, with the mark inside the central safe circle, about the middle 70%. Each comes from the company's own published icon: its brand or press kit, or the square touch icon its website serves. `apps/mock-server/logos/SOURCES.md` records each file's origin and date, and a test checks that every file is square, 256 pixels and opaque. A company with no usable icon gets no `logoUrl`.
- **Caching:** `cachePolicy="memory-disk"`, since the default skips the memory cache on Android, a `recyclingKey` per id for Stocks' recycled rows, and `Image.prefetch` once the list arrives, which warms the disk cache. On Android, Glide keys each decoded bitmap by its display size, so the logos stream checks whether one decoded bitmap can serve the 24- and 36-point sizes, for example with `allowDownscaling={false}`.
- **Failures** keep the monogram. A logo that failed retries when prices are live again and on pull to refresh, as `ux-foundations.md` section 1 asks of failed data; a 404 doesn't retry in the session. Failures are expected events and log at `info`.
- **Shown as served,** by Aitor's sign-off, red and green marks included: each sits in its own circle at the leading edge, and every change carries a sign and an arrow, so color is never the only signal.
- **Record 0013** extends record 0010: a new optional field, under 0010's rule that new fields are additive within a version, a fourth endpoint and a new library. Record 0010's header gains an "Extended by" row pointing to it, as record 0006 points to 0009.

**Considered:**

- **Logos bundled in the app,** which ties a company's mark to a release, while the backend owns asset data.
- **A third-party logo service,** which adds an outside dependency and sends the app's traffic to it.
- **One app-wide style,** such as every mark in white on a brand-color circle; Aitor pointed out that real logos come in whatever form each company has, which led to the file rule.
- **Round files,** which fix the display shape in the files; square files keep the shape the app's decision and the edges crisp.
- **A relative path,** resolved by the app against its API address: it works, but a real API returns absolute URLs, often on another host.

### 5. One logo component, in four places

**Decision:** `AssetLogo({ id, symbol, logoUrl, size, scale })` in `ui/logo` draws every logo, so the ring, the cache and the fallback can't drift between places. `Monogram` moves from `features/markets/row` into `ui/logo`, and `MONOGRAM_SIZE` into `ui/theme` beside `ROW_TEXT_SCALE_CAP`, since `ui` imports no feature.

| Place | Size |
|---|---|
| Stock rows, replacing the monogram | 36 |
| Biggest moves tiles | 24 |
| The detail screen's bar title, before the symbol | 24 |
| The iOS long-press preview, before the name, replacing plan 008's monogram | 36 |

- **Drawing:** the monogram fills the circle; the image sits over it, clipped to the circle; a one-pixel inner ring in `logo-ring` sits on top and never fades, so the outline and the diameter don't change. The monogram's letter scales with the circle, about 0.42 of its size: 15 points at 36, 10 at 24.
- **Loading,** through expo-image's own transition, `{ duration: duration.fast, effect: 'cross-dissolve', timing: 'linear', skipOnCacheHit: 'memory' }`:
  - a logo already in memory shows on the view's first frame with no fade;
  - a logo from disk or the network arrives a frame or more later, so the monogram shows first and the logo dissolves in over `duration.fast`, under reduced motion too. On a cold start this happens under the list's skeleton.
- **Failed URLs** are kept in a session-wide set in `ui/logo`, with no component state, since Legend List keeps a component's state across recycling.
- **Text size:** it grows with the text to the row's 1.3× cap, as the monogram does.
- **Accessibility:** hidden from screen readers, since the name or symbol beside it already reads; `accessibilityIgnoresInvertColors` on its wrapping view, so Smart Invert leaves the mark as the company drew it.
- **Right-to-left:** the logo stays leading, and the image never mirrors.

### 6. The detail screen's bar shows the logo before the symbol

**Decision,** Aitor's, option D from Round 14: on both platforms the bar's title becomes the 24-point logo, `space-2` (8 points), then the symbol, and the content's identity line stays as it is.

- **iOS:** centered between the glass buttons, the symbol in `nav-title`, through Expo Router's `headerTitle`, which react-native-screens sets as `navigationItem.titleView` while keeping `navigationItem.title`, so the back button's menu still shows the symbol.
- **Android:** at the start after the back arrow, the symbol in Title Large at weight 500.
- **States:** opened from a row, the title and its logo show on the push's first frame; an uncached logo shows the monogram, then fades in. On a cold deep link the title stays empty until the stock is known, then the logo's slot and the symbol appear together. The title never changes while stale, scrubbing or switching ranges.
- **Text size:**
  - iOS: standard navigation bar titles don't grow with Dynamic Type, and at accessibility sizes the system shows them in the Large Content Viewer, which a custom title view doesn't get. The symbol takes `dynamicTypeRamp="headline"` with a `maxFontSizeMultiplier` from the system title's growth, measured in the logos stream's first task, so 1.0 if it doesn't grow; at accessibility text sizes the bar falls back to the plain system title.
  - Android: the symbol follows font scaling, as the native title does, and the logo grows with it to at most 1.3×, about 31 dp.
- **Screen readers:** one element with `accessibilityRole="header"`, labeled with the symbol, the logo hidden.
- **Theme:** the symbol reads `text-primary` from `useUnistyles()` in render, as `CLAUDE.md` asks of text the theme can't update.
- **The check that decides it,** plan 007's check 7 re-run on the new title, on both platforms: on the push's first frame, at the default and the largest text size, the logo's slot and the symbol show in place, and the pair never re-centers afterward; the logo itself shows from memory on iOS, and on Android if one decoded bitmap serves both sizes. If the pair fails on a platform, that platform keeps the plain symbol, which is the spec today.

**Considered,** in Rounds 12 and 13, which Aitor drove:

- **A, the row's 36-point logo beside the name over the sector,** which the `product-designer` subagent first recommended. Aitor saw it stacked under the iOS back button's 44-point glass circle, two circles of different sizes.
- **E, the logo handed to the bar on scroll,** as on App Store pages, which the agent recommended after checking both platforms' guidelines. Aitor set it aside, since the hand-off slid the title text sideways, and observed that D has no shift.
- **The logo after the symbol,** Aitor's proposal for Android to keep the text still. The product designer kept it leading, as in the row and in the order Android's Toolbar lists its parts, since a trailing logo reads as a badge, and showed that in D the slot is always filled, so the symbol never moves.
- **B, a 20-point logo inline before the identity line,** where wordmarks don't read; **C, a 48-point logo beside the price,** opposite the row's logo and under the star.

### 7. Headers: the native large title on iOS, the large flexible app bar on Android

**Decision:**

- **iOS keeps its native large title.** The app follows iOS 26's layout, and the mockups predate its 54-point bar row: with no bar items the bar row stays empty, as on the root screen of Settings. The Stocks mockup gains that row, the card and the Watchlist's rows start 8 points below the large-title row, at 176 points, and the detail mockup's toolbar glyphs grow to the system's sizes, an 18.7-point chevron and a 23.7-point star, as plan 007 measured.
- **Android's Stocks and Watchlist get Material 3 Expressive's `LargeFlexibleTopAppBar`,** through a local Expo module, `large-app-bar`, wrapped in `ui/native`, on Material 3 1.5.0-beta01, the version the range selector's module and Expo UI 58 already use:
  - 120 dp expanded under the status bar, growing with the title at large font sizes, with the title in Display Small, 36/44 at weight 500, 16 dp from the start, its baseline 28 dp above the bar's bottom edge; collapsing to the 64 dp bar with the title in Title Large at weight 500;
  - its color blends from `bg` to `app-bar-scrolled` with Compose's own curve as it collapses, reaching `app-bar-scrolled` at full collapse;
  - the content starts at the bar's bottom edge, since Compose adds no gap there;
  - every color and both title styles are set explicitly, with `heading()` semantics on the title, since Compose's defaults are weight 400 with no heading;
  - the native stack's header is hidden on those two screens, and the detail screen keeps the small bar, with its title at weight 500.
- **The scroll linkage stays native.** The module takes the list's native scroll view as a view argument, which Expo modules resolve on the UI thread, attaches a scroll listener in Kotlin, and sets the bar's height offset from the scroll position through its own pinned scroll behavior, so no JavaScript runs per frame and the bar can't be dragged on its own. It re-attaches when the scroll view changes, and follows Stocks' Legend List, the Watchlist's Reanimated scroll view and the empty and error views' scroll views.
- **Layout:** the Compose host is absolutely positioned at the bar's measured expanded height, and the module reports its expanded and collapsed heights to JavaScript, so the list's top inset, the refresh indicator's `progressViewOffset` and the centering of the empty and error views follow the real bar, at any font size. The status bar's inset is passed in as a prop. Lists too short to collapse the bar get bottom padding so they can scroll its full collapse, and a list that can't scroll keeps the bar expanded.
- **Settling:** Compose settles a half-collapsed bar only through nested scrolling, which this linkage bypasses, so when the list comes to rest with the bar part-way, the module scrolls the list to the nearer end on Compose's snap spring; a touch stops it.
- **A render error** keeps the bar: it sits outside the route's error boundary, as the native header did.
- **The check that decides it** opens the Android stream, on both screens, in 60 fps recordings measured per frame:
  - on a slow drag the bar's bottom edge equals the expanded height minus the scrolled distance within 1 px; on a fling it is at most one frame behind, with no visible gap;
  - released part-way, it settles to the nearer end within 250 ms; at the top, a flick into the edge keeps it expanded while the refresh indicator shows below it;
  - a tap or swipe on a row under the collapsed band reaches the row, and a tap on the visible bar never reaches the row beneath it; a drag that starts on the bar scrolls the list;
  - the bar keeps its state through pull to refresh, a tab switch, a push and pop and a theme switch while scrolled; re-tapping the selected tab scrolls to the top and expands it;
  - on the Watchlist, a removal in the middle or at the end of a scrolled list doesn't move the bar, and the empty state centers between the bar's edge and the tab bar;
  - TalkBack reads one heading at every collapse, and moving its focus up never leaves the focused row under the bar;
  - at 200% font size in Spanish the title shows whole, and under "Force RTL layout direction" it mirrors;
  - an Android release build's ten flings through Stocks show no more late frames than record 0001's baseline of 3 measured in the same run, plus 2.

  If it fails, Android keeps the native small bar with its title at weight 500.

**Considered:**

- **iOS:** the inline large-title mode, iOS 26's `largeSubtitle` and bar items, set aside, since react-native-screens 4.30.1 allows only the always and never modes (`ios/RNSScreenStackHeaderConfig.mm`, lines 631–632) and Expo Router 58 exposes neither of the others; a custom header, set aside, since the chrome stays native.
- **Android:** react-native-screens' experimental Android header, whose `medium` and `large` types have no Expressive variant and which Expo Router doesn't pass through; a large title in the content under the small bar, which isn't Material's pattern; Compose's nested scrolling, which can't reach a React Native scroll view outside its hierarchy; a JavaScript scroll handler, which runs every frame on the JavaScript thread.

### 8. The list caption and the detail footnote go

**Decision,** Aitor's: "Simulated market · 24-hour change" leaves Stocks and the Watchlist, and "Simulated market data · Prices in USD" leaves the detail screen, with nothing in their place. A 24-hour change is what a market list shows by convention, the card's header says "Past 24 hours", the rows' spoken values keep "over 24 hours", and every price shows its currency. The README and the demo recordings say that prices are simulated, since real logos now sit beside them.

**Considered:** a footnote under each list, "Simulated market data · Changes over 24 hours"; relying on the card's header alone; keeping the detail footnote as "Prices in USD".

### 9. The detail chart keeps its cobalt line

**Decision,** Aitor's: the detail chart keeps `chart-line`, the accent, and `chart-fill`, the one chart in the brand's color. The numbers above it carry the range's green or red with a sign and an arrow, and every sparkline and tile stays green or red.

**Considered:** the selected range's tone, green or red by the header's change, gray when unchanged; the 24-hour tone on every range, which matches the row but can contradict a range's own change.

### 10. Negatives use the true minus sign

**Decision:** `lib/format` writes the minus sign of every negative number as "−" (U+2212) in place of the hyphen, by replacing the value of each `minusSign` part, so changes read "▼ −2.08%", "▼ −$2.31 (−1.25%)" and "−12,34 %".

- **Why:** it is the typographically correct sign, and in SF Pro and Roboto it is as wide as "+", so a falling week's change fills the preview's loading block and "Past week" stops moving about 3 points when the week arrives, as Aitor asked in plan 008.
- **Unchanged:** the tone, which comes from the part's type; a value that rounds to zero, which shows "0.00%" with no sign; the decimal strings the app computes with; and every spoken value, which says "down" in words.
- **Measured both ways:** the rows' widest-change template measures the "−" form as well as the "+" form, so the columns hold if the widths differ by a fraction. The format fixtures and the tests that match a hyphen change with it.

### 11. The app icon and the splash screen come from the mark

**Decision:** both are built from [`docs/design/mark/`](../docs/design/mark/):

- **iOS:** an Icon Composer `.icon` file in `ios.icon`: the rising line as one foreground layer, outlined to filled paths, white on a solid `#2E4BFF` background, marked monochrome so iOS 26's clear and tinted appearances keep it the brightest element; the dark appearance draws it in `#6E86FF` on cobalt night's `#080B19`, 6.1:1, and `markets-icon-dark.svg` moves to that background. All six appearances are checked on the simulator's home screen.
- **Android:** an adaptive icon with the glyph as its foreground, scaled to 0.84 so its farthest point sits well inside a circle mask, the accent as its background, and the glyph as its monochrome layer for themed icons.
- **The splash screen,** through `expo-splash-screen` 58.0.15: the glyph about 100 points or dp wide on `bg`, in the accent in light and `#6E86FF` in dark, where the light glyph would reach only 3.3:1; the backgrounds come from the theme module, with a test that they match. A small config plugin also sets the app theme's window background in both `values` and `values-night`, since the splash plugin sets only its own theme, so Android never shows the system's gray before the first render, plan 003's hand-off. It still hides on the first frame, and both are checked on release builds, since development builds don't fully reproduce the splash.

**Considered:** one flat image per platform, which loses iOS's dark, clear and tinted appearances and Android's themed icon; a cobalt splash, which flashes before a light Stocks screen.

### 12. Checks run on the simulator and the emulator

**Decision,** Aitor's: every check in this plan runs on the iOS 27.2 simulator and the Android API 37 emulator. Motion tuning runs with Aitor on release builds there: timing from Android's steady 60 fps recordings, geometry and look from both platforms, and haptics from the development builds' log and `dumpsys vibrator_manager`, including an Android 12 emulator for AndroidX's fallback presets.

- **`scrubStart` stays:** it confirms an activation that happens after a 150 ms hold, plays once per scrub and shares the 80 ms gate with `scrubBoundary`. This plan checks that it plays once per activation and never on a flick that scrolls.
- **120 Hz stays off:** `CADisableMinimumFrameDurationOnPhone` would let animations run at 120 Hz on ProMotion iPhones, and judging its frames and battery needs one; plan 000's 60 fps target stands.

### 13. The design system and the mockups change in place

**Decision,** Aitor's: the [design system](https://claude.ai/artifact/3eXEM19eUHrM6nH2j19EyU), the [mockups](https://claude.ai/artifact/S6AxbqfBrABGNyQCetfz1i) and the PNG exports in `docs/design/exports/` show the current design. The design's first version is the one delivered with the project, and until then the product keeps evolving, so plan 000 section 4.2's rule, that the spec keeps its first version and a structural change adds a new artboard version, applies from that delivery on. This plan's first commit states that in section 4.2. Git history keeps the earlier exports, and plan 002 records the decisions behind them.

**Considered:** new artboard versions beside the originals; separate v2 copies of both artifacts.

### 14. Increased-contrast variants are left out

**Decision:** the palettes ship without variants for iOS's Increase Contrast and Android's high-contrast text. Every pair already meets WCAG AA in both themes, and the system's own chrome follows the setting. A higher-contrast set per theme would plug into the same theme tokens.

### 15. Three streams build in parallel, then one branch integrates them

**Decision,** Aitor's: after the commits every stream needs, the work splits into three streams with few shared files, each on its own branch, worktree, devices and ports, and merges back before the integration tasks.

| Stream | Session, devices and ports | Branch | Builds |
|---|---|---|---|
| 1, brand | The main session, in the main checkout; "iPhone 18 Pro" and Pixel_10_Pro; Metro 8081, server 4000 | `plan/009-brand-platform-polish` | The AI notes tidy, the minus sign, the leaders and the card, the caption and footnote removed, then the integration |
| 2, logos | An agent in a second worktree; "iPhone 18 Pro (A)" and Pixel_10_Pro_A; Metro 8082, server 4001 | `plan/009-logos` | The bar title's check, `logoUrl`, the files and the route, `AssetLogo`, the rows, the preview and the bar title |
| 3, Android bar | An agent in a third worktree; "iPhone 18 Pro (B)" and Pixel_10_Pro_B; Metro 8083, server 4002 | `plan/009-android-bar` | The app bar's check, the `large-app-bar` module on both screens, the icon and the splash screen |

- **Before the split:** the plan's commit, the reviewer rename, the shared tokens and the `Monogram` move, so the streams build on the same values and files. The AI notes tidy runs in stream 1.
- **Each worktree reaches its own server:** `apps/mobile/.env.local` sets `EXPO_PUBLIC_API_URL` to its port, with `adb reverse` for that port and its Metro port on the emulator, so each stream's switches reach its own app.
- **Ownership of shared files:** `ui/navigation/chrome.ts` belongs to stream 3; `tokens.md` and `tokens.json` are settled before the split; each stream writes its own sections of `ux-foundations.md` and `motion.md` in its own commits; the design artifacts and exports change only in the integration tasks, since they are single shared documents.
- **Expected conflicts,** each an addition on both sides: `StocksScreen`, `StockList`, `WatchlistScreen`, `useEmptyHeight`, the gallery's screen, the catalogs, `package.json` and `CLAUDE.md`. The lockfile is regenerated with `pnpm install` rather than merged by hand.
- **Merging:** the Android bar first, since it reshapes both screens, then the logos; each rebases onto the integration branch and merges with `--no-ff`, so its commits stay grouped, and the pull request is squash-merged as usual.
- **Profiles** run with the other streams' builds and devices stopped, with their baselines measured in the same run.
- **Each stream stops for Aitor** at these checkpoints and keeps a hand-off file outside the repository:
  - stream 1: the Spanish strings before task 6; the card in the gallery (task 6);
  - stream 2: the bar title's check (task 8); the logo set, including which companies get none (task 10); the bar title on both platforms (task 12);
  - stream 3: the app bar's check (task 14); the bar on both screens (task 15); the icon and the splash screen (task 16);
  - after the merges: the integrated Stocks screen, the leader-change variants, and the motion tuning.

**Considered:** one session doing every task in order; two streams, with only the Android bar, icon and splash in a second agent.

### 16. The reviewer rename and the AI notes tidy

**Decision:** right after the plan's commit, the `code-reviewer` subagent becomes `standards-reviewer`, as Aitor scheduled, so its name no longer differs from Claude Code's built-in `/code-review` by two letters; it checks a diff against the project's written standards. Plans 001 to 008 keep the old name, since they record what ran. Then the AI notes of plans 006 and 007 are brought in line with the `write-plan` skill's voice for AI notes: Aitor's requests paraphrased rather than quoted, Aitor named rather than referred to with pronouns, and plan 007's kickoff credited to the kickoff except for what Aitor's own messages asked.

### 17. Where the pieces live

| Piece | Home | Why |
|---|---|---|
| `AssetLogo`, `Monogram`, the failed-URL set | `ui/logo` | Generic, and used by three features |
| `MONOGRAM_SIZE`, the new tokens | `ui/theme` | Beside `ROW_TEXT_SCALE_CAP` |
| `LargeAppBar`, `.android.tsx` with the module and `.ios.tsx` rendering nothing | `ui/native`, over `modules/large-app-bar` | Platform components live there |
| `pickMoves`, the leaders' tracker, `useBiggestMoves` | `core/realtime` | They read `QuoteStore` across the market, as `useMaxPriceDigits` does |
| `BiggestMoves`, `MoveTile` | `features/markets/moves` | They compose the rows' parts and menus |
| `DetailTitle` | `features/asset-detail` | Part of the detail screen's chrome, beside `DetailChrome` |
| The window background | `plugins/with-window-background.js` | A config plugin, beside the others |
| The logo route, files and switch target | `apps/mock-server` | The server owns asset data |
| `logoUrl` | `packages/contracts` | Shared by the server and the app |
| The minus sign | `lib/format` | The one formatting module |

## Design

### Layout

```
apps/mobile/
  app.config.ts                         + ios.icon, the adaptive icon, expo-splash-screen, the window background
  assets/icon/                          + markets.icon, the adaptive icon's layers, the splash glyphs
  modules/large-app-bar/                + LargeFlexibleTopAppBar with its native scroll listener
  plugins/with-window-background.js     + the app theme's window background, light and night
  src/
    core/realtime/moves.ts              + pickMoves, the tracker, useBiggestMoves
    lib/format/numbers.ts               + the true minus sign
    ui/
      logo/AssetLogo.tsx, Monogram.tsx, failed.ts  + the shared logo; the monogram moves here
      native/LargeAppBar.{android,ios}.tsx         + the Android bar
      theme/colors.ts, typography.ts, layout.ts    + cobalt day and night and the new tokens
      navigation/chrome.ts              + Android's native header hidden on the two roots
    features/
      markets/
        moves/BiggestMoves.tsx, MoveTile.tsx       + the card
        StocksScreen.tsx, WatchlistScreen.tsx      + the card, no caption, the Android bar
        row/StockRow.tsx, preview/RowPreview.tsx   + AssetLogo at 36
      asset-detail/
        DetailChrome.tsx, DetailTitle.tsx          + the logo and the symbol in the bar
        AssetDetailScreen.tsx, skeleton/DetailSkeleton.tsx  + no footnote; the cold-link fade
      gallery/sections/                 + Logo, Biggest moves, Bar title, App bar
packages/contracts/src/                 + logoUrl on MarketAsset
apps/mock-server/
  logos/*.png, SOURCES.md               + one icon per company, and where each came from
  src/rest.ts, src/universe.ts          + GET /logos/:file, logoUrl, the logos target
```

New dependencies: `expo-image` 58.0.19 and `expo-splash-screen` 58.0.15, both part of Expo SDK 58, and the `large-app-bar` module, so each platform needs a rebuild.

### Data flow

```
GET /assets, /assets/:id ─▶ MarketAsset.logoUrl ─▶ Image.prefetch (disk)
                                              └─▶ AssetLogo ─▶ rows, tiles, preview, DetailTitle
QuoteStore (every listed id while Stocks is focused) ─▶ leaders' tracker (pickMoves) ─▶ useBiggestMoves
                                                                                └─▶ MoveTile ─▶ the row's hooks, Sparkline
the list's native scroll view ─▶ large-app-bar's Kotlin listener ─▶ the bar's height offset (UI thread)
large-app-bar ─▶ its measured heights ─▶ the list's inset, the refresh offset, the empty state's height
```

### The Biggest moves card

```
┌ tonal-frame, radius-frame ────────────────────────┐
│  Biggest moves                     Past 24 hours  │  card-title, on-tonal-frame; caption, secondary
│ ┌ surface, radius-frame-tile ┐ ┌───────────────┐  │
│ │ Biggest rise            ◷ │ │ Biggest fall   │  │  caption, secondary; the stale clock's slot
│ │ (●) TSLA        ╱╲╱‾      │ │ (●) NVDA  ‾╲╱╲ │  │  logo 24; row-symbol; sparkline 46×24
│ │     ▲ +3.15%              │ │     ▼ −2.08%   │  │  change-row in its tone
│ └───────────────────────────┘ └────────────────┘  │
└───────────────────────────────────────────────────┘
```

| State | What renders |
|---|---|
| First load | The frame, the header and both tile labels as real text, with blocks only for each stock's logo, symbol, change and sparkline, on the rows' shimmer and in their layout, fading into the card on the same frames as the rows (`motion.md` 4.8); hidden from screen readers, whose one "Loading" element stays the first placeholder row |
| Live | Both leaders; a tick updates each tile's change and its sparkline's end in place, in the row's commit |
| A leader changes | The tile changes stock with the leader-change fade, after its 5-second hold |
| No rises or no falls | That tile shows its label and "No rises" or "No falls" in `row-name` and `text-secondary`, vertically centered, not a button; both tiles share the taller height |
| Stale | The changes and sparklines in `stale`, the clock in its slot at the label's end, in the rows' frame; the leaders hold while the connection is down |
| Fewer than two stocks, error, empty market | No card; a placeholder already showing goes at once |
| Pressed | The row's highlight on iOS, or a 0.97 scale if `surface-pressed` vanishes against the frame in the gallery's check, and the bounded ripple clipped to the tile's corners on Android; press-in prefetches; a tap opens the stock |
| Long-press | The row's menu: iOS's `Link.Menu` with the week preview, Android's menu from the tile's end edge with the tile staying pressed |

- **Placement:** the list's header on Stocks, 16 points from the screen's edges and 12 above the list card; on iOS 8 points below the large-title row; on Android at the app bar's bottom edge. Legend List gets an `estimatedHeaderSize`, so the rows don't shift when the header measures. The Watchlist has no card.
- **Screen readers:** the header is one heading, "Biggest moves, past 24 hours"; each tile is one button, labeled "Biggest rise, Tesla Inc., TSLA", with the value "up 3.15% over 24 hours", plus the row's ", may be out of date" while stale, and the rows' watch action; a tile with no stock is one text element, "Biggest rise, no rises". A leader change isn't announced; the tile reads its new stock on focus.
- **Focus order on Stocks:** title, card heading, rise tile, fall tile, rows, tabs, capsule.
- **Right-to-left:** the card and tiles mirror, numbers stay left to right, the arrows don't mirror, and sparklines keep time running left to right.

### The leader-change fade

The two designers proposed different fades, so both are built as gallery variants and Aitor picks on the simulator through Argent Lens, in the integration tasks:

- **the motion designer's cross-fade:** the incoming stock, on an opaque `surface` layer, fades in over the outgoing over `duration.standard` with `easing.fade`;
- **the product designer's fade-through:** the outgoing stock fades out over 100 ms, then the incoming fades in over 200 ms, so two symbols never overlap.

Either way, the tile's frame, label and height move 0 px, only the layer's opacity animates, never the sparkline's shared values, and on Android the layer uses offscreen alpha compositing for the fade. The fade stays under reduced motion, with `ReduceMotion.Never`, as the app's other cross-fades do. A change from a snapshot applies at once.

### Android's large flexible app bar

```
status bar
┌──────────────────────────────────────────┐
│                                          │  120 dp expanded, grows with the title; bg
│ Stocks                                   │  Display Small 36/44 at 500, baseline 28 dp above the edge
└──────────────────────────────────────────┘  the card or the rows start here, with no gap
collapsed: 64 dp, Title Large 22/28 at 500; color lerp(bg, app-bar-scrolled) over the collapse
```

The large title fades and clips as the bar collapses, and the small title fades in on Compose's own curves; the color reaches `app-bar-scrolled` at full collapse. The app adds no motion tokens for it.

### Strings

New keys against [`ux-foundations.md`, section 7](../docs/design/ux-foundations.md#7-content-direction), with the copy Aitor chose:

| Namespace | English | Spanish |
|---|---|---|
| `markets` | Biggest moves | Mayores movimientos |
| `markets` | Biggest rise / Biggest fall | Mayor subida / Mayor caída |
| `markets` | No rises / No falls | Sin subidas / Sin caídas |
| `markets` | {{label}}, {{name}}, {{symbol}} | {{label}}, {{name}}, {{symbol}} |
| `markets` | up {{percent}} over 24 hours / down {{percent}} over 24 hours | sube un {{percent}} en 24 horas / baja un {{percent}} en 24 horas |
| `markets` | Biggest moves, past 24 hours | Mayores movimientos, últimas 24 horas |
| `markets` | {{label}}, {{message}} | {{label}}, {{message}} |

"Past 24 hours" reuses `common:period.1D`, and the stale suffix reuses `markets:row.stale`. Removed: `markets:caption` and `asset-detail:footnote`.

### Microinteractions

From the `motion-designer` subagent's review.

| Moment | Motion | Haptic | Reduced motion |
|---|---|---|---|
| A logo in memory: rows after a cache hit, recycled rows, tiles, the preview, the bar title on a push | Opaque on the view's first frame, no fade | None | The same |
| A logo from disk or the network | The monogram first, then the logo dissolves in over `duration.fast`, linear; the ring and the slot don't change | None | The same fade |
| A recycled row | The new stock's monogram or logo in the frame the row is reused; the previous logo never shows | None | The same |
| The card's first load | Real text for the frame, header and labels; blocks for the data, on the rows' shimmer; one overlay per tile on the list's fade progress | None | Static blocks; the fade stays |
| A tick in a tile | None: the change and the sparkline's end update in place | None | The same |
| Stale in a tile | At once, in the rows' frame; the clock in its reserved slot | None | The same |
| A leader change from a tick | The chosen fade, after the 5-second hold; a pressed tile keeps its stock | None | The same fade |
| A leader change from a snapshot | At once | None | The same |
| Pressing a tile | The row's highlight with its press delay, or the bounded ripple clipped to the tile's corners | None | The same |
| Android app bar, scrolling | Follows the list 1:1 over its collapse; the titles and the color on Compose's curves | None | Unchanged: it follows the finger |
| Android app bar, settling | Released part-way, the list scrolls to the nearer end on Compose's snap spring, about 165 ms; a touch stops it | None | Instant with Remove animations, as Compose's snap would be |
| The detail bar title | From a row, in place on the push's first frame; an uncached logo fades in | None | The same |
| A cold deep link | An overlay covering the whole content, About included, fades from 1 to 0 over `duration.standard` with `easing.fade`, from the first frame the content has its final layout; the title and star appear with the content | None | Static blocks; the fade stays |

### Spec changes

Each stream writes its own sections in its own `docs(design)` commits; the tokens land before the split, and the artifacts and exports in the integration tasks.

| Where | Change |
|---|---|
| `tokens.md`, `tokens.json` | Cobalt day and night; the new color, type and radius tokens; four monograms per theme; the new contrast pairs; `nav-title` as a real token on both platforms; Android's large title; `chart-line`'s note that the detail chart is the one chart in cobalt; the Mark section's dark icon, the Android scale and the splash |
| `ux-foundations.md` §1, §2 | The tonal frame; the iOS header rows and Android's large flexible app bar with its blend and settle; the caption row becoming the card; the card's layout, prominence, states, interactions, accessibility, focus order, narrow widths, largest text and right-to-left; logos in the rows; "−12,34 %"; the criteria |
| §3 | The bar title with the logo, its states, accessibility, text size and Large Content Viewer fallback; the "About, footnote" row and "Below the chart" without the footnote, with `space-6` below About; the focus order; the cold link's title appearing as the skeleton fades |
| §4 | No caption; the rows' top spacing; Android's empty-state centering |
| §5 | 5.1, menus on tiles; 5.2, "a row or a Biggest moves tile" and the preview's logo; 5.3, stale tiles, logos retrying, "Nothing moves" including the card, and the iOS offline criterion moved to the phone list; 5.4, the card and its rows cross-fading in, and the splash screen |
| §6 | The logo, the card, the bar title and the Android app bar as components; the row and the preview with the logo; Stale mark, Skeletons, Watched star ("not in tiles") and Empty and error states |
| §7 | The card's strings; "−" in the examples; the caption and the footnote removed |
| `motion.md` | The introduction; section 2's `duration.fast` and `duration.standard` uses and the new `delay.leaderHold`; section 3, `scrubStart` kept and no haptics on the card, logos or app bar; 4.1's tiles and recycled logos; 4.6's `scrubStart`; 4.8's card placeholder and the cold-link overlay; 4.10's preview logo; 4.11 without the caption; new moments 4.12 logos, 4.13 the card and 4.14 the Android app bar; section 5's app bar; section 6 split into what this plan checked and what a phone pass adds, with 120 Hz decided |
| `docs/design/README.md` | The look as cobalt day and night; the exports table, including `stock-row` and `stat-tiles`; the mark's line; the `long-press` row of the precedence table removed once its card is updated |
| The design system and the mockups | In place: the tokens, the brand pages with the icon's appearances, the cover, the `stock-row`, `long-press`, `chart`, `skeleton`, `stat-tiles`, `empty-states`, `status-capsule`, `range-selector`, `header-star`, `price-header` and `motion` cards; new `logo`, `biggest-moves`, `bar-title` and `app-bar` cards; the Stocks and Detail mockups on both platforms with the corrected headers, glyphs, logos, card and palettes |
| `docs/design/exports/` | Every changed artboard and card, re-exported |
| Plan 000 | §4.2's first version, §8 and §8.1's phone checks, §11's row and size for 009, §12.2's tiers and §13's haptics risk, in this plan's first commit |

### Gallery

- **Logo:** a white icon, a brand-color icon, a wordmark, loading, failed, missing, dark, the largest text and right-to-left, at 24 and 36; a development-only control that clears expo-image's caches, and one that replays the network fade.
- **Biggest moves:** live, a leader change with both fade variants, no rises, no falls, both empty, stale, loading, each narrow-width layout, the largest text in Spanish, and right-to-left, on the gallery's market, with controls that set the leaders' changes directly.
- **Bar title:** each logo state on both platforms, a cold link's empty title, the largest text, and a theme switch with the title shown.
- **App bar:** Android's bar expanded, collapsed, part-way and scrolled, in both themes.

### Tests

| Module | Covers |
|---|---|
| `pickMoves` | The largest rise and fall; ties broken by id; the margin holding and passing; the 5-second hold; a leader crossing zero or leaving the list replaced at once; seeding from the list; no rises; no falls; all unchanged; one stock; four-decimal prices; applying it twice gives the same leaders |
| `useBiggestMoves` | Renders only when a tile's stock changes (`Profiler`); subscribes every id while focused and none while blurred; a snapshot's change applies with no fade |
| `BiggestMoves`, `MoveTile` | Each state in the table; one button per tile with its label, value and watch action; the message tile as one text; a pressed tile keeping its stock; each narrow-width layout; the tile's sparkline given the row's path and color |
| `AssetLogo` | The monogram while loading, after a failure and with no `logoUrl`; a failed URL not retried until live or pull, and a 404 never; the transition's settings |
| `DetailTitle` | The logo and symbol; an empty title until the stock is known; one header element labeled with the symbol; `navigationItem.title` kept |
| Formatting | "−" in changes, percentages and compact values in en-US and es-ES; "0.00%" with no sign; the tone unchanged |
| The splash | Its backgrounds equal the theme's `bg` in both themes |
| `contracts` | `logoUrl` optional and absolute; a bad URL dropped while the asset stays |
| Mock server | `logoUrl` from the request's host; `GET /logos/:file` outside the asset scope, with its headers; an unknown or encoded file answering 404; every file square, 256 pixels and opaque; `FAIL=logos`, `DELAY=logos` and `*` |
| The same commit | The tile joins plan 006's test: one tick shows the new change in the row and the tile in the same commit |

### Hand-offs received

| From | Item | Where it lands |
|---|---|---|
| 002 | Whether to unlock 120 Hz | Decision 12: stays off |
| 003 | Android's gray window before the first render | Task 16, the window background |
| 003 | A tick announcing nothing while a rolling number has focus | TalkBack on the emulator in task 21; VoiceOver on a phone is on the phone list |
| 004, 005 | A phone reaching the server, iOS's local network permission, "You're offline" on an iPhone, a phone's sleep and a long absence by wall clock | The phone list |
| 006 | The swipe, the star, the shimmer and the capsule tuned | Task 21 on release builds |
| 006 | The press delay and the haptics felt, including doubled haptics below Android 14 | Haptic counts on API 37 and an Android 12 emulator in task 21; feel on the phone list |
| 006, 007, 008 | VoiceOver on a physical iPhone: the rows, the chart, focus after a removal | The phone list; the iOS accessibility tree in task 21 |
| 007 | The chart's `chart-line` color | Decision 9 |
| 007 | The header star inside the glass item; `delay.scrubHold`, the morph, the dim and the boundary tick's re-arm | Task 21 by timing, counts and look; feel on the phone list |
| 007 | Whether `scrubStart` stays | Decision 12: it stays |
| 007 | The native selector's own haptic on iOS; "You're offline" on the detail screen on a phone; a time zone change on a phone | The phone list |
| 007 | The toolbar glyphs in the mockups | Task 22 |
| 007 | The cold-link skeleton's fade | Task 19 |
| 007 | The stale fill's appended hex alpha | Task 2, `chart-fill-stale` |
| 007 | The first tap on a newly shown Try again ignored on the iOS simulator; TalkBack's speech after a chart adjust; the context label swap's ease-out | Task 21, by hand, on the emulator, and in the tuning |
| 007 | The review items answered in its hand-off: Expo UI's Android border, a raw type size, the haptic listener's reset, a render-time cache, the 1D refetch on a new high, strings joined in code | Task 21: each fixed or recorded |
| 008 | The removal's slide, overlap and collapse, `easing.move`'s first 40 ms, the accent band and the label's fade on the menu path | Task 21 on release builds |
| 008 | The menu waits; the menu haptics on phones | The simulator's measurements stand; feel on the phone list |
| 008 | The preview's logo; the true minus sign | Tasks 11 and 4 |
| 008 | The detail header's digit strips in the iOS tree; two quick Android swipes leaving both stocks | Task 21 tries both again |
| 008 | A watch swipe popping the star on the hidden Watchlist row | Task 21: the swipe's mark scoped to the swiped row |
| 008 | Not checked on device: the Watchlist's large title and pull to refresh, Android's scrolled color, `DELAY=list`'s placeholders, a 375-point screen | Tasks 14, 15 and 21 |
| 008 | Not checked on device: a force quit, a hidden starred stock, `FAIL=history:1W` | Plan 010's QA flows |
| 007, 008 | Tests listed and not written | Plan 010 |
| 0004 | Sparkline canvases' render-thread time on a physical Android phone | The phone list |

### Hand-offs to later plans

| Plan | Item |
|---|---|
| 010 | The QA flows cover the card, its menus, the logos, the bar title and Android's app bar; the logo scroll profile and the app bar's release frames as baselines; the flows and tests plans 007 and 008 left |
| 011 | The README's design section shows the spec next to the app and describes the first version as the design delivered with the project; it says prices are simulated and that logos identify the companies and belong to their owners, as each demo recording's caption does; it says which checks ran on the simulator and the emulator and what a pass on phones would add |

## Tasks

Each one conventional commit unless it says otherwise.

**Before the split, on `plan/009-brand-platform-polish`:**

0. Save this plan as `plans/009-brand-platform-polish.md` with status Accepted, add [record 0013](../docs/decisions/0013-company-logos.md) with record 0010's "Extended by" row and both indexes, update `plans/README.md`'s 009 row, and amend plan 000's sections listed under Spec changes: `docs(plans): add 009-brand-platform-polish`.
1. Rename `.claude/agents/code-reviewer.md` to `standards-reviewer.md`, with its `name:`, and update `CLAUDE.md`, naming both reviewers together and `/code-review` as built into Claude Code, `.github/pull_request_template.md`, with one line per reviewer, and `plans/000-approach.md`: `chore(agents): rename code-reviewer to standards-reviewer`. Then check that the Agent tool lists `standards-reviewer`, or ask Aitor to restart the session with `claude --continue`.
2. The shared tokens: `docs(design): add cobalt day and night`, then `feat(ui): add cobalt day and night and the card's tokens`, with the contrast test's new pairs; then `refactor(ui): move the monogram into ui/logo`, with `MONOGRAM_SIZE` in `ui/theme` and the letter's scale.

**Stream 1, on the same branch:**

3. Tidy the AI notes of plans 006 and 007, after showing Aitor the changed passages: `docs(plans): tidy the AI notes in plans 006 and 007`.
4. The true minus sign, with the fixtures and tests: `feat(lib): write negatives with the true minus sign`.
5. `pickMoves`, the tracker and `useBiggestMoves`, with tests, and the realtime rule's exception: `feat(core): pick the biggest moves`.
6. The card and its tiles with the monogram: states, menus, narrow-width layouts, strings, both fade variants and the gallery section, after Aitor's review of the strings: `feat(markets): add the Biggest moves card`.
7. The caption and the footnote removed, with `motion.md` 4.11's only-row fade: `feat(markets): remove the list caption and the detail footnote`.

**Stream 2, on `plan/009-logos`:**

8. The bar title's check on both platforms with a monogram in the slot, measuring the iOS system title's growth and whether one Android bitmap serves both sizes; its result and recordings to Aitor.
9. `logoUrl` on `MarketAsset` in `contracts`: `feat(contracts): add the asset's logo URL`.
10. The icon files and `SOURCES.md`, the route, `logoUrl` from the request's host, the `logos` target and the README's recipes: `feat(mock-server): serve company logos`.
11. `expo-image`, `AssetLogo`, the failed-URL set and its retries, the prefetch, the rows and the preview, with tests: `feat(ui): add company logos`.
12. `DetailTitle` in the bar, or the plain symbol on a platform where task 8 failed: `feat(asset-detail): show the logo in the bar`.
13. The Logo and Bar title gallery sections: `feat(gallery): add the logo and the bar title`.

**Stream 3, on `plan/009-android-bar`:**

14. The app bar's check on Stocks and the Watchlist; its result and recordings to Aitor.
15. The `large-app-bar` module and `LargeAppBar` on both screens, with the scroll linkage, the reported heights, the settle, the refresh offset, the empty and error views and the route error: `feat(ui): add Android's large flexible app bar`; or, if task 14 failed, the small bar's title at weight 500: `feat(ui): set Android's bar title at weight 500`.
16. The app icon, the splash screen and the window background: `feat(mobile): add the app icon and the splash screen`.
17. The App bar gallery section: `feat(gallery): add the app bar`.

**After the merges, on `plan/009-brand-platform-polish`:**

18. Merge `plan/009-android-bar`, then `plan/009-logos`, each rebased first; the tiles switch to `AssetLogo`, and task 14's per-frame and touch checks run again with the card as the list's header: `feat(markets): show logos in the Biggest moves card`.
19. The cold-link skeleton's fade, with About's block: `feat(asset-detail): fade the cold-link skeleton into the screen`.
20. The scroll profile with logos on an Android release build, added to record 0001's Validation: `docs(decisions): add the logo scroll profile`.
21. The review against the spec, the hand-offs it covers, the leader-change variants through Argent Lens, and the motion tuning with Aitor on release builds; each fix in its own commit.
22. The design system and the mockups in place, and the exports: `docs(design): update the exports`.
23. `CLAUDE.md`, the rules and the skills: `ui/logo` and record 0013, the `large-app-bar` module, the minus sign, the realtime rule, the `logos` target in `verify-on-device`, and each worktree's server port: `docs: update the guide for plan 009`.

## Acceptance criteria

**Palettes, on both platforms and in both themes:**

- The contrast test passes every pair in `tokens.md`.
- Sampled pixels of `bg`, `surface` and `app-bar-scrolled` on every screen match the tokens; Android's navigation indicator, menus, snackbar, range selector and bordered button take the theme's colors, not dynamic color.
- Sparklines, changes and the tiles stay green and red; the detail chart stays cobalt, and its stale line and fill use `stale` and `chart-fill-stale`.

**The card:**

- Stocks shows the card above the list, on iOS 8 points below the large-title row and on Android at the app bar's edge, with the largest displayed rise and fall.
- A tile's sparkline gets the same path and color as the stock's row in a test, and matches it in a screenshot diff at rest.
- With two stocks within 0.05 points, the tile doesn't change; with `TICK_RATE=20` over 5 minutes, no tile changes stock twice within 5 seconds.
- After press-in, a leader change doesn't change the tile, and the tap opens the stock that was pressed; going back to Stocks after the leaders changed shows the new ones with no fade.
- With `DELAY=list:5000`, the header and labels show on the first frame, and the card's overlays and the first row's stay within 2% of each other's opacity on every frame of the fade; nothing in the card moves more than 0.5 points from the fade's first frame. With `FAIL=list` and `HIDE=*`, no card.
- Through the gallery's controls: "No rises", "No falls" and both at once, at equal heights; with the server stopped, the changes stale with the clock and nothing in a tile moves.
- At the default text size, on the iPhone 18 Pro, a 375-point iPhone and a 360 dp emulator, in English and Spanish, no tile truncates or overlaps its sparkline, following the fallback order; at the largest text in Spanish the tiles stack and nothing truncates.
- Long-press on a tile opens the row's menu on both platforms, and the watch toggle there updates the row's star in the same render.
- In the accessibility tree, the header is one heading, each tile one button with its label, value and watch action, and the focus order matches Design.

**Logos:**

- Every row, tile, preview and detail bar shows the company's logo in a circle with its ring, or the monogram for a company with none, in both themes and in right-to-left, growing to the 1.3× cap, and hidden from screen readers.
- Opened from a row, the iOS bar title's logo reports a memory hit and never shows its monogram.
- With a cleared cache and `DELAY=logos:3000`, the monogram shows, then the logo dissolves in, 50% ± 10% of the way at 75 ms ± 1 frame and opaque at 150 ms ± 1 frame, in Android's 60 fps recording; the ring and the slot move 0 px.
- On a cold start after one launch, every visible logo is opaque by the end of the list's skeleton fade, and none starts fading after it.
- Over ten flings through Stocks, no frame shows another stock's logo or monogram in a row, and no row fades.
- With `FAIL=logos`, the monogram stays and nothing logs above `info`; after a reset and a pull, the logos arrive.
- An Android release build's ten flings with logos show no more late frames than the same run's flings with monograms, plus 2.

**The detail bar:**

- Opened from a row, on both platforms, at the default and the largest non-accessibility text size, the logo's slot and the symbol show in place on the push's first frame and never move afterward, in 60 fps recordings; at accessibility sizes on iOS the bar shows the plain symbol.
- On a cold deep link the title is empty until the stock is known, then the logo's slot and the symbol appear together.
- In the accessibility tree the title is one header element labeled with the symbol, and `navigationItem.title` stays the symbol.

**Headers:**

- On Android, Stocks and the Watchlist pass every point of Decision 7's check; or, if it failed, show the small bar with the title at weight 500.
- On iOS, both screens keep the large title collapsing with the list, and pull to refresh shows above it with no jump.

**Text and the rest:**

- No list shows the caption, and the detail screen has no footnote.
- Falling changes read "▼ −2.08%", "▼ −$2.31 (−1.25%)" and "−12,34 %" in the rows, the card, the preview, the detail header and the chart's scrub, and a value rounding to zero reads "0.00%"; "Past week" moves less than 0.5 points when the preview's week arrives.
- The app icon shows on both home screens in all of iOS's appearances and with Android's themed icons; on release builds the splash screen shows the glyph on the theme's background, Android shows no gray window before it, and with the server delayed by 5 seconds the skeletons appear at once.
- The cold-link skeleton is at 50% ± 5% opacity 100 ms into its fade, nothing under it moves more than 0.5 points, and a tap on the star works during it.
- The review against the spec leaves a table in the Outcome of every state in `ux-foundations.md` sections 2 to 5, per platform, theme, language, the largest text and right-to-left, each marked as matching, fixed with its commit, or a refinement with its reason.
- The motion tuning leaves a result for each item on `motion.md` section 6's simulator list, and every changed token with its old value, new value and reason.
- Each artboard and card in Spec changes matches a screenshot of the same state on both platforms, and is re-exported.
- The app logs nothing at `warn` or `error` after each stream's run and after the integrated run.

**Builds and tests:**

- The gallery shows each new component in its states.
- `pnpm typecheck`, `pnpm lint` and `pnpm test` pass on each branch and after each merge.

## Verification

| Criterion | How |
|---|---|
| Commands | `pnpm typecheck`, `pnpm lint` and `pnpm test` from the root, on each stream's branch and after each merge |
| Palettes | The contrast test; screenshots of every screen in both themes on both platforms, with sampled pixels |
| The card | The mock server's switches and the gallery's leader controls for each state; `TICK_RATE=20` over 5 minutes, counting tile changes; `screenshot-diff` between a tile and its row; the accessibility tree; Display Zoom on the iPhone simulator for 375 points and a 360 dp emulator image |
| Logos | The gallery's cache-clearing control with `DELAY=logos:3000` and `FAIL=logos`; development logs of each `onLoad`'s cache type; a release build's flings with Argent's native profiler, as record 0001's check; a recording of fast scrolling stepped frame by frame |
| The bar title | 60 fps recordings of the push from a row at the default and the largest text, stepped frame by frame, on both platforms; a cold deep link with `DELAY=*:5000`; a long-press at an accessibility size |
| Android's app bar | Task 14's recordings of slow drags and flings measured per frame on both screens; touches under and on the bar; TalkBack; a release build's flings with the native profiler, with the other streams stopped |
| Icon and splash | The home screen and a cold launch on release builds on both, in every appearance, recorded frame by frame |
| Motion tuning | Release builds on both devices with Aitor; the development builds' haptic log and `dumpsys vibrator_manager` on API 37 and an Android 12 emulator |
| The review against the spec | Every screen and state, light and dark, English and Spanish, the largest text and Android's "Force RTL layout direction", the server stopped and restarted, TalkBack on the emulator and the iOS accessibility tree |
| Logs | `debugger-log-registry` after each stream's run and the integrated run |

## Risks

| Risk | Mitigation |
|---|---|
| A custom title view on iOS can lay out after the push starts, so the pair would appear late or re-center | Task 8 checks the first frame at two text sizes before anything depends on it; the plain symbol is the fallback |
| On Android, Glide decodes each display size separately, so the bar title's logo can miss the row's cache | Task 8 checks one shared bitmap; otherwise the monogram shows, then the logo fades in, with the pair in place |
| During a fling, React Native updates the scroll position in the draw pass, so the bar can trail the list by a frame | Decision 7 allows one frame on flings and requires no visible gap |
| The bar's host covers the list where the bar has collapsed | Task 14 checks touches through every hit-test the app uses: Android's, React Native's and Gesture Handler's |
| A scroll listener on React Native's scroll view could clash with its own scroll events | Task 14 records the list's scroll events, pull to refresh and the viewability callbacks alongside the bar |
| Logos add image decoding to Stocks' scrolling | 256-pixel files, `recyclingKey` and the memory cache; task 20's release profile against the same run's monograms |
| A transparent logo file would show the monogram through it | A server test checks every file is opaque |
| Real logos are trademarks | Each file comes from the company's own published icon, `SOURCES.md` records where, and the README states that the logos identify the companies and belong to their owners |
| Real logos beside simulated prices could read as real quotes in screenshots | The README and each demo recording's caption say prices are simulated |
| Three streams change some of the same files | Shared tokens and files settled before the split, ownership of `chrome.ts`, rebases before each merge, the lockfile regenerated, and the artifacts kept to the integration tasks |
| Parallel streams load the Mac, which skews emulator frame times | Profiles run with the other streams stopped, against baselines from the same run |

## Outcome

Stocks opens on cobalt day or cobalt night with the Biggest moves card above the list. Every row, tile, preview and detail bar shows the company's own logo, with the monogram as the fallback. Android's Stocks and Watchlist collapse Material 3 Expressive's large flexible app bar with the list, falling changes read "−", and the app has its icon and splash screen. Three streams built it in parallel and merged into this branch. The checks below ran on the iPhone 18 Pro simulator (iOS 27.2) and the Pixel_10_Pro emulator (API 37), with no physical phone, as Decision 12 set.

- **Tokens and themes:** cobalt day and night, `tonal-frame`, `on-tonal-frame`, `logo-ring`, `chart-fill-stale`, `inline-message`, the card's type and radii, and the contrast test's new pairs, in `ui/theme`, `tokens.md` and `tokens.json`.
- **`lib`:** the true minus sign in `lib/format`, and `percentHundredths` in `lib/decimal`.
- **`core/realtime`:** `pickMoves`, the leaders' tracker outside React and `useBiggestMoves`, with the realtime rule's exception for the card.
- **`features/markets`:**
  - the card in `moves/`: the tiles with the row's menus and press, the 5-second hold and the margin, the fade out and in, the narrow and stacked layouts, and the stacked tile's larger sparkline;
  - logos in the rows and the iOS preview, the list's logo prefetch, and retries on a pull;
  - the list's skeleton fade starting once frames flow again, and the preview's skeleton line shimmering;
  - the caption removed.
- **`features/asset-detail`:**
  - `DetailTitle` in the bar;
  - the cold link's skeleton fading over the content;
  - the chart's skeleton line shimmering;
  - the time chip keeping its time as it fades;
  - the footnote removed, with the content no longer stretching below About on iOS;
  - the spoken identity and the chart's stale summary built from the catalogs.
- **`features/watchlist`:** the swipe's star pop scoped to the swiped row.
- **`ui`:**
  - `AssetLogo`, `Monogram`, the failed-URL set and the prefetch in `ui/logo`;
  - `LargeAppBar` in `ui/native`, over the `large-app-bar` module;
  - `RootAppBar` and the bar's link to the list in `ui/navigation`;
  - `useScreenBottomInset` in `ui/overlay`;
  - `SkeletonSheen` in `ui/skeleton`;
  - the Android row menu anchored to either edge.
- **The app:** the Icon Composer icon, the adaptive icon with its themed layer, the splash screen through `expo-splash-screen` 58.0.15 with a cross-fade, and `plugins/with-window-background.js`.
- **`contracts` and the mock server:** `MarketAsset.logoUrl`; `GET /logos/:file` with 40 square, opaque 256-pixel files and `SOURCES.md`; `logoUrl` built from the request's host; and the `logos` target.
- **The gallery:** the Logo and Biggest moves sections, and `markets://gallery-title` for the bar title.
- **Docs:**
  - [record 0013](../docs/decisions/0013-company-logos.md) with its results, and [record 0001](../docs/decisions/0001-lists.md)'s logo profile;
  - the spec in `docs/design/`, with `motion.md` section 6 split into what this plan settled and what a pass on phones adds;
  - both design artifacts and the exports, in place;
  - `CLAUDE.md`, the rules and the skills;
  - the `standards-reviewer` rename, and the tidied AI notes of plans 006 and 007.
- **Tests:** 825 in the app, 133 in the mock server and 71 in `contracts`, against the mock server's 114 and `contracts`' 66 after plan 008.

The differences from the plan, and why:

- **The streams merged linearly.** Decision 15 merged each stream with `--no-ff`. The agent instead rebased each onto the integration branch and fast-forwarded it, then told Aitor, who chose to keep the history linear rather than rebuild it with merge commits.
- **Tiles are 2 points tighter than the canvas:** padding 10, logo gap 6 and sparkline gap 4. On the 402-point iPhone, "▲ +13.64%" measured 68 points against the canvas's 63-point text column, so every phone would have dropped its sparklines. Aitor chose the tighter spacing.
- **A new leader fades out, then in.** Aitor chose this over the cross-fade from simulator recordings, in real time and slowed five times, rather than through Argent Lens. The cross-fade variant was removed rather than kept.
- **A stacked tile's sparkline grows with the text,** to 60 by 31 points at the rows' cap, Aitor's call: a tile that spans the card is effectively a different component. Side by side, tiles keep the row's 46 by 24.
- **At the largest text, the tiles stack only in narrow windows.** The card caps its text at the rows' 1.3×, so on the 402-point iPhone at the largest size in Spanish the tiles stay side by side without sparklines, and they stack in a 320-point window. The criterion expected stacking on the phone; nothing truncates either way.
- **A tile keeps its stock while its own menu or preview is open,** as Decision 3 asks, through an `onOpenChange` from `RowA11y`. On Android it follows the menu's state; on iOS it follows the preview's content mounting, since `Link` exposes no preview events. The first build held a tile only while pressed, or while an Android menu for the same stock was open from anywhere, which the reviews caught.
- **The fall tile's Android menu hangs from its end edge, and the rise tile's from its start,** so neither covers the other tile. Decision 2 had both at the end edge, where the rise tile's menu opened over the fall tile.
- **Logos load from an empty circle, and the monogram is only the fallback.**
  - Decision 5 showed the monogram while a logo loaded. In the release build's recording of the list's fade, Aitor saw GOOGL's monogram flash while NVDA's and AAPL's logos came straight in, since on a cold start logos decode from disk at different moments.
  - Aitor first asked to remove monograms, then kept them as the fallback after a failure or for a company without a logo, never while loading.
  - The circle is filled with `skeleton`, so a late logo dissolves in from what looks like the placeholder. The removal commits were dropped before they were pushed.
- **Every company has a logo, and record 0013 allows more sources.**
  - Plain requests to the companies' sites gave 13 usable square icons and 6 marks on transparent backgrounds. The other 21 sites refused automated requests or served only small favicons.
  - Aitor rejected monograms for those companies and chose Claude in Chrome. Aitor then suggested searching Google Images, so record 0013 now allows a company's published logo found there. Most often that's the Wikimedia Commons file its Wikipedia article uses.
  - Marks that aren't a square icon sit centered on white, scaled to the 70% safe circle. Aitor had Microsoft, Bank of America and Costco recomposed smaller, and Apple's gray website icon replaced with its black logo on white.
  - The universe has 40 companies, not 41.
- **On Android, the smaller logos reuse the row's decoded bitmap.** The image is laid out at 36 points and scaled down, since Glide keys each bitmap by its display size and `allowDownscaling={false}` didn't change that, as task 8 measured.
- **On Android, a row seen for the first time since launch dissolves its logo in from disk,** since Android's prefetch fills only the disk cache. Aitor kept the fade rather than skip it on disk hits, so `motion.md` 4.12's fling criterion replaces this plan's "no row fades".
- **The iOS bar title keeps its logo at every text size,** with the symbol capped at 21 points, the system title's growth of 1.235.
  - Task 8 found that iOS 27.2 keeps the Large Content Viewer for the custom title, since react-native-screens keeps `navigationItem.title`, so Aitor dropped Decision 6's plain-symbol fallback at accessibility sizes.
  - The custom view is hidden from VoiceOver. UIKit's own title control becomes an element at the largest sizes, so it stays the one heading at every size.
  - On Android the native title stays empty and the custom one has a 4 dp start margin, so the pair starts at 60 dp on every push, since react-native-screens drops the bar's start inset once a title has been empty.
- **Android's app bar** (Decision 7):
  - **The large title's baseline sits about 21 dp above the bar's edge,** where Material's layout puts it once it shrinks the 28 dp padding to fit the bottom row. Aitor had the spec and the mockup follow the component.
  - **The list's scroll view reaches the module as a prop with its React tag,** resolved on the UI thread once mounted, since a view function can run before Fabric mounts the views.
  - **A native touch band covers the collapsed height,** since React Native's views consume touches and the bar's own `pointerInput` would swallow the list's drags.
  - **A removal that leaves the Watchlist too short to scroll keeps the bar collapsed and the rows above still.**
    - Aitor asked what the guidelines expect, which showed that the prototype's jump to the top was a bug.
    - `closing.ts` now keeps the full overhang while the list is scrolled, replacing plan 008's cap.
    - The collapse room only grows while the screen is focused.
  - **The lists start below the bar from their first frame,** through the `RootAppBar` context, since the stack mounts the header a commit after the screen. The integration's review found the list laid out under the bar on a cold launch, then jumping about 140 dp.
- **Task 17 and the gallery's App bar section were dropped.** Aitor decided the bar is native chrome that belongs in the header. The app ships with `supportsRtl: false`, so "Force RTL layout direction" can't flip it. Right to left was checked through the section's frame before it was discarded: the title sits at the end, and collapses there.
- **The splash screen cross-fades into the app over `duration.standard` on both platforms.** Aitor noticed it cut on iOS, where `expo-splash-screen` defaults to no fade, and chose the cross-fade.
- **The iOS icon's glass translucency is 0.2.** Icon Composer's default of 0.5 brought the dark glyph down to about 3.7:1, against 5.8:1 at 0.2. The monochrome marking the plan implied changed no pixel in the tinted and clear renders, so it's left out.
- **The list's skeleton fade starts once frames flow again.** On the Android release build it lost most of its 200 ms to the first render's stall, more than before this plan, since the card, the logos and the bar mount in the same moments. The agent proposed the fix, and Aitor chose it.
- **Refinements from Aitor's review on release builds:**
  - **The chart's and the preview's skeleton lines shimmer** with the screen's skeletons, replacing plan 007, Decision 6's still line, since the line was the only still thing on the skeleton.
  - **The time chip keeps its time while it fades out after a scrub.** Since plan 007 it had faded as an empty bubble.
  - **On iOS, the detail content no longer stretches to the full screen.** Once the footnote went, that had left about 51 points more below About than on Android.
  - **Centered state views read the screen's bottom from `useScreenBottomInset`.** They had sat about 25 points high on iOS, where a tab screen's safe area already includes the tab bar.
- **No `estimatedHeaderSize`:** the card's header moved 0 points on first load in the delayed-list recordings, so Legend List didn't need it.
- **The design system:**
  - **The "No rises" and "No falls" examples left the design system** at Aitor's request, since a whole market moving one way is practically impossible and the examples cluttered it. The app and the spec keep the empty tile.
  - **The planned `app-bar` card left too,** since it's a native Compose component, which the Stocks mockup shows.
  - **Every component shows at a phone's width,** at Aitor's request.
  - **The mockups' chart labels sit where the app places them,** after Aitor saw the low label touching the range selector.

### The review against the spec

Every state in `ux-foundations.md` sections 2 to 5, on both platforms. Light and dark were checked on every screen on both platforms. Spanish was checked on Android on every screen, at 200% on Stocks. On iOS, Spanish and the largest text were checked for the card's widths in the gallery and for the bar title. Right to left was checked through the gallery's sections.

| Section | State | iOS | Android | Result |
|---|---|---|---|---|
| 2, Stocks | First load | Skeletons under the card's placeholder | With `DELAY=list:5000` on the release build, the placeholder within 0.6 to 3.2% of the first row's opacity on every frame, and its header still | Fixed: the list under the bar on its first frame (`eff936c`), and the fade's start (`3731da4`) |
| | Loaded and live | Light and dark, and the card at 375 and 320 points in Spanish | Light, dark, Spanish, and 200% in Spanish | Matching, with INTC's 0.00% neutral and no arrow |
| | Refreshing | The native control above the large title | The spinner below the expanded bar's edge | Matching |
| | Error while connected, no data | `FAIL=list`: the full-screen error, no card | Centered below the bar | Matching, and centered on iOS (`f4b6c81`) |
| | Empty response | `HIDE=*`: "No stocks to show", no card | Not rechecked | Matching |
| | Reconnecting, offline, back online | The server failing every request with its sockets dropped: every row and tile stale with the clock, the leaders held, values ending ", may be out of date"; back online, the marks clear | The same | Matching |
| | Refresh failed while live; waiting for the connection with no data | Not rechecked | Not rechecked | Untouched by this plan beyond the palettes |
| 3, Stock detail | Opened from a row | The bar title from memory on the push's first frame, in both themes and languages, at the default and largest sizes | The same, with the pair at 60 dp on every push | Matching; the spacing below About fixed (`6f8f5e2`) |
| | Deep link on a cold start | The skeleton with About's block, fading over the content | The same, recorded | Refinement: the chart line shimmers (`7c9d8f4`) |
| | Range not cached yet | The line shimmering with the history delayed | Not rechecked | Refinement, as above |
| | Everything failed while connected | Centered within 3 points | Not rechecked | Fixed (`f4b6c81`) |
| | Range failed, detail failed with the list cached, nothing cached offline, unknown id, reconnecting | Not rechecked | Not rechecked | Untouched by this plan beyond the palettes and the stale fill's token |
| 4, Watchlist | Empty | Not rechecked after the centering fix it shares with Stocks (`f4b6c81`) | Centered between the bar's edge and the tab bar | Matching on Android |
| | Starred and live | Dark | Dark and Spanish | Matching |
| | The last rows removed from a scrolled list | The rows above and the title held | The same, with the bar collapsed | Fixed with Android's bar (`f1cbbe7`) |
| | A watch swipe in Stocks | The Watchlist's star changing at once | — | Fixed (`c969e3f`), plan 008's finding |
| 5.1 and 5.2 | Starring and long-press on a tile | The menu with the week preview and the logo; Add and Remove toggle the row's star in the same render | The menu under the tile, the same toggle | Fixed: the menu's edge (`ec652bc`, `c7c589f`) and the hold (`c7c589f`) |
| 5.3 | Logos failing | `FAIL=logos`: monograms, `info` logs only, logos back after a reset and a pull | The same | Matching |
| 5.4 | Cold launch | The splash glyph on `bg`, cross-fading in about 180 ms | The window grows from the icon showing the glyph, with no gray frame, and fades out by 308 ms | Refinement: the cross-fade on both |
| 5.5 | Route error | The centering fix it shares with Stocks (`f4b6c81`) | Its inset under the bar, covered by a unit test | Not triggered on device |
| Accessibility | | The card's heading and one button per tile in the tree, which at times also lists a tile's inner texts, as plan 007 found for the header | TalkBack: the title, the card's heading, the rise tile, then the fall tile | Matching |
| Right to left | | The card and logos mirror in the gallery's sections | The bar through the dropped section's frame | Matching |

The tuning's results are in [`motion.md`, section 6.1](../docs/design/motion.md#61-settled-in-plan-009). No token value changed.

The hand-offs this plan received that it didn't close:

- **Not run before Aitor closed the review:**
  - haptic counts on API 37, and the AndroidX fallback presets, for which no Android 12 image was installed;
  - TalkBack's speech after a chart adjust;
  - the logo dissolve's 75 and 150 ms points on a quiet host;
  - plan 008's removal frames on release builds, so plan 008's measurements stand.
- **The ignored first tap on a newly shown Try again** reproduced with Argent's taps on the simulator, and the second tap works. Whether a real tap shows it is for plan 010.
- **Plan 007's four answered review items stand as answered:**
  - Expo UI's Android outlined button takes no border color;
  - `onFeedbackPlayed()` with no arguments clears every listener, which only tests do;
  - the label placement cache written during render is idempotent;
  - the 1D refetch on a new 24-hour high follows plan 007's spike rule, with no extra commits at rest.
- **Plan 008's two sightings:**
  - two quick Android swipes removed both stocks in four tries;
  - Argent's iOS tree again listed hidden header parts, as plan 007 read it, so VoiceOver on a phone decides.

Findings for later plans:

- **Visible logos queue behind the prefetch.** With `DELAY=logos:3000` and cleared caches, the visible logos were still gray 7.5 seconds after launch, behind the list's 40 prefetches. Prefetching the visible rows first is for plan 010.
- **Development builds draw sparklines after the rows' fade,** 40 ms to 1.3 s later, on `main` too. Release builds draw them before it.
- **Seen once on a heavily loaded emulator, for a quiet one:** blank Skia canvases after leader swaps and deep links; a row's ripple left pressed after a drag; and the ripple flashing where a fling's finger lands, which predates this plan.
- **Started from the shell,** Android shows one black frame before the splash; started from the icon, it shows none.
- **Plan 011's README** says the logos identify the companies and belong to their owners, and that prices are simulated, as this plan's hand-offs list.

### Verification

| Check | Result |
|---|---|
| Commands | `pnpm typecheck`, `pnpm lint` and `pnpm test` pass on each stream's branch, after each merge and at the end: 825 app tests, 133 mock server tests and 71 `contracts` tests |
| Palettes | The contrast test, over every pair in `tokens.md`; every screen in both themes on both platforms; Android's collapsed bar sampled at `app-bar-scrolled`, `#0E1328` in dark |
| The card | `TICK_RATE=20` for 5 minutes on iOS: one tile changed stock once. The fade's sync as in the review. Its widths at 402, 375 and 320 points in Spanish, and at 360 dp in both languages. A test gives a tile its row's path and color, live and stale; the planned screenshot diff wasn't run. Menus on both platforms; the iOS tree and TalkBack's order |
| Logos | `FAIL=logos` on both platforms. The iOS bar title from memory on the push's first frame. iOS's cold start with every logo opaque by the end of the skeleton fade. Ten flings with no frame showing another stock's logo. The dissolve's timing, not measured on a quiet host |
| Logo scroll profile | Android release builds at `19585ca`: 2 and 1 late frames with logos against 0 and 0 with monograms, within the plan's limit, as record 0001 gives |
| The bar title | Both platforms, light and dark, English and Spanish, the default and largest sizes, pushed from a row and on a cold link: one heading on iOS at every size; on Android the pair starts at 0.141 of the width on every push |
| Android's app bar | Stream 3's check of Decision 7, on development builds, in 60 fps recordings measured per frame. The title's baseline against the list card held within one recording pixel through slow drags and flings. The bar settled within 155 ms, and within 233 ms with the card as the list's header. Touches, pull to refresh, a push and pop, a tab or theme switch, a tab re-tap, the short and empty Watchlist, and 200% in Spanish all passed. TalkBack lands on one title node at every collapse; its spoken "heading" wasn't captured. Right to left was checked as above. Release flings: 2 and 0 late frames against the baseline's 1 and 1 |
| Icon and splash | Release builds: the iOS icon in all six appearances, Android's themed icons, and cold launches in light and dark. With `DELAY=list:5000` the splash doesn't wait for the network |
| The true minus sign | "Past week" moves 0 points when the preview's week arrives on iOS; Spanish and Android in the review |
| Logs | Nothing from the app at `warn` or `error` after each stream's run and the integrated run, only Legend List's known warning |
| Reviews | `/code-review` at low effort found nothing. At high effort it found 7 points, and the `standards-reviewer` subagent found 9, 14 once merged. Fixed in `c7c589f` to `8471525`: the tile's hold for its own menu and preview, the fall tile's menu edge, the monogram's letter scaling, tests for a tile's line and four-decimal leaders, and the docs and comments. Answered: the bar title's colors after a theme change, which didn't reproduce on iOS; logo failures attributed to a recycled row, which expo-image's handling of canceled loads leaves to a narrow race; `estimatedHeaderSize`; and one clock per shimmer |
| Not checked | Physical phones, by Decision 12, with what they'd add in `motion.md` section 6.2. The items listed above as not run |

### AI notes

- **How the plan ran:**
  - **The exploration.** Aitor explored the brand refresh on a copy of the mockups in two sessions while plans 007 and 008 ran, so the approved artifacts stayed untouched.
  - **The kickoff.** Aitor asked an agent for a kickoff for plan 009, adding the reviewer rename as its first task and the AI notes tidy.
  - **The draft and the streams.** The plan was drafted in plan mode with Aitor answering its open questions. Three sessions then built it in parallel, each stream from a kickoff the main session wrote and Aitor started. Aitor answered each stream's checkpoints in its own session and brought the streams' reports back to the main session.
  - **Integration and tuning.** The main session integrated the streams, ran the review, and tuned the motion with Aitor on release builds.
- **Agents and tools:**
  - **During the exploration:** `product-designer` subagents, one per platform for the headers and one for the detail screen's logo, resumed with Aitor's objections; web-fetch subagents for Apple's HIG and UIKit docs, through Apple's JSON documentation endpoints, and for Android's Toolbar, Material component docs and Compose's source; the Design canvas artifact; and a local WCAG 2 contrast script.
  - **Reviews of the draft:** the `staff-engineer`, `product-manager`, `product-designer` and `motion-designer` subagents, in parallel.
  - **Skills and tools:** `write-plan`, `verify-on-device` and `perf-check`. Argent's recordings, native profiler, accessibility trees and log registry. `simctl` and `adb` recordings stepped frame by frame with ffmpeg and measuring scripts. Xcode's `ictool` to render the icon's six appearances. Claude in Chrome to find the logos.
  - **Reviews of the branch:** Claude Code's `/code-review` and the `standards-reviewer` subagent, side by side; the Verification table's Reviews row lists what they found.
- **Decisions Aitor made in the exploration:**
  - **The palettes.** Aitor found that the brand's cobalt barely showed beyond the tab bar, chose cobalt day for light, and liked the blue-toned dark version once its contrast was confirmed.
  - **The card's content.** Aitor found the market average the agent first offered arbitrary, which led to the biggest rise and fall. Aitor removed the breadth bar as noise, and chose two tiles over the agent's pick of a split card.
  - **The green-and-red rule.** Aitor set it for every chart and number, never blue, with each tile's sparkline identical to its row's. That ruled out the agent's cobalt chart treatments.
  - **The container.** Aitor chose the tonal frame, which keeps the tiles on white and highlights the group.
  - **The headers.** Aitor flagged the gap above the iOS title and the weak Android title, and asked for a product designer's review of each platform. Aitor then removed the caption under the new titles and caught a gap under the Android title.
  - **Logos.** Aitor proposed them, and required that they come from the backend and be cached. Aitor pointed out that real logos come in whatever form each company has, which led to a rule for the files rather than one style, and asked why the files are square. In the tiles, Aitor chose the leading 24-point logo. Aitor proposed moving the change under the sparkline, then set that and the agent's two rearrangements aside for the layout as it was.
  - **The detail screen's logo,** which Aitor drove through several refinements and proposals:
    - Aitor noticed that the detail screen had no logo although the row leads with one, and asked for explorations, with the product designer if needed;
    - from the first five options, Aitor leaned toward D and E, the logo in the bar, with A as the alternative, and asked the agent to check both platforms' guidelines and whether an image in the header was feasible;
    - Aitor asked for D and E on Android with E's fade frame by frame, then added A to compare;
    - seeing E's frames, Aitor rejected its hand-off, since it slid the title text, and proposed the Android logo after the symbol; Aitor also observed that D, always in the bar, has no shift;
    - Aitor objected to A, the product designer's first pick, since its logo stacked under the back button's glass circle, two circles of different sizes;
    - Aitor had the agent take both objections back to the product designer, whose re-ranking under them put D first on both platforms, and Aitor approved D. The designer had first ranked D last, and the agent had recommended E.
- **Decisions Aitor made while the plan was drafted,** with the agent's recommendation where Aitor chose otherwise:
  - **The detail chart stays cobalt,** where the agent recommended the selected range's tone.
  - **The caption and the footnote go with nothing in their place,** since a 24-hour change is what people expect. The agent had recommended a footnote under each list, then "Prices in USD" for the detail.
  - **The whole scope stays, with no phone checks,** since Aitor had no phone available and accepted the simulator results. The agent had recommended moving the phone checks to plan 010.
  - **The design artifacts change in place,** where the agent recommended new versions beside the first. Aitor later explained that the design's first version is the one delivered when the project ends.
  - **Taken as recommended:** logos shown as served, and no increased-contrast variants.
  - **Three parallel streams,** Aitor's idea; the agent proposed the split.
  - **Where the reviewers left it open:**
    - narrow tiles drop their sparklines, then stack;
    - a 5-second hold, the product designer's figure over the motion designer's 1 second;
    - tiles get the rows' menus;
    - the card's copy, "Mayores movimientos" with "No rises".
- **What Aitor raised and challenged during the build, and where each landed:**
  - **The AI notes tidy.** Aitor reviewed every changed passage, and asked what the agent had softened. It was one label in plan 007's Context, now crediting the kickoff's wording.
  - **The streams' checkpoints:**
    - **The bar title.** Aitor approved keeping the iOS logo at every text size, and the Android logo scaled from the row's size.
    - **The logo set.** Aitor rejected monograms for the companies whose sites refused automated requests, chose Claude in Chrome, then suggested Google Images. Aitor had three logos made smaller, and narrowed a request for transparent backgrounds to fixing Apple's gray icon.
    - **The first-sight dissolve.** Aitor kept it on Android.
    - **The Watchlist edge case.** Aitor asked what the guidelines expect, which turned a choice the agent had offered into a fix.
    - **The icon.** Aitor pointed the stream to the design system's existing icon, to adapt for Liquid Glass rather than redraw.
    - **The splash.** Aitor noticed it didn't cross-fade on iOS.
    - **The gallery section.** Aitor dropped the App bar section.
  - **The leader fade.** Aitor asked to see both variants in a video, and chose fade out, then in.
  - **Sparklines without a fade.** Aitor noticed them popping in on the simulators. The agent showed, with a side-by-side clip and a run of `main`, that only development builds do it and that it predates this plan.
  - **The list fade.** Aitor asked what the agent's finding was, then chose its fix and asked for a before-and-after video.
  - **Monograms.** Aitor saw one flash during the fade and asked to remove them, then kept them as a backup, never shown while loading.
  - **Tuning on release builds:**
    - Aitor's recording of the time chip fading as an empty bubble;
    - Aitor's screenshots of the extra space below About on iOS and the off-center error view;
    - the chart's skeleton line, which Aitor wanted to shimmer, and then the preview's line.
  - **The design artifacts:**
    - Aitor removed the app bar card and the card's empty examples, and grew a stacked tile's sparkline;
    - Aitor caught a broken skeleton card and its missing sparkline blocks;
    - Aitor caught components wider than any phone, then put the four cards whose content barely changes with width back two per row;
    - Aitor caught the low label touching the range selector in the mockups.
- **Choices the agents made in Aitor's place,** recorded in the hand-offs:
  - the logo composition rule, which Aitor then saw in the set and approved;
  - the scroll view passed by React tag, and the native touch band;
  - the iOS bar title hidden from VoiceOver, and the Android title's 4 dp margin;
  - the icon's 0.2 translucency, shown to Aitor with the measurements.
- **Suggestions accepted, changed or declined, and why:**
  - **On the draft,** each accepted, and fixed before Aitor approved it:
    - **the staff engineer:** the streams' worktrees would have reached the main session's server; the card's quote traffic was overestimated about eight times; `AssetLogo`'s props couldn't draw a monogram; and, with the motion designer, cached logos don't show on the first frame from disk, or on Android across sizes;
    - **the product designer:** the two tiles don't fit 375-point and 360 dp screens, which led to the fallback order; tiles should get the rows' menus; and, with the product manager, a stale clock placed before the change would move the text;
    - **the product manager:** plan 000 and the spec still promised phone checks, and the Watchlist's scroll view was missing from the app bar's check;
    - **three of the reviewers:** Android's bar had no settle.
  - **Where the designers differed,** Aitor chose: the product designer's 5-second hold over the motion designer's 1 second, and later the product designer's fade-through over the motion designer's cross-fade.
- **AI mistakes caught:**
  - **By Aitor:**
    - the hand-off the agent designed for the detail logo slid the title text;
    - the designer's first logo placement stacked two circles under the back button;
    - plan 002's iOS mockups lacked the 54-point bar row;
    - the mock's Android title padding was measured from the line box;
    - the monogram showing while a logo loaded, the time chip's empty fade, the iOS spacing and the centering, all on release builds;
    - the agent's first container query for the design system's tiles measured the content box, which also hid the card's live sparklines in one publish;
    - the motion demo's skeleton row sat left of its content.
  - **By the agents on device:**
    - the Android tile menu opening over the other tile, and a tile's row showing pressed;
    - the cold-link skeleton's copy losing its Skia line while JavaScript was busy;
    - the list laid out under Android's bar on a cold launch, after a first fix in a layout effect did nothing;
    - the shimmer's first version reading its clock inside the Skia canvas, where React context doesn't reach, so neither line shimmered, which Jest's Skia mock couldn't show;
    - the gallery's "Clear the caches" doing nothing on Android, since Glide keeps on-screen images;
    - the app bar prototype's measuring layout drawing the collapsed bar 28 dp low, and its first settle stepping every other frame;
    - the rows' monogram letters exposed to VoiceOver, and the bar title read twice at the largest size.
  - **By the agents' own checks:**
    - the logos stream's Android build first ran the main session's bundle through the 8081 reverse that `expo run:android` adds;
    - the logos stream's first tests didn't await React Native Testing Library 14's asynchronous events, and passed for the wrong reason;
    - a frame-tracking threshold missed the pale monogram's circle;
    - the product designer's claim that Android's small app bar had no slot for a logo, which the agent's reading of the Compose, Toolbar and Material docs corrected.

    The `verify-on-device` skill now covers each worktree's ports.
  - **By Claude Code's permission check:** the logos stream's first fetch of the companies' sites sent a browser user agent, and a second pass with fuller browser headers was refused as getting around the sites' bot protection. The agent deleted those downloads and fetched every site plainly, accepting each refusal.
  - **Recorded by the agents:**
    - the Android bar stream's `./gradlew --stop` stopped every Gradle daemon on the machine, which it told Aitor;
    - the main session fast-forwarded the streams where the plan said `--no-ff`, which it told Aitor before going on.
  - **By the reviews:** the bugs in the Verification table's Reviews row, all in the agents' code.
