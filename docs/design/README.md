# Design spec

The design spec for Markets: what each screen shows and how it behaves, how it moves, and the tokens and visuals behind it. [Plan 002](../../plans/002-design-spec.md) records the decisions behind it, feature plans build against it, and refinements made during the build follow [plan 000, section 4.2](../../plans/000-approach.md#42-from-spec-to-code).

<p>
  <img src="exports/mockups/stocks-ios-light.png" alt="Stocks on iOS, light" width="200">
  <img src="exports/mockups/stock-detail-ios-light.png" alt="Stock detail on iOS, light" width="200">
  <img src="exports/mockups/stocks-android-dark.png" alt="Stocks on Android, dark" width="205">
  <img src="exports/mockups/stock-detail-android-dark.png" alt="Stock detail on Android, dark" width="205">
</p>

## Contents

| Path | What it holds |
|---|---|
| [`ux-foundations.md`](ux-foundations.md) | Every screen and flow: the question it answers, prominence, states, interactions, accessibility, text robustness and acceptance criteria; then the components, icons and copy |
| [`motion.md`](motion.md) | Motion and haptics: tokens per platform, the feedback map, every moment with its fallback and acceptance criteria, reduced motion, and the checklist for tuning on device |
| [`tokens.md`](tokens.md) | Color, type, spacing, radius and shadow tokens with contrast ratios, generated from [`tokens.json`](tokens.json), which is exported from the design system and is the machine-readable source for plan 003's themes |
| [`exports/`](exports/) | PNGs of the mockups, every design system card in light and dark, and the brand pages |
| [`mark/`](mark/) | The app mark as SVG: the icon in light, the dark icon on cobalt night's background, and the glyph for the splash screen |

## Artifacts

The visual sources are two Claude artifacts. The Markdown specs and the PNG exports cover everything they show, so the repository works without them.

| Artifact | What it holds |
|---|---|
| [Markets design system](https://claude.ai/artifact/3eXEM19eUHrM6nH2j19EyU) | The brand book, tokens, component previews in light and dark, live motion demos with a reduced-motion switch, the mark, and the sample company logos the previews show |
| [Markets mockups](https://claude.ai/artifact/S6AxbqfBrABGNyQCetfz1i) | Four artboards at device size: Stocks and Stock detail on iOS in light, and on Android in dark, each with a dark switch for the other theme. The AAPL row leads to the detail screen in Play mode. |

The four mockups show the screens' structure on each platform. The states, the long-press menus, the status capsule and the empty Watchlist are shown on the design system's component cards. On Android, the range selector is Material 3's connected button group, which plan 003 settled, and the mockup shows it.

[Plan 009](../../plans/009-brand-platform-polish.md) updated both artifacts and the exports in place, as [plan 000, section 4.2](../../plans/000-approach.md#42-from-spec-to-code) allows until the design is delivered: cobalt day and night, company logos, the Biggest moves card, the iOS headers with their 54-point bar row, Android's large flexible app bar, the logo in the detail bar, the still chart, and no list caption or detail footnote. [Plan 011](../../plans/011-arabic-rtl.md) added Arabic (ar-AE) the same way: a right-to-left example on every design system card that shows text or numbers, Arabic in the brand book's voice, and the exports of those cards. [Record 0015](../decisions/0015-localized-descriptions.md) updated the stat tiles card the same way, with About in Spanish and in Arabic, now that the server sends each description in the app's language.

## Brand

**Markets** is the app's name in every language, and its first tab is Stocks.

![The Stocks list in light and the stock detail screen in dark](exports/brand/overview.png)

**Principles:**

- **One brand, native chrome.** Navigation and controls are native; the brand lives in color, numbers, rows and the chart.
- **Color means performance.** Green and red are only for gains and losses, always with a sign and an arrow.
- **Calm list, expressive detail.** Lists update in place, and the detail screen carries the motion.
- **Honest about the connection.** One capsule explains an outage, and content waits in skeletons.

**The look, cobalt day and night:** neutrals tinted toward one cobalt accent, a deep navy night, and the system numerals. It began as cool ink, chosen over a warm violet look and a dark-first orchid look because a restrained palette reads as calm and dependable for an app about money, leaves green and red as the only colors that change, sits naturally next to iOS and Material controls, and holds up in both themes. Plan 009 tinted the neutrals and deepened the night, so the brand shows beyond the tab bar while green and red stay the only colors that change; the detail chart is the one chart drawn in cobalt.

![Three looks compared, the first one chosen](exports/brand/looks.png)

**The layout, rich rows:** a 1D sparkline in every row, and a detail screen that leads with its chart. It was chosen over grouped rows, a card grid and a dense ledger because each row shows the shape of the day while staying a fast, one-line list, and the chart is the reason to open a stock.

![Four layouts compared, the second one chosen](exports/brand/layouts.png)

**Refinements after the choice:** rows dropped their star button, and watching moved to a swipe; lists stopped flashing on ticks; and connection problems moved into one quiet capsule. Plan 002's decisions record each one. Plan 009 then gave the brand more presence: a Biggest moves card leads Stocks, with the day's biggest rise and fall in a light cobalt frame; every company shows its own logo, the monogram kept as the fallback; the detail screen names the stock with its logo and symbol in the bar; Android gained Material 3's large flexible app bar; and the list caption and the detail footnote went, since a 24-hour change is expected in a market list.

**Voice:** Markets sounds like a calm, precise instrument. It says what happened in a few plain words, with no error codes, blame, exclamation marks or hype around gains and losses. It asks only for what the app can't do itself, so connection messages never ask the user to retry. Numbers stay exact, follow the user's locale and stay in US dollars. Spanish speaks the same way, with the informal "tú", and calls the watchlist "Favoritos". Arabic speaks in Modern Standard Arabic, calls the watchlist "قائمة المراقبة" and writes Western digits.

## Exports

- The [Markets showcase](exports/videos/markets-showcase.mp4) introduces the app. The [platform demos](exports/videos/) show the full walkthrough on iOS and Android in English and Arabic.
- **Mockups:** [`exports/mockups/`](exports/mockups/), at twice the device size.
- **Tokens:** [`exports/brand/tokens.png`](exports/brand/tokens.png) shows every color in both themes, the type scale, spacing and radii.
- **Banner:** the README's banner in light and dark, [still](exports/brand/banner-light.png) and [animated](exports/brand/banner-light-animated.png), built from the design system's components and tokens. Its rows update in place, as the app's rows do, and its detail header rolls its digits, as the app's header does. The still versions serve viewers who prefer reduced motion.
- **Component cards,** each in light and dark, in [`exports/components/`](exports/components/):

| Card | What it shows |
|---|---|
| `cover` | The mark and three rows |
| `stock-row` | Live, watched, neutral, swiping, stale, the logo loading and failed, loading, the largest text size, Spanish, and Arabic right to left with its swipe |
| `logo` | Logos as served with their ring, the three sizes, loading, the monogram fallback and right to left |
| `biggest-moves` | The Biggest moves card live, stale, loading, without sparklines on narrower windows, in one column at the largest text in Spanish, and Arabic right to left |
| `long-press` | The iOS context menu with the week's preview, loaded and loading, the Android menu anchored to the row, and the preview in Arabic |
| `chart` | 1D, still with no live dot and ending at the screen margin ([`motion.md`, section 4.7](motion.md#47-the-chart-stays-still)), scrubbing, a range loading, the skeleton line shimmering, failed while connected, connection down, stale, and Arabic labels and time chip on the unmirrored chart |
| `price-header` | The identity line, the context label's three states (the period, scrubbing and stale), and Arabic |
| `bar-title` | The detail screen's title on iOS and Android: the logo and the symbol, loading, the monogram, a cold link's empty title, the largest text on iOS, and both bars mirrored in Arabic |
| `range-selector` | The iOS segmented control, Android's connected button group, and the Spanish and Arabic labels |
| `stat-tiles` | The stat tiles and About, in English, Spanish and Arabic |
| `header-star` | The detail header's star, off and on |
| `status-capsule` | The capsule above the tab bar on iOS, the snackbar on Android, every state, Spanish, and Arabic right to left |
| `skeleton` | Skeletons for the list with the Biggest moves card's placeholder, and for the detail screen from a deep link, with the chart line's shimmer |
| `empty-states` | The empty Watchlist, the error while connected and the route error, with Spanish and Arabic |
| `motion` | The motion demos' starting frames, including a logo arriving and a new leader in the Biggest moves card; the live demos are in the design system |

## Hand-offs

Plan 002's [hand-offs](../../plans/002-design-spec.md#hand-offs-to-later-plans) list what each later plan takes from this spec, including the checks for plan 003's spike. [Plan 003, Decision 1](../../plans/003-foundation.md#1-each-check-runs-where-its-answer-is-used) keeps the checks the foundation rests on and moves the list and chart checks to the start of plans 006 to 008.

Plan 000 is accepted too, and plan 002's Decisions 2, 9, 10 and 11 say which of its points the spec replaces: the connection banner, the row tint, the row star, the tab's name and the change pill.

Some decision records were written before this spec. Accepted records aren't rewritten: the plan that validates a record adds its result, and a changed decision gets a new record. Until then, the spec takes precedence on these points:

| Record or card | What it says | What the spec decided |
|---|---|---|
| [0001 Lists](../decisions/0001-lists.md) | Plan 003's spike checks fast scrolling "with live price tints" | Rows have no tint (plan 002, Decision 9), so plan 006 measures fast scrolling with live prices and one sparkline per row, as its first task, and adds the result to the record |
| [0002 Live data](../decisions/0002-live-data.md) | Describes a "Reconnecting…" and "Offline" banner fed by the connection status | One status capsule above the tab bar (Decision 2), with the states in [`ux-foundations.md`, section 5.3](ux-foundations.md#53-connection-and-stale-prices) |
| [0004 Charts](../decisions/0004-charts.md) | Victory Native morphs between ranges, with a custom element on its points if a check fails | The range morph uses that fallback from the start, a small hook on Victory's points, because Victory's `animate` prop can't morph as specified ([`motion.md`, section 4.4](motion.md#44-range-switch-and-morph)) |
| [0004 Charts](../decisions/0004-charts.md) | Its context and check 4 describe live ticks extending the 1D chart, and check 5 a pulsing dot | The chart is still: ticks move the header, 1D gains the tail's 5-minute points, and other ranges refetch once per step, with no live dot ([`motion.md`, section 4.7](motion.md#47-the-chart-stays-still)) |
| [0005 Styling](../decisions/0005-styling.md) | Tone variants for the change pill and the price tint, and Reanimated helpers that animate colors for the tint | The change is colored text and rows have no tint, so the tone variants serve the change text, and the color-animation helpers aren't needed |
| [0006 Localization](../decisions/0006-localization.md) | FormatJS's `PluralRules` polyfill loads with its built-in detection, only where Hermes lacks support | Number formatting uses FormatJS's `NumberFormat` polyfill on both platforms, because Hermes on iOS has no `formatToParts`, compact notation or sign display; [record 0009](../decisions/0009-number-formatting.md) records it, and 0006's header links it |
| [0008 Testing](../decisions/0008-testing.md) | Expo SDK 58 bundles jest-expo 58.0.15 | SDK 58.1.0 bundles jest-expo ~58.0.16, and plan 003 installed 58.0.16 |
| [0010 Market API](../decisions/0010-market-api.md) | Lists among the app's needs that every chart ends at the live price | Every chart is still: ticks move the header, 1D gains the tail's 5-minute points, and other ranges refetch once per step ([`motion.md`, section 4.7](motion.md#47-the-chart-stays-still)). The API is unchanged |
