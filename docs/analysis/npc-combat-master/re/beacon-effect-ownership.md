# Beacon beam and red-circle effect ownership (NM-A09)

Status: TEST ONLY / NOT TESTED LIVE. Nothing here is live-verified; no lab, x64dbg or live client was used.
Packet: NM-A09 (`work-packets-a2.md`). Findings: NF-03, NF-11. Builds on the NM-A05 lifecycle audit
(`worknotes/nm-a05-effect-lifecycle.md`) and the NR-08 Beacon package read (`.claude/agent-memory/game-archaeology-specialist/straegis-fighter-beacon-nr08.md`).
Beacon Kismet and particle decode, reused here: `docs/reverse-engineering/findings/straegis-fighter-beacon-hostile.md` (section 3 table at lines 137-148; section 5 table at lines 174-177) and NR-34r (`docs/analysis/npc-combat-v2/worknotes/NR-34r.md`).

## Summary

- The beam and the red circles have no end message from the server. Server-side, ability 3510 and effect 9180 never give the client an effect end (NM-A05 cases 1 to 7).
- Beam: owner asset is most likely `Straegis-VFX.Str-StraegisBeacon00`, played on the target through event set 1509 (STRONGLY INFERRED). Loops (STRONGLY INFERRED); end event UNRESOLVED.
- Red circles: no owner is linked from the server seeds. Candidates are the ground-crystal family (`Str-GroundCrystalHold` and its siblings). Owner: UNRESOLVED. The one candidate with a built-in end is `Str-GroundCrystalHold` (LifeSpan 30.0 s in its seed row), which ends by its own timer, not by a server message.
- Server messages NM-A12 must send: see section 4. None of the ones that exist ends a visual.

## 1. Seed chain: template 77 to ability 3510 to effect 9180 to event set 1509

Evidence: CURRENT CIMMERIA IMPLEMENTATION (seed rows; the seed comments mark these rows RECONSTRUCTED).

- Template 77 (Straegis Beacon, `MOB_StraegisBeacon`) uses ability set 386, which holds only ability 3510 (`db/resources/Abilities/Seed/ability_sets_npc_v2_straegis.sql:10`); template 77 to set 386: `db/resources/Entities/Seed/entity_templates.sql:166`. Status label: Reconstructed (seed row, Current Cimmeria implementation).
- Ability 3510 "Straegis Beacon Pulse": cooldown 3, `target_type_id` 2, `TCM_Single`, velocity 100, `effect_ids` `{9180}`, `moniker_ids` `{}`, `event_set_id` 1509, `required_ammo` 0 (`db/resources/Abilities/Seed/abilities_npc_v2_beacon.sql:7`). The seed comment says the client shows "<Unknown Ability>" for this id (D-NX4). Reconstructed.
- Effect 9180 "Beacon Pulse Damage": `ability_id` 3510, `pulse_count` 1, `pulse_duration` 0, `event_set_id` NULL, `script_name` NULL, `effect_sequence` 0 (`db/resources/Effects/Seed/effects_npc_v2_beacon.sql:6`). NVPs `HealthDamage` 16 and `FocusDamage` 80 (lines 8 and 10). Reconstructed. Effect 9180 carries no event set, so no client effect script runs for it.
- Id clash to avoid: `db/resources/Effects/Seed/effects.sql:4881` holds a different effect with id 3510 (ability 2419, a VFX row). It is not the Beacon. Any lookup by effect id must use 9180 for the Beacon.

Event set 1509 "Straegis beacon 00 ability source" (`db/resources/Events/Seed/event_sets.sql:1255`) is the only event set on ability 3510. It maps to two sequences (`event_sets_sequences.sql:1319` and `:1321`):

| Sequence | Event | Kismet (client package) | Client NVPs (`sequences_nvp.sql`) | Role |
| --- | --- | --- | --- | --- |
| 2834 | 1001 | `KIS-abilities_human.KIS-SA_Effect_Target` (`sequences.sql:2727`) | `pfx1` = `Straegis-VFX.Str-StraegisBeacon00`; `pfx1Socket` = `Center` (lines 3311, 3313) | Beam-like visual on the target |
| 2944 | 1002 | `KIS-abilities_human.KIS-SA_Effect_Source` (`sequences.sql:2951`) | `sfx1` = `abil_hum/statecast/interupt` (line 3617) | Interrupt sound on the caster |

Sequence 2834 is the only visual in the ability-3510 chain. The packet asks which visual is the red-white beam. The seed says only "Center" on the target, so the mapping to the beam is STRONGLY INFERRED. The colour was not checked.

## 2. Other Beacon sequence sets (not linked to ability 3510)

These sets exist in the seeds but no seed row links them to ability 3510 or effect 9180. Their owner is UNRESOLVED from the server side. They are listed as the candidate pool for the red circles and for NM-D08.

