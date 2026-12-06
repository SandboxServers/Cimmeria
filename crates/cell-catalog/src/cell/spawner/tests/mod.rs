//! Tests for the spawner's DB loaders, split by theme (issue #529). The
//! tests that also need `SpaceManager`, combat or the GM spawn handler stay
//! in `cimmeria-services` (`cell::spawner_tests`).
//!
//! - [`live_db_aggro_presentation`]: live-DB guards for the NM-S03c aggro cue rows (donor pair resolves, hostile humanoids only, forbidden templates, exact template set).
//! - [`live_db_ambient_chatter`]: live-DB guards for the ambient chatter seed
//!   (DA-09, the System Lords' summit): complete scenes, and every speaker
//!   tag one named, friendly NPC in the group's world.
//! - [`live_db_ammo_catalog`]: live-DB guards for the ammo campaign's
//!   foundation seed (AM-F): the `EAmmoType` ordinals against `pg_enum`,
//!   `ammo_item_types`, the Standard Pistol / SMG widening and the catalog
//!   loader.
//! - [`live_db_ammo_loot`]: live-DB guards for the ammo loot seed (AM-05):
//!   the debug crate's full bullet-special stacks and weapons, the Castle
//!   chest's Hollow Point, the NPC drop rows, one stack per row at most.
//! - [`live_db_loaders`]: live-DB sanity guards for the spawner loader queries
//!   themselves — column renames, type drift, JOIN breakage.
//! - [`live_db_content_loaders`]: the same, for the mission / objective /
//!   dialog-set / monologue loaders.
//! - [`live_db_dakara_bridge_mission`]: the Dakara bridge mission 63100's seed rows load into the accept and advance caches (DK-10fs).
//! - [`live_db_castle_seed`]: live-DB guards for Castle (World 8) *seed content*
//!   that loads fine and is nonetheless wrong — actors outside the box that is
//!   meant to contain them, missing display names, missing respawn timers.
//! - [`live_db_castle_hub`]: live-DB guards for the Castle return-hub
//!   quartermaster (CS-05a): spawn 13804 and template 415 in World 8, the
//!   sealed stock on list 1300, and the absent hub medic.
//! - [`live_db_castle_loot`]: live-DB guard for the Castle hostile loot tables 4-6:
//!   every hostile template rolls one, no row is guaranteed, only items that work
//!   today drop, and each table's empty-corpse rate stays in its band.
//! - [`live_db_castle_population`]: live-DB guards for the Castle population pass
//!   (templates 174-186, spawns 189-212 and 247-282): hostile aggro clear of the
//!   respawners, ring pad and mission actors, friendlies out of aggro range and
//!   named, the level 2-4 guard templates and the untouched level-1 ones.
//! - [`live_db_castle_side_defense_q3`]: live-DB guard that the seeded Castle
//!   `defense_q3` mission (10312) loads with its sealed step and four required
//!   objectives.
//! - [`live_db_castle_side_medical_q1`]: live-DB guard that the seeded Castle
//!   `medical_q1` mission (10300) loads with its sealed steps and objectives.
//! - [`live_db_castle_side_medical_q2`]: live-DB guards that the seeded Castle
//!   `medical_q2` mission (10301) loads with its sealed steps and objectives, and
//!   prisoner 417 is seeded at spawn 13806.
//! - [`live_db_castle_side_defense_q1`]: live-DB guard that the seeded Castle
//!   `defense_q1` mission (10310) loads with its sealed steps and objectives, and
//!   the sentry giver (spawn 13808, template 419) loads at its sealed transform.
//! - [`live_db_castle_side_return_q1`]: live-DB guard that the seeded Castle
//!   `return_q1` mission (10320) loads with its sealed step and objective.
//! - [`live_db_castle_side_return_q2`]: live-DB guard that the seeded Castle
//!   `return_q2` mission (10321) loads with its sealed steps and objectives.
//! - [`live_db_castle_side_repeatable_q1`]: live-DB guard that the seeded Castle
//!   `repeatable_q1` mission (10330) loads with its sealed steps, objectives and cap,
//!   and its hub giver (template 424, spawn 13809) at the sealed transform.
//! - [`live_db_castle_standoff`]: live-DB guards for the Castle standoff rows
//!   and templates 187-189 (NPC-vs-NPC, #1009): faction 3, a hostile in reach,
//!   and the templates they were cloned from left alone.
//! - [`live_db_debug_area_armory`]: live-DB guards for the Debug Area Armory
//!   (DR-04, templates 1610-1659, spawns 14110-14299): every vendor spawned,
//!   buy lists stocked and priced, tree weapons and equipment slots covered.
//! - [`live_db_debug_area_lineup`]: live-DB guards for the Debug Area Visual NPC
//!   lineup (DA-10, world 1300, templates 1410-1599, spawns 13870-14099):
//!   every character look has one passive display actor, so a template
//!   with a new look fails until it is placed in the lineup.
//! - [`live_db_debug_area_lineup_tint`]: the opt-in NPC tint (`send_tint`):
//!   every lineup actor sends its source template's colours, no other
//!   template opts in, and both loaders carry the wire `u32`s.
//! - [`live_db_debug_area_npcs`]: live-DB guards for Debug Area packet DA-03
//!   (world 1300, templates 1330-1369, spawns 13200-13599): every row in its
//!   zone, the stations' behaviour columns, and a passive gallery holding every
//!   hostile template once or naming why not.
//! - [`live_db_npc_seed_pins`]: live-DB pins for the addendum 5 § 12.2 seed
//!   facts (NM-E24): the drone, ribbon Goa'uld and Staff Jaffa templates, and
//!   ability 559's effect, as the seed holds them.
//! - [`live_db_debug_area_plaza`]: live-DB guards for the Debug Area
//!   services plaza and dummies range (DA-02, world 1300): placement, the
//!   stationary flag, `DebugArea_*` tags, the training-dummy templates, the
//!   plaza chains and the munitions vendor's list.
//! - [`live_db_vendor_arbitrage`]: live-DB guard that no buy list sells an
//!   item for less than any sell list pays for it (DA-02 review F1).
//! - [`live_db_starter_vendors`]: live-DB guard that every vendor and trainer
//!   spawned in a starter world names a non-empty list of real items and
//!   abilities.
//! - [`live_db_debug_hub`]: live-DB guards for the Castle_CellBlock
//!   stasis-room debug hub seed (templates 300-304, spawns 400-404): role
//!   columns, placement (the Gate Mail Clerk's spawn 490 included), the
//!   crate's harmless ability set, the vendor lists, loot table 3 and the hub
//!   dialogs.
//! - [`live_db_debug_hub_stationary`]: live-DB guard that every spawn in the
//!   stasis room is `is_stationary`, so none warns `spawn_off_mesh`.
//! - [`live_db_mail_clerk`]: live-DB guards for the debug hub's Gate Mail
//!   Clerk (social-systems SS-U3): template 390's role columns and dialog
//!   60104.
//! - [`live_db_crafting_hub`]: live-DB guards for the hub's crafting corner
//!   (stations 310-313, the supplies vendor 314, spawns 410-414, buy list
//!   310): the craft flags, placement and the supplies list.
//! - [`live_db_ability_ranges`]: live-DB guards that the loader converts the
//!   seeded UE3-unit ability ranges to metres (#919).
//! - [`live_db_ability_animation_links`]: live-DB guards that weapon-bound
//!   damage abilities carry the weapon family's event set, so their hits
//!   animate.
//! - [`live_db_pet_summons`]: live-DB guards for the pet seed (pets campaign
//!   PT-S): `pet_summons` rows name pet templates 350-359, pets are never in
//!   `spawnlist`, Summon Straegis carries its event set, and the Straegis pet
//!   template keeps its body, name and kit.
//! - [`live_db_pet_roster`]: live-DB guards for the rest of the Servant Lord
//!   roster (PT-11): Jaffa, Prime and Lo'taur summons resolve to unplaced pet
//!   templates 351-353 with their kits, looks and names.
//! - [`live_db_pet_trainer`]: live-DB guards for the debug hub's pet trainer
//!   (pets campaign PT-07): template 360, spawn 450 in the stasis room, and
//!   trainer list 350 offering the Goa'uld pet summons.
//! - [`live_db_debug_auctioneer`]: live-DB guards for the debug hub's Black
//!   Market auctioneer (BM-07): template 305 is an auctioneer and nothing
//!   else, the only `INT_AUCTION` template, and spawn 405 stands in the
//!   stasis room clear of every other NPC.
//! - [`live_db_deployables`]: live-DB guards for the deployables seed
//!   (Phase 0): the 1012 row, template 400 and the cooked numbers of 5065
//!   and 5066.
//! - [`live_db_debug_banker`]: live-DB guards for the debug hub's Banker
//!   (bank-vault BV-04): template 370 is a personal Banker and nothing else,
//!   and spawn 470 stands in the stasis room clear of every other NPC.
//! - [`live_db_debug_registrars`]: live-DB guards for the debug hub's
//!   organization registrars (ORG-05): templates 330 and 331 are Team and
//!   Command registrars and nothing else, the only ones, and spawns 430 and
//!   431 stand in the stasis room clear of every other NPC.
//! - [`live_db_spawnlist_sequence`]: live-DB guard that the `spawnlist` id
//!   sequence starts past every reserved campaign spawn block, so a row
//!   inserted without an id (`.savespawn`) never takes a reserved one.
//! - [`live_db_seed_sequences`]: the id sequences of the tables campaigns
//!   seed explicit id blocks into allocate past every seeded row.
//! - [`live_db_union_omega_services`]: live-DB guards for Union Omega's hub
//!   banker and registrars (UO-10).
//! - [`live_db_union_omega_asgard_programs`]: UO-39, the Asgard trainer and Programs vendors (63809, 63843-63846).
//! - [`live_db_union_omega_asgard_vendors`]: UO-40, the Asgard Armor and Crafting vendors (63847-63854).
//! - [`live_db_union_omega_consumables`]: UO-30, the consumables vendor (63828).
//! - [`live_db_union_omega_crafting`]: UO-29, the crafting vendors (63820-63827).
//! - [`live_db_union_omega_human_armor`]: UO-27, Human Armor (63816-63819).
//! - [`live_db_union_omega_human_weapons`]: UO-11, Human Weapons T1-T4 (63812-63815).
//! - [`live_db_union_omega_jaffa_armor`]: UO-28, Jaffa Armor (63835-63838).
//! - [`live_db_union_omega_jaffa_weapons`]: UO-12, Jaffa Weapons T1-T4 (63831-63834).
//! - [`live_db_union_omega_trainers`]: UO-31, the class trainers (63804-63808).
//! - [`live_db_union_omega_vendor_common`]: UO-25, the vendor checks all Omega buy lists share.
//! - [`npc_ability_animation`]: live-DB seed linter (NA43) that every NPC combat
//!   ability resolves one Ability_End sequence, that 559 resolves the SMG
//!   burst, and that an armed hostile fires its weapon's ranged attack.

