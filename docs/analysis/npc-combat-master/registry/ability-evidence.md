# NPC combat master: ability evidence registry (NM-E01)

Packet NM-E01, campaign npc-combat-master, deliverables 17.1 (inventory recount) and 17.4 (where each ability on a combat template comes from). Docs only: no code or seed changed.

**Status of every row: TEST ONLY / NOT TESTED LIVE.** This packet read seeds and docs. It drove no lab, no client and no x64dbg, and ran no Ghidra pass. Runtime tests cited below are the earlier packets' own tests; they prove what the server sends, not what the client shows.

## Method

- Templates: a parse of every `INSERT INTO entity_templates` in `db/resources/Entities/Seed/entity_templates*.sql`, reading multi-row `VALUES` lists (so `entity_templates_tollana.sql` gives both 420 and 421). Comment lines are stripped first. No `UPDATE entity_templates` statement exists anywhere under `db/`, so the INSERT value is the loaded value.
- Sets: `db/resources/Abilities/Seed/ability_set_abilities.sql`, `ability_sets_npc_v2.sql`, `ability_sets_npc_v2_straegis.sql`, `ability_sets_straegis_titan.sql`, `ability_sets_horden.sql`, with set descriptions from `ability_sets.sql`.
- Abilities: `db/resources/Abilities/Seed/abilities.sql`, plus `abilities_straegis_titan.sql` (3500-3503) and `abilities_npc_v2_beacon.sql` (3510).
- Matrix: the tid column of `completion-matrix-world.md` and `completion-matrix-debug-area.md` in this campaign.
- Prior evidence reused, not re-derived: `docs/analysis/npc-combat-v2/evidence-registry.md` (NR-02 and later), `docs/analysis/npc-combat-v2/weapon-map.md` (NR-04), the Harset H09 and H11 seed comments (`ability_set_abilities.sql` header; `docs/analysis/harset-rebuild/worknotes/H09.md`, `H11.md`), and the NC-13 and PT-11 comments in `ability_sets.sql`.

### Evidence classes

As in the campaign README and the V2 registry (`npc-combat-v2/evidence-registry.md` § Classes):

