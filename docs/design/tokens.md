# Tokens

The Markets design tokens, generated from [`tokens.json`](tokens.json), exported from the design system. Sizes are points on iOS and dp, or sp for type, on Android. Plan 003 moves them into Unistyles themes in `ui/theme`, and from then on the code is the source of truth, as [plan 000, section 4.2](../../plans/000-approach.md#42-from-spec-to-code) describes. Motion tokens live in [`motion.md`](motion.md).

## Color

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#F3F4F6` | `#0B0D11` | Screen background, behind grouped cards. |
| `surface` | `#FFFFFF` | `#16191F` | Grouped cards: the list card, stat tiles, About. |
| `surface-elevated` | `#FFFFFF` | `#1F232B` | Raised surfaces: menus, the long-press preview, bordered buttons, and the iOS capsule's solid fallback. The iOS range selector keeps the system's thumb. |
| `surface-pressed` | `#ECEEF1` | `#22262E` | A pressed row on iOS, under its content. Every text and tone token keeps at least 4.5:1 on it in both themes. |
| `app-bar-scrolled` | `#E9EBEE` | `#12151A` | Android's top app bar once the list scrolls under it: one step off `bg`, distinct from the cards' `surface`. |
| `separator` | `#E3E5E9` | `#272B33` | Hairlines between rows, and the Android range buttons. The iOS range selector keeps the system's track. |
| `text-primary` | `#0E1116` | `#F3F4F6` | Prices, symbols, titles and values, and the header star's outline when off. At least 15:1 on bg and surface in both themes. |
| `text-secondary` | `#4A515C` | `#A3A9B4` | Names, captions, labels and the period. At least 4.5:1 on every surface in both themes. |
| `text-tertiary` | `#656B78` | `#8E95A1` | Hints, the chart's reference line, stale values and the capsule's gray dot on iOS. At least 4.5:1 on every surface in both themes. |
| `accent` | `#2E4BFF` | `#6E86FF` | Cobalt: the watched star, selection, the chart line, the swipe action and primary buttons. Never green, red or yellow. At least 4.5:1 on every surface in both themes. |
| `on-accent` | `#FFFFFF` | `#0B0D11` | Text and icons on the accent: the swipe action's label, button labels. |
| `up` | `#08703C` | `#3DD68C` | A rise: change text, sparklines. Reserved for performance, and always paired with a sign and an arrow. |
| `down` | `#C0262D` | `#FF6B6B` | A fall: change text, sparklines. Reserved for performance, and always paired with a sign and an arrow. |
| `neutral` | `{text-secondary}` | `{text-secondary}` | An unchanged value, 0.00%, shown without an arrow. |
| `stale` | `{text-tertiary}` | `{text-tertiary}` | Prices and changes that may be out of date, always with a clock glyph, and the chart's line while stale. |
| `chart-line` | `{accent}` | `{accent}` | The detail chart's line. |
| `chart-fill` | `#2E4BFF29` | `#6E86FF3D` | Top stop of the chart's gradient, fading to clear at the base. |
| `chart-reference` | `{text-tertiary}` | `{text-tertiary}` | The dotted line at the range's start price. |
| `skeleton` | `#ECEEF1` | `#252A33` | Skeleton blocks while content loads. |
| `skeleton-highlight` | `#FFFFFF` | `#313743` | The shimmer's moving highlight, swept across skeleton blocks once loading has lasted 300 ms. Lighter than `skeleton` in both themes. |
| `skeleton-elevated` | `#ECEEF1` | `#2B303A` | Skeleton blocks on `surface-elevated`, such as the long-press preview's. Light keeps `skeleton`'s value; dark is lighter, since `skeleton` nearly vanishes on `surface-elevated` (about 1.09:1). |
| `inverse-surface` | `#262A31` | `#E6E8EC` | Android's status snackbar. |
| `on-inverse-surface` | `#F3F4F6` | `#16191F` | Text on the Android snackbar. |
| `on-inverse-secondary` | `#B8BDC6` | `#4A515C` | Secondary marks on the Android snackbar: the connecting and reconnecting dot and the offline glyph. At least 3:1 on inverse-surface. |
| `inverse-accent` | `#8FA2FF` | `#2E4BFF` | The accent on inverse-surface, such as the Live dot on the Android snackbar, where the regular accent would reach only 2.45:1. At least 3:1 on inverse-surface. |
| `nav-indicator` | `#DDE3FF` | `#232E66` | Android navigation bar's active indicator, set explicitly so dynamic color can't replace the brand. The accent icon on it reaches 3:1. |
| `glass` | `#FFFFFFB8` | `#1E222AB8` | Mockups only: approximates Liquid Glass over content. The app uses the system material. |
| `monogram-ink` | `#0E1116` | `#F3F4F6` | The letter on every monogram circle; at least 10:1 on each. |
| `monogram-1` | `#CFE6F7` | `#12344A` | Monogram circle: sky. Each stock takes one of eight circles from a hash of its id. |
| `monogram-2` | `#D6DEFF` | `#1A2A5E` | Monogram circle: blue. |
| `monogram-3` | `#DDD9FB` | `#262359` | Monogram circle: indigo. |
| `monogram-4` | `#E8DCFA` | `#33245A` | Monogram circle: violet. |
| `monogram-5` | `#F1DAF0` | `#43224A` | Monogram circle: plum. |
| `monogram-6` | `#EFE3CF` | `#3E3326` | Monogram circle: sand. |
| `monogram-7` | `#F6E2B8` | `#4A3712` | Monogram circle: ochre. |
| `monogram-8` | `#DCE2EA` | `#2A323D` | Monogram circle: slate. |

Values in braces alias another token. Eight-digit hex values carry alpha.

## Contrast

Every ratio below is computed with the WCAG 2 formula from the values above. Text needs 4.5:1, and controls and icons 3:1.

| Foreground | Background | Light | Dark | Needs |
|---|---|---|---|---|
| `text-primary` | `bg` | 17.18 | 17.67 | 4.5:1 |
| `text-primary` | `surface` | 18.91 | 16.00 | 4.5:1 |
| `text-primary` | `surface-elevated` | 18.91 | 14.31 | 4.5:1 |
| `text-secondary` | `bg` | 7.28 | 8.23 | 4.5:1 |
| `text-secondary` | `surface` | 8.01 | 7.45 | 4.5:1 |
| `text-secondary` | `surface-elevated` | 8.01 | 6.67 | 4.5:1 |
| `text-tertiary` | `bg` | 4.86 | 6.45 | 4.5:1 |
| `text-tertiary` | `surface` | 5.35 | 5.84 | 4.5:1 |
| `text-tertiary` | `surface-elevated` | 5.35 | 5.22 | 4.5:1 |
| `up` | `bg` | 5.62 | 10.37 | 4.5:1 |
| `up` | `surface` | 6.19 | 9.38 | 4.5:1 |
| `up` | `surface-elevated` | 6.19 | 8.40 | 4.5:1 |
| `down` | `bg` | 5.37 | 7.01 | 4.5:1 |
| `down` | `surface` | 5.90 | 6.34 | 4.5:1 |
| `down` | `surface-elevated` | 5.90 | 5.67 | 4.5:1 |
| `accent` | `bg` | 5.35 | 6.03 | 4.5:1 |
| `accent` | `surface` | 5.89 | 5.46 | 4.5:1 |
| `accent` | `surface-elevated` | 5.89 | 4.89 | 4.5:1 |
| `text-primary` | `surface-pressed` | 16.27 | 13.78 | 4.5:1 |
| `text-secondary` | `surface-pressed` | 6.89 | 6.42 | 4.5:1 |
| `text-tertiary` | `surface-pressed` | 4.60 | 5.03 | 4.5:1 |
| `accent` | `surface-pressed` | 5.07 | 4.71 | 4.5:1 |
| `up` | `surface-pressed` | 5.32 | 8.09 | 4.5:1 |
| `down` | `surface-pressed` | 5.08 | 5.46 | 4.5:1 |
| `text-primary` | `app-bar-scrolled` | 15.83 | 16.62 | 4.5:1 |
| `text-secondary` | `app-bar-scrolled` | 6.70 | 7.75 | 4.5:1 |
| `on-accent` | `accent` | 5.89 | 6.03 | 4.5:1 |
| `on-inverse-surface` | `inverse-surface` | 13.09 | 14.35 | 4.5:1 |
| `on-inverse-secondary` | `inverse-surface` | 7.64 | 6.53 | 3.0:1 |
| `inverse-accent` | `inverse-surface` | 6.02 | 4.80 | 3.0:1 |
| `accent` | `nav-indicator` | 4.63 | 3.94 | 3.0:1 |
| `skeleton-elevated` | `surface-elevated` | 1.16 | 1.19 | None; it matches `skeleton` on `surface`, 1.16 and 1.22 |
| `monogram-ink` | `monogram-1` | 14.69 | 11.81 | 4.5:1 |
| `monogram-ink` | `monogram-2` | 14.19 | 12.42 | 4.5:1 |
| `monogram-ink` | `monogram-3` | 13.86 | 13.01 | 4.5:1 |
| `monogram-ink` | `monogram-4` | 14.45 | 12.38 | 4.5:1 |
| `monogram-ink` | `monogram-5` | 14.43 | 12.18 | 4.5:1 |
| `monogram-ink` | `monogram-6` | 14.91 | 11.18 | 4.5:1 |
| `monogram-ink` | `monogram-7` | 14.85 | 10.33 | 4.5:1 |
| `monogram-ink` | `monogram-8` | 14.51 | 11.76 | 4.5:1 |
| `text-secondary` | `separator` | 6.35 | 6.01 | 4.5:1 |
| `text-primary` | `separator` | 14.99 | 12.90 | 4.5:1 |

## Type

System faces: SF Pro on iOS and Roboto on Android, so Dynamic Type and font scaling apply. Every number uses tabular figures. Android uses the same sizes in sp with Roboto, except `large-title`, which becomes the top app bar's Title Large at 22/28, and `segment`, which follows the native control at 14/20 medium.

| Style | Size / line height | Weight | Use |
|---|---|---|---|
| `large-title` | 34px / 41px | 700 | iOS large title (Large Title); Android uses the top app bar's Title Large at 22. |
| `nav-title` | 17px / 22px | 600 | Inline navigation title (Headline), such as the symbol on the detail screen. iOS draws it natively, so the value is for mockups. |
| `section-title` | 20px / 25px | 600 | Section titles on the detail screen, such as About, above their card (Title 3). |
| `empty-title` | 20px / 25px | 700 | Empty and error state titles (Title 3). |
| `context-label` | 15px / 20px | 400 | The detail screen's context label after the change: the period, the scrubbed time or "Last updated". |
| `body` | 15px / 22px | 400 | About and other running text (Subheadline). |
| `row-symbol` | 15px / 20px | 600 | The symbol in a row. |
| `button` | 15px / 20px | 600 | Button labels. |
| `segment` | 13px / 18px | 600 | iOS range selector labels; native controls keep their own type. Android's buttons use 14/20 medium. |
| `capsule` | 13px / 18px | 500 | Status capsule and snackbar text. |
| `action-label` | 13px / 18px | 600 | The swipe action's label, up to two lines within 88 points. |
| `identity` | 13px / 18px | 400 | The detail screen's identity line, "Apple Inc. · Technology" (Footnote), with the name at 600 in `text-primary` and the sector in `text-secondary`. |
| `row-name` | 12px / 16px | 400 | The company name in a row (Caption 1). |
| `caption` | 12px / 16px | 400 | List caption, footnote and tile labels (Caption 1). |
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

The app icon is a line that rises, dips and rises again, white on `accent`; the [`mark/`](mark/) folder holds the light icon, the dark icon and the glyph alone for the splash screen. Its farthest point sits 304 units from the center of the 1024 canvas, inside Android's adaptive-icon safe circle of about 313.
