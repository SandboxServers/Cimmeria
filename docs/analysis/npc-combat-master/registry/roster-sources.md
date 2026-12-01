# Roster sources: reconciliation of the register (NM-E16)

Packet NM-E16 (wave E0). Docs only: no seed, code or register row changed here. Every "should change" below is a proposal for the named packet; this file does not edit `roster-owners.md` or `roster-owners-excluded.md`.

Status: `TEST ONLY / NOT TESTED LIVE`. Nothing here was checked in the running game. Evidence classes are the contract C2 set; every missing item carries a C15 status (`work-packets-r3a.md`, section C15).

Base: origin/main 55bf85ea7. The coverage check (`tools/npc-roster/coverage_check.py`) is the machine view of the register against the seeds; this file is the human view against every other source.

## 1. Result in one table (E16-1)

| # | Source | Items in source | In register | Missing from register | Disagrees with register | Section |
|---|---|---|---|---|---|---|
| S1 | 312-template inventory | not located | n/a | n/a | n/a | 2 |
| S2 | Entity template seeds (`entity_templates*.sql`) | 570 templates | 570 | 0 | 0 | 3 |
| S3 | Completion matrices (3 files) | 248 rows | 248 | 0 | 0 on id, owner, faction, body, level; 25 on the set cell (wording only) | 4 |
| S4 | Placeholder inventory (`npc-combat-reference`) | a subset of the seeds | all present | 64 seeds are not in the inventory | 0 | 5 |
| S5 | Body sets (`body_sets.sql`) | 36 | every template body resolves | 3 sets no template uses | 0 | 6 |
| S6 | Client NPC and creature resources | packages, not templates | n/a | 4 resource families with no template | n/a | 7 |
| S7 | Spawnlists (scripted spawns) | 517 placed ids | 517 | 0 | 0 | 8 |
| S8 | Mission and encounter summon abilities | 23 | 0 name a template | 23 unbound | n/a | 9 |
| S9 | Deployable and turret abilities, pet and deployable summons | 18 + 20 abilities; 5 summoned ids | 5 summoned ids | most abilities unbound | 0 | 9 |
| S10 | Legacy data | no per-template list | n/a | not-found-by-search | n/a | 10 |

Register totals (from `coverage_check.py`): 570 rows = 239 `audit`, 241 `preserve-passive`, 88 `not-npc`, 2 `removed (D-NM12)` (templates 72 and 1558). Owner column: NM-E02 199, NM-E03 186, NM-E04 43, NM-E05 35, NM-E06 19, `-` 88 (the `-` rows are the 88 `not-npc` rows).

## 2. S1: the 312-template inventory (E16-1)

Status: `not-found-by-search`. Evidence class: UNRESOLVED.

The packet names "the 312-template inventory". No file in the repository states 312 as a template count.

| Search | Terms | Sources searched | Result |
|---|---|---|---|
| 1 | `312` near `template`, `templates`, `NPC` | `docs/analysis/npc-combat-master/`, `docs/analysis/npc-combat-reference/`, `docs/analysis/pets/`, `docs/analysis/deployables/` | no inventory of that size |
| 2 | row counts of each matrix and inventory file | `completion-matrix*.md`, `placeholder-inventory.md`, `roster-followup.md` | 248 across the three matrices; the placeholder inventory is a subset; none is 312 |
| 3 | the seeds | `db/resources/Entities/Seed/entity_templates*.sql` | 570 templates in 569 INSERT statements |
| 4 | the agent board | `312` | no results |

None of the derived counts is 312 either: 570 minus 88 `not-npc` is 482; minus the 241 passive rows is 241. Next sources to try (do not repeat the searches above): the handoff documents named in `roster-followup.md`, the NY-52 tester notes, and the original client's NPC class list. Owner packet: NM-E07. C15: `not-found-by-search`.

Consequence: the diff in sections 3 to 9 uses the 570 seeds as its base, because the register and the check are built on them.

## 3. S2: seeds against the register

Evidence class: CURRENT CIMMERIA IMPLEMENTATION. Status: reconciled, no gap.

