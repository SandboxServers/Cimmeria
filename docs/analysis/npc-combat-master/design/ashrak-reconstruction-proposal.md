# Ashrak Assassin appearance and balance proposal (NM-U10)

Packet NM-U10 (work-packets-ad7.md section 4.8). Docs only; no seed, code or client change. Every option below is a proposal; none is applied until the owner answers D-NM92 and D-NM93. This paper feeds two owner decisions:

- **D-NM92**, appearance. Fix packet NM-U11.
- **D-NM93**, Health. Fix packet NM-U12.

It also asks the owner to revisit **OD-2** (OWNER DECISION OD-2, 2026-12-05: "research first, keep the look"). That research is done (NM-D44, D44b, NM-D20), and the look it kept is the one players now report as underwear.

Templates in scope: **211** "Ashrak Assassin" and its test variant **1397** (D-NM14). Spawns: 14362 (template 211) and 14365 (template 1397), both in world 1300.

## Player-reported evidence (2026-12-07)

The rows below are quoted from `addendum-7-disposition.md` § 2.13, rows 4.15b to 4.15g. They are player-reported evidence, not diagnoses.

| Row | Quoted observation |
|---|---|
| 4.15b | "Still appears in underwear." |
| 4.15c | "Enters an A-pose instead of showing the correct hit reaction." |
| 4.15d | "Mainly raises the right hand containing the Ribbon Device." |
| 4.15e | No convincing extra attack animation. |
| 4.15f | No visible attack effects. |
| 4.15g | "Excessive Health for the tested encounter." |

Rows 4.15a (death animation now works) and 4.15h (leash, NM-U09) are outside this paper. Rows 4.15e and 4.15f belong to the packets that § 2.13 names (U31, U52, U37). This paper uses them only as context for section 3.

## 1. Today's components (211 and 1397)

CURRENT CIMMERIA IMPLEMENTATION. Both rows sit in `db/resources/Entities/Seed/entity_templates.sql`: 211 near line 877 and 1397 near line 879. They are identical except for `level` (43 and 1) and `template_name`.

| Field | Value (both templates) |
|---|---|
| Body set | `BS_GoauldMale.BS_GoauldMale` |
| Components | `BS_GM_Boots_00`, `BS_GM_Hair_03`, `BS_GM_Hands_00`, `BS_GM_Head_00`, `BS_GM_Legs_00`, `BS_GM_Torso_00`, `WP-Goauld.WP_Ribbon_Elec_1A` |
| event_set / ability_set | 570 / 4 |
| faction / name_id | 10 / 7751 |

The seed comment reads "INFERRED: components cloned from template 158 (GoauldMale base); no Ashrak art assignment survives". It came in with commit `77ca711c9` (2026-09-17, H11). Template 1397 was added later, in commit `b08ae0c82` (NM-D11).

STRONGLY INFERRED: the five `BS_GM_*_00` parts (plus `BS_GM_Hair_03`) are the body set's bare base layer, which reads in game as underwear. That explains 4.15b with no rendering fault: the NPC wears exactly what the seed lists. The evidence is that every `_00` part is a base-layer component and that no armour part is listed. No original screenshot of template 211 exists to confirm the reading.

No package or seed row ties any Ashrak armour to template 211 (NM-D44, `re/ashrak-appearance.md` § A7). Under OD-2 option (a) that stayed UNRESOLVED. Every list below is therefore RECONSTRUCTED.

## 2. Candidate component lists from AR_G_Ashrak

Source package: `AR_G_Ashrak.upk`, 142 exports. SHA-256 `4257E212EF20F728B5047F217F8E0218F647681A83627FA4361C5BC0C0B9F973`, 3,224,387 bytes. The package listing is in `re/ashrak-appearance.md` §§ A2-A7.

ORIGINAL CLIENT VERIFIED for compatibility (§ A7): every Ashrak BodyComponent's BodySetList holds only `BS_GoauldMale` at Priority 100. Every candidate below therefore matches the body set and skeleton that 211 already uses. The client ships male Ashrak components only.

The male parts by slot (ORIGINAL CLIENT VERIFIED, `re/ashrak-appearance.md`):

