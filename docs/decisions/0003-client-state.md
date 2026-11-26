# 0003: Client state with Zustand on MMKV

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-26 |
| Decided in | [000 Approach](../../plans/000-approach.md) |

## Context

The watchlist is the app's first piece of global client state: the starred stocks, shown in the Markets list, the detail screen and the Watchlist tab, and saved across launches.

## Decision

Global client state lives in Zustand, saved to MMKV through its `persist` middleware, starting with the watchlist.

## Why

- **Libraries solve generic problems; custom code only covers what is specific to this app.** Global client state is a generic problem, so it goes to a library. Live quotes are specific to this app, so they keep the custom store described in the [live data record](0002-live-data.md).
- **A global state library is adopted from the start.** Today the watchlist is the only global client state, but production apps keep adding more: settings, preferences, onboarding flags, recently viewed stocks. A library becomes necessary eventually, and adopting it now gives colleagues one established pattern to follow instead of a growing set of hand-written stores.
- **Zustand covers the watchlist in about 25 lines:**
  - a selector hook per row, so starring one stock re-renders only that row;
  - `getState` and `subscribe`, so the root layout keeps watched stocks subscribed on the stream from outside React;
  - the `persist` middleware, which saves on every change, loads at startup, and runs a `migrate` function when the saved data's `version` changes;
  - hooks for every read, so it works with React Compiler.
- **MMKV is the storage.** `persist` works with any storage that provides get, set and remove, so a three-function adapter plugs MMKV in. MMKV is synchronous, so saved stars are there on the first render. AsyncStorage was set aside because its asynchronous loading would make stars flicker on launch. Tests swap the adapter for an in-memory map. MMKV 4 needs Nitro Modules, a framework for fast native modules, and a development build, which the app already uses.
- **Its update model fits client state.** Zustand notifies subscribers through selectors, which suits state that changes when someone taps. The hot path, live quotes, runs through the custom store built for frequent updates.

## Alternatives considered

- **A custom store reusing the quote store's code** would avoid a dependency and expose the same hooks. But the code the two stores actually share is about 20 lines, saving and migrations would be hand-written and need their own tests, and each new piece of state would mean another hand-written store. It also breaks the rule above.
- **Legend State** has fine-grained reactivity built for frequent updates, built-in MMKV saving and a sync engine. It was discarded because of its version situation, explained in the Legend State note below.
- **Redux Toolkit** has the same capabilities and is the most familiar option in large codebases. It needs the most setup, with a slice, store, provider and typed hooks, and its usual saving package, redux-persist, has had no stable release since 2019.
- **Jotai** offers one derived atom per row and built-in storage atoms. It has no built-in migrations, and its atom-based model spreads state across many small pieces.
- **MobX** is mature and fine-grained, but observable classes and wrapped components are the biggest change in mental model, and saving needs a third-party package.
- **Valtio** uses mutable proxies, which are less common in React Native codebases, and saving needs extra code.
- **React Context** re-renders every consumer on each change, and saving and access outside React would be hand-written.
- **Reading MMKV directly through its hooks** would spread the storage key and data shape across every component. Per-row updates would also need one storage key per stock, which loses the list's order and makes the Watchlist tab scan all keys.
- **TanStack Query** fits only if the watchlist moves to the server.
- **Recoil** was archived by Meta on 2025-01-01.

### Legend State note: why neither version fits

| Release line | Status on npm | Last published |
|---|---|---|
| 2.x | Stable, npm's default tag | August 2024 |
| 3.x beta | Pre-release, recommended by its docs for new projects | July 2026 |
| 3.x "next" | Pre-release | November 2026 |

- **Version 2 covers every capability this app would use:** observables, components that redraw only the changed text, list helpers and MMKV saving. Version 3 adds a sync engine for remote data, a new main hook and rewritten TypeScript types, none of which this app needs. Version 3 also brings compatibility with React Compiler, which is a requirement rather than a feature, because new Expo projects enable the compiler by default.
- **Version 3 is ruled out** because pre-release dependencies are not used in production code. It has been in pre-release since May 2024.
- **Version 2 is not a good fit for a new project:**
  - It has had no release since August 2024, while React Native and React have moved on to 0.88 and 19.3.
  - Its usual pattern, wrapping components with `observer` and reading values during render, stops updating under React Compiler, which caches those reads.
  - Its automatic tracking mode is broken in React 19, according to the version 3 migration notes.
  - Using only its selector hook avoids those problems, because React Compiler doesn't cache hooks. That would mean working around the library's usual patterns in a codebase meant for a team.
- **AI agents know it less well**, and the version 2 and 3 APIs differ enough that generated code mixes them up.
- **Its main advantage doesn't apply here.** Redrawing text without re-rendering a component matters with thousands of on-screen updates, not with client state that changes on a tap. Live quotes already notify only the rows that changed.

Neither release line fits a new production codebase today, while Zustand is stable, actively maintained and compatible with React Compiler.

## Consequences

- New global client state, such as settings or preferences, follows the same pattern: a Zustand store saved through `persist`, with a version and migrations.
- MMKV 4 depends on Nitro Modules, like Unistyles, so both must agree on one Nitro version, as the [styling record](0005-styling.md) notes.

## Revisit when

- Legend State 3 reaches a stable release and the app needs its fine-grained updates or sync engine.
- The watchlist moves to the server, where TanStack Query would own it.
