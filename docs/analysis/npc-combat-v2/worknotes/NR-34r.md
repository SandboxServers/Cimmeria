# NR-34r: what the Straegis Beacon attacks with

Campaign: [npc-combat-v2](../README.md). This is a research packet: no seed, code or client file changed. Decision D-NR13 (owner, 2026-11-28, architect note NY-20 in the README): the Straegis Beacon (template 77, lineup copy 1568) attacks. NR-08 left open what it attacks with.

## 0. Brief mismatches

- The brief points to "§ Wave 3r" and an NR-34r section in `work-packets-w4-w6.md`. Neither exists: that file defines NR-31 (lines 89-106) and NR-34 (lines 111-136, the hold-fire pins, Beacon row at 127) but no Wave 3r and no NR-34r.
- The brief names **NR-37**. No NR-37 is defined anywhere under `docs/analysis/npc-combat-v2/`. Section 4.2 proposes a scope for it; the architect must confirm or renumber.
- Line drift: `backlog-other.md:27-30` puts template 77 at `entity_templates.sql:151` and 1568 at `entity_templates_debug_area_lineup.sql:373`. In the worktree head (c0fd5fc00) they are at lines **157** and **387**.
- NR-27a/b is not defined under `docs/analysis/npc-combat-v2/`. Section 4.1 is written as one seed packet (NR-34); if NR-20 splits it into 27a (seed rows 1-5) and 27b (spawn, hold-fire table, test and ledger edits, items 6-7), nothing in this note depends on the split. No sequence or event set is new, so no id from the creature reservation is consumed.

## 1. Answer

**No Beacon attack was found in the client (STRONGLY INFERRED; absence of evidence, with the mission and item paks in 2.5 not opened).** Nothing found in the cooked data, the Beacon package or the seed gives the Beacon a damaging ability, an attack animation or an attack sound. What the client does hold is a family of nine 2008-11-21 VFX "ability templates" (3464-3472, `MS022_081121_Str-*`). Each one exists to play a `Straegis-VFX` particle system, and each pairs by name with an ability-source event set (1501-1509). The seed carries none of those links (`event_set_id NULL`). 3472 `Str-StraegisBeacon00` is the Beacon's own presentation hook, not an attack (STRONGLY INFERRED, 2.1).

The lore in the seed dialogs describes the Beacon as a **relay that links to Straegis Fighters** and passes them Ra's orders. It does not describe it as a combatant. So the D-NR13 attack must be **RECONSTRUCTED**. The most faithful way is a new damaging ability that reuses the original Beacon presentation (event set 1509, sequence 2834, particle `Str-StraegisBeacon00`), played on the target (STRONGLY INFERRED, see 2.3). Section 4 gives the rows.

## 2. Findings and evidence class

Evidence classes follow the campaign ledger: ORIGINAL CLIENT VERIFIED (opened in the shipped client data), EARLIEST LEGACY DATA (seed row, Project Giza approximation), STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED.

Re-trace: the UPK rows name the package and the tool (`tools/upk_parser.py` on `MOB_StraegisBeacon.upk` and `Straegis-VFX.upk` from the owner QA client, read-only; export numbers as given). The rows about cooked paks (`CookedDataAbilities.pak`, the cooked effects and KismetSeqEvent records, the pak grep) did not keep their invocation, so they are relabelled STRONGLY INFERRED.

### 2.1 Abilities 3464-3472

Seed rows `db/resources/Abilities/Seed/abilities.sql:4545-4562`. All nine share description "Single Shot Ability template.", `ABILITY_TYPE_DD`, cooldown 0, flags 1685, `is_ranged` true, min and max range 0, target type 1 (self), `TCM_Single`, velocity 100, warmup 0, `event_set_id NULL`.

| Ability | Name | Effect | Event set it pairs with by name | Event-set Ability_End (1001) payload |
|---|---|---|---|---|
| 3464 | Str-Aura-Shards | 5252 | 1501 aura shards | seq 2826: `Str-AuraShards` at Heart, `sEmitAura`, useAnims 1 |
| 3465 | HM_Effect_Source_Generic_BeaconActivate | 5253 | 1502 Beacon activate | seq 2827: `Str-Beaconactivate` at Origin |
| 3466, 3467 | Str-Beaconcall | 5254, 5256 | 1503 beacon call | seq 2828: `Str-BeaconCall` at Heart, one-shot `sSkySummon` (a Fighter sequence), useAnims 1 |
| 3468 | Str-BeaconDeath | 5257 | 1505 death | seq 2830: `Str-BeaconDeath` at Origin |
| 3469 | Str-BeaconHeart | 5258 | 1506 heart | seq 2831: `Str-Beaconheart` at Center |
| 3470 | Str-Death | 5259 | 1507 / 1508 death | (Straegis death source; 1507 is on 1240 Explode) |
| 3471 | Str-Retask | 5260 | none found | - |
| 3472 | Str-StraegisBeacon00 | 5261 | 1509 beacon 00 | seq 2834: `Str-StraegisBeacon00` at Center |

