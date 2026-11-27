---
name: new-feature
description: Scaffold a feature folder in apps/mobile/src/features that follows this project's conventions. Adds its public index.ts, a screen, English and Spanish catalogs registered for typed translation, and its route files. Use when a plan adds a feature area.
---

# New feature

A feature is a folder in `apps/mobile/src/features/` with one public entry, `index.ts`. Routes and other features import only that file, as the boundary rules in [`CLAUDE.md`](../../../CLAUDE.md#architecture-rules) require and ESLint enforces. `features/watchlist` is the smallest complete example.

## 1. Name it

- The folder is kebab-case, such as `price-alerts`, and is also the feature's i18next namespace.
- The catalogs export is the camel-case name plus `Catalogs`, such as `priceAlertsCatalogs`.

## 2. Add the files

```
features/<name>/
  index.ts             the feature's only public entry
  <Name>Screen.tsx     the screen the routes render
  locales/en.json      English strings
  locales/es.json      Spanish strings, with the same keys
  __tests__/           unit and component tests
```

- **`index.ts`** exports the catalogs and the screen, and anything else another feature may use:

  ```ts
  import en from './locales/en.json';
  import es from './locales/es.json';

  /** The feature's English and Spanish catalogs, registered as its i18next namespace. */
  export const priceAlertsCatalogs = { en, es };

  export { PriceAlertsScreen } from './PriceAlertsScreen';
  ```

- **The screen** renders its scroll view or list first, with `contentInsetAdjustmentBehavior="automatic"`, so the iOS large title collapses with it. Styles use Unistyles' `StyleSheet.create` with the theme tokens, and text comes from `useTranslation('<name>')`.
- **The catalogs** keep the same keys in both languages; `src/i18n.test.ts` checks them. Plurals use i18next's `_one` and `_other` suffixes, and Spanish may add `_many`.

## 3. Register the catalogs

`core` never imports a feature, so the app wires the catalogs at its entry:

- **`src/i18n.ts`:** add the feature to `featureCatalogs`, keyed by its namespace.
- **`src/i18next.d.ts`:** import the English catalog's type and add it to `resources`, so every key is type-checked.

## 4. Add the routes

- A route file in `src/app/` re-exports the screen from the feature's `index.ts`, such as `export { WatchlistScreen as default } from '@/features/watchlist';`.
- A screen that opens from both tabs gets a one-line route in each tab group, as `asset/[id]` does, so the tab bar stays visible and back returns to the tab.
- The group's `_layout.tsx` sets the screen's title with `useTranslation`.
- A new link goes in the table in the `verify-on-device` skill.

## 5. Add its components to the gallery

A component other screens or features reuse gets a section in the development-only gallery at `markets://gallery`:

- add `features/gallery/sections/<Component>Section.tsx`, built from `parts.tsx`'s `Section`, `Controls` and `StateButton`, with a control for each state that's hard to reach on the real screens, such as loading, offline, stale, empty or long Spanish text;
- render it in `GalleryScreen.tsx`, and add its strings to the gallery's catalogs.

## 6. Follow the conventions

`CLAUDE.md` holds the full list. The ones a new feature meets first:

- Import `core`, `ui`, `lib` and other features' `index.ts` only, and native controls only through `ui/native`.
- Every user-facing string, accessibility labels included, comes from the catalogs. Prices, percentages and dates go through `lib/format`.
- Styles use start and end, never left and right.
- Live quotes come from `QuoteStore`, never from React state or TanStack Query.

## 7. Check it

Run `pnpm typecheck`, `pnpm lint` and `pnpm test`, then check the screen and the gallery with the `verify-on-device` skill.
