# Tokens

The Markets design tokens, generated from [`tokens.json`](tokens.json), exported from the design system. Sizes are points on iOS and dp, or sp for type, on Android. Plan 003 moves them into Unistyles themes in `ui/theme`, and from then on the code is the source of truth, as [plan 000, section 4.2](../../plans/000-approach.md#42-from-spec-to-code) describes. [Plan 009](../../plans/009-brand-platform-polish.md) moved the colors to cobalt day for light and cobalt night for dark. Motion tokens live in [`motion.md`](motion.md).

## Color

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#EEF1FA` | `#080B19` | Screen background, behind grouped cards. |
| `surface` | `#FFFFFF` | `#121834` | Grouped cards: the list card, stat tiles, About. |
| `surface-elevated` | `#FFFFFF` | `#1A2142` | Raised surfaces: menus, the long-press preview, bordered buttons, and the iOS capsule's solid fallback. The iOS range selector keeps the system's thumb. |
| `surface-pressed` | `#E8ECF8` | `#1E2649` | A pressed row or Biggest moves tile on iOS, under its content. Every text and tone token keeps at least 4.5:1 on it in both themes. |
| `app-bar-scrolled` | `#E6EAF6` | `#0E1328` | Android's top app bar with content under it: the large flexible bar on Stocks and the Watchlist blends to it from `bg` as it collapses, and the detail screen's small bar takes it once content scrolls under it. One step off `bg`, distinct from the cards' `surface`. |
| `separator` | `#DEE2F0` | `#222A4A` | Hairlines between rows, and the Android range buttons. The iOS range selector keeps the system's track. |
| `text-primary` | `#0E1116` | `#F3F4F6` | Prices, symbols, titles and values, and the header star's outline when off. At least 15:1 on bg and surface in both themes. |
| `text-secondary` | `#475070` | `#A6AECB` | Names, labels and the period. At least 4.5:1 on every surface and on `tonal-frame` in both themes. |
| `text-tertiary` | `#5E6684` | `#8A93B4` | Hints, the chart's reference line, stale values and the capsule's gray dot on iOS. At least 4.5:1 on every surface in both themes. |
| `accent` | `#2E4BFF` | `#6E86FF` | Cobalt: the watched star, selection, the detail chart's line, the swipe action and primary buttons. Never green, red or yellow. At least 4.5:1 on every surface in both themes. |
| `on-accent` | `#FFFFFF` | `#080B19` | Text and icons on the accent: the swipe action's label, button labels. |
| `up` | `#08703C` | `#3DD68C` | A rise: change text, sparklines. Reserved for performance, and always paired with a sign and an arrow. |
| `down` | `#C0262D` | `#FF6B6B` | A fall: change text, sparklines. Reserved for performance, and always paired with a sign and an arrow. |
| `neutral` | `{text-secondary}` | `{text-secondary}` | An unchanged value, 0.00%, shown without an arrow. |
| `stale` | `{text-tertiary}` | `{text-tertiary}` | Prices and changes that may be out of date, always with a clock glyph, and the chart's line while stale. |
| `chart-line` | `{accent}` | `{accent}` | The detail chart's line: the one chart in the brand's color. Sparklines and the Biggest moves tiles use `up`, `down` and `neutral`. |
| `chart-fill` | `#2E4BFF29` | `#6E86FF3D` | Top stop of the chart's gradient, fading to clear at the base. |
| `chart-fill-stale` | `#5E668429` | `#8A93B43D` | Top stop of the chart's gradient while stale: `stale` with `chart-fill`'s alpha. |
| `chart-reference` | `{text-tertiary}` | `{text-tertiary}` | The dotted line at the range's start price. |
| `skeleton` | `#E8ECF8` | `#202950` | Skeleton blocks while content loads. |
| `skeleton-highlight` | `#FFFFFF` | `#2C3663` | The shimmer's moving highlight, swept across skeleton blocks once loading has lasted 300 ms. Lighter than `skeleton` in both themes. |
| `skeleton-elevated` | `#E8ECF8` | `#28315C` | Skeleton blocks on `surface-elevated`, such as the long-press preview's. Light keeps `skeleton`'s value; dark is lighter, so it shows on `surface-elevated` as `skeleton` shows on `surface`. |
| `inverse-surface` | `#232A45` | `#E4E8F6` | Android's status snackbar. |
| `on-inverse-surface` | `#EEF1FA` | `#121834` | Text on the Android snackbar. |
| `on-inverse-secondary` | `#B4BBD4` | `#475070` | Secondary marks on the Android snackbar: the connecting and reconnecting dot and the offline glyph. At least 3:1 on inverse-surface. |
| `inverse-accent` | `#8FA2FF` | `#2E4BFF` | The accent on inverse-surface, such as the Live dot on the Android snackbar, where the regular accent would reach only 2.45:1. At least 3:1 on inverse-surface. |
| `nav-indicator` | `#DDE3FF` | `#26326E` | Android navigation bar's active indicator, set explicitly so dynamic color can't replace the brand. The accent icon on it reaches 3:1. |
| `tonal-frame` | `#DFE5FF` | `#1B2560` | The Biggest moves card's frame, around its two tiles on `surface`. |
| `on-tonal-frame` | `#2438D9` | `#B4C2FF` | The card's title, "Biggest moves", on `tonal-frame`. |
| `logo-ring` | `#0E11161A` | `#F3F4F624` | A one-pixel ring inside every logo and monogram circle, so a white or a dark mark keeps its edge on any surface. |
| `glass` | `#FFFFFFB8` | `#1A2142B8` | Mockups only: approximates Liquid Glass over content. The app uses the system material. |
| `monogram-ink` | `#0E1116` | `#F3F4F6` | The letter on every monogram circle; at least 10:1 on each. |
| `monogram-1` | `#D9E8F7` | `#1B2456` | Monogram circle: sky. Each stock takes one of four circles from a hash of its id. A monogram is the fallback: it shows after a logo fails and where a company has none, never while one loads. |
| `monogram-2` | `#DCE2FF` | `#1A2A5E` | Monogram circle: blue. |
| `monogram-3` | `#E3E0FB` | `#21265C` | Monogram circle: indigo. |
| `monogram-4` | `#E0E6EF` | `#16305A` | Monogram circle: slate. |

Values in braces alias another token. Eight-digit hex values carry alpha.

## Contrast

Every ratio below is computed with the WCAG 2 formula from the values above. Text needs 4.5:1, and controls and icons 3:1.

| Foreground | Background | Light | Dark | Needs |
|---|---|---|---|---|
| `text-primary` | `bg` | 16.75 | 17.80 | 4.5:1 |
| `text-primary` | `surface` | 18.91 | 15.82 | 4.5:1 |
| `text-primary` | `surface-elevated` | 18.91 | 14.24 | 4.5:1 |
| `text-secondary` | `bg` | 7.02 | 8.90 | 4.5:1 |
| `text-secondary` | `surface` | 7.93 | 7.91 | 4.5:1 |
| `text-secondary` | `surface-elevated` | 7.93 | 7.12 | 4.5:1 |
| `text-tertiary` | `bg` | 5.01 | 6.45 | 4.5:1 |
| `text-tertiary` | `surface` | 5.66 | 5.73 | 4.5:1 |
| `text-tertiary` | `surface-elevated` | 5.66 | 5.16 | 4.5:1 |
| `up` | `bg` | 5.48 | 10.44 | 4.5:1 |
| `up` | `surface` | 6.19 | 9.28 | 4.5:1 |
| `up` | `surface-elevated` | 6.19 | 8.35 | 4.5:1 |
| `down` | `bg` | 5.23 | 7.06 | 4.5:1 |
| `down` | `surface` | 5.90 | 6.27 | 4.5:1 |
| `down` | `surface-elevated` | 5.90 | 5.65 | 4.5:1 |
| `accent` | `bg` | 5.21 | 6.08 | 4.5:1 |
| `accent` | `surface` | 5.89 | 5.40 | 4.5:1 |
| `accent` | `surface-elevated` | 5.89 | 4.86 | 4.5:1 |
| `text-primary` | `surface-pressed` | 16.02 | 13.36 | 4.5:1 |
| `text-secondary` | `surface-pressed` | 6.71 | 6.68 | 4.5:1 |
| `text-tertiary` | `surface-pressed` | 4.79 | 4.84 | 4.5:1 |
| `accent` | `surface-pressed` | 4.99 | 4.56 | 4.5:1 |
| `up` | `surface-pressed` | 5.24 | 7.84 | 4.5:1 |
| `down` | `surface-pressed` | 5.00 | 5.30 | 4.5:1 |
| `text-primary` | `app-bar-scrolled` | 15.73 | 16.70 | 4.5:1 |
| `text-secondary` | `app-bar-scrolled` | 6.59 | 8.35 | 4.5:1 |
| `on-accent` | `accent` | 5.89 | 6.08 | 4.5:1 |
| `on-inverse-surface` | `inverse-surface` | 12.49 | 14.24 | 4.5:1 |
| `on-inverse-secondary` | `inverse-surface` | 7.39 | 6.48 | 3.0:1 |
| `inverse-accent` | `inverse-surface` | 5.90 | 4.81 | 3.0:1 |
| `accent` | `nav-indicator` | 4.63 | 3.69 | 3.0:1 |
| `on-tonal-frame` | `tonal-frame` | 6.35 | 8.18 | 4.5:1 |
| `text-secondary` | `tonal-frame` | 6.34 | 6.44 | 4.5:1 |
| `monogram-ink` | `monogram-1` | 15.16 | 13.31 | 4.5:1 |
| `monogram-ink` | `monogram-2` | 14.74 | 12.42 | 4.5:1 |
| `monogram-ink` | `monogram-3` | 14.70 | 12.75 | 4.5:1 |
| `monogram-ink` | `monogram-4` | 15.07 | 11.89 | 4.5:1 |
| `text-secondary` | `separator` | 6.13 | 6.37 | 4.5:1 |
| `text-primary` | `separator` | 14.63 | 12.74 | 4.5:1 |
| `skeleton-elevated` | `surface-elevated` | 1.18 | 1.26 | None; it matches `skeleton` on `surface`, 1.18 and 1.24 |

## Type

System faces: SF Pro on iOS and Roboto on Android, so Dynamic Type and font scaling apply. Every number uses tabular figures. Android uses the same sizes in sp with Roboto, except `large-title`, which becomes Material 3's Display Small at 36/44 at weight 500 in the large flexible app bar, `nav-title`, which becomes Title Large at 22/28 at weight 500, and `segment`, which follows the native control at 14/20 medium.

Arabic sets in each platform's Arabic system face at the same sizes and line heights, which clip no mark at the default or the largest text sizes, as plan 011 checked on both platforms. Letter spacing stays on styles that show only numbers, since kerning would pull joined Arabic letters apart.

| Style | Size / line height | Weight | Use |
|---|---|---|---|
| `large-title` | 34px / 41px | 700 | The large title on Stocks and the Watchlist: iOS's Large Title; on Android, Material 3's Display Small at 36/44 at weight 500 in the large flexible app bar. |
| `nav-title` | 17px / 22px | 600 | The navigation bar's title (Headline), such as the detail screen's symbol after its logo. On Android, Title Large at 22/28 at weight 500. |
| `card-title` | 15px / 20px | 600 | The Biggest moves card's title, in `on-tonal-frame`. |
| `section-title` | 20px / 25px | 600 | Section titles on the detail screen, such as About, above their card (Title 3). |
| `empty-title` | 20px / 25px | 700 | Empty and error state titles (Title 3). |
| `inline-message` | 15px / 20px | 600 | An inline error's message, such as the chart's above its Try again. |
| `context-label` | 15px / 20px | 400 | The detail screen's context label after the change: the period, the scrubbed time or "Last updated". |
| `body` | 15px / 22px | 400 | About and other running text (Subheadline). |
| `row-symbol` | 15px / 20px | 600 | The symbol in a row. |
| `button` | 15px / 20px | 600 | Button labels. |
| `segment` | 13px / 18px | 600 | iOS range selector labels; native controls keep their own type. Android's buttons use 14/20 medium. |
| `capsule` | 13px / 18px | 500 | Status capsule and snackbar text. |
| `action-label` | 13px / 18px | 600 | The swipe action's label, up to two lines within 88 points. |
| `identity` | 13px / 18px | 400 | The detail screen's identity line, "Apple Inc. · Technology" (Footnote), with the name at 600 in `text-primary` and the sector in `text-secondary`. |
| `row-name` | 12px / 16px | 400 | The company name in a row (Caption 1). |
| `caption` | 12px / 16px | 400 | Tile labels and the Biggest moves card's period (Caption 1). |
| `price-display` | 40px / 44px | 600, tracking -1px | The detail price, with rolling digits. Always with tabular figures. |
| `tile-value` | 17px / 22px | 600 | Stat tile values. Tabular figures. |
| `change-detail` | 15px / 20px | 500 | The change on the detail screen. Tabular figures. |
| `price-row` | 15px / 20px | 600 | The price in a row. Tabular figures. |
| `change-row` | 12px / 16px | 600 | The change in a row. Tabular figures. |
| `chart-label` | 11px / 14px | 500 | High and low labels and the scrub time on the chart. Tabular figures. |

## Spacing

| Token | Value | Use |
|---|---|---|
| `space-1` | 4px | Gap between a symbol and its watched star; between price and change. |
| `space-2` | 8px | Gap between stat tiles; capsule spacing above the tab bar. |
| `space-3` | 12px | Gap between a row's columns; row vertical padding. |
| `space-4` | 16px | Screen margins and card padding. |
| `space-6` | 24px | Space between sections of the detail screen. |
| `space-8` | 32px | Space around empty and error states. |
| `row-min-height` | 64px | Minimum row height on iOS; 72 dp on Android. Rows grow with text. |
| `touch-target` | 44px | Minimum touch target on iOS; 48 dp on Android. |

## Radius

| Token | Value | Use |
|---|---|---|
| `radius-segment` | 999px | The range selector: the iOS track and thumb, and in the mockups the Android group's outer ends and selected button. Native controls keep their own shape. |
| `radius-group-inner` | 8px | Inner corners of the Android range buttons that aren't selected: Material's small shape, which its connected button group draws natively. The mockups match it. |
| `radius-tile` | 14px | Stat tiles. |
| `radius-card` | 16px | Grouped cards: the list card and About. |
| `radius-frame` | 20px | The Biggest moves card's tonal frame. |
| `radius-frame-tile` | 12px | The Biggest moves tiles, concentric with the frame across its 8-point padding. |
| `radius-preview` | 22px | The long-press preview. |
| `radius-snackbar` | 4px | Android's status snackbar, Material's extra-small corner. |
| `radius-capsule` | 999px | The iOS status capsule and pill-shaped buttons. |

## Shadow

Content never casts shadows: depth comes from blur in the iOS chrome. Shadows are limited to surfaces that float above content, mostly Android's, where Material uses elevation.

| Token | Light | Dark | Use |
|---|---|---|---|
| `shadow-overlay` | `0 3px 10px rgba(0, 0, 0, 0.18)` | `0 3px 10px rgba(0, 0, 0, 0.5)` | Android's status snackbar and menus, matching Material's elevation for floating surfaces. |
| `shadow-lift` | `0 12px 40px rgba(0, 0, 0, 0.18)` | `0 12px 40px rgba(0, 0, 0, 0.55)` | The long-press preview lifted above the screen. On iOS the system draws it; the value is for mockups. |
| `shadow-segment` | `0 1px 2px rgba(0, 0, 0, 0.08)` | `0 1px 2px rgba(0, 0, 0, 0.4)` | The selected segment of the range selector, as the native control draws it; for mockups only. |

## Mark

The app icon is a line that rises, dips and rises again, white on `accent`; the [`mark/`](mark/) folder holds the light icon, the dark icon and the glyph alone for the splash screen. Its farthest point sits 304 units from the center of the 1024 canvas, inside Android's adaptive-icon safe circle of about 313; the adaptive icon scales the glyph to 0.84, so it stays well inside a circle mask. In dark, the icon draws the line in the dark `accent`, `#6E86FF`, on cobalt night's `bg`, `#080B19`, at 6.1:1, and the splash screen's glyph takes the same dark accent, since the light one reaches only 3.3:1 there.
