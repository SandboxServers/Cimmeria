# NPC combat master: pet and dummy combat audit (NM-E06)

> Type: reference (audit). Packet: NM-E06, wave E1, campaign npc-combat-master. Last updated: 2026-12-01. Findings: NF-13, NF-14. Companions: [registry/roster-owners.md](../registry/roster-owners.md), [registry/ability-evidence.md](../registry/ability-evidence.md) (NM-E01), [registry/bindings-humanoid.md](../registry/bindings-humanoid.md) (NM-C04), [completion-matrix-world.md](../completion-matrix-world.md).

**Status of every row: TEST ONLY / NOT TESTED LIVE.** Docs only. This audit read seeds, docs and Rust sources. It drove no lab, no client, no x64dbg and no Ghidra. Live facts quoted below are earlier runs, cited where they come from.

## Scope

- The register gives NM-E06 five `audit` rows: 10, 350, 351, 352, 353 ([roster-owners.md](../registry/roster-owners.md) lines 88 and 211-214).
- Its 14 `preserve-passive` rows (66-68, 140, 141, the training dummies 1310-1313 and the lineup clones 1549-1553, in [roster-owners-excluded.md](../registry/roster-owners-excluded.md)) get their headings from NM-E19, not here.
- NM-E17 (branch `npc-combat-master/e17-npc-e17`, 7db2b6188, not yet on `origin/main`) records 0 `summoned-friendly` and 0 `test-only-passive` rows: its counts line reads `passive-current-unknown` 235, `incomplete-assignment` 6 (140, 141, 1310-1313), every other sub-disposition 0. The pets 350-353 carry `summoned-by` tags but are `audit` rows, so the sub-disposition rules do not reach them.
- The training dummies named in this packet's title are therefore all NM-E19's. The ability-evidence register already records that they get no AI turn and so use no ability ([ability-evidence.md](../registry/ability-evidence.md) § 4, CURRENT CIMMERIA IMPLEMENTATION).

## Format

Shared E1 audit format (gate specs 2, wave E1). One `### <tid> <name>` heading per template, the name copied from the register. Under it: **Fields** (body, weapon or component, ability set and abilities, event set, faction, each with an evidence class; unproved fields are `UNRESOLVED (<packet>)`), **Assignment**, **Preserve**, **Acceptance** (3-6 criteria `<tid>-<n>: <do> -> <see>`, contract C11). A `##` group paragraph holds what its templates share.

Evidence classes: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Status labels as in the campaign README. Every acceptance criterion below is Not tested by this packet.

## Escort companion

Col Marsh is not a pet at runtime. The seed loads template 10 as `class = 'being'` (SGWBeing, class id 0x01), and since NA42 a being never enters combat: `generate_threat` refuses it (`crates/cell-combat/src/cell/combat/threat/aggro.rs:208-225`, log `npc_ai.aggro` `being_refused`). CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (the NA24 colo run cited at the top of `crates/cell/src/cell/service/tests/npc_ai/being_follower.rs`, and the NA42 comment in that file and `docs/gameplay/npc-ai.md` line 532). The "(pet)" in the template name is the only sign the 2009 data modelled him as a companion (`castle-cellblock-rebuild/work-packets.md` line 134, STRONGLY INFERRED).

### 10 Col Marsh (pet)

- **Fields:** body `BS_HumanMale`, Marsh head `NPC_HM_Marsh_Head_BC`, ablative and ballistic armour, weapon component `WP-Human.WP_SMG_1A` (EARLIEST LEGACY DATA, `entity_templates.sql` line 37). Set 366: 559 Automatic Weapon Auto Attack, 595 Automatic Weapon Melee AA (STRONGLY INFERRED, NR-12, `ability-evidence.md` row 366). Event set NULL, level 30, faction 3, flags 24, move_speed 0.9 (EARLIEST LEGACY DATA except move_speed, CURRENT CIMMERIA IMPLEMENTATION from GC1b-0). SMG attack sequence UNRESOLVED (NM-D09; `bindings-humanoid.md` line 69).
- **Assignment:** STRONGLY INFERRED (NR-12 weapon-map: AR/SMG human to set 366). The set is inert today because a being never fights. Whether the 2009 Marsh ever fired is UNRESOLVED (NM-E07 decides whether he should).
- **Preserve:** escort follow (chain 1174, cleared by 1175, `npc_ai_follow`, pinned by `crates/cell/src/cell/service/tests/npc_ai/being_follower.rs`), his dialogs and the dialog-5019 chat barks (DU-07, chains 1176-1178), the letter turn-in route (`crates/base-methods/src/base/world_entry/methods/missions/letter_turn_in_route.rs`). Spawns 12:1, 68:1, 8:1 (`completion-matrix-world.md` row 10).
- **Acceptance:**
  - 10-1: shoot a following Marsh in Castle Cellblock with a player weapon -> server logs `being_refused`, Marsh stays in Follow, the player gets no `BSF_InCombat` from it.
  - 10-2: lead Marsh past hostiles that engage the player -> no ability 559 or 595 use from Marsh in the server log; he keeps following.
  - 10-3: read the loaded template 10 -> `class` being, set 366, event set NULL, unchanged unless NM-E07 records a decision.
  - 10-4: trigger the DU-07 bark route -> the lines reach chat as "Col. Marsh", no dialog window.

