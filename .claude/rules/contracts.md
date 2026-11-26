---
paths:
  - "packages/contracts/**"
---

# Contracts

The single source of truth for what crosses the network, shared by the mock server and the app.

- **Zod schemas define every REST payload and socket message.** Types are inferred from them with `z.infer`, never written by hand.
- **Socket messages** form a union discriminated on `type`, and carry a protocol version. Within a version, changes are additive; a breaking change bumps the version.
- **Decimals use one shared schema:** a machine format with an optional leading minus, digits, then an optional dot and digits. No separators, currency symbols or exponents. Prices carry exactly the asset's number of decimals. See the [numbers record](../../docs/decisions/0007-numbers.md) for the full wire format.
- **Whole values are integers:** precision, volume, and timestamps in milliseconds.
- **Assets** carry a stable `id` separate from the display `symbol`, plus `assetClass`, an ISO currency code and the precision.
- **Change and percent change are not sent.** The app derives them, because chart scrubbing needs the same formula.
- **Dependencies:** Zod only, so both the server and the app can import the package.
