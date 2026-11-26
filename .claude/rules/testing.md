---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "**/__tests__/**"
---

# Tests

Each layer uses the standard tool for its runtime, as described in the [testing record](../../docs/decisions/0008-testing.md).

- **App:** Jest with jest-expo for unit tests, and React Native Testing Library for components.
- **Mock server and contracts:** Vitest.
- **End to end:** Argent QA flows, committed to the repository and run on both platforms.
- **Query components as users meet them:** by role, label and text, the same labels the accessibility checks rely on. Use a test ID only when no accessible handle exists.
- **No network and no real time.** Inject the fake transport and the mocked API through providers, use fake timers, and seed every random source.
- **Cover the logic that matters:** decimal derivations and formatting boundaries, reconnection and ref-counting, chart transforms, and watchlist saving, loading and migration.
