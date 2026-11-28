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
| [`mark/`](mark/) | The app mark as SVG: the icon in light and dark, and the glyph for the splash screen |

## Artifacts

The visual sources are two Claude artifacts. The Markdown specs and the PNG exports cover everything they show, so the repository works without them.

| Artifact | What it holds |
|---|---|
| [Markets design system](https://claude.ai/artifact/3eXEM19eUHrM6nH2j19EyU) | The brand book, tokens, component previews in light and dark, live motion demos with a reduced-motion switch, and the mark |
| [Markets mockups](https://claude.ai/artifact/S6AxbqfBrABGNyQCetfz1i) | Four artboards at device size: Stocks and Stock detail on iOS in light, and on Android in dark. The AAPL row leads to the detail screen in Play mode. |

The four mockups show the screens' structure on each platform. The states, the long-press menus, the status capsule and the empty Watchlist are shown on the design system's component cards. On Android, the range selector is Material 3's connected button group, which plan 003 settled, and the mockup shows it.

## Brand

**Markets** is the app's name in every language, and its first tab is Stocks.

![The Stocks list in light and the stock detail screen in dark](exports/brand/overview.png)

**Principles:**

- **One brand, native chrome.** Navigation and controls are native; the brand lives in color, numbers, rows and the chart.
- **Color means performance.** Green and red are only for gains and losses, always with a sign and an arrow.
- **Calm list, expressive detail.** Lists update in place, and the detail screen carries the motion.
- **Honest about the connection.** One capsule explains an outage, and content waits in skeletons.

**The look, cool ink:** cool neutrals, one cobalt accent and the system numerals. It was chosen over a warm violet look and a dark-first orchid look because a restrained palette reads as calm and dependable for an app about money, leaves green and red as the only colors that change, sits naturally next to iOS and Material controls, and holds up in both themes.

![Three looks compared, the first one chosen](exports/brand/looks.png)

**The layout, rich rows:** a 1D sparkline in every row, and a detail screen that leads with its chart. It was chosen over grouped rows, a card grid and a dense ledger because each row shows the shape of the day while staying a fast, one-line list, and the chart is the reason to open a stock.

![Four layouts compared, the second one chosen](exports/brand/layouts.png)

**Refinements after the choice:** rows dropped their star button, and watching moved to a swipe; lists stopped flashing on ticks; and connection problems moved into one quiet capsule. Plan 002's decisions record each one.

**Voice:** Markets sounds like a calm, precise instrument. It says what happened in a few plain words, with no error codes, blame, exclamation marks or hype around gains and losses. It asks only for what the app can't do itself, so connection messages never ask the user to retry. Numbers stay exact, follow the user's locale and stay in US dollars. Spanish speaks the same way, with the informal "tú", and calls the watchlist "Favoritos".

## Exports

- **Mockups:** [`exports/mockups/`](exports/mockups/), at twice the device size.
- **Tokens:** [`exports/brand/tokens.png`](exports/brand/tokens.png) shows every color in both themes, the type scale, spacing and radii.
- **Component cards,** each in light and dark, in [`exports/components/`](exports/components/):

| Card | What it shows |
|---|---|
| `cover` | The mark and three rows |
| `stock-row` | Live, watched, neutral, swiping, stale, loading and the largest text size |
| `long-press` | The iOS context menu with its preview, and the Android menu anchored to the row |
| `chart` | Live 1D with the live dot, scrubbing, a range loading, failed while connected, connection down, and stale. The app's chart is still, with no live dot, and ends at the screen margin ([`motion.md`, section 4.7](motion.md#47-the-chart-stays-still)) |
| `price-header` | The context label's three states: the period, scrubbing and stale |
| `range-selector` | The iOS segmented control, Android's connected button group, and the Spanish labels |
| `stat-tiles` | The stat tiles, About and the footnote, in English and Spanish |
| `header-star` | The detail header's star, off and on |
| `status-capsule` | The capsule above the tab bar on iOS, the snackbar on Android, every state, and Spanish |
| `skeleton` | Skeletons for the list and the detail screen |
| `empty-states` | The empty Watchlist, the error while connected and the route error, with Spanish |
| `motion` | The motion demos' starting frames; the live demos are in the design system |

## Hand-offs

Plan 002's [hand-offs](../../plans/002-design-spec.md#hand-offs-to-later-plans) list what each later plan takes from this spec, including the checks for plan 003's spike. [Plan 003, Decision 1](../../plans/003-foundation.md#1-each-check-runs-where-its-answer-is-used) keeps the checks the foundation rests on and moves the list and chart checks to the start of plans 006 to 008.

Plan 000 is accepted too, and plan 002's Decisions 2, 9, 10 and 11 say which of its points the spec replaces: the connection banner, the row tint, the row star, the tab's name and the change pill.

Some decision records were written before this spec, and some design system cards show a design a later plan changed. Accepted records aren't rewritten: the plan that validates a record adds its result, and a changed decision gets a new record. Until then, the spec takes precedence on these points:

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
| The `long-press` card | The iOS preview with the name over the symbol, the 1D change and a static 1D chart | The preview leads with the row's own identity, the symbol with the watched star over the name, and shows the week drawn as the row's sparkline is, 96 points tall in a 256-point preview, with the week's change and "Past week" (plan 008, Decision 7), as [`ux-foundations.md`, section 5.2](ux-foundations.md#52-long-press-menu) describes |
