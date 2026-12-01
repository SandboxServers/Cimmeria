# NPC combat master: Goa'uld and lords combat audit (NM-E04)

Packet NM-E04, wave E1, findings NF-13 and NF-14. Docs only: no code, seed, register or client file changed.

**TEST ONLY / NOT TESTED LIVE.** This audit reads the seeds, the campaign registries and the `re/` findings. It drove no lab, no client, no x64dbg and ran no Ghidra pass. Every acceptance criterion below is a criterion to run, not a result.

## Scope

- Hand-audited here: the three `audit` rows the register (`registry/roster-owners.md` lines 196, 197, 239) gives NM-E04: **210, 211, 1404**.
- Not here: the lineup clones 1535, 1536, 1545 (`audit`, sources 210, 211, 1404) and the 37 `preserve-passive` rows the register gives NM-E04 (`registry/roster-owners-excluded.md`; for example 45 Morrigan at line 39 and 1542 at line 226). They get generated headings from NM-E19 in `goauld-lineup.md` and `goauld-passive-1.md`.
- Template 1397 (NM-D11, the killable Ashrak test variant, D-NM14) has no register row on this base (`origin/main` a33d62060), so it has no heading here. When NM-D11 merges, its `test-variant-of 211` row gets its pointer heading from NM-E19 rule (c); everything below for 211 applies to it except `level`.

## Audit format

Copied from the gate spec (gate-specs-2, wave E1):

- One heading per template, `### <tid> <name>`, the register's name cell verbatim.
- **Fields:** body set, weapon or component, ability set and abilities, event set, faction, each with an evidence class. A field that cannot be proved is `UNRESOLVED (<packet that would resolve it>)`.
- **Assignment:** ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, or RECONSTRUCTED with its source (NM-E01 `registry/ability-evidence.md`). A missing assignment is a proposal for NM-E07; no seed is written here.
- **Preserve:** passive and noncombat behaviour to keep, or `none`.
- **Acceptance:** 3-6 criteria, each `<tid>-<n>: <what to do> -> <what you see>` (contract C11).

Evidence classes: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Status labels: Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved.

## Ribbon-armed Goa'uld on ability set 4

Shared by 210, 211 and 1404. Each line cites its source; nothing is re-derived here.

- **Weapon component:** `WP-Goauld.WP_Ribbon_Elec_1A` in `components`; `weapon_item_id` NULL on all three. The component is `WP-Goauld.upk` export 5 and declares `Weapon = 7`, the `RibbonDevice` stance byte (ORIGINAL CLIENT VERIFIED, [re/ashrak-weapon.md](../re/ashrak-weapon.md) step 2; Original asset verified). Its placement on these templates is a Cimmeria choice (RECONSTRUCTED; Reconstructed). `weapon_item_id` has no runtime reader, and the level-43 candidate item 4476 "Surge Ribbon Device" is STRONGLY INFERRED only (same file, step 1; Strongly inferred).
- **Ability set 4:** 584 "Staff Auto Attack" (ranged, cooldown 3, event set 3, effect 646) and 710 "Staff Melee AA" (melee, cooldown 2, event set 300, effect 736). The names and fields are the client's cooked ability rows (ORIGINAL CLIENT VERIFIED, `ashrak-weapon.md` step 4; Original asset verified). The Electricity ribbon items bind exactly this pair (ORIGINAL CLIENT VERIFIED, step 1).
- **Assignment:** RECONSTRUCTED for all three. A ribbon device gets the staff pair under D-NR7 (NR-32a for 1404, NR-32b for 210 and 211); the client-side non-Electricity ribbon pair 711/712 (set 5) stays seeded and unused ([registry/ability-evidence.md](../registry/ability-evidence.md) § set 4 and set 5; Reconstructed). No template-to-set table exists in the client (same file, headline finding).
- **Template event set:** 570 on all three (CURRENT CIMMERIA IMPLEMENTATION, seed; [completion-matrix-world.md](../completion-matrix-world.md) lines 131-132, [completion-matrix-debug-area.md](../completion-matrix-debug-area.md) line 103; Not tested). No `npc_ability_presentation` row exists for any of them (Pres `-` in the same rows).
- **Ranged presentation:** event set 3 plays `KIS-SA_Sing_Source`, which reads the `Weapon` slot and gets the `singBeam` entry `GA-Sing_Ribbon_Elec_1A` (`KD_WP-Goauld` export 288): a beam from socket `Muzzle` with `ribbon_elec_1a/atk/sing` (ORIGINAL CLIENT VERIFIED, `ashrak-weapon.md` step 2; [re/sound-inventory.md](../re/sound-inventory.md) line 74; Original asset verified). The event-set-to-template link is STRONGLY INFERRED (Tier 2, `ability-animation-links.md`).
- **Melee presentation:** event set 300 plays `KIS-SA_Melee_Source`, which reads `Melee1` = `GA-Ribbon_Melee_01`: `sMAttack1` and `melee_punch/atk/hit` (ORIGINAL CLIENT VERIFIED, `ashrak-weapon.md` step 2). The `melee_punch` sound project is not registered (Known limitation, `sound-inventory.md` M4).
- **Stance:** whether the component's `Weapon = 7` reaches `pawn+0x3d2` is UNRESOLVED (NM-V lab probe; `ashrak-weapon.md` step 2, U9). Male `GM_Animation.RibbonDevice` holds `sMAttack1`, `sMAttack2` and the aim grid; female `GF_Animation.RibbonDevice` holds the aim grid only, no `sMAttack*` ([registry/bindings-humanoid.md](../registry/bindings-humanoid.md) lines 25, 56; ORIGINAL CLIENT VERIFIED; Original asset verified).
- **Combat log:** the word "Staff" in the log is the shipped ability name of 584/710, read client-side by `getAbilityInfo`; a non-"Staff" name for this pair is `absent-verified` in this client build. 584 and 710 are not renamed (ORIGINAL CLIENT VERIFIED, `ashrak-weapon.md` step 4; Original behavior verified, static read).
- **Collision:** script default radius 34 UU and height 78 UU; the effective radius is UNRESOLVED (NM-B09) ([re/collision-radii.md](../re/collision-radii.md) lines 147, 182, 183).

