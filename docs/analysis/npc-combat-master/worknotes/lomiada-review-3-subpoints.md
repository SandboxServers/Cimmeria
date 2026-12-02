# Lomiada review 3: sub-point dispositions for §§ 7, 10, 11, 13, 14 and 15

> Type: ruling note (architect), companion to [lomiada-review-3.md](lomiada-review-3.md). Each row gives a disposition, the reasoning, and the packet or contract that covers it. New packets and amendments: [work-packets-r3c.md](../work-packets-r3c.md). Sources for the sub-point lists: the review points as first recorded, and the master handoff (`evidence/lomiada-master-handoff-2026-11-29.txt`) §§ 8, 9.6, 9.13, 12, 13 and 15. Nothing here is live-verified (TEST ONLY / NOT TESTED LIVE).

Dispositions: **covered** (an existing spec does it; the reason says why it is enough), **amended** (an existing spec gains the point in r3c), **new** (a new packet in r3c), **conditional** (depends on a result; the decision is listed in [owner-decisions.md](../owner-decisions.md)).

## § 7 Collision and spacing

| # | Sub-point | Disposition | Reasoning | Packets, lab rows |
|---|---|---|---|---|
| 7.1 | Collision radius per body from original data, not a guess | covered | NM-B03 found the 34 UU cylinder only as the script default. NM-B09 hunts the runtime writer of `PawnAppearanceProxy+0x34`. NM-B10 reads the static per-body data (mesh bounds, scale, physics extents). Contract C8 takes radii only from ORIGINAL CLIENT VERIFIED rows. The r3b amendment to NM-B04 forbids the 34 UU default as a per-body value. | NM-B03 (done), B09, B10 -> B04; V02-R |
| 7.2 | Melee reach = attack reach + body radius; the NPC stops outside the player | covered | Contract C8: `melee_reach_m = max(reach_m + body_radius_m, COMBINED_RADII)`. NM-B04 implements it. NM-B05 pinned today's stop distance for seven bodies. | NM-B05 (done), B04; V02-2 |
| 7.3 | Chase stop distance per body | covered | NM-B04 changes reach and chase stop together. NM-B05's rows give the before value; its test is the revert baseline. | NM-B04; V02-2, V02-R |
| 7.4 | Visual reach against gameplay reach | covered | Graded live on V02-R per body (71, 73, 75, 76, 79), as the r3b amendment specifies. | V02-R |
| 7.5 | Smooth turning, no snap | covered | NM-B01 (core and tick, done) and NM-B02 (route the facing writes) apply the engine pawn rate. NM-A18 tests the orbit, target-switch and repositioning cases. | NM-B01, B02, A18; V02-1, V02-T |
| 7.6 | The NID keeps its distance and uses the rear cover wall | covered | NM-B06 named the score term. NM-B07 fixes it under D-NM7 (fire while walking only when facing). | NM-B06 (done), B07; V02-3 |
| 7.7 | Large creatures (Titan 79, Carnosaur 71, Rhinolion 75) get room and the right reach | covered | NM-B10 has a row for each body. NM-F03 (r3b) reserves room for large creatures in the layout. | NM-B10, B04, F03 |
| 7.8 | Several NPCs converging on one player do not stack inside each other or the player | **new** | Nothing covered this. A grep of `crates/cell-combat/src/cell/service/npc_ai` finds no NPC-to-NPC separation (CURRENT CIMMERIA IMPLEMENTATION). Each NPC stops on its own reach, so three melee NPCs can share one point. NM-B11 measures it. NM-B12 fixes it, using original evidence if NM-B10 finds pawn-pawn blocking in the client; otherwise D-NM31 decides. | **NM-B11** -> **B12**; B10 amendment; **V02-C**; conditional D-NM31 |
| 7.9 | Ranged NPCs hold a family-appropriate distance (not only the NID) | **new** | NM-B06 and B07 cover the NID only. NY-26 (`corrective/tactical_range.rs`) pins only the Jaffa Guard 1380. NM-B13 measures the hold distance for 1395, 34, 24 and 1396 from 30 m. | **NM-B13** -> **B12**; **V02-H** |
| 7.10 | Stationary bodies keep their spot and turn to face | partly covered; **new** for the rest | The stationary spawns are 14344 (Twilla 80) and 14346 (Beacon 77). Existing guards: `beacon_pen_is_stationary` and `twilla_pen_is_stationary` pin the seed flag, and `live_db_beacon_fights_without_moving` pins that the Beacon holds at runtime (`roster/beacon.rs`, `roster/twilla.rs`). Not covered: the Twilla holding at runtime while a player stands out of its reach, and how either body turns to face a target that circles it (the `stationary_holds` path, `fight.rs` 284-321, with the NM-B01 turn rate). NM-B13 pins both. | Existing guards; **NM-B13**; **V02-S** |
| 7.11 | Flying bodies keep their height and spacing | **new** | No flying or hover code exists in the cell crates. The drones (81, 1396) walk the navmesh as ground pawns. NM-B10 (amended) reads whether the original body hovers and its offset. NM-B13 records server z against navmesh z during a chase. | **NM-B13**, B10 amendment -> **B12**; **V02-F** |

