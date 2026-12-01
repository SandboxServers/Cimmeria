# NM-Q01 coder report

Done. Two new files, docs only, CRLF, zero bare LF, all relative links and anchors resolve.

- `docs/analysis/npc-combat-master/templates/test-handoff.md` (127 lines): result vocabulary and id rules (once), batch header (12 fields), 16-step release check with evidence per box and the four closing safeguards, test order, case block, known incomplete, regression cases, ScavDog 76 example marked `EXAMPLE, not a request` (built from addendum-4 and the spawn registry; `npc/scavdog-76.md` does not exist).
- `docs/analysis/npc-combat-master/registry/test-readiness.md` (257 lines): batch definition, lab gates, states, 10 RQ blocks each with all 17 fields, 3 proposed batches (all `waiting`; none `batch-ready`).

Candidates: #2103, #2112, #2116, #2120, #2127, #2132, #2135, #2136, #2138, #2141. Excluded with reasons: docs-only PRs, tests-only (#2105, #2109, #2121, #2144), offline UPK patcher (#2111, #2114, #2119, #2122), #2117 (coverage test and research note, no gameplay change).

## Open items
- Deployment evidence: only provenance/uat-2026-12-01.md (colo build 7200913f = v2026-12-01.2 at 2026-12-01 15:01 UTC). Running commit today is unconfirmed; ops must re-read before any handoff. PRs #2127, #2132, #2135, #2136, #2138, #2141 are `unreleased` (no tag contains them).
- No lab/ folder exists, so patch 018 is `not lab-loaded`; offline-package status of 018 is `unconfirmed`.
- Not edited (other owners): campaign README, RESUME, doc-update-map. The orchestrator should add pointers to the two new files in the campaign README.
- No normaliser script exists in the repo; CRLF was applied by a PowerShell rewrite and bare-LF count checked.
- Nothing run live; no lab, colo, cargo or push.