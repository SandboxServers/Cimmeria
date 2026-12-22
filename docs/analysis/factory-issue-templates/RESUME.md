# Resume: factory-issue-templates

**State (2026-12-21):** wave 1 (#2400), slicing (#2407) and wave 2 (#2412) are merged. Wave 3 is in progress in `fit-wave3`. Live: `FACTORY_MODE=triage`, `FACTORY_TRIAGE_LABELS=1`; incomplete strict forms are now refused.

**Ownership (2026-12-21):** the template-campaign orchestrator session owns waves 2 and 3 (IT-07..IT-17). W5-04 belongs to the factory-wiring session (`handoff-next-session`); this session does not dispatch it.

**Read first:**
- [README.md](README.md): ledger, findings F1-F15, decisions, packet table, owner UAT U1-U3.
- [work-packets.md](work-packets.md): dispatch rules, common rules. [work-packets-wave3.md](work-packets-wave3.md): wave 3. [contract.md](contract.md): C1-C6.

**Next action (orchestrator):**
1. IT-13a, IT-13b, IT-15, IT-16, IT-17 and IT-23 are merged into `fit-wave3`, and `origin/main` (c2bb5a99a) is merged in. The wave review shipped (pass 3, e9a282125). Next: the wave PR, merge, retire fit-13a/13b/15/16/17/23 and fit-wave3, then wave 4.
2. After the wave branch is pushed, check Actions for an "Invalid workflow file" error on `factory-rollup.yml` (`queue: max`). If rejected, return for a ruling.
3. IT-14a and IT-14b are **BlockedDependency**: `factory/cimmeria/admin.mjs` (W5-04) is not on `origin/main`. Wave 3 ships without them. Before dispatching IT-14b, amend it: `lab` and `partOf` can come from hidden text (`IT-13b-ruling.md`).
4. Local branch `fit-main-snapshot` is left over (`ops` cannot delete it).

**Hard rules:**
- Cut every branch from `origin/main`; the main checkout is stale for `factory/`.
- Only IT-13b edits a donor file (`apply.mjs`, record-local L16). No wave-3 packet changes existing trace goldens.
- Never set `FACTORY_ROLLUP`, `FACTORY_MODE` or `FACTORY_TRIAGE_LABELS`. `FACTORY_ROLLUP` needs the owner's word (D-IT14).
- No GitHub label, variable, secret or setting changes.
- `lab-approval:` and `approved-sha256:` lines are owner-typed; `ops` never posts them.
- Docs under `docs/` are CRLF. `factory/**` and workflows are LF.

**Open decisions:** D-IT21 (BlockedDecision, blocks only `FACTORY_ROLLUP=1`): does a child closed by its own author, who has no write access, count as done? Recommended: no.

**Waiting on the owner:** D-IT21 before `FACTORY_ROLLUP=1`; re-apply `factory:opt-in` on #2402 (D-IT20).

**Seen, not ours:** the #2402 triage run died in `effects / apply` on a GitHub 503 with no retry of the read.

**Later:** wave 4 docs (IT-18..IT-20; IT-18 adds the `factory-rollup.yml` row in `docs/architecture/factory.md` and the actionlint `-ignore` note) and close-out IT-21. Follow-ups FU-1, FU-2.
