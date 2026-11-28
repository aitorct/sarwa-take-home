# 0009: Number and date formatting with FormatJS's NumberFormat, by locale

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-27 |
| Decided in | [003 Foundation](../../plans/003-foundation.md) |
| Validated by | The checks in plan 003 |

## Context

The app formats prices, changes, percentages, market caps, volumes and times through one module in `lib`, as the [localization record](0006-localization.md) decides. Three needs go beyond plain formatting: the detail header's rolling digits need the formatted number in parts, market caps need compact notation such as $2.87T, and changes need a sign that disappears when a value rounds to zero. Prices arrive as decimal strings, as the [numbers record](0007-numbers.md) decides, and must reach the screen without passing through a float.

The Hermes that React Native 0.88.1 ships, `hermes-v260318099.0.5`, implements only `getCanonicalLocales`, `Collator`, `DateTimeFormat` and `NumberFormat` ([Intl.cpp](https://github.com/facebook/hermes/blob/hermes-v260318099.0.5/lib/VM/JSLib/Intl.cpp)):

- `NumberFormat.prototype.formatToParts` is left out on iOS, and the iOS formatter ignores compact notation and `signDisplay` ([PlatformIntlApple.mm](https://github.com/facebook/hermes/blob/hermes-v260318099.0.5/lib/Platform/Intl/PlatformIntlApple.mm));
- on both platforms, `format` converts its input to a float, and there's no `formatRange` and no ES2023 rounding;
- there's no `PluralRules` or `Locale` on either platform.

## Decision

`@formatjs/intl-numberformat` replaces `Intl.NumberFormat` on both platforms and in Jest, loaded with `polyfill-force` before any app code. Its prerequisites, `Intl.getCanonicalLocales`, `Intl.Locale` and `Intl.PluralRules`, load through FormatJS's detection, as record 0006 describes for plural rules, so the devices always load the last two.

Numbers and dates format by locale, from a list of supported formatting locales that starts with en-US and es-ES. The device's locale is used when it's on the list; otherwise the default of the app's language is, es-ES for Spanish and en-US for English, so a German phone in English formats as en-US. Only the listed locales' data ships, one resolved locale drives numbers and dates alike, and times follow the device's 12- or 24-hour setting.

This partly replaces record 0006, by narrowing its point that numbers and dates follow the device's full locale: they follow it among the supported locales. 0006's header names this record, and the rest of 0006 stands.

## Why

- **It provides what Hermes lacks:** parts, compact notation, sign display and exact decimal input, to the current ECMA-402 specification.
- **One implementation everywhere.** iOS and Android format with the same code and the same locale data, so a price reads the same on both, and Jest runs the same `NumberFormat` the devices run.
- **Decimal strings stay exact.** FormatJS formats string input through its own decimal arithmetic, so rounding happens once, on the true value.
- **By locale, so a region is a change of data.** The module works with full locales from the start, so serving Mexico's 12,345.67 takes es-MX's data and one entry in the list, with no change to the formatters or their callers.
- **Two locales to start** keep the data small, about 100 KB per locale.
- **One resolved locale for numbers and dates** keeps every screen in one convention. They would mix if numbers followed the supported list and dates followed the device's region.
- **It is a polyfill of the standard.** The app calls `Intl.NumberFormat`; once Hermes implements the missing pieces on both platforms, removing the polyfill changes no app code.

## Validation

- Plan 003 renders a table of sample values on both platforms, in en-US and es-ES, covering parts, compact notation, signs and times, and compares it with the values its Jest tests expect. A device set to es-MX shows es-ES formatting. A timing row formats 1,000 prices to parts.
- **If a check fails:** a mismatch in numbers is fixed in the module and its tests; a gap in Hermes's `DateTimeFormat` adds `@formatjs/intl-datetimeformat` the same way, recorded here.
- **Results from plan 003,** on 2026-11-27, on the iOS 27.2 simulator and the Pixel_10_Pro emulator (Android 17, API 37):
  - **Numbers:** all 24 number cases match their Jest expectations on both platforms, on devices set to en-US, es-ES and es-MX. The es-MX device formats with es-ES, such as 1234,56 US$.
  - **Dates and times:** Hermes's own `DateTimeFormat` gives the expected times on both platforms, and the expected date and time on Android and in Spanish on iOS. In en-US, iOS words the date and time "Nov 26 at 2:31 PM", where Node and Android give "Nov 26, 2:31 PM". Aitor chose to keep each platform's own wording rather than add `@formatjs/intl-datetimeformat`, so the check accepts both forms, and iOS users see their system's.
  - **Spanish compact values:** 2,95 B US$ for a market cap in trillions, 350 mil M US$ for one in billions, and 48,2 M for a volume.
  - **Formatting cost:** formatting 1,000 prices to parts in a development build took about 31 ms in en-US and 20 ms in es-ES on iOS, and about 26 ms and 21 ms on Android. Plan 007 measures one range on a release build, and prepares the points in chunks if it takes longer than a frame.
- **Plan 007's result,** on 2026-11-28, on release builds: preparing one range's 239 points, each with its price, change, two percents, tone and time, took 41 to 70 ms on the Android emulator in en-US, more than a frame. The chart now prepares them in slices that stop after 8 ms, one per frame, the plan's first fallback with the slice set by time: the longest slice was 9.9 ms on iOS and 12.4 ms on Android, in en-US and es-ES. A range's text is complete 72 to 127 ms after the switch on iOS, and 186 to 286 ms on Android in en-US, up to 1.2 seconds in es-ES while the emulator's JavaScript thread also handled ticks; the scrub waits for it. Spanish formats about three times slower per point than English.

## Alternatives considered

- **Hermes's own `Intl`** would add no dependency, but the rolling digits, market caps and signs would each need hand-written formatting on iOS, and every price would pass through a float.
- **FormatJS's detection alone** would load the polyfill on both platforms too, because Hermes lacks `formatRange`, exact string input and ES2023 rounding on each. It would differ only in Jest, which would then test Node's `NumberFormat` instead of the one the devices run.
- **One fixed locale per language** gives the same output today with slightly less code, but serving a region later would mean changing the module rather than adding data.
- **More regional locales from the start,** such as en-GB, es-MX and es-419, would follow regional conventions now. Each adds about 100 KB of data, and adding one later is a change of data.
- **FormatJS's Hermes Intl SDK,** which FormatJS recommends for Hermes apps ([guide](https://formatjs.github.io/docs/guides/react-native-hermes)), installs twelve `Intl` APIs natively, backed by Rust. It ships as GitHub release archives wired in through CMake and `formatjs::installIntl(runtime)` before any JavaScript runs, with no stability label, and an npm install alone can't add it ([Hermes Intl guide](https://formatjs.github.io/docs/guides/hermes-intl)). In this project's generated native folders it would need a custom config plugin to maintain.
- **Formatting by hand** would put a generic, locale-heavy problem in custom code, against [the rule the stack follows](../../plans/000-approach.md#74-mobile-stack).

## Consequences

- **Locales outside the list use their language's default.** A phone set to Spanish in Mexico shows Spain's conventions, such as 12.345,67 US$ with a decimal comma, and a phone set to English in the UK shows US dates, such as Nov 26. Times follow each device's 12- or 24-hour setting, while system overrides of the number format, such as iOS's Number Format setting, don't apply.
- The polyfill also replaces `Number.prototype.toLocaleString`, and libraries that call `Intl.NumberFormat` get it too, which keeps their output consistent with the app's.
- Each supported formatting locale adds its data to the polyfill loader, about 100 KB.
- The polyfill is parsed at startup, so plan 000's startup goal covers it.
- `NumberFormat` instances are cached per locale and options, because constructing one is the expensive step.

## Revisit when

- Hermes implements `formatToParts`, compact notation and sign display on iOS, and exact string input and `formatRange` on both platforms.
- FormatJS's Hermes Intl SDK gains an Expo config plugin, which would move formatting to native code with no app changes.
- The app targets a region whose conventions differ from its language's default, such as Mexico's decimal point or India's lakh grouping: add that locale's data and its entry in the list.