| Event set | Sequences (`event_sets_sequences.sql`) | Client particle and socket (`sequences_nvp.sql`) | Kismet (`sequences.sql`) |
| --- | --- | --- | --- |
| 1502 "Straegis Beacon activate ability source" | 2827, 2932 | `Str-Beaconactivate`, socket `Origin` (line 3275, 3277) | not read |
| 1504 "Straegis beacon deactivate ability source" | 2829, 2934 | not read | not read |
| 1505 "Straegis beacon death ability source" | 2830, 2935 | not read | not read |
| 1506 "Straegis beacon heart ability source" | 2831, 2936 | not read | not read |
| 1510 | 2835 | `Str-GroundCrystalHold`, socket `ground`, `pfx1LifeSpan` 30.0 (lines 3315 to 3319) | `KIS-SA_Deployable_Target` (`sequences.sql:2729`, event 2000) |
| 1511 | 2836, 2939 | `Str-GroundCrystal`, socket `Heart`, `sAnimOneShot` `sAffectGround`, `useAnims` 1 (lines 3325 to 3331); 2939: not read | `KIS-SA_Effect_Source` (event 1001) |
| 1512 | 2837, 2940 | `Str-GroundFrost`, socket `Heart` (lines 3339, 3341); 2940: not read | `KIS-SA_Effect_Source` (event 1001) |
| 1519 "Straegis beacon heart target" | 2844 | `Str-Beaconheart`, socket `Heart` (lines 3385, 3387) | `KIS-SA_Effect_Target` (event 2000) |
| 1509 (ability 3510) | 2834, 2944 | see section 1 | see section 1 |

Event 1001 = `Ability_End`, 1002 = `Ability_Interrupt` (`crates/cell-catalog/src/cell/spawner/abilities.rs:11-12`; the findings doc names 1001 as `Ability_End` at line 143), 2000 = target-event slot, name UNRESOLVED. Status: Reconstructed for the mapping.

## 3. Client assets (Straegis-VFX.upk, read-only)

Evidence: ORIGINAL CLIENT VERIFIED for the export names only (read with `tools/upk_parser.py --all`; no particle body was decoded in this packet except by reuse of the findings doc for `Str-StraegisBeacon00` (see below), and no client file was copied). Package: `CookedPC/Packages/Character/Straegis-VFX.upk`.