## Summoned pets: shared facts

Templates 350-353 are the pets campaign's summons ([docs/analysis/pets/README.md](../../pets/README.md)): `class = 'pet'`, flags 1024 (ENTITYFLAG_Pet), event set 570, level 1 placeholder overwritten by the owner's level at summon (D-PT02), faction 1 in the seed with the owner's faction applied at summon (D-PT06), no loot, no respawn, never in `spawnlist`, move_speed 0.9, `use_cover` false (seed comments at `entity_templates.sql` lines 1207-1257). CURRENT CIMMERIA IMPLEMENTATION. Each name_id is the pet's own `DN_Pet_*_Tier_1` moniker (350 uses 27377 because 28894 has empty text). The client carries no table that assigns abilities to these templates (`ability-evidence.md` headline finding), so every set here is RECONSTRUCTED.

Live state (2026-10-13 colo lab pass, [docs/guides/unified-uat.md](../../../guides/unified-uat.md) pets status): summon, warmup, follow, defend and relog pass on the server; the pet bar never opens (K34, so stance buttons are untested; K36 says buttons 1-3 give Defensive, Aggressive, Aggressive). Current Cimmeria runtime observed. The pets' look still needs a person (hub-pass sign-off sheet). Guards: `crates/cell-catalog/src/cell/spawner/tests/live_db_pet_roster.rs`, `live_db_pet_summons.rs`.

### 350 Summoned Straegis Fighter

