# Mock server

A simulated market of 40 US stocks that the app reads over REST and a WebSocket, the same way it would read a real provider. [Record 0010](../../docs/decisions/0010-market-api.md) describes the API, and [plan 004](../../plans/004-contracts-mock-server.md) how the market works.

## Running it

From the repository root, after `nvm use` and `pnpm install`:

```sh
pnpm server        # the server, restarting when a file changes
pnpm ios           # in another terminal, so stopping the server leaves Metro running
```

`pnpm dev` starts the server and Metro together. Metro then runs without a terminal of its own, so its key commands, such as `r` to reload, are off.

Press Ctrl+C to stop a foreground server. For a background server, find its listener with `lsof -nP -iTCP:4000 -sTCP:LISTEN`, substituting the port you started. Get the watcher's PID with `ps -o ppid= -p <listener-pid>`. Check that `ps -p <watcher-pid> -o command=` shows `node --watch src/main.ts`, then stop it with `kill -INT <watcher-pid>`.

`curl -sf --retry 30 --retry-connrefused --retry-delay 1 http://localhost:4000/health` waits until the server answers.

The banner lists the addresses to reach the server, the Android emulator's `10.0.2.2` included, the seed, and every flag that isn't at its default. When a failure switch is on, it says so.

## The market

Each price is a function of the seed and the time, anchored at 2026-11-01, so a restart or a reload shows the same prices and history for the same moment. Every machine with the same seed shows the same market. Each stock ticks at irregular times, about every 0.4 seconds for the largest and every 1.5 seconds for the smallest. Each range of history samples one series per stock, so overlapping ranges agree, and every range ends at the live price.

## Logos

Each stock's `logoUrl` points to its company's icon in [`logos/`](logos/): one square, opaque 256-pixel PNG per company: the company's own icon, or its published logo where its website serves no usable icon, as [record 0013](../../docs/decisions/0013-company-logos.md) describes. [`logos/SOURCES.md`](logos/SOURCES.md) records where each was found and when. The logos identify the companies and belong to their owners; the prices beside them are simulated. Each file is named with its content's hash, so a changed icon reaches the app under a new URL while caches keep the current one.

## Flags

Set them in the shell, such as `FAIL=history:1W pnpm server`, or in `apps/mock-server/.env`, which git ignores. Flags set in the shell win.

| Flag | Default | What it does |
|---|---|---|
| `PORT` | `4000` | The port |
| `HOST` | `0.0.0.0` | The interface; every interface, so a phone on the same network can reach the server. `127.0.0.1` keeps it local |
| `LOG_LEVEL` | `info` | `debug` adds a line for every request |
| `SEED` | `105` | Another seed gives another market |
| `TICK_RATE` | `1` | Multiplies how often prices tick, up to 20; history doesn't change |
| `LATENCY_MS` | `150` | Each REST response waits between half and one and a half times this; logos don't wait |
| `FAIL` | | Targets that answer 503: `list`, `detail`, `history`, `history:<range>`, `stream`, `logos` or `*`, comma-separated |
| `DELAY` | | Milliseconds added to a target's latency, such as `list:5000,history:1D:3000` or `logos:3000` |
| `HIDE` | | Asset ids that disappear from the market, or `*` for all of them |
| `STALL` | `0` | `1` keeps every socket open but sends nothing, heartbeats included |
| `CHAOS` | `0` | `1` drops connections now and then, and loses some quote frames |
| `CHAOS_DISCONNECT_MS` | `30000` | About how long each connection lasts under chaos |
| `CHAOS_DROP_RATE` | `0.05` | The share of quote frames lost under chaos; heartbeats are never lost |

## Changing the switches while it runs

`FAIL`, `DELAY`, `HIDE`, `STALL` and `CHAOS` change at runtime, with no restart that would drop the socket. A change lasts until the server stops, or reloads after a file change; it then starts again from its flags, in the shell and in `.env`. `pnpm market reset` turns every switch off until then, so a flag in `.env` comes back on the next start:

