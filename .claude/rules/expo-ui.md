---
paths:
  - "apps/mobile/src/ui/native/**"
---

# Expo UI wrappers

`ui/native` is the only place that imports `@expo/ui/swift-ui` or `@expo/ui/jetpack-compose`. Features stay platform-agnostic, and a wrong-platform import can't crash the app. The reasons are in [plan 000, section 3](../../plans/000-approach.md#3-decision-native-chrome-shared-content).

- **One API per control.** Each wrapper exports one component and one props type. Features import the wrapper, never a platform file.
- **Universal components first.** When behavior differs by platform, the implementations live in `.ios.tsx` and `.android.tsx` files that share the props type.
- **Follow each platform's conventions.** Keep the controls' own native motion and feedback instead of layering custom animations on them.
- **Colors come from the theme.** Pass Unistyles tokens in, and set colors explicitly on Android, where dynamic color can otherwise override the brand.
- **Labels come from the catalogs.** Accessibility labels and visible text arrive through props, already translated.
- **When a control is missing or behaves differently on one platform,** fall back to a React Native component for that platform and record it in the plan.
- **Check the current API** with the `expo-ui` skill before writing a wrapper, because Expo UI changes between SDK releases.
