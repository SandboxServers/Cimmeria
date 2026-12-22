# Resume: factory-issue-templates

**State (2026-12-21):** waves 1 (#2400), 2 (#2412) and 3 (#2417) are merged. Wave 4 (IT-24, 18a, 18b, 19a, 19b, 20) has a wave review of `ship` at 88bfb8a48 and is being shipped as one PR from `factory-issue-templates/wave4`. Live: `FACTORY_MODE=triage`, `FACTORY_TRIAGE_LABELS=1`. `FACTORY_ROLLUP` is unset, so the rollup will dry-run.

**Ownership:** this campaign's orchestrator owns the IT packets. W5-04 belongs to the factory-wiring session; do not dispatch it or edit its files.

**Read first:**

- [README.md](README.md): ledger, findings, decisions, packet table, owner UAT U1-U3.
- [work-packets-wave4.md](work-packets-wave4.md): wave-4 dispatch rules, packets, IT-21. [contract.md](contract.md): C1-C6.

**Next action (orchestrator):**

1. Through `ops`, ship the wave-4 PR, merge it on green CI through the merge queue, and retire `fit-24`, `fit-18a`, `fit-18b`, `fit-19a`, `fit-19b`, `fit-20` and `fit-wave4`.
2. Campaign review, then IT-21 close-out as its own PR.

**Hard rules:**

- Cut from `origin/main`; the main checkout is stale for `factory/`.
- Never set `FACTORY_ROLLUP`, `FACTORY_MODE` or `FACTORY_TRIAGE_LABELS`. No GitHub label, variable, secret or setting changes.
- `lab-approval:` and `approved-sha256:` lines are owner-typed; `ops` never posts them.
- Claim no lab gate and no live rollup run.
- Docs are CRLF. `factory/**` and workflows are LF.

**Open decision (owner):** D-IT21 (BlockedDecision, blocks only `FACTORY_ROLLUP=1`): does a child closed by its own author, who has no write access, count as done? Recommended: no.

**Waiting on the owner:** re-apply `factory:opt-in` on #2402 (D-IT20) if that has not been done; #2414 added the read retry its failed run needed.

**Blocked:** IT-14a and IT-14b wait on W5-04 (`factory/cimmeria/admin.mjs`, absent at 088a6c7d5). Amend IT-14b before dispatch: `lab` and `partOf` can come from hidden text (the IT-13b ruling; its note was not committed).

**Left over:** local branches `fit-main-snapshot` and `fit-main-snapshot-w3` (`ops` cannot delete them). Follow-up FU-1.
