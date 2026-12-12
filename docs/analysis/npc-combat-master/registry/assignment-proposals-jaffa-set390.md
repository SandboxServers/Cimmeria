# NPC combat master: ability assignment proposals, Set-390 Jaffa

Type: registry (analysis). Packet NM-E07c. Audit source: [jaffa-set390.md](../audit/jaffa-set390.md). Contract [C13a (defect registers, amends C13)](../work-packets-e2.md#contract-c13a-defect-registers-amends-c13). Evidence classes and status labels are copied from the cited audit lines; TEST ONLY / NOT TESTED LIVE.

OD-8 batch OD-8a.

## Proposals

Filled by NM-J14 (Addendum 8 wave J1a). Every row is a PROPOSAL: research only, nothing changed in the seed, nothing tested live. Evidence: [re/jaffa-unarmed-variants.md](../re/jaffa-unarmed-variants.md) (client package reads with hashes). Set 390 = {733 `Fists Melee AA`}.

| Tid | Name | Family | Current set | Proposed set | Evidence | Source | Placed in | Decision |
|---|---|---|---|---|---|---|---|---|
| 82 | Bull Jaffa | Jaffa, male, unarmed | 390 | 390 (no change) | Body `BS_JaffaMale`, no `WP` component, so the body default `WP_HandToHand_1A` KD applies; 733 / sequence 346 resolve to JM_ `Hand2Hand` `sMAttack1..4` (0.633-0.900 s). STRONGLY INFERRED; Z14 "fist animation" PASS is player-reported and consistent. Aggro cue `xSignalRally` (set 792) is separate from 733 | re/jaffa-unarmed-variants.md § 3; audit/jaffa-set390.md line 50 | world 1300, 2 spawns (13340 spawnlist_debug_area_npcs.sql; 14363 spawnlist_debug_area_roster.sql) | PROPOSAL: keep |
| 92 | Hyena Jaffa | Jaffa, male, unarmed | 390 | 390 (no change) | Explicit `WP-Human.WP_HandToHand_1A` (EARLIEST LEGACY DATA) is the same object as the body default and has no mesh; STRONGLY INFERRED to change nothing visible. Keep the component (legacy data; D-NY2 forbids borrowing) | re/jaffa-unarmed-variants.md § 4; audit/jaffa-set390.md line 61 | world 1300, 1 spawn (13350 spawnlist_debug_area_npcs.sql) | PROPOSAL: keep set and component |
| 99 | Ra Jaffa | Jaffa, male, unarmed | 390 | 390 (no change) | Same body and components as 144; resolves as 82. STRONGLY INFERRED | re/jaffa-unarmed-variants.md § 4; audit/jaffa-set390.md line 363 | world 1300, 1 spawn (13357 spawnlist_debug_area_npcs.sql) | PROPOSAL: keep |
| 142 | Ra Jaffa 2 | Jaffa, male, unarmed | 390 | 390 (no change) | `RG102`/`RH101` parts only; resolves as 82. STRONGLY INFERRED | re/jaffa-unarmed-variants.md § 4; audit/jaffa-set390.md line 363 | world 1300, 1 spawn (13362 spawnlist_debug_area_npcs.sql) | PROPOSAL: keep |
| 143 | Ra's Officer (name 8920) | Jaffa, male, unarmed | 390 | 390 (no change) | No weapon component; resolves as 82. The name does not prove a different kit; no package links a template to a kit, so an officer kit is UNRESOLVED | re/jaffa-unarmed-variants.md § 4; jaffa-family.md V9 | world 1300, 1 spawn (13363 spawnlist_debug_area_npcs.sql) | PROPOSAL: keep; a staff officer variant would be RECONSTRUCTED and needs an owner call |
| 144 | Ra's Jaffa (name 7455) | Jaffa, male, unarmed | 390 | 390 (no change) | Matches 99 part for part; resolves as 82. STRONGLY INFERRED | re/jaffa-unarmed-variants.md § 4; audit/jaffa-set390.md line 363 | world 1300, 1 spawn (13364 spawnlist_debug_area_npcs.sql) | PROPOSAL: keep |

The other set-390 Jaffa rows (83-91, 93-98, 100-102, 111, 112-131, 138, 139, 1340, 1342, 1343) carry no weapon component and the same body pair; the female body has the same stance table and the same `Hand2Hand` clip lengths (re/jaffa-unarmed-variants.md §§ 1-2), so they resolve as 82 and keep set 390 (PROPOSAL; STRONGLY INFERRED).

Not a set-390 row, recorded for the decision: 189 Castle_PraxisJaffa_Standoff holds set 4 (staff) with no staff component. Its staff stances cannot load and 584 draws no bolt (STRONGLY INFERRED; NM-E11). Options, both RECONSTRUCTED, for an owner decision: (a) add the Praxis staff component as on 159/160 (NC-22 precedent) and, for a visible 584 bolt, an `npc_ability_presentation` row `(189, 584, 1644)` as templates 34, 1380 and 1381 have ([jaffa-staff-ranged-presentation.md](../re/jaffa-staff-ranged-presentation.md) section 4; without it set 3 draws no bolt); (b) move it to set 390 to match its empty hands. No original data picks one. 189 is placed in world 8 (spawns 209, 210, 211, `spawnlist.sql`), so the empty-handed staff kit is visible outside the Debug Area.
