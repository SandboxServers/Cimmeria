# Straegis Titan 79: dossier

> **Type:** reference. **Audience:** engineers. **Last updated:** 2026-12-01. **Packet:** NM-D34-T1..T4 (this commit: T1). **Result:** ledger work, not a gameplay result.
> **Companions:** [audit-template.md](audit-template.md) (the field lists and labels), [scavdog-76.md](scavdog-76.md) (format model), [../re/titan-restoration.md](../re/titan-restoration.md), [../re/straegis-articulation.md](../re/straegis-articulation.md), [../registry/turning-creatures.md](../registry/turning-creatures.md).

No label above STRONGLY INFERRED is assigned here. Where a source file carries a stronger label it is quoted as "source label: ..." in the Source, Finding or Evidence class cell. Nothing in this dossier was run, loaded or seen in the game, the client or the lab: every result is `not tested`, and anything not seen in the original client is `TEST ONLY / NOT TESTED LIVE`. Allowed evidence classes here: `CURRENT CIMMERIA IMPLEMENTATION`, `STRONGLY INFERRED`, `RECONSTRUCTED`, `UNRESOLVED`. A C15 class copied from a source doc is quoted from that doc and attributed to it; this dossier does not re-search.

Scope: template 79 (spawn 14320, Debug Area world 1300). Lineup template 1570 (spawn 14030, a passive display actor on the same body and set) appears as a pointer row in § 1 and in the stage table, not as its own dossier.

Path key (all repo-relative): `S/` = `db/resources/`; `L/` = `docs/analysis/npc-combat-master/`; `F/` = `docs/reverse-engineering/findings/`. Row form: Field, Finding, Source, Evidence class, C15 class. "Assets findings" = `F/straegis-titan-assets.md`.

## 1. Identity and original role (§ 5.1)

