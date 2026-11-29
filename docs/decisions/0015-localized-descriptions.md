# 0015: Descriptions come in the app's language, asked for with Accept-Language

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-29 |
| Decided in | Its pull request, a small change made without a plan, as [plan 000, section 10](../../plans/000-approach.md#10-workflow-one-plan-one-pr) allows |
| Partly replaces | [0006](0006-localization.md), for its point that stock data stays in English, as far as descriptions go |
| Extends | [0010](0010-market-api.md), with a request header and a field on the detail; [0014](0014-arabic-rtl.md), for About's paragraph, whose direction now follows the language the server says it's in |
| Validated by | The mock server's REST tests and the device checks in its pull request |

## Context

About, on the stock detail screen, shows a short description of the company. The mock server sent each one in English, and [record 0006](0006-localization.md) left translating stock data out of scope as server content. After [plan 011](../../plans/011-arabic-rtl.md) added Arabic, every other piece of text on the detail screen read in the app's language. The description was the one paragraph still in English, pinned left to right in Arabic ([record 0014](0014-arabic-rtl.md), point 7). Aitor asked for the app to send its language and for the server to answer in Spanish and Arabic too.

The constraints:

- **The API stays additive.** [Record 0010](0010-market-api.md) lets version 1 gain fields, and the app validates every payload against `contracts`.
- **The app has one language per run.** It resolves English, Spanish or Arabic from the phone's preferred languages, and a language change reloads it (record 0014).
- **A paragraph aligns by its language.** Record 0014 lays out an English paragraph left to right inside the Arabic layout.

## Decision

The app sends its language as `Accept-Language` on every REST request. The server answers `GET /assets/:id` with the description in the best language it has, English when it has none of those asked for, and says which in a new field, `descriptionLanguage`. About lays the paragraph out in that language's direction.

- **The request:** `createApiClient` sends the app's catalog language, `en`, `es` or `ar`, on every request. It doesn't send the phone's list of preferred languages or the formatting locale.
- **The negotiation:** the mock server matches the header against English, Spanish and Arabic with [`@fastify/accepts`](https://github.com/fastify/fastify-accepts), by quality and with a region matching its language, so `es-MX` gets Spanish. No header, a wildcard or no match gets English. The detail also sends `Content-Language` and `Vary: Accept-Language`, so a cache or a log reads its language without the body.
- **The response:** `AssetDetail` gains `descriptionLanguage`, a language tag in any case, with optional subtags such as a region or an extension. The app reads a missing or malformed one as `en`, the language descriptions have always come in.
- **The layout:** About's paragraph takes its direction from `descriptionLanguage`, through `textDirectionOf` in `core/i18n`, as both its `direction` and its `writingDirection`. Arabic, and any other right-to-left language such as Hebrew or Persian, reads right to left and aligns at the right; English and Spanish read left to right. On iOS, `accessibilityLanguage` takes the same language, so VoiceOver reads an English description in an English voice inside the Arabic app.

## Why

- **`Accept-Language` is HTTP's header for this.** Set once in the client, it covers every endpoint, so a field localized later needs no change in the app.
- **The catalog language keeps the screen in one language.** A phone set to German, then English, runs the app in English. Asking for the phone's first choice could get German back inside English screens.
- **Negotiation is a generic problem.** Quality values, wildcards and regions are what `@fastify/accepts` handles, through jshttp's [`accepts`](https://github.com/jshttp/accepts) and `negotiator`, the negotiation Express 4 uses. Its version 5 supports Fastify 5.
- **The language travels with the text.** In the body, it stays beside the description in Query's cache, and About reads both from the same data.
- **The fallback is always text.** Every stock has an English description, so a request for a language the server lacks still gets one, labeled `en`.
- **Reading a missing field as English** follows `logoUrl`'s pattern in record 0010: one bad field never drops the detail, and a server from before this record still works.
- **The paragraph's direction comes from its language, not the layout's.** That keeps record 0014's rule. An English fallback in Arabic stays a left-aligned paragraph whose punctuation doesn't reorder. iOS aligns a paragraph that sets no alignment by the app's language, so `direction` alone left an English fallback aligned at the right; `writingDirection` aligns it by its own.

## Alternatives considered

- **A `lang` query parameter on `GET /assets/:id`:** it shows in URLs and logs. Set aside because each localized endpoint would declare it, and the client would add it per path.
- **The phone's full list of preferred languages:** it lets the server pick its own best match. Set aside because it could answer in a language the app's screens aren't in.
- **Parsing the header by hand:** a short function. Set aside because quality values and regions are what the library already handles and tests.
- **The `Content-Language` response header alone:** standard HTTP. Set aside because the client returns bodies, so the app would have to carry the header into the cache beside the data.
- **`description` as `{ text, language }`:** it keeps the two together. Set aside because it changes an existing field's type, where record 0010 keeps changes additive.
- **Detecting the script from the text:** it needs no new field. Set aside because it guesses what the server knows, and a description that opens with a brand name would guess wrong.

## Consequences

- **The mock server keeps every description in English, Spanish and Arabic,** side by side on each stock in `universe.ts`, so a missing translation fails the typecheck. They follow the English rules: one or two factual sentences, with no rankings or figures. Spanish is neutral for every region, like the catalog. Arabic is Modern Standard Arabic. It keeps brand names in Latin script, as the app writes company names. Each Arabic description starts with an Arabic word, because both platforms take a paragraph's direction from its first strong character. Latin names are joined by "و" rather than commas, so each stays its own run in reading order; a name ending in a neutral character, such as "Disney+", is followed by a left-to-right mark; and a hyphen inside one, such as "Coca-Cola", is followed by a word joiner, because iOS broke "Coca-Cola" across lines at the hyphen and showed the hyphen at the wrong end. The universe tests check each rule. The agent wrote and reviewed them, as it did the Arabic catalogs.
- **Company names stay as the companies write them.** Only descriptions are translated.
- **The app and the server keep their own language lists.** The app's are its catalogs, and the server's are the languages it has content in; `contracts` keeps `descriptionLanguage` an open tag rather than a shared set, so either list can grow alone.
- **The detail's query key doesn't include the language.** A language change reloads the app, and Query's cache lives in memory, so a cached detail is always in the running language. If the reload is refused twice, the app carries on in its old language, its descriptions included.
- **An English fallback is read with the Arabic voice on Android,** because React Native's [`accessibilityLanguage`](https://reactnative.dev/docs/accessibility#accessibilitylanguage-ios) is iOS only. The mock server has every description in every language, so the fallback doesn't reach the detail screen; the gallery shows it.
- **About's skeleton follows the layout,** since the description is expected in the app's language.

## Revisit when

- The detail's cache outlives a run of the app. Its query key then gains the language.
- A real content service replaces the mock server's descriptions. Its translations may lag its English, so the fallback becomes a state users see.
- Company names are localized. They then need the same language field.
