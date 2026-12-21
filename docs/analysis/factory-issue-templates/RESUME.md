# Resume: factory-issue-templates

**State (2026-12-21):** wave 1 (#2400), slicing (#2407) and wave 2 (#2412) are merged. Wave 3 is in progress in `fit-wave3` (from `origin/main` ff6518800). Live: `FACTORY_MODE=triage`, `FACTORY_TRIAGE_LABELS=1`; incomplete strict forms are now refused.

**Ownership (2026-12-21):** the template-campaign orchestrator session owns waves 2 and 3 (IT-07..IT-17). W5-04 belongs to the factory-wiring session (`handoff-next-session`); this session does not dispatch it.

**Read first:**
- [README.md](README.md): ledger, findings F1-F15, decisions, packet table, owner UAT U1-U3.
- [work-packets.md](work-packets.md): dispatch rules, common rules. [work-packets-wave3.md](work-packets-wave3.md): wave 3. [contract.md](contract.md): C1-C6.

**Next action (orchestrator):**
1. IT-13a and IT-15 are merged into `fit-wave3`. IT-13b is in ruling 1 (no `sections.mjs` change; a strict form sets the kind only when it starts the body). IT-23 runs in parallel and must ship with wave 3. Then IT-16, IT-17. Before dispatching IT-14b, amend it: `lab` and `partOf` can come from hidden text (`IT-13b-ruling.md`).
2. IT-14a and IT-14b are **BlockedDependency**: `factory/cimmeria/admin.mjs` (W5-04) is not on `origin/main`. Ship wave 3 without them if W5-04 has not merged when the other packets are done; they then ship as a follow-up PR.
3. Retire `fit-10b` once its memory note is committed in `fit-wave3`; the local branch `fit-main-snapshot` is left over (`ops` cannot delete it).

**Merge order into wave3:** IT-13a, IT-15, IT-13b, IT-23, IT-16, IT-17 (IT-14a after IT-13a and IT-14b after IT-16 if W5-04 lands in time).

**Hard rules:**
- Cut every branch from `origin/main`; the main checkout is stale for `factory/`.
- Only IT-13b edits a donor file (`apply.mjs`, record-local L15). No wave-3 packet changes existing trace goldens.
- Never set `FACTORY_ROLLUP`, `FACTORY_MODE` or `FACTORY_TRIAGE_LABELS`. `FACTORY_ROLLUP` needs the owner's word (D-IT14).
- No GitHub label, variable, secret or setting changes.
- `lab-approval:` and `approved-sha256:` lines are owner-typed; `ops` never posts them.
- Docs under `docs/` are CRLF. `factory/**` and workflows are LF.

**Open decisions:** none in this campaign.

**Waiting on the owner:** re-apply `factory:opt-in` on #2402 (D-IT20).

**Seen, not ours:** the #2402 triage run died in `effects / apply` on a GitHub 503 with no retry of the read.

**Later:** wave 4 docs (IT-18..IT-20) and close-out IT-21 are written at the wave-3 boundary. Follow-up FU-1 (triage proposing `needs-info`).
