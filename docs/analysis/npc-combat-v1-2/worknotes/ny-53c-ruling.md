# NY-53c ruling (review pass 1, verdict `decision`)

TEST ONLY / NOT TESTED LIVE. Nothing here was run in the client or the lab.

## Ruling

**Accept, with a fix round and a follow-up packet.** NY-53c's spec (reconcile § 3) asks for an investigation and no fix, and it expects class (a) to end as an owner question. Reaching that answer is the packet doing its job, so nothing in the packet is blocked.

- Pass-1 fix notes N1-N5 stand, amended below. A fresh packet-coder applies them in worktree `ny-53c`, and review pass 2 follows.
- The class (a) choice goes to the owner as **D-NY15** (BlockedDecision, below). It gates a new packet, **NY-53j**. NY-53c does not wait for it.
- Merge: once pass 2 is clean, NY-53c ships into PR 2 in its R2 slot, in the order NR-41a, NY-53c, NY-53e (`merge-noff.ps1`).
- The coordinator adds D-NY15 to reconcile § 5 and to README "Owner decisions open" at the next ledger update. This note edits neither.

## What I checked

- N1 is confirmed. `Send.ability` comes from `last_launch` when a cast is first seen (`jaffa_melee_casts.rs:106`). A new 584 cast launched after a 710 is therefore tagged 584 and trips `stale_584_send_after_710` with a false positive.
- N2 is confirmed. The step-in assertion at lines 200-203 contradicts test 1, which pins 584 launching at 2.0 m. It passes only by timing.
- N3 is confirmed. There is also a doc mismatch: the `Row::Send` comment says "None when not in the map", but `sequence` is an `i32` read from args bytes 0-3. Those bytes are the KismetEventSetSeqID (`npc_weapon_nvps.rs:25`), and the last 4 bytes are the InstanceId (cast id, `:36`).
- N4 and N5 are confirmed. `tools/build-lane/live-db-test.ps1` exists.
- The class (a) mechanism is confirmed in `ability_select.rs:170-192`. The melee branch returns only an off-cooldown melee ability. Otherwise it falls through to the id-sorted `in_reach` walk, where 584 passes. D-NC4 decided only the off-cooldown case. D-NY3 is about holding the band and does not cover this. `evidence-registry.md:74` already records "584 fires at range and while 710 cools" as CURRENT CIMMERIA IMPLEMENTATION.
- I agree with the reviewer that class (c) is not excluded. The tests show only what the server sends. Whether the client's ranged FX outlives its cast is a question for L3-J (NY-53b) and NY-53a.

## Fix round (packet-coder, pass 2)

Rules the coder carries, since it does not load CLAUDE.md:

- Host: windows. Use PowerShell, never Bash. Run every command with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\ny-53c;` first.
- Every compiling cargo call goes through `pwsh tools/build-lane/lane.ps1 cargo ...`. Live-DB tests run through `pwsh tools/build-lane/live-db-test.ps1 <filter>`. Run both in the foreground, never in the background.
- Edit only `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/jaffa_melee_casts.rs` and `.claude/reports/npc-combat-v1-2/NY-53c-coder.md`. Make no server code change and touch no docs or seeds.
- Keep the file under 500 lines (hard cap 700). Add no `helpers.rs` or `utils.rs`.
- Make a new commit; do not amend 0cff86fdd. Do not push.

Fix notes:

- **N1** as written, with one amendment. Move `Row`, `stale_584_send_after_710` and the new pure `#[test]` out of `mod live_db` to file level, so the unit test runs in the plain nextest lane with no database. `mod live_db` then uses `super::Row`. Check: `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell jaffa_melee_casts` runs the unit test and it passes.
- **N2** as written. The step-in test must pass in 3 consecutive `live-db-test.ps1 jaffa_melee_casts` runs.
- **N3** as written. Also change the `Row::Send` doc so it says `sequence` is the KismetEventSetSeqID (args bytes 0-3) and `cast` is the InstanceId (the last 4 bytes).
- **N4** as written. The commit body also carries the line `Class (a) pinned; class (b) absent in these runs; class (c) not excluded (L3-J).`
- **N5** as written, with two additions:
  - Name the event set of template 1380 once. The spec asks for "event set, sequence id".
  - Word the class finding as: (a) observed; (b) absent in these runs; (c) not excluded. Do not claim (a) is the only cause of Lomiada's report.

