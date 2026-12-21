# Resume: factory-issue-templates

**State (2026-12-21):** wave 1 (IT-00..IT-06) merged in #2400. Waves 2 and 3 are specified against `origin/main` 646b35c85. Wave 2 is in progress; wave 3 waits on the wave-2 merge. Live: `FACTORY_MODE=triage`, `FACTORY_TRIAGE_LABELS=1`.

**Ownership (2026-12-21):** the template-campaign orchestrator session owns waves 2 and 3 (IT-07..IT-17). W5-04 belongs to the factory-wiring session (`handoff-next-session`); this session does not dispatch it.

**Read first:**
- [README.md](README.md): ledger, findings F1-F15, decisions, packet table, owner UAT U1-U3.
- [work-packets.md](work-packets.md): dispatch rules, common rules, wave 2. [work-packets-wave3.md](work-packets-wave3.md): wave 3. [contract.md](contract.md): C1-C6.

**Next action (orchestrator):**
1. Worktrees `fit-wave2` (branch `factory-issue-templates/wave2`), `fit-07`, `fit-09`, `fit-12` from `origin/main`; dispatch IT-07, IT-09, IT-12.
2. As IT-07 and IT-09 reach `ship`, `ops` merges them into `fit-wave2`; cut `fit-08`, `fit-10a`, `fit-11` from that tip. Cut `fit-10b` after IT-10a merges in.
3. Ask the owner D-IT20 before the wave-2 PR merges; it does not block dispatch.
4. Wave review in `fit-wave2`, then one PR. After merge, retire the packet worktrees with `rm-worktree.ps1 --merged-into <PR>`.
5. Then wave 3 from a fresh `fit-wave3`. IT-14a and IT-14b need `factory/cimmeria/admin.mjs` from W5-04 on `origin/main`; check before starting them.

**Merge order into wave2:** IT-07, IT-09, IT-12, IT-08, IT-11, IT-10a, IT-10b.
**Merge order into wave3:** IT-13a, IT-14a, IT-15, IT-13b, IT-16, IT-14b, IT-17.

**Hard rules:**
- Cut every branch from `origin/main`; the main checkout is stale for `factory/`.
- Only IT-12 changes trace goldens; only IT-13b edits a donor file (`apply.mjs`, record-local L15).
- Never set `FACTORY_ROLLUP`, `FACTORY_MODE` or `FACTORY_TRIAGE_LABELS`. `FACTORY_ROLLUP` needs the owner's word (D-IT14).
- No GitHub label, variable, secret or setting changes in waves 2 and 3.
- `lab-approval:` and `approved-sha256:` lines are owner-typed; `ops` never posts them.
- Docs under `docs/` are CRLF. `factory/**` and workflows are LF.

**Open decisions:**
- D-IT20: how wave 2 merges while in triage (IT-12 stales live approvals). (a) shadow for the merge; (b) merge in triage, re-opt-in issues in flight. Recommended: (b) if nothing is in flight. Blocks the wave-2 merge only.

**Later:** wave 4 docs (IT-18..IT-20) and close-out IT-21 are written at the wave-3 boundary. Follow-up FU-1 (triage proposing `needs-info`).
