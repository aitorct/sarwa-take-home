# 0007: Numbers as decimal strings with big.js

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-26 |
| Decided in | [000 Approach](../../plans/000-approach.md) |

## Context

**Floating-point numbers can't represent most decimal prices exactly, and that shows even in a display-only list:**

```js
(1.005).toFixed(2)                          // "1.00", because 1.005 is stored as 1.00499999…
189.23 - 187.50                             // 1.7299999999999898
JSON.parse('{"q":1.123456789012345678}').q  // 1.1234567890123457, digits lost on parse
1234567890123456789                         // 1234567890123456800, wei-sized integers lose digits
```

- A change computed with floats can show a cent off at a rounding boundary. Hermes uses each platform's own number formatter, so iOS and Android may even disagree.
- A tiny negative change displays as 0.00%, but colored by its raw sign it shows red.
- Hard-coded two decimals breaks for stocks under a dollar today, and for crypto later.

## Decision

Money, prices and quantities travel as decimal strings and are computed exactly with big.js. Values that are naturally whole travel as integers. Plain JavaScript numbers appear only where exactness can't show, such as chart coordinates and animations.

### Wire format, defined in `contracts`

| Value | Format | Example |
|---|---|---|
| Price, 24-hour reference price, 24-hour high and low | Decimal string at the asset's precision | `"189.23"` |
| Market cap and other money amounts | Decimal string | `"2950000000000"` |
| Asset id and display symbol | Strings | `"AAPL"` |
| Asset class | String | `"stock"` |
| Asset precision | Integer number of decimals | `2` |
| Currency | ISO code | `"USD"` |
| Volume | Integer | `48213900` |
| Tick timestamp | Integer milliseconds, set by the server | `1795608000000` |
| Change and percent change | Not sent; the app derives them | n/a |

- **The format is a machine format, never localized:** an optional leading minus, digits, then an optional dot and digits. No thousands separators, currency symbols or exponents. The user's locale applies only at display time through `Intl`.
- **Strings carry exactly the asset's number of decimals**, trailing zeros included, so `"189.20"` rather than `"189.2"`.
- **A Zod schema** in `contracts` validates every decimal string.

## Why

- **This is an established convention.** Coinbase, Binance and PayPal send decimal strings. Stripe and Adyen send payment amounts as integer minor units. Many stock market-data feeds, such as Alpaca and Massive (formerly Polygon.io), send plain JSON numbers.

### The crypto case

Crypto is not built now, but this foundation is chosen so adding it needs no format change:

- **Precision varies widely.** Stocks use two decimals, or four under a dollar, while crypto prices use eight or more. Precision is therefore per asset and never hard-coded.
- **Tiny prices** such as `0.00000123` need significant-digit formatting or subscript zeros, such as 0.0₅123.
- **Quantities can carry up to 18 decimals**, and base units such as wei exceed JavaScript's exact integer range of about 9 quadrillion. They can't travel as JSON numbers or plain integers without losing digits. Decimal strings carry them exactly, and BigInt handles math on base units.
- **Orders round quantities down**, so they never exceed a balance.

## Alternatives considered

- **Plain JSON numbers** are common in stock market-data feeds and fine for display-only values. But digits can be lost during parsing, rounding can differ between iOS and Android, and they fail the crypto case outright: 18-decimal quantities and wei-sized integers lose digits. Switching later would change the wire format for every consumer.
- **Integer minor units for everything**, as Stripe and Adyen use for payments, are exact. But every consumer has to know and apply the scale, forgetting to divide by 100 is a classic bug, and the scale differs per asset. They also break in the crypto case: base units exceed JavaScript's exact integer range, so they would travel as strings anyway, leaving two rules instead of one. Integers stay the right format for naturally whole values: timestamps, volume and counts.
- **Change and percent change sent by the server** would save client math, but the app needs the same formula for scrubbing, so it would end up in two places.
- **Dinero.js** models amounts of money, with splitting, currency conversion and rounding modes. It can't divide one amount by another, so percentages would leave it anyway. Prices often need more decimals than their currency, which forces precision conversions on almost every operation, and every value becomes a wrapped object. Version 2 only reached stable in March 2026 after about five years of alpha releases, and many examples and AI agents still use the different version 1 API. It becomes the right tool, alongside big.js, once the app handles real money such as balances, order totals with fees, or AED deposits for stocks priced in USD.
- **decimal.js and bignumber.js** come from big.js's author and add math functions and other number bases, at a larger size. This app needs only add, subtract, multiply, divide, compare and round.
- **BigInt alone** gives exact integers but no decimals, so it would mean scaled integers again. It becomes useful later for crypto base units.

## Consequences

### Mock server

- The simulation runs on plain numbers, because its random price movement needs exponentials and random draws.
- Each tick is rounded to the asset's precision before it is sent, and that rounded value is the source of truth.
- History uses the same rounding, so its last point equals the live price as two identical strings. A server test checks this.
- Timestamps come from the server, so a phone with a wrong clock still plots ticks in the right place.

### App

- The quote store keeps prices as strings, which stay exact and are cheap to compare.
- big.js computes change, percent change and tick direction. Exact comparison means an unchanged price is detected as unchanged.
- The app derives change instead of receiving it, because scrubbing needs the same formula, measured from the start of the period. One formula in one place keeps the list and the chart consistent.
- The chart converts strings to numbers only at draw time.
- The formatting module takes precision from the asset and derives tone from the rounded, displayed value, so 0.00% is neutral. Tests cover values ending in 5 at the rounding digit, tiny negatives, very small prices and very large market caps.

## Revisit when

- The app handles real money, which brings in Dinero.js alongside big.js, as described under Alternatives considered.
- Crypto is added. The format stays, and precision, tiny-price formatting and BigInt for base units apply as described in the crypto case.
