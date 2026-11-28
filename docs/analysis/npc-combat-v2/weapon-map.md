# NR-04: NPC weapon class to auto-attack map

Packet NR-04, campaign npc-combat-v2 ([README](README.md), R3 and R4). Research only: no code or seed changed. Counts come from a parse of the seeds in this worktree (`db/resources/Items/Seed/items.sql`, `items_event_sets.sql`, `Abilities/Seed/abilities.sql`, `Effects/Seed/effects.sql`, `Entities/Seed/entity_templates*.sql`). NR-01 owns the template backlog counts; the template columns below are a cross-check, not the inventory.

Evidence classes (README § Purpose): CURRENT CIMMERIA IMPLEMENTATION (code or seed behaviour), EARLIEST LEGACY DATA (seed rows), STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED.

## Summary

- **The player path maps a weapon directly.** A player's right-click on a hostile calls `ability_for_item` (`crates/cell-methods/src/cell/cell_methods/player/interaction/hostile_attack.rs:45`) and `setAutoCycle` calls `ability_for_active_weapon` (`crates/cell-combat/src/cell/abilities/resolve.rs:56`); both read `space_mgr.item_event_set_abilities[(item_id, event)]` from `resources.items_event_sets`: event 7 (`EVENT_ITEM_RANGED`) is the ranged auto-attack and event 6 (`EVENT_ITEM_MELEE`) the melee one (`crates/cell-catalog/src/cell/spawner/abilities.rs:28-29`). That table is the weapon class to auto-attack map. CURRENT CIMMERIA IMPLEMENTATION.
- **The NPC path does not read it.** NPCs get abilities only from `ability_set_id` (or the 592 placeholder, C1). `entity_templates.weapon_item_id` has no consumer in `crates/` (`crates/cell-combat/src/cell/combat/threat/aggro.rs:106`). 24 templates carry it (item 21 on 22, item 55 on 2). 13 hold a matching set by seed (NA43; set 3 on 11, set 1 on 2). 11 carry the weapon and no set (48, 149, 168, 174, 175, 178, 187, 188, 419, 420, 425; test `live_db_a_hostile_template_fires_its_weapons_ranged_auto_attack`, `crates/cell-catalog/src/cell/spawner/tests/npc_ability_animation.rs:238`, covers only faction-10 templates that are in `spawnlist`). So `weapon_item_id` is a second weapon signal for those 11, not only the `WP-` component. A prefix to AA row here is the player mapping applied to an NPC by analogy: STRONGLY INFERRED, except where an NPC template already carries the set (rows marked "NPC seeded").
- **Class is constant per weapon class.** Every item of one class in the seed binds the same ranged and melee ability (table below). No class has two ranged abilities, so the prefix fully decides the AA.
- **Only two whitelist prefixes occur on NPC templates**: `WP_Pistol_` (6 templates, 2 NULL-set) and `WP_SMG_` (56 templates, 29 NULL-set). Together 31 NULL-set templates, which matches the D-NC13 count. `WP_AR_`, `WP_LMG_`, `WP_HMG_`, `WP_Rifle_` and `WP_Shotgun_` are player-weapon classes with no NPC template today.
- **Gaps:** no HMG weapon item carries a `WP-` visual (the three `M2HB HMG` items 3561-3563 have none), no Ribbon item carries one (the Zat has one item, 3904, with `WP-Jaffa.WP_Zat_Elec_1A`; 177 Zat'ni'katel items bind 1414 and 1415, 176 of them with a NULL visual), and 712 Ribbon Device AA is bound to event 7 on items whose set of 6 is ambiguous with the Staff binding (see Ribbon rows). These are UNRESOLVED below.

## Table

Ability data: cooldown in seconds. Range is not on the ability (`min_range` and `max_range` are 0 on every ability in this table); it is on the item: `max_ranged_range` / `max_melee_range` below, which only the player path reads. The NPC path uses `NPC_MELEE_RANGE = 3.0` and the ability range gate (`aggro.rs:112`).

