---
paths:
  - "apps/mock-server/**"
---

# Mock server

A simulated market that behaves like a real one, as described in [plan 000, section 7.3](../../plans/000-approach.md#73-mock-server) and built in [plan 004](../../plans/004-contracts-mock-server.md). Its [README](../../apps/mock-server/README.md) lists the flags and switches.

- **Stack:** Fastify with `@fastify/websocket`, run by Node's type stripping with no build step, and tested with Vitest. `pnpm server` runs it in watch mode.
- **The API is built around assets, not stocks.** `GET /assets`, `GET /assets/:id` and `GET /assets/:id/history?range=…` serve every asset class. A new class adds data, not endpoints.
- **Every message conforms to `contracts`.** Handlers parse what they receive with its schemas and build what they send from its types, and tests validate everything the server sends. The payloads and protocol are in the [market API record](../../docs/decisions/0010-market-api.md).
- **Protocol:** the client sends `subscribe` and `unsubscribe` with asset ids. The server answers every `subscribe` with a snapshot, then sends batched `quotes` frames about every 100 ms, and a heartbeat on connect and every second. A message it can't use gets an `error`, and the connection stays open.
- **The market is a function of the seed and the time.** A geometric Brownian motion walk per asset, anchored at `ANCHOR` in `universe.ts`, runs backward and forward every 5 minutes, and ticks inside each 5-minute bar follow a Brownian bridge between its endpoints. Each random stream is keyed by the seed, the asset's id and, for ticks, the bar's index, so a restart, a second machine or a bar rebuilt later gives the same prices. Nothing may depend on when the server started.
- **Prices** are rounded to the asset's precision in minor units and sent as decimal strings with exactly that many decimals, as described in the [numbers record](../../docs/decisions/0007-numbers.md). A stock's `trend` is its walk's median growth, and ticks inside a bar move the price by about a cent and a half, so every row changes within a few seconds.
- **History** samples one series per asset on each range's grid from `RANGES` in `contracts`, aligned to the epoch, so overlapping ranges agree point for point. Every range ends at the current price; 1D starts at the 24-hour reference and adds the ticks of the 24-hour high and low when no grid point reaches them.
- **The default seed,** 105, was chosen for plausible long-range charts. A change to the universe or the engine keeps the engine tests passing, the liveness and above-$1 checks included.
- **Time comes in from outside:** the clock, the REST sleep and latency go to `buildApp()` and `StreamHub`, and the hub's timers to `startHub()`, so tests run without real time.
- **Descriptions** come in English, Spanish and Arabic, side by side on each stock in `universe.ts`. `GET /assets/:id` picks one from `Accept-Language` with `@fastify/accepts`, English otherwise, says which in `descriptionLanguage` and `Content-Language`, and sends `Vary: Accept-Language`, as the [descriptions record](../../docs/decisions/0015-localized-descriptions.md) describes. A new stock adds all three, following the rules in `UniverseAsset`'s comment, which the universe tests check.
- **Logos** are static files in `logos/`, one square, opaque 256-pixel PNG per company, served by `GET /logos/:file` outside the asset scope. Each asset's `logoUrl` is built from the request's host, so every device reaches it through the address it used. `logos/SOURCES.md` records each file's source, and a new company adds its row there, as the [company logos record](../../docs/decisions/0013-company-logos.md) describes. The `logos` target of `FAIL` and `DELAY` covers them.
- **Development switches,** `FAIL`, `DELAY`, `HIDE`, `STALL` and `CHAOS`, are environment flags, off by default and changeable at runtime through `/dev/switches` and `pnpm market`. They stay out of `contracts`, and the control routes answer only the machine itself and take a JSON body. A new switch adds its row to the README's table of states, and its tests.
- **Realism knobs** are environment flags too: `LATENCY_MS`, `TICK_RATE` and the chaos rates.