| Check | Count | Result |
|---|---|---|
| Seed templates | 570 | |
| Register rows | 570 | one per template id |
| Seed ids not in the register | 0 | |
| Register ids not in the seeds | 0 | |
| Placed in a spawnlist but not in the seeds | 0 | |
| Template body set not in `body_sets.sql` | 0 | |
| Template ability set not in `ability_sets` | 0 | |
| Ability sets (24) that no template uses | 1 | set 5 (Goa'uld ribbon device) |

Set 5 is reached only by a summon (Ashrak, section 9), so "no template uses it" is the expected state until a summoned-body template exists. See gap G7.

## 4. S3: the completion matrices against the register

Evidence class: CURRENT CIMMERIA IMPLEMENTATION. Files: `completion-matrix.md`, `completion-matrix-world.md`, `completion-matrix-debug-area.md` (248 rows).

| Check | Result |
|---|---|
| Matrix ids absent from the register | 0 |
| Matrix ids absent from the seeds | 0 |
| Owner cell disagrees with the register owner | 0 |
| Faction, body, level cell disagrees with the seed | 0 |
| Set cell disagrees with the seed ability set | 25, one pattern (below) |
| Matrix rows whose register disposition is not `audit` | 9: 6 `preserve-passive`, 2 `removed (D-NM12)`, 1 `not-npc` |

All 25 set-cell rows read `no set: none` where the seed `ability_set_id` is NULL. That is one fact written two ways, not a disagreement of substance. Ids include 105 to 110, 132 to 136, 1310 to 1313, 1333, 1557, 1558, 1562, 1563. Register change proposed: none.

Matrix Fam column against the register category:

| Matrix Fam | Register category | Rows |
|---|---|---|
| jaffa | Jaffa | 140 |
| human | armed and unarmed humans | 32 |
| human | hostile humanoids | 24 |
| mech | mechanical | 18 |
| organic | organic creatures | 15 |
| goauld | Goa'uld | 6 |
| dummy | passive variants | 6 |
| pet | companions and pets | 5 |
| object | not an NPC | 1 |
| deploy | turrets and deployables | 1 |

No row sits in a category its family contradicts. The two categories under `human` are an NM-E02 split, not a disagreement.

## 5. S4: the placeholder inventory

Evidence class: CURRENT CIMMERIA IMPLEMENTATION. Sources: `docs/analysis/npc-combat-reference/placeholder-inventory.md`, `roster-followup.md`.

| Check | Result |
|---|---|
| Inventory ids absent from the register | 0 |
| Inventory ids absent from the seeds | 0 |
| Seeds not in the inventory | 64 |

The 64 are not register gaps: the inventory is a placeholder list, not a roster. NM-E07 revalidates placeholders and should decide for each whether it needs an entry. Owner: NM-E07. C15: `not-searched-exhaustively` (the 64 were counted, not examined; next sources: the seed `template_name` column and the client NPC name table).

## 6. S5: body sets

Evidence class: CURRENT CIMMERIA IMPLEMENTATION. `body_sets.sql` has 36 entries; every template body resolves (0 dangling).

| Body set | Template using it | Status |
|---|---|---|
| `GLB_Components.WorldObject_StandingTerminal_High` | none | world object, not an NPC; no row needed |
| `WP-Human.BS_DeployableHigh` | none | deployable body with no template; gap G5 |
| `WP-Human.BS_Mine` | none | mine body with no template; gap G5 |

C15 for G5: `exists-needs-binding` (the body set exists in `body_sets.sql`; the binding needed is a template row or an ability-to-template map, section 9).

## 7. S6: client NPC and creature resources

Evidence class: ORIGINAL CLIENT VERIFIED for package existence (from `docs/analysis/pets/research/content-inventory.md` section 3 and `client-static-re.md`); the template mapping is STRONGLY INFERRED. This packet did not re-read the client tree (read-only; nothing copied).

| Client resource | In a template? | Gap |
|---|---|---|
| Armour package `AR_G_Ashrak` (5 tiers, `AR_GM_A*`) | no template references it | G1 |
| Armour package `AR_G_Underlings` (Goa'uld servant dress) | no template references it | G2 |
| `AR_J_*` Jaffa kits (22 families, templates 82 to 139) | yes | none |
| `AR_J_Unas` | yes (105 to 110, 132 to 137) | none; no Unas pet ability exists |
| `MOB_StraegisFighter` | yes, template 78 | none; never spawned by us |
| Turret static meshes (`GA-Props` Anti-AirTurret00 to 03) | no | G4 |
| `MOB_CA_DroneTank` (turret bones) | yes (4, 145) | none |
| Turret VFX and audio (`WFX-Turret*`, `weapTau/turret`) | not template data | none |

Gaps: G1 Ashrak summoned body, G2 servant body, G4 turret model. C15: G1 and G2 `exists-needs-binding`; G4 `not-found-by-search` (searched by name in CookedPC, terms `turret` and `Turret*`; next source: a Ghidra or UE package pass, or a maps grep for a static-mesh turret).

## 8. S7: scripted spawns

Evidence class: CURRENT CIMMERIA IMPLEMENTATION. The check finds 517 placed template ids (spawnlist seeds) and 5 summoned ids (350, 351, 352, 353, 400).

| Check | Result |
|---|---|
| Placed ids absent from the register | 0 |
| Placed ids absent from the seeds | 0 |
| Summoned ids absent from the register | 0 |

Mission and encounter scripts place NPCs through the same spawn seeds and the content-chain engine. A reference to a template id absent from the seeds would fail the check's `missing-template` kind; none does.

## 9. S8 and S9: summons, deployables, pets

Evidence class: CURRENT CIMMERIA IMPLEMENTATION for the ability rows (counted from `db/resources/Abilities/Seed/abilities*.sql`, 1891 abilities); STRONGLY INFERRED for the candidate templates (`content-inventory.md` section 3: no parameter in any source encodes the creature template).

Counts by ability name: 23 summon abilities, 18 deployable abilities (ids 994, 1012, 1014, 1015, 1223 to 1225, 1236, 1973, 2955, 3351 to 3354, 3399 to 3402), 20 turret-summon abilities (962 to 966, 1134, 1213, 1352, 3097, 3136, 3211, 3319, 3372, 3379 to 3381, 3445 to 3448).

| Summon ability | Needs a body | Template today | Candidate (inferred) | Gap |
|---|---|---|---|---|
| 1643 Summon Jaffa; 1862, 1869, 1955 (MS019) | Jaffa | none bound | clone of 160 (Praxis Jaffa Guard) | G3 |
| 1645 Summon Prime | Jaffa officer | none bound | 159 (Praxis Jaffa Lieutenant) | G3 |
| 1644 Summon Lo'taur; 2385, 2832 (MS020) | servant | none bound | `AR_G_Underlings` body | G2 |
| 2825 Summon Ashrak; 2386, 2833 (MS020) | Ashrak | none bound; 211 is the bare-body Ashrak | `AR_G_Ashrak` on 211's body | G1 |
| 2826, 3491, 3493, 3495 to 3497 Summon Straegis; 3477 | Straegis | none bound | 78 Straegis Fighter | G6 |
| 2388, 2834 (MS020 SystemLord) | System Lord | none | treat as Straegis | G6 |
| 937 Call Drone; 1688 (MS018) | drone | none bound | not identified | G8 |
| 2830 (MS000 TEMPLATE) | none | not applicable | none | no gap |
| 20 turret-summon and 18 deployable abilities | turret, deployable | summoned ids 350 to 353 and 400 exist; the abilities are not mapped to them by any seed column | no model found | G4, G5 |

Pet templates 354 to 369 and deployable templates 401 to 409 are reserved id blocks with no template row. That is a statement about the id space, not a missing roster row (G9).

C15: G1, G2, G3, G6 `exists-needs-binding` (the ability exists; the binding is a server-side ability-to-template table authored under `db/resources/`). G4 `not-found-by-search` (section 7). G5 `exists-needs-binding` (section 6). G8 `not-found-by-search` (searched `Call Drone` in the ability seeds and `drone` in template names; next source: the client `MOB_CA_*` package list).

## 10. S10: legacy data

Status: `not-found-by-search`. Evidence class: UNRESOLVED.

No earliest-legacy-data file lists NPC templates by id. `db/resources` is a reconstruction of the original database, so it is the base of S2, not an independent source. Searches done: `docs/analysis/` and `docs/protocol/` for `NPC template` and `template_id`; the legacy Python under `cell/` (no summoning code, no template list). Next source: the legacy `entities.xml` and `.def` class list, and any pre-campaign handoff pack. Owner: NM-E07. C15: `not-found-by-search`.

## 11. Gap list with owner packet and C15 status (E16-2)

| Gap | What is missing | Proposed owner packet | C15 status |
|---|---|---|---|
| G1 | Template for the summoned Ashrak (2825, 2386, 2833); `AR_G_Ashrak` unused | NM-E04 proposes; NM-E08 applies; NM-D20 gives weapon and armour tier | `exists-needs-binding` |
| G2 | Template for Lo'taur servants (1644, 2385, 2832); `AR_G_Underlings` unused | NM-E06 proposes; NM-E08 applies | `exists-needs-binding` |
| G3 | Template for summoned Jaffa and Prime (1643, 1645, 1862, 1869, 1955) | NM-E03 proposes; NM-E08 applies | `exists-needs-binding` |
| G4 | Turret model and template (962 to 966, 1213 and 14 more) | NM-E05 records; the model search goes to a client-resource RE packet (NM-C03 or a successor) | `not-found-by-search` |
| G5 | Deployable and mine bodies with no template; 18 deployable abilities unbound | NM-E05 proposes; the deployables owner in `docs/analysis/deployables/README.md` | `exists-needs-binding` |
| G6 | Template for summoned Straegis and System Lord (2826, 3491 to 3497, 2388, 2834, 3477) | NM-E05 proposes (78 exists); NM-E08 applies | `exists-needs-binding` |
| G7 | Ability set 5 has no template user (follows from G1) | NM-E04 | `exists-needs-binding` |
| G8 | Call Drone body (937, 1688) | NM-E05 | `not-found-by-search` |
| G9 | Unused id blocks 354 to 369 and 401 to 409 | NM-E06 and G5's owner decide whether to use them | none (a reservation, not a missing item) |
| G10 | 312-template inventory not located | NM-E07 | `not-found-by-search` |
| G11 | 64 seeds outside the placeholder inventory | NM-E07 | `not-searched-exhaustively` |
| G12 | Legacy per-template list | NM-E07 | `not-found-by-search` |

No template is invented here. A proposed binding stays a proposal until its owner packet records evidence; the candidates in section 9 are STRONGLY INFERRED only.

## 12. Disagreements and the register row each should change

| Id | Disagreement | Register row | Proposed change | Owner |
|---|---|---|---|---|
| D1 | Templates 140, 141, 1310, 1311, 1312, 1313 are `preserve-passive` (no ability set) but carry faction 10, and the passive rule says no hostile faction | those six rows in `roster-owners-excluded.md` | NM-E06 confirms they are inert and records why faction 10 is harmless, or flips them to `audit` | NM-E06 |
| D2 | Matrix set cell `no set: none` against seed NULL (25 rows) | none (wording only) | none to the register | NM-E02 |
| D3 | A summon with no template cannot appear in the register | new rows only when a template is added (G1 to G3, G6) | one `audit` row per new template, owner as in section 11 | NM-E08 |
| D4 | Template 1397 (Ashrak test variant, D-NM14) is named in the README but is not a seed row at this base | no row | the register gains the row in NM-D11 when the seed lands | NM-D11 |

D4 evidence: the seed lookup for id 1397 fails (no such template); 211 is `Ashrak Assassin`, ability set 4, body `BS_GoauldMale`. Whether faction 10 is hostile in the faction table (D1) was not read in this packet.

## 13. What was not checked

| Item | Why | Next step |
|---|---|---|
| Live behaviour of any row | `TEST ONLY / NOT TESTED LIVE`; the lab is not driven by this packet | NM-V and NM-G packets |
| The client tree contents | read-only; earlier inventories were reused | NM-C03 and NM-C14 |
| Each of the 64 non-inventory seeds | counted only | NM-E07 |
| Faction 10 hostility for the D1 rows | needs the faction table | NM-E06 |

## 14. How this was produced

- `coverage_check.py` helpers (`seed_templates`, `register_rows`, `matrix_rows`, `_reference_ids`) for sections 3, 4, 5 and 8.
- The ability, ability-set and body-set seeds read directly for sections 6 and 9.
- The existing pet, deployable and placeholder research read for sections 5, 7 and 9; not re-derived from the client.
- Re-run: `python -I tools/npc-roster/coverage_check.py` (must stay exit 0; this file adds no register row).
