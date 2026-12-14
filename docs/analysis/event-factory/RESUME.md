# event-factory: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-12
> **Companions:** [Ledger](README.md), [amendments](amendments.md), [loop safety](loop-safety.md), [work graph](work-graph.md)

**State (2026-12-12, wave 1 boundary):** wave 1 (EF-01..07) is `ship` after wave review pass 2, tip on branch `ef-w1` (branch names are `ef-w1`, `ef-w1l`, `ef-NN`, not `ef/w1`); the wave 1 PR is next, then retire the `ef-01..07` worktrees on merge. Wave 1 is on `main` (PR #2338, squash). Wave 1L (EF-35..39, 69) is `ship` after wave review pass 2 on branch `ef-w1l`; its PR is next, then retire `ef-35..39`, `ef-69`, `ef-w1l` and `main-sync` on merge. Rulings R21 (release-on-comment manifest entries) and R22 (LG12 sees absent and scalar permissions) are in amendments.md. Next wave: 2G (EF-08, 40..42), branched from main after the 1L PR merges. Earlier: merge pass done. Loop safety (LS-01..10) and the work graph (WG-01..17, U0..U2) are folded in as EF-35..68 and EF-U3..U5 (mapping in README); D-EF39 added EF-69. 12 waves, 62 live packets, 6 owner runs, close-out EF-20. EF-14..19 Superseded. The ledger files are untracked in the main checkout; `ops` commits them onto `ef-w1` first.

**Waves:** 1 (EF-01..07) → 1L (35, 36, 37, 69, 38, 39) → 2G (08, 40..42) → 2 (10, 11, 13, 09, 43, 12) → 3 (21..26) → 4 (27, 44, 29, 30, 28, 31) → 5 (32..34) → G2b. Branch: 1L → G1 (45..50) → G2a (51..55) → G2b (56..59) → G3a (60..64) → G3b (65..68). One PR per wave from its integration branch; merge orders in each packet file.

**Start here:**

1. Campaign-packet § 0: check that no peer runs this campaign.
2. Now, in parallel: EF-01, EF-02 (wave 1) and EF-35, EF-36 (they merge into `ef-w1l` later). EF-69 follows 35 and 36.
3. Ordering rule: no writer workflow (wave 2 on) before 1L and 2G are on `main`.
4. EF-U0 after wave 2 (M1, M3, M4 with 36 labels, M9, one green watchdog run). EF-U2 any time (M6), before EF-24's review.
5. G1 may run beside waves 2G..5 once 1L is on `main`; G2a after wave 2 and G1; G2b after wave 5.
6. EF-U1 after wave 5 (M2, M7, M8). EF-U3 after G1 (M11). EF-U4 after G2b (M4 46 labels, M12).
7. Close-out EF-20 after EF-U1 and EF-U4; unmerged G3 and EF-U5 go to P3 (A14).

**Hazards:**

- Workflow files run only from `main` (F1); offline tests carry the weight.
- No cargo. Checks are foreground `python -m unittest` from the worktree root; `loop-lint` must stay `findings=0`.
- `.github/**`, `tools/**` LF; `docs/**` CRLF. Never hand-edit a lock (D-EF27).
- Never write a login, token, key or IP into a file. No agent handles the token (M2, EF-U2 owner-only).
- G3b packets EF-65, 66, 67 each edit `loop-graph.json`: strictly one after another.
- Never `git worktree prune`; never commit from the main checkout root.

**Owner rulings, 2026-12-12:** D-EF37 (Q1) No: the App gets no Variables: write. D-EF38 (Q2) Yes: starting rate limits accepted, recalibrated after EF-U1. D-EF39 (Q3) CHANGED from the plan default: CI on factory-pushed PR branches runs on GitHub-hosted runners only, never the colo runners; code reaches the colo runners only in the merge queue after owner approval. **Applied 2026-12-12** (amendments R20/A15): colo caps removed; EF-69 routes `factory/*` heads to hosted runners; LG15 and a `colo-runner` breaker/watchdog tripwire enforce it. D-EF40 (Q4) Yes: `loop-lint` becomes a required check (M9). Also ruled: no lab, Ghidra or x64dbg gate; robot use is free when judged necessary.

**Open decisions:** D-EF28 (quota thresholds, after EF-U1); D-EF26 only if `roles: all` is rejected. None blocks coding.

**Next ledger update:** at the wave 1 boundary.