```sh
pnpm market switches                                      # prints them
pnpm market switches '{"fail":["history:1W"]}'            # replaces them; anything left out is off
pnpm market switches '{"delay":{"list":5000},"fail":["list"]}'
pnpm market reset                                         # every switch off
pnpm market disconnect                                    # drops every socket, as a lost network would
pnpm market tail AAPL MSFT --seconds 60                   # prints each frame, then sums up what arrived
```

They call `GET` and `PUT /dev/switches` and `POST /dev/disconnect`, which answer only requests from the machine the server runs on.

## Reaching each state

How to reach every server-dependent state in [`ux-foundations.md`](../../docs/design/ux-foundations.md):

| State | How |
|---|---|
| First load and slow load, on Stocks and Watchlist | `DELAY=list:5000` |
| Refreshing, and a failed refresh with data on screen | A delay, or `fail: ["list"]`, set at runtime, then pull to refresh |
| Error while connected, with no data | `FAIL=list` at launch; reset it and tap Try again |
| Empty market | `HIDE=*` |
| A slow server that answers with an error | `DELAY=list:5000` with `FAIL=list` |
| Waiting for the connection, and the server stopped at launch | Launch with the server stopped, then start it |
| The stream fails but the list loads | `FAIL=stream` |
| Reconnecting | Stop the server, or set `stall: true` at runtime |
| Can't reach the market | The server stopped, or stalled, for 10 seconds or more |
| You're offline | Airplane mode on the Android emulator, reaching the server on `10.0.2.2` or the Mac's network address, not on `localhost` through `adb reverse`, which airplane mode doesn't cut. The app uses `10.0.2.2` on the emulator unless the development client reports the Mac's network address or `EXPO_PUBLIC_API_URL` names another host. iOS needs a phone |
| Back to live | Restart the server, or reset `stall` |
| A drop that recovers within 3 seconds | `pnpm market disconnect` |
| Detail opened from a row, with its skeletons held | `DELAY=detail:5000,history:1D:5000` |
| A cold deep link | `DELAY=*:5000`, then `markets://asset/AAPL` |
| A range not cached yet | `DELAY=history:1W:5000`, then 1W |
| A range failed while connected | `FAIL=history:1W` |
| A range not cached while offline | A long 1W delay, then stop the server |
| Detail failed, list cache present | `FAIL=detail` |
| Nothing cached, connection down | A cold deep link with the server stopped |
| Everything failed while connected | `FAIL=*` with a cold deep link |
| Unknown id | `markets://asset/ZZZZ` |
| A starred stock missing from the list | `HIDE=<its id>` |
| A live price extending the 24-hour high or low | Not reachable on demand; plan 007 covers it with a component test |
| Logos loading: the empty circle, then the logo dissolving in | `DELAY=logos:3000`, after clearing the app's image cache from the gallery's Logo section |
| Logos failing: the monogram shows, and the logos arrive once live again or on a pull | `FAIL=logos`, then reset it and pull to refresh |

## Endpoints

| Route | What it serves |
|---|---|
| `GET /assets` | Every asset with its quote and 1D sparkline, ordered by market cap |
| `GET /assets/:id` | One asset with its description and quote. The description comes in English, Spanish or Arabic, whichever `Accept-Language` prefers, English otherwise, and `descriptionLanguage` and the `Content-Language` header say which; try `curl -H 'Accept-Language: ar' localhost:4000/assets/AAPL` |
| `GET /assets/:id/history?range=1D` | A range's points, ending at the current price; ranges are `1D`, `1W`, `1M`, `3M`, `1Y` and `5Y` |
| `GET /logos/:file` | A company's icon, the file its asset's `logoUrl` names, built from the request's host; [`logos/SOURCES.md`](logos/SOURCES.md) records where each came from |
| `GET /stream` | Quote subscriptions, snapshots, quote frames, heartbeats and the optional [Biggest moves topic](../../docs/decisions/0016-visible-quote-subscriptions.md) |
| `GET /health` | `200` once the server is up |
| `/dev/switches`, `/dev/disconnect` | The control routes above |
