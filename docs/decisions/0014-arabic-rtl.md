# 0014: Arabic with Western digits, in a layout that follows the app's language

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-29 |
| Decided in | [011 Arabic and right-to-left](../../plans/011-arabic-rtl.md) |
| Partly replaces | [0006](0006-localization.md), for the languages and the right-to-left decisions it left under Revisit when |
| Extended by | [0015](0015-localized-descriptions.md), for About's description, which now comes in the app's language and takes its own language's direction |
| Validated by | The checks in plan 011's first task |

## Context

[Record 0006](0006-localization.md) set English and Spanish, with a layout that is right-to-left-ready from the first commit, and left three decisions for the plan that adds a right-to-left language: the digits, the chart's direction, and what mirrors on its own. Plan 011 adds Arabic.

The constraints:

- **Numbers:** prices, changes and percentages are formatted by FormatJS's `NumberFormat` on both platforms, and dates by Hermes's own `DateTimeFormat`, as [record 0009](0009-number-formatting.md) explains. Every formatter takes one formatting locale, resolved at launch.
- **Text direction:** a React Native `Text` lays out with a natural base direction on iOS and first-strong on Android, so a string's first strong character decides how it orders.
- **Layout direction:** React Native reads it at startup. iOS takes it from the app's localization; Android takes it from the configuration's first locale, which may be a language the app has no catalog for.
- **Language changes:** iOS relaunches an app whose language changes in Settings. Android keeps it running, because `expo-localization`'s `allowDynamicLocaleChangesAndroid`, on by default, has `MainActivity` handle `locale` and `layoutDirection` changes itself.

## Decision

Arabic is the app's third language, formatted as ar-AE with Western digits, and the layout direction follows the language the app resolved:

1. **One Arabic formatting locale,** the tag `ar-AE-u-nu-latn`, for every Arabic phone, whatever its region.
2. **Numbers follow ar-AE's conventions:** "1,234.50 US$", "+2.31 US$", "+1.25%" and "2.95 ترليون US$".
3. **Prices, changes and percentages are left-to-right blocks.** In a right-to-left locale, `lib/format` drops the bidirectional marks `Intl` inserts and wraps each value in a left-to-right isolate, U+2066 to U+2069. A compact amount keeps the locale's right-to-left order, with only its currency isolated. A line composed of an arrow and values starts with a right-to-left mark, U+200F, and an English name inside an Arabic line goes in a first-strong isolate, U+2068 to U+2069.
4. **The direction follows the app's language.** iOS already derives it from the app's localization, and the app checks it. Android pins it with `I18nManager.allowRTL` and `forceRTL` and reloads once, behind the splash screen, when the running direction differs.
5. **A language change applies on return to the app:** the app reads the phone's locales again when it returns to the foreground, and reloads once if the resolved language changed, pinning the new direction on Android first.
6. **The chart and sparklines keep time flowing left to right,** and the chart keeps its physical frame, from the left screen edge to the 16-point margin on the right.
7. **Short text aligns to the layout's start, whatever its script,** which React Native's default alignment already gives; a box that sets `direction: 'ltr'`, such as the rolling digits, hugs its content at the start, and an English paragraph, such as About's description, sets `direction: 'ltr'`, so a paragraph aligns by its language. Arabic keeps the type tokens' line heights, which the device checks found clip nothing, and letter spacing stays on number-only styles.

## Why