| Part | Tier 1 | Tiers 2-5 |
|---|---|---|
| Boots (A2) | `AR_GM_AB1_AH100`, slot Boots, mesh `GM_Ashrak_boots100` | `AR_GM_AB2..5_AH200..500` |
| Gloves (A3) | `AR_GM_AG1_AG100`, slot Hands, mesh `BS_GM_Base_Hands` | `AR_GM_AG2..5_AG200..500` |
| Head (A4) | `AR_GM_AH1_AH100`: `GM_Ashrak_Head100` on slots FaceMask and Face (Face material `BS_GM_Head00_MI`) | `GM_Ashrak_Head200..500` on slot Face only |
| Legs (A5) | `AR_GM_AL1_AL100`, slot Legs | slot LegsPants, which sets the Legs material to `BS_GM_Base_Legs00_MI`; all tiers use mesh `GM_Ashrak_Leg100` |
| Torso (A6) | `AR_GM_AT1_AT100`: material override TorsoShirt `Ashrak_torso100_MI`, no mesh | same pattern, `Ashrak_torso200..500_MI` |

### Candidate A: full tier-3 set

`AR_G_Ashrak.AR_GM_AB3_AH300`, `AR_G_Ashrak.AR_GM_AG3_AG300`, `AR_G_Ashrak.AR_GM_AH3_AH300`, `AR_G_Ashrak.AR_GM_AL3_AL300`, `AR_G_Ashrak.AR_GM_AT3_AT300`, plus `WP-Goauld.WP_Ribbon_Elec_1A`. Drop `BS_GM_Hair_03`. The seed has no row for `BS_GM_Hair_03` in `body_components.sql` or `body_component_visuals.sql`, and hair is a separate slot from Face, so the head change does not require this; it is a choice for the owner (STRONGLY INFERRED: hair may already not render).

- Why tier 3: item 4476 "Surge Ribbon Device" is tier 3, which fits a level-43 NPC. This is STRONGLY INFERRED at best; nothing links the item to template 211.
- Skeleton and body set: compatible (§ A7).
- Risk: AH3 uses slot Face only and has no FaceMask part. Whether `GM_Ashrak_Head300` itself carries a mask is UNRESOLVED (the mesh was not viewed); the concept art for tiers 2 to 5 shows masked heads (D44b B3), which argues against reading AH3 as unmasked (STRONGLY INFERRED). Whether a "mask tier" existed is OD-2's own open question.

### Candidate B: tier-1 masked set

`AR_G_Ashrak.AR_GM_AB1_AH100`, `AR_G_Ashrak.AR_GM_AG1_AG100`, `AR_G_Ashrak.AR_GM_AH1_AH100` (FaceMask plus Face), `AR_G_Ashrak.AR_GM_AL1_AL100`, `AR_G_Ashrak.AR_GM_AT1_AT100`, plus `WP-Goauld.WP_Ribbon_Elec_1A`. Drop `BS_GM_Hair_03` (same note as candidate A).

- The only tier that fills slot FaceMask. That FaceMask means a mask is STRONGLY INFERRED from the slot name; the other tiers' head meshes may be masked too (UNRESOLVED). This matches the "Assassin" name better (inferred from naming only).
- Skeleton and body set: compatible (§ A7).
- Risk: tier 1 is the lowest tier, against a level-43 template. Concept images Y-C010..012 show a masked figure, but they are female or masked previews that name no template, so they are not evidence for tier 1.

### Candidate C: hybrid on the template-210 precedent

Keep `BS_GM_Hands_00`, `BS_GM_Head_00` and `BS_GM_Hair_03`. Replace the torso, legs and boots with `AR_G_Ashrak.AR_GM_AT3_AT300`, `AR_G_Ashrak.AR_GM_AL3_AL300` and `AR_G_Ashrak.AR_GM_AB3_AH300`, and keep the ribbon.

- Precedent: template 210 "Haughty Goa'uld" (`entity_templates.sql` near line 867, level 50) already mixes `AR_G_Praxis` armour with BS_GM base boots, hands and torso, plus the Elec ribbon. That is CURRENT CIMMERIA IMPLEMENTATION, itself RECONSTRUCTED, not original evidence.
- Skeleton and body set: compatible (§ A7).
- Risk: the smallest visual change. It ends the underwear look but keeps the bare base head.

All three need the same seed check in NM-U11: each component name must resolve to a row in `body_components.sql`.

- The male rows resolve. For example AL1 is at line 189 and AB1 at line 2129.
- The AT rows at lines 217, 449 and 1101 have empty slot and mesh columns. That is correct for a material-only override (§ A6), but NM-U11 must confirm that the server sends them and that the client applies the TorsoShirt material.
- The female half of these seed rows is RECONSTRUCTED and is not used here.

## 3. A-pose and "mainly raises the right hand" (hypothesis for V16)

