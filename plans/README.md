# Plans

Every unit of work starts here: a plan is drafted, refined and committed before any code, then implemented in one pull request and closed with its Outcome and AI notes. The workflow is described in [plan 000, section 10](000-approach.md#10-workflow-one-plan-one-pr), and the `write-plan` skill in `.claude/skills/` holds the templates, numbering and status rules.

| Plan | Title | Main output | Status |
|---|---|---|---|
| [000](000-approach.md) | Approach | The product, the architecture, and how the work is split into plans | Accepted |
| [001](001-ai-workspace.md) | AI workspace | The committed AI setup: guide, settings, rules, subagents, skills, Argent, templates, brief | Done |
| [002](002-design-spec.md) | Design spec | UX foundations, motion and haptics spec, visual direction and tokens, key-screen mockups for iOS and Android | Accepted |
| 003 | Foundation | Workspace, Expo app, tooling, theme and motion tokens, development builds on both platforms, library spike | Planned |
| 004 | Contracts and mock server | REST, socket protocol, price engine, tests | Planned |
| 005 | Realtime client | MarketStream, QuoteStore, hooks, tests | Planned |
| 006 | Markets list | Live rows with sparklines and the swipe to watch, the watchlist store, long-press menus, status capsule, states | Planned |
| 007 | Stock detail | Chart with range morph and scrubbing, rolling header price, period selector, stats, header star | Planned |
| 008 | Watchlist | Watchlist tab: order, empty state and removal | Planned |
| 009 | Motion and platform polish | App icon and splash screen, motion tuning on device, review against the design spec | Planned |
| 010 | QA and performance | Argent flows on both platforms, check against the performance goals | Planned |
| 011 | Submission | README, AI workflow summary, demo recordings, final review | Planned |

Lasting decisions live in [`docs/decisions/`](../docs/decisions/README.md).
