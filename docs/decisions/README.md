# Decision records

Each record explains one lasting choice: its context, the decision, why it won, the alternatives considered, its consequences and when to revisit it. Small decisions stay in their plan. How records are proposed, accepted and replaced is described in [plan 000, section 10](../../plans/000-approach.md#10-workflow-one-plan-one-pr).

| Record | Decision | Status |
|---|---|---|
| [0001](0001-lists.md) | Lists with Legend List v3 | Accepted, partly replaced by 0012 |
| [0002](0002-live-data.md) | Live data on the built-in WebSocket | Accepted |
| [0003](0003-client-state.md) | Client state with Zustand on MMKV | Accepted |
| [0004](0004-charts.md) | Charts with Victory Native | Accepted |
| [0005](0005-styling.md) | Styling with Unistyles 3 | Accepted |
| [0006](0006-localization.md) | Localization with i18next, RTL-ready | Accepted, partly replaced by 0009, 0014 and 0015 |
| [0007](0007-numbers.md) | Numbers as decimal strings with big.js | Accepted |
| [0008](0008-testing.md) | Testing with Jest, React Native Testing Library, Vitest and Argent flows | Accepted |
| [0009](0009-number-formatting.md) | Number and date formatting with FormatJS's NumberFormat, by locale | Accepted |
| [0010](0010-market-api.md) | The market API: REST payloads and a versioned socket protocol | Accepted, extended by 0013, 0015 and 0016 |
| [0011](0011-market-reachability.md) | The stream decides when the market is reachable | Accepted |
| [0012](0012-watchlist-list.md) | The Watchlist's rows in one card, with removals animated on the UI thread | Accepted |
| [0013](0013-company-logos.md) | Company logos come from the API and are cached with expo-image | Accepted |
| [0014](0014-arabic-rtl.md) | Arabic with Western digits, in a layout that follows the app's language | Accepted, extended by 0015 |
| [0015](0015-localized-descriptions.md) | Descriptions come in the app's language, asked for with Accept-Language | Accepted |
| [0016](0016-visible-quote-subscriptions.md) | Publish Biggest moves on the market socket and stream each visible stock | Accepted, viewport ownership amended by 0017 |
| [0017](0017-buffered-quote-windows.md) | Buffer list quotes and keep Stocks live on Watchlist | Accepted |
