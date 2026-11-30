# Recording the demos

The captioned showcase and four platform demos run against a release build and a local mock market. Run one flow at a time against each market. Each platform demo intentionally disconnects its server near the end.

| Flow | Recording |
| --- | --- |
| `ios-english` | The captioned [Markets showcase](../../docs/design/exports/videos/markets-showcase.mp4) at the top of the project README |
| `demo-ios-english` | English demo on iPhone |
| `demo-android-english` | English demo on Pixel |
| `demo-ios-arabic` | Arabic demo on iPhone |
| `demo-android-arabic` | Arabic demo on Pixel |

## Prepare the device

Use an iPhone 18 Pro simulator or Pixel 10 Pro emulator at the default text size. Use English or Arabic (UAE) as the system language so the launcher and the app agree. Place Markets on its own launcher page, the first page on iOS or the second on Android. Open it once from the icon to clear the iOS update dot. The flow clears all Markets MMKV files on iOS, including the watchlist and saved layout direction. On Android it clears all Markets app data with `pm clear`, then warms the logo cache. Back up any Markets data you want to restore on that device.

Start the mock server with `pnpm server`. Build the app following the [release-build instructions](../e2e/README.md#running-them). For a separate mock on port 4134, set `PORT=4134` on the server and build with `EXPO_PUBLIC_API_URL=http://localhost:4134` on iOS or `http://10.0.2.2:4134` on Android. Pass the host address `MARKET_URL=http://localhost:4134` to the runner.

## Record

Run from the project root. Use the UDID or emulator serial from `pnpm exec argent run list-devices`.

```sh
pnpm exec argent disable video-watermark
pnpm exec node .argent/demo/run.mjs demo-ios-english <simulator-udid>
pnpm exec node .argent/demo/run.mjs demo-android-arabic <emulator-serial>
```

The runner targets the same device for gestures, appearance changes and app resets. Each flow waits for host CPU use below 20%, records from the launcher at a fixed status-bar time, and restores light appearance and the mock market afterward. Each successful run prints the path to its raw MP4 under `.argent/recordings/`. If a replay fails during a recording, retrieve the partial take with `pnpm exec argent run screen-recording-stop --udid <device>`.

## Export

Commit the five approved MP4s to the [video exports directory](../../docs/design/exports/videos/) and attach them to the submission PR for the README players.

The platform demos retain the platform gestures, starting with the home-screen launch and ending on Stocks after recovery. Keep the device centered with a 64 px outer margin on the 1080 px canvas. The final frame shows the app. Use the original chart direction when scrubbing in Arabic, where prices still run from oldest on the left to newest on the right.

Measure the status transitions in the take before cutting. Leave 1.75 s for Reconnecting, 1.50 s for Can't reach the market and 0.90 s for Live. Cut inside each state so its arrival and dismissal remain visible. Confirm the durations in the finished MP4, including the Arabic equivalents.
