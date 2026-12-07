# NM-U04: ScavDog server presentation trace (bite, hit, combat log, "56 Health")

Type: investigation worknote (docs only). Packet NM-U04, wave A7-A1, branch `npc-combat-master/a7-u04`, base `ecb15108a`.

Scope: static read of the server code, the seeds, the existing RE docs and the existing tests. No lab, no client, no colo, no cargo, no code or seed change. Every statement about what the client plays or prints is `TEST ONLY / NOT TESTED LIVE` unless a quoted lab line says otherwise. "Server send" is never "client played". The V00 route was not run here and is not claimed to pass.

Paths: `CA` = `crates/cell-combat/src/cell/abilities/`; `R` = `docs/analysis/npc-combat-master/`.

## 1. (a) What the server sends per bite

Chain for ScavDog template 76 (entity template row `db/resources/Entities/Seed/entity_templates.sql:169`: ability set 6, event set 570, `move_speed` 0.8125): set 6 holds only ability 1433 "Mob Strike" (`ability_set_abilities.sql:127`, RECONSTRUCTED NC-13, D-NC5). CURRENT CIMMERIA IMPLEMENTATION.

Per bite, in server order (CURRENT CIMMERIA IMPLEMENTATION, from the code named; TEST ONLY / NOT TESTED LIVE):

| # | Send | Entity the message is addressed to | Source / target in the args | Resolved id | Code |
|---|---|---|---|---|---|
| 1 | `onSequence` Ability_End (event 1001) | the dog (`SelfAndWitnesses`, so the player sees it as a witness of the dog) | source = dog, target = player, plus NVP `getAmmoType=false` (NPC source) | set 1624 (presentation override `(76, 1433)` -> 1624) -> sequence 3134, route `KIS-abilities_human.KIS-superAbilityGeneral`, NVPs `animMode=1`, `oneShotAnim=sAttack1`, `one_shot_anim=sAttack1` | `CA use_ability/fire.rs:178`, `use_ability/sequence.rs:190-307`, `use_ability/presentation.rs:18-38`, `use_ability/npc_weapon_nvps.rs:13,42-60`; seed `db/resources/Entities/Seed/npc_ability_presentation.sql:7`, `creature_v2_events.sql:83-99` |
| 2 | `onEffectResults` | the dog, fanned to the dog's witnesses (the NPC has no client); a player target gets a second copy keyed on the player | source = dog, ability 1433, target = player, result code, Health entry | n/a | `CA damage_apply/hit_wire.rs:47-93` |
| 3 | target hit `onSequence` (event 2002 for RC_HIT; 2003..2006 for the other codes) | the player (target), `SelfAndWitnesses` | source = dog, target = player | effect 1717 -> event set 301 -> sequence 348 `KIS-abilities_human.KIS-SA_Melee_Target` (RC_HIT) | `CA damage_apply/hit_sequence.rs:27-36,139-204`; seed `effects.sql:3014`, `sequences.sql:3171`; pinned row `T76 A1433 "Mob Strike": 2002=348 2003=349 2004=350 2005=351 2006=352` in `CA damage_apply/hit_react_coverage_live_db_tests.rs:69` |
| 4 | `onStatUpdate` | the player, `SelfAndWitnesses` | the player's dirty stats | n/a | `CA damage_apply/hit_wire.rs:107-118` |

Notes:

- No Ability_Begin (event 1000) reaches the client for 1433. Event set 1624 has one row only (1001 -> 3134, `creature_v2_events.sql:89`), and 1433 has warmup 0 (cooked record, `R re/scavdog-abilities-stats.md` section 2.1). STRONGLY INFERRED: a warmup phase is not sent for this ability; `warmup/mod.rs:205` was not traced for the warmup-0 case. UNRESOLVED for step 1b below.
- The attack animation therefore depends on one message: sequence 3134, which the one-shot route turns into the client's `sAttack1` clip (the clip exists, 1.133 s, `R npc/scavdog-76.md` row "Attack one-shot", STRONGLY INFERRED second hand). Whether the client plays it is NOT TESTED LIVE. The test `live_db_scavdog_cast_sends_sequence_3134` (`crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/scavdog.rs`) proves a server send only: the first `onSequence` the player receives from the dog is 3134 (revert proof in its doc comment).
- Fallback if the presentation row is lost: `presentation_event_set` returns the ability's own set (humanoid set 300, sequence 346), which is the NY-31 defect that row exists to prevent (`scavdog.rs` module doc).
- The WARN `warn_unanimated_npc_attack` (`use_ability/sequence.rs:152-182`) fires for a missing set or a missing 1001 row; the throttle means a player-reported "no bite animation" with that WARN absent from the server log would point to the client (STRONGLY INFERRED).
- Player-reported evidence, quoted: the December 7 report of a bite (see `R evidence/lomiada-addendum-2026-12-01.txt` for the 2026-12-01 ScavDog notes, section 2.3, which is about running animation only). The December 7 text is not in this worktree; this note does not quote it and the bite observation is UNRESOLVED as to whether the client played sAttack1.

