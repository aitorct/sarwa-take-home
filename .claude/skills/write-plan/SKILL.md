---
name: write-plan
description: Write, number, save and close plans and decision records for this project. Use when drafting a new plan, saving a plan-mode draft into plans/, adding or replacing a decision record, or closing a plan with its Outcome and AI notes.
---

# Plans and decision records

Every unit of work starts as a plan in `plans/`, and every lasting decision lives in a record in `docs/decisions/`. A small change that needs no architecture or product review may skip the plan, as plan 000, section 10, describes under Small changes; a record it adds then names its pull request under Decided in, and the pull request carries the AI notes. The workflow behind them is described in [plan 000, section 10](../../../plans/000-approach.md#10-workflow-one-plan-one-pr). Writing style is set by the `docs.md` rule, which loads when you edit these files.

## Plans

1. **Number:** take the next free three-digit number in `plans/`, and a short kebab-case slug, such as `005-realtime-client`.
2. **Draft** in plan mode. Plan mode writes the draft into `plans/` under a generated name; rename it to `plans/NNN-slug.md` once it's approved.
3. **Fill in** [`plan-template.md`](plan-template.md). Every section stays, even when short. Decisions carry their alternatives. A plan that shapes the architecture or the product is also reviewed by the `staff-engineer` and `product-manager` subagents before it's approved.
4. **Decide where each decision lives.** Small decisions stay in the plan with their alternatives. Lasting ones, such as a library, a protocol or a data format, get a decision record, linked from the plan.
5. **Commit first:** create the branch `plan/NNN-slug`, set the status to Accepted, and commit the plan with any records it adds, as `docs(plans): add NNN-slug`. Add the plan to `plans/README.md` in the same commit.

### Status

| Status | Meaning |
|---|---|
| Planned | Listed in the plan sequence, not drafted yet |
| Draft | Being written in plan mode |
| Accepted | Approved and committed on its branch; work in progress |
| Done | Outcome and AI notes filled in; set in the closing commit, so it merges with the pull request |

Plan 000 stays Accepted, as the standing approach.

## Decision records

1. **Number:** take the next free four-digit number in `docs/decisions/`.
2. **Fill in** [`record-template.md`](record-template.md). A record is proposed with its plan and accepted with it, so it is committed with status Accepted alongside the plan.
3. **Add it** to `docs/decisions/README.md`.
4. **Never rewrite an accepted record.** A changed decision gets a new record whose context links the old one, and the old record's status becomes `Replaced by NNNN`. When a new record replaces only one point of an old one, the old record stays Accepted, gains a `Partly replaced by` row in its header naming the new record and the point, and reads `Accepted, partly replaced by NNNN` in the index, as record 0006 does. A record that adds to an older one without changing it says `Extends` in its header, and the older record gains an `Extended by` row and reads `Accepted, extended by NNNN` in the index, as records 0010 and 0013 do. A spike's result is added to the Validation section of the record it validates.

## While the work happens

Keep running notes for the AI notes, outside the repository or in the Outcome draft. Note who raised each point as it happens:

- what the agent proposed;
- what Aitor challenged, and what Aitor decided;
- what subagents and skills were used, and what they found;
- AI mistakes, and how they were caught.

## Closing a plan

1. **Outcome:** what was built, how it differs from the plan, and why. Each refinement records its reason, such as a platform convention, performance, how it felt on device, or longer Spanish text.
2. **AI notes,** under the Outcome:
   - the agents and skills used;
   - which suggestions were accepted, changed or declined, and why;
   - AI mistakes caught, and how.

   Write them in the third person, naming Aitor and the agent, and say who raised each change. Paraphrase what Aitor asked rather than quoting his messages, which he writes quickly for the agent to understand; quote only where the exact words matter. Draft them from the running notes, then check every item against the session transcripts: the JSONL files for this project under `~/.claude/projects/`. Read the actual messages and tool results, not a summary of them.
3. **Status:** set it to Done, and update `plans/README.md`.
4. **Pull request:** fill in [`.github/pull_request_template.md`](../../../.github/pull_request_template.md). Its AI notes section summarizes the plan's AI notes in two or three bullets and links them. Links in the description are permalinks to the pull request's head commit, updated whenever the branch gets new commits. The pull request is squash-merged with its title as a conventional commit message.
