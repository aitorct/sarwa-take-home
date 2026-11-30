# Plans

Every unit of work starts here: a plan is drafted, refined and committed before any code, then implemented in one pull request and closed with its Outcome and AI notes. A small change that needs no architecture or product review may go straight to a pull request instead, as plan 000, section 10, describes under Small changes. The workflow is described in [plan 000, section 10](000-approach.md#10-workflow-one-plan-one-pr), and the `write-plan` skill in `.claude/skills/` holds the templates, numbering and status rules.

| Plan | Title | Main output | Status |
|---|---|---|---|
| [000](000-approach.md) | Approach | The product, the architecture, and how the work is split into plans | Accepted |
| [001](001-ai-workspace.md) | AI workspace | The committed AI setup: guide, settings, rules, subagents, skills, Argent, templates, brief | Done |
| [002](002-design-spec.md) | Design spec | UX foundations, motion and haptics spec, visual direction and tokens, key-screen mockups for iOS and Android | Done |
| [003](003-foundation.md) | Foundation | Workspace, Expo app, tooling, themes, motion tokens and the rolling-digit number, translation and number formatting, development builds on both platforms, and the checks the foundation rests on | Done |
| [004](004-contracts-mock-server.md) | Contracts and mock server | REST, socket protocol, price engine, tests | Done |
| [005](005-realtime-client.md) | Realtime client | MarketStream, QuoteStore, hooks, tests | Done |
| [006](006-markets-list.md) | Markets list | Opens with the list checks; then live rows with sparklines and the swipe to watch, the watchlist store, the status capsule, every list state, the route error view and the first profile | Done |
| [007](007-stock-detail.md) | Stock detail | Opens with the chart checks; then the Victory Native chart with the range morph and scrubbing, still as prices tick, the rolling header price, the range selector, the stats and About, the header star, every detail state, the chart for screen readers and the detail screen's profile | Done |
| [008](008-watchlist.md) | Watchlist | Opens with the check for animated rows; then the Watchlist tab: order, empty state and the animated removal; and the long-press menus with the iOS week preview | Done |
| [009](009-brand-platform-polish.md) | Brand and platform polish | Opens with the reviewer rename; then cobalt day and night palettes, the Biggest moves card on Stocks, company logos from the API in every row, tile, preview and detail bar, the corrected iOS header mockups and Android's large flexible app bar, the true minus sign, the app icon and splash screen, motion tuning, and a review of every screen against the design spec | Done |
| [010](010-qa-performance.md) | QA and performance | The four core journeys as Argent flows run by `pnpm e2e` on release builds of both platforms, and a pass against the performance goals on release builds, with its summary for the README | Done |
| [011](011-arabic-rtl.md) | Arabic and right-to-left | Arabic catalogs, ar-AE formatting with Western digits and prices as left-to-right blocks, a right-to-left layout that follows the app's language, language changes applied on return, Arabic text styles, and every screen checked in Arabic on both platforms | Done |
| [012](012-visible-stock-subscriptions.md) | Stream quotes for the stocks on screen | Buffered quote windows, Stocks retention on Watchlist, and market-wide movers on the existing WebSocket | Done |
| [013](013-submission.md) | Submission | The README with an animated banner, a captioned demo and four platform tours, the highlights, how to run it and what to try, the decisions, the AI workflow and prompts for a reviewer's own agent; `docs/ai-workflow.md`; the recording flows; prebuilt binaries; and a final review from a fresh clone | Accepted |

Submission is now plan 013. Plans 001–010 refer to it as 011, and plan 011 refers to it as 012.

Lasting decisions live in [`docs/decisions/`](../docs/decisions/README.md).
