# NM-B10 ruling (review pass 3, verdict fix)

Architect ruling, 2026-11-30. Reviewed head `31a5798df` on `npc-combat-master/nm-b10-body-dimensions` (merge base `228cab1cc`). Inputs: `work-packets-r3b.md` § NM-B10, `work-packets-r3c.md` row NM-B10 (line 154) and § NM-B12, README D-NM31, `NM-B10-review-1/2/3.md`, `NM-B10-fix-1/2.md`.

## Ruling: accept-with-followup, after one mechanical fix pass

The doc meets B10-1 and B10-2, and the r3c rows (a) and (b) are present and re-verified from raw tag bytes. Both pass-3 notes are correct and mechanical. They are applied as written in fix pass 3. A light ruling check replaces a fourth full review. The other items go to follow-ups outside this packet.

- **N1 (300 lines vs "under 300"): apply as written.** The spec cap holds; the 500 doc cap does not waive it. Line 247 only repeats r3c row 154. The V02-F link is already made at the NM-B12 gate (r3c § NM-B12: each cut names its V02 row). Nothing is lost.
- **N2 (STRONGLY INFERRED vs UNRESOLVED in table (a)): apply as written.** No native default or override was read, so UNRESOLVED is the only label that matches B10-2, the Status cells, the Summary, line 237 and open-items row 285. One claim gets one label.

## Fix pass 3 (fresh packet-coder, worktree nm-b10)

- Edit only `docs/analysis/npc-combat-master/re/body-dimensions.md`. Apply N2 first (line count unchanged), then N1 (delete line 247 and the blank line 248).
- Keep CRLF on every line. If you rewrite the file, use `[IO.File]` with the absolute path and join lines with "`r`n". Do not rely on Push-Location.
- Make one new commit: `docs(re): NM-B10 review fixes, pass 3`. Do not amend, rebase, stash, prune or push.
- Run no `cargo fmt`, `clippy` or `test` for this docs packet. The only cargo call is the informational nextest run below.
- Verify, run from the worktree root, and paste the output into the report:
  - `rg -n "runtime value STRONGLY INFERRED" docs/analysis/npc-combat-master/re/body-dimensions.md` returns nothing.
  - `rg -c "runtime value UNRESOLVED" docs/analysis/npc-combat-master/re/body-dimensions.md` returns 6.
  - `git diff --stat 228cab1cc..HEAD -- docs/analysis/npc-combat-master/re/body-dimensions.md` shows 298 insertions. Use the recorded base, not `origin/main`, which may have moved. The path filter leaves out this worknote, which is the branch's only other file.
  - `git ls-files --eol docs/analysis/npc-combat-master/re/body-dimensions.md` shows `w/crlf`.
  - `([regex]::Matches([IO.File]::ReadAllText('<abs path>'), '(?<!\r)\n')).Count` is 0.
  - Line 246 is blank, and line 247 is `## Spacing proposals for NM-B04 (RECONSTRUCTED)`.

## The three failing cimmeria-cell-combat tests

They are not NM-B10's. The diff is one `.md` file on the current main base. The three tests store into and clear the process-global NameBook (`cimmeria_names::global()`). That races only when tests share one process, as they do under plain `cargo test`. The repo runner (CI, pre-PR checks and the lane) is nextest, which runs one process per test. The fix-2 coder should not have run cargo on a docs packet at all.

- **Nextest in nm-b10: yes, once, as evidence and not as a gate.** Same coder, after the commit, in the foreground: `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b10; pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell-combat use_ability`. It reuses the target directory that is already built. Report the summary line and the log path. NM-B10 is accepted whatever the result.
- **Follow-up: an issue, not a campaign packet.** About 30 test files share the pattern across cell-combat, cell-world, base-methods and other crates. It is test-harness hygiene, not an NF finding. If nextest reports 300 passed, the orchestrator has ops file one low-priority issue: "Tests that store into the process-global NameBook race under plain cargo test". Name the three tests and both lane logs, and propose a serialising lock in the names test support. If nextest fails, file it as a main bug with the failures file and tell the user.

## D-NM31 (coordinator routing, not a doc fix)

NM-B10 found **script-default** blocking (`Default__Pawn` `bBlockActors` 1, ORIGINAL CLIENT VERIFIED). It did not read the runtime value. So D-NM31's condition ("if NM-B10 finds no original pawn-pawn blocking") is **neither met nor cleared**. D-NM31 stays Conditional. It is not raised now and is not a BlockedDecision from this packet. The open question is a static RE read, which belongs to NM-B09 (same native `PawnAppearanceProxy` / `APawn` path):

- **NM-B09 scope amendment** (orchestrator, in the next ledger commit, not on this branch): add an acceptance row. "Native override of pawn-pawn blocking: does native code clear or override `bBlockActors` or `CollisionCylinder.BlockActors` for SGW NPC pawns (the `APawn` native default, `SetCollision` callers on the `PawnAppearanceProxy` path)? ORIGINAL CLIENT VERIFIED or UNRESOLVED, static only."
- **NM-B12 gate rule:**
  - If B09 finds no override, blocking counts as original. D-NM31 is not raised, and the separation mechanism ships ORIGINAL CLIENT VERIFIED. The distance still takes its label from the radius source (B09/B03).
  - If B09 finds an override that clears blocking, D-NM31 is raised.
  - If the question is still UNRESOLVED, the gate raises D-NM31 as a BlockedDecision, and OD-3 states "script default blocks; runtime unresolved".
- README D-NM31 row and OD-3: add "NM-B10: script default blocks (verified); runtime override UNRESOLVED; settled at the NM-B12 gate with NM-B09". The coordinator does this in the same ledger commit.

## Other follow-ups

- `tools/upk_parser.py` `read_export_properties` loses sync on inline-value bool tags (review-2 and review-3). The orchestrator has ops file one issue, citing exports 10293 and 12550 in `Engine.u` as the reproduction. It is not fixed in this campaign.
- Hover/flight (69, 81, 1396), attack-clip reach, `TM` decode, runtime rescale, and the Titan/ScavDog forward axes stay UNRESOLVED with named next sources. They feed the NM-B12 gate. No new packet is opened now.

## Ruling check

Yes, a light one. A packet-reviewer re-runs only the six verifies above against the fix-pass-3 commit and returns pass or fix. No new findings are accepted at this check. A pass accepts NM-B10. A fix goes straight back to the architect, not to a pass-4 review.

## Integration note

The branch checked out in `nm-b10` is `npc-combat-master/nm-b10-body-dimensions`, not the `b10-body-dimensions` the spec names. Ops merges the branch that is actually checked out into `r1-integration`. The NM-B10 row of the packet index in README.md (find it by packet ID) becomes Done at wave R1 integration (coordinator-owned). Retire the worktree once it is merged into the integration branch.
