# NPC combat master: ability assignment proposals, creatures, mechanicals and pets

Type: registry (analysis). Packet NM-E07e. Sources: [creatures-mechanicals.md](../audit/creatures-mechanicals.md) and [pets-dummies.md](../audit/pets-dummies.md). Contract: [C13 roster ownership register](../work-packets.md#c13-roster-ownership-register-nm-e09-nm-e10), amended by [C13a (defect registers, amends C13)](../work-packets-e2.md#contract-c13a-defect-registers-amends-c13). Evidence classes and status labels are copied from the cited audit lines; TEST ONLY / NOT TESTED LIVE.

OD-8 batch OD-8c.

## Proposals

| Tid | Name | Family | Current set | Proposed set | Evidence | Source | Placed in | Decision |
|---|---|---|---|---|---|---|---|---|
| 10 | Col Marsh (pet) | BS_HumanMale / set 366 | set 366 | none named | `audit/pets-dummies.md:98`; STRONGLY INFERRED (set 366, NR-12); UNRESOLVED (NM-D09); Unresolved; TEST ONLY / NOT TESTED LIVE | `audit/pets-dummies.md:98` | spawnlist.sql | BlockedDecision (OD-8c Ge1) |
| 400 | Deployable: Microwave Emitter | BS_DeployableLow / set none | none | none named | `audit/creatures-mechanicals.md:249`; UNRESOLVED (NM-E05, NM-E07); Unresolved; TEST ONLY / NOT TESTED LIVE | `audit/creatures-mechanicals.md:249` | deployables.sql | BlockedDecision (OD-8c Ge2) |
| 1557 | DebugArea Visual Lineup - MOB_Lenny.BS_MOB_LennyBaby (no template) | BS_MOB_LennyBaby / set none | none | none named | `audit/creatures-mechanicals.md:226`; ORIGINAL CLIENT VERIFIED (LennyBabyAnim); UNRESOLVED (D-NR3); Unresolved; TEST ONLY / NOT TESTED LIVE | `audit/creatures-mechanicals.md:226` | spawnlist_debug_area_lineup.sql | BlockedDecision (OD-8c Ge3) |
| 1562 | DebugArea Visual Lineup - MOB_AN_Android.BS_AN_Android (no template) | BS_AN_Android / set none | none | none named | `audit/creatures-mechanicals.md:239`; ORIGINAL CLIENT VERIFIED (empty AnimSet stub); Known limitation; TEST ONLY / NOT TESTED LIVE | `audit/creatures-mechanicals.md:239` | spawnlist_debug_area_lineup.sql | BlockedDecision (OD-8c Ge4) |
| 1563 | DebugArea Visual Lineup - MOB_CA_DroneTank.BS_MOB_DroneTank (no template) | BS_MOB_DroneTank / set none | none | none named | `audit/creatures-mechanicals.md:50`; UNRESOLVED (NR-06 found no source); Unresolved; TEST ONLY / NOT TESTED LIVE | `audit/creatures-mechanicals.md:50` | spawnlist_debug_area_lineup.sql | BlockedDecision (OD-8c Ge5) |

## OD-8 batch (2026-12-05)

Packet NM-E22c (OD-8 group OD-8c: creatures, mechanicals and pets; batch groups Ge1 to Ge5, the five rows above). Type: registry (analysis). Status: TEST ONLY / NOT TESTED LIVE. Docs only: no seed, register row, dossier, code or client file is edited, and nothing here is signed, published or applied. OD-8 stays per template: each row needs the owner's answer, and the recommendation in [assignment-proposals.md](assignment-proposals.md) (approve only for combat-zone templates that cannot fight) applies to none of these five, since each is a visual lineup row, an escort companion or a deployable.

Result: 5 templates, 0 attacks proposed. Templates 10, 400, 1557, 1562 and 1563 are passive or non-combat (escort being refused combat, deployable damaged by effect, visual lineup rows), so E22-2 holds. Every proposal is `none named`; the owner's OD-8c answer is refuse or leave as passive-current-unknown for each.

Sources read for this batch: [audit/creatures-mechanicals.md](../audit/creatures-mechanicals.md) (lines 47-56, 219-258), [audit/pets-dummies.md](../audit/pets-dummies.md) (lines 20-33), [registry/bindings-mechanical.md](bindings-mechanical.md) (lines 38-42, 141), [registry/bindings-humanoid.md](bindings-humanoid.md) (line 69), [registry/ability-evidence.md](ability-evidence.md) (row 366, line 160; lines 226-229), [registry/roster-owners.md](roster-owners.md) (rows 10, 400, 1557, 1562, 1563). Not read: the `deployables` README, `bindings-organic.md` beyond the M5 note, Ghidra, the client tree and any live run: those claims are marked UNVERIFIED where cited. The twelve fields follow the § 8 list in the packet.

Every claim carries its C2 label and its C18 class ([work-packets-final.md](../work-packets-final.md#contract-c18-historical-evidence-classes)). No historical-source class (design intention, developer statement, recollection, concept art) is used in this batch; every claim comes from a repo audit, a seed or a client asset read by an earlier packet. Where a line below names no label, it is CURRENT CIMMERIA IMPLEMENTATION (C18: Current Cimmeria implementation), from the cited audit line. Acceptance: E22-1 each template has the twelve fields below; E22-2 no passive template is given an attack; E22-3 links to [npc-completion.md](npc-completion.md) and the npc-roster checks are run in the coder's report.

### 10 Col Marsh (pet)

- Identity: template 10, class `being`, escort companion (CURRENT CIMMERIA IMPLEMENTATION: `class = 'being'`, refused combat by NA42, `aggro.rs:208-225`, [audit/pets-dummies.md](../audit/pets-dummies.md) lines 20-22); the `(pet)` in the name is the only sign the 2009 data modelled him as a companion (STRONGLY INFERRED, pets-dummies.md line 22).
- Appearance: body `BS_HumanMale`, head `NPC_HM_Marsh_Head_BC`, ablative and ballistic armour (EARLIEST LEGACY DATA, `entity_templates.sql` line 37, cited at pets-dummies.md line 26).
- Role: escort follow, dialogs and chat barks; no combat (pets-dummies.md lines 22, 28).
- Current ability set: 366 = 559 Automatic Weapon Auto Attack and 595 Automatic Weapon Melee AA (STRONGLY INFERRED, NR-12; ability-evidence.md line 160); inert, since a being never enters combat.
- Proposed ability ids: none (no change: set 366 stays attached and inert; no attack is added). An attack would contradict the being's no-combat design; any change is the owner's OD-8c answer (Ge1).
- Evidence: pets-dummies.md lines 22-27; ability-evidence.md lines 160, 226-229; bindings-humanoid.md line 69 (row 10 with 559 on sequence 15, event 1001).
- Weapon compatibility: `WP-Human.WP_SMG_1A` (EARLIEST LEGACY DATA); the SMG attack sequence is UNRESOLVED (NM-D09); bindings-humanoid.md line 69 records 559 on sequence 15, event 1001 (a 0.667 s clip, NOT TESTED LIVE); what stays UNRESOLVED is the 2009 weapon-fire sequence for the SMG (NM-D09) and the 595 melee trace (nm-d09a open item 3).
- Animation compatibility: `HM_Animation` / `TwoHanded` (export 1864) as cited at bindings-humanoid.md line 69; UNVERIFIED here.
- Effect and sound compatibility: recoil blend and player recoil rows (`sRecoilBlend`, `cRecoilBlend`, `sRecoilPlayer`, `cRecoilPlayer`) as cited at bindings-humanoid.md line 69; UNVERIFIED here.
- Rationale: a passive escort may not be given an attack (E22-2); the set is kept as it is and recorded as the current state.
- Verification method: the pets-dummies.md acceptance 10-1 to 10-4 (`being_refused` in the log; no 559 or 595 use in the server log while led past hostiles).
- Uncertainty: whether the 2009 Marsh ever fired (UNRESOLVED, NM-E07); the SMG sequence (NM-D09).

### 400 Deployable: Microwave Emitter

- Identity: template 400, deployable; summoned by ability 1012 (Scientist, Support branch) via `deployables.sql` line 15 (creatures-mechanicals.md lines 243-245; roster-owners.md row 400).
- Appearance: body `WP-Human.BS_DeployableLow` (creatures-mechanicals.md line 249, matrix) (CURRENT CIMMERIA IMPLEMENTATION, matrix).
- Role: non-moving, non-attacking emitter; its damage comes from pulse effect 5066, and it despawns after 30 s or on a re-cast (creatures-mechanicals.md lines 245, 251).
- Current ability set: none; event set none, by design (line 249).
- Proposed ability ids: none. The seed's damage path is the effect 5066, not an ability; an ability would duplicate that path.
- Evidence: creatures-mechanicals.md lines 243-258; the 1012 binding is RECONSTRUCTED (Phase 0 design cited there; `docs/analysis/deployables/README.md` not read here: UNVERIFIED).
- Weapon compatibility: none recorded (creatures-mechanicals.md line 249).
- Animation compatibility: no animation binding recorded; the body's AnimSet is UNVERIFIED here.
- Effect and sound compatibility: effect 5065 "Pulser" (lifetime, 30 pulses of 1 s) and effect 5066 "Damage" (10 m radius) as cited; sounds not read: UNVERIFIED.
- Rationale: a deployable that damages through its effect needs no ability; E22-2 holds.
- Verification method: creatures-mechanicals.md acceptance 400-1 to 400-5.
- Uncertainty: the 1012 to 400 binding is UNRESOLVED (NM-E05); whether the emitter can be targeted is UNRESOLVED (NM-E07).

### 1557 DebugArea Visual Lineup - MOB_Lenny.BS_MOB_LennyBaby (no template)

- Identity: lineup row, no source template; register class organic creatures (roster-owners.md row 1557; creatures-mechanicals.md lines 223-227).
- Appearance: body `MOB_Lenny` / `BS_MOB_LennyBaby`, faction F 1 (creatures-mechanicals.md lines 225-227) (CURRENT CIMMERIA IMPLEMENTATION).
- Role: visual lineup row; preserve as a visual row only (line 227).
- Current ability set: none; event set none (line 225).
- Proposed ability ids: none. No combat kit can be presented with `LennyBabyAnim` (line 226).
- Evidence: creatures-mechanicals.md lines 223-227; the M5 note in bindings-organic.md (not re-read here: UNVERIFIED).
- Weapon compatibility: none.
- Animation compatibility: `LennyBabyAnim` holds only `LennyBabyRun`, with no attack, hit or death clip (ORIGINAL CLIENT VERIFIED for that AnimSet, line 225); whether `Lenny_AnimSet` applies to this BodySet is UNRESOLVED (D-NR3).
- Effect and sound compatibility: none recorded; UNVERIFIED here.
- Rationale: the lineup is a body showcase; a combat ability would have no animation to present.
- Verification method: creatures-mechanicals.md acceptance 1557-1 to 1557-3.
- Uncertainty: D-NR3 and the M5 AnimSet question (UNRESOLVED).

### 1562 DebugArea Visual Lineup - MOB_AN_Android.BS_AN_Android (no template)

- Identity: lineup row, no source template; register class mechanical (roster-owners.md row 1562; creatures-mechanicals.md lines 233-241).
- Appearance: body `MOB_AN_Android`, an empty 44-byte AnimSet stub and no AnimTree (ORIGINAL CLIENT VERIFIED, NR-06 section 1, as cited at line 235; bindings-mechanical.md line 42).
- Role: visual lineup row (line 237).
- Current ability set: none; event set none (line 235).
- Proposed ability ids: none. There is no combat body to animate (line 235).
- Evidence: creatures-mechanicals.md lines 233-241; bindings-mechanical.md line 42.
- Weapon compatibility: none.
- Animation compatibility: none; a bind pose is expected (Known limitation, line 239).
- Effect and sound compatibility: none recorded; UNVERIFIED here.
- Rationale: an empty AnimSet cannot present an attack; E22-2 holds.
- Verification method: creatures-mechanicals.md acceptance 1562-1 to 1562-3.
- Uncertainty: none beyond the NR-06 source; the bind pose is not yet observed (Not tested).

### 1563 DebugArea Visual Lineup - MOB_CA_DroneTank.BS_MOB_DroneTank (no template)

- Identity: lineup row, no source template; register class mechanical (roster-owners.md row 1563; creatures-mechanicals.md lines 47-56).
- Appearance: body `MOB_CA_DroneTank` / `BS_MOB_DroneTank`, components `MOB_DroneTank00` and `MOB_DroneTreads00`: the tank body with treads, not the flyer body of template 4 (line 49, line 56) (CURRENT CIMMERIA IMPLEMENTATION).
- Role: friendly visual row (faction F 1, line 49); preserve as a standing showcase (line 51).
- Current ability set: none; event set none; hold-fire by D-NC13 (line 55).
- Proposed ability ids: none. `Tank_Animset` has `sFire` with no combat binding (bindings-mechanical.md line 141; creatures-mechanicals.md line 49).
- Evidence: creatures-mechanicals.md lines 47-56; bindings-mechanical.md lines 42 and 141.
- Weapon compatibility: none; `sFire` is unbound.
- Animation compatibility: `Tank_Animset` (`sFire` unbound, bindings-mechanical.md line 141); the treads are not checked here (UNVERIFIED).
- Effect and sound compatibility: none recorded; UNVERIFIED here.
- Rationale: the row is friendly and never casts; a proposal is needed only if the lineup is meant to fight, which is a question for NM-E07, not for this batch.
- Verification method: creatures-mechanicals.md acceptance 1563-1 to 1563-4.
- Uncertainty: NR-06 found no source for an ability set (UNRESOLVED); whether the row should fight is UNRESOLVED (NM-E07).
