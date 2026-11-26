---
paths:
  - "plans/**"
  - "docs/**"
  - "README.md"
---

# Writing plans, records and docs

These documents are read by the team and by reviewers, so each one explains its decisions clearly.

- **Lead with the decision and what it achieves.** Present alternatives as considered, each with a neutral reason it was set aside. State risks as facts, each with its mitigation.
- **Keep claims checkable.** Confirm versions, dates and API details against npm or official docs before writing them, and link the source when a claim depends on it.
- **Use US English**, except in quoted sources, which keep their own wording: `docs/brief.md` and installed third-party skills.
- **Follow the templates** in the `write-plan` skill for plans and decision records, including numbering and status.
- **Describe scope and sequence, not schedules.** Plans carry sizes, never time estimates.
- **Never rewrite an accepted decision record.** A changed decision gets a new record that replaces the old one. A spike's result is added to the record it validates.
- **AI notes** in a plan's Outcome name Aitor and the agent in the third person, and say who raised each change: what the agent proposed, what Aitor challenged and what Aitor decided. Findings from review agents are credited to those agents. Draft the notes from notes kept during the work, and check them against the session transcripts.
- **Indexes stay current:** `plans/README.md` and `docs/decisions/README.md` change in the same commit as the plan or record they list.
