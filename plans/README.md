# Plans

Every unit of work starts here: a plan is drafted, refined and committed before any code, then implemented in one pull request and closed with its Outcome and AI notes. The workflow is described in [plan 000, section 10](000-approach.md#10-workflow-one-plan-one-pr), and the `write-plan` skill in `.claude/skills/` holds the templates, numbering and status rules.

| Plan | Title | Main output | Status |
|---|---|---|---|
| [000](000-approach.md) | Approach | The product, the architecture, and how the work is split into plans | Accepted |
| [001](001-ai-workspace.md) | AI workspace | The committed AI setup: guide, settings, rules, subagents, skills, Argent, templates, brief | Done |
| [002](002-design-spec.md) | Design spec | UX foundations, motion and haptics spec, visual direction and tokens, key-screen mockups for iOS and Android | Done |
| [003](003-foundation.md) | Foundation | Workspace, Expo app, tooling, themes, motion tokens and the rolling-digit number, translation and number formatting, development builds on both platforms, and the checks the foundation rests on | Done |
| [004](004-contracts-mock-server.md) | Contracts and mock server | REST, socket protocol, price engine, tests | Done |
| [005](005-realtime-client.md) | Realtime client | MarketStream, QuoteStore, hooks, tests | Done |
| [006](006-markets-list.md) | Markets list | Opens with the list checks; then live rows with sparklines and the swipe to watch, the watchlist store, the status capsule, every list state, the route error view and the first profile | Accepted |
| 007 | Stock detail | Opens with the chart checks; then chart with range morph and scrubbing, rolling header price, period selector, stats, header star | Planned |
| 008 | Watchlist | Opens with the check for animated rows, a nice-to-have; then the Watchlist tab: order, empty state and removal; and the long-press menus with the iOS preview | Planned |
| 009 | Motion and platform polish | App icon and splash screen, motion tuning on device, review against the design spec | Planned |
| 010 | QA and performance | Argent flows on both platforms, check against the performance goals | Planned |
| 011 | Submission | README, AI workflow summary, demo recordings, final review | Planned |

Lasting decisions live in [`docs/decisions/`](../docs/decisions/README.md).