### 210 Haughty Goa'uld

- **Fields:** body `BS_GoauldMale` with `AR_G_Praxis` parts PH100, PB100, PL101, PT101, PT106 and base boots, hands and torso; components cloned from template 46 Lethander (RECONSTRUCTED, `entity_templates.sql` H11 comment; Reconstructed). Ribbon component and set 4 as above. Faction 1, level 50 (INFERRED in the seed: Harset house convention), name_id 8461 `DN_MsMb_Harset_Market_HaughtyGoauld_OPC`, respawn 300 (CURRENT CIMMERIA IMPLEMENTATION; Not tested). No spawn row in any world (`completion-matrix-world.md` line 131).
- **Assignment:** RECONSTRUCTED, moved from set 5 to set 4 by NR-32b under D-NR7 (`ability-evidence.md` § set 4).
- **Preserve:** the Market talk objective of mission 1374 Security Holes, step 4089 "talk Haughty Goa'uld 4719" (`docs/analysis/harset-rebuild/audit.md` line 114), and faction 1: a faction-1 NPC never attacks a player and cannot be damaged by one (`entity_templates.sql` comment above template 221; `docs/analysis/npc-combat-v2/batch-spec.md` S8). Its set-4 attack only matters for a hostile clone; the male ribbon attack binding is server-row-possible (`bindings-humanoid.md` line 57).
- 210-1: `.spawn 210` at a clear test spot and target it -> nameplate "Haughty Goa'uld", friendly; male Goa'uld in Praxis armour with the ribbon device; idles, no T-pose.
- 210-2: stand 5 m from it for 30 s -> it never starts combat.
- 210-3: attack it with a player weapon -> no damage lands and it does not fight back (faction 1).
- 210-4: run `goauld_harset_rows_carry_set_4` (`roster/goauld.rs`) -> it passes: 210 carries set 4.

### 211 Ashrak Assassin

