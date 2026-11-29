# Working with AI

Markets was built by Aitor with Claude Code, called the agent below, one plan at a time. This page summarizes how that worked, drawn from the AI notes that close each [plan](../plans/README.md) and from [pull request #13](https://github.com/aitorct/sarwa-take-home/pull/13), which had no plan. The notes themselves keep every detail, with who raised each point.

## How the work ran

Every unit of work followed the loop in [plan 000, section 10](../plans/000-approach.md#10-workflow-one-plan-one-pr):

1. 📝 **Plan:** the agent drafts the plan in plan mode, Aitor challenges it, and the plan is committed before any code.
2. 🧑‍⚖️ **Agent reviews:** subagents with a fresh context review the draft. The staff engineer checks versions and APIs against npm, package source and official docs; the product manager, product designer and motion designer review scope, screens and motion.
3. 🔨 **Build:** the agent implements the plan in small conventional commits, with a typecheck at the end of each turn and Prettier on every edit.
4. 📱 **Device checks:** Argent drives the iOS simulator and the Android emulator, through screenshots, accessibility trees, screen recordings measured frame by frame, and profilers.
5. 🔍 **Code review:** Claude Code's `/code-review` for correctness bugs and the `standards-reviewer` subagent for the project's written standards, side by side, then Aitor.
6. 🧾 **Outcome and AI notes:** what changed from the plan and why, written from the session transcripts rather than from a summary.

The way of working changed as trust grew:

- **Plans 000 to 006:** Aitor approved each task before the next.
- **Plans 007 and 008:** autonomous sessions in parallel, each in its own worktree with its own simulator and emulator, from kickoffs Aitor started.
- **Plan 009:** three parallel streams that one session integrated.
- **Plan 011:** a separate worktree beside plan 010.

The review subagents first ran one at a time. From plan 006 on, they ran in parallel whenever their feedback didn't depend on each other, at Aitor's request.

## Who decided what

The agent drafted, researched, built, measured and reported. It wrote the first version of every plan and record, the Spanish and Arabic copy, and every test. Aitor decided: each recommendation came with alternatives, and Aitor often asked how confident the agent was, pushed back to see whether a recommendation held, or asked for evidence on device. The turning points:

- **Lists:** the first draft chose FlashList. Aitor challenged both that and the switch away from it. A staff engineer's evidence on maintenance then settled it on Legend List ([plan 000](../plans/000-approach.md#ai-notes)).
- **Charts and state:** the agent swung to a custom Skia chart and a custom store. Aitor's questions about overengineering and the agent's confidence brought both back to Victory Native and Zustand, now backed by full comparisons ([plan 000](../plans/000-approach.md#ai-notes)).
- **Design before code:** the agent first proposed skipping mockups. Aitor asked for design decisions that visibly come first, without days of design work, which became the [design spec](design/README.md) ([plan 000](../plans/000-approach.md#ai-notes)).
- **The row:** Aitor judged a star on every row too costly for an occasional action, and proposed a swipe, as Mail and Gmail have. Aitor also removed the price tint that flashed on every tick ([plan 002](../plans/002-design-spec.md#ai-notes)).
- **Native controls:** on the emulator, Aitor found Expo UI's segmented buttons unlike the design. That led to Material 3's connected button group in a local Expo module, now the project's rule for controls Expo UI lacks ([plan 003](../plans/003-foundation.md#ai-notes)).
- **The still chart:** Aitor noticed that finance apps keep the chart still outside a live view. The agent explained how, measured it, and recommended the same ([plan 007](../plans/007-stock-detail.md#ai-notes)).
- **The Watchlist:** Aitor made the removal animation a requirement, and moved the long-press preview to the week, so it doesn't repeat the row's day ([plan 008](../plans/008-watchlist.md#ai-notes)).
- **The brand:** Aitor explored cobalt day and night, the Biggest moves card and company logos served by the backend. Aitor then drove the detail screen's logo through several rounds with the product designer ([plan 009](../plans/009-brand-platform-polish.md#ai-notes)).
- **Arabic:** Aitor made Arabic the first nice-to-have, in ar-AE with Western digits ([plan 011](../plans/011-arabic-rtl.md#ai-notes)).
- **Small changes:** Aitor questioned whether translated descriptions needed a full plan. That led to the lighter route of a decision record with a pull request ([#13](https://github.com/aitorct/sarwa-take-home/pull/13)).

## Where the AI was wrong, and how it was caught

- **Facts in the first draft.** The final review of plan 000 found a wrong React version, two release dates and a Pulsar preset that doesn't exist. Aitor's question about digits found a sixth error. Each was checked on npm or in locale data before the fix ([plan 000](../plans/000-approach.md#ai-notes)).
- **APIs that couldn't work as specified.** The staff engineer found that Hermes on iOS lacks `formatToParts`, and that Victory's `animate` can't morph as the spec described, before any code depended on either. The answers were FormatJS ([record 0009](decisions/0009-number-formatting.md)) and the app's own morph hook ([plan 002](../plans/002-design-spec.md#ai-notes)).
- **Arabic layout.** The agent's analysis of the text's direction was wrong. Laid out by iOS, `Intl`'s ar-AE price reads "$US 1,234.50". Hermes on iOS also drops the numbering system's key, so a date check would have passed for the wrong reason. The staff engineer caught both in the draft ([plan 011](../plans/011-arabic-rtl.md#ai-notes)).
- **The React Compiler on device.** It kept reads from outside React at their first value, and hoisted a worklet's callback into a plain function the UI thread couldn't call. Device checks caught both, and both became rules in `CLAUDE.md` ([plans 005](../plans/005-realtime-client.md#ai-notes) and [008](../plans/008-watchlist.md#ai-notes)).
- **Hidden failures.** A build piped through `tail` hid an Xcode error, and a test run piped through a filter let a failing test into a commit. Builds now log to a file and report their exit code, and the agent stopped chaining commits after test runs ([plans 003](../plans/003-foundation.md#ai-notes) and [008](../plans/008-watchlist.md#ai-notes)).
- **Guessing instead of checking.** The agent twice guessed what matching the designs meant, until it checked the mockup Aitor had picked. The capsule's entrance and exit didn't move as one until Aitor watched the whole cycle ([plan 006](../plans/006-markets-list.md#ai-notes)).
- **Stale native projects.** The first device run of the translated descriptions used native folders from before Arabic existed. The app's own warning, "The layout runs ltr for ar", caught it ([#13](https://github.com/aitorct/sarwa-take-home/pull/13)).
- **Global side effects.** Argent's first install refreshed the machine's global files. The agent had backed up the configuration first, so the diff caught it at once ([plan 001](../plans/001-ai-workspace.md#ai-notes)).
- **Guardrails holding.** A second pass at downloading logos with fuller browser headers was refused by Claude Code's permission check, as getting around a site's bot protection. The agent deleted those downloads and accepted each refusal ([plan 009](../plans/009-brand-platform-polish.md#ai-notes)).
- **Its own reporting.** Plan 000's Outcome was first written from a summary of the session. Aitor had it rewritten from the full transcript, and every plan's notes have been written that way since ([plan 000](../plans/000-approach.md#ai-notes)).

## What the setup learned

Most of the committed setup grew out of those moments:

- **`verify-on-device`:** gained the device names, Metro's states and build logs with their exit codes after a fresh subagent followed it from a cold start and reported the gaps ([plans 003](../plans/003-foundation.md#ai-notes) and [004](../plans/004-contracts-mock-server.md#ai-notes)). It gained each worktree's ports after the parallel streams of [plan 009](../plans/009-brand-platform-polish.md#ai-notes).
- **`CLAUDE.md`'s styling and motion conventions:** record how the React Compiler, worklets, Skia's canvas and nested text behave, each found on a device.
- **Pull request links:** point at the pull request's own head commit, after Aitor caught links that moved with `main` ([plan 001](../plans/001-ai-workspace.md#ai-notes)).
- **The reviewers:** `code-reviewer` became `standards-reviewer`, which works beside `/code-review` rather than duplicating it ([plan 009](../plans/009-brand-platform-polish.md)).
- **Permissions:** `node` and `npx` always ask first, and commits carry no AI attribution.

## Prompts to try

Run these in a clone with Claude Code, or another agent, to question the project or put its setup to work:

| Prompt | Needs |
|---|---|
| Read the AI notes in each plan's Outcome. Where was the AI wrong, and how was each mistake caught? | The clone |
| Which decisions did Aitor challenge or overrule, and what changed as a result? Cite the plans. | The clone |
| Trace one live price from `apps/mock-server` to a row on the Stocks screen. Which files does it pass through, and where is it validated? | The clone |
| Check the README's highlights against the code, the records and the measured numbers. Is anything overstated? | The clone |
| Which decision records were partly replaced or extended, by which records, and why weren't the old ones rewritten? | The clone |
| Summarize how plan 007's Outcome differs from its plan, and the reason for each difference. | The clone |
| Use the `staff-engineer` subagent to challenge record 0002 against current sources. | Claude Code |
| Use the `standards-reviewer` subagent on the diff of pull request #9. | Claude Code, `gh` |
| With the server and the app running, use the `verify-on-device` skill to check the detail screen in Arabic on the iOS simulator. | Claude Code, Argent, a simulator |
| Use the `perf-check` skill to count the React commits per tick on Stocks. | Claude Code, Argent, a development build |
