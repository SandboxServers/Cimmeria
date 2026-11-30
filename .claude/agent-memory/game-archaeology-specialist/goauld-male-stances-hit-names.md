---
name: goauld-male-stances-hit-names
description: BS_GoauldMale stance-to-AnimSet map (weapon byte), GM_Animation hit clip coverage, ribbon component Weapon=7, combat-log ability name source (NM-D20, 2026-11-30)
metadata:
  type: reference
---

Static reads for NM-D20. Full write-up: `docs/analysis/npc-combat-master/re/ashrak-weapon.md`. Export numbers are 0-based upk_info indexes (re/body-dimensions.md uses 1-based; add 1).

**Stance map.** `BS_GoauldMale` BodySet export 51 `BodyStances` maps stance to AnimSet (weapon byte):

- 0 Generic (0)
- 1 Relaxed (0, Combat 2)
- 2 OneHanded (1)
- 3 StaffMelee (3)
- 4 StaffRanged (3)
- 5 RibbonDevice (7)
- 6 StaffShared (3)
- 7 Hand2Hand (4)
- 8 Knife (5)

The ByteProperty has no enum name, so decode it raw. `upk_info` leaves it as a blob.

**Ribbon component.** `WP-Goauld.upk` export 5 `WP_Ribbon_Elec_1A` starts with `Weapon = 7`. `upk_info --properties` fails on it (`AnimTreeName = Raw`); walk the tagged properties from offset 4 after the NetIndex.

**Hit clip coverage** in `GM_Animation` (exports 1464-1472):

- Generic has no hit clips at all.
- RibbonDevice, Hand2Hand and Knife have `cHitS` but no `sHitS`.
- StaffMelee and StaffRanged have no `*HitS`.
- StaffShared has only `*HitS` and Stunned.

The client loads the union of matching stance rows, with 0 as a wildcard ([[creature-animation-path-nx07]]). So in combat a weapon-7 or weapon-4 Goa'uld has no `sHitS`; `Relaxed` (Combat 2), which has it, loads only out of combat. The missing burst-hit clip is the T-pose candidate. The flinch name comes from the attacker's weapon KD (wiring: hit-reaction-pipeline.md, [[hit-reaction-pipeline-ny03]]).

**CachedNodeNames.** Male Goa'uld, Human and Jaffa all have the same 12 names. GoauldFemale's last entry is `None`, where the male list has `MaskStyleChooser`; not investigated.

**Combat-log ability text.** It is the client's cooked `AbilityName` (`getAbilityInfo` → `CHAT_onUnitCombat`, ChatEvents.lua lines 63-66). Server seeds cannot override ids the pak ships. 584 and 710 really are "Staff Auto Attack" and "Staff Melee AA" in the shipped data.

**Ribbon KD.** In `KD_WP-Goauld`, the Elec ribbon's ranged key is `singBeam` (a beam), and its hits use flinch `xShocked`. Ribbon melee is `GA-Ribbon_Melee_01` `Melee1` → `sMAttack1`.
