# repo-slimming: resume card

> **Last updated:** 2026-12-05 · **State:** waves 1-2 (RS-01..12) MERGED (PR #2245, PR #2247, 2026-12-05); D-RS28 partly done; owner decisions recorded 2026-12-05 (D-RS19, 22, 23, 25-28, 30-34 accepted as recommended) · **Ledger:** [README.md](README.md)

**Goal:** the repo holds the server only; dossier steps S0-S9b ([sgw-wiki/repo-slimming.md](../sgw-wiki/repo-slimming.md)) without losing evidence, patch procedures, packet history, test contracts or dev workflows.

**Hard rules**
- No move or delete (S2-S7, S9b) on a path an open or unknown campaign owns (D-RS14, D-RS16); `inventory/ownership.tsv` decides.
- No `docs/analysis/` folder leaves before its campaign is closed and tagged `archive/ledger/<slug>`. None is tagged today.
- Pre-move grep before every move (`premove_grep.py`, or `git grep -n -F` until RS-07 merges); every citer fixed in the same PR.
- Never block NPC Combat or Worldforge. Repo and wiki stay separate. Docs CRLF. No `db/scripts/` migrations.

**Next action:** dispatch RS-13 (issue forms, adopting the live labels and issue types) and RS-15 now; RS-14 follows RS-13; RS-16 waits on the Project (D-RS28: owner runs `gh auth refresh -s project`, then the Project "Campaigns" is created and RS-16 gets its single-select field name); RS-17 after RS-13..16; RS-18 after wave 3. Wave 4 (RS-19..24) is also dispatchable now. D-RS28 done 2026-12-05: 10 labels and issue types `Campaign`, `Wave`, `Packet`; not done: the Project. Findings: the RS-11 guard cannot see `crates/launcher/desktop/shell` (excluded from the root workspace; owner may want it covered); wave 2 fix pass added the `tools/README.md` rows.

**Held by no campaign (S0, S1, S9a, S8), in wave order:** wave 1 (RS-01..06) done, wave 2 (RS-07..12) done, wave 3 (RS-13, 14, 15, 16, 17; `harness-tuning` is closed), wave 4 (RS-19..24), then wave 5 (RS-25..28).

**Held, and by whom**
- RS-31 ledger batches: each batch's citer owners (RS-03); NPC Combat holds the `crates/cell*` and `db/resources` citers.
- RS-32 whole `docs/analysis/`: every open campaign + RS-18 pilot + D-RS26.
- RS-34..36 `deprecated/`: NPC Combat, relay. RS-37: D-RS34.
- RS-38..43 launcher repo: launcher campaigns, OIDC, relay (RS-40 also NPC Combat).
- RS-44..48 workflow and tools repos: every open campaign; tools also Worldforge.
- RS-49 wiki docs: wiki W6. RS-51..53 `docs/protocol/`: wave 4, relay, NPC Combat.

**Owner decisions (recorded 2026-12-05, accept all recommended):** D-RS19, D-RS22, D-RS23 (deviate from dossier § 5 S0); D-RS25, D-RS26, D-RS27, D-RS31, D-RS32, D-RS33, D-RS34 as recommended. Open actions: D-RS28 the Project "Campaigns" (owner runs `gh auth refresh -s project`; labels and issue types exist); D-RS30 the IP, secret and name scan must pass before the study is committed.

**Restart must know**
- Designed on `origin/main` `6756299a2`; the main checkout was ~230 commits behind. Re-fetch before RS-02.
- `rg` is not on the PowerShell PATH; use `git grep`. Fixed-string counts over-report (F5).
- `harness-tuning` may forbid PRs to main until it ends; RS-02 records its state.
- Decision IDs start at D-RS13 (the uncommitted study used D-RS1-12).
- Held packets are outlines: the architect re-slices each against the wave 1 inventory before dispatch.
