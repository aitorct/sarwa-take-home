# Working with AI

Aitor built Markets with Claude Code and Codex. The repository contains 14 plans and 17 decision records. This page summarizes how that worked, drawn from the AI notes that close each [plan](../plans/README.md) and from [pull request #13](https://github.com/aitorct/sarwa-take-home/pull/13), which had no plan. The notes themselves keep every detail, with who raised each point.

## How the work ran

Each plan followed the loop in [plan 000, section 10](../plans/000-approach.md#10-workflow-one-plan-one-pr), scaled to its size:

1. 📝 **Plan:** the agent drafts the plan in plan mode, Aitor challenges it, and the plan is committed before any code.
2. 🧑‍⚖️ **Agent reviews:** subagents with a fresh context review the draft. The staff engineer checks versions and APIs against npm, package source and official docs; the product manager, product designer and motion designer review scope, screens and motion.
3. 🔨 **Build:** the agent implements the plan in small conventional commits, with a typecheck at the end of each turn and Prettier on every edit.
4. 📱 **Device checks:** Argent drives the iOS simulator and the Android emulator, through screenshots, accessibility trees, screen recordings measured frame by frame, and profilers.
5. 🔍 **Code review:** Claude Code's `/code-review` for correctness bugs and the `standards-reviewer` subagent for the project's written standards, side by side, then Aitor.
6. 🧾 **Outcome and AI notes:** what changed from the plan and why, written from the session transcripts rather than from a summary.

Two units of work scaled it down. Plan 010, which added end-to-end flows already proven on both devices, skipped the agent reviews and `/code-review` by Aitor's call. Pull request #13, a small change, took a decision record instead of a plan.

The way of working changed as trust grew:

- **Plans 002 to 004 and 006:** Aitor approved each task or deliverable before the next.
- **Plans 001 and 005:** once approved, they ran to the end, stopping only for Aitor's decisions.
- **Plans 007 and 008:** autonomous sessions in parallel, each in its own worktree with its own simulator and emulator, from kickoffs an agent wrote at Aitor's request, on plans Aitor had pre-approved.
- **Plan 009:** three parallel streams that one session integrated.
- **Plan 011:** a separate worktree beside plan 010.

The review subagents first ran one at a time. From plan 006 on, they ran in parallel whenever their feedback didn't depend on each other, at Aitor's request.

### Project skills

Two skills shaped the regular development loop. [`write-plan`](../.claude/skills/write-plan/SKILL.md) guided each plan from its first draft through the Outcome and AI notes. [`verify-on-device`](../.claude/skills/verify-on-device/SKILL.md) gave the agents a repeatable way to check changes in the running app with Argent on iOS and Android.

Three more covered specific work. [`new-feature`](../.claude/skills/new-feature/SKILL.md) scaffolds a feature using the project’s conventions. [`perf-check`](../.claude/skills/perf-check/SKILL.md) measures React renders and native performance. [`charts`](../.claude/skills/charts/SKILL.md) captures the Victory Native patterns and pitfalls found while building the stock chart.

## Who decided what

The agent drafted, researched, built, measured and reported. It wrote the first version of every plan and record, the Spanish and Arabic copy, and every test. Aitor decided: each recommendation came with alternatives, and Aitor often asked how confident the agent was, pushed back to see whether a recommendation held, or asked for evidence on device. The turning points:

- **Lists:** the first draft chose FlashList. Aitor challenged both that and the switch away from it. A staff engineer weighed both sides, its evidence on maintenance outweighed Aitor's counterargument, and Aitor chose Legend List ([plan 000](../plans/000-approach.md#ai-notes)).
- **Charts and state:** the agent swung to a custom Skia chart and a custom store. Aitor's questions about overengineering and the agent's confidence brought both back: Victory Native with a spike to validate it, and Zustand with a full comparison and Aitor's argument that production apps keep adding global state ([plan 000](../plans/000-approach.md#ai-notes)).
- **Design before code:** the agent first proposed skipping mockups. Aitor asked for design decisions that visibly come first, without days of design work, which became the [design spec](design/README.md) ([plan 000](../plans/000-approach.md#ai-notes)).
- **The row:** Aitor judged a star on every row too costly for an occasional action, and proposed a swipe, as Mail and Gmail have. Aitor also removed the price tint that flashed on every tick ([plan 002](../plans/002-design-spec.md#ai-notes)).
- **Native controls:** on the emulator, Aitor found Expo UI's segmented buttons unlike the design. That led to Material 3's connected button group in a local Expo module, now the project's rule for controls Expo UI lacks ([plan 003](../plans/003-foundation.md#ai-notes)).
- **The still chart:** Aitor noticed that finance apps keep the chart still outside a live view. The agent explained how, measured it, and recommended the same ([plan 007](../plans/007-stock-detail.md#ai-notes)).
- **The Watchlist:** Aitor made the removal animation a requirement, and moved the long-press preview to the week, so it doesn't repeat the row's day ([plan 008](../plans/008-watchlist.md#ai-notes)).
- **The brand:** Aitor explored cobalt day and night, the Biggest moves card and company logos served by the backend. Aitor then drove the detail screen's logo through several rounds with the product designer ([plan 009](../plans/009-brand-platform-polish.md#ai-notes)).
- **Arabic:** Aitor made Arabic the first nice-to-have, in ar-AE with Western digits ([plan 011](../plans/011-arabic-rtl.md#ai-notes)).
- **Live subscriptions:** Aitor asked for rows to receive quotes before scrolling into view. Codex and the reviewers checked the buffered windows on both platforms and moved market-wide rankings to the server. [Plan 012 AI notes](../plans/012-visible-stock-subscriptions.md#ai-notes)
- **Small changes:** Aitor questioned whether translated descriptions needed a full plan. That led to the lighter route of a decision record with a pull request ([#13](https://github.com/aitorct/sarwa-take-home/pull/13)).

During submission, Claude prepared the demo and Codex finished the platform tours with Aitor. His review of the recordings restored the empty Watchlist scene, kept the approved star animation on entry and reversed it on removal, and caught an iOS chart icon that mirrored in Arabic. A focused [Instruments trace](../plans/013-submission.md#ios-detail-trace) recorded zero potential hangs during range switching and scrubbing. [Submission AI notes](../plans/013-submission.md#ai-notes)

## Where the AI was wrong, and how it was caught

- **Facts in the first draft.** The final review of plan 000 found a claim about Expo's guidance for Expo UI's list, a wrong React version, two release dates and a Pulsar preset that doesn't exist. Aitor's question about digits found a sixth error. Each was checked on npm or in locale data before the fix ([plan 000](../plans/000-approach.md#ai-notes)).
- **APIs that couldn't work as specified.** The staff engineer found that Hermes on iOS lacks `formatToParts`, and that Victory's `animate` can't morph as the spec described, before any code depended on either. The answers were FormatJS ([record 0009](decisions/0009-number-formatting.md)) and the app's own morph hook ([plan 002](../plans/002-design-spec.md#ai-notes)).
- **Arabic layout.** The agent's analysis of the text's direction was wrong. Laid out by iOS, `Intl`'s ar-AE price reads "$US 1,234.50". Hermes on iOS also drops the numbering system's key, so a date check would have passed for the wrong reason. The staff engineer caught both in the draft ([plan 011](../plans/011-arabic-rtl.md#ai-notes)).
- **The React Compiler on device.** It kept reads from outside React at their first value, and hoisted a worklet's callback into a plain function the UI thread couldn't call. Device checks caught both, and each became a rule, in `.claude/rules/realtime.md` and `CLAUDE.md` ([plans 005](../plans/005-realtime-client.md#ai-notes) and [008](../plans/008-watchlist.md#ai-notes)).
- **Hidden failures.** A build piped through `tail` hid an Xcode error, and a test run piped through a filter let a failing test into a commit. Builds now log to a file and report their exit code, and the agent stopped chaining commits after test runs ([plans 003](../plans/003-foundation.md#ai-notes) and [008](../plans/008-watchlist.md#ai-notes)).
- **Guessing instead of checking.** Aitor caught the agent guessing twice at what matching the designs meant, until it checked the mockup Aitor had picked. The capsule's entrance and exit didn't move as one until Aitor asked to watch the whole cycle ([plan 006](../plans/006-markets-list.md#ai-notes)).
- **Stale native projects.** The first device run of the translated descriptions used native folders from before Arabic existed. The app's own warning, "The layout runs ltr for ar", caught it ([#13](https://github.com/aitorct/sarwa-take-home/pull/13)).
- **Global side effects.** The agent re-ran Argent's update command from the project's copy, which also refreshed the machine's global files. It had backed up the configuration first, so the diff caught the change at once ([plan 001](../plans/001-ai-workspace.md#ai-notes)).
- **Guardrails holding.** A second pass at downloading logos with fuller browser headers was refused by Claude Code's permission check, as getting around a site's bot protection. The agent deleted those downloads and accepted each refusal, and every logo's source is recorded in [`SOURCES.md`](../apps/mock-server/logos/SOURCES.md) ([plan 009](../plans/009-brand-platform-polish.md#ai-notes)).
- **Its own reporting.** Plan 000's Outcome was first written from a summary of the session. Aitor had it rewritten from the full transcript, and every plan's notes have been checked against the transcripts since ([plan 000](../plans/000-approach.md#ai-notes)).

## What the setup learned

Most of the committed setup grew out of those moments:

- **`verify-on-device`:** builds log to a file and report their exit code since the agent caught an Xcode error that `tail` had hidden ([plan 003](../plans/003-foundation.md#ai-notes)). It gained the device names and Metro's states after a fresh subagent followed it from a cold start ([plans 003](../plans/003-foundation.md#ai-notes) and [004](../plans/004-contracts-mock-server.md#ai-notes)), and each worktree's ports after the parallel streams of [plan 009](../plans/009-brand-platform-polish.md#ai-notes).
- **`CLAUDE.md`'s styling and motion conventions:** record how the React Compiler, worklets, Skia's canvas and nested text behave, each found on a device.
- **Pull request links:** point at the pull request's own head commit, after Aitor caught links that moved with `main` ([plan 001](../plans/001-ai-workspace.md#ai-notes)).
- **The reviewers:** Aitor had `code-reviewer` renamed `standards-reviewer`, so its name no longer differs from Claude Code's built-in `/code-review` by two letters; it checks a diff against the project's written standards ([plan 009](../plans/009-brand-platform-polish.md#16-the-reviewer-rename-and-the-ai-notes-tidy)).
- **Permissions:** `node` and `npx` always ask first, since either can run arbitrary code, and the agent reports each time it runs one outside that rule ([plans 003](../plans/003-foundation.md#ai-notes) and [005](../plans/005-realtime-client.md#ai-notes)).

## Prompts to try

### From a clone

Ask Claude Code or another agent to cite the code, decision or test behind its answer.

1. Where did Aitor draw the line between using a chart library and building custom behavior? What did the prototype reveal that changed how the chart shipped?
2. My phone still has Wi-Fi, but the market stops sending prices. What will I see, how does the app recover, and which test exercises that sequence?
3. Find one case where a device check changed how the agents worked on later features. What did the running app reveal, and which rule or skill changed as a result?

### Try the project’s agents and skills

Run these with Claude Code. For the two device checks, start the mock server and open a development build on an iOS simulator or Android emulator with Argent connected.

1. Ask the `product-manager` subagent to review Aitor’s decision to defer search. What did he prioritize in plan 000, and what would make search worth building next?
2. Use `verify-on-device` to open a stock in Arabic. Which parts of the screen change direction? Which way does time run on the chart, and what language is the company description? Report what you observe.
3. Use `perf-check` to profile ten seconds of live prices on Stocks without scrolling. Which components re-rendered? Did the list itself re-render? Include the device and observed render counts.
