# 011: Arabic and right-to-left

| | |
|---|---|
| Status | Done |
| Date | 2026-11-29 |
| Scope | Arabic as the app's third language, written for the United Arab Emirates (ar-AE) with Western digits: Arabic catalogs for every namespace, ar-AE number and date formatting with prices as left-to-right blocks, a right-to-left layout on iOS and Android that follows the app's language, language changes applied on return to the app, Arabic text styles, a review of every screen in Arabic on both platforms, a performance check in Arabic, and Submission moved to plan 012 |
| Depends on | [000 Approach](000-approach.md), [003 Foundation](003-foundation.md), [006 Markets list](006-markets-list.md), [007 Stock detail](007-stock-detail.md), [008 Watchlist](008-watchlist.md), [009 Brand and platform polish](009-brand-platform-polish.md) |
| Branch | `plan/011-arabic-rtl`, in its own worktree |

## Context

The app ships in English and Spanish, with a layout that has been right-to-left-ready since plan 003: styles use start and end, lint rejects left and right, and the swipe, the skeleton shimmer, the row menus and Android's large app bar read the layout direction from `useLayoutDirection()` in `ui/direction`. The gallery already renders rows, tiles, previews and logos inside a right-to-left provider. What's missing is the language itself: `expo-localization` is configured with `supportsRTL: false` and `supportedLocales: ['en', 'es']`, so the app never runs mirrored, and no screen has been checked in a real right-to-left session.

