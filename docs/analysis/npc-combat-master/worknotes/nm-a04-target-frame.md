# NM-A04: target-frame server audit across the roster

Status: TEST ONLY / NOT TESTED LIVE. Live-DB investigation tests pin what the cell
sends a witness today. No runtime code changed. Finding: NF-02.

## Scope

- Templates: the 21 roster and reference templates from `spawnlist_debug_area_roster.sql`
  (rows 14340-14349, 14360-14364) and `spawnlist_debug_area_reference.sql` (14300-14304),
  plus Titan 79 (spawn 14320). Template 24 (NID) is the baseline.
- Lifecycle walk for humanoid 82 and creature 71, with NID (24) as the switch target.
- Test file: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/target_frame_roster.rs`
  (`live_db_investigation_target_frame_roster_enter_rows`,
  `live_db_investigation_target_frame_lifecycle_82_71`).

## Enter cascade, per template

The cascade is what the witness receives on EnteredAoI. Columns: name (`name_id`),
body set, component count, cascade method order, Health and Focus `[min, cur, max]`
from `onStatUpdate` and `onStatBaseUpdate`, and the payloads of cascade entries 8 and 16.

Entries 8 and 16 are compared for every row (NY-54b did not). They are identical in
all 21 rows: entry 8 = `01`, entry 16 = `00000000`. Focus is `[0, 200, 200]` in every
row, identical to the NID.

Health is `[0, H, H]` in both the stat and base frames, with `H` the template's own max
(250 for most rows, 400 for 1395, 450 for 1380/1381, 2350 for 211). The max is template
data; the shape of the frame is the same in every row.

| Tmpl | name_id | body set | comp | methods (cascade order) | HP max | differs from NID 24 |
|---|---|---|---|---|---|---|
| 24 (NID, baseline) | Some(7417) | BS_HumanMale | 7 | 9,26,10,3,11,4,8,15,16,24,25,19,21,20 | 250 | - |
| 74 | Some(7940) | MOB_AMBRat | 1 | with 11 | 250 | body set, comp, name (creature) |
| 71 | Some(26846) | MOB_Carnosaur | 1 | with 11 | 250 | body set, comp, name |
| 75 | None | MOB_Rhinolion | 1 | 17 in place of 11 | 250 | name None, method 17 for 11 |
| 73 | Some(7485) | MOB_Lenny | 1 | with 11 | 250 | body set, comp, name |
| 80 | Some(26844) | MOB_TwillaTree | 2 | with 11 | 250 | body set, comp (2), name |
| 78 | Some(8090) | MOB_StraegisFighter | 1 | with 11 | 250 | body set, comp, name |
| 77 | Some(6979) | MOB_StraegisBeacon | 1 | with 11 | 250 | body set, comp, name |
| 69 | Some(7438) | MOB_Goauld_Drone | 1 | with 11 | 250 | body set, comp, name (peaceful, D-NM13) |
| 70 | None | MOB_BattleWalker | 1 | no 11 | 250 | name None, no method 11 |
| 81 | Some(8128) | MOB_AncientDrone | 1 | with 11 | 250 | body set, comp, name |
| 1395 | Some(7552) | BS_HumanMale | 10 | with 11 | 400 | HP max 400, comp 10 |
| 34 | Some(8168) | BS_JaffaMale | 11 | with 11 | 250 | comp 11 |
| 211 | Some(7751) | BS_GoauldMale | 7 | with 11 | 2350 | HP max 2350 (Ashrak, D-NM14) |
| 82 | None | BS_JaffaMale | 10 | no 11 | 250 | name None, no method 11 |
| 1396 | Some(7438) | MOB_Goauld_Drone | 1 | with 11 | 250 | body set, comp, name |
| 4 | Some(6968) | MOB_CA_DroneTank | 1 | with 11 | 250 | body set, comp, name |
| 76 | None | MOB_ScavDog | 1 | no 11 | 250 | name None, no method 11 |
| 1380 | Some(8917) | BS_JaffaMale | 11 | with 11 | 450 | HP max 450, comp 11 |
| 1381 | Some(8918) | BS_JaffaMale | 11 | with 11 | 450 | HP max 450, comp 11 |
| 79 | Some(7135) | MOB_StraegisTitan | 1 | with 11 | 250 | body set, comp, name |

"With 11" means the cascade carries method 11 in the same position as NID 24. The
`methods` column of the test output is the full list; the full rows are in the test's
pinned constant `PINNED_ENTER`.

Verdict per template (server send compared with NID 24, which is the working baseline):

- Health and Focus frames have the same shape in all 21 templates, Focus is `[0, 200, 200]`
  in every row, and entries 8 and 16 are identical in every row. The enter cascade shows no
  per-template stat difference beyond the template's Health max, so it does not explain
  an intermittent portrait/Health/Focus on its own. That is a test result, not a live
  verdict.
- Named server-side differences (candidates for NM-A13, not fixed here):
  - Name missing (`name_id` None): 75, 70, 82, 76. Nameless rows stay UNRESOLVED (D-NM15,
    D-NY2); no name is substituted.
  - Method 11 missing: 70, 82, 76. Method 17 replaces 11 on 75.
  - Component count differs from NID (7): 1 for creatures, 10/11 for some humanoids.
- The creature rows and the Titan (79) send the same Health/Focus values as the NID.

Note on the verdict: the differences above are real differences in the cascade. Whether
the client uses method 11 or the name for the target frame is not verified here.
That is a client-side question (NM-A08). TEST ONLY / NOT TESTED LIVE.

## Lifecycle, 82 (humanoid) and 71 (creature)

Walk per template: enter, select, switch to NID (24), switch back, death, respawn while
targeted. Observed output is pinned in `PINNED_LIFECYCLE`:

- enter: `enter(1,340540)` to the witness.
- select: `stored`. The client's setTargetID writes `current_target_id`; the cell sends
  nothing.
- switch-in: when NID enters, `enter(1,340541) moved(1,340540)` (the NPC is moved to the
  witness on the NID's entry).
- switch: `stored`. Again no send.
- death: `state written, no send`. Death is a state write in this test (`BSF_DEAD`,
  `AiState::Dead`, Health 0). The death row is empty of messages because the test does
  not run the death send path; it is recorded as NOT TESTED LIVE for the send itself.
- respawn while targeted: `leave(1,340540) enter(1,340540)`. The witness gets a leave and
  a re-enter; the re-enter carries the full cascade (not diffed here).

Both 82 and 71 produce the same lifecycle sends.

## Deviations from the packet

1. The NY-54b helpers (`frames`, `stat`, `first`, `hex`, `entered`, `summary`) are
   duplicated in this file, not reused. Reuse needed the helpers exported from
   `target_frame_investigation.rs`; the packet says not to edit that file.
2. Death row is empty of sends: death is a state write in the test, not a send. The
   packet asked for what is sent on death; the answer recorded is "no send from the state
   write", which is the test's observed value.
3. Selection is a direct `current_target_id` write, not a send path. The row records
   "stored".

## Decisions applied

- D-NY2 / D-NM15: no generic substitution. Nameless rows stay UNRESOLVED.
- D-NM20: no fallback ability is assigned; none is touched here.
- No damage, Health, cooldown, level, or difficulty value is changed.

## Checks

- `lane.ps1 cargo fmt -p cimmeria-cell`: status=ok.
- `lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`: status=ok.
- `live-db-test.ps1 target_frame_roster`: status=ok exit=0 ran=235.241s; 2 tests run, 2 passed,
  10464 skipped. The DB ran (the earlier failing run reached the assertions).
- Revert proof: not required by the packet (live-DB investigation test).

## Open items

- NM-A13 takes the named differences as candidates; it does not fix them here.
- The death send path and the respawn re-enter cascade are not diffed; they need a
  separate investigation if NM-A13 needs them.