## § 10 Ashrak restoration (template 211; test variant 1397)

All eight items are owned by NM-D20 (RE) and fixed by NM-D15 (r3b amendment). NM-D11's variant 1397 mirrors every change, with a parity test (D-NM14). NM-V04 grades each item live on 211 and on 1397. No new packet is needed. Each item already has an investigating step, a fixing packet and a lab row, and D15 is a spec-at-gate packet, so its exact fix is written once D20's answer exists.

| # | Item | Disposition | Reasoning | Packets |
|---|---|---|---|---|
| 10.1 | Original armour and mask | covered; **conditional** | D20 step 5 looks for the armour tier. If D20 leaves it UNRESOLVED, the D15 gate raises a BlockedDecision ([owner-decisions.md](../owner-decisions.md) OD-2). No tier is invented (D-NY2). | NM-D01, D20 step 5 -> D15; V04 |
| 10.2 | Weapon representation (Ribbon Device) | covered | D20 step 1 finds the Ribbon Device item and whether 211 should carry it as `weapon_item_id` (NULL today). | NM-D20 step 1 -> D15; V04 |
| 10.3 | Ranged and melee behaviour | covered | D20 step 2 traces abilities 584 and 710 (set 4) to their presentation. The rule "never rename an ability because its name says Staff" is in the D20 goal. | NM-D20 step 2 -> D15; NM-E04 (ribbon lords) |
| 10.4 | Ribbon effects and sounds | covered | Event sets 3 and 300 are read in D20 step 2. Sounds follow the C09 inventory and C15 statuses. | NM-D20, C09 -> D15; V04 |
| 10.5 | Hit animations | covered | D20 step 3 finds the male Goa'uld hit sequence names in the body's AnimSets. | NM-D20 step 3, C05 -> D15 |
| 10.6 | No T-pose on hit | covered | D20 step 3 names the cause: a missing clip, the wrong slot, or missing `CachedNodeNames`. If a client edit is needed, it falls under D-NM10. | NM-D20 step 3 -> D15 or K09 cut |
| 10.7 | Combat-log attribution | covered | D20 step 4 finds the name source. D-NM15 applies: RE first, invent nothing. | NM-D20 step 4, D19 -> D15 |
| 10.8 | Death and respawn (and a tester can kill it) | covered | D11 builds 1397 at a level the tester can kill. The respawn guard pattern is NM-B08's `loot_and_respawn.rs`. | NM-D11, D15; V04 |

## § 11 Twilla multipart presentation (template 80, spawn 14344)