The question: can ability set 4 make the Ribbon Device body ask for animation nodes that the Goa'uld tree lacks? It pairs 584 "Staff Auto Attack" with 710 "Staff Melee AA".

This section is a hypothesis for lab packet V16, not a diagnosis.

What the evidence shows (`re/ashrak-weapon.md`, NM-D20):

- 584 maps to event set 3, `KIS-SA_Sing_Source`. Its key `singBeam` comes from `KD_WP-Goauld` export 288, socket Muzzle. ORIGINAL CLIENT VERIFIED.
- 710 maps to event set 300, `KIS-SA_Melee_Source`: `Melee1` plays `sMAttack1`. ORIGINAL CLIENT VERIFIED.
- Both Kismet templates read the equipped weapon component, not the ability name. "Staff" in the combat log is the shipped cooked AbilityName (ORIGINAL CLIENT VERIFIED). So a "Staff" ability does not by itself request staff nodes.
- CachedNodeNames is ruled out. `BS_GoauldMale` lists 12 names, identical to `BS_HumanMale`, and `GoauldAnimTree` is export 254 of `SGWAnimTrees.upk`. ORIGINAL CLIENT VERIFIED.
- No staff AnimSet loads for weapon byte 7 (the ribbon's declared `Weapon`) or for the default byte 4. ORIGINAL CLIENT VERIFIED.

So "set 4 resolves to nodes the Goa'uld tree lacks" is **not supported by the evidence**. Two candidate causes stay open. Neither is the cause until V16 shows it.

- **(H-a) Missing hit clip.** STRONGLY INFERRED as the leading candidate for 4.15c. The RibbonDevice AnimSet (GM_Animation export 1469, 141 sequences) has `sHit`, `sHitC` and `cHitS`, but not `sHitS`. A burst hit that asks for `sHitS` finds no clip in the in-combat union (FUN_00e7b4c0), which would leave the reference pose.
- **(H-b) Weapon byte mismatch.** UNRESOLVED (U9). pawn+0x3d2 is written from appearance proxy +0x34, default 4. If it does not carry the component's `Weapon = 7`, no RibbonDevice row matches and only Generic loads. That would give an A-pose on hit, and an attack that only lifts the weapon arm (4.15d).

V16 probe (PROPOSAL): read pawn+0x3d0..0x3d2 on spawn 14365 while it fights. Then log the sequence name that each hit asks for. A value of 7 plus a request for `sHitS` points to H-a. A value of 4 points to H-b. The appearance change in section 2 does not touch either path, because the ribbon component stays the same.

## 4. Health: 211 at level 43 versus 1397 at level 1

Where NPC Health comes from:

- **The client holds no mob stat table.** It has no level, Health or damage data for NPCs (`re/scavdog-abilities-stats.md`). ORIGINAL CLIENT VERIFIED.
- **No legacy source carries NPC stats.** No original or legacy source available to us holds a per-template Health. UNRESOLVED.
- **Cimmeria sets max Health from level alone.** CURRENT CIMMERIA IMPLEMENTATION. `crates/cell-world/src/cell/space_manager/spawn.rs:335-345`, in use since commit `8bb00d8ff` (2026-03-17), sets `max Health = 200 + 50 * level` and Focus to 200 for every NPC. The only exception is a training dummy (`apply_training_dummy`, same file). There is no per-template Health column. The player-side `scale_for_level` in `crates/entity/src/stats/stat_list.rs:312-344` is not used for NPCs.

| Template | Level | Max Health today | Stat source |
|---|---|---|---|
| 211 | 43 (seed) | 200 + 50 * 43 = **2,350** | Server formula; level 43 is the midpoint of the 42-45 band in the moniker `DN_Mb_Harset_Ashrak_Pvt_42-45_Fac` (seed comment; STRONGLY INFERRED, the band is original naming data, the midpoint is a choice) |
| 1397 | 1 (seed, D-NM14 test value) | 200 + 50 * 1 = **250** | Same formula |

The 2,350 figure is about nine times the test variant's. Report 4.15g does not say which spawn was fought (UNRESOLVED). If it was 14362 (template 211), the excessive Health follows directly from level 43 in the formula. If it was 14365 (template 1397), 250 Health is "excessive" only against the tester's damage output, and that points to the damage side rather than to Health.

Balance options. Both are RECONSTRUCTED, because no original NPC Health value exists to restore.

- **Option H1: per-template Health override.** Add a nullable `max_health` column to `entity_templates` in `db/resources/` (a seed table edit, not a `db/scripts` migration). The spawn path uses it when set and the formula otherwise. Give 211 a value tuned for one player of the encounter's level. 1397 mirrors it (D-NM14 parity) or keeps the level-1 figure.
  - Effect: only the rows that opt in change.
  - Cost: a server code change plus a seed change, and the tuned number is invented.
- **Option H2: keep the formula; test on the variant; change no Health.** Leave 211 at level 43, the moniker-band midpoint (D-NM14). Point the tester at spawn 14365. Record "Health 2,350 is the formula's level-43 value" as a known limitation.
  - Effect: no code or seed change.
  - Cost: the 211 encounter stays long against low-level characters.

Not proposed: changing the global formula. It moves every NPC in every zone, which is outside D-NM93's scope.

## 5. Recommendation

- **Appearance (D-NM92), RECOMMENDED: Candidate B, the tier-1 masked set**, labelled RECONSTRUCTED. It is the only tier that fills slot FaceMask (STRONGLY INFERRED to be a mask; tiers 2 to 5 are UNRESOLVED), which matches the assassin role (inferred from naming). It replaces every base part including the hair component (no row exists for `BS_GM_Hair_03` in `body_components.sql` or `body_component_visuals.sql`). NM-U11 applies it to 211 and mirrors it onto 1397, with a parity test. Candidate A is the fallback if the owner prefers tier to match level. This asks the owner to revisit OD-2, moving from option (a) to option (b). The owner can decide by viewing `GM_Ashrak_Head100` and `GM_Ashrak_Head300` in the lab (NM-U11 gate).
- **Animation (rows 4.15c, 4.15d), PROPOSAL:** no fix until V16 decides between H-a and H-b. The appearance change does not fix the A-pose.
- **Health (D-NM93), RECOMMENDED: Option H2 now, H1 if the owner wants 211 itself fightable.** Option H2 needs no invented number. First confirm which spawn 4.15g used. If it was 14365, route the finding to the damage side instead.

## C-A7 Hand-off

| Finding id | Observation (quoted, § 4 row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route: seed / server code / client patch / owner decision / none | Proposed packet |
|---|---|---|---|---|---|---|
| U10-F1 | "Still appears in underwear." (4.15b) | Seed lists only `BS_GM_*_00` base parts, cloned from template 158 | STRONGLY INFERRED | `entity_templates.sql` ~877, ~879; commit `77ca711c9` | owner decision (D-NM92, OD-2 revisit), then seed | NM-U11 |
| U10-F2 | "Still appears in underwear." (4.15b) | No Ashrak armour is tied to 211 in any package or seed; candidate lists are body-set compatible | RECONSTRUCTED (lists), ORIGINAL CLIENT VERIFIED (compatibility) | `re/ashrak-appearance.md` §§ A2-A7 | owner decision (D-NM92) | NM-U11 |
| U10-F3 | "Enters an A-pose instead of showing the correct hit reaction." (4.15c) | H-a: `sHitS` is absent from the RibbonDevice hit clips | STRONGLY INFERRED (candidate only) | `re/ashrak-weapon.md`, GM_Animation exports 1464-1472 | none until V16; then client patch or owner decision | V16 |
| U10-F4 | "Mainly raises the right hand containing the Ribbon Device." (4.15d) | H-b: pawn+0x3d2 does not carry `Weapon = 7`, so only Generic loads | UNRESOLVED (U9) | `re/ashrak-weapon.md`, FUN_00e7b4c0 | none until V16 | V16 |
| U10-F5 | "Enters an A-pose instead of showing the correct hit reaction." (4.15c) | Set 4 asking for staff nodes the Goa'uld tree lacks | ORIGINAL CLIENT VERIFIED (CachedNodeNames identical; Kismet reads the weapon component); the claim is not supported | `re/ashrak-weapon.md` (NM-D20) | none | none |
| U10-F6 | "Excessive Health for the tested encounter." (4.15g) | `max Health = 200 + 50 * level`, so 211 at level 43 has 2,350 | CURRENT CIMMERIA IMPLEMENTATION | `spawn.rs:335-345`; commit `8bb00d8ff` | owner decision (D-NM93), then seed plus server code (H1) or none (H2) | NM-U12 |
| U10-F7 | "Excessive Health for the tested encounter." (4.15g) | Which spawn was fought (14362 or 14365) is not recorded | UNRESOLVED | `addendum-7-disposition.md` § 2.13 | none (ask the tester) | NM-U12 |