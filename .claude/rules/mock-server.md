---
paths:
  - "apps/mock-server/**"
---

# Mock server

A simulated market that behaves like a real one, as described in [plan 000, section 7.3](../../plans/000-approach.md#73-mock-server).

- **Stack:** Fastify with `@fastify/websocket`, tested with Vitest.
- **The API is built around assets, not stocks.** `GET /assets`, `GET /assets/:id` and `GET /assets/:id/history?range=…` serve every asset class. A new class adds data, not endpoints.
- **Every message conforms to `contracts`.** The server builds payloads from the shared schemas, and tests validate what it sends.
- **Protocol:** the client sends `subscribe` and `unsubscribe` with asset ids. The server answers with a snapshot, then batched `quotes` frames about every 100 ms, plus heartbeats.
- **Prices** come from geometric Brownian motion per asset, with per-asset volatility and irregular tick intervals. They are rounded to the asset's precision and sent as decimal strings with exactly that many decimals, as described in the [numbers record](../../docs/decisions/0007-numbers.md).
- **Determinism:** one seeded RNG drives the engine, so tests and replays are repeatable.
- **History** is one seeded series per asset, sampled at each range's resolution, so overlapping ranges agree. Live ticks extend the same series, so every range ends at the current live price. Day change compares with the price 24 hours earlier.
- **Realism knobs** are environment flags for latency, tick rate and a chaos mode with random disconnects and dropped frames.