mod live_db_ability_animation_links;
mod live_db_ability_ranges;
mod live_db_ability_sets;
mod live_db_aggro_presentation;
mod live_db_ambient_chatter;
mod live_db_ammo_catalog;
mod live_db_ammo_loot;
mod live_db_boot_control_spawn;
mod live_db_castle_hub;
mod live_db_castle_loot;
mod live_db_castle_population;
mod live_db_castle_seed;
mod live_db_castle_side_defense_q1;
mod live_db_castle_side_defense_q3;
mod live_db_castle_side_medical_q1;
mod live_db_castle_side_medical_q2;
mod live_db_castle_side_repeatable_q1;
mod live_db_castle_side_return_q1;
mod live_db_castle_side_return_q2;
mod live_db_castle_standoff;
mod live_db_content_loaders;
mod live_db_crafting_hub;
mod live_db_dakara_bridge_mission;
mod live_db_debug_area_armory;
mod live_db_debug_area_lineup;
mod live_db_debug_area_lineup_sets;
mod live_db_debug_area_lineup_tint;
mod live_db_debug_area_npcs;
mod live_db_debug_area_plaza;
mod live_db_debug_auctioneer;
mod live_db_debug_banker;
mod live_db_debug_hub;
mod live_db_debug_hub_stationary;
mod live_db_debug_org_bankers;
mod live_db_debug_registrars;
mod live_db_deployables;
mod live_db_encounter_ownership;
mod live_db_loaders;
mod live_db_mail_clerk;
mod live_db_npc_seed_pins;
mod live_db_pet_roster;
mod live_db_pet_summons;
mod live_db_pet_trainer;
mod live_db_seed_sequences;
mod live_db_spawnlist_sequence;
mod live_db_starter_vendors;
mod live_db_union_omega_asgard_programs;
mod live_db_union_omega_asgard_vendors;
mod live_db_union_omega_consumables;
mod live_db_union_omega_crafting;
mod live_db_union_omega_human_armor;
mod live_db_union_omega_human_weapons;
mod live_db_union_omega_jaffa_armor;
mod live_db_union_omega_jaffa_weapons;
mod live_db_union_omega_services;
mod live_db_union_omega_trainers;
mod live_db_union_omega_vendor_common;
mod live_db_vendor_arbitrage;
mod live_db_weapon_monikers;
mod live_db_weapon_ranges;
mod npc_ability_animation;