Final checks before the commit:

- `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-cell -- --check`
- `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`
- `pwsh tools/build-lane/live-db-test.ps1 jaffa_melee_casts`, expecting 3 live-DB tests plus the unit test passing.

## D-NY15 (BlockedDecision, owner)

ID note: this question was first written as D-NY14 in the ruling. D-NY14 is already the Rhinolion nameplate decision (seed 'Rhinolion' on template 75), so the Jaffa question is D-NY15. Status stays BlockedDecision.

**Question.** The target is inside melee reach and the NPC's melee ability is cooling. May the NPC fire its ranged ability? Today it does: the Jaffa fires 584 at 2 m between 710 swings, about 4 times in 20 s in the NY-53c test. That is one cause of the ranged FX and sound in melee that Lomiada reported (1d). It may not be the only cause, because class (c) is open.

**Options.**

- **A. Keep the current rule.**
  - Ranged fires while melee cools. No code change.
  - NY-53c test 1 stays as the pin.
  - The UAT 1d "ranged-in-melee" item is closed as by design, citing D-NY15. Any FX left over after a 710 launch goes to NY-53a as class (c).
- **B. A shared NPC rule.**
  - Inside its melee reach, an NPC that knows a usable melee ability waits for it and does not choose a ranged one.
  - Pets are exempt (as in D-NC4). NPCs with no melee ability are unchanged.
  - This is one rule in the shared selector, not a Jaffa workaround. It applies to every set that carries both kinds, which today are sets 4 and 5. It is server-only and needs no client patch.
  - It changes no damage value, but the Jaffa casts less often in melee, so its damage per minute falls. Under Lomiada's no-balancing rule, nothing is retuned to make up for that.
- **C. Decide after L3-J.**
  - L3-J (stand at 2 m for 30 s, watching launches, sends and the FX after a 710 launch) is already planned in NY-53b.
  - It shows whether the FX Lomiada saw matches the 584 launches one to one (class a) or outlives its casts (class c). The owner then picks A or B with that evidence.

**Recommendation: C, then B.** L3-J costs nothing extra, because it already runs in NY-53b. Lomiada filed this as a defect, and B is the shared-pipeline fix his rules prefer over a per-creature one. If L3-J shows class (c) alone, pick A and fix the client side through NY-53a.

## NY-53j (follow-up packet, BlockedDecision: D-NY15 = B)

- **Agent:** packet-coder. **Host:** windows.
- **Depends:** D-NY15 = B, NX-32c merged (per-template reach), and L3-J graded.
- **Commit:** `feat(npc-ai): NPCs wait for melee inside reach (NY-53j)`.

**Files:**

- `crates/cell-combat/src/cell/service/npc_ai/ability_select.rs` (348 lines). Change the melee branch: when no off-cooldown melee ability is found, but the NPC knows a melee ability that passes the pet and Titan filters and reaches `target_dist` (ignoring cooldown), return `None`. `fight.rs:188-191` already keeps the NPC tracking on `None`.
  - Read reach through NX-32c's `melee_reach.rs` lookup, not `NPC_MELEE_RANGE`.
  - Update the "Melee first inside reach" doc comment.
- `fight.rs` (590 lines): one comment bullet in the list at :173-186, and no logic.
- NY-53c's `jaffa_melee_casts.rs`: flip test 1 to "inside reach only 710 launches", and add that assertion back to the step-in test.

**Tests and revert proof:**

- New unit tests next to the existing selector tests, each checking the selector's pick:
  - a set-4 Jaffa at 2 m with 710 cooling gets `None`;
  - at 2 m with 710 ready it gets 710;
  - at 15 m it gets 584;
  - a ranged-only NPC at 2 m still gets its ranged ability;
  - the pet tests are unchanged.
- Revert proof: removing the new branch fails the 710-cooling test.

**Docs and lane:**

- Docs (CRLF): update the D-NC4 paragraph in `docs/gameplay/npc-ai.md` and the `evidence-registry.md:74` row.
- Lane: Q2 on `cimmeria-cell-combat`, then `live-db-test.ps1 jaffa_melee_casts`.
