# OD-8 per-template dispositions and three checks

> Type: reference. Audience: packet-coder, packet-reviewer, owner. Last updated 2026-12-06 at `152707c15`. Packet: NM-E25 ([work-packets-ad6.md](../work-packets-ad6.md#nm-e25-od-8-per-template-record-and-three-investigations)). Companions: [owner-decisions.md § OD-8](../owner-decisions.md), [addendum-6-disposition.md](../addendum-6-disposition.md), [assignment-proposals.md](assignment-proposals.md), [aggro-donors.md](aggro-donors.md).

Missing evidence is not proof of historical absence.

Labels follow rule R10. The owner confirmed all ten dispositions on 2026-12-06. Confirming a disposition does not apply it: NM-E08 applies only these rows, and the template 260 set 3 removal waits for the verdict below and the owner's yes. The three investigations are read-only; nothing here changes a seed.

## 1. Dispositions

The disposition text is the one recorded in [owner-decisions.md § OD-8](../owner-decisions.md) and the README OD-8 row, repeated per template; the ten dispositions cover the twenty templates in the groups shown. Source of the seed facts: `db/resources/Entities/Seed/entity_templates.sql`.

| # | Template | Seed fact (2026-12-06) | Disposition | Status |
|---|---|---|---|---|
| 1 | 105 `Unas_1` | `BS_JaffaMale`, no ability set | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 2 | 106 `Unas_2` | `BS_JaffaMale`, no ability set | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 3 | 107 | `BS_JaffaMale`, no ability set | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 4 | 108 | `BS_JaffaMale`, no ability set | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 5 | 109 | `BS_JaffaMale`, no ability set | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 6 | 110 `Unas_6` | `BS_JaffaMale`, no ability set | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 7 | 132 `Unas 1 Female` | `BS_JaffaFemale`, no ability set | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 8 | 133 `Unas 2 Female` | `BS_JaffaFemale`, no ability set | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 9 | 134 | `BS_JaffaFemale`, no ability set | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 10 | 135 | `BS_JaffaFemale`, no ability set | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 11 | 136 | `BS_JaffaFemale`, no ability set | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 12 | 137 `Unas 6 Female` | `BS_JaffaFemale`, no ability set | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 13 | 1333 | `DebugArea - Neutral Jaffa` (faction 10, spawn pinned NEUTRAL), `BS_JaffaMale` | passive reference | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 14 | 260 | `Harset - Sgt. Kaerlia (PROVISIONAL)`, faction 1, ability set 3 | non-combat quest role | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED; set 3 removal not decided (see § 2) |
| 15 | 425 | `Castle_DefenseQ3_Giver`, faction 3, ability set 366 | no new attack assignment | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 16 | 10 | `Col Marsh (pet)`, class `being`, faction 3, set 366 | escort or companion kept | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 17 | 400 | `Deployable: Microwave Emitter`, no ability set | effect-driven deployable | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 18 | 1557 | lineup name `MOB_Lenny.BS_MOB_LennyBaby`; no template row of that id found in `entity_templates.sql` | visual reference only | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 19 | 1562 | lineup name `MOB_AN_Android.BS_AN_Android`; no template row found | visual reference only | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |
| 20 | 1563 | lineup name `MOB_CA_DroneTank.BS_MOB_DroneTank`; no template row found | visual reference only | OWNER DECISION (OD-8, 2026-12-06): CONFIRMED |

Note on rows 18 to 20: the ids 1557, 1562 and 1563 also exist as ability ids in `abilities.sql`. The search found the lineup names but no template row with those ids as `template_id`; where the lineup name comes from is left to NM-E08. UNRESOLVED.

## 2. Template 260, set 3

Searches performed (`git grep -n` across `db/resources` and `crates`, 2026-12-06):

- **The seed.** Template 260 row (`entity_templates.sql:1068`): `mob`, faction 1, `interaction_type` 134217728, speaker 3219, `ability_set_id` 3. Set 3 is `NID guard (SMG) ability set` (`ability_sets.sql:11`) with one ability, 559 (`ability_set_abilities.sql:11`). Set 3 is shared by 33 templates (NID guards, the Castle rows, Debug Area rows); only the 260 reference is in question, never the set.
- **Spawns.** One spawn: id 360, world 57, tag `Harset_Kaerlia`, stationary (`spawnlist.sql:1075`).
- **Chains and missions.** The `260` hits in `harset_1664_chains.sql` (lines 56, 134, 157) are `"slot": 260`, a dialog slot, not the template. No content chain spawns template 260 by id. Mission 1664 reaches her through the tag `Harset_Kaerlia`.
- **Code and tests.**
  - `mission_1664_actors.rs` pins class, faction, interaction, speaker and name; it does not read `ability_set_id`.
  - `live_db_aggro_presentation.rs:53` lists 260 as a template that must carry no aggro-presentation row.
  - `registry/aggro-donors.md` records her as peaceful "by a seed comment only" with no test pinning it.
  - The generic spawner readers (`spawner/npcs.rs:54`, `spawner/templates.rs:98`) fold any template's set into its ability list; no path names 260.

**Verdict: `no dependency found by the searches performed`.** The audit already calls the set a provisional placeholder: an SMG set with no SMG component ([audit/humanoid-ranged.md](../audit/humanoid-ranged.md), "260-3: she holds no weapon").

**Not searched:** the client-side behaviour of a faction-1 `mob` with an ability list in a Harset play-through, and any runtime path that reads the set only when she is attacked. C15 `not searched exhaustively`.

**PROPOSAL (not applied, no seed edit).** Set `ability_set_id` to NULL for template 260 in `db/resources/Entities/Seed/entity_templates.sql`, with a live-DB pin that 260 stays friendly and talkable. The gate is the owner's yes; until then NM-E08 leaves set 3 on 260.

## 3. Template 425, set 366

No change. Facts recorded:

- **Template.** `Castle_DefenseQ3_Giver`, level 4, faction 3, `BS_HumanMale` with `WP_SMG_1A`, `use_cover` true, `interaction_type` 0 (`entity_templates.sql`, row 425). The audit marks "quest giver" as UNRESOLVED: the name says so, the row has no interaction set.
- **Spawn.** Id 14096, world 8, tag `Castle_DefenseQ3_Giver`, stationary (`spawnlist.sql:638`).
- **Set 366.** `NPC V2 B1 assault rifle and SMG humans`: abilities 559 and 595 (`ability_sets_npc_v2.sql:6-8`).
- **Runtime behaviour as the code predicts it.** The spawner folds set 366 into the template's ability list, so 425 has two attack abilities. Faction 3 is not hostile to players ([aggro-donors.md](aggro-donors.md) excludes it from the faction-10 aggro rows), so it should not start combat on its own. STRONGLY INFERRED from the seed and `combat_profile/report.rs`; NOT TESTED LIVE.

The disposition (no new attack assignment) is not in conflict: the set already exists, and the confirmed row adds none.

## 4. Templates 132 to 137 against 105 to 110

Compared the `body_set` and component lists in the seed rows (2026-12-06):

- **Body set.** 105 to 110 use `BS_JaffaMale`; 132 to 137 use `BS_JaffaFemale`. Both have no ability set and no loot table.
- **Components.** Every female row keeps the male armour pieces `AR_J_Unas.AR_JM_*`, for example `UB1_UH100` and `UG1_UG100` and swaps only the body parts to `BS_JF_*`. The torso token pairs match one to one: 132 and 105 `UT1_UC100`; 133 and 106 `UT1_UT100`; 135 and 108 `UT1_UT100UM103`; 136 and 109 `UT1_UT100UT100`; 137 and 110 `UT1_UT100UT100US100`. Two pairs differ: 134 uses `UT100UM100` against 107 `UT100UM102`, and 137 uses leg token `UL101US100` against 110 `UL100US100`.
- **Female discrepancy.** The female Unas rows wear male-named armour on a female body. Whether the client fits that armour to `BS_JaffaFemale` is not known: [body-dimensions.md](body-dimensions.md) states the female package was not read. C15 class: `not searched exhaustively`. UNRESOLVED. This packet did not find the NM-E22a appearance notes for these rows; reconcile them when NM-E08 runs.
- **Test pin.** `live_db_aggro_presentation.rs` forbids aggro rows on 105 to 110 and 132 to 137, matching the "no new attack assignment" disposition.

## 5. What each verdict allows

| Investigation | Verdict | Allows |
|---|---|---|
| 260 set 3 | `no dependency found by the searches performed` | The PROPOSAL in § 2, gated on the owner's yes |
| 425 set 366 | recorded, no change | Nothing |
| 132 to 137 | discrepancy recorded, C15 `not searched exhaustively` | Nothing; needs the female package read |

Status of every verdict: not confirmed. No verdict here is an owner decision.