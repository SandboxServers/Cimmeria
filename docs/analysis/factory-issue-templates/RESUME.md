# Resume: factory-issue-templates

**State (2026-12-21): closed, with one follow-up packet to ship: IT-25 (D-IT21).** Next: dispatch it in `fit-26`, branch `factory-issue-templates/d-it21`. Waves 1 (#2400), 2 (#2412), 3 (#2417) and 4 (#2419) are merged. The campaign review ended at `ship` (pass 3); its fixes and this close-out ship as the IT-21 PR. Live: `FACTORY_MODE=triage`, `FACTORY_TRIAGE_LABELS=1`. `FACTORY_ROLLUP` is unset, so the rollup dry-runs.

**Read first:**

- [README.md](README.md): ledger, decisions, packet table, what is open.
- [work-packets-it25.md](work-packets-it25.md): the packet to dispatch.
- [work-packets-wave4.md](work-packets-wave4.md): wave-4 packets and the close-out. [contract.md](contract.md): C1-C6.
- [unified-uat.md](../../guides/unified-uat.md#event-factory-live-run-owed): owner UAT, IT-U1 to IT-U8.

**Open, and what reopens each:**

- IT-14a and IT-14b (BlockedDependency): W5-04 has not merged and `factory/cimmeria/admin.mjs` is not on `main`. The factory-wiring session owns W5-04; do not dispatch it or edit its files. Reopens when `admin.mjs` is on `main`: amend IT-14b first (`lab` and `partOf` can come from hidden text, the IT-13b ruling), then one follow-up PR, which adds UAT U3 and rewrites every "no lab gate" sentence.
- IT-25 (Ready): D-IT21, decided 2026-12-21. A child closed by its own author, who has no write access, does not count as done.
- `FACTORY_ROLLUP=1`: the owner sets it, after IT-25 merges and UAT IT-U2 and IT-U4. The sub-issue route and the parent route have never run live.
- FU-1 (let triage propose `needs-info`): only if the notice comment proves not enough. A new packet.
- FU-3 (owner): the Decision-issue check does not look at who closed the issue, and an outsider can close their own (README).
- Owner UAT, none run: IT-U1, IT-U2, IT-U4, IT-U5, IT-U6, IT-U7 and IT-U8, plus U1 to U3 in the README.
- Owner items this campaign leaves alone: `docs/project-status.md` line 172 and the Event factory opening still say the factory has never run live. The four forms need a check on the `main` blob page after merge.

**Waiting on the owner:** re-apply `factory:opt-in` on #2402 (D-IT20) if not done.

**Hard rules:**

- Never set `FACTORY_ROLLUP`, `FACTORY_MODE` or `FACTORY_TRIAGE_LABELS`. No GitHub label, variable, secret or setting changes from an agent.
- `lab-approval:` and `approved-sha256:` lines are owner-typed.
- Claim no lab gate and no live rollup run.

**Left over:** local branches `fit-main-snapshot` and `fit-main-snapshot-w3` (`ops` cannot delete them). Packet worktrees are retired by `ops` after their PRs merge.