| Prefix | Weapon class (items with this visual) | Ranged AA (event 7) | Melee AA (event 6) | Effect (ranged / melee) | Event set (ranged / melee) | Item reach (ranged / melee) | Class | Proposed set |
|---|---|---|---|---|---|---|---|---|
| `WP-Human.WP_Pistol_` | Pistol (52 items) | 579 Pistol Auto Attack, cd 1.5 | 708 Pistol Melee AA, cd 1.5 | 641 -100F -10H / 734 -100F -10H | 3 single-shot / 300 melee | 20 / 2 | STRONGLY INFERRED (player path CURRENT; NPC seeded: set 1 holds 579, templates 15, 219, 1374, 1377 and item 55) | **365** = 579, 708 |
| `WP-Human.WP_SMG_` | Automatic weapon (90 items) | 559 Automatic Weapon Auto Attack, cd 1.5 | 595 Automatic Weapon Melee AA, cd 2 | 5310 -100F -10H / 657 -100F -10H | 15 burst / 300 melee | 30 / 2 | STRONGLY INFERRED (NPC seeded: set 3 = 559 on the NID Guard, V1 proof; item 21 on 22 templates) | **366** = 559, 595 |
| `WP-Human.WP_AR_` | Automatic weapon (100 items) | 559 | 595 | 5310 / 657 | 15 / 300 | 30 / 2 | STRONGLY INFERRED (same 559/595 pair as SMG; the seed makes no AR/SMG distinction) | **366** (shared with SMG) |
| `WP-Human.WP_Rifle_` | Rifle (39 items) | 581 Rifle Auto Attack, cd 3 | 739 Rifle Melee AA, cd 2 | 643 -300F -30H / 785 -100F -10H | 3 (effect 262) / 300 | 40 / 2 | STRONGLY INFERRED (no NPC template) | **367** = 581, 739 |
| `WP-Human.WP_LMG_` | LMG (44 items) | 582 LMG Auto Attack, cd 2 | 738 LMG Melee AA, cd 2 | 644 -300F -30H / 784 -100F -10H | 15 (effect 289) / 300 | 30 / 2 | STRONGLY INFERRED (no NPC template) | **368** = 582, 738 |
| `WP-Human.WP_HMG_` | HMG | 580 HMG Auto Attack, cd 3 (bound on items 3561-3563 `Base Armored M2HB HMG`, which have no `WP-` visual) | none seeded | 642 -400F -40H / none | 15 / none | 35 / 0 | UNRESOLVED: no HMG item carries the prefix, and no melee AA is bound. 580 is the only candidate | **369** = 580 (ranged only), only if NR-10 wants it; no template needs it |
| `WP-Human.WP_Shotgun_` | Shotgun (25 items) | 583 Shotgun Auto Attack, cd 2 | 709 Shotgun Melee AA, cd 2 | 645 and 1078 -200F -20H (TCM_AECone and TCM_Single) / 735 -100F -10H | 3 / 300 | 20 / 2 | STRONGLY INFERRED (no NPC template) | **370** = 583, 709 |
| `WP-Human.WP_Dartgun_` / `WP_DartGun_` | Dart pistol (25 items) | 1086 Dart Pistol Auto Attack, cd 2 | 708 Pistol Melee AA | 1237 -100F -10H / 734 | 3 (effect 262) / 300 | 30 / 2 | STRONGLY INFERRED; not on the whitelist, no NPC template | 371 reserved, not proposed |
| `WP-Jaffa.WP_Staff_` | Staff weapon (14 items with the visual; 177 of 204 Jaffa staff items reach 3.0) | 584 Staff Auto Attack, cd 3 | 710 Staff Melee AA, cd 2 | 646 -250F -25H `RangedPhysicalDamage` / 736 -100F -10H `MeleePhysicalDamage` | 3 / 300 | 30 / 3 | CURRENT CIMMERIA IMPLEMENTATION for the pair (set 4 = 584, 710, V1 NC-41; 19 of the 30 staff templates use it); 11 are NULL-set | existing set **4** (no new set) |
| `WP-Jaffa.WP_Zat_` | Zat'ni'katel (1 item with the visual, 177 items bind 1414 and 1415) | 1414 Zat Auto Attack, cd 2 | 1415 Zat Melee AA, cd 2 | 1698 -250F -25H / 1699 -100F -10H | 3 / 300 | 20 / 2 | STRONGLY INFERRED; no NPC template carries `WP_Zat_` (templates 1414 and 1415 are template ids, not abilities) | **372** = 1414, 1415 |
| `WP-Goauld.WP_Ribbon_` | Ribbon device (many items, visual NULL, identified by name) | 712 Ribbon Device Auto Attack, cd 2.5 (event 7 on `*Ribbon Device` items; but 584 on Discharge, Spark, Surge, Bolt, Lightning, Sun 4506 and Serpent 4571) | 711 Ribbon Device Melee AA, cd 2 (710 on the 584 group) | 738 / 737 | 300 / 300 | 30 / 2 (176 of 180 `Ribbon Device` items; 3 have 0 / 0, 1 has 35 / 0) | UNRESOLVED: the NPC component names no item, so the Staff-bound or Ribbon-bound variant cannot be told from the prefix. 712/711 is the majority (set 5 holds them; 2 of 6 ribbon templates use it) | existing set **5** (712, 711); NR-07 decides the rest |
| `WP-Goauld.WP_AshrakBlade_` | Ashrak blade (26 items) | none (event 7 absent on 24; 2 items bind 740) | 740 Blade Melee AA, cd 1.5 | none / 4174 + 786 -100F -10H, stance bonus | none / 300 | 0 / 2 | STRONGLY INFERRED; melee only; no NPC template | not in 365-372 |
| `WP-Human.WP_HumanBlade_` | Blade (26 items) | none | 740 Blade Melee AA | none / 786 | none / 300 | 0 / 2 | STRONGLY INFERRED; no NPC template | not in 365-372 |
| `WP-Human.WP_HandToHand_` | Unarmed (templates 28, 92, 1415, 1465; no items) | none | 733 Fists Melee AA, cd 2 (the README R3 row; no item binds it) | none / 774 -100F -10H | none / 300 | n/a | STRONGLY INFERRED (D-NR6 owns it) | B7 (NR-32, NR-33), sets 390-399 |
| `WP-Human.WP_GL_` | Grenade launcher (25 items) | none | 1903 LMG Melee AA (a different moniker, 312541303) | none / 2436 | none / 300 | 30 / 2 | STRONGLY INFERRED; no NPC template | not proposed |