An RTL language was item 7 of [plan 000's nice-to-haves](000-approach.md#123-nice-to-haves). Once the core app was built, Aitor made it the first nice-to-have to pick up, and plan 000's list now puts it first. The conventions it depends on have held since plan 003, so most of the work left is the language, its formatting and its checks. [Record 0006](../docs/decisions/0006-localization.md#revisit-when) left three decisions for the plan that adds it: the digits, the chart's direction, and what mirrors on its own.

Aitor's decisions while this plan was drafted, 2026-11-29:

- **Arabic formats as ar-AE,** and only ar-AE.
- **Digits stay Western,** 0 to 9, everywhere.
- **Numbers follow ar-AE's conventions** otherwise: the currency after the number, "1,234.50 US$", as Spanish already writes "1234,56 US$", and market caps abbreviated with Arabic words.
- **The agent reviews the Arabic copy itself,** on screenshots of every screen, for sense and for fit, choosing shorter equivalents where a term doesn't fit.
- **The gallery is translated too,** like every other namespace.
- **This plan checks its own performance** in English and Arabic, so it doesn't depend on plan 010's pass.

Plan 010, QA and performance, runs in a parallel session in this repository's main checkout, on its own devices and the mock server on port 4000. This plan works in a separate worktree, with its own ports and devices (Decision 12).

Submission was listed as plan 011. It has no file yet and must stay last, because it summarizes every plan's AI notes, so it moves to 012.

**Size:** medium. Most of the layout already mirrors, so the work is in formatting, the direction at launch, Arabic text styles, the catalogs and the checks.

## Goal

With the app's language set to Arabic on an iPhone or an Android phone, every screen reads in Arabic and mirrors, with Western digits, prices and changes that read as left-to-right blocks, and a chart that keeps time flowing left to right. English and Spanish look and behave exactly as before.

## Non-goals

- **Other Arabic regions' conventions:** every Arabic phone formats as ar-AE (Decision 1).
- **The phone's own digit setting.** A phone set to Arabic-Indic digits still sees Western digits in the app.
- **Hebrew, Persian or Urdu.** A phone in one of them gets English in a left-to-right layout, as any language without a catalog does (Decision 5).
- **An in-app language picker.** Both platforms have a per-app language setting, and the app follows it (Decision 6).
- **Translating stock data.** Names and descriptions come from the server in English, as [record 0006](../docs/decisions/0006-localization.md) sets. Sectors already come from the catalog, so they read in Arabic.
- **A translated app name, and Arabic mockups.** The app stays "Markets", and this plan's screenshots document Arabic instead of new mockups.
- **Mirrored charts or sparklines.** Time flows left to right in every language, as the [design spec](../docs/design/ux-foundations.md) already says (Decision 7).
- **Running plan 010's QA flows in Arabic.** They select elements by their English labels, as plan 010 decided.

## Decisions

### 1. Every Arabic phone formats as ar-AE

**Decision:** the catalog language is `ar`, and its one formatting locale is ar-AE. An Arabic phone set to any region, or to none, formats as ar-AE.

- Aitor's choice: the app targets Arabic as written in the UAE, and one locale gives one set of data, checks and screenshots.
- ar-AE has defaulted to Western digits since [CLDR 40](https://cldr.unicode.org/downloads/cldr-40). Node 26's ICU 78.3 with CLDR 48 formats "26 نوفمبر، 2:31 م" for it.

**Considered:** following the phone's Arabic region, as Spanish follows Spain and Mexico, set aside because the app targets ar-AE only.

### 2. Western digits through the locale's numbering system, checked on each platform

**Decision:** the formatting locale is the tag `ar-AE-u-nu-latn`, ar-AE with the Latin numbering system. It flows from `resolveLocaleSettings` into the two `Intl` factories, `numberFormat()` in `lib/format/numbers.ts` and `dateTimeFormat()` in `lib/format/dates.ts`.

- Aitor's decision for the digits. Many Gulf finance apps keep Western digits, as record 0006 noted.
- **Numbers:** FormatJS's `NumberFormat`, which replaces the platform's on both platforms, resolves the tag to `latn`, as Node confirms with the app's installed FormatJS. FormatJS's `getCanonicalLocales` and `Locale` keep the tag, and `PluralRules` resolves it to `ar`.
- **Dates on Android:** Hermes's Java `DateTimeFormat` honors the `nu` key and puts it on the ICU locale ([DateTimeFormat.java](https://github.com/facebook/hermes/blob/hermes-v260318099.0.5/lib/Platform/Intl/java/com/facebook/hermes/intl/DateTimeFormat.java), [PlatformDateTimeFormatterICU.java](https://github.com/facebook/hermes/blob/hermes-v260318099.0.5/lib/Platform/Intl/java/com/facebook/hermes/intl/PlatformDateTimeFormatterICU.java)). That matters on Android 12 and earlier, whose locale data likely predates CLDR 40; the app's minimum is API 24.
- **Dates on iOS:** Hermes's Apple `DateTimeFormat` drops the `nu` key and treats the numbering system as unsupported ([PlatformIntlApple.mm](https://github.com/facebook/hermes/blob/hermes-v260318099.0.5/lib/Platform/Intl/PlatformIntlApple.mm)), so iOS dates get Western digits from ar-AE's own data, current on iOS 26. Task 1 checks ar-AE's dates on both platforms.

**Considered:**
- `numberingSystem: 'latn'` passed in each factory, which is one line each, set aside because Hermes on iOS ignores it too, and the tag keeps the choice in the locale where `resolveLocaleSettings` sets it.
- `@formatjs/intl-datetimeformat` now, set aside because ar-AE's data already gives Western digits on iOS, and [record 0009](../docs/decisions/0009-number-formatting.md) chose each platform's own dates. It stays the fallback if Task 1 finds Arabic-Indic digits in ar-AE.
- Arabic-Indic digits, set aside by Aitor's decision.

### 3. Numbers follow ar-AE's conventions

**Decision:** prices, changes, percentages and market caps use what `Intl` gives for ar-AE with Western digits: "1,234.50 US$", "+2.31 US$", "+1.25%", and "2.95 ترليون US$". Prices stay in US dollars, as in every language.

- Aitor's choice. It follows record 0006's rule that numbers use the locale's own conventions, as Spanish already does, with no special case in the formatter.

**Considered:** US formats inside Arabic text, "$1,234.50" and "$2.95T", common in Gulf trading apps, set aside because Arabic would become the one language whose numbers don't follow its locale.

### 4. Prices, changes and percentages are left-to-right blocks inside lines with a fixed direction

**Decision:** in a right-to-left formatting locale, `lib/format` fixes the direction of every value and every line that composes values:

- **Prices, changes and percentages** drop the bidirectional marks `Intl` inserts (U+200E, U+200F, U+061C) and are wrapped in a left-to-right isolate, U+2066 to U+2069.
- **Compact amounts** keep the locale's right-to-left order and wrap only their currency, "US$", in an isolate.
- **Parts for the rolling digits** drop the marks and any part left empty, and get no isolate, because the rolling digits already lay them out in a left-to-right row.
- **Lines composed of an arrow and values,** such as the detail screen's "▲ +2.31 US$ (+1.25%)" and a row's "▲ +1.25%", start with a right-to-left mark, U+200F, so they read from the right in the same order on both platforms: ▲, then +2.31 US$, then (+1.25%). The parentheses stay outside the isolates, so they face the right way.
- **English names inside Arabic lines,** such as the identity line "Apple Inc. · التكنولوجيا", go in a first-strong isolate, U+2068 to U+2069, after a right-to-left mark, so "Inc." keeps its period and a name with parentheses keeps them.
- Dates keep the locale's own output: "2:31 م" already reads correctly from the right.

English and Spanish output doesn't change.

- **It is the convention `CLAUDE.md` and the spec already set:** prices and percentages stay left to right inside right-to-left text, so a sign stays with its digits.
- **`Intl`'s own marks don't hold on screen.** The staff-engineer laid out FormatJS's exact strings with CoreText and read each glyph's position. A `Text` in React Native lays out with a natural base direction on iOS and first-strong on Android, and either way:

  | Logical string | Shows, left to right |
  |---|---|
  | `Intl`'s plain price, "1,234.50 US$" with its marks | $US 1,234.50 |
  | `Intl`'s signed change, "+2.31 US$" with its marks | $+2.31 US |
  | The same with the true minus sign | $US 2.31− |
  | `Intl`'s compact amount, "2.95 ترليون US$" | $US ترليون 2.95 |
  | An isolated price | 1,234.50 US$ |
  | A compact amount with only "US$" isolated | US$ ترليون 2.95, which reads from the right as "2.95 ترليون US$" |

  The trailing "$" is a European terminator with nothing strong after it, so it takes the paragraph's direction and lands left of "US". That is standard Unicode bidi behavior, which Android's ICU follows too.
- **An isolate lives in the string,** so it holds wherever the value goes: a `Text` on its own, a nested `Text`, or an interpolated catalog string such as "أعلى {{price}}". Isolates are default-ignorable, so they draw nothing, and Android's direction heuristics skip their content.
- **A line of only an arrow and isolated values has no letter to set its direction,** so each platform would pick its own. The leading mark fixes it.

**Considered:**
- `writingDirection: 'ltr'` on each number's `Text`, set aside because React Native supports it only on iOS, and it can't reach a value inside an interpolated string.
- Keeping `Intl`'s marks as they are, set aside for the results above.
- A left-to-right mark at both ends instead of an isolate, which also lays out correctly, kept as the fallback if a platform draws or speaks the isolates.

### 5. The layout direction follows the app's language

**Decision:** the direction comes from the language the app resolved, never from a phone language the app has no catalog for.

- **iOS** already does this. React Native reads the direction from the app's localization, which iOS picks from the preferred languages and `CFBundleLocalizations`, the same choice `resolveLocaleSettings` makes. The app checks that `I18nManager.isRTL` matches the resolved language and logs a `warn` if it doesn't. Task 1 confirms it on Hebrew and Arabic simulators.
- **Android** takes the direction from the configuration's first locale (`I18nUtil.kt`): the per-app language on Android 13 and later, otherwise the system's first language, even one without a catalog. So `core/i18n` pins it with `I18nManager.allowRTL` and `I18nManager.forceRTL`, set to the resolved language's direction. When the running direction differs, the app reloads once with Expo's `reloadAppAsync()`, behind the splash screen:
  1. `SplashScreen.preventAutoHideAsync()` keeps the splash up, and the root layout renders nothing while the reload is pending, so no frame shows the wrong direction and the market stream doesn't connect.
  2. The reload is awaited and its errors are caught. Android's reload needs the current activity, which may not exist yet while the bundle first runs, so a rejected call is retried once from the root layout's first effect.
  3. Before reloading, the app stores the direction it wants in MMKV. On the next start, a match clears it. A mismatch with that same direction already stored logs a `warn`, clears it and carries on, so a device that ignores the setting never loops.

Why:

- Without the pin, a Hebrew phone would show the English catalog in a mirrored layout on Android.
- Pinning only on Android avoids a second JavaScript start on iOS at every language switch: a pin saved in an Arabic session would start an English relaunch mirrored, and need a reload to correct it.
- Pinning both flags also keeps Android consistent, because Fabric re-reads the direction on each root layout, so a direction that changed underneath could half-flip a running screen.
- On Android, Fabric sets each mounted view's direction explicitly, so the native app bars, the Compose hosts and the menus follow the pinned direction. `@expo/ui` 58's SwiftUI and Compose `Host`s default their `layoutDirection` to `I18nManager`'s, so no host needs it passed, except under the gallery's right-to-left provider.

**Considered:**
- The phone's direction, as React Native defaults on Android, set aside for the mismatch above.
- Pinning on both platforms, set aside for the extra start on iOS.
- The `forcesRTL` option of `expo-localization`'s config plugin, which mirrors in every language.

### 6. A language change applies when the user returns to the app

**Decision:** the language and direction are still read at launch. When the app returns to the foreground, `core/i18n` reads the phone's locales again, the way `core/i18n/timeZone.ts` reads the time zone. If the resolved language changed, it pins the new direction on Android first, then reloads once, with the same splash and guard as Decision 5. `supportedLocales` gains `ar`, so both platforms' per-app language settings list Arabic.

- **iOS** relaunches an app whose language changes ([WWDC19, session 403](https://developer.apple.com/videos/play/wwdc2019/403/)). Its setting is Settings › Apps › Markets › Language, which shows once the device has more than one preferred language.
- **Android** keeps the process running and only sends a configuration change ([LocaleManager](https://developer.android.com/reference/android/app/LocaleManager)), because `expo-localization`'s `allowDynamicLocaleChangesAndroid`, on by default, adds `locale` and `layoutDirection` to `MainActivity`'s `configChanges`. Without this, the app would keep its old language and direction until the next launch. Its setting is Settings › System › Languages › App languages.
- **It also applies a change between English and Spanish on Android** when the user returns, which until now waited for the next launch.
- **Pinning before the reload** means the new start finds the right direction and doesn't reload a second time.
- **A listener isn't needed.** `expo-localization` 58 exports `useLocales()`, but not `addLocaleListener`. Re-reading on return to the foreground follows [Expo's guidance](https://docs.expo.dev/versions/latest/sdk/localization/) and the time zone module.

**Considered:**
- An in-app language picker, set aside because both platforms already provide the setting.
- Asking the user to restart, set aside as a worse experience for the same result.
- Turning `allowDynamicLocaleChangesAndroid` off, so Android recreates the activity, set aside because React Native would keep the same JavaScript runtime and direction.

### 7. The chart and sparklines keep time flowing left to right, in their left-to-right frame

**Decision:** the chart and sparklines don't mirror, as the spec already says. The chart section also keeps its physical frame: it runs in from the left screen edge and ends at the 16-point margin on the right, so the latest point never meets an edge. Its container sets `direction: 'ltr'`, so its start and end margins stay on the same physical sides, as the chart's overlay already does.

- Many right-to-left finance apps keep time flowing left to right, as record 0006 noted, and the spec decided it in plan 002.
- Setting the direction on the container keeps the lint rule against left and right with no exception.
- In a mirrored row, the sparkline's latest point sits beside the name rather than the price. That is an accepted result of keeping time left to right.

**Considered:** mirroring the chart so time flows right to left, set aside by the spec.

### 8. Short text aligns to the layout's start, and Arabic gets its own line heights

**Decision:**

- **One- and two-line text aligns to the layout's start, whatever its script.** A text whose box is wider than its words hugs its content at the start, through `alignSelf` or `alignItems: 'flex-start'`, so an English name or a value with no Arabic letter still sits at the right in Arabic. This covers the row's symbol and name, the stat tiles' labels and values, and the tiles' labels. A paragraph aligns by its own language, so About's English description stays left-aligned. `CLAUDE.md`'s "text alignment stays on its default" becomes this rule.
- **The detail screen's rolling price** hugs its content at the start too, keeping `direction: 'ltr'` inside, so it starts at the right margin with the identity and change lines.
- **Arabic line heights:** while the language is Arabic, the type tokens in `ui/theme` give the styles that can show Arabic about 1.5 times their size, for marks above and below and deep descenders. The language is fixed for the run, so the theme is built with it. The product-designer's starting values:
  - 12/18 for `caption` and `row-name`;
  - 13/20 for `capsule`, `action-label` and `identity`;
  - 15/23 for `context-label`, `card-title` and `inline-message`;
  - 17/26 for `tile-value`;
  - 20/30 for `section-title` and `empty-title`;
  - 11/16 for `chart-label`.

  Styles that only ever show digits keep their values: `price-display`, `price-row`, `change-row`, `change-detail` and `row-symbol`. Device checks settle the final values. Anything sized from English line heights is re-checked: the iOS preview's text height and 256-point card, the chart's label bands and the tile heights.
- **Letter spacing** applies only to styles that show only numbers. On iOS, React Native applies it as kerning, which would pull joined Arabic letters apart. Only `price-display` has any today.
- **No Arabic brand font.** SF Arabic and Android's Arabic system font set the text, while the numbers stay in SF Pro and Roboto.

Why:

- Apple's [right-to-left guidance](https://developer.apple.com/design/human-interface-guidelines/right-to-left) aligns one- and two-line text to the reading direction of its context, keeps one alignment for every item in a list, including items in another script, and aligns a paragraph by its language.
- React Native's fixed line heights don't get the extra room iOS 17 and later give tall scripts in system text views.

**Considered:**
- `textAlign: 'right'` in Arabic, set aside because the lint rule forbids physical sides, and hugging the start gives the same result in both directions.
- Raising every style's line height, set aside because number-only styles would grow for nothing and the rows would grow taller.

### 9. The agent writes and reviews the Arabic copy

**Decision:** the agent writes `ar.json` for every namespace, the gallery's included, in Modern Standard Arabic, from the glossary in Design › Strings:

- buttons and menu items use verbal nouns, which are gender-neutral;
- templates use the Arabic comma "،";
- each plural key gets all six of Arabic's forms: zero, one, two, few, many and other.

The agent then reviews the copy on screenshots of every screen, for sense and for fit, and swaps in shorter equivalents where a term truncates or wraps where it shouldn't. The pull request says the copy was written and reviewed by the agent.

- Aitor's decisions for the review and the gallery.
- The glossary builds on Apple's own Arabic wording, such as "قوائم المراقبة" for watchlists in its [iPhone guide](https://support.apple.com/ar-ae/guide/iphone/iph1ac0b1bc/ios), so one family of terms runs through the tab, the actions, the menus and the announcements.

**Considered:** leaving the gallery in English, set aside by Aitor's decision.

### 10. A decision record for Arabic, partly replacing 0006

**Decision:** [record 0014](../docs/decisions/0014-arabic-rtl.md), "Arabic with Western digits, in a layout that follows the app's language", records Decisions 1 to 8. Record 0006 stays Accepted, and its header's `Partly replaced by` row adds 0014 for the languages and the right-to-left points it left open. Record 0009 gains no edit: ar-AE is a formatting locale added the way its module documents, and Task 1's date check goes in 0014's Validation.

- These choices hold beyond this plan: the next language, or a change of digits, starts from them.

**Considered:** keeping the decisions in this plan, set aside because the digits, the direction rule and the number blocks are lasting choices.

### 11. Submission moves to plan 012

**Decision:** Submission becomes plan 012 in plan 000's sequence, `plans/README.md` and the `perf-check` skill, which agents follow. Closed plans keep their text, as written when they closed, and the index notes that the hand-offs in plans 001 to 009 address Submission as 011. Plan 010 refers to Submission as 011 too. Whichever of plans 010 and 011 merges second updates it while rebasing.

- A closed plan records what was true when it closed; the index explains the renumbering in one place.

**Considered:** editing every closed plan's references, set aside because it rewrites closed history for a number.

### 12. The work runs beside plan 010 without sharing anything live

**Decision:**

- **Its own worktree:** `../sarwa-take-home-011`, created from `main`, with its own `pnpm install` and native builds.
- **Its own server:** `PORT=4002 pnpm server`. The worktree's `apps/mobile/.env.local` points `EXPO_PUBLIC_API_URL` at it, at an address both devices reach, and `PORT=4002 pnpm market` drives it.
- **Its own Metro:** on port 8082.
- **Its own devices:** "iPhone 18 Pro (A)" and Pixel_10_Pro_A. Argent's cleanup always names them.
- **Shared files:** both plans change `plans/README.md`, `plans/000-approach.md`, `CLAUDE.md` and the `verify-on-device` skill. Whichever merges second rebases and keeps both changes.

- Plan 010's flows drop every socket on port 4000, and its checkout has its branch checked out, so sharing either would break both plans' checks.

**Considered:** waiting for plan 010 to finish, set aside because the two plans touch different code.

### 13. Where the pieces live

**Decision:**

| Piece | Home |
|---|---|
| `LANGUAGES` gains `ar`; `initI18n` builds its resources from `LANGUAGES`; the direction at launch and the language check on return | `core/i18n` |
| The ar-AE formatting locale, its FormatJS data, the isolates, the marks for composed lines and names | `lib/format` |
| `supportedLocales` gains `ar`; `supportsRTL: true` | `app.config.ts`, a native change that needs a rebuild |
| Arabic line heights; letter spacing only on number styles | `ui/theme` |
| Catalogs | `ar.json` next to each `en.json` and `es.json` |
| The language, formatting locale and direction as text | The gallery's Live data section |

## Design

### Formatting

- `FORMATTING_LOCALES` gains `ar-AE-u-nu-latn`, and `DEFAULT_FORMATTING_LOCALES.ar` points to it. A phone's Arabic tag, such as `ar-AE` or `ar`, doesn't match the tag, so `resolveLocaleSettings` gives the default.
- `polyfills.ts` loads FormatJS's `ar` plural rules and `ar-AE` number data. `ar-AE.js` is complete on its own, and FormatJS has no `ar-AE` plural rules file.
- `isRightToLeft(locale)` in `lib/format` decides whether a formatter isolates or marks its output, per Decision 4.
- Columns sized from the longest formatted value, such as the row's price column, measure the same strings, isolates included, and come out no wider than the widest Arabic price needs.
- `diffSlots` reads digits with `Number(character)`, so the rolling digits rely on Western digits in parts, which the tag guarantees.

### Direction at launch and on return

1. The entry file runs `initI18n` as now. Once the language is resolved, `syncLayoutDirection(language)` in `core/i18n` runs.
2. On iOS it only checks `I18nManager.isRTL` and logs a `warn` on a mismatch. On Android it pins `allowRTL` and `forceRTL`, and when the running direction differs it keeps the splash, stores the wanted direction and reloads, per Decision 5.
3. An `AppState` listener in `core/i18n` re-reads `getLocales()` on each return to the foreground. A changed language pins the new direction on Android, then reloads once.

### What mirrors, and what doesn't

| Element | In Arabic |
|---|---|
| Tabs | The order mirrors, with Stocks at the right. Tab icons follow each platform's own variants. |
| Stocks and Watchlist headers | The iOS large title at the right; Android's large app bar title 16 dp from the right edge. Plan 009's Outcome describes the bar's right-to-left title as sitting "at the end", which Task 6 confirms against this. |
| Detail header | iOS: the back button at the right, the star at the left, and the title centered, with the logo to the symbol's right. Android: the mirrored back arrow at the right, then the logo and the symbol, and the star at the left. |
| Row | The logo at the right, then the symbol with its watched star to the left; the name below, at the start, English names included. The price column at the left edge, with the stale clock on its right. The sparkline doesn't mirror (Decision 7). |
| Row and tile change | Reads from the right: ▲, then "+1.25%". |
| Biggest moves card | The title at the right, with "آخر 24 ساعة" at its end or on its own line. The rise tile at the right, the fall tile at the left. In a tile: the label at the right with its clock slot to the left, then the logo, the symbol and the change from the right, and the sparkline at the left, not mirrored. |
| Detail price | Starts at the right margin and reads left to right inside: "1,234.50 US$" (Decision 8). |
| Detail change line | From the right: ▲, +2.31 US$, (+1.25%), then the context label. |
| Identity line | From the right: "Apple Inc. · التكنولوجيا" (Decision 4). |
| High and low labels | "أعلى 188.02 US$" and "أدنى 181.20 US$", placed at their points, 16 points inside the chart's edges. |
| Time chip | Follows the cursor and doesn't mirror. Arabic has no short weekdays, so on 1W the chip widens, "الأربعاء 12:59 م", and keeps its 8-point clamp. |
| Range selector | Mirrors, with "1 ي" at the right, as Apple's guidance reverses a sequence that shows an order. |
| Stat tiles | The low at the top right, the high at the top left, the market cap at the bottom right and the volume at the bottom left. Labels and values start at the right. |
| About | The title at the right. The English description stays left to right and left-aligned, and its skeleton lines keep that shape. |
| Swipe | Runs toward the left and reveals the action at the right. A Watchlist row slides out to the left. On Android, a drag from the right screen edge goes to the system's back gesture. |
| iOS long-press | The system menu mirrors on its own. In the preview, the logo, the price and the change start at the right; the week's line doesn't mirror. |
| Android menu | Hangs from the row's end edge, now the left. |
| Status capsule and snackbar | The mark at the right of the text; wrapped text starts at the right. |
| Skeletons | Mirror with the layout, and the shimmer sweeps from the right, as it already does. |
| Focus order | Follows the reading order: the rise tile before the fall tile, the low before the high, then back, title and star. |
| Never mirrored | ▲ and ▼, logos, monograms, stars, the clock and warning glyphs, and the app mark. |
| Mirrored glyphs | Chevrons and back arrows. |

### Strings

The glossary, from the product-designer's review, in Modern Standard Arabic:

| English | Arabic |
|---|---|
| Stocks | الأسهم |
| Watchlist | قائمة المراقبة, or "المفضلة" if the Android tab label truncates at 200% on a 360 dp phone |
| Biggest moves · Past 24 hours | أكبر التحركات · آخر 24 ساعة |
| Biggest rise · Biggest fall | الأكثر ارتفاعًا · الأكثر انخفاضًا |
| No rises · No falls | لا توجد ارتفاعات · لا توجد انخفاضات |
| Watch · Unwatch · Remove, the swipe | إضافة · إزالة · إزالة |
| Add to Watchlist · Remove from Watchlist | إضافة إلى قائمة المراقبة · إزالة من قائمة المراقبة |
| Added · Removed, announced | تمت الإضافة إلى قائمة المراقبة · تمت الإزالة من قائمة المراقبة |
| Live · Connecting… · Reconnecting… | مباشر · جارٍ الاتصال… · جارٍ إعادة الاتصال… |
| You're offline · Can't reach the market · Couldn't refresh | لا يوجد اتصال بالإنترنت · يتعذر الوصول إلى السوق · تعذر التحديث |
| Try again · Open · Loading | إعادة المحاولة · فتح · جارٍ التحميل |
| About | عن الشركة |
| 24-hour low · 24-hour high | أدنى سعر خلال 24 ساعة · أعلى سعر خلال 24 ساعة |
| Market cap · 24-hour volume | القيمة السوقية · حجم التداول خلال 24 ساعة |
| H {{price}} · L {{price}} | أعلى {{price}} · أدنى {{price}} |
| , may be out of date | ، قد لا يكون السعر محدثًا |
| up · down · unchanged, spoken | بارتفاع {{percent}} · بانخفاض {{percent}} · دون تغيير |
| Past day … past 5 years | آخر 24 ساعة، آخر أسبوع، آخر شهر، آخر 3 أشهر، آخر سنة، آخر 5 سنوات |
| Last updated {{time}} | آخر تحديث: {{time}} |

- **Range labels:** Apple's Arabic abbreviations with Western digits and a no-break space, as its [Arabic Stocks guide](https://support.apple.com/ar-kw/guide/stocks/stc4cfc704df/2.1/mac/10.15) writes them: "1 ي", "1 أ", "1 ش", "3 ش", "1 س", "5 س". Every segment holds a digit, a space and a letter, so the segments stay equal in width. In Arabic, "س" also abbreviates an hour, so the screenshot review checks the year labels read clearly in context. Screen readers get full words.
- **Spoken ranges:**

  | Range | one | two | few | many | other and zero |
  |---|---|---|---|---|---|
  | Day | يوم واحد | يومان | {{count}} أيام | {{count}} يومًا | {{count}} يوم |
  | Week | أسبوع واحد | أسبوعان | {{count}} أسابيع | {{count}} أسبوعًا | {{count}} أسبوع |
  | Month | شهر واحد | شهران | {{count}} أشهر | {{count}} شهرًا | {{count}} شهر |
  | Year | سنة واحدة | سنتان | {{count}} سنوات | {{count}} سنة | {{count}} سنة |

- **Times and dates** come from ar-AE's `DateTimeFormat`: Arabic month names, "ص" and "م" for AM and PM, and Western digits.

### Microinteractions

No new motion. The swipe, the removal, the star and the rolling digits keep their tokens, and the swipe's direction and the shimmer's sweep already follow the layout direction. The `motion-designer` subagent isn't needed. The device check confirms each moment in Arabic, and the development log confirms the same haptics in the same order as in English.

### Spec changes

- [`ux-foundations.md`](../docs/design/ux-foundations.md): the "Spanish and right-to-left" sections and section 7 gain Arabic, covering the formatting, the number blocks, the composed lines, start alignment, the range labels and the chart's frame.
- [`tokens.md`](../docs/design/tokens.md): the Arabic line heights.
- [`docs/design/README.md`](../docs/design/README.md): the voice line gains Arabic.
- `CLAUDE.md`: the Text convention names Arabic and the isolates, the alignment rule follows Decision 8, and the Localization row lists record 0014.
- The `verify-on-device` skill gains how to open the app in Arabic and back:
  - on the iOS simulator, `launch-app` with `-AppleLanguages (ar) -AppleLocale ar_AE`, and Settings › Apps › Markets › Language for the language-change check;
  - on the emulator, `adb shell cmd locale set-app-locales <package> --locales ar-AE`, and the same with `en-US` to return.

### Gallery

The Live data section adds the resolved language, the formatting locale and the direction as text. The existing right-to-left sections stay, and in Arabic they show the app's own direction.

### Tests

- **`lib/format`:** exact ar-AE strings for prices, changes with the true minus, percentages, compact amounts, composed lines, identity lines and times; Western digits; the isolates and removed marks; no empty parts; English and Spanish output unchanged.
- **`core/i18n`:**
  - `resolveLocaleSettings` for `ar-AE`, `ar` and `he-IL`;
  - `syncLayoutDirection` checking on iOS, pinning and reloading once on Android, storing and clearing the wanted direction, retrying a rejected reload, and not looping;
  - the language check on return pinning before it reloads.
- **`src/i18n.test.ts`:** Arabic has English's keys once plural forms are grouped, each Arabic plural has all six forms, and the spoken ranges read correctly for 0, 1, 2, 3, 11 and 100.

### Hand-offs to plan 012

The README's "Try it in Arabic" steps, from the `verify-on-device` skill's commands and each platform's setting; the Arabic screenshots beside the English ones; and the note that the Arabic copy was written and reviewed by the agent.

## Tasks

0. Create the worktree and the branch from `main`, then save this plan as `plans/011-arabic-rtl.md` with status Accepted, with record 0014, record 0006's header row, plan 000's sequence and nice-to-haves, Submission moved to 012 in the index and the `perf-check` skill, and both indexes: `docs(plans): add 011-arabic-rtl`.
1. Checks before any code, on "iPhone 18 Pro (A)" and Pixel_10_Pro_A, through Argent's `debugger-evaluate` on the running app:
   - `DateTimeFormat` with `ar-AE-u-nu-latn` writes Western digits;
   - `I18nManager.isRTL` on Hebrew and Arabic simulators;
   - `getLocales()[0]` on the emulator after `cmd locale set-app-locales`.

   The results go in record 0014's Validation: `docs(decisions): record the Arabic checks`.
2. `feat(mobile): format numbers and dates for ar-AE with Western digits`: the locale, its data, the isolates and marks, and their tests.
3. `feat(mobile): add the Arabic catalogs`: every namespace, `LANGUAGES`, resources built from it, and the key and plural tests.
4. `feat(mobile): follow the app's language for the layout direction`: `supportsRTL`, `supportedLocales`, `syncLayoutDirection`, the check on return, and their tests; rebuild both platforms.
5. `feat(ui): add Arabic text styles`: line heights, letter spacing, start alignment, the rolling price's alignment and the identity line.
6. `fix(...)`: the review of every screen in Arabic on both platforms, one commit per fix, the chart's frame included. Light at the default size on every screen; the largest iOS size and 200% on Android on the text-dense screens; one pass in dark. The copy review on the same screenshots, with shorter terms where needed.
7. `feat(gallery): show the language and direction in Live data`.
8. Performance in English and Arabic, with the `perf-check` skill: ticks at rest, three Android release cold starts, and one release timing of a chart range's preparation in ar-AE on Android. Results go in this plan's Outcome.
9. `docs: add Arabic to the spec, the guide and the device checks`.
10. Screenshots, `/code-review` and the `standards-reviewer` side by side, fixes, and the Outcome with AI notes: `docs(plans): close 011-arabic-rtl with its outcome and AI notes`.

If a blocker doesn't fit this plan's size, the branch stays unmerged, `main` keeps English and Spanish, and plan 012's README lists Arabic as the next step.

## Acceptance criteria

**Arabic on screen**

- With the app's language set to Arabic, every screen and state shows Arabic and mirrors on both platforms:
  - Stocks loading, loaded, empty and failed;
  - the detail screen loaded, loading, failed, with a failed range and with a failed About;
  - the Watchlist empty and full;
  - the long-press menus and the iOS preview;
  - reconnecting, offline and "Couldn't refresh", in the iOS capsule and the Android snackbar;
  - stale marks, the route error view and the gallery.

  Only server content, the app's name and "US$" stay in English.
- Every digit is Western: prices, changes, percentages, market caps, volumes, the chart's labels and time chip, and the detail screen's times.
- A price reads "1,234.50 US$" and a change "+2.31 US$" or "−2.31 US$", with the true minus. A percentage reads "+1.25%". Each sign sits left of its digits, and no mark or isolate draws a glyph, adds width or is spoken. A market cap reads in Arabic order from the right, "2.95", then "ترليون", then "US$".
- The detail change line reads from the right as ▲, the amount, then the percentage in its parentheses, the same on both platforms. A row's change shows as "+1.25% ▲".
- The identity line reads from the right as "Apple Inc. · التكنولوجيا", including for a name with parentheses.
- Every one- or two-line text starts at the right: the row's symbol and name, the stat labels and values, and the tile labels. About's English description is the one left-aligned text. The identity line, the price and the change line share the 16-point right margin, within 1 point, on both platforms.
- The range selector shows six equal segments with "1 ي" at the right on both platforms, with nothing truncated at the largest iOS size or at 200% on Android.
- At the default and largest text sizes, in both themes, no Arabic mark is clipped: "إزالة", "أعلى", "الأكثر ارتفاعًا" and "جارٍ إعادة الاتصال…" show whole, the swipe labels fit one line at the default size, and the iOS preview keeps its proportions.
- No Arabic label truncates at the default size, and the copy review on screenshots has found nothing unclear or misfitting left.

**Behavior**

- Swiping a row toward the left reveals the action at the right, and the development log lists the same haptics, in the same order, as in English. On Android, a drag from the right screen edge goes to the system's back gesture.
- The chart and sparklines run left to right. The chart ends at the 16-point margin on the right, with its latest point clear of the edge, and scrubbing follows the finger.
- For one stock, the price is the same in the row, the tile, the preview, the header and the chart's labels, and a star set from any of them shows everywhere.
- Going from skeleton to content in Arabic shows no layout jump, on Stocks and on a cold deep link to a detail screen.
- TalkBack reads a row, the header and the range selector in Arabic, with the right plural forms, and says nothing for the isolates. On iOS, the accessibility tree carries the same Arabic labels.

**Direction and language**

- A fresh install on a phone set to Arabic goes from the splash straight into the mirrored app, with no direction reload in the log.
- On a phone in Hebrew, the whole app is English and left to right on both platforms, native parts included: the tab order, the back arrow, the app bar title, the range buttons and the menus. Android reloads at most once, behind the splash, and never on later launches.
- Changing the app's language from English to Arabic and back in either platform's settings, then returning, opens Stocks in the new language and direction, with the Watchlist unchanged. No frame mixes languages or directions, and no white frame shows in dark mode.
- The gallery's Live data reads `ar`, `ar-AE-u-nu-latn` and right to left.

**Unchanged**

- English and Spanish screenshots of the key screens match those taken before the plan, and their tests pass unchanged.
- In English and Arabic, ticks at rest render only the changed rows. Three Android release cold starts in Arabic stay within 10% of English, in the same session.
- Both devices end in English, left to right, in the light theme at the default text size.

## Verification

- `pnpm typecheck`, `pnpm lint` and `pnpm test` in the worktree.
- With the `verify-on-device` skill, on "iPhone 18 Pro (A)" and Pixel_10_Pro_A against the server on port 4002 and Metro on 8082: the screen review in Task 6, the swipe, the menus, the preview, scrubbing, and the reconnect states through `PORT=4002 pnpm market`; TalkBack on a row, the header and the range selector; the Hebrew check; and the language change on return, through each platform's setting.
- The performance checks with the `perf-check` skill, recorded in the Outcome.
- Screenshots of the key screens in Arabic on both platforms in the pull request, beside English.

## Risks

| Risk | Mitigation |
|---|---|
| iOS dates show Arabic-Indic digits, because Hermes on iOS ignores the numbering system | ar-AE's own data gives Western digits on iOS 26, and Task 1 checks it. If it fails, the app adds `@formatjs/intl-datetimeformat`, as record 0009 already provides for. |
| A platform draws the isolates, or a screen reader speaks them | Checked on device in Task 6. The fallback is a left-to-right mark at both ends of each value, which lays out correctly too. |
| Android's reload rejects at launch, before the activity exists | The call is awaited and caught, and retried once from the root layout's first effect, with the splash kept up throughout. |
| A device ignores the pinned direction, and the reload repeats | The wanted direction is stored before reloading. A second mismatch logs a `warn`, which the device checks catch, and carries on. |
| Arabic marks clip, or Arabic labels truncate | Arabic line heights from the start, checked at the default and largest sizes. Shorter terms where a label still doesn't fit. |
| Android's Arabic font lacks a weight, so 500 renders as regular or 600 as bold | Checked on the capsule, the app bar title, the card title, the swipe label and the buttons. A style that looks wrong takes the nearest weight that renders. |
| The Arabic copy reads unnaturally to a native speaker | The glossary builds on Apple's Arabic wording, the agent reviews every screen, and the pull request and README say who wrote and reviewed it. |
| The new formatters slow ticks or the cold start | Task 8 measures both in English and Arabic against English's numbers. |
| Plan 010 runs at the same time | A separate worktree, server, Metro and devices. Whichever plan merges second rebases and keeps both changes to the shared files. |

## Outcome

Arabic is the app's third language, formatted as ar-AE with Western digits on iOS and Android. Every namespace has an Arabic catalog, the gallery's included, with all six plural forms. Prices, changes and percentages read as left-to-right blocks inside right-to-left lines. The layout direction follows the app's language. Every screen was checked in Arabic on the iOS 27.2 simulator "iPhone 18 Pro (A)" and the Pixel_10_Pro_A emulator on API 37.

**What was built:**

- **Formatting,** in `lib/format`:
  - `ar-AE-u-nu-latn` is the one Arabic formatting locale, with FormatJS's `ar-AE` number data and `ar` plural rules.
  - In a right-to-left locale, prices, changes, percentages and plain numbers drop `Intl`'s marks and become left-to-right isolates.
  - Compact amounts isolate their figure and their currency, and keep their Arabic word in Arabic order: "2.95 ترليون US$".
  - `inReadingOrder` starts composed lines, such as "▲ +2.31 US$ (+1.25%)", with a right-to-left mark. `isolated` keeps English names whole inside Arabic lines.
- **Direction,** in `core/i18n/direction.ts`:
  - `syncLayoutDirection` checks the direction on iOS. On Android it pins it, and reloads once behind the splash screen when the run started in the other one, guarded by the direction it asked for in MMKV.
  - `watchLanguage` reloads when the app returns in another language, pinning the new direction first.
  - The root layout renders nothing while a reload is on its way.
- **Layout fixes** that the device review found:
  - iOS 26 puts the large title inside the list's scroll view, and React Native mirrors a right-to-left scroll view with a negative scale that the title doesn't undo, so its glyphs drew mirrored at the left. The lists under a large title now stay left to right and lay their content out right to left, through `largeTitleScroll` in `ui/navigation`.
  - The rolling price hugs its digits at the start, so it starts at the right margin.
  - About's English description, and its skeleton, stay left to right.
- **Catalogs:** Arabic for `common`, `markets`, `watchlist`, `asset-detail` and `gallery`, from the plan's glossary. Range labels are Apple's Arabic abbreviations, "1 ي" to "5 س", which a fetch of Apple's Arabic Stocks guide confirmed, years included.
- **Gallery:** Live data reads the language, the formatting locale and the direction.
- **Design:**
  - Aitor asked for the design system to gain Arabic variants. Version 78 adds a right-to-left Arabic example to each of its 10 cards that show text or numbers, and Arabic to the brand book's voice section.
  - It also fixes the bundle's change order and swipe in right to left, and the chart labels' inset.
  - The 20 PNG exports of those cards changed in place, as plan 000, section 4.2, allows until delivery.
- **Docs:**
  - the spec's Arabic sections, `tokens.md`, the design README, `CLAUDE.md` and record 0014;
  - the `verify-on-device` and `new-feature` skills;
  - Submission renumbered to plan 012.

**How it differs from the plan, and why:**

- **Decision 7:** the chart's container didn't need `direction: 'ltr'`. Victory's padding is in canvas coordinates, so the frame stays physical in Arabic. The device review confirmed it ends at the 16-point margin on the right.
- **Decision 8, line heights:** dropped. At the default size, the largest iOS size and 200% on Android, no Arabic mark clipped with the existing line heights, so taller lines would only have grown the rows. Record 0014 and `tokens.md` say so.
- **Decision 8, alignment:**
  - React Native's default alignment already starts short text at the right in Arabic, English names included, so only the rolling digits needed to hug their content.
  - About's English paragraph needed `direction: 'ltr'`, which the standards review caught.
  - `CLAUDE.md` and record 0014 describe this mechanism.
- **Task 5:** its planned commit folded into the reading-order commit and the two large-title fixes, since the large title had not been foreseen.
- **Decision 11:**
  - Plan 010 merged first and closed with its references to Submission as 011.
  - Closed plans keep their text, so the index's note now covers plans 001 to 010.
  - The branch was rebased onto `main` with plan 010, resolving one conflict in the plans index.
- **Task 8:** Aitor stopped the performance work after the ticks-at-rest and cold-start checks, so the release timing of a chart range's preparation in ar-AE wasn't run.
- **Non-goals:**
  - the plan left Arabic mockups out, and the design system's Arabic variants came in at Aitor's request;
  - the mockups canvas is unchanged.
- **A reload on return** shows a blank screen until the new run renders. The old screen isn't kept, because Fabric reads the newly pinned direction on its next layout, so it could half-flip before the reload lands.

### Verification

| Check | Result |
|---|---|
| Typecheck, lint, tests | Pass after the rebase onto plan 010: 878 tests, with English and Spanish expectations unchanged |
| Hermes `DateTimeFormat` in ar-AE | Western digits on both platforms; iOS drops the `nu` key and gets them from ar-AE's data |
| iOS direction without a pin | Right to left in Arabic, left to right in Hebrew, which shows English |
| Android direction | A fresh install in Hebrew reloads once behind the splash, then shows English left to right on every later launch |
| Language change on return | English to Arabic and back on Android reload once into Stocks, with no frame mixing languages or directions |
| Every screen in Arabic | Stocks, the Biggest moves card, the Watchlist and its empty state, the detail screen, the iOS preview and menu, the capsule and the snackbar, stale marks and the gallery, in light and dark, mirrored |
| Number blocks | Prices "1,234.50 US$", changes with their sign on the left, rows "+1.25% ▲", the identity line "Apple Inc. · التكنولوجيا", market caps in Arabic order |
| Largest text | No clipping at the largest iOS size or at 200% on Android; the tiles stack into one column |
| Swipe | Toward the left, revealing the action at the right; the log shows `swipeThreshold`, then `toggleOff`, as in English |
| TalkBack | Reads rows in Arabic; its utterance text carries the isolates, which are silent format characters, but the emulator plays no audio, so the speech itself went unheard |
| Devices afterward | Both in English, left to right, light, at the default text size |

**Performance,** on development builds for the React checks and the Android release build for the cold start, on Pixel_10_Pro_A with API 37, 2026-11-29:

| Check | English | Arabic |
|---|---|---|
| Ticks at rest, 10 seconds on Stocks | Only the changed rows' components render, 26.9 a second; React renders 7.6% of the time; RowPressable 0.55 ms each | The same components, 28.0 a second; 7.9%; RowPressable 0.54 ms each |
| Cold start, six runs each | Median 221 ms (215 to 449) | Median 236 ms (220 to 263), 7% more, within the 10% goal |

The emulator's timings are noisy: two English runs took over 400 ms in the second set.

### Reviews

- **`/code-review`** (high): seven nits, no blocking bug.
  - Fixed:
    - a negative compact amount's minus, and compact and plain numbers without a fixed direction, now isolated;
    - the retry flag, now reset after the app gives up;
    - the duplicated list of right-to-left languages, now derived from `lib/format`.
  - Answered:
    - the `warn` logs stay `warn`, since a direction that doesn't apply is a bug the device checks should catch, as the plan's Risks say;
    - the blank frame on a reload on return stays, for the reason above;
    - isolates in accessibility labels stay, since they're silent format characters; TalkBack's audio is still unheard.
- **`standards-reviewer`:** 16 findings.
  - Fixed:
    - About's alignment;
    - the alignment rule's wording in `CLAUDE.md` and record 0014;
    - the `new-feature` skill's catalogs, plurals and `largeTitleScroll` note;
    - literal bidirectional characters in source, now escapes;
    - the design README's exports table and the device skill's description;
    - the direction test's call order, plus a pending-return case;
    - plurals found from English's keys;
    - test helpers out of `core/i18n`'s index;
    - Expo's `reloadAppAsync`;
    - catalog import order;
    - one settings read in Live data;
    - the stored direction in `CLAUDE.md`'s state homes.
  - Answered in this Outcome: Decision 7's container, Task 5's commit, and record 0014's change after it was committed.

### AI notes

- **Agents and tools:**
  - **Before drafting:** the agent researched in the repository and checked FormatJS's ar-AE strings in Node.
  - **Plan reviews:** the `staff-engineer`, `product-manager` and `product-designer` subagents reviewed the draft in parallel.
  - **Implementation:**
    - Argent drove both devices: `debugger-evaluate` for the Task 1 checks, the React profiler for ticks at rest, and screenshots and the accessibility tree for the review.
    - A web-fetch agent confirmed Apple's Arabic range abbreviations.
    - Plan 009's headless Chrome tooling rendered the design system's cards locally for checking and export.
  - **Final reviews:** `/code-review` and the `standards-reviewer` ran side by side.
  - **Skills:** `write-plan`, `verify-on-device` and `perf-check`.
- **Suggestions accepted, changed or declined, and why:**
  - **Plan structure:** Aitor proposed one open-ended "nice to haves" plan to keep adding to. The agent recommended a closed plan per nice-to-have, with Arabic as plan 011 and Submission moved to 012, so each pull request keeps a fixed scope. Aitor agreed.
  - **The staff-engineer** found several wrong claims in the agent's draft, and all were fixed:
    - its bidi analysis was wrong: laid out with CoreText, `Intl`'s ar-AE price shows as "$US 1,234.50", and compact amounts broke;
    - Hermes on iOS drops the `nu` key, so the draft's date check would have passed for the wrong reason;
    - the app never kept the splash screen up, so the reload wasn't hidden;
    - iOS needs no pin;
    - `@expo/ui` hosts already follow the direction;
    - one Arabic number file is enough.
  - **The product-manager:**
    - found that plan 010's session had its branch checked out in the main checkout, which led to the separate worktree, server and Metro;
    - flagged that "س" can mean an hour, and the Watchlist's mixed terms;
    - flagged Submission's references across the plans;
    - pointed out that sectors were already translated, so the agent's draft non-goal was wrong.

    Its suggestion that Saudi phones would switch to the Hijri calendar didn't hold: the agent checked in Node and found Gregorian dates.
  - **The product-designer:**
    - predicted the rolling price at the left and the composed lines' order, both confirmed on device;
    - wrote the glossary, with Apple's "قائمة المراقبة" and range abbreviations;
    - proposed taller Arabic line heights, which the device checks found unnecessary.
  - **The final reviews:** see Reviews above.
- **Decisions Aitor challenged, and where each landed:**
  - **Priority:** once the core app was built, Aitor made the right-to-left language the first nice-to-have to pick up, ahead of its place as item 7. Plan 000's list now puts it first.
  - **Locale:** Aitor decided on Western digits, then on ar-AE as the only Arabic locale. When the draft still checked ar-SA dates to tell two causes apart, Aitor asked to care only about ar-AE, and the agent removed that check and criterion.
  - **Asked in plan mode:**
    - numbers follow ar-AE's conventions;
    - the plan checks its own performance;
    - the gallery is translated too;
    - no native speaker: the agent reviews the copy itself on screenshots, for sense and for fit.
  - **During the work:**
    - Aitor stopped the performance work as good enough after the ticks-at-rest and cold-start checks;
    - Aitor added the design system's Arabic variants;
    - Aitor asked for the reviews to wrap up early, then for the rebase onto plan 010 and the pull request.
- **AI mistakes caught:**
  - **The draft's bidi and date claims,** which the staff-engineer caught.
  - **Literal characters:** escapes written through the agent's tools became literal invisible characters in source. The standards-reviewer caught them, and they're escapes again.
  - **The large title:** the agent's first fix passed a style array to the lists, which Legend List and Reanimated flatten, and Unistyles warned. The device log caught it, and the fix moved into the lists' own styles.
  - **The design system:**
    - its first Arabic preview showed ".Apple Inc", because that card's helper didn't isolate names;
    - its Arabic chart labels clipped at the card's edge.

    The agent's render check caught both before publishing.
  - **Commands:** a cold-start loop failed once on zsh's word splitting, and the worktree's session guard blocked git with a custom `PATH`, so the agent drove the worktree by path instead.
