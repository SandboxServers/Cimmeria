# a7-owner-1 ruling (review pass 1, verdict decision)

> **Type:** reference (architect ruling). **Date:** 2026-12-08. **Reviewed head:** `036d94ebf` on `npc-combat-master/a7-owner-1` (worktree `nm-a7-owner-1`). **Inputs:** `.claude/reports/npc-combat-master/a7-owner-1-review-1.md` and `a7-owner-1-architect.md` in that worktree.

## Summary

| Item | Ruling |
|---|---|
| R1. NM-U63 has no spec, and its gate ignores D-NM98 (d) | **Set back.** NM-U63 becomes BlockedDecision (D-NM98 (d)) and then waits for an architect re-spec (§ 4.15, not written). It is not dispatchable. No spec is written in this ruling. |
| R2. NM-U03 live-DB thresholds cannot pass with the current harness (review N1) | **Re-spec.** The harness counts a launch from each ability's cooldown expiry, the coder takes a baseline before the fix, an upper bound guards against over-counting, and the evidence line is reworded. The thresholds (at least 4 in 20 s, at least 6 in 30 s) stay. |
| R3. Review notes N2, N3, N4 | **Accepted as written.** |

Apply R1 to R3 in worktree `nm-a7-owner-1` as one commit on top of `036d94ebf`. Do not change any other text or file, then run review pass 2. Every file below is under `docs/analysis/npc-combat-master/` and is CRLF: use Edit on the existing file, and keep CRLF.

## R1. NM-U63: BlockedDecision (D-NM98 (d)), then an architect re-spec

**Why it is set back instead of re-specced here.**

1. D-NM95 names the music that is on by default: "the original engagement music (#2156, #2182, #2222)". NM-U63's later events did not exist when the owner answered, and D-NM44 plus Lomiada's addendum 7 ask for an approved configuration. So D-NM98 (d) cannot be answered from the owner's words, and the architect may not choose it.
2. The § 19 list cannot be sliced yet. Read against [re/combat-music.md](../re/combat-music.md):
   - entry, add (Aggro), exit, leash and death already ship in #2182 (§ 1);
   - intensity and difficulty (`Color`) are computed by the client, and #2182 deliberately never sends them (§ 1, § 2.4);
   - `HealthLow` and `FocusLow` are read by no music condition, so they cannot be heard (§ 2.3);
   - "remove" (AllyLeave) points at a theme with no samples (§ 2.2);
   - H07-3 rules out changing the shipped Intensity and health/focus divergences.

   What is left for a server packet depends on (d) and on the V15 or V2/V7 lab answers (combat-music.md open questions 1 to 4). That needs research and a slice, not a ruling.

**BlockedDecision text for the owner (D-NM98 (d), restated; this text replaces part (d) where the edits below say so):**

