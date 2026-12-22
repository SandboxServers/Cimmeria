# Resume: factory-issue-templates

**State (2026-12-21):** waves 1 (#2400), 2 (#2412) and 3 (#2417) are merged. Wave 4 is sliced, nothing is dispatched. The fit-13*, 15, 16, 17, 23 and `fit-wave3` worktrees are retired. Live: `FACTORY_MODE=triage`, `FACTORY_TRIAGE_LABELS=1`. `factory-rollup.yml` is active on `main` with no runs yet (2026-12-22T01:46Z); `FACTORY_ROLLUP` is unset, so it will dry-run.

**Ownership:** this campaign's orchestrator owns the IT packets. W5-04 belongs to the factory-wiring session; do not dispatch it or edit its files.

**Read first:**

- [README.md](README.md): ledger, findings, decisions, packet table, owner UAT U1-U3.
- [work-packets-wave4.md](work-packets-wave4.md): wave-4 dispatch rules, packets, IT-21. [contract.md](contract.md): C1-C6.

**Next action (orchestrator):**

1. Through `ops`, commit the ledger in `fit-wave4` (branch `factory-issue-templates/wave4`).
2. Create `fit-24`, `fit-18a`, `fit-19a`, `fit-19b` and `fit-20` from `origin/main`, and dispatch those five packets together. Brief the packet section by its absolute path in `fit-wave4`: packet worktrees do not have the file.
3. Once IT-24 and IT-18a are merged into `fit-wave4`, bring in `origin/main`, then cut `fit-18b` from the tip and dispatch IT-18b.
4. Merge order: IT-24, IT-18a, IT-18b, IT-19a, IT-19b, IT-20. Then the wave review, one PR, the campaign review, and IT-21 as its own PR.

**Hard rules:**

- Cut from `origin/main` or the wave-4 tip; the main checkout is stale for `factory/`.
- Never set `FACTORY_ROLLUP`, `FACTORY_MODE` or `FACTORY_TRIAGE_LABELS`. No GitHub label, variable, secret or setting changes.
- `lab-approval:` and `approved-sha256:` lines are owner-typed; `ops` never posts them.
- Claim no lab gate and no live rollup run.
- Docs are CRLF. `factory/**` and workflows are LF.

**Open decision (owner):** D-IT21 (BlockedDecision, blocks only `FACTORY_ROLLUP=1`): does a child closed by its own author, who has no write access, count as done? Recommended: no.

**Waiting on the owner:** re-apply `factory:opt-in` on #2402 (D-IT20) if that has not been done; #2414 added the read retry its failed run needed.

**Blocked:** IT-14a and IT-14b wait on W5-04 (`factory/cimmeria/admin.mjs`, absent at 088a6c7d5). Amend IT-14b before dispatch: `lab` and `partOf` can come from hidden text (the IT-13b ruling; its note was not committed).

**Left over:** local branches `fit-main-snapshot` and `fit-main-snapshot-w3` (`ops` cannot delete them). Follow-up FU-1.