- **Fields:** body `MOB_StraegisFighter.BS_MOB_StraegisFighter`, component `MOB_StraegisFighter00_00`, skin tint -52773120, all copied from 78 (CURRENT CIMMERIA IMPLEMENTATION). No weapon. Set 350: 221 Energy Shock, 1156 Straegis: Disengage (RECONSTRUCTED, pets campaign; 1240 and 2847 left out, reasons in `ability_set_abilities.sql`, `ability-evidence.md` § sets 350-353). Summoned by 2826 Summon Straegis.
- **Presentation:** `Generic` AnimSet; hit `sHit`/`sHitC` with no `sHitS`, which one plays UNRESOLVED (NM-C05, NM-D07); death `sDeath1` via `Death_MOB_StraegisFighter` is server-row-possible (`bindings-humanoid.md` lines 61-63, ORIGINAL CLIENT VERIFIED names). Whether NM-D07's attack row for 78 also serves the pet clone is UNRESOLVED (NM-D07).
- **Assignment:** RECONSTRUCTED (pets campaign, D-PT13).
- **Known limitation:** loses every 1v1 to a level-1 Rat, wasting casts on an inert Disengage (K35, issue #1681; Current Cimmeria runtime observed 2026-10-13).
- **Preserve:** follow, stances, owner-death despawn (D-PT08), owner gets kill XP (D-PT02).
- **Acceptance:**
  - 350-1: cast 2826 as a Goa'uld Servant Lord -> after the 6 s warmup a Straegis Fighter appears beside the owner and follows.
  - 350-2: let a hostile hit the owner -> the pet casts 221 on it and the target takes damage; the attack plays the row NM-D07 settles.
  - 350-3: pet against a level-1 Rat -> today it loses (K35); after #1681 it kills the Rat and the owner gets the XP and kill credit.
  - 350-4: kill the pet -> `sDeath1` plays and the corpse is despawned about 10 s later (D-PT08).

## Jaffa pets

351 copies 160 Praxis Jaffa Guard and 352 copies 159 Praxis Jaffa Lieutenant (the torso piece adds the shoulder armour): `BS_JaffaMale` with `AR_J_Praxis` armour and **no `WP-*` component**, so the staff is mimed (seed comment, `entity_templates.sql` lines 1238-1245; CURRENT CIMMERIA IMPLEMENTATION). Both carry 584 Staff Auto Attack and 710 Staff Melee AA from 160's set 4, plus one pet-bar ability (RECONSTRUCTED, PT-11). The pet-bar ability has no damage values and no effect script, so ordering it gives "Your pet can't use that ability yet." (K12; pets README § Campaign outcome). Of the staff pair, 584 (ranged, effect 646, HealthDamage 25) and 710 (melee, effect 736, RECONSTRUCTED 10 Health + 100 Focus) deal damage; 1652 and 1654 deal nothing. Staff attack rows are server-row-possible only if the stance routes to `StaffMelee`, which is UNRESOLVED (`bindings-humanoid.md` lines 64-67; `goauld-and-unas-combat-evidence.md` open question 1); the 584 `StaffRanged` sequence and the bolt are NM-D10's. Whether a staff bolt can show at all on a template with no staff component is UNRESOLVED (NM-D10).

### 351 Jaffa Soldier

- **Fields:** body and armour as the group, torso `AR_JM_PT1_PT100`. Set 351: 584, 710, 1652 Jaffa: Double Blast (1652 range 30 m, `live_db_ability_ranges.rs` line 15; event set 3 in the `abilities.sql` row, noted in the `npc_ability_animation.rs` allowlist comment, RECONSTRUCTED). Summoned by 1643 Summon Jaffa.
- **Assignment:** RECONSTRUCTED (PT-11, `ability_sets.sql` comment for sets 351-353).
- **Preserve:** as 350.
- **Acceptance:**
  - 351-1: cast 1643 -> a Praxis-armoured Jaffa with no staff mesh appears and follows.
  - 351-2: owner attacked -> the pet uses 584 and the target takes damage; the animation is whatever NM-D10 settles for 584.
  - 351-3: order 1652 from the pet bar or `.pet` -> refused with "Your pet can't use that ability yet." (K12) until 1652 gets an effect.
  - 351-4: pet against a level-1 Rat -> it kills it and the owner gets the XP (the K35 workaround).

### 352 Jaffa Prime

- **Fields:** as 351 except torso `AR_JM_PT1_PT100PT101PC100PS100` and set 352: 584, 710, 1654 Prime: Focus Degeneration (effect 4086 unscripted, allow-listed in `npc_ability_animation.rs`). Summoned by 1645 Summon Prime.
- **Assignment:** RECONSTRUCTED (PT-11).
- **Preserve:** as 350.
- **Acceptance:**
  - 352-1: cast 1645 -> the Jaffa appears with the shoulder armour that tells it from 351.
  - 352-2: owner attacked -> the pet uses 584 and the target takes damage.
  - 352-3: order 1654 -> refused with feedback (K12) until 1654 gets an effect.

## Lo'Taur pet

### 353 Lo'Taur Servant

- **Fields:** body `BS_GoauldMale` (face, hands, legs, torso and skin tint -1772406528 of 211 Ashrak Assassin) with the `AR_G_Underlings` servant dress and slave headwrap; composed by PT-11, every piece has a `body_components` row, the composite has never been rendered (seed comment, lines 1247-1257; CURRENT CIMMERIA IMPLEMENTATION, look Not tested). No weapon. Set 353: 1653 and 3326-3329, all named "Lo'taur: Heal Health" in the seed (RECONSTRUCTED, PT-11). Summoned by 1644.
- **Presentation:** attack row UNRESOLVED (NM-D16; `bindings-humanoid.md` line 68). It has nothing to present today.
- **Assignment:** RECONSTRUCTED (PT-11).
- **Known limitation:** never attacks or heals (K12). Pet abilities always aim at an enemy, so the heals need an ally-target branch in the pet AI; the whole kit is refused on order and skipped by the AI, so it holds fire (pets README lines 50-51). Effects 4065 and 4924-4930 have no script or damage values (`ability_set_abilities.sql` comment; the `npc_ability_animation.rs` allowlist names 4065, 4924 and 4927/4928).
- **Preserve:** follow and owner-death despawn, as 350.
- **Acceptance:**
  - 353-1: cast 1644 -> a Goa'uld male in servant dress appears and follows; a person signs off the look.
  - 353-2: owner attacked -> the pet does not engage and casts nothing (K12).
  - 353-3: order 1653 -> refused with "Your pet can't use that ability yet."
  - 353-4: once an ally-target branch lands (out of this campaign) -> 1653 heals the owner by the seeded amount.

## Open items

| Item | Class | Who settles it |
|---|---|---|
| Whether Col Marsh (10) should fight, given set 366 and the "(pet)" name; the `aggro.rs:209-210` comment says no being has a set to fight back with, which 10 contradicts | UNRESOLVED | NM-E07 |
| Col Marsh SMG attack sequence | UNRESOLVED | NM-D09 |
| Straegis pet hit sequence and whether 78's attack row covers 350 | UNRESOLVED | NM-C05, NM-D07 |
| Jaffa pet staff stance routing and a bolt on a template with no staff component | UNRESOLVED | NM-D10 |
| Lo'Taur attack/cast presentation | UNRESOLVED | NM-D16 |
| `bindings-humanoid.md` lines 70-72 (pistol) say "Trace in NM-E06"; no NM-E06 template wears a pistol, so this audit has nothing to trace | Not tested | NM-C04 owner or NM-D09 |
