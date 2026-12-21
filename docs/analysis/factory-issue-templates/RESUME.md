# Resume: factory-issue-templates

**State (2026-12-21):** the owner decided D-IT1..D-IT18. Wave 1 is fully specified and ready to dispatch. Nothing is built.

**Read first:**
- [README.md](README.md): the ledger, decisions and packet table.
- [work-packets.md](work-packets.md): the wave-1 packets; [contract.md](contract.md): C1-C6.

**Next action (orchestrator):**
1. Through `ops`, check for a live peer on this campaign. Then create the integration worktree `fit-wave1` on branch `factory-issue-templates/wave1` from `origin/main`, and `fit-01`, `fit-02`, `fit-04` and `fit-05` from `origin/main`.
2. In one message, dispatch:
   - packet-coders for IT-01, IT-02, IT-04 and IT-05;
   - one `claude` agent for IT-00 (labels, D-IT8; GitHub only, no commit).
3. As IT-01 and IT-02 pass review, `ops` merges them into `fit-wave1`. Then `fit-03` is cut from that tip, and IT-03 is dispatched.
4. After IT-03, IT-04 and IT-05 merge, cut `fit-06` from the tip and dispatch IT-06.
5. Wave review in `fit-wave1`. Then one PR, with `gh label list` evidence in the body. It merges only after IT-00 is `done`.
6. At the wave-1 boundary, the architect writes the wave 2-4 packets (design § 8).

**Merge order into wave1:** IT-01, IT-02, IT-04, IT-05, IT-03, IT-06.

**Hard rules:**
- Cut every branch from `origin/main`, because local `main` has no `factory/`.
- Wave 1 changes no factory runtime behaviour. Do not touch `policy.json`, `paths.json`, `policy.mjs` or `remedies.mjs` until wave 2.
- Never set `FACTORY_ROLLUP`, `FACTORY_MODE` or `FACTORY_TRIAGE_LABELS`. Setting `FACTORY_ROLLUP` needs the owner's word (D-IT14).
- GitHub writes are limited to the eight C5 labels (IT-00). Nothing else.
- The `lab-approval:` and `approved-sha256:` lines are owner-typed; `ops` never posts them.
- Docs under `docs/` are CRLF. `factory/**` and workflows are LF.

**Open decisions:**
- D-IT19: the machine check for "lab approval posted by the owner only". Recommended: repository `admin`. Blocks IT-14 (wave 3) only.

**Known gap after the wave-1 merge:** web filings arrive without `intake:untrusted` (D-IT2). Approval rests on `approved-sha256:` and the factory's opt-in. The skill and agent docs are updated in wave 4.
