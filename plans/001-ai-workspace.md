# 001: AI workspace

| | |
|---|---|
| Status | Accepted |
| Date | 2026-11-26 |
| Scope | The committed AI setup: agent guide, project settings, path-scoped rules, subagents, skills, Argent, plan and record templates, pull request template, and the brief |
| Depends on | [000 Approach](000-approach.md) |
| Branch | `plan/001-ai-workspace` |

## Context

The brief asks for the AI setup to be committed with the project, because the reviewers want to see how the work is done with AI, not only what came out. [Plan 000, section 9](000-approach.md#9-ai-setup-committed) describes that setup. This plan builds it before any app code, so every later plan, starting with the design spec in 002, runs inside it: agents read the same guide and rules, use the same skills and subagents, and write plans and records from the same templates.

Today the repository holds plan 000, the decision records and a `.gitignore`. Argent is installed only on one machine, and no project settings exist, so plan mode still writes plans outside the repository.

## Goal

A fresh clone, opened in Claude Code after `pnpm install`, gives any agent or teammate the full setup: the guide, the rules, the subagents, the project and third-party skills, Argent with Lens, and plan mode writing into `plans/`.

## Non-goals

- App code, the Expo workspace, linting, formatting and the pre-commit hook. Those belong to plan 003.
- The README and `docs/ai-workflow.md`, written in plan 011 from the plans' AI notes.
- CI, a nice-to-have in [plan 000, section 12.3](000-approach.md#123-nice-to-haves).

## Decisions

### 1. Third-party skills are vendored with the skills CLI

**Decision:** Expo's, Callstack's and Unistyles' skills are installed with `npx skills add` and committed, together with `skills-lock.json`, which records each skill's source, commit and content hash.

- A fresh clone has them right away, offline and without a trust or install step.
- Each skill is pinned to a commit and updated deliberately with the CLI, in line with the exact pins elsewhere in the stack.
- Reviewers can read exactly what the agents read.
- One mechanism covers all three sources: Unistyles publishes its skill only through the skills CLI, and Callstack documents only the CLI for Claude Code.
- Each skill's `SKILL.md` is read before it's committed, because a skill is instructions an agent will follow.

**Selection:**

- **Expo:** `expo-ui`, `expo-native-ui`, `expo-router` and `expo-dev-client`, plus `expo-animation` if its content fits Reanimated as decided. Any other Expo skill is added only if it's needed and doesn't contradict a decision record.
- **Callstack:** `react-native-best-practices`.
- **Unistyles:** `react-native-unistyles-v3`.

**Considered:** Claude Code plugins declared in `.claude/settings.json`, such as `expo@claude-plugins-official`. They bring Expo's bundled MCP server, but each person installs them after trusting the folder, they follow the latest release rather than a pin, and Unistyles would still need the CLI.

### 2. Skills arrive with the code they describe

**Decision:** this plan writes `write-plan`, the one procedure that exists today. Each other project skill from plan 000 is written by the plan that first uses it, so it encodes real commands and paths:

| Skill | Written in |
|---|---|
| `verify-on-device` | 003, extended in 004 with the mock server |
| `new-feature` | 003, with the first feature conventions in code |
| `charts` | 003, from the Victory Native spike |
| `perf-check` | 006, with the first list profile |

### 3. The workspace root starts here

**Decision:** `argent init --local` adds Argent as a devDependency, so this plan creates a minimal root `package.json`. It pins pnpm through the `packageManager` field and Node through `.nvmrc` and `engines`. Plan 003 grows the same root into the full workspace.

- **Pins:** pnpm 12.23.0, Argent 0.35.0 exactly, and Node 26, with the exact LTS release confirmed on nodejs.org when it's pinned.
- **Name:** `mini-trading-app`, after the brief's title, until 002 names the app.

### 4. Settings carry what exists today

**Decision:** the committed `.claude/settings.json` holds:

- `plansDirectory: "./plans"`;
- `mcp__argent` in the permission allowlist;
- the project MCP server approval, unless Argent writes it.

The format and typecheck hooks and the allowlist for workspace scripts arrive in 003, together with the tools they run.

- **Attribution:** commit and pull request attribution are switched off in `.claude/settings.local.json`, which is gitignored, as Aitor's personal setting. AI involvement is documented in each plan's AI notes.

### 5. Read-only subagents

**Decision:** the five subagents from plan 000 are read-only through their `tools` allowlists and use `model: inherit`.

- Each starts by reading `docs/brief.md`, `CLAUDE.md`, and the relevant plan and records.
- Each returns findings that cite files and sources. The main session makes every change.
- Where a third-party skill adds platform knowledge, it's preloaded through the `skills` field. For example, the designer gets `expo-native-ui` and `expo-ui`.

### 6. One order of authority

**Decision:** `CLAUDE.md` states which source wins when sources disagree:

1. the brief;
2. accepted plans and decision records;
3. `CLAUDE.md` and the rules;
4. third-party skills.

For example, a skill that recommends a different list library yields to the [lists record](../docs/decisions/0001-lists.md). Changing a decision takes a new record, never a quiet edit.

## Design

### Files

```
CLAUDE.md                       Agent and contributor guide
package.json, .nvmrc            Workspace root, pinned toolchain, Argent devDependency
skills-lock.json                Sources and hashes of vendored skills
.mcp.json                       Argent MCP server, run from the local copy
.argent/                        Project flags: Argent Lens enabled
.claude/
  settings.json                 plansDirectory, allowlist, MCP approval
  rules/                        argent.md (from Argent) and the path-scoped rules below
  agents/                       product-manager, product-designer, motion-designer,
                                staff-engineer, code-reviewer
  skills/                       write-plan, Argent's skills, vendored third-party skills
.github/pull_request_template.md
docs/brief.md                   The brief, verbatim
plans/README.md                 Plan index and lifecycle
```

### `CLAUDE.md`

The guide stays short, under about 150 lines. Its sections:

- **What this is:** what the app is, with links to read first: the brief, plan 000 and the decision records.
- **Repository layout:** the target layout from plan 000, section 7.1; each plan adds its part.
- **Architecture rules:** module boundaries, native chrome with shared content, and `MarketAsset` naming.
- **Conventions:**
  - TypeScript strict;
  - prices as decimal strings with big.js;
  - every user-facing string from a catalog;
  - an RTL-ready layout, using start and end rather than left and right;
  - accessibility basics;
  - US English and conventional commits;
  - the four stack principles for any new dependency.
- **Decisions:** the order of authority, and the record to consult for each area.
- **Workflow and definition of done:** one plan, one PR.
  - Typecheck, lint and tests pass.
  - Argent verifies the change on iOS and Android, with screenshots in the PR.
  - `/code-review` and the `code-reviewer` subagent review the diff.
  - The plan's Outcome and AI notes are filled in.
- **Agents, skills and tools:** what each is for and when to use it.
- **Library docs:** Legend List v3's [`llms-full.txt`](https://www.legendapp.com/open-source/list/v3/llms-full.txt).
- **Commands:** grows with each plan, starting with `pnpm install`.

### Path-scoped rules

| Rule | Paths | Holds |
|---|---|---|
| `docs.md` | `plans/**`, `docs/**`, `README.md` | Decision-first writing, US English except quoted sources, the AI notes voice, records replaced rather than rewritten |
| `realtime.md` | `apps/mobile/src/core/realtime/**` | Ref-counted subscriptions, one-pass frame application, dropped invalid frames, recycling-safe ticks, no feature imports |
| `expo-ui.md` | `apps/mobile/src/ui/native/**` | Only place importing `@expo/ui` platform entry points; one API with `.ios.tsx` and `.android.tsx` files; universal components first |
| `mock-server.md` | `apps/mock-server/**` | Seeded engine, history continuity with live ticks, decimal strings at each asset's precision, chaos knobs, Vitest |
| `contracts.md` | `packages/contracts/**` | Zod schemas as the single source of wire types, versioned messages, `id` separate from `symbol` |
| `testing.md` | `**/*.test.ts`, `**/*.test.tsx` | The tool for each layer, fake transport, queries by role and label |

Each rule is distilled from plan 000 and the records, and the plan that builds its area refines it.

### Subagents

| Agent | Tools | Focus |
|---|---|---|
| `product-manager` | Read, Grep, Glob, WebSearch, WebFetch | Scope against the brief and the scope tiers, acceptance criteria, UX foundations with the designer |
| `product-designer` | Same | Screen hierarchy, states, interactions, HIG and Material 3, accessibility, Spanish text length |
| `motion-designer` | Same | Purpose, motion tokens, springs per platform, haptic pairing, reduced-motion fallbacks. Feel is judged on device by a person. |
| `staff-engineer` | Same, plus Bash for read-only checks such as `npm view` | Challenges architecture, checks technical claims against npm and official docs |
| `code-reviewer` | Read, Grep, Glob, Bash for `git diff` and `git log` | The diff against `CLAUDE.md`, the rules, the plan's acceptance criteria and the records, with findings ranked by severity |

### `write-plan` skill

`.claude/skills/write-plan/` contains `SKILL.md`, `plan-template.md` and `record-template.md`. It covers:

- **Numbering:** the next free `NNN` for plans and `NNNN` for records.
- **Naming:** plan mode writes a generated file name into `plans/`, which the skill renames to `NNN-slug.md`.
- **Lifecycle:** Draft, then Accepted once committed to its branch, then Done once merged with its Outcome. Plan 000 stays Accepted as the standing approach.
- **Branch and first commit:** `plan/NNN-slug` and `docs(plans): add NNN-slug`.
- **Indexes:** keeps `plans/README.md` and `docs/decisions/README.md` up to date.
- **Closing a plan:** the Outcome and AI notes are drafted from notes kept during the work and checked against the session transcripts. They follow the voice in plan 000, section 10.

### Pull request template

The template has the same sections as PR #1:

- **Plan;**
- **Changes;**
- **Verification,** with an iOS and Android screenshot table;
- **Review;**
- **AI notes,** two or three bullets and a link.

## Tasks

Each task is one conventional commit on `plan/001-ai-workspace`.

0. Save this plan as `plans/001-ai-workspace.md` with status Accepted: `docs(plans): add 001-ai-workspace`.
1. Add `docs/brief.md` with the brief, word for word. It's a quoted source, so it keeps its UK spelling.
2. Add the workspace root.
   - Install pnpm 12.23.0 with npm. This changes the machine, so Aitor confirms it first.
   - Add `package.json` and `.nvmrc`.
   - Extend `.gitignore` with `node_modules/`, `.claude/settings.local.json` and any per-machine Argent state.
3. Install Argent.
   - Run `argent init --local -y`, inspect every file it writes, keep the Claude Code configuration and pin 0.35.0.
   - Run `argent enable argent-lens --scope project`.
4. Add `.claude/settings.json`, and the local attribution setting.
5. Write `CLAUDE.md`.
6. Write the path-scoped rules.
7. Write the five subagents.
8. Write the `write-plan` skill, its two templates and `plans/README.md`.
9. Read and vendor the third-party skills with `skills-lock.json`.
10. Add the pull request template.
11. Verify, then open the PR from the template.
    - The new `code-reviewer` subagent reviews the diff as its first run.
    - Fill in the Outcome and AI notes from the session transcript.
    - Aitor merges.

## Acceptance criteria

- **Guide and rules:** a fresh session at the repository root loads `CLAUDE.md` and the unscoped rules. Each path-scoped rule loads only when a matching file is read.
- **Plan mode:** plan mode writes its draft into `plans/`.
- **Subagents:** `/agents` lists the five subagents, and each has only its listed tools.
- **Skills:** the skills list shows `write-plan`, Argent's skills and the selected third-party skills.
- **Argent:** the MCP server runs from the project's pinned devDependency, `list-devices` responds, and Lens is enabled at project scope.
- **Fresh clone:** a clone in a new directory gets all of the above after `pnpm install`, with no other setup step.
- **Brief:** `docs/brief.md` matches the brief word for word.
- **Links and language:** every relative link in the new files resolves. New project text uses US English; the brief and vendored skills keep their own wording.
- **Commits:** none carries an attribution trailer.

## Verification

1. **Fresh clone:**
   - Clone the branch into a scratch directory and run `pnpm install`.
   - Start Claude Code there and check `/memory`, `/agents`, the skills list and `/mcp`.
   - Call `list-devices` through the project's Argent server.
2. **Path-scoped rules:**
   - In that clone, create a throwaway file under each scoped path, such as `apps/mobile/src/core/realtime/probe.ts`.
   - Have a fresh session read it, and confirm the matching rule loads and the others don't.
   - Delete the files.
3. **Plan mode:** enter plan mode in a fresh session, confirm the draft lands in `plans/`, then delete it.
4. **Subagents:** run each subagent once on a short task, such as a scope question for the product manager. Confirm it answers from the brief and plan 000 and doesn't attempt an edit.
5. **Argent:** confirm the version with `pnpm exec argent --version` and the Lens flag with `argent flags`.
6. **Scripts:**
   - Check every relative link and anchor in the new files.
   - Diff `docs/brief.md` against the brief text.
   - Grep the new files for UK spellings.
   - Check the branch's commit messages for trailers.

## Risks

| Risk | Mitigation |
|---|---|
| On Aitor's machine, the global Argent install coexists with the local one: personal skills take precedence over project skills with the same name, and the rule file loads twice | The fresh-clone check proves the project setup on its own. Aligning or removing the global install is Aitor's call. |
| A third-party skill contradicts a decision record | Skills are read before they're committed, the order of authority in `CLAUDE.md` settles conflicts, and known conflicts are noted in the matching rule. |
| The skills CLI's restore command is still experimental | The skill files are committed, so a clone never needs a restore; the lock file serves provenance and updates. |
| `plansDirectory` behaves differently than documented | Current docs list it as a project setting, and verification step 3 confirms it. If needed, plans are copied out of plan mode by hand, as in plan 000. |
| A rule written before its code needs adjusting once the code exists | The plan that builds each area refines its rule as part of its definition of done. |
| Bash can still write files, despite a subagent's tool allowlist | Only the staff engineer and code reviewer get Bash, scoped by instructions to read-only commands, and the main session makes every change. |

## Outcome

Filled in when the plan closes.