| # | Sub-point | Disposition | Reasoning | Packets |
|---|---|---|---|---|
| 11.1 | What `TopPlayback` is and what activates it | covered | NM-D21 step 1 reads the BodySet and AnimTree. It finds the node class and parent, and whether `CachedNodeNames` lists it. | NM-D21 -> K07 |
| 11.2 | Upper-half idle, melee, ranged and death clips | covered | NM-D21 step 2 names them. NM-K07's acceptance (r3b) grades each. | NM-D21, K07; V04 |
| 11.3 | What drives the upper half's facing, and whether death stops it | covered | NM-D21 step 3. | NM-D21 |
| 11.4 | Repeated unchanged movement rows | covered; conditional fix | NM-D12 found the server sends an unchanged `EntityMoved` row for every in-AoI entity every pass (`aoi.rs` 364-382). NM-D21 step 4 reads how the client treats one. NM-D12a (skip repeated corpse rows) runs only if D21 or V04 shows the rows move the client. This avoids a server change with no evidence behind it. | NM-D12, D21 -> D12a (conditional) |
| 11.5 | A frozen server transform is not a frozen client animation | covered | NM-V04 (r3b) watches the upper half for 30 s after death. A server-side test cannot show this, so the row is lab-only. | NM-V04 |
| 11.6 | Both halves in sync; cancellation; effect cleanup on death | covered | NM-K07 acceptance (r3b) plus D21 step 5. | NM-K07, D21 |
| 11.7 | The patcher can make the edit | covered | Audit op O11 (NM-K11) is filled by D21 step 6, and U18 in the neutral patcher reference. If the edit cannot be made, the D-NM27 ruling rule decides per operation. | Wave K0, K07; [upk-patcher-capabilities.md](../../../engine/upk-patcher-capabilities.md) |
| 11.8 | The tree stays stationary and passive behaviour is not invented | covered | Spawn 14344 is the registry's stationary row. D-NM10 approves only the presentation patch, not new behaviour. NM-B13 pins that it holds its spot (§ 7.10). | D-NM10; NM-B13 |

## § 13 Missing original resources

| # | Sub-point | Disposition | Reasoning | Packets |
|---|---|---|---|---|
| 13.1 | A search taxonomy for every "missing" name, clip, sound or effect | covered | Contract C15's six statuses. It applies to C03, C09, D02, D04, D19, E07, G07 and every later RE packet. | C15 |
| 13.2 | Missing versus present but not activated | covered | Two statuses carry this: `exists-misreferenced` and `exists-needs-binding`. | C15 |
| 13.3 | Search every original client build, not one | **amended** | Only the QA client build is available to the campaign. C15 is amended (r3c): every search records the client build it read (C14), and lists any other known build as an unsearched source. An item found absent in the QA build only is `absent-verified` for the available sources, and `limitations.md` names the build. | C15 amendment (r3c) |
| 13.4 | Use the earliest data in evidence order (client, original server, earliest data, Cimmeria, inferred, reconstructed) | covered | Contract C2's evidence classes follow the handoff § 13 order, and every packet's rules require a class per claim. | C2 |
| 13.5 | Do not invent or borrow assets | covered | D-NY2 (no generic substitution) is rule 6 of every code packet. The D-NM27 ruling rule allows a donor for structure only, never for clips. D-NM9 rules out reconstructing the Horden. | D-NY2; r3a § D-NM27 ruling rule; D-NM9 |
| 13.6 | A missing-resource list | covered | C09 (sounds), D04 (Horden), G07 (`limitations.md`, `absent-verified` or owner-decided only). | NM-C09, D04, G07 |
| 13.7 | A reconstruction proposal kept separate from the missing list | **amended** | Nothing wrote one. NM-G07 (r3c) adds `reconstruction-proposals.md`: each `needs-new-reconstruction` item, why recovery failed, the proposal labelled RECONSTRUCTED, and the owner decision it needs before anything is built. Nothing in it is built in this campaign. | NM-G07 amendment (r3c) |
| 13.8 | Original names (combat log, templates) | covered | D-NM15: RE first, else UNRESOLVED. NM-D02 and D19 cover the nameless creatures. NM-E16 reconciles roster names against every source. | NM-D02, D19, E16 |
| 13.9 | No balancing while restoring | covered | Rule 6 of every code packet: no damage, Health, cooldown, level or difficulty change. D-NM16 keeps the Beacon damage. 1397's level and its UNIQUE template_name are the only recorded differences (D-NM14). | Packet rule 6; D-NM14, D-NM16 |

