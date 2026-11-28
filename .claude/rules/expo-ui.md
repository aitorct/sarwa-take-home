---
paths:
  - "apps/mobile/src/ui/native/**"
  - "apps/mobile/modules/**"
---

# Expo UI wrappers

`ui/native` is the only place that imports `@expo/ui/swift-ui` or `@expo/ui/jetpack-compose`. Features stay platform-agnostic, and a wrong-platform import can't crash the app. The reasons are in [plan 000, section 3](../../plans/000-approach.md#3-decision-native-chrome-shared-content).

- **One API per control.** Each wrapper exports one component and one props type. Features import the wrapper, never a platform file.
- **Universal components first.** When behavior differs by platform, the implementations live in `.ios.tsx` and `.android.tsx` files that share the props type.
- **Follow each platform's conventions.** Keep the controls' own native motion and feedback instead of layering custom animations on them.
- **Colors come from the theme.** Pass Unistyles tokens in, and set colors explicitly on Android, where dynamic color can otherwise override the brand.
- **Icons in Compose components,** such as the Android row menu's, are Material Symbols vector drawables in `ui/native/icons/`, loaded through Metro as Expo UI's `Icon` documents. Expo UI's development-build parser ignores `autoMirrored`, so a directional icon ships its mirrored drawable and the wrapper picks it in right-to-left layouts.
- **Labels come from the catalogs.** Accessibility labels and visible text arrive through props, already translated.
- **When a control is missing or behaves differently on one platform,** render the platform's own component through a small local Expo module in `apps/mobile/modules/`. Host it in Expo UI's `Host`, and pin its Compose or SwiftUI dependencies to the versions Expo UI uses, as the Android range selector's `connected-button-group` module does. Fall back to a React Native component only when the platform has no such component. Record either in the plan.
- **A module that follows a React Native view,** as Android's `large-app-bar` follows its screen's list, takes that view's React tag as a prop and resolves it on the UI thread, retrying each frame until Fabric has mounted it, since a function call can arrive before either view exists. Compose stops observing a `graphicsLayer` block while its view is detached, so a Compose view that outlives a push and pop re-keys its content when it's attached again.
- **A local module changes native code,** so the app needs a rebuild on that platform, as the `verify-on-device` skill describes.
- **Check the current API** with the `expo-ui` skill before writing a wrapper, because Expo UI changes between SDK releases.
