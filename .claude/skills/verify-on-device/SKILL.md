---
name: verify-on-device
description: Build, launch and check the Markets app on the iOS simulator and the Android emulator with Argent. Starts Metro and the mock server, rebuilds when native code changed, opens a screen by deep link, reaches server states through the mock server's switches, and checks it by screenshot and accessibility tree, in light and dark and in English and Spanish. Use for every plan's device checks and the pull request's screenshots.
---

# Verify on device

The definition of done in [`CLAUDE.md`](../../../CLAUDE.md) checks every change with Argent on an iOS simulator and an Android emulator, with screenshots of both in the pull request. This skill is the procedure for this app. Argent's own skills cover its tools in depth: `argent-device-interact`, `argent-react-native-app-workflow`, `argent-metro-debugger` and `argent-screen-recording`.

## 1. Devices

- Call `list-devices` and use the iPhone 18 Pro simulator on iOS 27.2 and the `Pixel_10_Pro` emulator on API 37 that earlier plans used, unless the change needs another device. Start a stopped one with `boot-device`. The Android build takes the AVD name, `Pixel_10_Pro`; Argent's tools take its serial, such as `emulator-5554`.
- The app is `com.aitorct.markets` on both platforms.

## 2. Metro

- Run `nvm use` before any `pnpm` command: pnpm needs the Node version in `.nvmrc`.
- Call `debugger-status` with each device's id to see where things stand:
  - `connected`: Metro is running and the app is attached, so it's installed and running.
  - `no_app_connected`: Metro is running, but the app isn't attached. Start it with `launch-app` or `restart-app`. On Android, run `adb -s <serial> reverse tcp:8081 tcp:8081` first.
  - `metro_not_running`: start Metro in the background from `apps/mobile` with `pnpm exec expo start`. Never set `CI=1` for Metro, because it turns off file watching.
- After adding or removing a dependency, restart Metro with `--clear`, linking a workspace package such as `@markets/contracts` included. pnpm's folder names change, and a running Metro neither sees the new link nor drops the old names, so the app shows "Unable to resolve module".
- The development client reopens the Metro address it last loaded: the Mac's network address, or `localhost:8081` on Android through `adb reverse`. To switch, open `markets://expo-development-client/?url=<encoded address>`, then `restart-app`: switching inside the running app can stop with Reanimated's "runtime not ready" error.

## 3. Mock server

The app's data comes from the mock server in `apps/mock-server`. Its [README](../../../apps/mock-server/README.md) lists its flags and switches.

- **Start it** if `curl -sf http://localhost:4000/health` fails: from the repository root, run `pnpm server` in the background, with its output in a new log file in the session's scratchpad for each start, so a restart doesn't overwrite the last one. Wait for it with `curl -sf --retry 30 --retry-connrefused --retry-delay 1 http://localhost:4000/health`, which retries until the server answers. Its banner names every switch that's on, flags from the shell or `apps/mock-server/.env` included.
- **Stop it** with `pkill -INT -f "node --watch src/main.ts"`. Switches changed at runtime don't survive a stop or a reload after a file change: the server starts again from its flags.
- **Each device reaches it** without setup, as plan 004's probe found:

  | Device | Host | Note |
  |---|---|---|
  | iOS simulator | `localhost`, `127.0.0.1` or the Mac's network address | The simulator shares the Mac's network |
  | Android emulator | `10.0.2.2` or the Mac's network address | Airplane mode cuts both. `localhost` works only after `adb -s <serial> reverse tcp:4000 tcp:4000`, which airplane mode doesn't cut, so checks of "You're offline" stay on these two |

  The server logs `Socket opened` when the app connects and `Socket closed` when it leaves, and `LOG_LEVEL=debug` adds a line for every request.
- **The app picks its host** in `core/config`, in this order:
  1. `EXPO_PUBLIC_API_URL` from `apps/mobile/.env.local`, which is inlined at bundle time, so restart Metro after changing it;
  2. the host of Expo's dev server, which becomes `10.0.2.2` on the emulator when the development client was opened through `adb reverse`;
  3. with no dev server, `localhost` on iOS and `10.0.2.2` on Android.

  Development builds log the URL they use at startup. `EXPO_PUBLIC_LOG_LEVEL=debug` also logs each socket's close code.