## § 14 Debug Area quality

| # | Sub-point | Disposition | Reasoning | Packets |
|---|---|---|---|---|
| 14.1 | Obstacles unverified | covered | NM-F07 generates chunk OBJs and runs `obj_slab`. NM-F03 (r3b) marks a placement "obstacles unverified" until F07 or a V02 walk confirms it. | NM-F07, F03 |
| 14.2 | Locations: Unas camp, open terrain, left of the arrival, cover walls, large-creature terrain, isolated ranges | covered | NM-F02 surveyed the Unas camp, the open Z1 plaza terrain, the ground left of the Z1 arrival and the hall cover walls. NM-F03 (r3b) places encounters across them. | NM-F02 (done), F03 |
| 14.3 | All 14 encounter types of handoff § 12 | **amended** | F03 (r3b) names open terrain, the Unas camp, isolated melee and ranged, cover, large creatures, stationary, mechanical, mixed groups and multi-player spots. Not named: flying, boss, staff and Ribbon, unarmed, organic melee creatures and multi-NPC combat. r3c adds them, and F03 maps each of the 14 types to a spot or records why none fits. | NM-F03 amendment (r3c) |
| 14.4 | No overlap through aggro radius | covered | NM-F05 guards `max(40 m, R(a)+R(b)+2 m)` between unrelated encounters. | NM-F05 |
| 14.5 | No overlap through patrol routes or line of sight | **amended** | F05 checks spawn points only. r3c makes F03 measure patrol path points and ranged lines of sight, and makes F05 also check patrol points. A line-of-sight test runs only if a test helper exists; otherwise the check is recorded `// nt:` with the reason. | NM-F03, F05 amendments (r3c) |
| 14.6 | Room for melee and ranged at each encounter | covered | F03 (r3b) requires isolated melee and ranged encounters, and B13's hold distance (§ 7.9) sizes the ranged ones. | NM-F03, B13 |
| 14.7 | A reliable route between encounters | covered | NM-F06 adds teleport commands and the manual test route. | NM-F06 |
| 14.8 | A registry with exact coordinates, template, expected behaviour and test purpose | **amended** | NM-F01 records coordinates, template, heading, respawn and the stationary flag. r3c makes F04 add the columns `expected behaviour`, `test purpose` and `fixture of`. | NM-F01 (done), F04 amendment (r3c) |
| 14.9 | Test fixtures must not silently change world NPC stats | **amended** | Nothing guarded it. r3c makes F04 record, for every world-1300 combat spawn, whether its template is also used outside world 1300. F05 then pins the level, Health, ability set and faction of every shared template to the registry's recorded values, so a fixture change to a shared template fails the guard. The pattern already exists once: the killable Ashrak is a separate template (1397), not a change to 211 (D-NM14). | NM-F04, F05 amendments (r3c); D-NM14 |
| 14.10 | The layout is decided before spawns move | covered | D-NM19 pre-approved the F03 plan; NM-F04 moves the spawns. | D-NM19; NM-F04 |

## § 15 Mandatory regression testing (handoff § 15, 21 items)

Rules for the whole section:

- No item is LIVE VERIFIED from static evidence or tests alone (C16 rule 6).
- Every lab checkpoint (V01-V04) and the final NM-G03 ends with the § 15 smoke rows reachable at that point (r3c V amendment).
- A declined or skipped lab session writes `lab/nm-v0<n>-skipped.md`, listing every row that stays blocked.
- NM-G01's matrix gains a § 15 section with these 21 rows, and NM-G02's checklist gains Section C (regression smoke). Section C is a deliberate exception to G02's no-repeat rule.