Beacon-named exports: `Str-Beaconactivate` (#669), `Str-BeaconCall` (#670), `Str-BeaconDeactivate` (#671), `Str-BeaconDeath` (#672), `Str-Beaconheart` (#673), `Str-BeaconheartDeact` (#674), `Str-BeaconWakebegin` (#675), `Str-BeaconWakeBuff` (#676), `Str-BeaconWakeDarkArea`/`DarkBeam` (#677, #678), `Str-BeaconWakeEnergyArea`/`EnergyBeam` (#679, #680), `Str-BeaconWakeIdle` (#681), `Str-BeaconWakeLightArea`/`LightBeam` (#682, #683), and `Str-StraegisBeacon00` (#743).

Circle and beam candidates: `Str-GroundCrystal` (#709), `Str-GroundCrystalHold` (#710), `Str-GroundFrost` (#711), `Str-GroundFrostHold` (#712), `Str-BeamWhiteLight` (#688; its name matches the Fighter's `STR-Sing_Beam_WhiteLight` Kismet key, `straegis-fighter-beacon-hostile.md:31`; the link was not decoded), `Str-StraegisRing00_MI` to `Str-StraegisRing02_MI` (#751 to #753), `Par-StraegisRing00_DaO` to `Par-StraegisRing02_DaO` (#512 to #514).

The names do not give colour, loop state or attach mode. Those need the particle bodies, which were not decoded (see section 6), except `Str-StraegisBeacon00`, which the findings doc decodes (line 144 and section 5 table at line 175): 4 emitters and no `EmitterLoops` set, so it loops (STRONGLY INFERRED, UE3 default). It is a fixed vertical pillar with beam source (0, 0, -160) to (0, 0, -50) and target (0, 0, 4000) to (0, 0, 900) and no beam-target parameter. On the player it is therefore a pillar through them, the better match for the beam seen there (STRONGLY INFERRED). The findings doc (line 176) alternatively reads set 1509 as a pillar on the caster; which of the two the red-white beam is stays UNRESOLVED.

## 4. Client Kismet that starts and ends the visuals

Evidence: ORIGINAL CLIENT VERIFIED for node names in `CookedPC/Packages/KIS-abilities_human.upk` and `KIS-abilities_straegis.upk`.

- `KIS-SA_Effect_Target` (used by sequences 2834 and 2844) holds a `SeqEvent_EffectPulse` node, a `SeqAct_Interp`, `SeqAct_PlayBIE` and `SeqAct_Delay` nodes. The `SeqEvent_EffectPulse` entry is an `ObjectRedirector`, so the real node lives in another package, which was not read. The Interp, Delay and PlayBIE entries are exports of this package (names only; their wiring was not read).
- `KIS-SA_Effect_Source` (sequences 2836, 2837, 2944) holds `SeqEvent_ActionInterrupt` (export #2441). That is the caster's interrupt hook. It is not an end for the target visuals.
- `KIS-SA_Deployable_Target` (sequence 2835) holds `SeqEvent_EffectPulse` redirectors too.
- `SeqEvent_EffectRemoved` is in the `KIS-abilities_human` name table (#493), but no instance of it was found in that package. Whether some other package uses it was not checked. So the effect-removed event is not established as an end path here.
- `KIS-SA_Beam_Source` in `KIS-abilities_straegis.upk` (weapon beam, not the Beacon) uses `SeqAct_SpawnEmitter` and `SeqEvent_ActionEnd`. It is a model for the end pattern, not a proof for the Beacon.

## 5. Owner and end, per visual

| Visual | Owner asset | Attach | Loop | End event | Status |
| --- | --- | --- | --- | --- | --- |
| Beam on the player | `Str-StraegisBeacon00` (seq 2834, ability 3510) | Target, socket `Center` | loops (no `EmitterLoops` set; STRONGLY INFERRED, UE3 default) | no end in the particle; it keeps looping until the Kismet or the actor ends it; no server end message known | Owner: STRONGLY INFERRED. Loops: STRONGLY INFERRED. End event: UNRESOLVED |
| Red circles at the player | not linked from the server seeds; candidates `Str-GroundCrystalHold` (set 1510), `Str-GroundCrystal`, `Str-GroundFrost` (1511, 1512) | Target, socket `ground` (1510) or `Heart` (1511, 1512) | not decoded | `Str-GroundCrystalHold`: LifeSpan 30.0 s in its seed row (client timer, not a server message). Others: not decoded | Owner: UNRESOLVED. End: UNRESOLVED (30 s timer candidate only) |
| Beacon death effect | `Str-BeaconDeath` (#672), seq 2830 (set 1505) at `Origin`, and the body death Kismet at `Bone_Heart` (`docs/reverse-engineering/findings/death-kismet-graph.md:99`) | Beacon body | not decoded (findings line 156) | UNRESOLVED | Candidate for the red circles on timing alone (NF-03 order of events); no decode links it. Owner: UNRESOLVED |
| Sound (interrupt) | `abil_hum/statecast/interupt` (seq 2944) | Caster | no | sequence end | Strongly inferred |

"Attach mode" follows the Kismet name: `KIS-SA_Effect_Target` plays on the target. This is read from the node name, not from the particle body.

## 6. Limits and not done

- The particle bodies of the Beacon00 siblings and of `Str-GroundCrystal*` and `Str-StraegisRing*` were not decoded here. `Str-StraegisBeacon00` is decoded in the findings doc (section 3 above); its colour, `bAutoActivate`, LifeSpan and kill rule are not checked.
- The `ObjectRedirector` nodes in the KIS packages were not followed to their real packages.
- The Beacon package (`MOB_StraegisBeacon.upk`) Kismet was not read again for this packet; only its death Kismet is reused, from `death-kismet-graph.md:99`. The NR-08 note says it has no aura, beam or summon sequence. Whether its `ComponentKismetData` starts any of the visuals above is UNRESOLVED.
- No Ghidra run. No live client. No copy of any client file.

## 7. Server messages NM-A12 must send, in order

No server message is verified as ending either visual. The order below is what the evidence allows.

1. Start (context only): `onSequence` Ability_End (event 1001) with sequence 2834, sent to the caster and witnesses, aimed at the resolved sequence target by `fire_cast` (`crates/cell-combat/src/cell/abilities/use_ability/fire.rs:172`). The findings doc links this sequence to the looping pillar on the player (STRONGLY INFERRED).
2. End: no verified message ends sequence 2834. The only server-sent candidate is `LeftAoI` on Beacon despawn (`despawn_npc`, NM-A05 case 5). Whether the client ends the emitter on `LeftAoI` is UNRESOLVED, and no other candidate is known. If NM-A12's gate finds no end path, this visual goes to NM-C12 as a client requirement (the NM-A12 gate in `docs/analysis/npc-combat-master/work-packets-a2.md`: "If a visual has no server end path, it goes to NM-C12").
3. Effect 9180: nothing to remove. NM-A05 found no instance of 9180 on the player in any case, and effect 9180 has no event set, so no client effect script runs for it. NM-A12 should not invent an effect-remove for 9180 without a client path.
4. Red circles: a 30 s client timer (`Str-GroundCrystalHold`) may end without any message. This is a candidate only, since the owner is not linked.
5. Beacon death effect (`Str-BeaconDeath`): already started by the body death Kismet (findings line 156); no server end message is known; the end is UNRESOLVED.

If NM-A12 needs a message that ends a visual, the packet needs the particle and Kismet decode from section 6 first. Until then, the Beacon's visuals have no verified end from the server.

## 8. Evidence summary

- Seed chain (sections 1 and 2): CURRENT CIMMERIA IMPLEMENTATION, Reconstructed.
- Client export names (section 3): ORIGINAL CLIENT VERIFIED (existence only).
- Kismet node names (section 4): ORIGINAL CLIENT VERIFIED (names only); the semantics of each node are STRONGLY INFERRED.
- Beam owner: STRONGLY INFERRED; beam loops: STRONGLY INFERRED. Red-circle owner: UNRESOLVED. Beacon death effect: candidate only, UNRESOLVED. Ends: UNRESOLVED except the sound (sequence end, Strongly inferred) and the 30 s lifespan candidate.
