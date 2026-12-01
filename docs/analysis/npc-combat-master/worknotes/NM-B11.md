# NM-B11 ruling (architect, after review pass 3)

Ruling: **accept**. Date 2026-11-30. Head 56037b9ec on `npc-combat-master/b11-npc-b11`. Inputs: `.claude/reports/npc-combat-master/NM-B11-coder.md`, `NM-B11-review-1..3.md`, `NM-B11-fix-1..2.md`; spec `work-packets-r3c.md` § NM-B11. No file in the packet changes. There is no review pass 4.

## Why

- All three acceptance items of the spec have passed since pass 2, and pass 3 re-checked them against its own live-DB run (2 passed, the DB ran, 14 `NM-B11 A ` / `NM-B11 B ` rows):
  - two cases with every pairwise distance;
  - per case, whether any pair ends closer than its combined radii (Case A: YES for pair 1-2 on the STRONGLY INFERRED radii of `re/appearance-proxy-size.md`; Case B: 0.00 m);
  - the NM-B12 proposal paragraph, which names D-NM31 and OD-3.
- Lane fmt, clippy `-D warnings` and nextest are green. The worknote is CRLF and the test is LF. `git diff --check 55bf85ea7..HEAD` is clean. Shared rule 4 owes no revert proof.
- Pass 3 raised one note only: N1, the `Co-Authored-By` trailer on 56037b9ec.

## Review-3 N1 (trailer): rejected, no reword

- The trailer reads `Claude Haiku 5.5`. `packet-coder` runs on `model: haiku` (`.claude/agents/packet-coder.md`), and the fix-2 coder says it is that model. The line names the model that wrote the commit, so it is correct.
- Rewording it to `Claude Sonnet 5.5` would credit a model that did not write the commit. It would also rewrite branch history, which shared rule 8 forbids. Do not reword, amend or rebase 56037b9ec.
- Commits 1fc56a5c6 and 711211c95 carry the Sonnet line because the brief dictated it. Do not rewrite them either: they are unpushed history, and the wave PR is squash-merged (see #2116). FU-2 fixes the cause.

## Coordinator steps now (no packet-coder pass)

1. Set NM-B11 to Reviewed-ship. No fix commit is owed.
2. Check that the worktree is unchanged apart from this note: `git -C C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b11 diff --stat 56037b9ec HEAD` lists only `docs/analysis/npc-combat-master/worknotes/NM-B11.md`.
3. Have `ops` merge `npc-combat-master/b11-npc-b11` with `--no-ff` into the live wave B2 integration branch, in the r3c merge order (B02, B09, B11, B13, B04, B07, then B12). B02 and B09 already reached main in #2116. If `origin/npc-combat-master/b2-integration` is behind main, `ops` cuts a fresh `b2-integration` from current main before merging (this branch's base 55bf85ea7 is on main).
4. Keep the branch name `npc-combat-master/b11-npc-b11`; do not rename it.
5. When NM-B13 merges, `roster/mod.rs` may conflict by one line. Keep both lines, `mod convergence_investigation;` before `mod hold_distance_investigation;`. Re-run `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell investigation` on the integration worktree.

## Follow-ups (ledger edits at the next amendment; not this worktree)

- **FU-1, input to the NM-B12 gate.** The architect who writes the NM-B12 spec puts a lone-NPC control first:
  - the same harness and setup as `roster/convergence_investigation.rs`;
  - 71 alone at 120 degrees, 15 m, then 73 alone at 240 degrees, 15 m;
  - record the stop distance and the first launch (tick, distance).

  The reason: NM-B05 measured 3.00 m for 71 and 73 alone at bearing 0, but here they stop at 1.00 m. If a lone NPC also stops at 1.00 m at those bearings, the cause is chase policy, not crowding, and B12 fixes it separately from separation.

  The B12 spec must also cover NPC-inside-player. Template 71's STRONGLY INFERRED radius is 1.42 m, so a stop at 1.00 m from the player's centre puts the Carnosaur inside the player. Review 3 § 7 asks for both cases.

  Neither item is an owner decision. D-NM31 stays where the worknote puts it (OD-3, raised at the gate unless settled).
- **FU-2, briefs and reviews.** Fill a commit's attribution lines from the model of the agent that makes it: packet-coder Haiku, packet-reviewer Sonnet, architect Opus. Do not use a fixed string. Packet-reviewers check that the trailer names the dispatched agent's model. This note's commit carries the Opus line for that reason (`.claude/agents/architect.md`, `model: opus`).

No BlockedDecision. No owner question.