| Field | Finding | Source (file:line) | Evidence class | C15 class |
|---|---|---|---|---|
| Template id | 79. Class `mob`, template_name `Straegis Titan`, level 1, interaction type 0, flags 0, has_dynamic_properties true, loot_table_id NULL on the template (loot comes from the spawn row) | `S/Entities/Seed/entity_templates.sql:179` | CURRENT CIMMERIA IMPLEMENTATION | n/a |
| Pointer row: lineup 1570 | `DebugArea Visual Lineup - Straegis Titan`, same body set, components and set 360 as 79; faction 1 (79 has 10); event_set NULL (79 has 570); `display_name` "Straegis Titan #79 BS_MOB_StraegisTitan"; send_tint true | `S/Entities/Seed/entity_templates_debug_area_lineup.sql:457-459` | CURRENT CIMMERIA IMPLEMENTATION | n/a |
| Original template identity | UNRESOLVED. No source names an original template id or its original record. Searched: `S/Entities/Seed/entity_templates.sql`, `S/Worlds/Seed/spawnlist_debug_area_creatures.sql` (header says "79 is the real Straegis Titan", which is the seed's own wording), `L/registry/roster-owners.md`, `L/audit/creatures-mechanicals.md`, the assets findings; grep `Titan`. The 2009 server data is not read here | `S/Worlds/Seed/spawnlist_debug_area_creatures.sql:3` | UNRESOLVED | not searched exhaustively |
| Original name | Client text "Straegis Titan" for name_id 7135, matching the template; text key `DN_Mb_Straegis_Titan_Boss_Anima_40-42`, archive line 53324. Seed `name` column is NULL | `F/npc-name-ids.md:109`, `:123`, `:159`; `S/Entities/Seed/entity_templates.sql:179` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED text) | confirmed original asset (per `F/npc-name-ids.md` § NY-53f: "in the shipped archive") |
| Display name | name_id 7135, "Straegis Titan". Not a name problem; its missing combat text is the refusal for abilities 3500-3503 (a § 4 and § 10 matter) | `F/npc-name-ids.md:109`, `:159` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED text) | confirmed original asset (per `F/npc-name-ids.md` § NY-53f) |
| Creature or species class | `mob`; roster category `mechanical`; body class walker, multi-legged (seven leg controllers, four inner rings, per the rig reading) | `S/Entities/Seed/entity_templates.sql:179`; `L/registry/roster-owners.md:130`; `L/registry/turning-creatures.md:239`; `L/re/straegis-articulation.md:207-208` | CURRENT CIMMERIA IMPLEMENTATION (class and category); STRONGLY INFERRED (rig reading, from bone names) | n/a |
| Faction and alignment | Faction 10, alignment 0 on template 79. The original values are not compared here | `S/Entities/Seed/entity_templates.sql:179` | CURRENT CIMMERIA IMPLEMENTATION | n/a |
| Archetype | Mechanical walker, owner NM-E05, disposition `audit`, tag `set-360`. Original archetype beyond that: UNRESOLVED. Searched: `L/registry/roster-owners.md`, `L/audit/creatures-mechanicals.md` (§ 79), `L/re/titan-restoration.md`; no source gives an original tactical archetype | `L/registry/roster-owners.md:130`; `L/audit/creatures-mechanicals.md:137-139` | CURRENT CIMMERIA IMPLEMENTATION (archetype tag); UNRESOLVED (original) | n/a |
| Intended gameplay role | A single large melee-and-ranged boss-style target with a 50% phase change and a tasker pair (Create and Detonate). Reconstructed kit 3500-3503 in set 360. Original role is not evidenced beyond the name key | `L/audit/creatures-mechanicals.md:139-141`; `S/Entities/Seed/entity_templates.sql:178`; `F/npc-name-ids.md:123` | RECONSTRUCTED (kit); STRONGLY INFERRED (role, from the name key "Boss_Anima" and the 50% phase, the 50% phase is NM-D06 row 13, as cited in `L/audit/creatures-mechanicals.md:141`) | n/a |
| Hostility class | Aggressive: the creature-range header says the Titan row is aggressive, and the spawn sets no `aggression_override` (NULL, so the template default applies) | `S/Worlds/Seed/spawnlist_debug_area_creatures.sql:8-10`; `L/debug-area/spawn-registry.md:87` | CURRENT CIMMERIA IMPLEMENTATION | n/a |
| Original placement | UNRESOLVED. No source names an original map placement for the Titan. The assets findings leave "does any map placement give the Titan a draw scale" to NX-05. Searched: the creature, lineup and roster spawn seeds, `L/debug-area/spawn-registry.md` and `layout-proposal.md`, the assets findings § Open questions; grep `Titan` | `F/straegis-titan-assets.md:183` | UNRESOLVED | not searched exhaustively |
| Current placement | Spawn 14320 at (540, 16.62, -710), heading -2.2866, world 1300, tag `DebugArea_NT_Titan`, respawn_secs 30, loot_table_id 40 (the crystal drop, RECONSTRUCTED, D-NX8). Stationary lineup copy: spawn 14030 (1570) at (368.50, 6.58, -922.00), heading 0.0, tag `DebugArea_VisualLineup_79`, is_stationary true, in the open court | `S/Worlds/Seed/spawnlist_debug_area_creatures.sql:12-13`; `S/Worlds/Seed/spawnlist_debug_area_lineup.sql:22`, `:362-363`; `L/debug-area/spawn-registry.md:84` | CURRENT CIMMERIA IMPLEMENTATION (loot row labelled RECONSTRUCTED in the seed) | n/a |
| Encounter membership | None. The spawn is a lone pen, 40 m or more from any other pen, at least 40 m of clearance. No encounter or group row names it. Searched: the three Debug Area spawn seeds and `L/debug-area/layout-proposal.md`; grep `Titan` | `S/Worlds/Seed/spawnlist_debug_area_creatures.sql:5-8`; `S/Worlds/Seed/spawnlist_debug_area_roster.sql:6`; `L/debug-area/layout-proposal.md:168` | CURRENT CIMMERIA IMPLEMENTATION | n/a |
| Missions and scripts | No mission names the Titan in the files searched: the three Debug Area spawn seeds, `L/audit/creatures-mechanicals.md`, `L/registry/roster-owners.md` (grep `Titan`, `StraegisTitan`, `79`). Event set 570 (death sequence 1104, shared by every set-bearing creature template) is on template 79; event sets 1550-1554 for the attack, phase and tasker one-shots are a § 3 matter (T2). Original scripts: UNRESOLVED (2009 server scripts not read; no source in the files above names one) | `S/Entities/Seed/entity_templates.sql:179` (event_set_id 570); `L/audit/creatures-mechanicals.md:139`; `L/audit/creatures-mechanicals.md:18` | CURRENT CIMMERIA IMPLEMENTATION | n/a |
| Rank (normal, elite, boss, special) | UNRESOLVED as an original value. The text key `..._Boss_Anima_...` suggests boss; that is a reading of a name only. Searched: `F/npc-name-ids.md`, the seeds, `L/registry/roster-owners.md`; no rank column exists on the template | `F/npc-name-ids.md:123` | STRONGLY INFERRED (boss, from the key name only) | n/a |
| Parent and clone relationship | 79 has no parent. 1570 is the clone of 79 (comment "source 79 Straegis Titan"): same body set, set 360, name_id 7135; a passive display actor, faction 1, stationary (D-NR4) | `S/Entities/Seed/entity_templates_debug_area_lineup.sql:457-458` | CURRENT CIMMERIA IMPLEMENTATION; STRONGLY INFERRED (lineup mirrors its source, per the seed comment) | n/a |
| Should take part in combat | Yes. Disposition `audit` (not excluded); kit 3500-3503 in set 360 (D-NX3, RECONSTRUCTED); the 50% phase change is preserved | `L/registry/roster-owners.md:130`; `S/Entities/Seed/entity_templates.sql:178-179`; `L/audit/creatures-mechanicals.md:139-141` | CURRENT CIMMERIA IMPLEMENTATION; RECONSTRUCTED (the kit) | n/a |