| # | Item | Disposition | Automated guard | Lab and manual rows |
|---|---|---|---|---|
| 15.1 | Player melee and ranged | covered | NM-A03 ranged guard; NM-A11 test through the request handler (r3b) | V01-5a..5d; G02 C |
| 15.2 | Player abilities and cooldowns | covered | Existing: `cooldown_blocks_fire_and_emits_no_packets` (`use_ability/tests/gating.rs`), `moving_interrupts_the_warmup_and_refunds_the_cooldown`, `a_players_shot_still_sends_their_own_cooldown` (`npc_timer_routing.rs`). A15 changes NPC scheduling only and must keep these green. | G02 C; G03 |
| 15.3 | NPC aggression | covered | NM-B08 guards (re-aggro); NM-E14 roster | V02-4, V02-5 |
| 15.4 | Pursuit and disengagement | covered | NM-B08 guards 1-3 (`disengage_and_switch.rs`) | V02-4 |
| 15.5 | Cover movement | covered | NM-B06 pin; NM-B07 fix test | V02-3 |
| 15.6 | Smooth orientation | covered | NM-B01, B02, A18 | V02-1, V02-T |
| 15.7 | Correct combat range | covered + **new** | NM-B04, B05; **B11, B13** (§ 7) | V02-2, V02-R, **V02-C, V02-H** |
| 15.8 | Repeated attacks | covered | NM-A15 (no growing drift, r3b) | V01-5c, V01-3 |
| 15.9 | Hit reactions | covered | NM-C11, C06a, C14 | V03 |
| 15.10 | Death and effect cleanup | covered | NM-A12 (ten events, r3b), A22, C10 | V01-6a/6b, V04 |
| 15.11 | Loot | covered | NM-B08 `loot_and_respawn.rs` | G02 C |
| 15.12 | Respawn | covered | NM-B08 `loot_and_respawn.rs` | TF-8; G02 C |
| 15.13 | Target frame | covered | NM-A19, A20, K06 (logging) | V03 TF-1..TF-9 |
| 15.14 | Combat log | covered | NM-D02, D19, D20 step 4 | G02 C |
| 15.15 | Passive NPCs stay passive | covered | NM-D05 guard; NM-E17 sub-dispositions | G02 C |
| 15.16 | Union Omega 63861 | covered | NM-D05 guard | G02 C |
| 15.17 | Multiple players | covered | NM-B08 two-player pin | V01-9, V02-5 |
| 15.18 | Target switching | covered | NM-B08 switch pin; NM-A18 target-switch case | V02-5, TF-7 |
| 15.19 | Multiple simultaneous attackers | covered + **new** | Existing `generate_threat_multiple_attackers` (`aggro.rs`) covers threat only. **NM-G08 guard 2**: two NPCs both land hits on one player, and when one dies the other continues and the dead one's pending hits clear. | V01-8; G02 C |
| 15.20 | Player death and Release | covered + **new** | Existing: `npc_drops_a_dead_player_and_does_not_reacquire_it_after_respawn` (`tests/npc_ai/dead_player_drop.rs`, one fixture NPC), `player_death_clears_pending_weapon_action_state`, `release_takes_the_fighter_out_and_tells_it_and_its_observer_once`, the `respawn_gate.rs` gates. **NM-G08 guard 1** adds the seeded Debug Area case: two NPCs (82, 71) fighting a player who dies both drop the player, land nothing after the death, and do not re-acquire after Release. | G02 C; G03 |
| 15.21 | Server stability | **amended** | -- | NM-G03 (r3c) adds a stability row: the count of server log panics and ERROR rows, and client disconnects, over the run. Every V checkpoint records the same counts. |

NM-G08 runs as soon as the r3c amendment merges, before waves A3, A4 and B2 change the code these guards cover. A guard that fails on today's code is a finding: the architect cuts an NM-G05 packet, and nobody fixes it inside G08.