- **Check connection states in the gallery's "Live data" section,** at `markets://gallery`: it shows the stream, health, the capsule's message with a timestamped log in UTC, two queries and five live quotes, with controls to hold the quotes, refresh, reconnect, post "Couldn't refresh" and set the full-screen flag. Wait on its text with `await-ui-element`, such as `Capsule:` containing `Reconnecting`. The emulator's clock can run behind the Mac's, so compare times within one device.
- **On Android, opening a deep link pauses and resumes the app,** which closes the stream and reopens it, so a connection state's timing starts again from the link.
- **Reach a state** through `pnpm market`, with no restart that would drop the socket. The README's table maps each server-dependent state in `docs/design/ux-foundations.md` to its switch:
  - `pnpm market switches '{"fail":["history:1W"]}'` sets the switches, replacing them whole;
  - `pnpm market disconnect` drops every socket, as a lost network would;
  - `pnpm market tail AAPL --seconds 10` prints what the socket sends, then sums it up, and says when nothing arrived or the socket was refused;
  - stopping the server reaches the reconnecting and "Can't reach the market" states, and starting it again returns to live.
- **When done,** follow the end of step 6.

## 4. Build or reload

| What changed | What to do |
|---|---|
| JavaScript or TypeScript only | Nothing: Fast Refresh applies it. Use `restart-app` for a clean start. |
| A native dependency, `app.config.ts`, a config plugin, or a module in `apps/mobile/modules/` | Rebuild that platform. |

A fresh session can't tell from the files whether the installed build is current. Build a platform when `launch-app` reports that the app isn't installed, or when the app starts with an error about a missing native module, such as one that isn't registered.

Run the builds from `apps/mobile`. Write each build's output to a log file and check the exit code, because piping a build through `tail` hides a failure.

- **iOS:** `CI=1 pnpm exec expo run:ios --device <udid> --no-bundler > <log> 2>&1; echo "exit=$?"`
- **Android:** set `ANDROID_HOME=$HOME/Library/Android/sdk` and `JAVA_HOME` to Android Studio's runtime, `/Applications/Android Studio.app/Contents/jbr/Contents/Home`. Then run `CI=1 pnpm exec expo run:android --device <AVD name> --no-bundler > <log> 2>&1; echo "exit=$?"`, and reconnect Metro with `adb -s <serial> reverse tcp:8081 tcp:8081`.
- **Xcode error 65, "malformed or corrupted precompiled file",** after a dependency change: delete the app's `Markets-*` folder in `~/Library/Developer/Xcode/DerivedData/` and rebuild.

Two prompts appear the first time:

- iOS asks "Open in “Markets”?" the first time a `markets://` link opens. Tap Open.
- Android debug builds ask for nearby-devices access for the development launcher. Allow it.

## 5. Open the screen

Open screens with `open-url` rather than by tapping through the app. A link that starts a development build that isn't running opens Expo's development launcher first: tap the server under Recently opened, and the app opens the link once it loads.

| Link | Screen |
|---|---|
| `markets://` | Stocks |
| `markets://watchlist` | Watchlist |
| `markets://asset/<id>` | Detail, in the tab that's open; a cold start opens it in Stocks |
| `markets://gallery` | The component gallery, in development builds: each shared component in all its states |

Each plan that adds a route adds its link here.

## 6. Check

Start with `restart-app` on each platform, so no state from an earlier session remains in memory, such as a sample left showing by a development screen. Then, on each platform:

1. **Screen and accessibility tree,** on the changed screens and on the plan's sections of the gallery, in each state their controls reach. Interaction tools return both. Check the plan's acceptance criteria against them: labels as screen readers read them, roles, selected states, and frames. Frames are fractions of the screen, so multiply them by the screen's size in points or dp to check a 44-point or 48 dp touch target.
2. **Logs.** `debugger-log-registry` with the `warning` and `error` levels shows no new entries.
3. **Light and dark.** The app follows the system appearance while it runs.
   - iOS: `xcrun simctl ui <udid> appearance dark`, and `light` to return.
   - Android: `adb -s <serial> shell cmd uimode night yes`, and `no` to return.
4. **Spanish.**
   - iOS: `restart-app` with `launchArgs: ["-AppleLanguages", "(es-ES)", "-AppleLocale", "es_ES"]`. Restart without them for English.
   - Android: `adb -s <serial> shell cmd locale set-app-locales com.aitorct.markets --locales es-ES`, then `restart-app`. `--locales ""` returns to the device's language.
5. **Measurements.** `screenshot` with `scale: 1` keeps full resolution: 3 pixels per point on the iPhone Pro simulators, and `adb shell wm density` divided by 160 pixels per dp on Android.
6. **Motion.** Record it with `argent-screen-recording`. Haptics can't be felt on a simulator or an emulator, so say which ones went unchecked.

When done, in this order:

1. `pnpm market reset`, while the server still runs;
2. stop the server, only if this session started it;
3. leave both devices in light mode and English, with airplane mode off.

## 7. Report

- Keep full-resolution screenshots of each changed screen on both platforms, named `<screen>-<platform>-<theme>.png`, for the Verification table in the pull request. Save them in the session's scratchpad, outside the repository; Argent's own recordings land in `.argent/recordings/`, which git ignores.
- Report what was checked, on which devices and OS versions, and what couldn't be checked.
