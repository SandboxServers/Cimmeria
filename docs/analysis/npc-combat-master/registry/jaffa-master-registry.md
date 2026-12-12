# Jaffa master registry (skeleton)

The one registry of every distinct Jaffa configuration (Addendum 8 § 6). This file holds the field list, the category rules, the variant index and the profile records. The per-template rows live in `jaffa-roster-a.md` (NM-J04a) and `jaffa-roster-b.md` (NM-J04b); neither exists until those packets merge. Plan and decisions: [work-packets-ad8.md](../work-packets-ad8.md), [addendum-8-gate.md](../addendum-8-gate.md).

Status: **skeleton, NM-J0 (2026-12-12).** No row is filled. Every value written later carries one evidence label from the campaign's R8 list (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED, TEST ONLY / NOT TESTED LIVE, ARCHITECT RULING, OWNER DECISION, RECOMMENDED, PROPOSAL).

## 1. Rule: no competing completion system

- Completion stages live only in C17, [npc-completion.md](npc-completion.md) (239 rows, D-NM86: a template reaches stage 1 only with its own dossier). This registry never holds a stage cell.
- Each roster row links its C17 row by template id, or says "no C17 row". A template that needs a C17 row and has none is listed in the roster file's open items; the C17 owner packet (J7) adds it.
- Jaffa C17 counts are counted over the roster's template ids only. At J0 every Jaffa row in C17 is stage 0.
- F29 (implementation status) and F30 (runtime verification) point at evidence (a PR, a test name, a V-row). They do not restate C17.

## 2. Fields F1-F30

Per-template fields are in the roster rows. F8-F28 may come from a shared profile record (§ 5); a roster cell overrides its profile.

| Id | Field (Addendum 8 § 6) | Where it comes from | Filled by |
|---|---|---|---|
| F1 | Template id and identity (name, gender) | `db/resources/Entities/Seed/entity_templates*.sql` | J04a, J04b |
| F2 | Faction and allegiance | template faction, spawn context | J04a, J04b |
| F3 | System Lord, where established | name, world, mission text; else UNRESOLVED | J04a, J04b |
| F4 | World and encounter | spawn seeds, [encounter-sites.md](encounter-sites.md) | J04a, J04b |
| F5 | Level and progression | template level, mission chain | J04a, J04b |
| F6 | Rank (soldier, guard, lieutenant, officer, captain, elite, boss) | name and level; else PROPOSAL | J04a, J04b, D-NM105 |
| F7 | Combat role | kit and `use_cover` (CURRENT CIMMERIA IMPLEMENTATION); role ladder after D-NM105 | J04, J17 |
| F8 | Body set | template `body_set` | J04 |
| F9 | Armour components and materials | `jaffa-armour-catalogue.md` | J16, D-NM107 |
| F10 | Weapon component and mesh | `re/jaffa-weapon-mode.md`, `re/jaffa-zat-cannon.md` | J11, J15, D-NM106, D-NM110 |
| F11 | Weapon damage and presentation profile | `re/jaffa-staff-*-presentation.md` | J12, J13 |
| F12 | Basic attacks | ability set rows (584, 710, 733) | J04 |
| F13 | Special abilities | `jaffa-ability-candidates.md` | J04, J17, D-NM105 |
| F14 | Health and Focus | template stats | J04 |
| F15 | Damage and defensive characteristics | template stats, armour | J04, J16 |
| F16 | Movement speed | template speed | J04 |
| F17 | Turning | `turn_profile.rs` (J24), `re/humanoid-stepped-turn.md` (J19) | J19, J24 |
| F18 | Aggro and assistance | aggro presentation rows, assist rules | J4, D-NM104 |
| F19 | Leash and reset | leash policy rows | J4 |
| F20 | Preferred combat distance | tactical profile (J22) | J22, J3 |
| F21 | Cover behaviour | `use_cover`, cover band (D-NM99) | J22, J27, D-NM109 |
| F22 | Group behaviour | `re/group-tactics-spec.md` § 6 | D-NM104, J4 |
| F23 | Animation bindings | `re/` presentation notes, [bindings-humanoid.md](bindings-humanoid.md) | J12-J14 |
| F24 | Audio bindings | `jaffa-audio-inventory.md` | J18, D-NM108 |
| F25 | Effect bindings | presentation notes, effect seeds | J12, J13 |
| F26 | Lifecycle and loot | template loot table, respawn | J04 |
| F27 | Historical evidence | [historical-evidence.md](historical-evidence.md), the 312 workbooks ([roster-312-reconciliation.md](roster-312-reconciliation.md)) | J04 |
| F28 | Reconstruction decisions | gate ids that apply (D-NM*) | every packet that adds a ruling |
| F29 | Implementation status | PR and test names | J2-J6 |
| F30 | Runtime verification | V-row ids (lab, owner yes per run) | J3, J7 |

## 3. Categories