Question for NM-V16 (live run): with the packet tap on the player's session, does the client receive 3134 with source = dog and target = player for every bite, and does the lab show the dog playing `sAttack1`? Server half answered above; client half open.

## 2. (b) Hit reaction: what the server sends when the player hits the ScavDog

The same function sends every hit's target sequence (`hit_sequence.rs`): each effect of the player's ability that has an event set and a row for the result's event (2002 hit, 2003 crit, 2004 double crit, 2005 glancing, 2006 miss) produces one `onSequence` addressed to the target (here the dog), `SelfAndWitnesses`, args source = player, target = the dog, NVP count 0 (`ability_sequence_args`, `use_ability/sequence.rs:63-79`). CURRENT CIMMERIA IMPLEMENTATION.

Consequences, each TEST ONLY / NOT TESTED LIVE:

1. The dog's own template event set (570) and its presentation row play no part. The hit reaction on the dog comes entirely from the player's effect rows. A player ability whose effect has no event set, or whose set lacks a row for the event, sends nothing (`no_sequence_for_event` or `no_hit_sequence` DEBUG rows, `hit_sequence.rs:66-75,177-190`). The player's ability is therefore the first suspect for "no reaction"; which ability the player used is not known in this worktree (UNRESOLVED).
2. For the melee-class effects the sequence is 348 `KIS-SA_Melee_Target` (set 301), the same one used for the dog's bite on the player. Z12 pins: abilities 559, 221, 1433, 584, 710 resolve their target sequences (`corrective/hit_reaction.rs`). A player ranged or other ability is not pinned.
3. Client half: `R re/scavdog-kd-mob-payloads.md` lines 45-54 and `R npc/scavdog-76.md` row "Hit one-shot": the dog has an `sHit` clip (0.900 s) but no `Hit` sequence; the four local `Mul_MOB_ScavDog_Hit` exports are unlinked and named `Hit`, so they would not find `sHit` even if linked. A player melee hit plays `sHit` through the player's weapon hit hook (`HitMelee`), STRONGLY INFERRED, not decompiled (`hit-reaction-pipeline.md:281`). Op 1412 (ranged) "not shown to play" (`scavdog-76.md` row, finding I7, open).
4. `R re/hit-sequence-names.md` covers bodies 74, 78 and 81 only. Template 76 is not in it. So the hit sequence name for the ScavDog body is answered only from `scavdog-kd-mob-payloads.md` and `scavdog-76.md`, both second-hand (STRONGLY INFERRED).
5. `R re/death-presentation.md` is about the death one-shot (`sDeath1` on the `Playback` node, with `PlaybackChooser` as the mask node). The ScavDog tree has `PlaybackChooser` [9] (`scavdog-76.md` section 3, STRONGLY INFERRED), so the name-mask failure that affects 74 and 75 is not predicted for 76. That is a death finding; it does not explain a missing hit reaction.

Verdict on "why no sHit could play": the server send is not missing in general (the pipeline sends 2002 to the dog for any effect that has a row); a miss on the server side is possible only for a player ability with no 2002 row (UNRESOLVED which ability); the client route (unlinked `Mul_*` hooks, ranged op 1412) is the more likely half for ranged hits (STRONGLY INFERRED, NOT TESTED LIVE). Neither is proven.

## 3. (c) Combat-log name

