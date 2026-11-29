# 0006: Localization with i18next, RTL-ready

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-26 |
| Decided in | [000 Approach](../../plans/000-approach.md) |
| Partly replaced by | [0009](0009-number-formatting.md), for number and date formatting; [0014](0014-arabic-rtl.md), for the languages and the right-to-left decisions under Revisit when; [0015](0015-localized-descriptions.md), for descriptions, which now come in the app's language |

## Context

The app ships in English and Spanish, formats prices and dates for the user's locale, and should be ready to add a right-to-left (RTL) language later.

## Decision

Translation uses i18next with react-i18next and expo-localization, in English and Spanish, with a layout that is RTL-ready from day one.

- **Languages: English and Spanish.** One Spanish catalog serves every region, while numbers and dates follow the device's full locale: Spain writes `12.345,67`, Mexico writes `12,345.67`. Spanish strings often run longer than English, so rows, buttons and headers handle wrapping and truncation. That makes Spanish an early test of layout robustness.
- **Everything user-facing is translated**, including accessibility labels. A lint rule flags raw strings in JSX, so hard-coded text can't slip in.
- **One formatting module** handles prices, percentages, market caps and dates through `Intl` with the user's locale, starting from exact decimals at each asset's precision, as described in the [numbers record](0007-numbers.md). Prices stay in US dollars whatever the language, because these are US stocks.
- **Stock data stays in English.** Names and descriptions come from the server, and translating them is server content, out of scope.
- **RTL-ready from day one.** Supporting an RTL language is a nice-to-have, but these conventions apply from the first commit, so adding Arabic or Hebrew later builds on the existing layout instead of reworking it. They are written into `CLAUDE.md`:
  - styles use start and end, never left or right, and text alignment stays on its default;
  - directional icons such as chevrons and back arrows mirror, while logos, checkmarks and the chart do not;
  - horizontal animations and swipe directions flip with the layout direction;
  - prices and percentages stay left to right inside RTL text, so signs and digits don't reorder.

## Why

- **Translation is a generic problem, so it goes to a library.** Plurals, inserted values, fallbacks, device-language detection, catalog loading and files that translators can work with would all be hand-written otherwise.
- **Why i18next:**
  - most React Native developers and AI agents already know it, so colleagues and generated code stay consistent;
  - TypeScript catches a missing or misspelled translation key at build time;
  - each feature keeps its own catalog as a namespace, matching the feature folders;
  - its JSON catalogs import directly into translation platforms such as Crowdin or Lokalise;
  - the language can change at runtime without a restart. Changing the layout direction for right-to-left (RTL) languages still needs one, on both platforms.

## Validation

- **Plural rules check, passed in plan 003** on 2026-11-27. On the iOS 27.2 simulator and the Pixel_10_Pro emulator, screen readers read the range selector's spoken labels as "1 month" and "3 months" in English, and as "1 mes", "3 meses", "1 año" and "5 años" in Spanish, with FormatJS's `PluralRules` polyfill loaded on Hermes.

## Alternatives considered

- **Lingui** is the strongest alternative. You write English in the code and a command extracts it into catalogs, its runtime is smaller, and it uses the ICU message standard. It needs a build plugin and an extraction step in the workflow, and fewer people know it.
- **react-intl** follows the ICU message standard, but it is heavier and oriented toward the web.
- **Paraglide JS** compiles messages into typed functions, but it is built around web bundlers.
- **i18n-js** is minimal and appears in Expo's examples, but it lacks namespaces and typed keys.
- **typesafe-i18n** is small and its releases are slowing down.
- **Hand-written translation code** would cover a generic problem with custom code, against [the rule the stack follows](../../plans/000-approach.md#74-mobile-stack).

## Consequences

- **Plural rules check:** i18next's plurals depend on `Intl.PluralRules`, and support for it in Hermes, React Native's JavaScript engine, varies by version and platform. FormatJS's polyfill is loaded with its built-in detection before i18next starts, so it only applies where support is missing, together with locale data for each shipped language.

## Revisit when

- **Decisions for when an RTL language is added:**
  - **Digits:** Arabic's default digits depend on the region. Current locale data gives Western digits for Arabic with no region and in the UAE, but Arabic-Indic digits for Saudi Arabia and Egypt, and each platform ships its own copy of that data. Many Gulf finance apps keep Western digits everywhere, which `Intl` supports through its numbering-system option.
  - **Chart direction:** many RTL finance apps keep time flowing left to right on charts. The plan that adds the RTL language decides.
  - **What mirrors on its own:** native stack headers and Expo UI's SwiftUI and Compose controls follow the layout direction automatically. Custom rows, the chart overlay and gestures need checking.
