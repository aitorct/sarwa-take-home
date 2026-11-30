---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "**/__tests__/**"
  - ".argent/e2e/**"
  - ".argent/demo/**"
---

# Tests

The [recording flows](../../.argent/demo/README.md) drive the captioned overview and platform demos on a named release device. They reset its watchlist and change the mock server's switches. Give each concurrent recording its own market and device. Run the four regression flows separately with `pnpm e2e`.

Each layer uses the standard tool for its runtime, as described in the [testing record](../../docs/decisions/0008-testing.md).

- **App:** Jest with jest-expo for unit tests, and React Native Testing Library for components.
- **The app's Jest setup:** two projects, the app's tests on jest-expo and the tooling tests, such as the lint test, on Node. The app project loads the same FormatJS polyfills as the app, Unistyles' mocks and the app's themes, Pulsar's published mock and Reanimated's test setup, and resolves Reanimated through `tooling/jest-resolver.js` for pnpm. The test script pins `TZ=UTC`, and date tests still pass an explicit `timeZone`.
- **Workarounds in that setup,** each explained where it lives in `jest.setup.js` and `jest.config.js`:
  - Gesture Handler's `jestSetup`, plus a no-op for its `installUIRuntimeBindings`, which throws under Worklets' resolver in 3.3; remove the no-op once the SDK's Gesture Handler is 3.5 or later.
  - A Skia mock that draws nothing, with one `skia-path` view per path, since Skia's own mock needs CanvasKit; test a path's shape through a recorder, not the canvas. It covers the elements the app draws: `Group`, `Path`, `Circle`, `Line`, `LinearGradient` and `DashPathEffect`, `rect` and `vec`, and `Skia.PathBuilder`, `Skia.Path.Interpolate` and `Skia.XYWHRect`. Add an element there when a component starts drawing it. Its elements are plain views, so a Skia element's hook can read React context in a test that it can't read on device, where a Canvas's children render through Skia's own reconciler: check such a component on device, as plan 009's skeleton shimmer needed.
  - A Victory Native stand-in that lays the points out on `explicitSize` and calls `renderOutside`, since Victory's d3 dependencies are ES modules Jest doesn't load. The chart's logic lives in pure modules tested directly: `resample`, `chartSeries`, `preparePoints` and `boundaryCrossed`.
  - A `NativeLinkPreview` mock that draws the link's children, since Jest's runtime isn't bridgeless and an iOS link with a menu or preview would render nothing.
  - d3's `.mjs` files compiled with jest-expo's Babel transform, so tests run the same d3 code as the app.
- **Mock server and contracts:** Vitest, with the defaults and no config file.
- **The mock server's tests** build the app through `testApp()` in `src/testing.ts`, with a fixed clock and a sleep that records each wait. REST tests use Fastify's `inject`; socket tests use `injectWS` after `await app.ready()`, with the message listener attached in `onInit`, so the heartbeat sent on connect isn't missed. The hub's frames, heartbeats and pings are called by hand, and fake timers stay away from `inject`, which they can hang.
- **The app reads `@markets/contracts` as TypeScript source,** compiled by jest-expo's transform; the guard in `src/core/api/contracts.test.ts` parses every fixture.
- **End to end:** Argent QA flows in `.argent/e2e/`, one per core journey, run with `pnpm e2e` on release builds of both platforms; [their README](../../.argent/e2e/README.md) says how they select elements and what they change. A changed flow passes twice in a row on each platform, the first run on fresh Argent services, as `argent-qa-e2e` requires. They select by label and the app's few test IDs; on iOS the runner reads the native view tree, so a row's spoken value isn't in its text, and Android leaves empty test views out of its tree.
- **Query components as users meet them:** by role, label and text, the same labels the accessibility checks rely on. Use a test ID only when no accessible handle exists.
- **No network and no real time.** Inject the fake transport and the mocked API through providers, use fake timers, and seed every random source.
- **The market in tests:** `createTestMarket()` in `core/market/testing.ts` wires the app's real logic to `FakeSocket`, `FakeAppState`, `FakeNetwork` and a fake `fetch`, and returns those fakes. Jest's modern fake timers fake `Date` and `performance`, so the stream, health, the capsule and TanStack Query share one clock. A `QueryClient` tested without its provider needs `mount()`, which resumes paused queries when the market is back online. Unmount with `cleanup()` before restoring real timers, or Query's cache cleanup gets a real timer and Jest doesn't exit.
- **Motion in tests:** Reanimated's Jest mock ends every timing at once and measures nothing on the UI thread, so a test checks a motion's outcome, not its frames, and a module that measures on the UI thread, such as the Watchlist's `measureSlot`, is mocked. Under `expo-router/testing-library`, `makeMutable` is an identity mock, so components create their shared values with `useSharedValue`. A UI-thread `requestAnimationFrame` loop started with `scheduleOnUI` runs on the fake timers too, while a `useFrameCallback` logs after the test ends when it unregisters on unmount, so a frame loop that stops itself is the easier one to test, as `useFadeIn` in `features/markets/skeleton` does. The frames are checked on device, as the `verify-on-device` skill describes.
- **Cover the logic that matters:** decimal derivations and formatting boundaries, reconnection and ref-counting, chart transforms, and watchlist saving, loading and migration.
