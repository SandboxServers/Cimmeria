# NPC combat master: ability assignment proposals, humanoid ranged and Goa'uld

Type: registry (analysis). Packet NM-E07d. Sources: [humanoid-ranged.md](../audit/humanoid-ranged.md) and [goauld.md](../audit/goauld.md) (goauld.md names no missing assignment, see its line 74). Contract [C13a (defect registers, amends C13)](../work-packets-e2.md#contract-c13a-defect-registers-amends-c13). Evidence classes and status labels are copied from the cited audit lines; TEST ONLY / NOT TESTED LIVE.

OD-8 batch OD-8b.

## Proposals

| Tid | Name | Family | Current set | Proposed set | Evidence | Source | Placed in | Decision |
|---|---|---|---|---|---|---|---|---|
| 260 | Harset - Sgt. Kaerlia (PROVISIONAL) | BS_HumanFemale / set 3 | set 3 | none named | `audit/humanoid-ranged.md:283`; RECONSTRUCTED; Known limitation; TEST ONLY / NOT TESTED LIVE | `audit/humanoid-ranged.md:283` | spawnlist.sql | BlockedDecision (OD-8b Gd1) |
| 425 | Castle_DefenseQ3_Giver | BS_HumanMale / set 366 | set 366 | none named | `audit/humanoid-ranged.md:391`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | `audit/humanoid-ranged.md:391` | spawnlist.sql | BlockedDecision (OD-8b Gd2) |

## OD-8 batch (2026-12-05)

NM-E22b (addendum 5 § 8, wave X5). Scope: the two templates that OD-8 batches Gd1 and Gd2 block in this file, 260 and 425. Status: `TEST ONLY / NOT TESTED LIVE`. Every row below is a proposal for the owner. Nothing is assigned, signed, published or deployed, and no seed, dossier, roster row or code changed. OD-8 stays per template: the owner answers approve or refuse once per group, as [assignment-proposals.md](assignment-proposals.md) states.

Read for this batch: `db/resources/Entities/Seed/entity_templates.sql` (the 260 and 425 INSERTs, and the 260 seed comment), [audit/humanoid-ranged.md](../audit/humanoid-ranged.md) (sections 260 and 425), [ability-evidence.md](ability-evidence.md) (sets 3 and 366), [aggro-presentation.md](aggro-presentation.md) (quest-giver row), [creatures-mechanicals.md](../audit/creatures-mechanicals.md) (shared facts, event set 570). Not read: the client tree, animation clip sets, sound and effect rows, the faction table, and any Ghidra or lab output. Anything resting on those is UNVERIFIED.

Rule applied (E22-2): neither template is given an attack. 260 is passive by the seed comment "she never fights" (CURRENT CIMMERIA IMPLEMENTATION; dossier acceptance 260-1 is a planned test). 425 has no evidence of passivity: dossier acceptance 425-1 is a planned test, the quest-giver role is UNRESOLVED, and its seed row carries an ability set, `use_cover` and an aggro radius. No attack is proposed for 425 because no evidence supports one, not because it is shown passive.

C18 classes used: seed rows and seed comments are `Current Cimmeria implementation` (CURRENT CIMMERIA IMPLEMENTATION). The set 3 row (559) is `Original server data verified` (EARLIEST LEGACY DATA). Each set-to-template assignment is `Reconstructed` (RECONSTRUCTED) for set 3 and `Strongly inferred` (STRONGLY INFERRED) for set 366, as the rows below say. The quest-giver role is `Unresolved` (UNRESOLVED).

### 260 Harset - Sgt. Kaerlia (PROVISIONAL)

- **Template id and identity.** 260, `Harset - Sgt. Kaerlia (PROVISIONAL)`, name id 27315, speaker 3219, faction 1, level 50, respawn 300. Source: seed INSERT at `entity_templates.sql:1066`; dossier `audit/humanoid-ranged.md` section 260. CURRENT CIMMERIA IMPLEMENTATION.
- **Appearance.** `BS_HumanFemale.BS_HumanFemale` body with the `AR_H_SGC` uniform pieces and `BS_HF_Head_00`, as the seed comment says ("female SGC uniform"). CURRENT CIMMERIA IMPLEMENTATION. No appearance change is proposed.
- **Role.** Stationary post at `Harset_Kaerlia`; interaction flag 134217728 (`INT_NON_A_STORY_MISSION_AVAILABLE`); the Harset block-guard placeholder for FZ-19 (D-FZ10). Source: seed comment, [aggro-presentation.md](aggro-presentation.md) quest-giver row. CURRENT CIMMERIA IMPLEMENTATION for the flag; the block-guard purpose is RECONSTRUCTED.
- **Current ability set.** Set 3, which holds 559 Automatic Weapon Auto Attack (ranged). Source: [ability-evidence.md](ability-evidence.md) set 3. The row is EARLIEST LEGACY DATA; the assignment to 260 is RECONSTRUCTED, not weapon-matched (set 3 is the NID guard SMG set and she holds no weapon).
- **Proposed ability ids.** None. No attack is proposed for this passive template. Recommendation: refuse the OD-8 set for 260, and put the existing set 3 on the owner's list (see uncertainty).
- **Evidence.** Seed comment at `entity_templates.sql:1063` ("she never fights") and dossier tests 260-1 (walk up, no attack) and 260-2 (talk opens speaker 3219). The comment is CURRENT CIMMERIA IMPLEMENTATION; the tests are planned, not run (TEST ONLY).
- **Weapon compatibility.** No `WP_` component in the seed; dossier 260-3 expects no weapon. The SMG pairing of set 3 is STRONGLY INFERRED ([ability-evidence.md](ability-evidence.md) set 3, which cites weapon-map, NR-12), and does not apply to a template with no weapon. No weapon is proposed.
- **Animation compatibility.** UNVERIFIED. The clip sets for `BS_HumanFemale` and the uniform were not read. No clip is proposed.
- **Effect and sound compatibility.** The seed row sets event set 570 (CURRENT CIMMERIA IMPLEMENTATION). Death sequence 1104 is named for event set 570 in [creatures-mechanicals.md](../audit/creatures-mechanicals.md) shared facts (creatures audit; not re-checked for this humanoid row, UNVERIFIED). No effect or sound is proposed. The seed row names speaker 3219 and has no sound column. Client sound and effect rows: UNVERIFIED.
- **Rationale.** The only evidenced behaviour is passive (seed comment, 260-1). An attack set would contradict that, so the proposal is none. The OD-8 question (approve a set for a template with no evidenced set) does not arise for a passive post that already has a set; the set 3 entry is a conflict for the owner, not a proposal.
- **Verification method.** Dossier tests 260-1 to 260-3 in a lab client, with the owner's yes and a lease. Before that, a seed check that 260 carries no attack if the owner approves "none". Not run here.
- **Uncertainty.** (a) Whether set 3 fires at runtime on this passive template depends on the aggression path, which was not read (UNVERIFIED). (b) Whether the owner wants set 3 removed is an owner decision. (c) PROVISIONAL status (O18-13 in the seed comment) is not resolved.

### 425 Castle_DefenseQ3_Giver

- **Template id and identity.** 425, `Castle_DefenseQ3_Giver`, name id 7036, level 4, faction 3, event set 570, `use_cover` true, aggro radius 30. Source: seed INSERT at `entity_templates.sql:1186`; dossier section 425. CURRENT CIMMERIA IMPLEMENTATION.
- **Appearance.** `BS_HumanMale.BS_HumanMale` body; `AR_Global.Prisoner_Boots` and `AR_H_Clothing00` pieces named PL1_PL100 and PT1_PT100; `BS_HM` head, hands, legs, torso; `WP-Human.WP_SMG_1A` held. CURRENT CIMMERIA IMPLEMENTATION for the component names. The "prisoner" reading comes from the component names only (STRONGLY INFERRED). Concept art not read.
- **Role.** Stationary `Castle_DefenseQ3_Giver` post. The name and spawn tag say quest giver, but `interaction_type` is 0 and the template has no interaction set. UNRESOLVED (NM-E07).
- **Current ability set.** Set 366, which holds 559 and 595 (automatic weapon pair, 14 templates). Source: [ability-evidence.md](ability-evidence.md) set 366. The row is STRONGLY INFERRED (NR-12); its use on 425 is the default by weapon, not evidenced.
- **Proposed ability ids.** None. No evidence supports an attack for this template (the quest-giver role is UNRESOLVED and 425-1 is a planned, unrun test), so none is proposed. Recommendation: refuse the OD-8 set, leave the template `passive-current-unknown`, and put the existing set 366 on the owner's list.
- **Evidence.** Dossier tests 425-1 (no attack), 425-2 (record any mission offer), 425-3 (holds an SMG). Seed fields as above. The role is UNRESOLVED; the tests are planned, not run.
- **Weapon compatibility.** `WP_SMG_1A` is in the seed components and the set 366 pair matches it: STRONGLY INFERRED (ability-evidence.md set 366, which cites the weapon-map SMG row; weapon-map.md itself not re-read). This is consistent with the held weapon and is not a case for an attack.
- **Animation compatibility.** UNVERIFIED. Clip sets for `BS_HumanMale` with the held SMG were not read. No clip is proposed.
- **Effect and sound compatibility.** Event set 570 from the seed row; death sequence 1104 as for 260, UNVERIFIED for a humanoid row. No effect or sound is proposed. Client sound and effect rows: UNVERIFIED.
- **Rationale.** The OD-8 recommendation applies only to templates in a combat zone that cannot fight. This one is named a quest giver; its dossier only plans a no-attack test (425-1), so the recommendation is not to approve an attack set. Its current set 366 can still fire if the faction and aggression path allow it; that path was not read.
- **Verification method.** Dossier tests 425-1 to 425-3 in a lab client, with the owner's yes and a lease. Not run here.
- **Uncertainty.** (a) The quest-giver role is UNRESOLVED. (b) Faction 3 was not checked against the faction table (UNVERIFIED). (c) Whether set 366 fires on this post at runtime is UNVERIFIED. (d) The defense-quest zone was not read, so "combat zone" is not established.

### Links

Completion rows: [npc-completion.md](npc-completion.md) rows 260 and 425 (NM-E02, open 2.1, 2.2, 2.4). Roster rows: [roster-owners.md](roster-owners.md) rows 260 and 425. Defect rows: [roster-defects-humanoid-goauld.md](roster-defects-humanoid-goauld.md) rows 260 (NM-E11) and 425 (NM-E08). Batch decisions remain BlockedDecision (OD-8b Gd1, Gd2) until the owner answers.