Every roster row has exactly one category. The dossier counts (23 staff set-4 templates, 50 set-390 templates, 15 variant groups) describe what was inspected, not the number of genuine hostile Jaffa.

| Category | Rule |
|---|---|
| Hostile enemy | spawns hostile in a placed encounter |
| Friendly combatant | fights on the player's side or against hostiles |
| Quest character | a mission step or dialog names it |
| Civilian | non-combat, ambient |
| Vendor or trainer | has a vendor or trainer interaction |
| Named story character | a unique name used by story content |
| Pet | owned by a player or NPC |
| Officer or boss | rank officer or above in an encounter |
| Visual reference | armour-display or lineup template; **not assumed to be a combat NPC** without spawn or mission evidence |
| Debug clone | Debug Area rows and copies |
| Unused or obsolete | no spawn, no mission, no reference |

Further rules:
- **Unas are a separate family** even where they use Jaffa body sets (V11). They get a roster row so the count is complete, with the note "Unas family, out of Jaffa scope".
- **Lineup clones** (V13) are visual reference unless a spawn or mission uses them.
- A template in two categories takes the one that drives its combat (for example a quest character that fights is "Hostile enemy" with a quest note).

## 4. Variant index (from [npc/jaffa-family.md](../npc/jaffa-family.md) D32-1)

| Group | Template ids | Roster file |
|---|---|---|
| V1 Staff Jaffa, standard armour (set 4) | 34, 35, 206, 207, 208, 440, 442, 444 | a |
| V2 Praxis Guard, Lieutenant, named (set 4) | 159, 160, 200, 201, 209, 221, 1371, 1380, 1381 | a |
| V3 Praxis standoff, no weapon | 189 | a |
| V4 Ra staff Jaffa (set 4) | 202, 203, 204, 205, 1406 | a |
| V5 Bull Jaffa (set 390) | 82 | a |
| V6 Hyena Jaffa, HandToHand (set 390) | 92 | a |
| V12 Neutral Jaffa | 1333 | a |
| V7 Male styled, unarmed (set 390) | 83-91, 93-98, 100-102, 111 | b |
| V8 Female, unarmed (set 390) | 112-131, 138, 139 | b |
| V9 Ra unarmed, incl. the Officer (set 390) | 99, 142, 143, 144 | b |
| V10 Debug Area behaviour rows | 1340, 1342, 1343 | b |
| V11 Unas, male and female | 105-110, 132-137 | b |
| V13 Lineup clones | 1453, 1455-1475, 1482-1484, 1486, 1488-1492, 1494, 1497-1516, 1523, 1524 | b |
| V14 Passive and non-combat | every row in `audit/jaffa-passive-1.md` | b |
| V15 Jaffa pets | as listed in `npc/jaffa-family.md` V15 | b |

Templates found in seeds with a Jaffa body set and no group are added by J04a with the note "new, ungrouped".

## 5. Profile records (F8-F28, shared)

One record per presentation-and-behaviour profile. Keys are PROPOSAL until J04 assigns templates. No packet fills these fields yet: the J1 notes answer questions but write no profile records, so who populates them is open for the architect to assign. Record template:

```
### JP-<name>
- Templates: <ids>            - F8 body set:
- F9 armour:                  - F10 weapon:
- F11 presentation:           - F12 basic attacks:
- F13 specials:               - F15 damage/defence:
- F17 turning:                - F18 aggro/assist:
- F19 leash/reset:            - F20 distance:
- F21 cover:                  - F22 group:
- F23 animation:              - F24 audio:
- F25 effects:                - F27 evidence:
- F28 decisions:
Each value: <value> (<evidence label>, <source path:line>)
```

Proposed keys (PROPOSAL):

| Key | Intended members |
|---|---|
| JP-staff-male | V1, V2, V4 male staff Jaffa |
| JP-staff-female | female staff Jaffa, if J04 finds any |
| JP-staff-noweapon | V3 (189), pending D-NM110 |
| JP-unarmed-male | V5, V6, V7, V9 male |
| JP-unarmed-female | V8 |
| JP-ra | V4 and V9 if Ra presentation differs (J14) |
| JP-neutral | V12 |

## 6. Sources

[npc/jaffa-family.md](../npc/jaffa-family.md), [assignment-proposals-jaffa.md](assignment-proposals-jaffa.md), [assignment-proposals-jaffa-set390.md](assignment-proposals-jaffa-set390.md) (empty at J0; J14 fills it), [roster-defects-jaffa.md](roster-defects-jaffa.md), [roster-312-reconciliation.md](roster-312-reconciliation.md), [ability-evidence.md](ability-evidence.md), [aggro-donors.md](aggro-donors.md), [body-dimensions.md](body-dimensions.md), [turning-humanoid.md](turning-humanoid.md), [implementation-matrix.md](implementation-matrix.md), [scenario-matrix.md](scenario-matrix.md).