> D-NM98 (d): Your D-NM95 answer turns on the engagement music that is already built (#2156, #2182, #2222). NM-U63 would later add more of the original music events (for example a reset cue, or other cues from the original list), using only the original client music. When each of these new events lands, should it (i) be on by default and follow the same off setting as the existing music, or (ii) ship switched off and be turned on one at a time after you approve each? RECOMMENDED by the architect, not decided: (i), behind the same server switch `CIMMERIA_ENGAGE_MUSIC`, with no new switch.

**Constraint on the later § 4.15 re-spec (architect only, recorded so the re-spec starts from it):** start with a table that sets each of the 11 § 19 items against combat-music.md § 1 to § 2.6 as shipped, client-computed, inaudible, silent, or open. Spec only the open items. Every new send goes behind the existing `CIMMERIA_ENGAGE_MUSIC` gate in `engage_music.rs`. If (d) is answered (ii), the re-spec also adds a per-event gate.

**Edits (exact):**

1. `work-packets-ad7.md`, § 5 table, row `| E | NM-U63 | ...` (line 310):
   - Gate cell: replace `the NM-H07 plan (#2222, met); D-NM95 answered 2026-12-08 (met)` with `the NM-H07 plan (#2222, met); D-NM95 answered 2026-12-08 (met); D-NM98 (d) (owner: later events on by default, or one by one); architect re-spec § 4.15 (not written)`.
   - Status cell: replace `Ready at gate (architect re-specs; not started)` with `BlockedDecision (D-NM98 (d)); then BlockedDependency (architect re-spec § 4.15); do not dispatch`.
2. `addendum-7-gate.md`:
   - Line 17 (row D-NM95), last cell: replace `NM-U63 (Ready at gate)` with `NM-U63 (BlockedDecision, D-NM98 (d); re-spec § 4.15 not written)`.
   - Line 20 (row D-NM98), Decision cell: replace the sentence that starts `(d) Whether NM-U63's later events` and ends `or are switched on one by one.` with the quoted D-NM98 (d) owner text above: start it with `(d)` instead of `D-NM98 (d):` and leave out its `RECOMMENDED` sentence. In the `RECOMMENDED by the architect, not decided:` sentence of the same cell, replace `(d) on as each one lands.` with ``(d) (i), on as each one lands, behind the same server switch `CIMMERIA_ENGAGE_MUSIC`, with no new switch.`` Last cell: replace `NM-U63a` with `NM-U63a; NM-U63 (part (d))`.
   - Line 46 (owner batch row 17), last cell: replace `NM-U63a` with `NM-U63a, NM-U63 (part (d))`.
3. `README.md`:
   - Line 292 (row D-NM95), last cell: replace `NM-U63 (Ready at gate)` with `NM-U63 (BlockedDecision, D-NM98 (d))`.
   - Line 295 (row D-NM98), last cell: replace `NM-U63a` with `NM-U63a; NM-U63 (part (d))`.
4. `owner-decisions.md`:
   - Line 68: replace `(owner; NM-U63a)` with `(owner; NM-U63a; part (d) also blocks NM-U63)`.
   - Line 69: replace `NM-U63 Ready at gate` with `NM-U63 BlockedDecision on D-NM98 (d)`.
5. `addendum-7-ledger.md` line 47: replace `NM-U63 Ready at gate` with `NM-U63 BlockedDecision (D-NM98 (d)), re-spec § 4.15 not written`.
6. `RESUME.md`:
   - Line 14: replace the whole line with `2. **NM-U63** (BlockedDecision, D-NM98 (d)): engagement music completion. It has no spec and is not dispatchable. The architect writes § 4.15 after the owner answers D-NM98 (d). The default flip is NM-U63a (D-NM98).`
   - Line 30: replace `and whether later events are on.` with `and whether later events are on (part (d) also blocks NM-U63).`
   - The line count stays 37.

**Verify:** `git grep -n -F -e "NM-U63 (Ready at gate)" -e "NM-U63 Ready at gate" -e "NM-U63** (Ready at gate)" -- docs/analysis/npc-combat-master` returns nothing, and `git grep -n "Ready at gate (architect re-specs; not started)" -- docs` returns nothing.

## R2. NM-U03: count launches from the cooldown expiry; reword the evidence

Review N1 is accepted, with three additions. First, the coder measures a baseline with the new counting before changing behaviour, so the pre-fix 710 count becomes a measurement rather than an inference. Second, an upper bound (one 710 launch per 2 s cooldown) catches over-counting. Third, the U02 worknote gets a correction line. The thresholds stay as they are.

**Edits (exact), all in `work-packets-ad7.md` § 4.14 unless stated:**

1. **Evidence** (line 189): replace the whole line with:
   `- **Evidence:** U02 measured six 584 launches inside reach in 30 s at 2 m for templates 34, 1380 and 1381 (class (a); CURRENT CIMMERIA IMPLEMENTATION, [nm-u02](worknotes/nm-u02-jaffa-melee-mix.md)). Its 710 count of one is an undercount: the harness saw a launch only as an off-to-on cooldown edge, and a wake at the 710 expiry relaunches 710 in the same pass, so it never sees the edge (STRONGLY INFERRED, a code read in review a7-owner-1 pass 1; step 0 of the live-DB tests measures the true count). 584 has a 3 s cooldown, 710 a 2 s one.`
2. **Rules**, item 9 (line 199): replace `files changed (net lines), every lane call and its result, the revert proof, open questions.` with `files changed (net lines), the step 0 baseline lines, every lane call and its result, the revert proof, open questions.`
3. **Live-DB tests:** directly after the line `- **Live-DB tests** go in ...jaffa_melee_casts.rs:` (line 247) and before `  1. Rename ...`, insert this block, indented like the items under it:
   ```
     0. **Count launches from the cooldown expiry, then take a baseline. Do this first, before any edit under `crates/cell-combat/`.** In `run`:
        - Replace `let mut was_cooling: std::collections::HashSet<i32> = Default::default();` with `let mut last_expiry: std::collections::HashMap<i32, std::time::Instant> = Default::default();`.
        - In the `for ability in [584, 710]` loop, replace the `let cooling = ...;` statement with `let expiry = mgr.get_entity(NPC).and_then(|e| e.abilities.ability_cooldowns().find(|(id, _)| *id == ability).map(|(_, c)| c.expires_at));`. Replace `if cooling && !was_cooling.contains(&ability) {` with `if let Some(x) = expiry.filter(|x| last_expiry.get(&ability) != Some(x)) {`. Keep the body of that `if` unchanged (the `p`, `n` and `dist` lines, `last_launch`, the `Row::Launch` push and the step-in block), and add `last_expiry.insert(ability, x);` as its last statement.
        - Delete the `if cooling { was_cooling.insert(ability); } else { was_cooling.remove(&ability); }` block.
        - Replace the two comment lines above the loop with: `// A launch is a new cooldown expiry for that ability. A refunded or swept entry reads as None and is skipped. NM-U03 (review a7-owner-1): the old off-to-on edge missed a 710 relaunched in the pass where its cooldown expired.`
        - **Baseline:** with only this change made, run `pwsh tools/build-lane/live-db-test.ps1 jaffa_melee`. Copy the three `NM-U02 template=...` lines into the report under "Baseline (expiry counting, before the fix)". All four existing tests must still pass, since none of them asserts a 710 count. If one fails, stop and report `blocked` with the rows.
   ```
4. **Live-DB test 1** (lines 249-252): after the bullet `there are at least 4 launches of 710;` add the bullet `there are at most 11 launches of 710 (one per 2 s cooldown in 20 s; guards the counting);`. Line 253: replace `Revert: the U02 rows (584 six times) fail it.` with `Revert: the step 0 baseline rows (584 launches at 2 m) fail it.`
5. **Live-DB test 2** (lines 255-258): after the bullet `at least 6 launches of 710;` add the bullet `at most 16 launches of 710 (one per 2 s cooldown in 30 s);`.
6. **Thresholds** (line 262): replace the whole line with ``  - **Thresholds:** the bounds (710: at least 4 and at most 11 in 20 s; at least 6 and at most 16 in 30 s) are counted with the step 0 expiry counting. If a green run is outside them, do not change a bound or the counting. Stop, and report `blocked` with the rows and the baseline.``
7. **Lane, in order** (line 268): directly after `- **Lane, in order:**`, insert ``  0. The step 0 baseline (`pwsh tools/build-lane/live-db-test.ps1 jaffa_melee`, before any edit under `crates/cell-combat/`).``
8. **Stop** list: replace `  - a 710 count is below its threshold;` with `  - a 710 count is outside its bounds (expiry counting, step 0);`. Below it, add `  - the step 0 baseline fails an existing test;`.
9. `addendum-7-gate.md` line 11 (row D-NM89), Reason cell: replace `The U01/U02 rows show 584 launched six times to one 710 at 2 m (CURRENT CIMMERIA IMPLEMENTATION)` with `The U01/U02 rows show 584 launched six times inside reach at 2 m (CURRENT CIMMERIA IMPLEMENTATION); U02's 710 count of one is a harness undercount (review a7-owner-1)`.
10. `worknotes/nm-u02-jaffa-melee-mix.md`: after line 17 (`Launch list for each: ...`), insert an empty line, then ``> **Correction (review a7-owner-1, 2026-12-08):** `launches_710=1` is a harness undercount, not a measurement. `run` saw a launch only as an off-to-on cooldown edge, and a wake at the 710 expiry relaunches 710 in the same pass. The 584 counts stand. NM-U03 step 0 re-measures both with expiry counting.`` Change nothing else in that file.

**Verify:**
- `git grep -n "one 710" -- docs/analysis/npc-combat-master` shows no claim that 710 launched once, except where the text calls it an undercount.
- In § 4.14, step 0 (`last_expiry`) comes before live-DB item 1, and the thresholds read 4/11 and 6/16.
- `§ 4.14` still has no `cargo` call outside `lane.ps1` or `live-db-test.ps1`.

## R3. Review notes N2, N3 and N4: accepted as written

1. **N2:** `registry/implementation-matrix.md` line 13: replace `U01, U02, U14 analysis merged; D-NM89 open` with `U01, U02, U14 analysis merged; D-NM89 answered 2026-12-08 (melee only inside reach); NM-U03 Ready`. Do not touch any C17 cell. Verify: `git grep -n "D-NM89 open" -- docs` returns nothing.
2. **N3:** `work-packets-ad7.md`: insert one empty line between the `- **Not tested:** ...` line of § 4.14 and `## 5. Waves B to F ...`. Verify: the heading has a blank line above it.
3. **N4:** `work-packets-ad7.md` § 4.14 Code step 4: after the sentence ending ``the `tracing::debug!` takes `decision_outcome = outcome` and is otherwise unchanged:``, before the code block, add: ``When `melee_wait` is true, emit the same `tracing::debug!` with the message `NPC AI: Jaffa in melee reach, waiting for its melee swing (D-NM89)`; otherwise the existing message. A `tracing` message must be a literal, so use `if melee_wait { tracing::debug!(...) } else { tracing::debug!(...) }`.`` The Stop line `fight.rs would pass 700 lines` stays.

## Not changed by this ruling

- D-NM89, D-NM91 and D-NM95 stay OWNER DECISIONS. NM-U03 stays Ready once R2 is applied. NM-U63a stays BlockedDecision (D-NM98).
- The commit-trailer deviation in `036d94ebf` (review "Not fixed" item 4) is left to the orchestrator.
