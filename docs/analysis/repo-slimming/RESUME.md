# repo-slimming: resume card

> **Last updated:** 2026-12-06 · **State:** wave 5 (RS-25..28) MERGED (PR #2260, 2026-12-06); waves 1-2 (RS-01..12) MERGED (PR #2245, PR #2247, 2026-12-05); wave 3 (RS-13..17) done (c1abaf00a, e04f5e7c9); RS-18 close-out recorded; wave 4 (RS-19..24) done and reviewed (PR pending); D-RS28 done; owner decisions recorded 2026-12-05 (D-RS19, 22, 23, 25-28, 30-34 accepted as recommended) · **Ledger:** [README.md](README.md)

**Goal:** the repo holds the server only; dossier steps S0-S9b ([sgw-wiki/repo-slimming.md](../sgw-wiki/repo-slimming.md)) without losing evidence, patch procedures, packet history, test contracts or dev workflows.

**Hard rules**
- No move or delete (S2-S7, S9b) on a path an open or unknown campaign owns (D-RS14, D-RS16); `inventory/ownership.tsv` decides.
- No `docs/analysis/` folder leaves before its campaign is closed and tagged `archive/ledger/<slug>`. None is tagged today.
- Pre-move grep before every move (`premove_grep.py`, or `git grep -n -F` until RS-07 merges); every citer fixed in the same PR.
- Never block NPC Combat or Worldforge. Repo and wiki stay separate. Docs CRLF. No `db/scripts/` migrations.

**Next action:** only held S2..S7 and S9b remain (RS-29/30 wait on D-RS32/D-RS33; RS-31..54 held). Nothing moves while NPC Combat, Worldforge, launcher, OIDC and relay own paths, and no `docs/analysis` folder moves before its campaign is closed and tagged. Wave 5 (RS-25..28, S8) merged as PR #2260: 5 commits, one reviewer pass applied (README stale text, no-tag guard making `released` unknown, extra tests, CLI warn and exit 1 on a `systems.toml`/gap-row mismatch). All `systems.toml` entries are still empty, so the export is all `unknown`; `deployed` and `observed` stay unknown (D-RS32, D-RS33, out of scope); the new CI step first ran on #2260. Wave 3 and wave 4 are done. Owner items open (README F18, F22..F24): (a) decided by owner: UATPending is not a label: UAT state is noted in the issue comment; (b) decided by owner: leave as is (the approval hash covers the body only); (c) no revocation, and the last editor can approve: document both limits; (d) the issue forms set no issue type; (e) the RS-11 guard cannot see `crates/launcher/desktop/shell` (F18). D-RS28 is done: 10 labels, issue types `Campaign`, `Wave`, `Packet`, and Project "Campaigns". Wave 2 fix pass added the `tools/README.md` rows.

**Held by no campaign (S0, S1, S9a, S8), in wave order:** wave 1 (RS-01..06) done, wave 2 (RS-07..12) done, wave 3 (RS-13..17) done, wave 4 (RS-19..24) done and reviewed (PR pending), wave 5 (RS-25..28) merged as PR #2260; RS-29, RS-30 held on D-RS32, D-RS33.

**Held, and by whom**
- RS-31 ledger batches: each batch's citer owners (RS-03); NPC Combat holds the `crates/cell*` and `db/resources` citers.
- RS-32 whole `docs/analysis/`: every open campaign + RS-18 pilot + D-RS26.
- RS-34..36 `deprecated/`: NPC Combat, relay. RS-37: D-RS34.
- RS-38..43 launcher repo: launcher campaigns, OIDC, relay (RS-40 also NPC Combat).
- RS-44..48 workflow and tools repos: every open campaign; tools also Worldforge.
- RS-49 wiki docs: wiki W6. RS-51..53 `docs/protocol/`: wave 4, relay, NPC Combat.

**Owner decisions (recorded 2026-12-05, accept all recommended):** D-RS19, D-RS22, D-RS23 (deviate from dossier § 5 S0); D-RS25, D-RS26, D-RS27, D-RS31, D-RS32, D-RS33, D-RS34 as recommended. Open actions: D-RS30 the IP, secret and name scan must pass before the study is committed.

**Restart must know**
- Designed on `origin/main` `6756299a2`; the main checkout was ~230 commits behind. Re-fetch before RS-02.
- `rg` is not on the PowerShell PATH; use `git grep`. Fixed-string counts over-report (F5).
- `harness-tuning` may forbid PRs to main until it ends; RS-02 records its state.
- Decision IDs start at D-RS13 (the uncommitted study used D-RS1-12).
- Held packets are outlines: the architect re-slices each against the wave 1 inventory before dispatch.
