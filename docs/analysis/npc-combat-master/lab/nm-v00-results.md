# NM-V00 results: one-shot probe on ScavDog and Lenny

## Evidence identity (added 2026-12-05, NM-V08)

- **Server commit:** v0-integration `16fab1d9c` (base `d033bc49a`), local lab host (C12 header).
- **Database revision:** not recorded.
- **Client build:** not recorded in the session inputs (C12 header).
- **Patch state:** stock client, no campaign patch; no patch ids, order or hashes (C12 header).
- **Template and spawn ids:** ScavDog template 76, ability 1433, set 1624, sequence 3134 (`npc_ability_presentation.sql`, as cited in `.claude/reports-scratch/NM-LAB-s1-R1a2.md`); spawn 14302 (`NM-LAB-s1-R1a.md`); runtime entity 100432 (`NM-LAB-s1-R1a2.md`).
- **Timestamps:** 2026-12-02, server rows 13:11:01.9Z to 13:18:07.9Z (UTC; the client clock is UTC-6, per `NM-LAB-s1-R1a2.md`).
- **Log sources:** `combat.log` (`abilities.wire` `wire_sent` rows, v0-integration logs dir); `stdout.txt` (same rows, per `.claude/reports-scratch/NM-LAB-s1-fix1.md`); lab screenshots cited in `NM-LAB-s1-R1a2.md`.

**Status:** V00 run, partial. Pass, unresolved and blocked rows as listed below. Not a ship gate on its own: the ScavDog route keeps only if V00-1, 2, 6, 7, 8 and 9 all pass (NM-LAB-session-1 RS-7, scope line 183). V00-1, 2 and 9 are unresolved, so the route is not confirmed.

## C12 header

- **Server:** S-V0, v0-integration `16fab1d9c` (base `d033bc49a`). Local lab host. No address recorded here.
- **Client build:** not recorded in the session inputs.
- **Patch state:** stock client, no campaign patch (V00 is a stock-client probe).
- **Evidence classes:** S = server log row (`server.log`, `wire_sent`, `onEffectResults`); D = driver claim (client UI or telemetry report, no server row); F = frame (screenshot read against its timeline window); weak = few frames, or a still that cannot show the motion.
- **Status labels:** Pass; Pass with limitation; Unresolved; Fail; Fail as a test (evidence missing, redo); Test blocked; Not tested.
- **TEST ONLY:** none. Every graded row was run live. V00-3 and V00-4 were not run.

## Tested vs not tested

| Item | Tested | Not tested |
|---|---|---|
| V00-5 server wire rows (3134) | Yes, 139 of 139 sequences | Client side of the same rows |
| V00-6, 7, 8 (pose, camera, muzzle) | Frames only, 3 to 8 frames | Sound (no firearm sound telemetry) |
| V00-1, 2, 9 (bite, shown events, end pose) | Server sends and driver claims | Client rendering of the bite and the shown events |
| V00-3, 4 (x64dbg) | No | Blocked, see below |
| V00-10, 11, 12 | No | No kill reached, AMBRat not probed |

## Rows

| row | step | expected | observed | evidence | status |
|---|---|---|---|---|---|
| V00-1 | quadruped bite or lunge | frame shows what the dog does | Creature is a quadruped touching the player, head at the player's waist. No frame shows a distinct lunge or open jaw. The animation cannot be told from a still. | F, weak | Unresolved (server side: 3134 sent 139 times) |
| V00-2 | 3134 ability.shown on 10 of 10 casts | 10 shown events | Server: 139 of 139 `wire_sent` 3134 with `onEffectResults`. Client: 3134 recv on 5 of 6 sampled shown events. `lab_timeline` was not read for this row. | S (100%), D | Unresolved (server pass, client shown only as D) |
| V00-3, V00-4 | x64dbg breakpoints | breakpoints on the two functions | Not run | none | Test blocked (no agreed non-freezing breakpoints, RS-7) |
| V00-5 | wire rows name 3134 | `wire_sent` sequence 3134 | 139 of 139 | S | Pass |
| V00-6 | no humanoid pose on the dog | none on the creature | None seen on the creature in 8 frames. Creature mostly out of frame in the early frames. | F, weak | Pass with limitation |
| V00-7 | no recoil or camera shake | none | Camera static across the frames | F, weak (few frames) | Pass with limitation |
| V00-8 | no muzzle or firearm effect | none seen; no firearm sound event if telemetry is present | No muzzle or firearm effect in any frame. Sound half not tested. | F | Pass with limitation (RS-7) |
| V00-9 | end-pose frame shows no stuck pose | dog idle pose after 10 casts | End-pose frame shows the dead player, and in the later frames the dog is alive in a quadruped pose. Still frames cannot separate a stuck attack pose from a rest pose. | F, weak | Unresolved |
| V00-10 | death clip after `/gmkilltarget` | clip of the kill | Step not reached. No kill in any log. | none | Not tested |
| V00-11 | timing gap, recv to `onEffectResults` | gap measured | No rows | none | Not tested |
| V00-12 | AMBRat | probe | Not probed | none | Not tested |

**Note on V00-5 and V00-1.** The first pass (R1a) graded V00-5 as "Fail as a test", because the packet filter had the `abilities.wire` debug rows off. The re-run (R1a2) with the filter on shows 139 of 139 `wire_sent` 3134 rows. The row is graded on the re-run.

## Owner questions

None for V00. The ScavDog keep or rollback follows the V00-1, 2, 6, 7, 8 and 9 rule (RS-7). Until V00-1, 2 and 9 are resolved, the outcome is open.

## Next steps

1. Frames for V00-1 and V00-9: take a clip or a timed sequence of frames rather than stills.
2. V00-2: read `lab_timeline` for the shown events and pair them with the 139 server sends.
3. V00-10, 11: run a kill on the probe target after the x64dbg question is settled.
4. V00-3, 4: needs an owner decision on non-freezing breakpoints before any run.

## Route verdict (RS-7)

The ScavDog route is kept only if V00-1, 2, 6, 7, 8 and 9 all pass. Labels as the file states them: V00-1 Unresolved; V00-2 Unresolved; V00-6 Pass with limitation; V00-7 Pass with limitation; V00-8 Pass with limitation (RS-7); V00-9 Unresolved. Not all six pass, so **Route not established.**