- Client combat-log line: `CHAT_onUnitCombat` prints `unitName(Unit.EffectSource)` (`ChatEvents.lua:63`, `docs/reverse-engineering/findings/npc-name-ids.md` lines 14, 64-66, 107; ORIGINAL CLIENT VERIFIED). The name comes from what the server sent the client: `display_name` through `onBeingNameUpdate` when non-empty, else the `name_id` text through `onBeingNameIDUpdate` (`crates/wire/src/mercury/aoi/create.rs` sections 5 and 5b; CURRENT CIMMERIA IMPLEMENTATION, as read by NM-D02).
- Template 76 supplies `name_id` NULL, `name` NULL (`entity_templates.sql:169`) and no `display_name` (the INSERT lists no `display_name` column; `names.rs` test `live_db_nameless_combatants_follow_d_ny5` pins name_id NULL and an empty display_name for 70, 72 and 76). So the server sends no name for the dog and the client has nothing to print: CURRENT CIMMERIA IMPLEMENTATION; the pinned row is `(76, None, None, None, None)` in `corrective/log_names_investigation.rs`.
- Matches the lab line quoted in `docs/analysis/npc-combat-reference/w4-lab-results.md` (NC-42): "Mob Strike hits/glances you for 33-56 Health ... The attacker name is blank in the client combat line". That lab result is from 2026-11-27, before the 2026-12-01 to 2026-12-07 window, so the blank name is not a regression of v2026-12-07.1 (player-reported and lab-reported on different days; the cause is the NULL name). Same anomaly on the PRU before NM-NY-25 gave template 4 a name.
- Why it is nameless: D-NY5 / D-NM15 (owner decided 2026-11-29): RE first, invent nothing. No client text names the ScavDog (`npc-name-ids.md`, `R worknotes/nm-d02-log-names.md` section 3, ORIGINAL CLIENT VERIFIED as absence in the places searched). Candidate `6971` "Guard Dog" is a Cellblock mob text and is not tied to the body (RECOMMENDED not to use without an owner literal).
- Fix route: owner decision (D-NY5 / D-NM15 literal, RECONSTRUCTED) then a seed change (`display_name` on template 76, as D-NY14 did for template 75). Not a server code change. NM-U19 candidate. The server telemetry `attacker_name` for the dog stays empty too (`entity_names().entity_name`), which also means the `abilities.sequence` rows show no dog name: STRONGLY INFERRED.

## 4. (d) "56 Health"

- The only "N Health" line in the repo's evidence is the client combat line: "Mob Strike hits/glances you for 33-56 Health" (NC-42, `w4-lab-results.md:27`) and "Energy Shock hits/glances/crits you for 16 Health damage" (`w4-lab-results.md:18`). The form is `<ability> hits/glances/crits you for <amount> Health`, printed by `CHAT_onUnitCombat` from the Health entry of an `onEffectResults` (`combat-formulas-client-evidence.md` Q5 (d): Health and Focus are independent optional entries in one result list). ORIGINAL CLIENT VERIFIED for the Lua path, player-reported/lab-reported for the strings.
- So "56 Health" is, as a candidate reading, the damage amount of one bite as the client combat log prints it (56 is the top of the 33-56 range lab-observed on 2026-11-27 for 1433). This is a candidate cause, not the cause: no December 7 text for the "56 Health" report is in this worktree and NM-U00's rows are not merged. UNRESOLVED.
- Server side of that amount: the `onEffectResults` Health entry from the damage pipeline (`CA damage_apply/nvp_damage.rs:152`, `effect_scripts.rs:200`); effect 1717 description `-125F -15H` (`effects.sql:3014`), script `MeleePhysicalDamage`. A Focus entry waits for client evidence (`effect_scripts.rs:204`), so the client sees a Health-only line. CURRENT CIMMERIA IMPLEMENTATION.
- If the report meant a floating combat number or a status line rather than the chat line, this note cannot say: `SCT.lua:188-210` prints `health.value` and, if present, `[focus.value]`; no Health word is built there from what is read here. UNRESOLVED.
- Needs NM-U00 rows (not merged) or a live capture of the exact line; question for NM-V16: capture the exact chat text and any floating number for one bite.

## 5. (e) "Melee Mob Strike"