Every source set's Ability_Interrupt (1002) row is an Effect_Source sequence with `sfx1 abil_hum/statecast/interupt` (seqs 2931-2936, 2944). Set 1504 deactivate (seq 2829, `Str-BeaconDeactivate` at Origin) has no paired ability. Set 1519 "heart target" holds only Effect_Init (2000): seq 2844, `Str-Beaconheart` at Heart.

| Claim | Class |
|---|---|
| Cooked `CookedDataAbilities.pak` `_3472` and `_3466` match the seed rows field for field (type 5, target type 1, TCM 1, cooldown 0, ranges 0, effects 5261 and 5254) | STRONGLY INFERRED (cooked pak read, invocation not recorded) |
| Cooked effects `_5254`, `_5260`, `_5261`: "Single Shot Damage" / "Template setup for Single Shot abilities", flags 512, `Use_Ability_Velocity` true, TCM_Param1 Short, TCM 2 (AE radius), pulse count 1. Seed `effects.sql:2362` agrees for 5261 | STRONGLY INFERRED (cooked pak read, invocation not recorded) |
| Event sets 1501-1509 and 1519 with sequences 2826-2834, 2844, 2931-2944 and their NVPs (`event_sets*.sql`, `sequences*.sql`) match the cooked KismetSeqEvent records | STRONGLY INFERRED (cooked KismetSeqEvent read, invocation not recorded) |
| Each of 3464-3472 was meant to carry the event set its name matches (table above) | STRONGLY INFERRED (name match; cooked abilities carry no event-set attribute, so the link cannot be read from the client) |
| 3464-3472 are presentation templates, not attacks: shared "template" text, self target, cooldown 0, a 2008-11-21 batch prefix, one row per particle | STRONGLY INFERRED |
| No seeded ability uses event sets 1502-1506, 1509 or 1519 (only 1240 uses 1507, 2847 uses 1497 and 1156 uses 1499) | EARLIEST LEGACY DATA (grep of the seed) |
| 3471 Retask has no matching event set | UNRESOLVED (not found in seed or cooked event sets) |

### 2.2 Damage

| Claim | Class |
|---|---|
| Effects 5252-5261 have no `effect_nvps` rows and no `script_name` | EARLIEST LEGACY DATA |
| Cooked effects carry no NVP children for any effect, including the damaging 264 (Energy Blast, seed NVPs HealthDamage 16 and FocusDamage 80 at `effect_nvps.sql:33-35`). So the cooked data cannot prove or disprove damage on 5261 | STRONGLY INFERRED (cooked pak; absence is uninformative) |
| The name "Single Shot Damage" on 5261 comes from the template, which every 3464-3472 effect shares, including the death and activate hooks. It is not evidence of a Beacon attack | STRONGLY INFERRED |
| No Beacon damage value exists anywhere in the client or the seed | UNRESOLVED (D-NR8 supplies one, RECONSTRUCTED) |

### 2.3 Body, animation, VFX, sound

