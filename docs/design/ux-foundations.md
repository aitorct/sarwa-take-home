# UX foundations

This document defines each screen of Markets, the app, whose name stays the same in every language. Its first tab is Stocks. For each screen it gives the question it answers, what's most prominent, its states and its interactions, followed by the components and the cross-cutting flows. The `product-manager` and `product-designer` subagents drafted it from the brief and [plan 000](../../plans/000-approach.md#11-the-product), and [plan 002](../../plans/002-design-spec.md) records the decisions behind it. Feature plans build against it. Refinements made during the build follow [plan 000, section 4.2](../../plans/000-approach.md#42-from-spec-to-code).

Motion and haptics are specified in [`motion.md`](motion.md), and tokens in [`tokens.md`](tokens.md).

## 1. Shared rules

- **One number, one source.** A price comes from `QuoteStore`, a change from one formula over its reference price, and a star from the watchlist store. When a stock shows in two places, both show the same values in the same frame.
- **Failures stay local.** A state replaces only the part that failed, and data the user already has is never cleared.
- **App-wide problems use the status capsule.** Full-screen states appear only when there is nothing to show, and the capsule hides while one is on screen, so the app never says the same thing twice.
- **Connection problems recover on their own.** No connection state has a button: the stream reconnects with backoff, and data that failed to load refetches once the connection is back. Content that can't load while the connection is down shows its skeleton, not a message, because the status capsule already says why. A manual "Try again" appears only when a request fails while the app is connected, after its automatic retries.
- **Live but calm.** In lists, prices update in place on every tick with no flash, and tabular figures keep the digits from shifting; the sparkline shows the shape of the day. The detail screen's price rolls its digits, the one expressive moment for a single number, while its chart stays still: it shows history at the range's step, and only the header follows each tick.
- **Native chrome, one brand.** Navigation, menus and controls follow each platform. The brand lives in color, numeric typography, the row, the Biggest moves card and the chart.

## 2. Stocks

**The question it answers:** "How are stocks doing right now, and which one do I want to look at?"

### Layout

| Layer | iOS | Android |
|---|---|---|
| System bar | Status bar over the content | Transparent status bar, with the app bar drawn behind it (edge-to-edge) |
| Header | Large title "Stocks" below the bar's 54-point row, which stays empty, on a transparent bar with the scroll-edge effect, collapsing to inline on scroll. No bar items. The content starts 8 points below the large-title row. | Material 3's large flexible app bar: 120 dp under the status bar, growing with the title at large font sizes, with "Stocks" in Display Small at weight 500, 16 dp from the start. It follows the list as it scrolls, collapsing to the 64 dp bar with the title in Title Large at weight 500, while its color blends from `bg` to `app-bar-scrolled`; released part-way, it settles to the nearer end. The content starts at its bottom edge. No actions. |
| Biggest moves card | The list's header, 8 pt below the large-title row: the day's biggest rise and fall in two tiles inside the tonal frame (section 6), scrolling away with the list | The same, at the app bar's bottom edge |
| List | Rows in a grouped card with 16 pt margins, a highlight on press, and a swipe toward the trailing edge | Rows in a grouped card with 16 dp margins, a bounded ripple, and a swipe toward the trailing edge |
| Status capsule | Floats 8 pt above the tab bar while needed | Floats 8 dp above the navigation bar while needed |
| Tabs | Liquid Glass tab bar with Stocks and Watchlist, content scrolling beneath. The system lays out the bar; the mockup shows it sized to its two tabs and floating centered above the home indicator, which plan 003's spike checks with a screenshot. Minimize on scroll is off (`minimizeBehavior="never"`). | Material 3 navigation bar with the brand indicator color set explicitly. The list's bottom padding clears it and the gesture area. |

Tab icons are SF Symbols `chart.line.uptrend.xyaxis` and `star` on iOS, and Material Symbols `show_chart` and `star` on Android, through `expo-symbols`.

### Prominence

Above the rows, the Biggest moves card answers the screen's question at a glance: the stocks with the largest displayed 24-hour rise and fall, each one the user can open. In each row:

1. **Symbol and live price,** at opposite ends of the row. The eye reads identity at the start and value at the end. The price uses the asset's precision, tabular numerals and the locale's currency format.
2. **The 24-hour change,** under the price as colored text, percent only, with a sign and an arrow, for example "▲ +1.25%". Its tone comes from the rounded value, so 0.00% is neutral, in the secondary tone, with no arrow. The absolute change lives on the detail screen.
3. **The 1D sparkline,** between the identity and the price. It shows the shape of the last 24 hours, not just its result, in the up, down or neutral tone of the day's change.
4. **Name, logo and the watched star.** The name takes one line and truncates. The company's logo helps people find a stock. While it loads, its circle shows the placeholder's color, so it comes in from where the placeholder was; the monogram stands in only when a logo fails or a company has none. A watched stock shows a small filled star in the accent after its symbol; an unwatched one shows nothing, so rows carry no button for something people do occasionally.

Rows follow the market-cap order of the list response, and the order holds while prices tick, until the next refresh or launch.

### States

| State | The user sees | The user can |
|---|---|---|
| First load | Skeleton rows matching the row layout, filling the screen, under the card's placeholder: its real header and tile labels, with blocks for each stock | Switch tabs |
| Loaded and live | Rows whose prices update in place on each tick | Do everything |
| Refreshing | The native refresh control, with rows still live | Keep scrolling |
| Refresh failed while live, with data on screen | The rows stay, and the capsule briefly shows "Couldn't refresh". While the capsule already shows a connection problem, a failed pull adds nothing. | Pull again |
| Waiting for the connection, no data | Skeleton rows, holding still, and the capsule saying the app is offline or can't reach the market. The list loads on its own once the connection is back. | Switch tabs |
| Error while connected, no data | A full-screen error with Try again, after automatic retries, with no card | Try again, or pull to refresh |
| Empty response | "No stocks to show", with "Pull down to check again.", with no card | Pull to refresh |
| Reconnecting, or the stream down since launch | Rows with their last prices, the capsule, and every price marked stale, the card's tiles too, whose leaders hold | Star, and open details from the cache |
| Offline or server unreachable | The same, with the capsule saying which | The same |
| Back online | "Live" for a moment; the stale marks clear as it shows, and prices catch up | Do everything |

### Interactions