- No ability, text or seed row is named "Melee Mob Strike". The seeds hold `1433 Mob Strike` with description "Melee Attack ..." (`db/resources/Abilities/Seed/abilities.sql:2047`; cooked record: `AbilityDesc` "Melee Attack / -125F / -15H", `R re/scavdog-abilities-stats.md` section 2.1). STRONGLY INFERRED: the player's phrase is the description's "Melee Attack" run together with the name "Mob Strike", so the ability is 1433. UNRESOLVED until the December 7 text is read.
- 1433 record: type 5, target type 2, ranges 0/0, flags 261, cooldown 2 s (cast cadence 2.0 s in `w4-lab-results.md`), warmup 0, effect 1717 (set 301, script `MeleePhysicalDamage`). ORIGINAL CLIENT VERIFIED for the cooked fields; CURRENT CIMMERIA IMPLEMENTATION for the seed.
- RECONSTRUCTED status: the pairing of 1433 with template 76 is RECONSTRUCTED (NC-13, D-NC5), no client record ties it to the ScavDog. D49 found 983 "Bite" (effect 1092) and 984 "Infected Bite" (effects 1758, 1093) in the cooked data but tied to no creature; neither is in set 6 (`ability_set_abilities.sql:126`). Their name ("Bite") would match the "bite" the player reported better than "Mob Strike", but 983 is unlinked and its record is a player-class block: STRONGLY INFERRED, owner decision would be needed to switch (not proposed here).
- Seed hygiene: the "Mob Strike" id 1433 is shared by Lenny 73, Rhinolion 75 and Twilla Tree 80 (`ability_sets_npc_v2.sql`), so any rename affects four bodies.

## 6. Settled items not reopened

R12: ScavDog speed 0.8125, reach 4.07 (`npc_melee_reach` (76, 3.61, 0.46)) and leash 50 + 5 are untouched (D-NM73). Bite route (set 1624, sequence 3134) preserved.

## Hand-off

| Finding id | Observation (quoted, § 4 row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route: seed / server code / client patch / owner decision / none | Proposed packet |
|---|---|---|---|---|---|---|
| U04-F1 | "bite" (addendum § 4.2; December 7 text not in this worktree) | Server sends one Ability_End `onSequence` 3134 (source dog, target player) per bite; no Ability_Begin. Client play of `sAttack1` not shown | CURRENT CIMMERIA IMPLEMENTATION (send), UNRESOLVED (client) | `use_ability/fire.rs:178`, `use_ability/sequence.rs:190-307`, `creature_v2_events.sql:83-99`, test `live_db_scavdog_cast_sends_sequence_3134` | none for the server half; live capture for the client half | NM-V16 |
| U04-F2 | "no hit reaction" on the ScavDog | Server sends target hit `onSequence` (event 2002) per effect with a row, addressed to the dog; sends nothing if the player's ability has no 2002 row. Client: `sHit` has no linked hook, ranged op 1412 unproven | STRONGLY INFERRED (client), UNRESOLVED (which ability) | `hit_sequence.rs:51-204`, `scavdog-kd-mob-payloads.md:45-54`, `scavdog-76.md` I7, `corrective/hit_reaction.rs` | client patch (unlinked `Mul_*` hooks; no existing K packet named here) or none; owner decision for any patch (OD-5 class) | NM-V16 capture, then NM-U19 if a server row is missing |
| U04-F3 | combat log shows no attacker name | Template 76 has `name_id` NULL, `display_name` empty, so no name is sent. Also present on 2026-11-27 (NC-42), so not a v2026-12-07.1 regression | CURRENT CIMMERIA IMPLEMENTATION | `entity_templates.sql:169`, `corrective/names.rs`, `corrective/log_names_investigation.rs` row 76, `w4-lab-results.md:27` | owner decision (D-NY5 / D-NM15 literal), then seed (`display_name`) | NM-U19 |
| U04-F4 | "56 Health" | Candidate: the combat chat line `<ability> hits you for N Health`, N from the 33-56 range of 1433. Not shown to be the report's meaning | RECONSTRUCTED reading; UNRESOLVED | `w4-lab-results.md:18,27`, `combat-formulas-client-evidence.md` Q5 (d), `nvp_damage.rs:152` | none until NM-U00 rows or a capture exist | NM-V16 capture of the exact text |
| U04-F5 | "Melee Mob Strike" | Reading of ability 1433 "Mob Strike" (description "Melee Attack"); 983 Bite is the alternative, unlinked | STRONGLY INFERRED (1433), RECONSTRUCTED (binding to 76) | `abilities.sql:2047`, `ability_set_abilities.sql:126-127`, `re/scavdog-abilities-stats.md` section 2 | owner decision only if the owner wants 983/984 in the set | none |