| Claim | Class |
|---|---|
| `MOB_StraegisBeacon.upk` AnimSet `Beacon_Anim` holds 10 sequences: Hit, Idle, Wakeup_PreBegin/Begin/End/Idle, Deactivate_Idle/Begin, Activate, sDeath1. No attack, cast, beam or locomotion sequence (NR-08 §2) | ORIGINAL CLIENT VERIFIED |
| The Beacon BodyComponent has one Kismet object (`Death_MOB_StraegisBeacon`), no BodyParticles, no BodySounds (NR-08 §2) | ORIGINAL CLIENT VERIFIED |
| No sequence NVP in the seed names any Beacon AnimSet sequence (Activate, Wakeup_*, Deactivate_*). Seq 2834 carries no animation NVP | EARLIEST LEGACY DATA |
| `Straegis-VFX.upk` holds 16 Beacon particle systems (exports 35101-35115, 35164): `Str-Beaconactivate`, `Str-BeaconCall`, `Str-BeaconDeactivate`, `Str-BeaconDeath`, `Str-Beaconheart`, `Str-BeaconheartDeact`, `Str-BeaconWakebegin`, `Str-BeaconWakeBuff`, `Str-BeaconWake{Dark,Energy,Light}{Area,Beam}`, `Str-BeaconWakeIdle`, `Str-StraegisBeacon00` | ORIGINAL CLIENT VERIFIED (`tools/upk_parser.py` export table) |
| `Str-StraegisBeacon00` is small: 4 sprite emitters, Beam2 type data with BeamSource and BeamTarget modules, **no** particle-parameter distribution. Its beam end points are fixed in the emitter, not driven by a `beamtarget` parameter | ORIGINAL CLIENT VERIFIED (module classes); what it looks like is UNRESOLVED (not rendered) |
| `Str-BeaconWake{Dark,Energy,Light}Beam` are the only Beacon systems with `DistributionVectorParticleParameter` on their BeamTarget, so they are the only ones that could aim a beam at another actor. No seed sequence and no cooked KismetSeqEvent, ability or effect names any `Str-BeaconWake*` system | STRONGLY INFERRED (module classes read with upk_parser; the no-hit pak grep was not recorded) |
| `Str-BeaconWake*` (the Wakeup cycle, with Buff, Area and Beam variants in three elements) was the Beacon's "wake up and empower" presentation, never wired | STRONGLY INFERRED (naming, matches the Wakeup_* AnimSet sequences) |
| The only sound in any Beacon event set is the interrupt `abil_hum/statecast/interupt` (1002). There is no cast or hit sound | EARLIEST LEGACY DATA (seed); the match with the cooked event sets is STRONGLY INFERRED, see 2.1 |
| Sequence 2834 is `KIS-SA_Effect_Target` on event 1001 (`sequences.sql:2727`). The server sends it with source = caster and target = target (`sequence.rs:62-77`; `play_ability_sequence` at `sequence.rs:189`); the client draws the particle on the target | STRONGLY INFERRED (class name; client placement not observed) |

### 2.4 Designed role (lore)

| Claim | Class |
|---|---|
| Dialog set 594 "The Beacons" (`dialog_screens` 2339-2343): "only the Fighters that link directly with the beacons"; beacons let them "receive orders ... from Ra"; the "beacon core [is] identical to a basic Straegis but holds many frequencies" | EARLIEST LEGACY DATA |
| Screens 1049, 1227: "Ra's beacons are relay points - connecting to this main Straegis source". 2901, 2902: "The Beacon's down... The Straegis are defeated". 5604: "You successfully dismantle the Straegis Beacon". Objective 5045 (step 4353): "Kill the Straegis and the beacon". Item "Straegis beacon core" (`items.sql:5182`) | EARLIEST LEGACY DATA |
| The Beacon is a killable command relay for nearby Fighters, presented by `Str-Beaconheart` (source 1506 on the Beacon, target 1519 on the linked Fighter) and `Str-BeaconCall` (sky-summon on a Fighter). It is not a direct combatant | STRONGLY INFERRED |
| Entity template 982-983 "Ra's beacon" (H43, moniker 7603) is a different object | EARLIEST LEGACY DATA |

### 2.5 Not checked

- The mission paks `CookedDataMissions` `_1241`, `_130`, `_1487`, `_181`, `_267`, `_319`, `_636`, `_679`, `_848`, `_881`, the interaction sets `_2914`-`_2917` and the items `_2621`, `_2726`, `_3615`, `_5146` that match "beacon". They are mission and item text and cannot name an ability, but they were not opened.
- The Beacon stance row (key, AnimationSet, Combat, MeleeDistance, Weapon) is still undecoded (NR-08 §3).
- No particle system was rendered, and Ghidra was not used: the docs and data answered the question.

## 3. Options for the RECONSTRUCTED attack

