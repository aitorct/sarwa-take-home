---
paths:
  - "packages/contracts/**"
---

# Contracts

The single source of truth for what crosses the network, shared by the mock server and the app. The [market API record](../../docs/decisions/0010-market-api.md) describes the API it defines.

- **Zod schemas define every REST payload and socket message.** Types are inferred from them with `z.infer`, never written by hand, and each type shares its schema's name.
- **Socket messages** form a union discriminated on `type`, and carry the protocol version, `v`. Within a version, changes are additive; a breaking change bumps the version. `Envelope` reads `v` and `type` first, so the server can tell another version from a malformed message.
- **Additive changes stay safe:** objects drop fields they don't know, and sets that grow, such as sectors, asset classes, currencies and error codes, are open strings with their known values exported. `range` stays an enum, because clients ask only for ranges they know.
- **Decimals use one shared format:** a machine format with an optional leading minus, digits without leading zeros, then an optional dot and digits. No separators, currency symbols, exponents or negative zero. `Price` and `WholeAmount` narrow it, and `compareDecimals` compares decimals exactly, without floats. See the [numbers record](../../docs/decisions/0007-numbers.md) for the full wire format.
- **Prices carry exactly the asset's number of decimals,** checked on the list and detail schemas, which know the precision. Zod 4 can't pick or omit from a refined object, so refinements stay on the outer schemas.
- **Whole values are integers:** precision, volume, and timestamps in milliseconds.
- **Assets** carry a stable `id` separate from the display `symbol`, plus `assetClass`, an ISO currency code and the precision, and an optional `logoUrl`, an absolute http or https URL. A malformed `logoUrl` is dropped while the asset stays, so a bad logo never hides a stock.
- **A detail says which language its description is in,** as `descriptionLanguage`, a language tag; a missing or malformed one reads as `en`, as the [descriptions record](../../docs/decisions/0015-localized-descriptions.md) decides.
- **One `Quote` shape everywhere:** the full 24-hour ticker, with the reference's time, in the list, the detail, snapshots and quote frames.
- **Shared numbers are constants here,** so the server and the app use the same ones: `RANGES` with each range's window and step, `SPARKLINE_STEP_MS`, `HEARTBEAT_INTERVAL_MS`, `MAX_IDS_PER_MESSAGE` and `PROTOCOL_VERSION`.
- **Change and percent change are not sent.** The app derives them, because chart scrubbing needs the same formula.
- **Fixtures:** `@markets/contracts/fixtures` holds one valid example of every payload and message. This package's tests and the app's Jest guard in `core/api` parse them, so a schema change updates them in the same commit.
- **TypeScript source that Node runs with type stripping:** relative imports name their `.ts` file, syntax stays erasable, and type imports say `import type`. `tsconfig.json` enforces it.
- **Dependencies:** Zod only, and no Node module, so both the server and the app can import the package. Lint enforces both.