- **Fields:** body `BS_GoauldMale` with base boots, hair 03, hands, head, legs, torso and no armour; components cloned from template 158, "no Ashrak art assignment survives" (RECONSTRUCTED, `entity_templates.sql` H43 comment; Reconstructed). Ribbon component and set 4 as above. Faction 10, level 43 from the moniker band 42-45 of name_id 7751 `DN_Mb_Harset_Ashrak_Pvt_42-45_Fac` (RECONSTRUCTED; Reconstructed). Debug-area spawn 14362 at (46, 5.19, -810), world 1300, respawn 20 s (`spawnlist_debug_area_roster.sql` line 24); mission 1240 step 4688 kill target (seed comment). Armour and mask tier: UNRESOLVED (NM-D15 gate, OD-2; [re/ashrak.md](../re/ashrak.md) D15-F1, `ashrak-weapon.md` step 5). Blade melee: the `WP_AshrakBlade_*` components exist (ORIGINAL CLIENT VERIFIED), the ability mapping is UNRESOLVED (NM-D15, D15-F5). Death presentation: UNRESOLVED (NM-D15; `bindings-humanoid.md` line 55). Pain and death audio: none in the client (ORIGINAL CLIENT VERIFIED; Known limitation, `sound-inventory.md` M2).
- **Assignment:** RECONSTRUCTED, set 5 to set 4 by NR-32b under D-NR7; NM-D15 keeps it (D15-F2). Proven server-side only: `live_db_ashrak_fights_with_set_4` (`roster/goauld.rs`) shows 211 at 8 m knows exactly 584 and 710 (CURRENT CIMMERIA IMPLEMENTATION; TEST ONLY / NOT TESTED LIVE).
- **Live state:** PR #2100 UAT, spawn 14362: P9 F11 NT0 ([completion-matrix.md](../completion-matrix.md) line 67). The tester saw a naked body holding out its hand, no effects, no melee, "staff" in the log, a T-pose on hit and too much health to kill ([evidence/uat-row-map-1.md](../evidence/uat-row-map-1.md) line 186; Current Cimmeria runtime observed). The T-pose's leading cause is a missing `sHitS` in the in-combat stance union (STRONGLY INFERRED, `ashrak-weapon.md` step 3); the missing beam is UNRESOLVED (NM-V lab probe of the Sing chain). Fixes: NM-D15 (D15-F1..F7); the killable copy: NM-D11 (1397).
- **Preserve:** none (a hostile kill target with no dialog, vendor or patrol).
- 211-1: walk toward spawn 14362 until it aggroes -> it turns to you and attacks; the server log shows 584 at range and 710 in melee, never 592.
- 211-2: watch its ranged attack -> a beam from the device's `Muzzle` socket and the `ribbon_elec_1a` sing sound (Known limitation today: no effect, NF-20; NM-D15 D15-F7).
- 211-3: hit it once with a single-shot weapon and once with a burst weapon -> a hit flinch each time, no T-pose (Known limitation today; NM-D15 D15-F4).
- 211-4: let it hit you and read the combat log -> "Ashrak Assassin" as the source and the shipped ability name ("Staff Auto Attack" or "Staff Melee AA"); the "Staff" word is expected (D15-F3 renames nothing).
- 211-5: look at it at 5 m -> it wears the armour tier NM-D15 applies, or today's base body labelled UNRESOLVED if OD-2 option (a) is taken.
- 211-6: kill test variant 1397 after NM-D11 -> it dies with a death presentation and respawns at its spot; 211 itself stays unchanged.

### 1404 Debug Area - Morrigan

- **Fields:** body `BS_GoauldFemale` with base hands, legs and torso, war paint `BS_GF_FacePaint_04`, Anat's boots, pauldron and breastplate (`NPC_GF_Anat_*_BC`), her own head `NPC_GF_Morri_Head_BC` and the ribbon component (NEW CONTENT, DA-09: exports checked with `query-index scan`, the seed header says the costumes were seen in the client at the DA-09 lab check, which this audit did not re-observe, and the matrix row is NOT TESTED (NM-G04); CURRENT CIMMERIA IMPLEMENTATION, `entity_templates_debug_area_lords.sql` header; Not tested). Set 4 as above. Faction 1, level 50, name_id 7521 and skin tint of the shipped Morrigan template 45, speaker 970 (CURRENT CIMMERIA IMPLEMENTATION; Not tested). Spawn 13855 `DebugArea_Lords_Morrigan` at (278.1, -941.75) in the System Lords' summit ([docs/content/debug-area.md](../../../content/debug-area.md) line 1550). Female ribbon melee: no `sMAttack*` in `GF_Animation.RibbonDevice`, so a melee swing would need a client patch (`bindings-humanoid.md` line 56, `client-patch` candidate; Known limitation).
- **Assignment:** RECONSTRUCTED, set 4 by NR-32a under D-NR7. Because she is faction 1 the fight is proven only through a faction-10 probe clone of template 4 (`live_db_morrigan_probe_fights_with_set_4`, sentinel `0x7000_0348`; `npc-combat-v2/evidence-registry.md` § B6; TEST ONLY / NOT TESTED LIVE).
- **Preserve:** she stands in the lords' circle, cannot be attacked and joins the summit's say-chat (ambient chatter group 1, `db/resources/Dialogs/Seed/ambient_chatter_lords.sql`; `debug-area.md` § System Lords' summit). The set-4 arming must not make her fight.
- 1404-1: `.gotolocation DebugArea 282 7.2 -953` -> Morrigan stands in the circle in Anat's breastplate, pauldron and boots, war paint, her own head and the ribbon device; not floating, sunk or a purple cube (`debug-area.md` line 1585).
- 1404-2: stand 5 m from her for 30 s -> she never starts combat, and the lords' say chat appears.
- 1404-3: attack her with a player weapon -> no damage lands and she does not fight back (faction 1).
- 1404-4: run `goauld_lord_carries_set_4` and `live_db_morrigan_probe_fights_with_set_4` (`roster/goauld.rs`) -> both pass: she carries set 4 and the probe fights with 584/710, never 592.

## Proposals and open items

- No missing assignment: all three carry set 4, so nothing goes to NM-E07.
- 211 open fields (armour tier, blade mapping, death presentation, missing beam, T-pose cause) are NM-D15's and the NM-V lab probes'; nothing here changes their gates.
- 1404 and 210 are faction 1 by design. A fighting Morrigan or Haughty Goa'uld would be a new hostile template, not a change to these rows (batch-spec S8: changing a faction is out of scope).