| Option | What | For | Against |
|---|---|---|---|
| **A (recommended)** | New ability 3510 with a new single-target damage effect 9180, event set **1509** (`Str-StraegisBeacon00` on the target (STRONGLY INFERRED, see 2.3) at Center) | Reuses the Beacon's own presentation (the particle system `Str-StraegisBeacon00` is ORIGINAL CLIENT VERIFIED, section 2.3; its event-set wiring is STRONGLY INFERRED); leaves the legacy row 3472 untouched; seed only (sequences 2834 and 2944 already ship in the seed (STRONGLY INFERRED to be in the cooked KismetSeqEvent pak, 2.1), so no `sequence_overrides.rs` entry is planned) | `Str-StraegisBeacon00` was the Beacon's own effect, so playing it on a player is a reinterpretation |
| A' | As A, with event set **1506** (`Str-Beaconheart` on the target at Center) | Heart is the "link" visual, so it reads as the Beacon reaching out | Heart was meant for Fighters (1519 target), so it suggests buffing, not harm |
| B | Edit 3472 in place: target type 2, cooldown above 0, event set 1509, NVPs on 5261 | No new ids | Rewrites an EARLIEST LEGACY DATA row; 5261 stays `TCM_AERadius` Short, so it would splash. Not recommended |
| C | A beam with `Str-BeaconWake*Beam` and `beamtarget` | The only Beacon VFX that can aim at an actor | Needs a new sequence id and a `sequence_overrides.rs` entry (#755), so it is out of a seed-only packet. Leave it open (Q3) |

The NY-22a reuse in README line 86 does **not** apply: the Beacon's presentation is a Straegis-VFX Effect_Target, not a `WP-*` Source.

## 4. Spec

Ids checked against the seed in the worktree head. They avoid NY-53 (1601-1609, 3101-3119), the NR creature-binding reservation (event sets 1610-1619, sequences 3101-3129, V1.2 work-packets.md:59 (docs/analysis/npc-combat-v1-2/); NY-20.md:36 there says NR-22..25 cut their own rows, so recheck the free ids at NR-34 time), the NX-11 reservation 3504-3509 (`abilities_straegis_titan.sql:3`), and the reserved set list.

| Kind | Id | Why it is free |
|---|---|---|
| Ability | 3510 | Seed max is 3503; 3504-3509 are reserved by NX-11 |
| Effect | 9180 | Seed max is 9174 |
| Effect NVPs | 502, 503 | `effect_nvps_npc_v2.sql:3` lists 494-495 and 502-549 as free |
| Ability set | 386 | Reserved for the Beacon (`ability_sets_npc_v2.sql:2`, README note NY-20) |
| Event set, sequences | none new | Reuse 1509 (2834, 2944) |

### 4.1 NR-34 (arm the Beacon)

New file or appended rows in the NPC V2 seed files, each carrying the C5 comment `-- RECONSTRUCTED (NR-34r): no Beacon attack in the client; presentation is the original 1509 Str-StraegisBeacon00 on the target (STRONGLY INFERRED, see 2.3)`.

1. `abilities` (copy the 221 column list and defaults): `3510, 'Straegis Beacon Pulse', 'Beacon relay discharge', 'ABILITY_TYPE_DD', cooldown 3 (RECONSTRUCTED placeholder, no source; Energy Shock 221 uses 2; the architect may change it, it must stay above 0), flags 0, icon 'set:CoreWidgets image:IconMissing', is_ranged true, min_range 0, max_range 0, passive false, param1 NULL, param2 NULL, target_type_id 2, 'TCM_Single', taunt 0, 'THREAT_LEVEL_Undefined', cost 0, velocity 100, warmup 0, effect_ids '{9180}', moniker_ids '{}', event_set_id 1509, required_ammo 0, positions NULL, item_monikers '{}'`. The cooldown must be above 0: a cooldown-0 ability is the lowest-id off-cooldown fallback and fires on every AI tick. Ranges 0 match 221; the server's NPC range gate supplies the reach (check `npc-range-gate-and-weapon-range-columns` in rust-gameserver-dev memory before NR-34 pins a range). The client shows "<Unknown Ability>" for 3510, as for the Titan 3500-3503 (D-NX4).
2. `effects`: `9180, ability 3510, delay 0, 'Beacon Pulse Effect', sequence 0, flags 0, icon 'set:CoreWidgets image:IconMissing', pulse_count 1, pulse_duration 0, tcm_param1 NULL, tcm_param2 NULL, 'TCM_Single', use_ability_velocity false, is_channeled false, 'Beacon Pulse Damage', target_collection_id 0, event_set_id NULL, script_name NULL`. Copied from 264 except no script and no target event set (1509's Ability_End already plays on the target (STRONGLY INFERRED, see 2.3)).
3. `effect_nvps`: `(502, 9180, 'HealthDamage', '16')`, `(503, 9180, 'FocusDamage', '80')`. Parity with 221 Energy Shock ("80F 16H"), the Straegis pet kit's primary. RECONSTRUCTED under D-NR8: there is no Beacon text to derive a value from, so the architect may scale it. `NvpPlanner::add` applies these without a script (`effect_nvps_npc_v2.sql:3`).
4. `ability_sets`: `(386, 'NPC V2 Straegis Beacon')` and `ability_set_abilities (386, 3510)`. Remove 386 from the "Reserved and not seeded" comment in `ability_sets_npc_v2.sql:2`.
5. Templates: `ability_set_id = 386` on 77 (`entity_templates.sql:157`) and 1568 (`entity_templates_debug_area_lineup.sql:387`). Edit the seed rows; no migration.
6. **Stationary.** `Beacon_Anim` has no locomotion sequence, so the Beacon must not chase. Set `is_stationary` on its spawns, as D-NR10 did for the Twilla (NR-25). Spawns (world 1300): 14346 (template 77, tag DebugArea_NR_Straegis_Beacon, `spawnlist_debug_area_roster.sql:16`, no is_stationary column in the INSERT, so it defaults to false: NR-34 must add is_stationary true here; the lab sample at work-packets-w4-w6.md:264 uses this spawn); 13304 (template 77, DebugArea_Gallery_77, `spawnlist_debug_area_npcs.sql:57`) and 14028 (template 1568, DebugArea_VisualLineup_77, `spawnlist_debug_area_lineup.sql:359`) already carry is_stationary true. Armed, the gallery and lineup Beacons will attack players who walk up to them; the architect should confirm that is wanted.
7. Remove 77 and 1568 from the NR-34 hold-fire table (`work-packets-w4-w6.md:127`, and the note at line 136) and from the batch-spec hold-fire list (`batch-spec.md:90`). Update the NR-31 test straegis_fighter_carries_set_385 (specified at `work-packets-w4-w6.md:104`, not yet written in this head), so that it asserts (77, 386) and (1568, 386) instead of NULL; if NR-31 has merged by then, edit the test, otherwise edit the spec line 104. Flip D-NR13 to Decided at README.md:76 and 78, and edit README.md:38, :56 and :119 (the Beacon is no longer hold fire) and update the Beacon rows in `evidence-registry.md:276-281`.

Template 1568 has `event_set_id NULL` where 77 has 570. That is the template's own event set, not the ability's, and NR-34 need not change it; note it in the packet.

### 4.2 NR-37 (proposed: verify the armed Beacon)

NR-37 is undefined (section 0). Proposed scope, for the architect to accept or renumber:

- **Live-DB test** (fails if NR-34 is reverted): templates 77 and 1568 carry set 386; set 386 holds 3510 only; 3510 has target type 2, cooldown above 0 and event set 1509; effect 9180 has `HealthDamage` above 0; event set 1509 maps Ability_End to sequence 2834.
- **Unit or wire test:** the server sends sequence 2834 for 3510's Ability_End on the target entity, and 2944 on interrupt.
- **Lab UAT** (ask the user before any lab use): stand 4-6 m from the Beacon in world 1300. Expect it to fire on a cadence matching the cooldown, the player to lose health, `Str-StraegisBeacon00` to show on the player at Center, no attack animation on the Beacon, and the Beacon not to move. Also check the live sample at `work-packets-w4-w6.md:264` ("the Beacon 14346 must not attack"); it is now wrong and must be inverted. If the effect appears on the Beacon instead of the player, the placement inference failed; fall back to Q6 options. If the client does not play 2834 for 3510, the cooked-pak inference failed: add a `sequence_overrides.rs` entry (#755) and re-run.

## 5. Open questions

1. **Q1 (owner or architect):** does a single-target pulse match what the owner pictured? The client supports a "relay that empowers Fighters" (heart link, sky-summon) better than an attacker. An alternative D-NR13 reading is that the Beacon attacks only by buffing nearby Fighters. That needs a buff effect and Fighter targeting, and is larger than NR-34.
2. **Q2:** damage 16/80 is a placeholder at Energy Shock parity. Should the Beacon, a level-10 fixed relay, hit harder or softer? The cooldown (3) is a placeholder as well.
3. **Q3:** should a later packet build a true beam with `Str-BeaconWake*Beam` (a new sequence with `beamtarget`, `sequence_overrides.rs`, #755)?
4. **Q4:** the legacy links 3464-3472 to 1501-1509 are STRONGLY INFERRED. Restoring them on the legacy rows is harmless (no NPC uses them) but out of scope. File it as a seed-fidelity follow-up?
5. **Q5:** 3471 Retask has no event set, and the Fighter's `sReTask` is unused. Unresolved.
6. **Q6:** what `Str-StraegisBeacon00` looks like on a humanoid target (fixed beam end points at Center) can only be seen in the lab. If it reads badly, fall back to A' (1506 heart).
7. **Q7:** what the combat log prints for 3510 (D-NX4 accepts "<Unknown Ability>" for new ids; whether the name of a hostile NPC ability appears in combat text is UNRESOLVED).
