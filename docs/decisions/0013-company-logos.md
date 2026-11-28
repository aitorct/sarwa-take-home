# 0013: Company logos come from the API and are cached with expo-image

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-28 |
| Decided in | [009 Brand and platform polish](../../plans/009-brand-platform-polish.md) |
| Extends | [0010](0010-market-api.md), with an optional field on each asset and a fourth endpoint |
| Validated by | The bar title's check and the logo scroll profile in plan 009 |

## Context

Each stock shows a company mark in four places: the list rows, the Biggest moves tiles, the iOS long-press preview and the detail screen's bar. Until plan 009 a monogram, the symbol's first letter on a colored circle, stood in for it. Aitor asked for the companies' real logos, to make the app feel real and polished, and asked that they come from the backend and be cached by the app.

The constraints:

- **The API:** the [market API record](0010-market-api.md) lets a version gain fields, since its schemas drop unknown ones, and the app validates every payload against `contracts`.
- **Lists:** Stocks recycles its rows in Legend List ([record 0001](0001-lists.md)), so a reused row must never show the previous company's logo, and fast scrolling must stay smooth.
- **Hosts:** the iOS simulator reaches the server on `localhost` and the Android emulator on `10.0.2.2` ([record 0011](0011-market-reachability.md)).
- **Variety:** real logos come in whatever form each company has: marks on white, white marks on a brand color, and wordmarks.

## Decision

Each `MarketAsset` carries an optional `logoUrl`: an absolute URL to a square image the server hosts. The app loads and caches it with `expo-image`, shows an empty circle in the placeholder's color while it loads, and shows the asset's monogram after it fails and where an asset has none.

## Why

- **The backend owns asset data.** A company's mark is data about the asset, like its name and sector, so it can change without a release, and an asset without a logo is simply one without the field.
- **It's additive within version 1.** The field is optional, older clients drop it, and a malformed URL is dropped on its own with `.catch(undefined)`, so it never drops the stock it belongs to. `contracts` checks it as an absolute `http` or `https` URL with a pattern, as `core/config` checks the API's address, since Zod's `url()` relies on the platform's `URL`, which React Native barely validates.
- **Absolute URLs, built from the request's host,** give the simulator and the emulator each an address they can reach, as a real API returns a CDN's address on another host.
- **One rule for the files instead of one style for the app,** from Aitor's review of a mixed list: one square, full-bleed, fully opaque PNG per company at 256 × 256 pixels, with the mark inside the central safe circle, about the middle 70%. The app only clips it to a circle with a hairline ring, so each company keeps its own look and the display shape stays the app's decision. 256 pixels covers the largest logo, 36 points at the 1.3× text cap, on every screen density.
- **Every company shows its logo,** Aitor's call once the files were gathered: the monogram is the fallback after a logo fails or for a company without one, not a stand-in for a company. While a logo loads, its circle shows the placeholder's color, so one decoded after the list's fade comes in from what looks like the placeholder rather than from a letter; Aitor moved the monogram to the fallback after seeing one flash during that fade. The files come from two kinds of source:
  - a company's own square icon, the touch or app icon its website serves, used as served;
  - otherwise the company's logo as published, from its website or, where the website serves no usable icon, found through Google Images, most often on Wikimedia Commons. The mark is placed unchanged on white and scaled so its farthest point sits on the safe circle, so every logo shows at the same proportion in the circle.
- **expo-image is part of Expo SDK 58** and supports the New Architecture. It covers what the app needs:
  - a memory and disk cache;
  - a `recyclingKey` that clears a reused row's image in the frame it's reused;
  - `prefetch`;
  - a native cross-dissolve that skips images already in memory.
- **Content-hashed file names** let a changed logo reach the app under a new URL, while the cache keeps the current one indefinitely.

## Validation

Plan 009 checks the decision on the iOS 27.2 simulator and the Android API 37 emulator:

- **The bar title:** opened from a row, the logo's slot and the symbol show in place on the push's first frame, at the default and the largest text size. The logo itself shows from memory on iOS, and on Android if one decoded bitmap can serve both the row's and the title's sizes, since Glide keys each decoded bitmap by its display size.
- **States, through the mock server's `logos` target:**
  - with `DELAY=logos:3000` and a cleared cache, the empty circle shows, then the logo dissolves in over `duration.fast`;
  - with `FAIL=logos`, the monogram stays.