The Asgard drone weapons (`WP-Asgard.WP_Drone_*`, 82 mentions) have no item row; the drone family 1216 Drone Ranged AA (effect 1381, -150F -15H, event set 15, cd 1.5) and 1209 Drone Melee AA (effect 1378, event set 300, cd 1.5) are NR-06 / B3 evidence, not weapon-class rows.

## Notes for NR-10 and NR-11

1. **Set layout.** The proposed sets 365-372 hold the ranged AA first and the melee AA second, as set 4 does (584, 710). The NID set 3 holds only the ranged 559, so adding 595 makes the NPC fall back to melee when the target is inside melee reach (`NPC_MELEE_RANGE`). Whether `ability_select` prefers the melee AA that close is unverified here: NR-11 should test it.
2. **AR and SMG share one set.** The seed binds 559 and 595 to both, so one set (366) covers both prefixes. 366 should not be created if NR-10 prefers to reuse set 3 and add 595 to it (which changes the NID Guard); the safer path is the new set.
3. **Two-ability sets and the weapon requirement.** Ability `item_monikers` (e.g. 559 needs `3175425141`) gate only players (`crates/cell-combat/src/cell/abilities/use_ability/weapon_requirement.rs:65`: NPC casts are never checked), so an NPC set needs no weapon item.
4. Effects 641, 5310 and 646 carry the damage script `RangedPhysicalDamage` (`effect_scripts.rs:35`) and deal their `-F/-H` through it. Effects 643, 644, 642, 1078, 1237, 1698 and 738 carry no script and deal the same `effect_desc` numbers through the NVP pipeline (`damage_apply/nvp_damage`), so a set built on them still hits. The damage numbers above come from `effect_desc`, not from a resolved formula.
5. **Reach**: ranged reach is on the item (20 pistol, 30 SMG, 40 rifle, 30 staff), not the ability. No NPC reads it; ranged range for NPCs is the ability gate. Rifle at 40 versus 30 is a player difference only.
6. **UNRESOLVED rows**: HMG (580, no `WP-` item and no melee), Ribbon device variant selection, and the HMG/AR/Shotgun NPC templates (none exist, so nothing depends on them).

## Cross-check against templates

| Component prefix | Templates | NULL-set | Ability sets in use |
|---|---|---|---|
| `WP-Human.WP_Pistol_` | 6 (15, 219, 1374, 1377, 1411, 1450) | 2 | set 1 on 4 |
| `WP-Human.WP_SMG_` | 56 | 29 | set 3 on 27 |
| `WP-Jaffa.WP_Staff_` | 30 | 11 | set 4 on 19 |
| `WP-Goauld.WP_Ribbon_` | 6 (210, 211, 1535, 1536, 1545, 1404) | 4 | set 5 on 2 |
| `WP-Human.WP_HandToHand_` | 4 | 4 | none |

The 31 NULL-set firearm templates (2 pistol plus 29 SMG) are exactly the D-NC13 whitelist survivors, so batch B1 needs only sets 365 and 366. The seeds hold 568 template rows, 507 of them with a NULL `ability_set_id`. A parse that reads one row per `INSERT` gives 566 and 505, because `entity_templates_tollana.sql:16` is a two-row `INSERT` (templates 420 and 421, both NULL-set, neither carries a `WP-` component, so the 31 whitelist survivors are unchanged). README R1 says 566 and 506; NR-01 reconciles them.
