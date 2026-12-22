---
name: factory-notice-job-review
description: IT-10b needs-info comment job cleared (2026-12-21); form gate runs before approval-evidence, notice re-checks no label or approver
metadata:
  type: project
---

IT-10b (`factory-notice.yml` + `notice-run.mjs`) was cleared to ship: App token `issues: write` only, comment built from map and fixed strings, one upserted comment per issue.

**Why:** the trust rests on the dispatcher gate. The runner re-checks mode, pause and form validity only. IT-08 puts `formGate` before the approval-evidence check in `admit()`, so an author of a once-approved issue can trigger the fixed-text notice by reopening or retitling.

**How to apply:** if a later packet puts any issue-derived text in that comment, or lets the job label or close, require a live opt-in, approver and input-hash check in the runner first.