## 2. Appearance and equipment (§ 5.2)

| Field | Finding | Source (file:line) | Evidence class | C15 class |
|---|---|---|---|---|
| BodySet | `MOB_StraegisTitan.BS_MOB_StraegisTitan`, export 32 in `MOB_StraegisTitan.upk` (4,283,273 B). Holds `BodyMaterials` (3), `Physics`, `RefSkelMesh` only. Seed row `eye_height` 35.15 | `F/straegis-titan-assets.md:23`, `:42`, `:103-114`; `S/Visuals/Seed/body_sets.sql:61` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED); seed row CURRENT CIMMERIA IMPLEMENTATION | confirmed original asset (dossier mapping of assets findings § 1; that doc states no C15 class) |
| BodyComponents | `MOB_StraegisTitan.MOB_StraegisTitan00`, export 31: `BodyVisuals[0]` for `BS_MOB_StraegisTitan`, composite mesh `Mesh_StraegisTitan`, UV slots `Main`, `Crystals`, `StraegisFighter`; `CompositeMaterials`, `BodySockets`, `BodyParticles`, `BodySounds`, `KismetData` all count 0. The seed component matches | `F/straegis-titan-assets.md:41`; `S/Visuals/Seed/body_components.sql:2597`; `S/Visuals/Seed/body_component_visuals.sql:2417` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED); seed rows CURRENT CIMMERIA IMPLEMENTATION | confirmed original asset (dossier mapping of assets findings § 1; that doc states no C15 class) |
| Skeletal meshes | `MOB_StraegisTitan.Mesh_StraegisTitan`, export 39: one LOD (`LODHysteresis` 0.02), one socket. Seed row lists sockets `{Loot}` | `F/straegis-titan-assets.md:46`; `S/Visuals/Seed/skeletal_meshes.sql:781` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED); seed row CURRENT CIMMERIA IMPLEMENTATION | confirmed original asset (dossier mapping of assets findings § 1; that doc states no C15 class) |
| Static meshes | None. The package's 46 exports hold no static mesh; the template `static_mesh` is NULL | `F/straegis-titan-assets.md:23`, `:35-50`; `S/Entities/Seed/entity_templates.sql:179` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED, absence in one package) | confirmed missing from the inspected sources (one package, dossier mapping of assets findings § 1; that doc states no C15 class) |
| Skeleton | No separate skeleton export; the rig lives in the mesh and the AnimSet `StraegisTitan_Anim` (export 29, 104 `TrackBoneNames`): `Origin`, `Main`, `Outer`, `LegControl01-07`, `Leg01-07` with `Leg0xPiece0y` pieces, `AimBone`, `Head`, `inner`, `InnerRing01-04`, `Object10-38` with `BoneNoise*`, `Bone_Heart` | `L/re/straegis-articulation.md:207`; `F/straegis-titan-assets.md:39` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED) | confirmed original asset (dossier mapping of `L/re/straegis-articulation.md` § 5.1; that doc states no C15 class) |
| Materials | `Straegis_Titan00_MI` (export 33; parent `ParentMaterials.Character_D-S-N-T_Tint`; textures `Straegis_Titan00_D`, `_E`, `_N`, `_S`, `_T`, exports 41-45) on slots `Main` and `Loot`. Slots `Crystals` and `StraegisFighter` use the StraegisFighter package's `MB_StraegisFighterCrystals00_MI` (import 20) and `MB_StraegisFighter00_MI` (import 19) | `F/straegis-titan-assets.md:43`, `:49`, `:107-109` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED) | confirmed original asset (dossier mapping of assets findings § 1; two of the three BodyMaterials are imports from the MOB_StraegisFighter package of the same client, and the findings name no other distribution) |
| Armour | n/a: a creature body; no armour slot. The template has no equipment columns set | `S/Entities/Seed/entity_templates.sql:179` (`weapon_item_id` NULL); `F/straegis-titan-assets.md:41` | CURRENT CIMMERIA IMPLEMENTATION | n/a |
| Clothing | n/a: a creature body; the BodyComponent has no clothing slots (UV slots `Main`, `Crystals`, `StraegisFighter` only) | `F/straegis-titan-assets.md:41` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED) | n/a |
| Accessories | n/a: none in the BodyComponent. The `StraegisFighter` UV slot reads as attached fighters, from the slot name only | `F/straegis-titan-assets.md:41`, `:52` | STRONGLY INFERRED | n/a |
| Weapons | None. `weapon_item_id` is NULL; the Titan's attacks come from the reconstructed set 360 (a § 4 matter) | `S/Entities/Seed/entity_templates.sql:179` | CURRENT CIMMERIA IMPLEMENTATION | n/a |
| Weapon attachments | None. The only socket is `Loot`; there is no muzzle or weapon socket, and `Center` and `Muzzle` bone or socket names are an open architect item | `F/straegis-titan-assets.md:47`; `L/re/titan-restoration.md:113` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED, absence) | confirmed missing from the inspected sources (dossier mapping of assets findings § 1, one package; that doc states no C15 class) |
| Body sockets | One: `Loot` on bone `Origin` (export 40, no relative location or rotation). The seed lists socket `{Loot}` and bone name `{Loot}`; the package bone is `Origin`. `GLB_Components` hangs the mission-loot sparkle (`PFX-MissionLoot`) on `Loot` | `F/straegis-titan-assets.md:47`, `:130`, `:158`; `S/Visuals/Seed/skeletal_meshes.sql:781` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED); seed row CURRENT CIMMERIA IMPLEMENTATION | confirmed original asset (dossier mapping of assets findings § 4; that doc states no C15 class) |
| Effect attachments | See § 6. The BodyComponent has no `BodyParticles` (count 0), so no body-mounted effect is attached by data; Heart, Base and Idle have no shipped carrier | `F/straegis-titan-assets.md:41`; `L/re/titan-restoration.md:37` (row 12) | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED) | not searched exhaustively (the per-effect rows are § 6) |
| Missing or incorrect models | (1) The Titan mesh renders fighter geometry with the fighter's textures in slots `StraegisFighter` and `Crystals`; that those show attached fighters is STRONGLY INFERRED from slot names. (2) No model is documented as missing. (3) Whether a spawned Titan shows the mesh in its bind pose is UNRESOLVED (BodySet names no tree, U1) | `F/straegis-titan-assets.md:52`, `:128`, `:179` | STRONGLY INFERRED; UNRESOLVED (bind pose) | available but not activated (dossier mapping of assets findings § 4 and § Open questions: the AnimTree exists and no BodySet field binds it; that doc states no C15 class) |
| Multipart body construction | One skinned mesh. The rig reads as seven leg controllers with loose leg pieces and four inner rings carrying about 29 loose objects around a heart: a rig for parts orbiting a core. Separate parts exist only as bones, not as separate meshes | `L/re/straegis-articulation.md:207-208` | STRONGLY INFERRED (names only) | confirmed original asset (dossier mapping of `L/re/straegis-articulation.md` § 5.1; that doc states no C15 class) |
| Appearance transitions | A damaged phase exists as clips and names, not as a binding: `DTransition` (export 17, 2.7 s), `DIdle1`, `DRunF`, `Str-TitanHeartD`, `Str-TitanIdleD` (no `BaseD`). Not reachable from the tree. Owners: NM-K03 (animation) and NM-K04 (particle). The 50% trigger is STRONGLY INFERRED; the phase change in `titan/phase.rs` spawns nothing today | `L/re/titan-restoration.md:34`, `:38`, `:59-79`; `L/re/mechanical-unfold.md:69` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED for names and counts) | available but not activated (dossier mapping of `L/re/titan-restoration.md` rows 9 and 13; that doc states no C15 class) |
| Combat stance presentation | None. The BodySet has no `BodyStances` and no `AnimationTreeName`; with no stance there is no `Combat`, `MeleeDistance` or `Weapon` value. Whether the `D` set is a stance or a damage phase (F11) is UNRESOLVED from the package (a weak lean to a phase) | `F/straegis-titan-assets.md:112-113`, `:159-163`; `L/re/straegis-articulation.md:206` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED, absence); UNRESOLVED (F11) | confirmed missing from the inspected sources (dossier mapping of assets findings § 4 and § 6; that doc states no C15 class) |

