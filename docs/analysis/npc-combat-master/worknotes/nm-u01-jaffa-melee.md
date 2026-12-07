# NM-U01: Jaffa staff melee, static release comparison

> Type: investigation worknote. Audience: architect (re-spec of the gated fix), NM-U02 (harness), NM-V16 (lab). Last updated 2026-12-07. Packet: NM-U01 in [work-packets-ad7.md](../work-packets-ad7.md#41-nm-u01-jaffa-staff-melee-static-release-comparison). Method: `git log` and `git diff` between `7200913f7` (v2026-12-01.2) and `ecb15108a` (v2026-12-07.1) plus a read of the current code. No lane, no lab, no code or seed change. Everything below is TEST ONLY / NOT TESTED LIVE unless a row says otherwise.

## Question

Addendum § 4.3 and § 7.2 quote the tester as seeing that "previously visible staff melee attacks are no longer reliably present" on the Jaffa templates 34, 1380 and 1381 after the release. This note asks what changed between the two releases that can reach a Jaffa cast, and ranks the candidate causes. A candidate cause is a hypothesis, never the cause.

## Headline

1. Ability selection is byte-identical between the two releases: `ability_select.rs` is not in the diff (CURRENT CIMMERIA IMPLEMENTATION). The melee-first rule inside reach (NC-20, D-NC4) is old.
2. Abilities 584 and 710 are not in the diff of `abilities.sql`; 584 cooldown 3 s, 710 cooldown 2 s, both on set 4 for 34, 1380 and 1381 (CURRENT CIMMERIA IMPLEMENTATION, same at both commits).
3. What did change on the cast path: the earliest-cooldown wake (`cast_schedule.rs`, #2135), the per-body reach and chase stop (#2266), NPC spreading and make-room (#2269), the staff 584 presentation (#2190 / NM-D10, set 1644, sequence 3154), the aggro cue (#2262, #2267), the facing helper refactor (#2138, #2141).
4. Statically I find no change that lowers how often 710 is launched. H1 predicts a steadier 710 cadence, not a weaker one. The strongest remaining candidate for "no longer reliably present" is client-side: H2 (a 584 send, now with its own sequence, interleaved with 710). That is UNRESOLVED and belongs to NM-V16 and NM-U02, not to a server fix.

## Step 1: commits that can touch a Jaffa cast

23 commits touch the named paths in `7200913f7..ecb15108a` (under the stop limit of 40, so all hypotheses H1 to H6 are analysed). Those that can reach a Jaffa melee or staff cast:

| Commit | Subject | Reaches a Jaffa cast through |
|---|---|---|
| `b8271f8da` #2135 | per-ability NPC cast scheduling and projectile travel time | H1 (new `cast_schedule.rs`, `fight.rs` calls `schedule_next_cast` after a fired cast) |
| `b172e7e5d` #2266 | body-radius chase stop and per-body melee reach | H3 (`npc_melee_reach.sql` rows, `melee_reach.rs`, `chase_stop_m`) |
| `31db8859c` #2269 | spread NPCs around the target | H4 (`separation/`, `make_room` in `fight.rs`) |
| `b08ae0c82` #2190 | NM-D10 staff projectile rows | H2 (`npc_ability_presentation` 584 to set 1644, sequence 3154) |
| `c8c026428` #2262, `9bbb40868` #2267 | aggro cue once on entering combat | H5 (`npc_aggro_presentation` rows for 34, 35, 82 and so on) |
| `bdd43c93b` #2246 | face the first leg before walking | H6 (`turn_rate.rs`) |
| `ba4f1b330` #2141, `048676ec1` #2138 | rooted bodies attack any direction; walking-to-cover firing | `fight.rs` and `facing_gate.rs` refactor, ranged NPCs with cover only |
| `f86bfccc0` #2290 | corpse gets no AI turn | none for a live Jaffa |
| `ffff3272f` #2272, `152707c15` #2273, `1a4cc0249` #2281 | ownership, payouts, loot reservation | `owned_plain_npc_kill` call after `handle_use_ability` in `fight.rs`; no change to launch |
| `ecb15108a` #2296 | review fixes | none found for Jaffa |

The remaining 12 touch Titan, Beacon, drone, ScavDog, Ashrak and seed-only rows with no Jaffa template id (checked by diff of the three Jaffa template rows: `entity_templates.sql` changed only rows 77, 76 and 1397).

## Step 2: seed diff

| Seed | Change `7200913f7` to `ecb15108a` for 34, 1380, 1381 |
|---|---|
| `npc_ability_presentation.sql` | New rows (34, 584, 1644), (1380, 584, 1644), (1381, 584, 1644) under NM-D10. No row for 710 (it keeps ability 710's own `event_set_id` 300). |
| `npc_melee_reach.sql` | New row for 34 only: reach 2.89 + body radius 0.34. None for 1380, 1381 (they keep `NPC_MELEE_RANGE`, 3.0 m, `aggro.rs:112`). Before this release no Jaffa had a row either (only Titan 79). |
| `npc_aggro_presentation.sql` | New file content: rows 34 and the other Jaffa and human templates, set 792, event 1001 (sequence 1845, `xSignalRally`). 1380 and 1381 also have a row (confirmed by search of the current seed). |
| `entity_templates.sql` | No change to 34. 1380 and 1381 live in `entity_templates_debug_area_reference.sql`, not in the diff. All three use `ability_set_id` 4. |
| `abilities.sql` | No change to 584 or 710. 584: `ABILITY_TYPE_DD`, cooldown 3, `is_ranged` true, event set 3 (set 3's sequence 3 before, see below). 710: cooldown 2, `is_ranged` false, event set 300. |
| `npc_master_events.sql` | New set 1644 'Staff Jaffa Staff Auto Attack source (pfxDart)', sequence 3154 (event 1001, `KIS-abilities_human.KIS-SA_Sing_Source`, NVP `pfxDart` = `VFX-Weapons.Jaffa.WFX-SerpentStaffTracer`). Sets 3 and 300 and their sequences are unchanged. |

## Step 3: the section 7.2 chain, both commits

Cells that differ are marked; "same" means identical at both commits.

| Link | 34 (Jaffa male) | 1380 and 1381 (debug-area reference Jaffa) |
|---|---|---|
| Ability set | 4 (584, 710), same | 4, same |
| 584 Staff Auto Attack | ranged, cd 3 s. Old: presentation via ability event set 3. New: override set 1644, sequence 3154 | same as 34 |
| 710 Staff Melee AA | melee, cd 2 s, effect 736, set 300, same | same |
| Presentation override | old none; new 584 only | old none; new 584 only |
| Weapon component slot, weapon category, stance | not changed by any commit in step 1 (`combat_stance.rs` +5 lines is not Jaffa specific; I did not trace it past the diff) UNRESOLVED | UNRESOLVED |
| Animation node for 710 | from set 300's sequence name: UNRESOLVED for the Jaffa body (client AnimSet; NM-V16) | UNRESOLVED |
| Kismet sequence | 584 new: 3154. 710: set 300's sequence, same | same |
| Cooldown and availability | 584 3 s, 710 2 s, same; the next-cast time changed (H1) | same |
| Melee reach | old 3.0 m; new 3.23 m (2.89 + 0.34) | 3.0 m both commits |
| Chase stop | old `stop_distance` (max of min range and 1.0 m); new `body_stop_distance` (adds body 0.34 + 0.25 target radius, capped at reach) | new: no body row, so body radius 0.0 and the stop stays 1.0 m |
| Hit and damage path | same (`handle_use_ability`, effect 736 for 710) | same |

## Hypotheses

| Id | Hypothesis | Evidence | Label | Question for NM-U02 / NM-V16 |
|---|---|---|---|---|
| H1 | Cadence: the earliest-cooldown wake changes the launch times at 2 m. | `cast_schedule.rs:36-72` sets `ai_retry_at` to the earliest `expires_at` of the known cooling abilities, floor 500 ms. `is_on_cooldown` is `now < expires_at` (`entity/src/abilities/manager.rs:249`), and the sweep runs a due NPC only when `t <= now` (`dispatch.rs:373`), so a wake for an expiry always finds that ability ready. | STRONGLY INFERRED (static); timeline below is a PREDICTION | Measure launches per ability over 20 s at 2 m on both commits. |
| H2 | 584 presentation: a 584 send now carries set 1644 with its own sequence 3154 and may cancel or overlay a playing 710 swing on the client. | `npc_master_events.sql:84-106`, `npc_ability_presentation.sql:45-47`. No server rule changes 710. | UNRESOLVED (client side) | NM-V16: record the client animation state when a 584 follows a 710. NM-U02: count 584 sends inside reach. |
| H3 | Reach: 34 reaches 3.23 m, 1380 and 1381 only 3.0 m; the chase stop differs per template. | `npc_melee_reach.sql` diff, `melee_reach.rs`. Melee-first needs `target_dist <= reach` (`ability_select.rs:177`). | CURRENT CIMMERIA IMPLEMENTATION (values); effect STRONGLY INFERRED | Launch counts at 2.0, 3.0 and 3.2 m per template. |
| H4 | Separation: make-room can move a Jaffa between swings. | `separation/mod.rs:123-183`, `policy.rs:144-153`: the ring is capped at the current distance (and at `max_range - 0.25`), so a step stays in reach. While a step is in flight `make_room` returns true and the NPC does not attack. Limited to one step per 3 s and only when overlapping the target or a higher-priority neighbour. | STRONGLY INFERRED | Fewer launches only in a crowd; count `make_room` outcomes with 3 Jaffa on one target. |
| H5 | Aggro cue: set 792 event 1001 on entering combat. | `npc_aggro_presentation.sql`: rows for 34, 1380 and 1381. One send on entering combat (#2262), not per cast. | STRONGLY INFERRED; client effect UNRESOLVED | Does the cue stand over the first 710? |
| H6 | Facing and turn holds delay 710. | `facing_gate.rs` defers a cast outside 15 degrees (0.2618 rad) with a 100 ms retry and does not spend the cooldown; #2246 `turn_rate.rs` adds the per-tick yaw cap for the first leg. A hold delays a launch, it does not drop one. | STRONGLY INFERRED | Log time from first reach to first 710. |

### H1 predicted 20 s timeline at 2 m (PREDICTION, not measured)

Assumptions: target fixed at 2 m (inside reach for all three templates), facing correct, no make-room, 710 launched first at t = 0. The 2 s old AI pass is the packet's statement; I did not verify the old pass interval or the phase between the pass and the cooldown start in the old commit (UNRESOLVED).

- **New (`ecb15108a`)**: 710 fires at t = 0, schedule sets the wake at 710's expiry (2.0 s). At the wake 710 is ready, melee-first picks it again. Launches: 710 at about 0, 2, 4 ... 18 (10 launches, plus up to 0.1 s per step from the 100 ms sweep); 584 zero. D-NC4 class (a) fall-through to 584 happens only if the wake runs while 710 still cools, which the `<` and `<=` comparisons above rule out for a 710 wake. It can still happen if another path wakes the NPC early: a facing retry (100 ms) or a failure retry (500 ms) that lands before 710's expiry.
- **Old (`7200913f7`)**: launch on each 2 s pass. If the pass lands a few ms before 710's expiry (cooldown starts when the launch completes, so expiry is slightly after the pass boundary), 710 is still cooling and the pass picks 584 (class (a)); the next pass picks 710. Pattern 710, 584, 710, 584: about 5 each in 20 s. This is a HYPOTHESIS on timer phase.

So the static reading predicts the new release launches 710 at least as often as the old one. If the tester saw less melee, H1 is not the explanation by itself.

## What else can make melee "not reliably present" (hypotheses)

- Ranged outranges melee: a staff Jaffa with the target outside reach picks 584 (`in_reach` branch, 30 m default) and stops chasing there (`stop_distance` is 1.0 m but the NPC is already in range, so it does not chase). It only swings 710 once the target is inside 3.23 m (34) or 3.0 m (1380, 1381). This rule is old (not in the diff). HYPOTHESIS: the tester stood further out than before.
- 34 and the other two differ by 0.23 m of reach; a tester standing at about 3.1 m gets melee from 34 and ranged from 1380 and 1381. HYPOTHESIS.
- H2 on the client, see above.

## Not analysed

`combat_stance.rs` (+5 lines) was not traced beyond the diff stat; weapon category and stance for the Jaffa body, and the animation node for set 300's sequence on the Jaffa AnimSet, stay UNRESOLVED (client assets, NM-V16).

## Hand-off

| Finding id | Observation (quoted, § 4 row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route: seed / server code / client patch / owner decision / none | Proposed packet |
|---|---|---|---|---|---|---|
| U01-F1 | "previously visible staff melee attacks are no longer reliably present" (§ 4.3) | No server change lowers 710 frequency; selection and cooldowns are identical across the releases | CURRENT CIMMERIA IMPLEMENTATION | `ability_select.rs` absent from `git diff --stat`; `abilities.sql` 584 and 710 unchanged | none (server) | none; NM-U02 measures |
| U01-F2 | same | H1 wake at 710 expiry gives a 2 s 710 lock; the old pass may have alternated 710 and 584 | STRONGLY INFERRED (hypothesis) | `cast_schedule.rs:36-72`, `manager.rs:249`, `dispatch.rs:373` | none, pending U02 | NM-U02 |
| U01-F3 | same | H2: 584 now sends set 1644 / sequence 3154 and may interrupt a 710 swing on the client | UNRESOLVED | `npc_master_events.sql:84-106`, `npc_ability_presentation.sql:45-47` | client patch or seed, undetermined; needs the NM-V16 observation first | NM-V16 |
| U01-F4 | same | H3: reach 3.23 m (34) against 3.0 m (1380, 1381); a tester near 3.1 m sees melee on one and ranged on the other | CURRENT CIMMERIA IMPLEMENTATION (values), effect HYPOTHESIS | `npc_melee_reach.sql` row 34, `aggro.rs:112` | seed (add 1380 and 1381 rows, if the owner wants parity) | architect to decide; no packet yet |
| U01-F5 | same | H4: make-room suppresses attacks only while a step is in flight, one per 3 s, only when overlapping | STRONGLY INFERRED | `separation/mod.rs:123-191`, `policy.rs:24,144` | none | none |
| U01-F6 | same | H5, H6: cue fires once on entering combat for all three; facing holds delay but never drop a launch | STRONGLY INFERRED | `npc_aggro_presentation.sql`, `facing_gate.rs:23-26` | none | none |