- **Tap a row:** the detail screen pushes natively. Press-in prefetches the detail and the 1D history. While offline, the prefetch fails silently.
- **Swipe toward the trailing edge:** reveals "Watch" or "Unwatch" in the accent, at the row's leading edge. The swipe is capped at the action's width, about 88 points: past it the row resists, moving less than 20 points further. Releasing with the action fully shown toggles the watchlist, with a haptic as the action becomes fully shown and the toggle haptic on release; releasing earlier springs the row back. Vertical scrolling wins over small horizontal movements, so the list never swipes by accident. In right-to-left layouts the swipe runs the other way. On Android, a drag that starts in the system's back-gesture area at the screen edge belongs to the back gesture, so the row ignores it; the card's 16 dp margin keeps most of each row clear of that area.
- **Long-press:** opens the menu described in [section 5.2](#52-long-press-menu).
- **The Biggest moves tiles** behave as rows do: a tap opens the stock, press-in prefetches it, and long-press opens the same menu, with the screen reader's watch action. A tile has no swipe.
- **Pull to refresh:** refetches the list, and if the stream is down, reconnects at once instead of waiting for the next backoff attempt.

### Accessibility

- **Each row is one element.** Watching is a custom action on it, reached through the VoiceOver Actions rotor and the TalkBack actions menu, so the swipe is never the only way. The sparkline is hidden from screen readers; the change already says which way the day went.
  - **Label:** "Apple Inc., AAPL".
  - **Value:** "$187.42, up 1.25% over 24 hours, on your Watchlist", plus ", may be out of date" while stale. Direction is spoken in words (up, down, unchanged), and the arrow glyphs are hidden from screen readers.
  - **Actions:** "Add to Watchlist" or "Remove from Watchlist". After either action, the screen reader announces "Added to Watchlist" or "Removed from Watchlist".
- **Ticks are never announced,** because prices aren't live regions. A screen reader reads the current price when a row gets focus.
- **The Biggest moves card** has one heading, "Biggest moves, past 24 hours", then each tile as one button, labeled "Biggest rise, Tesla Inc., TSLA" with the value "up 3.15% over 24 hours", plus ", may be out of date" while stale. A tile with no stock is one text, "Biggest rise, No rises". A leader change isn't announced; a tile reads its stock on focus.
- **Focus order:** title, the card's heading, its rise tile and fall tile, rows, the tabs, then the capsule, which is rendered once over every screen.

### Largest text sizes

On iOS's accessibility sizes and Android's non-linear scaling up to 200%:

- The row keeps its single-line layout at every text size: the symbol, name, price and change scale up to about 1.3 times their default size, then hold, and the row grows taller.
- The price never truncates. If the name would show fewer than about 8 characters, the sparkline hides first; then the name truncates.
- The logo and the watched star grow with the text, to the same 1.3 times, and separators stay aligned with the text.
- The Biggest moves tiles keep two side by side with sparklines while the widest symbol and change fit beside them. Otherwise they drop their sparklines, as a row does, and at the largest sizes they stack in one column, where each sparkline grows with the text. The layout is decided once per language, text size and window width from the rows' own measures, so it never changes with the leaders.

### Spanish and right-to-left

- **The price column** is sized from the longest formatted value in the current locale. Spain writes "1234,56 US$", with no grouping for four-digit numbers and the currency after the number.
- **The change** fits "−12,34 %", with the true minus sign, including the space Spanish puts before the percent sign.
- **In right-to-left layouts** the row mirrors, prices and percentages stay left to right, and the vertical arrows don't mirror. Sparklines keep time flowing left to right, like the chart.
- **Arabic** formats as ar-AE with Western digits, the currency after the number: "1,234.50 US$". Each price and percentage is a left-to-right block, so its sign stays left of its digits, and the row's change reads from the right, arrow first, so it shows as "+1.25% ▲". The symbol and the English name start at the right, like the Arabic text around them.

### Acceptance criteria

- A cold launch shows skeleton rows on the first frame. Rows replace them, and at least one visible price changes within 3 seconds of the rows appearing.
- Rows keep their order through 60 seconds of ticking.
- A change of 0.00% is neutral and has no arrow. Every other change has a sign and an arrow.
- Swiping a row until its action is fully shown and releasing adds it to the Watchlist, with one threshold haptic and one toggle haptic, and its watched star appears. Swiping it again removes it.
- With VoiceOver or TalkBack, focusing a row reads its name, price, change with a direction word, and its watchlist state, and offers watching as an action. Ticks are not announced.
- With the server stopped at launch, skeleton rows show at once, "Connecting…" within about 3 seconds and "Can't reach the market" after about 10 seconds. Starting the server loads the list and shows "Live", with no user action.
- At the largest text size, on a 375-point iPhone and a 360 dp Android phone, every row shows its full price and at least 8 characters of its name, or all of it.
- The Biggest moves card shows the largest displayed rise and fall, each tile's sparkline is the row's, and with two close stocks a tile changes stock at most once per `delay.leaderHold`.
- With fewer than two stocks, an error or an empty market, Stocks shows no card.
- On Android, the app bar's bottom edge moves with the list, never more than a frame behind, and released part-way it reaches the nearer end within 250 ms. A tap on a row just below the collapsed bar opens it, a tap on the bar never reaches the row beneath, and a drag that starts on the bar scrolls the list.

## 3. Stock detail

**The question it answers:** "What is this stock worth now, and how has it moved over the period I care about?"

### Layout

| Layer | iOS | Android |
|---|---|---|
| Header | Standard navigation bar with the glass back button, the company's logo and the symbol as the inline title, centered and shown at all times, and the star as the trailing item. Content scrolls under the bar's scroll-edge effect. | Top app bar with the back arrow, which mirrors in right-to-left layouts, the logo and the symbol as the title after it, and the star as an action. It takes `app-bar-scrolled` once the content scrolls under it, as on Stocks, and `bg` again at the top. |
| Identity line | "Apple Inc. · Technology", small, with the name in the primary tone | Same |
| Price | Display-size number, about 40 points, with rolling digits | Same |
| Change line | "▲ +$2.31 (+1.25%)" in its tone, then the context label | Same |
| Chart | Chart-first: tall, about a third of the screen, running in from the left edge and ending at the screen margin on the right, with high and low labels at their points and a dotted reference line at the range's start price. Still as prices tick: 1D gains a point every 5 minutes, and other ranges refresh once per step | Same |
| Range selector | Native segmented control, full width | Material 3's connected button group, full width |
| Stat tiles | A 2 × 2 grid: 24-hour low, 24-hour high, market cap, 24-hour volume | Same |
| About | An "About" section title over the full description in a card | Same |

The screen leads with the number and its chart. On both platforms, the header's title is the company's logo and the symbol, the pair the row leads with, so the mark the user tapped comes with them, and the identity line adds the name and sector. The stock is clear at a glance, and the chart keeps its room. The star in the header is a native header item: on iOS a standard bar button item with SF Symbols, in the same glass circle as the back button, and on Android the app's animated star in the top app bar. The range selector sits below the chart, within thumb reach, so the scrubbing hand never covers the readout.

### Prominence

1. **The live price,** the largest thing on screen.
2. **The change over the selected range,** absolute and percent, with a sign and an arrow, read together with the price.
   - For 1D, the reference is the 24-hour reference price, so the change matches the row's change exactly.
   - For every other range, the reference is the first point of that range's history.
3. **The chart and its range selector.** 1D is selected each time the screen opens, so the header confirms the number the user saw in the row, and a selection lasts while the screen stays open.

The logo and symbol in the header and the identity line above the price name the stock before the eye reaches the number. Both stay well below the price's size, so they orient the reader without competing with it.

**The context label** is one slot with three states, so nothing shifts between them. In order of priority:

1. while scrubbing, the point's time in the user's time zone: a time for 1D, a weekday and time for 1W, a date for 1M and 3M, and a month and year for 1Y and 5Y;
2. while stale, "Last updated 2:31 PM" with a clock glyph, adding the date when the last price isn't from today, such as "Last updated Nov 26, 2:31 PM";
3. otherwise, the period: "Past 24 hours", "Past week", "Past month", "Past 3 months", "Past year" or "Past 5 years".

**Below the chart, in order:**

1. the stat tiles: 24-hour low and high, then market cap and 24-hour volume in compact form; a live price beyond the low or high extends it, so they never contradict the price. With 1D selected, the chart's high and low labels show the same values as these tiles;
2. About, the description shown in full.

The sector sits in the identity line.

### States

| State | Header | Chart | Stats |
|---|---|---|---|
| Opened from a row | The title, star, name and price from the list cache on the first frame, live at once | The skeleton line, shimmering like the other skeletons once loading has lasted 300 ms, then the chart cross-fades in; with 1D prefetched on the row's press, the chart at once | The tiles from the list cache on the first frame; About's skeleton, then its text |
| Deep link on a cold start | Skeleton, with no title and no star | Skeleton | Skeleton |
| Range not cached yet | The price stays live. The change and its period label keep the previous range until the new one arrives or 300 ms pass; after that the label shows the new period and the change shows "—" until the range arrives | After 300 ms the previous line dims, then morphs into the new one | Unchanged |
| Range failed while connected | The price stays live. The change shows "—" for ranges other than 1D, and 1D keeps the 24-hour change. | "Couldn't load this period" with Try again, after automatic retries. Other ranges stay selectable. | Unchanged |
| Range not cached while offline | The same | The chart's skeleton, holding still, with the capsule explaining why. The range loads and fades in on its own once the connection is back. | Unchanged |
| Detail failed, list cache present | From the cache, live | Loads on its own | The tiles stay. About shows "Couldn't load the details" with Try again inside its card, after automatic retries |
| Nothing cached, connection down | Skeletons, holding still, with the capsule | Skeleton | Skeleton |
| Everything failed while connected | A full-screen error with Try again, only when no cached list names the stock. Back still works. | | |
| Unknown id from a deep link | No message: the Stocks tab opens at its root instead | | |
| Reconnecting or offline | The capsule, and "Last updated 2:31 PM" in the context label | Unchanged, with the line gray | Unchanged |

The header's title never shows a placeholder. It stays empty until the stock's symbol is known, such as on a cold deep link with nothing cached, then shows the logo and the symbol together, as the skeleton fades into the screen. Opened from a row, the logo comes from the row's cache and shows on the first frame. The logo follows the Logo component's states in section 6: the empty circle while it loads, and the monogram after a failure and for a company with none. The title doesn't change while stale or scrubbing. The star waits for the stock the same way, from the list cache or the detail, so it can never watch an id that doesn't exist.

Deep links are the minimum handling that Expo Router's URLs need, not a feature of their own: a stock's URL opens its detail screen, and an unknown id opens the Stocks tab instead, with no error.

### Interactions

- **Range switch:** the selection haptic, and the chart morphs. The change and the context label update with it. Every range is prefetched once 1D loads, so switches feel instant.
- **Scrub:** press and hold starts it, and scrolling locks. The cursor follows the finger, a tick plays on crossing the range's high or low, and the header shows the scrubbed price, its change from the range start and its time. On release, the header returns to the live price. Ticks never move the chart, so the line holds still under the finger, and during a scrub they don't update the header.
- **Star:** the header item adds or removes the stock, with the toggle haptic: on iOS, the system's symbol swap; on Android, the star's spring.
- **Pull to refresh:** refetches the detail and the selected range, and reconnects at once if the stream is down. Scrubbing starts only on press-and-hold, so vertical drags still scroll and refresh.
- **Back:** native, with the edge swipe on iOS and the system back gesture on Android. Going back resets the range.
- **Offline:** starring works, and cached ranges still switch.

### Accessibility

- **The title** is one heading labeled with the symbol, such as "AAPL", and the logo is hidden. On iOS the heading is the navigation bar's own title control, whose title stays the symbol, so the title reads once at every text size.
- **The price block** is one element: "Apple Inc., Technology, $187.42, up $2.31, 1.25%, past 24 hours", so the name and sector are heard before the price.
- **The chart** is one adjustable element.
  - **Label:** "Price chart, past 24 hours".
  - **Value:** "Started at $185.11, now $187.42, up 1.25%. Low $184.90, high $188.02.", adding ", may be out of date" before the closing period while stale.
  - **Adjusting:** swiping up or down steps through 12 points, evenly spaced and including the high, the low and the latest point. Each step reads its time, price and change, such as "2:00 PM, $186.20, up 0.59%", adding ", high" or ", low" where it applies, and the header updates as if scrubbed, reading "2:00 PM: Apple Inc., Technology, $186.20, up 0.59%".
  - **Returning to live:** 3 seconds after the last adjustment, or at once when an adjustment reaches the latest point, the header shows the live price and the period again. React Native reports no event when accessibility focus leaves an element, so the time stands in for it.
  - **Other states:** while the chart dims or shows its skeleton, it's one element that reads "Loading". After an error it isn't adjustable: its message is text, and Try again is its own button.
- **Range segments** read as full words, such as "1 week" and "1 semana", never "1W".
- **The star** reads "Add Apple Inc. to Watchlist" or "Remove Apple Inc. from Watchlist".
- **Stat tiles** each read as one element, such as "24-hour low, $184.90".
- **Focus order:** back, title, star, price block, chart, selector, stat tiles, About.

### Largest text sizes

- The header's title grows as the system's title does. On iOS the symbol follows Headline from 17 points to 21 at XXL and holds there, as in Apple's own apps, and the logo grows in step from 24 points; at the accessibility sizes, a long press on the bar shows the symbol in the Large Content Viewer. On Android the symbol follows font scaling, and the logo grows with it up to the row's 1.3 times. A symbol is far shorter than the 15 characters Apple suggests for a title, so it never truncates.
- The identity line wraps rather than truncating the name.
- The price scales up to about 1.3 times its size and stays on one line.
- The context label sits beside the change while the longest label it can show fits there, every period, a scrubbed time and "Last updated", and on its own line otherwise. The line is decided once per language, text size and price width, so the label never moves between ranges or during a scrub.
- The stat tiles become one column when fixed samples, the longest label and the widest price and compact value the language can show, don't fit two to a row. The layout is decided once per language and text size, so it never changes with the stock.
- The chart keeps its height.
- The native selector is checked at the largest iOS size and at 200% on Android; six two-character labels are its best case.

### Spanish and right-to-left

- Tile labels sit **above** their values, because "Capitalización bursátil" is more than twice as long as "Market cap".
- Range labels come from the catalog. Spanish uses 1D, 1S, 1M, 3M, 1A and 5A, so the segments stay equal in width.
- About's description comes from the server in the app's language, so it reads in Spanish too, and its card grows with the longer text.
- The chart doesn't mirror. The native selector and header mirror on their own.
- The header's title is the logo and the symbol in every language. In right-to-left layouts the logo stays at the symbol's start, the iOS title stays centered, the Android title starts after the mirrored back arrow, and the back button and star swap ends.
- **In Arabic:**
  - the identity line reads from the right, "Apple Inc. · التكنولوجيا", with the English name kept whole;
  - the price starts at the right margin, with the identity and change lines, and reads left to right inside: "1,234.50 US$";
  - the change line reads from the right as ▲, the amount, then the percentage in its parentheses;
  - the market cap keeps Arabic order, "2.95 ترليون US$", reading from the right;
  - the chart keeps its frame, from the left screen edge to the 16-point margin at the right, so its latest point stays clear of the edge;
  - the range labels are Apple's Arabic abbreviations with Western digits, "1 ي", "1 أ", "1 ش", "3 ش", "1 س" and "5 س", and screen readers hear the full words with Arabic plural forms, such as "شهر واحد" and "3 أشهر";
  - About's description reads in Arabic, right to left from the right margin, with brand names in Latin script; a description the server sends in English, when it has no translation, stays a left-aligned paragraph.

### Acceptance criteria

- Opened from a row, the header shows the row's price on the first frame. With 1D selected, its percent equals the row's change.
- Opened from a row, the header's title shows the logo and the symbol on the first frame on both platforms, the logo from the row's cache with no monogram, and keeps showing them while the screen scrolls.
- On a cold deep link the title is empty until the stock is known, then the logo's slot and the symbol appear together. At every text size, the accessibility tree has one heading for the title, labeled with the symbol.
- Each range updates the change and its label. The chart stays still as prices tick: 1D gains a point every 5 minutes, and other ranges refresh once per step while shown.
- Once 1D has loaded and 2 seconds have passed at the default latency, switching to any range shows no dim and no skeleton.
- While scrubbing, the header shows the scrubbed price, its change and its time. On release, it shows the live price and the period again.
- With the mock server's history failure switched on for 1W, the header and stats still show, the chart offers Try again, and the other ranges keep working.
- With 1D selected, the chart's high and low labels equal the 24-hour high and low tiles, including after a live price extends either.
- A deep link to an unknown stock opens the Stocks tab, with no error.

## 4. Watchlist

**The question it answers:** "How are the stocks I follow doing?"

### Layout and prominence

The same chrome and rows as Stocks, with the most recently starred stock first. The rows start 8 points below the large-title row on iOS and at the app bar's edge on Android. The Watchlist has no Biggest moves card.

### States that differ from Stocks

| State | The user sees |
|---|---|
| Empty | The empty state on the first frame, with no skeleton and no fade, whatever the list's request is doing, because the watchlist loads from storage synchronously |
| First load with starred stocks | As many skeleton rows as there are starred stocks, capped at the screen height |
| A starred id missing from the list | That row is hidden, and the id stays in storage. The empty state shows whenever no rows are visible, even if ids remain in storage. A row the server stops listing while the Watchlist is in view goes at once, since the user didn't remove it. |
| Refreshing, reconnecting, offline | The same as Stocks |
| Removing | The row slides out, then its slot closes, as Interactions describes |
| The last row removed | The row slides out, then the card fades out while the empty state fades in, in its own place |

**The empty state** sits centered between the title and the tab bar, and on Android between the app bar's bottom edge and the navigation bar, at every text size: a 48-point star in the tertiary tone, "Nothing on your Watchlist yet", "Swipe a stock, or open it and tap the star, to add it here.", and a "Browse Stocks" button that switches tabs. On iOS the button uses the bordered prominent style rather than glass, because Apple keeps Liquid Glass out of the content layer. On Android it's a Material 3 filled button. At the largest text sizes the empty state scrolls, so "Browse Stocks" stays reachable above the capsule.

### Interactions

- **Swipe toward the trailing edge:** reveals "Remove". Releasing past the threshold removes the stock with the toggle haptic. Watching it again is one swipe away in Stocks, or one tap on the detail screen.
- **Removing,** by a swipe, the menu or a screen reader, changes the store at once, so every other screen shows the change, while the Watchlist keeps the row until it has gone ([`motion.md`, 4.11](motion.md#411-watchlist-rows-leaving)):
  - the row slides out toward the trailing edge, and the action's icon and label hold their place and fade;
  - then the row's slot closes, and the rows below and the card's bottom edge move up with it in the same frames, so nothing above moves and no background shows inside the card;
  - the leaving row keeps its look, still watched, and takes no touches;
  - the only row has nothing below it, so the card fades out while the empty state fades in;
  - at the end of a scrolled list, space opens below the card rather than the rows above moving down, even when the rows left no longer fill the screen, and closes as the user scrolls up; the header, Android's app bar included, stays as it was;
  - under reduced motion, the row and its slot go in one frame, with the rows below already in place.
- **Removed elsewhere,** from Stocks, the detail screen or a menu in Stocks: the Watchlist is already in its final state when it shows.
- **Star elsewhere:** the stock appears at the top.
- **Tap and press-in:** the same as Stocks.
- **Long-press:** the same menu as Stocks. "Remove from Watchlist" leaves the row at rest until the menu, its preview and its dimming have gone, then the row slides out as a committed swipe does.
- **Screen readers:** the row's action removes it, announces "Removed from Watchlist", and the row slides out from rest. Once it has gone and the announcement has been spoken, focus moves to the row that took its place, to the row above when the last row went, or to the empty state's title once it has faded in.
- **Pull to refresh:** the same as Stocks, and not offered while the list is empty.
- **Live prices:** already live when the tab opens, because starred stocks stay subscribed for the session.

### Spanish and Arabic

Spanish uses one short term, "Favoritos", in the tab, the menu items ("Añadir a Favoritos", "Quitar de Favoritos") and the empty state, because "Lista de seguimiento" doesn't fit a tab label.

Arabic uses "قائمة المراقبة", the term Apple's Arabic guides use for watchlists, in the tab, the menu items ("إضافة إلى قائمة المراقبة", "إزالة من قائمة المراقبة") and the empty state. It fits the Android tab label at 200%, and the swipe actions keep the menu's verbs, "إضافة" and "إزالة".

### Acceptance criteria

- Starring B and then A in Stocks shows A above B in the Watchlist.
- Swiping a row away in the Watchlist removes it, and the Stocks row then shows no watched star.
- Stars survive a force quit and show correctly on the first frame after relaunch.
- Starring with the server stopped works and is saved.
- Removing a row by any path shows no blank frame, overlap, jump or row returning, and nothing above it moves; under reduced motion it goes in one frame.

## 5. Cross-cutting flows

### 5.1 Starring

- **Local and instant.** Starring updates the watchlist store synchronously and saves it at once. It never waits for the network and works offline, so nothing can fail and need rolling back.
- **Three entry points:** a swipe on a row, the long-press menu, on a row or a Biggest moves tile, and the detail header's star, all with the toggle haptic. Screen readers get the same action on every row and tile.
- **Rows show state, not a control:** a watched stock shows a small filled star after its symbol; an unwatched one shows nothing.
- **Every instance reflects the change at once.** A swipe animates the star as the row settles. Choosing the same action from the row's menu animates its star after the menu closes. The detail header follows its platform's press behavior.
- **Labels:** "Add to Watchlist" and "Remove from Watchlist" in menus and accessibility actions.
- **Acceptance criteria:**
  - Starring from the iOS preview menu shows the star popping into the originating row as the preview clears.
  - Starring from the detail header and going back shows the watched star on the Stocks row and the stock at the top of the Watchlist.
  - Opening a stock from the Watchlist, unstarring it and going back shows the Watchlist without that row.
  - A component test mounts a Stocks row, a Watchlist row, the detail header and the long-press preview for the same id. After one tick, each shows the new price and its own change, the day's in the rows and the week's in the preview, in the same commit, and starring from one updates every star, the preview's included, in the same render.

### 5.2 Long-press menu

| | iOS | Android |
|---|---|---|
| Component | Native context menu through `Link.Menu`, with a `Link.Preview` | Expo UI `DropdownMenu`, one per screen, hanging from the long-pressed row's end edge, or a tile's start edge: below it, or above it when there's no room. The row or tile that opened the menu stays pressed while it's open; the same stock's row or tile elsewhere doesn't. |
| Trigger | Long-press, with the system's own feedback | Long-press, with the `menuOpen` haptic |
| Preview | About 370 × 256 points: the logo and the symbol with the watched star over the name, as the row shows them, the logo from the row's cache, the live price, the week's change with "Past week", and the week's line drawn as the row's sparkline is | None |
| Items | "Add to Watchlist" with `star`, or "Remove from Watchlist" with `star.slash`, not styled as destructive, since one swipe undoes it and red is reserved for performance. Tapping the preview opens the stock. | "Add to Watchlist" or "Remove from Watchlist", then "Open" |
| Loading | Press-in fetches the week. Until it arrives, a skeleton stands in for the change and the line, and "Past week" shows at once; then the skeleton fades into them. A cached week shows at once. | None |
| Offline | The preview shows a cached week marked stale, with the clock after its price. With nothing cached and the capsule already showing a problem, or after the last request for the week failed, it shows only its header. A request that fails while it's open keeps its size, with "—" for the change. | The menu works as usual |

A Biggest moves tile offers the same menu as its stock's row. iOS menus stay short because the preview itself opens the stock, as Apple's context menu guidance describes. Android has no preview, so it keeps "Open".

**The preview shows the week, not the day,** because the row under it already shows the day's sparkline. Its change compares the live price with the week's first point, so the number and the line always agree, and the line's end follows the price as a sparkline's does. Opening the stock from it shows 1D, as every opening does. Its size is set when it opens, since iOS reads it once, so loading and failing never resize it.

### 5.3 Connection and stale prices

The status capsule is rendered once at app level and floats above the tab bar on every screen, including the detail screen.

- **iOS:** a Liquid Glass capsule through `expo-glass-effect`, sitting next to the tab bar without overlapping it.
- **Android:** a Material 3 snackbar, 8 dp above the navigation bar, full width with 16 dp margins, in the inverse surface color with the snackbar's small corners and a shadow.

| Status | Shown when | The capsule shows |
|---|---|---|
| Connecting | At launch, when the stream hasn't connected within 3 seconds | "Connecting…" with a pulsing gray dot |
| Reconnecting | The stream has been down or silent for 3 seconds after being live | "Reconnecting…" with a pulsing gray dot |
| Offline | The stream is down past the grace period, and the device reports no network | "You're offline" with a Wi-Fi-slash glyph |
| Can't reach the market | The stream has been down for about 10 seconds while the device has a network | "Can't reach the market" with the same glyph |
| Back to live | The stream connects again after the capsule showed a problem | "Live" with a solid accent dot for a moment; then the capsule leaves |
| Refresh failed | A pull to refresh failed while the stream was live and data stays on screen | "Couldn't refresh" with a static gray dot, for a few seconds |

The stream counts as connected once it sends the latest prices the app asked for, or, when the app needs no prices, as on an empty Watchlist, its first heartbeat. A problem that was showing when the app left stays until the stream is connected again.

- **No buttons.** The stream keeps reconnecting with backoff, and pull to refresh reconnects at once for anyone who wants to try.
- **Problem states come from the stream.** The network status only picks the wording once the stream has been down for the grace period: "You're offline" when the device reports no network, otherwise "Connecting…" or "Reconnecting…", then "Can't reach the market". A device that reports no network while prices still arrive shows nothing, as can happen with a local server.
- **The grace period:** drops and returns from the background that recover within 3 seconds show nothing. Ticks arrive several times a second, so 3 seconds of silence is clearly abnormal: short enough that a stale price never passes for live for long, and long enough to hide quick reconnects.
- **No red or green:** "Live" isn't green and "Reconnecting…" isn't red, because both colors stay reserved for performance, a red alarm would overstate a problem that fixes itself, and red and green are the pair color-blind users confuse most. The mark carries the state instead: a dot, a glyph or the accent. On the Android snackbar the marks use `on-inverse-secondary` and `inverse-accent`, so they reach 3:1 on its dark surface.
- **Nothing moves:** rows and headers stay in place, and the list's bottom padding grows by the capsule's height while it shows.
- **Stale means "this is the last price we received, and it may have moved since."** While the capsule shows a problem, every price is marked stale:
  - rows switch the price, change and sparkline to the tertiary tone and add a clock glyph at the price's start, so the mark doesn't rely on color;
  - the long-press preview does the same, with the clock after its price, which is aligned to the start;
  - the Biggest moves tiles switch their change and sparkline to the tertiary tone, with the clock in a slot always kept at the end of their label, and their leaders hold;
  - the detail screen switches the price and change to the tertiary tone and shows "Last updated 2:31 PM", and the chart's line turns gray;
  - screen readers add "may be out of date".
  - The marks clear when the capsule shows "Live".
- **Skeletons** shimmer while a request is in flight and the capsule shows no problem, and hold still once it shows one.
- **Logos** that fail keep the monogram, with no stale mark, since a logo doesn't age. A failed logo loads again when prices are live again and on pull to refresh, as failed data refetches; a logo the server doesn't have, answering 404, isn't requested again in the session. Failures are expected events and log at `info`.
- **Returning from the background:** prices keep their last values until the snapshot, then update without a roll. After more than 5 minutes away, the open chart and every sparkline refetch with no skeleton, and each new line replaces the old one in one cross-fade over `duration.standard`. The chart holds its earlier line until then; a sparkline, whose points are 20 minutes apart, joins its last point to the live price.
- **Announcements** follow what the capsule shows: "You're offline. Prices may be out of date." or "Can't reach the market. Prices may be out of date." at most once each in an outage; after either, "Prices are live again" on recovery, or "Prices are live" when the stream hadn't been live since launch. "Couldn't refresh" is announced each time a pull to refresh fails while the stream is live. A state that arrives while a full-screen state hides the capsule is announced when the capsule appears. "Connecting…" and "Reconnecting…" are never announced.

**Acceptance criteria:**

- Stopping the server shows the capsule and the stale marks within about 3 seconds.
- Restarting it shows "Live", clears the marks and resumes live prices, with no user action.
- With the server stopped for about 15 seconds, the capsule shows "Can't reach the market".
- With airplane mode on in the Android emulator, the capsule shows "You're offline". On iOS it needs a physical phone, because the simulator still reaches the Mac's network, so it's on the phone list in [`motion.md`, section 6.2](motion.md#62-what-a-pass-on-phones-adds).
- Leaving the app in the background for 30 seconds and returning shows no capsule.
- After 5 minutes in the background, returning shows no capsule, prices update within about 3 seconds, and the 1D chart shows no straight-line gap.
- No connection state shows a button.
- With the server's logo failure on, `FAIL=logos`, the rows, the preview and the detail bar keep their monograms and nothing logs above `info`; after a reset, a pull to refresh brings the logos.

### 5.4 Cold launch

1. The splash screen shows the mark's line, about 100 points or dp wide, on the theme's `bg`: in the accent in light, and in the dark accent in dark, where the light one would reach only 3.3:1. It cross-fades into the first frame over `duration.standard`, without waiting for the network. On Android, the window behind the first render takes the same `bg`, so no gray shows between the splash screen and Stocks.
2. Stocks shows skeleton rows. Stars and an empty Watchlist are already known from storage.
3. The list arrives, and the Biggest moves card and the rows cross-fade in with the list's prices.
4. The stream's snapshot updates prices, and ticks keep them live from then on.

- **The server is unreachable:** the skeleton rows stay. After the grace period the capsule shows "Connecting…", then "Can't reach the market", and the skeletons hold still. The list loads on its own once the server answers.
- **The stream fails but the list loads:** rows show, and the capsule follows after the grace period.
- **A slow server:** skeletons stay, shimmering, while the request is in flight. If it fails because the server can't be reached, they stay and the capsule explains why; if the server answers with an error, the full-screen error with Try again appears.
- **A deep link on a cold start:** the detail screen opens on top of Stocks, so back leads to Stocks. If the stock doesn't exist, the app checks the id against the cached list and opens Stocks directly; with nothing cached, the detail screen shows its skeleton until the server answers, then Stocks replaces it.

**Acceptance criterion:** with the server delayed by 5 seconds, the Stocks skeletons appear at once and the splash screen doesn't wait.

### 5.5 Route error recovery

- When a component fails while rendering, the route's content becomes "Something went wrong" with Try again, which renders the route again. The header, back and tabs keep working, and the failure goes to the app's logger.
- Data errors name what failed. The route error covers render failures only.
- **Acceptance criterion:** a development-only trigger in the chart shows the recovery view. Back returns to a working Stocks screen, and Try again restores the detail screen.

## 6. Components

| Component | Anatomy and variants | Sizes and targets | Built with |
|---|---|---|---|
| Stock row | Logo (36), symbol with the watched star over the name, the 1D sparkline, then the price over the change. Variants: live, stale, swiping, skeleton, largest text. | At least 64 points tall on iOS and 72 dp on Android, growing with text | React Native in Legend List, with a Gesture Handler swipe |
| Biggest moves card | The tonal frame, `tonal-frame` with `radius-frame` corners and 8 pt of padding, under a header with "Biggest moves" in `card-title` and `on-tonal-frame` and "Past 24 hours" in `caption`, the period dropping to its own line when they don't fit. Two tiles on `surface` with `radius-frame-tile` corners: the label in `caption`, with the stale clock's slot at its end; then the 24-point logo or monogram, 6 pt, the symbol in `row-symbol` over the change in `change-row`, and the row's own sparkline 4 pt after the text. In one column, at the largest text sizes, a tile spans the card as a row does, so its sparkline grows with the text, as its logo and type do: 60 by 31 points at 1.3 times. No watched star. Variants: live, a leader changing, no rises or no falls ("No rises" in `row-name`, at the same height, not a button), stale, loading (real header and labels, blocks for the stocks), compact and stacked. | Tiles 10 pt in from their sides and 8 pt apart. Two side by side with sparklines on a 402-point iPhone; without sparklines on narrower windows; one column at the largest text sizes, decided from the rows' measures. 12 pt above the list card | React Native, with the row's `Sparkline`, `ChangeLabel` and `RowA11y`'s tile variant |
| Logo | The company's square image clipped to a circle, with a one-pixel `logo-ring` inside, so a white or a dark icon keeps its edge on any surface. Icons show as served in both themes. While the logo loads, the circle is filled with `skeleton`, the placeholder's own color, and the logo dissolves in over it (`motion.md` 4.12), so a logo that arrives after the list's fade never shows a letter first. The monogram, the symbol's first letter on one of four `monogram` circles chosen from the stock's id, is the fallback: it shows after a failure and for a company with none. Hidden from screen readers, since the name or symbol beside it reads. Variants: loaded, loading, failed, none. | 36 in rows and the preview, 24 in the detail bar, growing with the text up to the row's 1.3 times | `expo-image` in `ui/logo`, cached in memory and on disk and keyed by the stock's id for recycling. On Android the image is laid out at the row's size and scaled down, so every size reuses the row's decoded image. |
| Change label | Colored text with a sign and an arrow. Up, down, neutral ("0.00%" in the secondary tone, no arrow), stale (tertiary tone, keeping its sign and arrow). Tabular figures, at least 4.5:1 on the row. | A minimum width measured per locale, aligned to the end | React Native with Unistyles variants |
| Sparkline | The last 24 hours as a smooth 1.6-point line, with the same monotone curve as the chart, in the tone of the day's change, with no fill or axes. Its end follows the live price, and it keeps one point every 5 minutes, so its shape changes slowly while its end stays current. | About 46 × 24 points. On rows at least 380 points wide, 24 points separate it from the price column, so the price never feels crowded. On narrower rows it moves to 12 points from the price, and the price column takes only the width its prices need, so the sparkline sits against the price and the name gets the freed space; the name keeps at least about 8 characters; below that the sparkline hides, and then the name truncates. | Skia, one small path per visible row |
| Swipe action | Revealed from the leading edge: the accent fills the whole row out to the card's edge, and the card's corner radius clips it. The icon sits above its label, centered in the revealed area, and each shows only once it fits, so a narrow strip shows only the accent. The swipe is capped at the action's width, about 88 points, with resistance beyond it; the icon grows as the action opens and reaches its full size when it's fully shown: a star with "Watch", or a slashed star with "Unwatch" and, in the Watchlist, "Remove". Its label uses `action-label`, 13/18 at 600, in up to two lines within the 88-point action. Rows are full-bleed inside their card, and separators are inset and move with the row, so no line crosses the action. | The full row height | Gesture Handler and Reanimated |
| Watched star | A small filled star in the accent after the symbol; absent when the stock isn't watched, and never in a Biggest moves tile, which shows the move, not the watch state | 14 points, scaling with the text; not a touch target | `expo-symbols` on iOS, the embedded font on Android |
| Header star | Off: an outline in `text-primary`. On: filled in the accent. The shape carries the state, not only the color. Both share the same outer edge, so the star doesn't change size when it fills: SF Symbols' `star` and `star.fill` are drawn to match, and any custom star gives its filled version the same stroke as the outline. | A 44-point or 48 dp target | iOS: `Stack.Toolbar.Button` with SF Symbols. Android: React Native with Reanimated, hosted through `Stack.Toolbar.View` |
| App bar, Android | Material 3's large flexible app bar on Stocks and the Watchlist: the title in Display Small at weight 500, 16 dp from the start, its baseline about 21 dp above the bar's bottom edge, where Material's layout places it; collapsed, the title in Title Large at weight 500. Every color is set: `bg` expanded, blending to `app-bar-scrolled` with Compose's curve as it collapses, and the title in `text-primary`. The title is one heading for TalkBack at every collapse, and mirrors in right-to-left layouts. The detail screen keeps the small top app bar, its title at weight 500. | 120 dp expanded under the status bar, growing with the title; 64 dp collapsed. A tap on it does nothing, and a drag on it scrolls the list. | Compose's `LargeFlexibleTopAppBar` through the local `large-app-bar` module, following the list's native scroll view on the UI thread |
| Bar title | The logo (24), 8 points, then the symbol in `nav-title`. iOS: the navigation item's title view, centered between the glass back button and the star, while the item's title stays the symbol for the back button's menu and the Large Content Viewer. Android: after the back arrow, where the native title starts, with the native title left empty. Empty until the stock is known. One heading for screen readers, labeled with the symbol. | iOS: the symbol from 17 to 21 points with the text size, holding at XXL, and the logo in step. Android: following font scaling, the logo up to 1.3 times. | React Native through Expo Router's `headerTitle` |
| Stat tile | A label above a value, on a grouped-card surface | Two per row, one per row at the largest text sizes | React Native |
| Range selector | Six text segments, never disabled. iOS: a capsule track with a capsule thumb. iOS keeps the system's 32-point height, below the 44-point target, because its next native size, 49 points, looks too large. Android: Material 3's connected button group. The selected button morphs into a full pill in the accent, and the others keep the group's rounded outer ends and 8 dp inner corners, 2 dp apart, with no checkmark. Plan 003 settled it after trying `SegmentedButton`, whose checkmark suits filters rather than a choice of range. | Full width | `ui/native`: SwiftUI's segmented picker through Expo UI on iOS; on Android, Material's `ToggleButton`s with `ButtonGroupDefaults`' connected shapes, from a local Expo module hosted in Expo UI's `Host`, because Expo UI 58 doesn't expose them |
| Chart card | A smooth line drawn with monotone cubic interpolation, so it never overshoots the real high or low, a soft gradient, a dotted reference line, high and low labels set above the high and below the low and kept 16 points inside the edges. No live dot: the chart is still, and the header carries the live price. While scrubbing: the line dims to 30% after the cursor, with no fill there; a 1-point cursor in `text-tertiary`, fading toward the baseline, with a haloed dot; the high and low labels fade out; and a time chip, a capsule on `surface-elevated` with a hairline `separator` border and its text in `chart-label`, centered on the cursor and clamped 8 points inside the chart. Variants: loading, dimmed, skeleton (the skeleton line, which the screen's shimmer sweeps while the range loads, as it sweeps the blocks), inline error while connected (the still skeleton line with a glyph, the message and a bordered Try again), stale, scrubbing. | A 240-point plot, the line's travel from the high to the low, with a band above and below for the labels and the chip, each the chip's height: 284 points in all at the default text size, growing at most 8 points as chart text follows the system's size up to 1.3 times. The line and fill run in from the left screen edge, and they and the reference line end at the 16-point screen margin on the right, where the header, the range selector and the tiles end, so the latest point never runs into the edge. | Victory Native and Skia, with the labels and the chip as React Native text over the canvas |
| Status capsule | A mark and one line of text, up to two lines in Spanish: a pulsing gray dot (connecting, reconnecting), a Wi-Fi-slash glyph (offline, can't reach the market), a solid accent dot (live) or a static gray dot (refresh failed). Never red or green. | About 40 points tall on iOS; at least 48 dp on Android | React Native, with `expo-glass-effect` on iOS |
| Stale mark | Price, change and sparkline in the tertiary tone, with a clock glyph beside the price on its free side, so the price never moves: at the start of the row's end-aligned price, and after the preview's start-aligned price, 8 points from it. The clock is 0.8 of the price's size. | Inherits the row's; 32 points beside the preview's 40-point price | A variant of the row, the change label and the preview; a Biggest moves tile keeps its clock at the end of its label |
| Skeletons | The same shapes as the final layout, with one shared shimmer per screen while something is loading. They hold still while the connection is down, since nothing is loading, and under reduced motion. One "Loading" element for screen readers, not one per bar. The Biggest moves card's placeholder keeps its real header and labels, hidden from screen readers. | Match the content | React Native |
| Empty and error states | A symbol, a title, a body and at most one action, centered, with a fixed rhythm: 16 points from the symbol to the title, 8 to the body and 24 to the action. Titles and bodies wrap in balanced lines. Full-screen with no data, inline in the chart, and the route error. One that shows on a screen's first frame, such as the empty Watchlist at launch, shows with no fade; one that replaces content fades in. | The action at 44 points or 48 dp. At the largest text sizes the full-screen state scrolls, so its action stays reachable. | React Native layout with an Expo UI `Button` |
| Long-press preview | On `surface-elevated`: the row's own header, the logo (36) and the symbol in `row-symbol` with the watched star over the name in `row-name`, as in the Stock row; the live price in `price-display`, shrinking to fit; the week's change in `change-detail` with "Past week" after it in `context-label`; then the week's line, the sparkline's monotone curve stroked at 2 points with round caps in the week's tone, with no fill, axes or dot, time running left to right in every layout. Variants: loading (a block over the change and a skeleton line in `skeleton-elevated`, both shimmering), stale (the stale tone, and the clock after the price in a slot the price always leaves free), header only, and failed ("—"). One element for screen readers. | `min(370, window width − 32)` × 256 points at the default text size: 16 on every side, 12 below the header, 4 above the change and 12 above the line, which is 96 tall at every text size, about 3.5:1, near the app's other charts. Its text and monogram scale up to the row's cap, and it grows taller, to 291 points, rather than shrinking the line. The header alone is 124 points. | React Native and Skia inside `Link.Preview` |

### Icons

SF Symbols on iOS, through `expo-symbols`, and Material Symbols on Android, drawn from the embedded fonts so a glyph shows on the first frame (plan 006, Decision 15).

| Meaning | iOS | Android |
|---|---|---|
| Stocks tab | `chart.line.uptrend.xyaxis` | `show_chart` |
| Watchlist tab, watched star | `star`, `star.fill` | `star` |
| Watch action | `star.fill` | `star`, outlined |
| Unwatch and remove actions | `star.slash` | `star`, filled |
| Menu items: add, remove | `star`, `star.slash` | `star` outlined, `star` filled, as vector drawables |
| Empty Watchlist | `star` | `star`, outlined |
| Stale price | `clock` | `schedule` |
| Offline, can't reach the market | `wifi.slash` | `wifi_off` |
| Couldn't load a range | `exclamationmark.circle` | `error` |
| Open, in the Android menu | None | `north_east`, or `north_west` in right-to-left layouts, as a vector drawable |
| Error while connected, route error | `exclamationmark.triangle` | `warning` |
| No stocks to show | `chart.line.uptrend.xyaxis` | `show_chart` |

In Arabic, Stocks is the rightmost tab and its chart glyph still rises up-right, matching the price chart's time axis. The Android row menu's Open arrow points up-left. Back arrows follow the navigation direction too. The mark and stars keep their orientation.

On Android, the app draws Material Symbols as text from the outlined and filled fonts, embedded at build time, so a glyph shows on the first frame. Filled glyphs, such as the watched star, the header star when on and the unwatch action, use the filled font. Where the toolbar or a Compose menu needs an image rather than a symbol, such as the header star's fallback and the menu's "Open" icon, it uses a vector drawable.

## 7. Content direction

These are directions, not final strings; each feature's catalog holds the final English, Spanish and Arabic text. Arabic follows the glossary in [plan 011](../../plans/011-arabic-rtl.md#strings), in Modern Standard Arabic.

| Element | Direction |
|---|---|
| Tabs | "Stocks" / "Watchlist"; in Spanish "Acciones" / "Favoritos" |
| Biggest moves card | "Biggest moves" with "Past 24 hours"; "Biggest rise" / "Biggest fall"; "No rises" / "No falls"; in Spanish "Mayores movimientos", "Últimas 24 horas", "Mayor subida" / "Mayor caída" and "Sin subidas" / "Sin caídas". Spoken: "Biggest moves, past 24 hours"; a tile "Biggest rise, Tesla Inc., TSLA", "up 3.15% over 24 hours" |
| Empty Watchlist | "Nothing on your Watchlist yet" / "Swipe a stock, or open it and tap the star, to add it here." / "Browse Stocks"; in Spanish "Aún no hay nada en Favoritos" / "Desliza una acción, o ábrela y toca la estrella, para añadirla aquí." / "Explorar acciones" |
| Long-press preview | "Past week" after the week's change; in Spanish "Última semana". Spoken as one element: "Apple Inc., AAPL", then "$187.42, up 3.10% over the past week"; in Spanish "187,42 US$, sube un 3,10 % en la última semana". |
| Android menu | "Add to Watchlist" or "Remove from Watchlist", then "Open"; in Spanish "Añadir a Favoritos", "Quitar de Favoritos" and "Abrir" |
| Swipe actions | "Watch" / "Unwatch" in Stocks, "Remove" in the Watchlist; in Spanish "Añadir" / "Quitar", up to two lines within the 88-point action. Spanish keeps the verbs of its menu items, "Añadir a Favoritos" and "Quitar de Favoritos", and the slashed star shows that "Quitar" removes a favorite, not the stock. |
| Chart labels | "H $188.02" / "L $184.90"; in Spanish "Máx. 188,02 US$" / "Mín. 184,90 US$", kept 16 points inside the chart's edges |
| Capsule | "Connecting…" / "Reconnecting…" / "You're offline" / "Can't reach the market" / "Live" / "Couldn't refresh"; in Spanish "Conectando…", "Reconectando…" and "En vivo", which reads naturally in every region |
| Announcements | "You're offline. Prices may be out of date." / "Can't reach the market. Prices may be out of date." / "Prices are live again" / "Prices are live" / "Couldn't refresh" |
| Error while connected | "Couldn't load the market" / "Something went wrong on our side." / "Try again" |
| Detail error while connected | "Couldn't load this stock" / "Something went wrong on our side." / "Try again" |
| Stats error | "Couldn't load the details" / "Try again" |
| Empty market | "No stocks to show" / "Pull down to check again." |
| Range error | "Couldn't load this period" / "Try again". Every retry uses "Try again", and "Reintentar" in Spanish. |
| Route error | "Something went wrong" / "Try again"; in Spanish "Algo salió mal" / "Reintentar". It appears only when a screen fails while rendering, so it stays generic. |

All of them are short, so they leave room for Spanish, which often runs longer. The capsule and the row's change are the first to check in Spanish.

## Sources

- **Apple Human Interface Guidelines:** [Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls), [Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus), [Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars), [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars), [Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- **Android and Material 3:** [Segmented button](https://developer.android.com/develop/ui/compose/components/segmented-button), [Button groups](https://developer.android.com/develop/ui/compose/components/button-group), [App bars](https://developer.android.com/develop/ui/compose/components/app-bars), [Snackbar](https://developer.android.com/develop/ui/compose/components/snackbar), [Pull to refresh](https://developer.android.com/develop/ui/compose/components/pull-to-refresh), [Edge-to-edge](https://developer.android.com/develop/ui/views/layout/edge-to-edge), [Gesture navigation](https://developer.android.com/develop/ui/views/touch-and-input/gestures/gesturenav), [Non-linear font scaling](https://developer.android.com/about/versions/14/features#non-linear-font-scaling)
- **Expo SDK 58:** [Stack and toolbar](https://docs.expo.dev/versions/v58.0.0/sdk/router/stack.md), [Native tabs](https://docs.expo.dev/versions/v58.0.0/sdk/router/native-tabs.md), [Link preview](https://docs.expo.dev/router/reference/link-preview/), [SwiftUI Picker](https://docs.expo.dev/versions/v58.0.0/sdk/ui/swift-ui/picker/), [Compose SegmentedButton](https://docs.expo.dev/versions/v58.0.0/sdk/ui/jetpack-compose/segmentedbutton/), [Compose DropdownMenu](https://docs.expo.dev/versions/v58.0.0/sdk/ui/jetpack-compose/dropdownmenu/), [Glass effect](https://docs.expo.dev/versions/v58.0.0/sdk/glass-effect/)
- **Legend List v3:** [llms-full.txt](https://www.legendapp.com/open-source/list/v3/llms-full.txt)