### Size facts (reused by § 7)

| Field | Finding | Source (file:line) | Evidence class | C15 class |
|---|---|---|---|---|
| Scale "35.15" | Not a scale. It is `body_sets.eye_height`: mesh top 3527.3 UU (35.27 m) minus 0.12 m. The client BodySet carries no scale property. The "about 35 m tall" figure comes from the mesh bounds. Any draw scale set by a spawn or actor is UNRESOLVED (NX-05) | `S/Visuals/Seed/body_sets.sql:61`; `F/straegis-titan-assets.md:114`, `:140-142`, `:183` | CURRENT CIMMERIA IMPLEMENTATION (the column); STRONGLY INFERRED (the derivation, source label: ORIGINAL CLIENT VERIFIED bounds) | confirmed original asset (bounds, dossier mapping of assets findings § 4; that doc states no C15 class) |
| Mesh bounds | X -1926.6 to 1774.1 (37.0 m), Y -1750.8 to 1272.9 (30.2 m), Z 39.8 to 3527.3 (34.9 m); extent (1850.36, 1511.84, 1743.72), sphere radius 2958.05 UU. The +Y forward axis cannot be read from the skeleton | `F/straegis-titan-assets.md:132-140`; `F/creature-body-extents.md:76` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED) | confirmed original asset (dossier mapping of assets findings § 4; that doc states no C15 class) |
| Client collision cylinder | Radius 34 UU (0.34 m), half-height 78 UU, the `Default__Pawn` script default. The effective radius is UNRESOLVED: the native apply may overwrite it with a size from mesh bounds | `L/re/collision-radii.md:143`; `L/re/titan-restoration.md:13` | UNRESOLVED (effective radius); STRONGLY INFERRED (default, source label: ORIGINAL CLIENT VERIFIED) | unresolved |
| Physics box | One `RB_BodySetup` (export 38) on bone `Leg01`: 834.711 x 617.691 x 2094.36 UU (8.3 x 6.2 x 20.9 m), half-widths about 4.2 m (X) and 3.1 m (Y). What it collides with, and its frame, are UNRESOLVED | `F/straegis-titan-assets.md:144-147`; `L/re/body-dimensions.md:132` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED numbers); UNRESOLVED (use) | confirmed original asset (dossier mapping of assets findings § 4; that doc states no C15 class) |
| Reach | 7.2 m = 3.0 m + the 4.2 m box half-width; seeded as `reach_m` 7.2 for template 79 (D-NY13, NX-32c). Owners NM-B03, NM-B04 | `S/Entities/Seed/npc_melee_reach.sql:6-7`; `L/re/titan-restoration.md:39` | STRONGLY INFERRED (the 7.2 m figure); CURRENT CIMMERIA IMPLEMENTATION (the row) | n/a |
| Proxy size | 925.18 UU (9.25 m) appearance proxy size, same caveat, TEST ONLY / NOT TESTED LIVE | `L/re/appearance-proxy-size.md:140` | STRONGLY INFERRED | n/a |