| Class | Meaning here |
|---|---|
| ORIGINAL CLIENT VERIFIED | Read from the cooked client or SGW.exe, with the export or address cited |
| EARLIEST LEGACY DATA | The `db/resources` seeds as extracted (Project Giza's approximation), not checked against the client |
| CURRENT CIMMERIA IMPLEMENTATION | What the Rust server does today, cited by file and line |
| STRONGLY INFERRED | Indirect client evidence, such as a weapon component that matches a player weapon binding |
| RECONSTRUCTED | A Cimmeria judgement call, with the decision id that made it |
| UNRESOLVED | Unknown; listed in § Open items |

### The headline finding

**No ability-set assignment on any combat template is ORIGINAL CLIENT VERIFIED.** The client receives abilities by id when the server uses them; it carries no table that says which NPC template owns which ability. Every assignment below is therefore EARLIEST LEGACY DATA (the set came in the Giza dump), STRONGLY INFERRED (a weapon component or body points at it) or RECONSTRUCTED (Cimmeria chose it). The ability rows themselves (name, range, cooldown, event set, effect) are EARLIEST LEGACY DATA except where a campaign seeded them; client facts that exist sit on the presentation side (AnimSets, sequences), not on the assignment.

## 1. Inventory recount (deliverable 17.1)

### Totals

| Count | Value |
|---|---|
| Template rows in all `entity_templates*.sql` | 570 |
| By class | 477 mob, 79 being, 10 spawnable, 4 pet |
| With an `ability_set_id` | 223 (221 after NM-D27a) |
| With no `ability_set_id` | 347 (349 after NM-D27a: templates 77 and 1568 lost set 386) |
| `class = mob` OR `faction = 10` (the spec's wording) | 477 |
| `ability_set_id` set OR `faction = 10` | 242 |
| Matrix rows (world + debug area), parsed | 248 |

The spec's wording ("`cls` = mob or hostile faction 10") catches 477 templates, because most `mob` rows are friendly vendors, trainers and quest givers (faction 1). The completion matrix does not use that rule. It uses **"has an ability set, or is faction 10"**: all 242 templates that meet it are matrix rows, and no template that meets it is missing.

The matrix has six rows outside that rule, added by hand:

| Tid | Template | Class | Why it is in the matrix |
|---|---|---|---|
| 1 | DHD | spawnable | Object row (family Objects) |
| 400 | Deployable: Microwave Emitter | being | Deployable that deals damage |
| 1557 | Lineup LennyBaby | mob | Lineup creature, no set (pinned unset by `lenny_baby_row_stays_unset`, NR-24) |
| 1558 | Lineup Horden | mob | Lineup creature, no set |
| 1562 | Lineup Android | mob | Hold fire, gate A1 (D-NR9) |
| 1563 | Lineup DroneTank | mob | No set; NR-06 found no source for it |

**Count note.** The matrix text says 247 rows (241 mobs, 4 pets, 1 being, 1 spawnable). Its two tables hold 248 distinct tids by a parse of the first column. The difference is one row; it is listed in § Open items for the matrix owner, not fixed here.

### Combat templates per seed file (set or faction 10)

| Seed file | Templates |
|---|---|
| `entity_templates.sql` | 133 |
| `entity_templates_debug_area_lineup.sql` | 82 |
| `entity_templates_debug_area_combat.sql` | 8 |
| `entity_templates_debug_area_npcs.sql` | 6 |
| `entity_templates_debug_area_plaza.sql` | 4 |
| `entity_templates_dakara_e1.sql` | 3 |
| `entity_templates_debug_area_lords.sql` | 2 |
| `entity_templates_debug_area_reference.sql` | 2 |
| `entity_templates_debug_area_roster.sql` | 2 |
| **Total** | **242** |

### The unchecked files

The completion matrix's scope note names five seed files it had not checked. All five were parsed here. **None holds a template with an ability set or faction 10, so none adds a matrix row.**

| File | Templates | Class and faction | Verdict |
|---|---|---|---|
| `entity_templates_tollana.sql` | 420 Copplemann; 421 | 420 mob, faction 1, weapon item 21, no set; 421 being | Not combat. 420 carries a weapon but no set (see § 4) |
| `entity_templates_union_omega.sql` | 63800-63861 | all mob, faction 1, no set | Not combat. 63861 Free Jaffa Warrior stays NULL as Omega ambient (UO-14; `npc-combat-v2/worknotes/nr21-ambient-63861-ruling.md`) |
| `entity_templates_sgc_w1_union.sql` | 5800, 5802, 5803 | being | Not combat |
| `entity_templates_beta_e1.sql` | mobs 2300-2307; beings 2320-2335 | mobs faction 1, no set, no weapon | Not combat. 2307 Sick Nine Peaks Warrior (`BS_JaffaMale`) and being 2333 Disabled Malfunctioning Drone look like combat bodies but are inert by seed |
| `entity_templates_beta_e1_life.sql` | 2308 SGC Personnel, 2309 Jaffa Non Combatant | mob, faction 1, no set | Not combat |

No `spawnlist.aggression_override` row points at a template in these five files, so no spawn turns one hostile.

### Inventory diff

| Change | Templates |
|---|---|
| Added to the matrix | None |
| Removed from the matrix | None |
| Checked, not combat | tollana 420, 421; union_omega 63800-63861; sgc_w1_union 5800, 5802, 5803; beta_e1 2300-2307, 2320-2335; beta_e1_life 2308, 2309 |
| Matrix rows outside the set-or-faction-10 rule (kept) | 1, 400, 1557, 1558, 1562, 1563 |

## 2. Abilities used by combat templates

One row per ability that any set in use holds. Range 0 means the AI uses its default reach (`NPC_ATTACK_RANGE` for ranged, `NPC_MELEE_RANGE` for melee; `crates/cell-combat/src/cell/combat/threat/aggro.rs`). Cooldown in seconds.

| Id | Name | Ranged | Max range | Cooldown | Event set | Effect | Seed | Row class |
|---|---|---|---|---|---|---|---|---|
| 221 | Energy Shock | yes | 0 | 2 | 802 | 264 | `abilities.sql` | EARLIEST LEGACY DATA |
| 559 | Automatic Weapon Auto Attack | yes | 0 | 1.5 | 15 | 5310 | `abilities.sql` | EARLIEST LEGACY DATA; effect 5310 RECONSTRUCTED (V1 NC-25) |
| 579 | Pistol Auto Attack | yes | 0 | 1.5 | 3 | 641 | `abilities.sql` | EARLIEST LEGACY DATA |
| 584 | Staff Auto Attack | yes | 0 | 3 | 3 | 646 | `abilities.sql` | EARLIEST LEGACY DATA |
| 595 | Automatic Weapon Melee AA | no | 0 | 2 | 300 | 657 | `abilities.sql` | EARLIEST LEGACY DATA |
| 710 | Staff Melee AA | no | 0 | 2 | 300 | 736 | `abilities.sql` | EARLIEST LEGACY DATA; damage payload RECONSTRUCTED (V1 NC-12) |
| 711 | Ribbon Device Melee AA | no | 0 | 2 | 300 | 737 | `abilities.sql` | EARLIEST LEGACY DATA |
| 712 | Ribbon Device Auto Attack | yes | 0 | 2.5 | 300 | 738 | `abilities.sql` | EARLIEST LEGACY DATA |
| 733 | Fists Melee AA | no | 0 | 2 | 300 | 774 | `abilities.sql` | EARLIEST LEGACY DATA |
| 983 | Bite | no | 0 | 3 | 300 | 1092 | `abilities.sql` | EARLIEST LEGACY DATA; effect 1092 seeded by V1.1 NX-17 (RECONSTRUCTED) |
| 1156 | Straegis: Disengage | yes | 0 | 15 | 1499 | 1322 | `abilities.sql` | EARLIEST LEGACY DATA; effect deals no damage |
| 1186 | Drone Strike | no | 0 | 1.5 | 300 | 1350 | `abilities.sql` | EARLIEST LEGACY DATA; damage NVPs STRONGLY INFERRED (NR-11/NR-13) |
| 1209 | Drone Melee AA | no | 0 | 1.5 | 300 | 1378 | `abilities.sql` | as 1186 |
| 1216 | Drone Ranged AA | yes | 0 | 1.5 | 15 | 1381 | `abilities.sql` | as 1186 |
| 1433 | Mob Strike | no | 0 | 2 | 300 | 1717 | `abilities.sql` | EARLIEST LEGACY DATA |
| 1652 | Jaffa: Double Blast | yes | 3000 | 4 | 3 | 2015 | `abilities.sql` | EARLIEST LEGACY DATA; effect 2015 has no damage |
| 1653 | Lo'taur: Heal Health | yes | 800 | 4 | none | 4065 | `abilities.sql` | EARLIEST LEGACY DATA; no event set, does nothing visible |
| 1654 | Prime: Focus Degeneration | yes | 0 | 4 | none | 4086 | `abilities.sql` | EARLIEST LEGACY DATA; no event set |
| 3326 | Lo'taur: Heal Health (focus heal) | yes | 1600 | 4 | none | 4924 | `abilities.sql` | EARLIEST LEGACY DATA; no event set |
| 3327 | Lo'taur: Heal Health (focus regen buff) | yes | 1600 | 25 | none | 4926, 4925 | `abilities.sql` | EARLIEST LEGACY DATA; no event set |
| 3328 | Lo'taur: Heal Health (defense buff) | yes | 1600 | 25 | none | 4928, 4927 | `abilities.sql` | EARLIEST LEGACY DATA; no event set |
| 3329 | Lo'taur: Heal Health (defense debuff) | yes | 3000 | 25 | none | 4930, 4929 | `abilities.sql` | EARLIEST LEGACY DATA; no event set |
| 3500 | Titan Melee | no | 0 | 3 | 1550 | 9170 | `abilities_straegis_titan.sql` | RECONSTRUCTED (V1.1 NX-11) |
| 3501 | Titan Ranged Attack | yes | 3000 | 4 | 1551 | 9171 | `abilities_straegis_titan.sql` | RECONSTRUCTED (NX-11) |
| 3502 | Create Tasker | yes | 3000 | 20 | 1552 | 9172 | `abilities_straegis_titan.sql` | RECONSTRUCTED (NX-11) |
| 3503 | Detonate Tasker | yes | 3000 | 8 | 1553 | 9173 | `abilities_straegis_titan.sql` | RECONSTRUCTED (NX-11) |
| 3510 | Straegis Beacon Pulse | yes | 0 | 3 | 1509 | 9180 | `abilities_npc_v2_beacon.sql` | RECONSTRUCTED (NR-37, D-NR8); event set 1509 STRONGLY INFERRED |

Notes on the rows:

- The four 3326-3329 rows share one seeded name; the bracketed purpose comes from each row's description in the seed.
- 3500-3503 and 3510 are Cimmeria ids, not 2009 ids. The client has no name for them and shows `<Unknown Ability>` (V1.1 D-NX4, `docs/analysis/npc-combat-v1-1/README.md`). That client behaviour is cited from the V1.1 ledger, not re-checked here.
- The H11 rule (`ability_set_abilities.sql` header) is that an ability only plays a client sequence if it has a non-NULL `event_set_id`. 1653, 1654 and 3326-3329 have none, so the Lo'taur and Prime pet casts are silent.
- 592 Pistol Shot (ranged, range 0, cooldown 0, event set 3, effect 654) is not in any set. § 4 covers it.

## 3. Ability sets in use (deliverable 17.4)

The AI picks the lowest-id ability that is off cooldown (`choose_npc_ability`; H09 comment in `ability_set_abilities.sql`). "Primary" below is that lowest id.

### Summary table

| Set | Abilities (primary first) | Templates | Assignment class | Status |
|---|---|---|---|---|
| 1 | 579 | 15, 219, 1374, 1377, 1411, 1450 | EARLIEST LEGACY DATA (set); lineup and debug rows CURRENT CIMMERIA IMPLEMENTATION | Not tested live |
| 2 | 221 | 4, 145, 1564 | set row EARLIEST LEGACY DATA; per-template assignment mixed, see below | Not tested live |
| 3 | 559 | 32 templates (below) | set row EARLIEST LEGACY DATA; per-template assignment mixed, see below | Not tested live |
| 4 | 584, 710 | 37 templates (below) | set row EARLIEST LEGACY DATA; per-template assignment STRONGLY INFERRED or RECONSTRUCTED (Harset H11, NC-22, NR-21, NR-32, DK-03) | Not tested live |
| 5 | 711, 712 | none | EARLIEST LEGACY DATA (pair binding) | Known limitation: seeded, unused |
| 6 | 1433 | 76, 1555 | RECONSTRUCTED (NC-13, D-NC5) | Not tested live |
| 350 | 221, 1156 | 350 | RECONSTRUCTED (pets campaign) | Not tested live |
| 351 | 584, 710, 1652 | 351 | RECONSTRUCTED (PT-11) | Not tested live |
| 352 | 584, 710, 1654 | 352 | RECONSTRUCTED (PT-11) | Not tested live |
| 353 | 1653, 3326, 3327, 3328, 3329 | 353 | RECONSTRUCTED (PT-11) | Not tested live |
| 360 | 3500, 3501, 3502, 3503 | 79, 1570 | RECONSTRUCTED (NX-13; D-NX3, D-NX5) | Not tested live |
| 361 | 983 | 72 | RECONSTRUCTED (NX-17; D-NX2) | Not tested live |
| 366 | 559, 595 | 14 templates (below) | STRONGLY INFERRED (NR-12, weapon-map) | Not tested live |
| 373 | 1216 | 69, 1396, 1565 | STRONGLY INFERRED (NR-13, D-NR6) | Not tested live |
| 374 | 1209, 1216 | 81, 1566 | STRONGLY INFERRED (NR-13) | Not tested live |
| 375 | 1186, 1216 | 70, 1569 | STRONGLY INFERRED (NR-13) | Not tested live |
| 380 | 983 | 74, 1554 | RECONSTRUCTED (NR-14) | Not tested live |
| 381 | 983 | 71, 1559 | RECONSTRUCTED (NR-22) | Not tested live |
| 382 | 1433 | 75, 1560 | RECONSTRUCTED (NR-23) | Not tested live |
| 383 | 1433 | 73, 1556 | RECONSTRUCTED (NR-24) | Not tested live |
| 384 | 1216, 1433 | 80, 1561 | RECONSTRUCTED (NR-25, D-NR10) | Not tested live |
| 385 | 221 | 78, 1567 | RECONSTRUCTED (NR-31) | Not tested live |
| 386 | 3510 | none since NM-D27a (was 77, 1568; D-NM40) | RECONSTRUCTED (NR-37, D-NR13) | Not tested live |
| 390 | 733 | 101 templates (below) | STRONGLY INFERRED (NR-33a, NR-33b, D-NR6) | Not tested live |

Every set listed by the spec has a row. No other set id is assigned to a template. Sets 365, 367-372, 376-379, 387-389 and 391-399 are reserved in `ability_sets_npc_v2.sql` comments and not seeded.

### Per-set evidence

**Set 1: 579 Pistol Auto Attack.**
- Set row and member from the original dump (`ability_set_abilities.sql`, rows above the H11 header): EARLIEST LEGACY DATA.
- Templates: 15 Cellblock Guard, 219 Storage Lo'taur (world, legacy); 1374 DebugArea Arena Yellow Faction, 1377 DebugArea Respawn Timer Target (debug area, Cimmeria rows); 1411 and 1450 lineup mirrors of 15 and 219 (NR-12 ruling, `npc-combat-v2/worknotes/NR-12-ruling.md`).
- Pairing: the templates carry `WP-Human.WP_Pistol_*`, and the player binding for that class is 579 (`weapon-map.md`, Pistol row): STRONGLY INFERRED that the legacy assignment matches the weapon.

**Set 2: 221 Energy Shock.**
- Set row from the original dump: EARLIEST LEGACY DATA.
- Templates: 4 Prisoner retrieval unit, 145 Prisoner retrieval unit - Castle, 1564 lineup mirror. 145 got set 2 from NA43 (`entity_templates.sql:7`): RECONSTRUCTED; 4 and the set row are EARLIEST LEGACY DATA.
- No client record ties Energy Shock to the retrieval unit; the assignment is only as good as the dump. UNRESOLVED beyond that.

**Set 3: 559 Automatic Weapon Auto Attack.**
- Set row from the original dump: EARLIEST LEGACY DATA. Described as `NID guard (SMG) ability set`.
- Templates (32): 24, 146, 148, 169, 170, 171, 181-186, 212-218, 220, 222, 223, 260, 1370, 1372, 1373, 1375, 1376, 1412, 1426, 1438, 1448. Lineup rows 1412, 1426, 1438, 1448 mirror sources 24, 146, 215, 170 (NR-12 ruling, D-NR4).
- Pairing with the `WP_SMG_` component: STRONGLY INFERRED (`weapon-map.md`, SMG row).
- Class by template: 146, 148, 169, 170, 171 got set 3 from NA43 (`entity_templates.sql:7`) and 181-186 clone 148 and 146: RECONSTRUCTED. 212-218, 220, 222, 223 are Harset-authored (templates 200-248): RECONSTRUCTED, weapon match STRONGLY INFERRED where `WP_SMG_1A` is present. 260 Sgt. Kaerlia: set 3 is a PROVISIONAL block-guard placeholder (FZ-19, D-FZ10), no SMG component, she never fights: RECONSTRUCTED, not weapon-matched.
- Effect 5310 is RECONSTRUCTED (V1 NC-25; `npc-combat-v2/evidence-registry.md` § B1).

**Set 4: 584 Staff Auto Attack, 710 Staff Melee AA.**
- Members chosen by Harset H11 and H09: the pair is the `EVENT_ITEM_RANGED`/`EVENT_ITEM_MELEE` binding on all 204 staff items in `items_event_sets.sql` (EARLIEST LEGACY DATA for the binding; `ability_set_abilities.sql` H09 comment; `harset-rebuild/worknotes/H09.md`).
- Templates (37): 34, 35, 159, 160, 189, 200-211, 221, 440, 442, 444, 1371, 1380, 1381, 1404, 1406, 1453, 1486, 1488-1492, 1494, 1535, 1536, 1545.
- Per-template class:
  - Staff-armed Jaffa (34, 35, 1406, lineup 1453, 1488-1492, 1494): STRONGLY INFERRED from `WP-Jaffa.WP_Staff_Plasma_4A` (NR-21; registry § B2).
  - Ribbon-armed Goa'uld (1404, 1535, 1536, 1545, and 210, 211 moved from set 5): RECONSTRUCTED. A ribbon device gets the staff pair (NR-32a, NR-32b, D-NR7; registry § B6). The client-side ribbon binding (712/711) is not what they use.
  - Harset-authored rows (159, 160, 200-209, 211, 221): RECONSTRUCTED. Set 4 was assigned by Harset H11 (defect H-B8) to match the staff component; the component on 159 and 160 was added by NC-22 (D-NC3). The set row itself is EARLIEST LEGACY DATA.
  - Dakara E1 rows (440, 442, 444): RECONSTRUCTED (DK-03; `entity_templates_dakara_e1.sql` copies 206's look and set).
  - Debug-area copies and rows with no staff component (189, 1371, 1380, 1381, 1486): CURRENT CIMMERIA IMPLEMENTATION (copies of the Harset rows above; 189 and 1486 carry no weapon component).

**Set 5: 711 Ribbon Device Melee AA, 712 Ribbon Device Auto Attack.**
- Members from the 151 ribbon-device item bindings (H11/H09): EARLIEST LEGACY DATA.
- **No template uses it.** NR-32b moved its last users, 210 and 211, to set 4. The set stays seeded, and the Harset reach guard probes it with a synthetic clone (registry § B6).
- `weapon-map.md` still lists "set 5 on 2" templates; that was true at NR-04 and is now stale.

**Set 6: 1433 Mob Strike.**
- RECONSTRUCTED: NC-13 chose Mob Strike for the ScavDog (D-NC5; comment at `ability_sets.sql`, set 6). Its event set 300 link is a PR #822 Tier 3 judgement call.
- Templates: 76 ScavDog, 1555 lineup mirror.

**Sets 350-353: pets.**
- 350 Summoned Straegis Fighter: 221 Energy Shock + 1156 Disengage. RECONSTRUCTED by the pets campaign; the comment in `ability_set_abilities.sql` explains why 1240 and 2847 stay out (1240 would play the death burst every tick; 2847 is self-targeted melee).
- 351 Jaffa Soldier: 584, 710, 1652. 352 Jaffa Prime: 584, 710, 1654. 353 Lo'Taur Servant: 1653, 3326-3329. All RECONSTRUCTED by PT-11 (comment at `ability_sets.sql`, sets 351-353).
- These are pet templates (`class = pet`), not hostile NPCs. They are in the matrix as the Pets family.

**Set 360: Straegis Titan, 3500-3503.**
- RECONSTRUCTED (V1.1 NX-13; D-NX3, D-NX5; V1.1 README F7). The abilities are new Cimmeria ids (NX-11), so the client cannot name them (D-NX4).
- Templates: 79 Straegis Titan, 1570 lineup mirror.

**Set 361: 983 Bite (Horden).**
- RECONSTRUCTED (V1.1 NX-17; D-NX2; V1.1 README F4). Template 72 Horden.
- Lineup 1558 Horden has no set (see § 4).

**Set 366: 559, 595 (automatic weapon pair).**
- STRONGLY INFERRED: the SMG and AR player binding is 559 ranged + 595 melee on every automatic-weapon item (`weapon-map.md`, SMG row; NR-12).
- Templates (14): 10, 174, 175, 178, 187, 188, 419, 425, 1331, 1395, 1410, 1433, 1434, 1436. 1436 mirrors 178 (NR-12 ruling).
- The nine world rows of B1 stay faction 1 (`live_db_b1_world_templates_stay_friendly`, NR-12), so set 366 on them only matters if a spawn overrides aggression.

**Sets 373-375: drones.**
- STRONGLY INFERRED (NR-13 under D-NR6; registry § B3). The drone family abilities exist in the dump; which drone gets which pair is Cimmeria's choice from the body.
  - 373 = 1216: 69 Malfunctioning Drone, 1396 Debug Area NR Hostile Drone, 1565 lineup.
  - 374 = 1209 + 1216: 81 Ancient Drone, 1566 lineup.
  - 375 = 1186 + 1216: 70 BattleWalker, 1569 lineup.
- Lineup 1563 DroneTank has no set: NR-06 found no source for it.

**Sets 380-384: organic creatures.**
- All RECONSTRUCTED. No client record pairs any of these abilities with the creature (V2 README R7; registry § B4a, B4b).
  - 380 = 983 Bite: 74 AMBRat, 1554 lineup (NR-14).
  - 381 = 983 Bite: 71 Carnosaur, 1559 lineup (NR-22).
  - 382 = 1433 Mob Strike: 75 Rhinolion, 1560 lineup (NR-23).
  - 383 = 1433 Mob Strike: 73 Lenny, 1556 lineup (NR-24).
  - 384 = 1216 + 1433: 80 Twilla Tree, 1561 lineup (NR-25, D-NR10).
- Client facts that do exist sit on the presentation, not the assignment: the Carnosaur and Rhinolion AnimSets are ORIGINAL CLIENT VERIFIED (NR-05, `npc-combat-v2` organic-creature-assets notes); the Lenny and Twilla AnimSets are STRONGLY INFERRED (NR-06). The template-plus-ability presentation rows (sets 1610-1614, sequences 3120-3124) are RECONSTRUCTED (NR-27a, NR-27b).

**Sets 385-386: hostile Straegis.**
- 385 = 221 Energy Shock: 78 Straegis Fighter, 1567 lineup. RECONSTRUCTED (NR-31; NR-08 § 4 found no client record of a hostile Fighter attack). The pet kit (1156, 2847, 1240) is not reused.
- 386 = 3510 Straegis Beacon Pulse: 77 Straegis Beacon, 1568 lineup. RECONSTRUCTED (NR-37, D-NR13). `Beacon_Anim` has no attack sequence: ORIGINAL CLIENT VERIFIED (`npc-combat-v2/worknotes/NR-34r.md` § 2.3), so the shot itself is not animated; the 1509 particle is a pillar on the target (NR-41c). NM-D27a (D-NM40) unassigned set 386 from both templates; the set, ability 3510 and effect rows stay.

**Set 390: 733 Fists Melee AA.**
- STRONGLY INFERRED (NR-33a, NR-33b, D-NR6): unarmed hostile humanoids get the player's unarmed attack, same body and animations (registry § B7).
- Templates (101): 82-102, 111-131, 138, 139, 142-144, 151, 152, 1340-1343, 1429, 1430, 1455-1475, 1482-1484, 1497-1516, 1523, 1524.

## 4. Templates that fall back to `NPC_DEFAULT_ABILITY` 592

`NPC_DEFAULT_ABILITY` is 592 Pistol Shot, re-exported at `crates/cell-combat/src/cell/combat/threat/aggro.rs:116` and asserted equal to 592 at `aggro.rs:342`. CURRENT CIMMERIA IMPLEMENTATION: it is used only when a template's resolved ability list is empty. Whether a template with no set actually fires 592 also depends on the combat profile: since D-NC13, a template with no set and no whitelisted firearm component resolves Unresolved and holds fire (`crates/cell-world/src/cell/combat/combat_profile/mod.rs`, cited from registry § B2/B3 "Telemetry before" rows at the NR-02 base; line numbers there may have moved).

So an empty bucket splits into two kinds:

| Bucket | Templates | What happens today | Class |
|---|---|---|---|
| Faction 10, no set, no firearm | Unas 105-110, 132-137 | Hold fire, pinned by `hold_fire_rows_have_no_set` (NR-34) | CURRENT CIMMERIA IMPLEMENTATION |
| Faction 10, no set, no firearm | NPC Child 140, 141 | Seed set pinned NULL by `unarmed_neighbours_stay_unarmed` (D-NR6); that they hold fire at runtime follows from the placeholder policy, no test pins it | CURRENT CIMMERIA IMPLEMENTATION (seed); runtime behaviour STRONGLY INFERRED |
| Faction 10 training dummies, no set | 1310-1313 (`training_dummy = true`) | No AI turn, so no ability at all | CURRENT CIMMERIA IMPLEMENTATION |
| Faction 10, spawn pinned neutral | 1333 Neutral Jaffa | Does not engage | CURRENT CIMMERIA IMPLEMENTATION |
| Lineup creatures, no set | 1557 LennyBaby, 1558 Horden, 1562 Android, 1563 DroneTank | No combat body for 1562 (gate A1); the others have no source set | CURRENT CIMMERIA IMPLEMENTATION; 1558 pinned display-only by `hold_fire.rs:65` (NX-17 left the lineup row NULL; why, while world 72 has set 361, is UNRESOLVED); 1563 reason UNRESOLVED |
| Faction 1, weapon item 21, no set | 48 CaptCoppleman, 149 Sgt. Gerschon, 168 Castle_Zuritska, 420 Tollana Copplemann | Friendly; would reach the 592 path only if made hostile | EARLIEST LEGACY DATA |

The friendly mobs without a set are outside the matrix and are not listed one by one. 1314 Friendly Training Dummy is faction 9 and outside the matrix rule.

No faction-10 template that is in a spawn today reaches 592 by its seed alone; every one either has a set or is pinned to hold fire. That claim rests on the seed parse and the NR-34 tests, not on a live run.

## 5. Open items

| Item | Class | Who settles it |
|---|---|---|
| No ability-set assignment is ORIGINAL CLIENT VERIFIED. The client holds no template-to-ability table; a captured 2009 server stream would be the only source | UNRESOLVED (likely unrecoverable) | None planned |
| Matrix states 247 rows; its tables hold 248 tids | UNRESOLVED (count) | Matrix owner |
| Set 2 Energy Shock on the Prisoner retrieval unit: no evidence beyond the dump | EARLIEST LEGACY DATA only | Client presentation research |
| Set 5 seeded and unused; `weapon-map.md` still says it has two users | Known limitation (stale doc line) | Next edit of `npc-combat-v2/weapon-map.md` |
| Lineup 1558 Horden (pinned display-only, `hold_fire.rs:65`) and 1563 DroneTank have no set while world 72 has set 361 and 1563 has no source | UNRESOLVED | Lineup owner |
| Lo'taur and Prime pet abilities (1653, 1654, 3326-3329) have no event set and play nothing | Known limitation (H11 rule) | Pets follow-up |
| 1652, 1156 and the other Straegis pet abilities deal no damage | Known limitation | Pets follow-up |
| 3500-3503 and 3510 show `<Unknown Ability>` on the client (D-NX4) | Known limitation | Needs a client patch decision |
| Lab results for every set | Test blocked (no lab in this packet) | Lab UAT packet |
| Combat-profile line numbers cited from the NR-02 base | Not re-checked here | Next code-citing packet |

## Sources

- `db/resources/Entities/Seed/entity_templates*.sql` (all files)
- `db/resources/Abilities/Seed/ability_sets.sql`, `ability_set_abilities.sql`, `ability_sets_npc_v2.sql`, `ability_sets_npc_v2_straegis.sql`, `ability_sets_straegis_titan.sql`, `ability_sets_horden.sql`
- `db/resources/Abilities/Seed/abilities.sql`, `abilities_straegis_titan.sql`, `abilities_npc_v2_beacon.sql`
- `docs/analysis/npc-combat-v2/evidence-registry.md`, `weapon-map.md`, `worknotes/NR-12-ruling.md`, `worknotes/NR-34r.md`, `worknotes/nr21-ambient-63861-ruling.md`
- `docs/analysis/harset-rebuild/worknotes/H09.md`, `H11.md`
- `docs/analysis/npc-combat-v1-1/README.md` (D-NX2..D-NX5, F4, F7)
- `crates/cell-combat/src/cell/combat/threat/aggro.rs:116`, `:342`
- This campaign: `completion-matrix.md`, `completion-matrix-world.md`, `completion-matrix-debug-area.md`