- **One locale, one set of checks.** ar-AE has defaulted to Western digits since [CLDR 40](https://cldr.unicode.org/downloads/cldr-40). The `nu` key makes the choice explicit wherever an `Intl` object honors it. FormatJS's `NumberFormat` resolves the tag to `latn`, and Hermes's Java `DateTimeFormat` honors it on Android ([DateTimeFormat.java](https://github.com/facebook/hermes/blob/hermes-v260318099.0.5/lib/Platform/Intl/java/com/facebook/hermes/intl/DateTimeFormat.java)). Hermes's Apple `DateTimeFormat` drops it ([PlatformIntlApple.mm](https://github.com/facebook/hermes/blob/hermes-v260318099.0.5/lib/Platform/Intl/PlatformIntlApple.mm)), so iOS dates take Western digits from ar-AE's own data.
- **The locale's own conventions,** as Spanish's "1234,56 US$" already follows Spain's, with no special case in the formatter.
- **`Intl`'s bidirectional marks don't hold on screen.** Laid out with CoreText, FormatJS's ar-AE strings show as "$US 1,234.50" for a plain price, "$+2.31 US" for a signed change and "$US 2.31−" with the true minus sign: the trailing "$" is a European terminator with nothing strong after it, so it takes the paragraph's direction. An isolated value shows as "1,234.50 US$" in any paragraph. An isolate lives in the string, so it holds in a `Text` of its own, a nested `Text` or an interpolated catalog string, and it draws nothing. A line of only an arrow and isolated values has no strong character, so the leading mark gives it one.
- **The app's language, not the phone's.** Without the pin, an Android phone in Hebrew, which has no catalog, would show English in a mirrored layout. Pinning only on Android avoids a second JavaScript start on iOS after each language change. Expo's `reloadAppAsync()`, exported by `expo` 58, applies the pinned direction.
- **Return to the app is when a language change arrives** on Android, and one reload gives one clean state with no screen in a mixed language or direction. `expo-localization` 58 exports no locale listener, and re-reading on return follows [Expo's guidance](https://docs.expo.dev/versions/latest/sdk/localization/).
- **Time flows left to right** in many right-to-left finance apps, and the design spec decided it in plan 002.
- **Apple's [right-to-left guidance](https://developer.apple.com/design/human-interface-guidelines/right-to-left)** aligns one- and two-line text to the reading direction of its context, including text in another script, and aligns paragraphs by their language. Plan 011 planned taller Arabic line heights for its marks above and below and its deep descenders, but SF Arabic and Android's Arabic system font fit the existing ones at the default and largest text sizes, so taller lines would only have grown the rows.

## Validation

**Checks in plan 011's first task, passed on 2026-11-29,** on the iOS 27.2 simulator "iPhone 18 Pro (A)" and the Pixel_10_Pro_A emulator on API 37, in a development build with `supportsRTL` on and Arabic in `supportedLocales`, read through Argent's `debugger-evaluate`:

- **Dates:** Hermes's `DateTimeFormat` writes Western digits for ar-AE on both platforms: "26 نوفمبر، 2:31 م", "نوفمبر 2026" and "2:31 م".
  - On Android, `ar-AE-u-nu-latn` resolves with its `nu` key kept.
  - On iOS, it resolves to plain `ar-AE`, as the source review found, so iOS's digits come from ar-AE's own data. iOS's short weekday is "خميس" where Android and Node write "الخميس".
- **Plural rules:** FormatJS's `PluralRules` for `ar` gives zero, one, two, few, many and other for 0, 1, 2, 3, 11 and 100 on Hermes.
- **Direction on iOS:** with no pin, `I18nManager.isRTL` is true when the app runs in Arabic and false in Hebrew, where it shows English left to right. iOS follows the app's localization, so it needs no pin.
- **Direction on Android:** with the app's language set to Hebrew, which has no catalog, React Native reports a right-to-left layout and mirrors the English screens. The pin is needed.
- **Language change on Android:** after `cmd locale set-app-locales … ar-AE` while the app runs, the process keeps running and `getLocales()[0]` reports `ar-AE`. The screen half-flips: React Native's rows and tabs mirror, while the large app bar's title stays at the left, the text stays English, and each change shows its sign after its digits, as "5.81%+".

If dates had shown Arabic-Indic digits on a platform, the app would add `@formatjs/intl-datetimeformat`, as record 0009 provides for.

**Device review in plan 011, 2026-11-29,** on the same devices:

- **The number blocks:** the isolates and marks draw nothing on either platform. Prices read "1,234.50 US$", changes "−2.31 US$" with the sign on the left, composed lines from the right, and market caps in Arabic order with "US$" whole.
- **The direction:** Android pinned it on a fresh install in Hebrew with one reload, then never again; it applied a change between English and Arabic, both ways, on return to the app, with one reload and no mixed frame.
- **Line heights:** at the default size, the largest iOS size and 200% on Android, no Arabic mark clipped with the type tokens' line heights.
- **Screen readers:** TalkBack reads rows in Arabic; its utterance text carries the isolates, which are format characters with no sound. The emulator plays no audio, so the speech itself went unheard.

## Alternatives considered

- **Following the phone's Arabic region,** as Spanish follows Spain and Mexico, set aside because the app targets ar-AE only.
- **Arabic-Indic digits,** set aside for Western digits, which many Gulf finance apps keep.
- **US formats inside Arabic text,** "$1,234.50" and "$2.95T", set aside because Arabic would become the one language whose numbers don't follow its locale.
- **`numberingSystem: 'latn'` in each `Intl` factory,** set aside because Hermes on iOS ignores it too, and the tag keeps the choice in the locale.
- **`writingDirection: 'ltr'` on each number's `Text`,** set aside because React Native supports it only on iOS, and it can't reach a value inside an interpolated string.
- **A left-to-right mark at both ends of each value,** which also lays out correctly, kept as the fallback if a platform draws or speaks the isolates.
- **The phone's layout direction,** React Native's default on Android, set aside because a phone in a language without a catalog would mirror English.
- **An in-app language picker,** set aside because both platforms have a per-app language setting.
- **Mirroring the chart,** set aside by the design spec.

## Consequences

- Every formatted price, change and percentage in Arabic carries two invisible characters. Tests assert the exact strings, and columns sized from the longest formatted value measure them too.
- On Android, a phone in a right-to-left language without a catalog, or a change into or out of Arabic, costs one reload behind the splash screen. The wanted direction is stored before reloading, so a device that ignores it logs a warning instead of looping.
- On iOS 26, a scroll view under a large title stays left to right and lays its content out right to left, through `largeTitleScroll` in `ui/navigation`. iOS places the large title inside the scroll view, and React Native mirrors a right-to-left scroll view with a negative horizontal scale that the title doesn't undo, so the title's glyphs would draw mirrored at the left.
- Adding another right-to-left language takes its catalogs and its formatting locale; the layout direction and the number blocks both follow `isRightToLeft` in `lib/format`.

## Revisit when

- Hermes on iOS honors the numbering system, or the app adds `@formatjs/intl-datetimeformat`: the dates then rely on the tag on both platforms.
- The app adds another Arabic region or another right-to-left language.
- React Native applies a direction change without a reload.