## 3. Animation inventory (§ 5.3)

PENDING (NM-D34-T2)

## 4. Abilities and attacks (§ 5.4)

PENDING (NM-D34-T3)

## 5. Sound (§ 5.5)

PENDING (NM-D34-T3)

## 6. Effects (§ 5.6)

PENDING (NM-D34-T2)

## 7. Stats and gameplay values (§ 5.7)

PENDING (NM-D34-T3)

## 8. Turning and locomotion

| Field | Finding | Source (file:line) | Evidence class | C15 class |
|---|---|---|---|---|
| Body class | Walker, multi-legged (template 79, lineup 1570). Rig: `Leg01-07`, `LegControl01-07`. AnimTree `MOB_StraegisTitan_Animtree` [30]: `BlendBySpeed` [12] to Idle (`BlendList` [13], `sIdle1` 2.667 s), Walking (`sWalkF` 2.0 s), Running (`sRunF` 2.0 s) | `L/registry/turning-creatures.md:239-242`, `:262`; `L/re/straegis-articulation.md:209` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED for the tree; the class choice is the registry's) | confirmed original asset (dossier mapping of `L/re/straegis-articulation.md` § 5.1; that doc states no C15 class) |
| Rotation rate | `RotationRate` 20000 (109.86 degrees per second) from `Engine.u` `Default__Pawn`. The server cap is 20000 units/s (`turn_rate.rs`, as the registry cites it) and is the only turn rate the client sees. Whether the client applies the pawn value to a remote NPC is UNRESOLVED (U5); STRONGLY INFERRED that it does not, because the turn it draws is `SGWAvatarFilter`'s extrapolation of the yaw rows | `L/re/titan-restoration.md:14`, `:127`; `L/registry/turning-humanoid.md:45`, `:135`; `L/registry/turning-creatures.md:262` | STRONGLY INFERRED (source label for the 20000 default: ORIGINAL CLIENT VERIFIED); UNRESOLVED (U5) | n/a |
| Whole mesh or part | Whole pawn. `AimBone` exists only as a bone name in the AnimSet; no aim node or SkelControl uses it (source label: ORIGINAL CLIENT VERIFIED, absence, search S-1 and S5) | `L/registry/turning-creatures.md:244-245`; `L/re/straegis-articulation.md:211`, `:287` | STRONGLY INFERRED | confirmed missing from the inspected sources (per `L/re/straegis-articulation.md` § 10, S-1) |
| Turn-in-place clips | None. The AnimSet's twelve sequences are `sIdle1`, `sWalkF`, `sRunF`, `DMelee_FINAL`, `DRAttack_FINAL`, `sHit`, `Death`, `DTransition`, `CreateTasker`, `DentonateTasker_FINAL`, `DIdle1`, `DRunF`; none is a turn clip, and no turn node, control or flip name exists in any Straegis package. A flip inside the undecoded clips is UNRESOLVED (bone tracks never sampled) | `F/straegis-titan-assets.md:23`, `:153`; `L/re/titan-restoration.md:28-38`; `L/re/straegis-articulation.md:250`, `:287-288`, `:293` | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED, absence by name); UNRESOLVED (flip inside clips) | confirmed missing from the inspected sources (per `L/re/straegis-articulation.md` § 10, S-1 and S-2) |
| Original-intent recollection | A developer recalled Straegis turning 180 degrees by flipping parts (SGW-H05-h1). Retrospective developer recollection; capped at STRONGLY INFERRED and it raises no label. Against the assets: not in the inspected build | `L/registry/historical-evidence.md:142` (C18 class: Retrospective developer recollection); `L/re/straegis-articulation.md:250`, `:287-288` | STRONGLY INFERRED | confirmed missing from the inspected sources (per `L/re/straegis-articulation.md` § 10, S-1 and S-2; a flip inside the undecoded clips stays UNRESOLVED) |
| Rotation rule | Rotate the whole pawn; the server cap of 20000 units/s is the only turn rate the client sees. Same rule as the Fighter. A "never rotate" or "part-turn" rule would be RECONSTRUCTED and none is made here | `L/registry/turning-creatures.md:262`; `L/re/straegis-articulation.md:278` | STRONGLY INFERRED | n/a |
| AnimTree source (runtime) | UNRESOLVED. `BS_MOB_StraegisTitan` has no `AnimationTreeName`. The turning-humanoid registry reads an absent property as the `Default__BodySet` value `SGWAnimTrees.AvatarAnimTree` (STRONGLY INFERRED), which would give the Titan the Avatar tree; titan-restoration assumes none. Settled by a lab read of BodySet `+0x74` (U2, probe line for NM-V03) and the NX-07 code path; owners NM-V03 and NM-K02. Searched: the two registries, the assets findings § 4, titan-restoration U2; grep `AnimationTreeName` | `L/registry/turning-creatures.md:243`; `L/registry/turning-humanoid.md:53`, `:188`; `L/re/titan-restoration.md:124`; `F/straegis-titan-assets.md:128` | UNRESOLVED | not searched exhaustively (per `L/registry/turning-creatures.md` § 2.15) |

## 9. Aggro presentation

PENDING (NM-D34-T3)

## 10. Issues (§ 5.8)

PENDING (NM-D34-T4)

## 11. Contract C17 stages

PENDING (NM-D34-T4)

## 12. Completion disposition

PENDING (NM-D34-T4)

## 13. Deficiency table

PENDING (NM-D34-T4)

## Open items

PENDING (NM-D34-T4)
