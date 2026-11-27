---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "**/__tests__/**"
---

# Tests

Each layer uses the standard tool for its runtime, as described in the [testing record](../../docs/decisions/0008-testing.md).

- **App:** Jest with jest-expo for unit tests, and React Native Testing Library for components.
- **The app's Jest setup:** two projects, the app's tests on jest-expo and the tooling tests, such as the lint test, on Node. The app project loads the same FormatJS polyfills as the app, Unistyles' mocks and the app's themes, Pulsar's published mock and Reanimated's test setup, and resolves Reanimated through `tooling/jest-resolver.js` for pnpm. The test script pins `TZ=UTC`, and date tests still pass an explicit `timeZone`.
- **Mock server and contracts:** Vitest.
- **End to end:** Argent QA flows, committed to the repository and run on both platforms.
- **Query components as users meet them:** by role, label and text, the same labels the accessibility checks rely on. Use a test ID only when no accessible handle exists.
- **No network and no real time.** Inject the fake transport and the mocked API through providers, use fake timers, and seed every random source.
- **Cover the logic that matters:** decimal derivations and formatting boundaries, reconnection and ref-counting, chart transforms, and watchlist saving, loading and migration.
