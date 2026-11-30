# QA flows

The app's four core journeys from [plan 000, section 8](../../plans/000-approach.md#8-quality-and-verification), as Argent end-to-end flows that run on the iOS simulator and the Android emulator. [Plan 010](../../plans/010-qa-performance.md) explains how they were built and what each check proves.

| Flow | Journey |
|---|---|
| `qa-stocks-live` | Stocks loads with the Biggest moves card and logos, and prices change within a few seconds |
| `qa-detail-ranges` | Open Apple, switch through every range, and scrub the 1D chart |
| `qa-watchlist-star` | Star Microsoft from the list, see it on its detail screen and in the Watchlist, and remove it there |
| `qa-market-reconnect` | Lose the market, see "Reconnecting…" and "Can't reach the market" with every row stale, then bring it back and see prices resume |

## Running them

They check the app as it ships: a release build of this checkout on the device, which reads the mock server on port 4000 (`pnpm server`), with the device in English. They were written on development builds and pass there too, though now and then a development build misses Argent's near-instant tap on the first screen after a launch, which a release build hasn't.

```sh
# Once per change to the app, from apps/mobile: a release build on each device
pnpm exec expo run:ios --device <udid> --configuration Release --no-bundler
pnpm exec expo run:android --device <AVD name> --variant release --no-bundler

pnpm e2e --platform ios        # every flow on the booted iOS simulator
pnpm e2e --platform android    # every flow on the running Android emulator
pnpm e2e --platform ios --device <udid>                          # when several simulators are booted
./node_modules/.bin/argent e2e run qa-detail-ranges --platform android   # one flow
```

A run prints each failing step with a screenshot of the screen, and exits with a non-zero code when any flow fails. The flows run in any order: each one starts the app itself and depends on no other.

## What they change

- **The mock server's switches.** Each flow turns every switch off first, through [`scripts/market-reset.mjs`](scripts/market-reset.mjs), so a run that stopped halfway never leaves the market failing for the next one. `qa-market-reconnect` takes the market away with [`scripts/market-down.mjs`](scripts/market-down.mjs), which fails every request and drops every socket while the server keeps running, then turns the switches off again. The scripts call the routes `pnpm market` uses, and read `MARKET_URL` for a server on another port. Every app connected to the server sees the outage, so run the flows on one device at a time.
- **The watchlist.** `qa-watchlist-star` unstars Microsoft first if an earlier run left it starred, and ends with it removed. Other watched stocks stay as they are.

## How they find things

For a separate local market, put `MARKET_URL=http://localhost:<port>` in the ignored `.argent/.env.local` and build the app for that server. On Android the app reaches the host through `10.0.2.2`. The QA scripts run on the host.

- **By label, in English:** a row by its spoken name, such as `^Apple Inc\., AAPL`, anchored so a Biggest moves tile for the same stock never matches; each range by its button, `1W` on iOS and `1 week` on Android; the detail screen by its chart's label, `Price chart, past week`.
- **By the app's test IDs** where a label can't say it: a row's `logo-<id>-image`, `watched-star` and `stale-mark`, scoped to the row with `within`.
- **A price change** is proven by the last digit's parity: the price is seen ending in an even digit, then in an odd one, which a price that never changed can't do.
- **The scrub** is the one raw gesture: a press, a 400 ms hold and a drag, with the release as a separate step, so the header's scrubbed time is checked while the finger holds.

The screens tick with live prices and never hold still, so each flow's `idle` waits report that they didn't settle. Every step after them waits on a label instead.
