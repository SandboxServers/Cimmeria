# Resume: factory-issue-templates

**State (2026-12-21):** wave 1 merged in #2400, slicing in #2407. Wave 2 (IT-07..IT-12, IT-22) ships as one PR from `fit-wave2`. Wave 3 waits on that merge. Live: `FACTORY_MODE=triage`, `FACTORY_TRIAGE_LABELS=1`.

**Ownership (2026-12-21):** the template-campaign orchestrator session owns waves 2 and 3 (IT-07..IT-17). W5-04 belongs to the factory-wiring session (`handoff-next-session`); this session does not dispatch it.

**Read first:**
- [README.md](README.md): ledger, findings F1-F15, decisions, packet table, owner UAT U1-U3.
- [work-packets.md](work-packets.md): dispatch rules, common rules. [work-packets-wave3.md](work-packets-wave3.md): wave 3. [contract.md](contract.md): C1-C6.

**Next action (orchestrator):**
1. After the wave-2 PR merges: retire `fit-07`, `fit-08`, `fit-09`, `fit-10a`, `fit-10b`, `fit-11`, `fit-12` (`rm-worktree.ps1 --merged-into <PR>`) and delete the local branch `fit-main-snapshot`.
2. D-IT20 is (b): the owner or an approver re-applies `factory:opt-in` on #2402.
3. Wave 3 from a fresh `fit-wave3`. `mk-worktree` only branches from `origin/main`; stack packets by merging the wave branch into them.
4. IT-14a and IT-14b need `factory/cimmeria/admin.mjs` from W5-04 on `origin/main`; check before starting them.

**Merge order into wave3:** IT-13a, IT-14a, IT-15, IT-13b, IT-16, IT-14b, IT-17.

**Hard rules:**
- Cut every branch from `origin/main`; the main checkout is stale for `factory/`.
- Only IT-13b edits a donor file (`apply.mjs`, record-local L15). No wave-3 packet changes existing trace goldens.
- Never set `FACTORY_ROLLUP`, `FACTORY_MODE` or `FACTORY_TRIAGE_LABELS`. `FACTORY_ROLLUP` needs the owner's word (D-IT14).
- No GitHub label, variable, secret or setting changes.
- `lab-approval:` and `approved-sha256:` lines are owner-typed; `ops` never posts them.
- Docs under `docs/` are CRLF. `factory/**` and workflows are LF.

**Open decisions:** none in this campaign.

**Seen, not ours:** the #2402 triage run died in `effects / apply` on a GitHub 503 with no retry of the read.

**Later:** wave 4 docs (IT-18..IT-20) and close-out IT-21 are written at the wave-3 boundary. Follow-up FU-1 (triage proposing `needs-info`).
