# 0008: Testing with Jest, React Native Testing Library, Vitest and Argent flows

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-26 |
| Decided in | [000 Approach](../../plans/000-approach.md) |

## Context

The realtime logic, the components, the mock server and the core journeys each need tests, on both platforms. Agents already check their work on device with Argent, as described in [plan 000, section 9](../../plans/000-approach.md#9-ai-setup-committed).

## Decision

Each layer uses the standard tool for its runtime:

- Jest with jest-expo for the app's unit tests, and React Native Testing Library for its components;
- Vitest for the mock server and contracts;
- Argent QA flows for the core journeys end to end, on both platforms.

## Why

- **jest-expo** is Expo's official Jest preset and is versioned with the SDK: Expo SDK 58 bundles 58.0.15. It mocks native modules out of the box, and React Native's own tooling is built around Jest.
- **React Native Testing Library** tests components the way users meet them, through visible text, roles and labels rather than implementation details. Those are the same labels the accessibility checks rely on.
- **Vitest** fits the mock server and contracts, which are plain Node and TypeScript. They need none of React Native's transforms, and it runs fast.
- **Argent QA flows** come out of the verification loop itself. A path an agent walks to check a feature on device is recorded once and committed as a replayable flow, so one tool covers checking on device, profiling and regression tests.

## Alternatives considered

- **Vitest for the app** would mean one test runner everywhere, but React Native and Expo's presets are built around Jest, so the app would lose the official native-module mocks.
- **Maestro** is the strongest alternative. Its flows are simple YAML, they run on both platforms, and Expo documents running them in EAS Workflows. Adopting it would add a second device tool next to Argent, which the agents already use to check their work.
- **Detox** is gray-box and synchronizes with the app, but it needs native build configuration and a dedicated test runner, the heaviest setup of the end-to-end options.

## Consequences

- The end-to-end tests depend on Argent, which is newer and less widely known than Maestro.
- The flows run on the iOS simulator and the Android emulator, the same baseline as the performance goals.
- Unit and component tests run without a device or a network, against a fake transport.

## Revisit when

- End-to-end tests need to run in CI on every pull request. Running them there is then weighed against Maestro, which Expo documents for EAS Workflows.