- **Scrolling:** an Android release build's ten flings through Stocks with logos, against the same run's flings with monograms, as record 0001's check measured, with recordings stepped frame by frame for recycled rows.

- **Results from plan 009,** on 2026-11-28 and 2026-11-29, on the iPhone 18 Pro simulator (iOS 27.2) and the Pixel_10_Pro emulator (API 37):
  - **The bar title passed.** Opened from a row, the logo and the symbol are in place on the push's first frame on both platforms, moving only with the platform's own push transition, as plan 007's check 7 found when task 8 ran it again. The logo shows from memory on both: on Android once the bar's image was laid out at the row's size and scaled down, which keeps Glide's size-keyed memory cache hitting. On iOS the symbol grows from 17 to 21 points with Dynamic Type and holds from XXL, as the system's title does, with the logo in step.
  - **The states passed** on release builds: with a delay and cleared caches, each logo's empty circle shows, then the logo; with `FAIL=logos`, the monogram shows, and the logos return once prices are live again or on a pull. The dissolve's 75 and 150 ms points weren't measured, since the emulator ran beside other sessions' devices under load; `motion.md` 4.12's criterion keeps them for a check on a quiet machine.
  - **Scrolling passed,** as [record 0001](0001-lists.md)'s plan 009 entry gives: 2 and 1 late frames with logos against 0 and 0 with monograms over ten flings each, within plan 009's limit, and no blank or mixed rows in a 40 Mbps recording.
  - **Seen:** with `DELAY=logos:3000` and cleared caches, the visible logos waited behind the list's prefetch of all 40; at the mock server's normal latency they don't. Prefetching the visible rows first is left to plan 010.

## Alternatives considered

- **Logos bundled in the app,** which ties a company's mark to a release, while the backend owns asset data.
- **A third-party logo service,** which adds an outside dependency and sends the app's traffic to it.
- **The monogram while a logo loads too,** as first built: on a cold start a logo decoded a frame or two after the list's fade showed its letter first.
- **No monogram at all,** with the empty circle after a failure too: tried, but a failed logo then names no company.
- **Only icons from the companies' own websites,** with the monogram for the rest: 27 of the 40 websites serve no usable square icon, so most rows would have shown monograms.
- **One app-wide style,** such as every mark in white on a brand-color circle, which fits only some real logos.
- **Round files from the server,** which fix the display shape in the files; square files leave it to the app and keep the edges crisp.
- **A relative path resolved by the app** against its API address, which works but differs from what a real API returns.
- **React Native's own `Image`,** which has no recycling key and leaves disk caching to each platform's defaults.

## Consequences

- **A fourth endpoint,** `GET /logos/:file`, served outside the asset routes' latency and `no-store` headers, from a map of known files only. `logos` joins the mock server's `FAIL` and `DELAY` targets, and `*` includes it.
- **A native dependency,** so each platform needs a rebuild when it's added.
- **Loading:**
  - a logo already in memory shows on the view's first frame;
  - one from disk or the network arrives a frame or more later, over the empty circle, and dissolves in;
  - on a cold start this happens under the list's skeleton, and the prefetch warms the disk cache once the list arrives.
- **Failures** keep the monogram. A failed logo retries when prices are live again and on pull to refresh, and a 404 doesn't retry in the session. Failures log at `info`, as expected events.
- **Trademarks:** each file is the company's own icon or its published logo, unchanged, and `apps/mock-server/logos/SOURCES.md` records each one's source, the site it was found on, its original and its treatment, all retrieved on 2026-11-28. The README states that the logos identify the companies and belong to their owners.
- **Dark mode** shows each icon as served, so white icons stay light circles on navy.

## Revisit when

- A real market-data provider replaces the mock server. Its logo field, or a logo service, maps into `logoUrl`.
- Logos need a dark variant, which would add a second optional field rather than change this one.
- The asset list grows to thousands, where a CDN, smaller files or a logo per screen density become worth their complexity.
