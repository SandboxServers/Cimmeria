# NM-H04b: directional cover, cover modifiers and the cover indicator

**DOCS ONLY / NOT TESTED IN GAME.** Static reading only: the original UnrealScript text embedded in the client's `Engine.u` and `SGWGame.u` (read from scratchpad copies), the stock UI Lua, layouts and imagesets, `Config\AnimMap.xml`, the legacy Python under `deprecated/python/`, the `.def` files, the seeds, and the repo's RE findings. No lab, no x64dbg, no client launch, no client bytes copied. The Ghidra MCP had no running instance and headless Ghidra was not run, so every "native function not located" row below is UNRESOLVED, not absent. No code, seed or wire change.

Spec: [NM-H04b](../work-packets-final.md#nm-h04b-directional-cover-cover-modifiers-and-the-cover-indicator-re). Sibling: NM-H04a (group tactics). Consumer: NM-H04c (specification, gated on D-NM45).

Evidence classes (C2): ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Each claim also carries a status label. "Original asset verified" and "Original behavior verified" mean read from a shipped file, never seen running. Each search result carries exactly one of the ten C15 classes of `work-packets-ad4c.md:17`: `confirmed original asset`, `original asset in another distribution`, `available but incorrectly bound`, `available but not activated`, `incompatible with the current body or client build`, `not found by the searches performed`, `not searched exhaustively`, `confirmed missing from the inspected sources`, `reconstructed`, `unresolved`.

The developer recollection SGW-H02 1:08:07 ("directional and partial, not snap-to-cover") is a retrospective recollection (C18). On its own it earns at most STRONGLY INFERRED; every row below that agrees with it cites a shipped file instead.

## Trees searched

| Tree | Path (local, not in git) | Read for | Note |
|---|---|---|---|
| QA | `SGW\Stargate Worlds-QA\Working\SGWGame` | `FRScript\Engine.u`, `FRScript\SGWGame.u` (embedded script text), `Content\UI\**` (93 Lua files, layouts, imagesets, scheme), `Config\AnimMap.xml`, `Content\XML\SystemOptions.xml`, `Content\XML\BindableActions.xml` | Primary tree |
| Launcher install | `SGW\Client\game\Working\SGWGame` | Hash check only | `Engine.u`, `SGWGame.u`, `SelfStatus.lua`, `Target.lua`, `UnitFrames.lua` are byte-identical (SHA-256) to QA |
| Editor download | `SGW\Editor-download\extracted\SGWGame` | `Content\UI\**` keyword scan | Same cover-bearing UI files as QA. Its `Development\Src\SGWGame\Classes\*.uc` is a later UE3 port overlay (`Src\README_SGW_PORT.md`), **not** original; it is not cited |
| Repo | `deprecated/python/`, `entities/defs/`, `db/resources/`, `crates/`, `docs/` | Legacy, `.def`, seeds, current server, prior findings | |

The asset-tree register (C15a, `re/asset-trees.md`) is not on `main`. Where only QA was read, the C15 status is `not searched exhaustively` unless the row says otherwise.

## Premise correction

The spec says "nothing applies cover to hits". That is out of date. Since NA32 the server applies a flank-aware cover damage reduction:

- `crates/cell-combat/src/cell/abilities/damage_apply/cover_roll.rs:27` (`resolve_cover`) calls `cover_damage::cover_reduction` (`crates/cell-combat/src/cell/combat/damage/cover_damage.rs:136`).
- The band is 10-60 % (`COVER_MIN_PCT` line 46, `COVER_MAX_PCT` line 48), per node from `COVER_RATING` (line 69), by the owner rule D-NA15a ([combat-system.md](../../../gameplay/combat-system.md), NA32 section).
- Flank: `crates/cell-world/src/cell/space_manager/cover_hit.rs:99` (`cover_standing_node`, reached from `cover_standing` at :86) uses `is_flanked` (`crates/cell-cover/src/cell/cover/scoring.rs:186`).

CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed is **not** claimed: this is read from code. Every number in that path is RECONSTRUCTED (owner rule), not original data. This packet proposes no new value (H04b-2).

## Verdict

| Question | Short answer | Class / label |
|---|---|---|
| Q1 cover data | Cover is a per-node mesh actor (`SGWSpecCoverNode` + `SGWCoverNodeComponent`) graded by **height** (Low, Mid, High, LOS) and **quality** (Good, Better, Best, None), with a facing and width. The full UE3 `CoverLink` system ships in `Engine.u` but neither map checked bakes one (two maps only; other maps not searched exhaustively). Postures are Stand and Crouch only; no lean, peek or blind-fire animation is mapped | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Q1 directional | The HUD draws each nearby node as an arc of angles and asks the cover height **per attacker and defender pair**. The HUD arcs are directional (verified); that the height is per attacker is STRONGLY INFERRED | ORIGINAL CLIENT VERIFIED / Original behavior verified (Lua); native UNRESOLVED |
| Q2 hit resolution | No formula or constant survives. What survives is the **unit**: cover is QR (`coverQRModifier`, `coverAccuracy`, `coverDefense`, `crouchingAccuracy`, `crouchingDefense`). Flank and rear exist only as an **ability position requirement** (CAS), not as a damage term. No weapon-type term | EARLIEST LEGACY DATA (names, units, `alias.xml`; position requirement, `enums.py`) / UNRESOLVED (values) |
| Q3 indicator | Four-state cover image on the self and target frames, a three-node cover ring on the self status, hostile cover cursors and pet cover text. Driven by `getUnitCoverHeight`, a native Lua function whose source (client cover nodes or server-set entity state) is UNRESOLVED; three interaction flags (`INT_Attackable_In_*_Cover`) are the only server-side input known (the natives' inputs are UNRESOLVED) and nothing sets them now | ORIGINAL CLIENT VERIFIED (Lua calls) / UNRESOLVED (who computes, until G4) |
| Q4 NPC cover | The legacy Python has fields and RPCs (`useCover`, `CombatStance`, `reserveCoverSlot`) and an empty `SGWCoverSet` stub. No selection logic survives. The current `cell-cover` AI is a reconstruction | EARLIEST LEGACY DATA / CURRENT CIMMERIA IMPLEMENTATION |

## Q1 Cover data in the client

### 1a. Actor classes in map packages

| Class | Defined in | Key fields | Class / label |
|---|---|---|---|
| `SGWSpecCoverNode` extends `Actor`, placeable | `Engine.u` script text | `CoverNodeComponent`; deprecated `CoverHeight`, `CoverQuality` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `SGWCoverNodeComponent` extends `StaticMeshComponent` | `Engine.u` | `ECoverHeight {HEIGHT_Low, HEIGHT_Mid, HEIGHT_High, HEIGHT_LOS, HEIGHT_Max}`, `ECoverQuality {QUALITY_Good, QUALITY_Better, QUALITY_Best, QUALITY_None, QUALITY_Max}`, `CoverHeight`, `CoverQuality`, `CoverWidth` (float), `CoverSet` (string; ties to `SGWCoverSet.def`) | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `StaticMeshActor.CoverNodeArray` (Pattern B), `SGWActorFactoryCoverNode` | `Engine.u` | Groups of components on a prefab mesh | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `CoverLink` extends `NavigationPoint`, `CoverSlotMarker`, `CoverGroup`, `CoverReplicator`, `SeqAct_ModifyCover`, `SeqAct_UpdateDynamicCover` | `Engine.u` | Stock UE3 cover: `CoverSlot` with `FireLinks`, `ExposedFireLinks`, `bLeanLeft/Right`, `bAllowCoverSlip`, `MantleTarget`, `TurnTarget`; `ECoverAction` (`CA_LeanLeft/Right`, `CA_PopUp`, `CA_BlindLeft/Right/Up`, `CA_PeekLeft/Right/Up`, `CA_StepLeft/Right`); `ECoverType {CT_None, CT_Standing, CT_MidLevel}`; `IsExposedTo`, `HasFireLinkTo` | ORIGINAL CLIENT VERIFIED / Original asset verified |

Counts for two maps, from [cover-world-placement.md](../../../reverse-engineering/findings/cover-world-placement.md) (offline package copies, D-NM33):

| Map | World | `SGWCoverNodeComponent` exports | Pattern | Class / label |
|---|---|---|---|---|
| Castle_CellBlock | 12 | 236 in 5 chunks | All Pattern A (`SGWSpecCoverNode`) | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Castle | 8 | 3,788 in 31 of about 144 chunks | 3,780 Pattern A, 8 Pattern B | ORIGINAL CLIENT VERIFIED / Original asset verified |

`CoverLink` actors: 0 baked in either map; the finding records `ACoverLink` as a runtime-spawned client class (C15 confirmed missing from the inspected sources for those two maps, per that finding). No coordinates are reproduced here.

The client RTTI also holds `ACoverLink` (`0x01dc6c7c`), `ASGWSpecCoverNode` (`0x01dd5014`) and `USGWCoverNodeComponent` (`0x01dd5dfc`) (prior Ghidra session; [cover-system.md](../../../reverse-engineering/findings/cover-system.md)). ORIGINAL CLIENT VERIFIED / Original asset verified.

### 1b. Cover rays and traces in the client code

| Item | Address or file | What it does | Class / label |
|---|---|---|---|
| Cover-node mesh spawner | `0x00904d80` | Spawns `SGW_Cover.CoverNode`, writes one of four floats per height (0.71, 1.067, 1.524, 2.524 m). Geometry, not a combat modifier ([combat-formulas-client-evidence.md](../../../reverse-engineering/findings/combat-formulas-client-evidence.md) E6) | ORIGINAL CLIENT VERIFIED / Original behavior verified |
| Cover space tree | `FUN_01608820`, `FUN_0160c3b0`, `FUN_01609760`; `CoverInfo_UpdateCover` `0x00e71710` | Client-side spatial lookup of nearby nodes | STRONGLY INFERRED / Strongly inferred (prior session names) |
| `CoverLink` exposure tests | `Engine.u`: `COVERLINK_ExposureDot`, `COVERLINK_EdgeCheckDot`, `COVERLINK_EdgeExposureDot`, `IsExposedTo`, `GetSlotViewPoint`, `LeanTraceDist=64` | Stock UE3 dot-product exposure and lean traces. Unused by SGW maps (no baked `CoverLink`) | ORIGINAL CLIENT VERIFIED (code) / STRONGLY INFERRED (unused) |
| `getUnitCoverHeight` native | String `0x01955658`, error string `0x0193fbb8` | Implementation **not located**. Whether it traces, or reads the node's facing and height, is unknown | UNRESOLVED / Unresolved (C15 not searched exhaustively: Ghidra MCP down, headless not run) |
| `getCoverAngles`, `getCoverNode`, `getCoverCount`, `updateCover` natives | Called from `SelfStatus.lua` | Not located | UNRESOLVED / Unresolved |

### 1c. Posture

| Item | Evidence | Class / label |
|---|---|---|
| Stand and Crouch postures | `Config\AnimMap.xml` (305 lines) maps per mesh a `Stand` and a `Crouch` set (crouch walk, idle, death, hit, stun). `SGWGame.u`: `SGWAnim_BlendByPosture`, `SGWAnim_TransitionByPosture`, `SGWAnim_TransitionByStance`, `CrouchToStand`, `StandToCrouch`, `Crouched`. Legacy `enums.py:137` `POSTURE_Crouching=1`, `:178` `BSF_Crouching=2` | ORIGINAL CLIENT VERIFIED / Original asset verified; legacy `enums.py` items: EARLIEST LEGACY DATA |
| Lean, peek, blind-fire animations | None in `AnimMap.xml`; the `CA_Lean*`/`CA_Peek*`/`CA_Blind*` names exist only in the stock `CoverLink` enum | ORIGINAL CLIENT VERIFIED / Original asset verified (C15 not found by the searches performed, QA tree) |
| Cover blend node | `SGWGame.u` `SGWAnim_BlendByCover extends SGWAnim_BlendList`, one field `SGWGamePawnOwner`; native tick commented out in the cpptext; RTTI `0x019e557c`, `vfunc_0` stub `0x00e90c60` | ORIGINAL CLIENT VERIFIED (class) / UNRESOLVED (what its children were) |
| Auto-crouch in cover | `SystemOptions.xml` lines 744-746: `autoCrouch`, "Automatically crouch when entering cover and stand when leaving cover"; `BindableActions.xml:116` `Event_Action_Crouch` | ORIGINAL CLIENT VERIFIED / Original asset verified |

Reading: cover in SGW is "stand near a node, optionally crouch", not a snap-to-wall pose. This agrees with the SGW-H02 recollection but rests on the files above. STRONGLY INFERRED / Strongly inferred.

### 1d. The extra items

| Item | Original evidence | Class / label |
|---|---|---|
| Partial versus stronger cover | Two axes: height (Low < Mid < High; LOS blocks sight) and quality (Good < Better < Best). The HUD colours height (Low orange, Mid yellow, High green, LOS white; `SelfStatus.lua` settings). Shipped data denominates cover in QR (ability 1487 "Ignores 2 QR of Cover", effects 4996 and 1786; ability 1884 effect 4995 "+1 QR Cover Penetration") | ORIGINAL CLIENT VERIFIED (grades, from the actor classes) / CURRENT CIMMERIA IMPLEMENTATION (the QR wording, from seed text) / UNRESOLVED (how much each grade is worth) |
| Line of sight | `HEIGHT_LOS` exists and tags 4 nodes; LOS and flank condition feedback text exists (`ErrorStrings.pak`, per [combat-formulas-client-evidence.md](../../../reverse-engineering/findings/combat-formulas-client-evidence.md) E8); `SGWMob.def:59-63` `cullLOSBlockers` | ORIGINAL CLIENT VERIFIED (`HEIGHT_LOS`, feedback text) / EARLIEST LEGACY DATA (`SGWMob.def` `cullLOSBlockers`); zero LOS mentions in 3,216 effects: CURRENT CIMMERIA IMPLEMENTATION (seed) |
| Incoming attack direction | `SelfStatus.lua:47-82` `onUnitCombat` records `getAngleOfApproach(EffectSource, Player)` per hostile hit and drives a damage-direction indicator (DDI blips, quarter flashes, `ShowDDI`/`ShowQDDI` default false). Display only | ORIGINAL CLIENT VERIFIED / Original behavior verified |
| Directional cover | `getCoverAngles(Unit.Player, i)` returns two headings per node; the ring material takes `CoverRotation`, `CoverRange`, `PlayerRotation`. `getUnitCoverHeight(defender, attacker)` takes a pair, so the same node can cover against one attacker and not another | arc drawn per node, pair passed to the native: ORIGINAL CLIENT VERIFIED (Lua); the native using the attacker's bearing: STRONGLY INFERRED |
| Flank and rear | Legacy `enums.py:289-293` `CAS_POSITION_FRONT 0, FLANK 1, REAR 2, ABOVE 3, BELOW 4`; `common/Constants.py:92-100` front and rear cones of 0.785 rad (45 deg), above tangent 1.732, entity height 2.5, close distance 5; `cell/SGWSpawnableEntity.py` ~326-352 classifies above/below, then front, rear, else flank; `enums.py:839-858` `CONDITION_FEEDBACK_PositionCheck(Not)Front/Flank/Rear/Above/Below` | EARLIEST LEGACY DATA / Original asset verified |
| Firing while moving | No cover or posture gate on firing found in the script text, Lua or legacy Python | UNRESOLVED / Unresolved (C15 not found by the searches performed) |
| Moving between cover | Only the stock `CoverLink` slip and mantle (`bAllowCoverSlip`, `CoverSlipReachSpec`, `MantleTarget`), unused by SGW maps. Legacy `enums.py:1164-1170` `MOB_MOVEMENT_Cover=0` is an NPC movement mode | ORIGINAL CLIENT VERIFIED (stock `CoverLink`) / STRONGLY INFERRED (unused) / EARLIEST LEGACY DATA (`enums.py` `MOB_MOVEMENT_Cover`) |

## Q2 Cover in hit resolution

Read: [combat-formulas-client-evidence.md](../../../reverse-engineering/findings/combat-formulas-client-evidence.md) (Q2, Q7), [combat-formulas-game-data-evidence.md](../../../reverse-engineering/findings/combat-formulas-game-data-evidence.md), `stat-scaling-formulas.md`, the effect and ability seeds, `alias.xml`, `.def` files, and the legacy `AbilityManager.py`.

| Term | Original evidence | Value known? | Class / label |
|---|---|---|---|
| `coverQRModifier` (stat 48) | `alias.xml:216` "increases both attack and defend QR while behind cover by 1 per point" | Unit only | EARLIEST LEGACY DATA / Original asset verified (`entities/defs/alias.xml`, repo copy) |
| `coverAccuracy` (66) | `alias.xml:234` "+0.01 QR" per point vs a target in cover; "Cover Penetration" abilities 1450 (effect 1741), 2130 (2895) raise it (seed text, CURRENT CIMMERIA IMPLEMENTATION) | Unit only | EARLIEST LEGACY DATA / Original asset verified (`entities/defs/alias.xml`, repo copy) |
| `coverDefense` (67) | `alias.xml:235` "-0.01 QR" per point for a player in cover; Cover Stance 1451 (effect 4565, +100; remove 1742) (seed text, CURRENT CIMMERIA IMPLEMENTATION) | Unit only | EARLIEST LEGACY DATA / Original asset verified (`entities/defs/alias.xml`, repo copy) |
| `crouchingAccuracy` (68), `crouchingDefense` (69) | Legacy `enums.py:336-339`; ability 1452 "+100 Crouching Defense" invokes 1743 "+200 CoverDefense" (seed text, CURRENT CIMMERIA IMPLEMENTATION) | Unit only | EARLIEST LEGACY DATA (stat names, `enums.py`) / CURRENT CIMMERIA IMPLEMENTATION (ability and effect text, seed) |
| Node height and quality to QR | No table anywhere searched | No | UNRESOLVED / Unresolved (C15 not found by the searches performed: client strings, `.u`, Lua, seeds, legacy) |
| Legacy QR math | `cell/AbilityManager.py:206` TODO "tracking, stabilization, coverQR, coverAcc/Def": the legacy server never wrote it | No | EARLIEST LEGACY DATA / Original asset verified |
| Flank or rear damage bonus | None. Flank and rear appear only as the ability `positions` requirement: `common/defs/Ability.py` ~58-63 parses it (default 31, all positions); `AbilityManager.py` ~490-497 maps the feedback codes; enforcement at `AbilityManager.py:567` | No such term | EARLIEST LEGACY DATA / Original asset verified (C15 not found by the searches performed for `flank`, `behind`, `backstab` in `Engine.u`, `SGWGame.u`) |
| Ability positions in seeds | `db/resources/Abilities/Seed/abilities.sql`: 12 rows `{CAS_POSITION_FRONT}`, 1 row `{CAS_POSITION_REAR,CAS_POSITION_ABOVE}` (line 12, ability 471 `TestMineExplode`), no FLANK row | Data | CURRENT CIMMERIA IMPLEMENTATION (seed text, a reconstruction); the legacy default 31 in `Ability.py` is EARLIEST LEGACY DATA |
| Weapon type | No cover term keyed on weapon type, damage type or range in any source read | None found | UNRESOLVED / Unresolved (C15 not found by the searches performed) |
| AoE versus cover | Not answered by the client ([combat-formulas-client-evidence.md](../../../reverse-engineering/findings/combat-formulas-client-evidence.md) Q7) | No | UNRESOLVED / Unresolved |

Reading: the original designers expressed cover as QR shifts in both directions (the defender's cover defense, the attacker's cover accuracy, and `coverQRModifier` for both while in cover). The base value per height and quality is lost. STRONGLY INFERRED / Strongly inferred.

Current server: the NA32 path ([premise](#premise-correction)) reads `COVER_DEFENSE` and `COVER_QR_MODIFIER` (`cover_damage.rs:145-148`) and attacker cover QR (`attacker_cover_qr`, line 161); `COVER_PCT_PER_QR` and the per-node table are RECONSTRUCTED. `CROUCHING_ACCURACY` and `CROUCHING_DEFENSE` exist only as stat names (`cell-console` stats, `stat_buff/mod.rs:91`); no combat read. The ability `positions` check has no match in `crates/` (C15 not found by the searches performed). CURRENT CIMMERIA IMPLEMENTATION / Not tested.

## Q3 The client cover indicator

| Element | File and lines (QA tree) | Driven by | Class / label |
|---|---|---|---|
| Self cover image (none, low, mid, high) | `UI\Core\SelfStatus\SelfStatus.lua:155-164` calls `getUnitCoverHeight(Unit.Player, Unit.Target)` on player or target change; `setPlayerCover` lines 238-243 toggles `SelfStatus_NoCoverImage`, `LowImage`, `MidImage`, `HighImage` for -1, 0, 1, 2 | Native Lua call | ORIGINAL CLIENT VERIFIED / Original behavior verified |
| Target-frame cover image | `UI\Core\Target\Target.lua:6-21` `getUnitCoverHeight(Unit.Target, Unit.Player)` to `UnitFramesMod.setCoverForFrame`; `UnitFrames.lua:398-404` (`NoCoverImage` -1 .. `HighCoverImage` 2); `UnitFrame.layout:101-128` | Native Lua call | ORIGINAL CLIENT VERIFIED / Original behavior verified |
| Cover ring (up to 3 nodes) | `SelfStatus.lua` `onPreRender`: `updateCover`, `getCoverCount`, `getCoverAngles`, `getCoverNode(...).height`; material params on `CoreMaterial_CoverNode_1..3`; `SelfStatus.layout` "Cover Indicator Frame", `SelfStatus_CoverNodeMat_1..3`; `TaharezLook.scheme:118-120` maps them to `UI_CoverIndicator_MI` | Native Lua calls | ORIGINAL CLIENT VERIFIED / Original behavior verified |
| Imageset art | `CoreWidgets_2.imageset:153-155` `Cover_Indicator`, `Cover_Indicator_OutterRing`; `Icons.imageset:63` `Icon_RemoveCover` | Static | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Hostile cover cursors | `MouseCursors.imageset:21-23` `HostileCoverGood/Normal/PoorCursor`, all 1x1 placeholders | Unknown binding | ORIGINAL CLIENT VERIFIED (names) / UNRESOLVED (use) |
| Pet cover text | `UI\Core\Pet\PetContainer.layout:26-40` good, medium, poor cover | Unknown binding | ORIGINAL CLIENT VERIFIED (names) / UNRESOLVED (use) |
| Interaction flags | Legacy `enums.py:653-655` `INT_Attackable_In_Good/Normal/Poor_Cover`; [interaction-flags.md](../../../content/interaction-flags.md) records them as "auto-set by combat system" | Server interaction bits | EARLIEST LEGACY DATA / Original asset verified |
| Prior note | [npc-target-frame-inputs.md](../../../reverse-engineering/findings/npc-target-frame-inputs.md) lines 23, 53 | | Cross-reference |

Who sets it:

- The height images and the ring come from client natives (`getUnitCoverHeight`, `getCoverAngles`); the Lua passes only unit handles. What those natives read (the client's own cover nodes, or entity state the server sets) is UNRESOLVED until G4 is traced. ORIGINAL CLIENT VERIFIED (the Lua calls) / UNRESOLVED (the source).
- Whether the native computes from the client's own cover space (`CoverInfo_UpdateCover`, the `covernodes_*.pak` cache) or from server-sent state is not proven, because the native is not located. Two server-side facts point to the original server also evaluating cover: `SGWMob.def:44` `bCoverFromTarget` (comment: player's cover state against the current target; `CELL_PRIVATE`, so a mob-side AI flag) and the three `INT_Attackable_In_*_Cover` bits 'auto-set by combat system'. Neither shows what the indicator reads. UNRESOLVED.
- The `HostileCover*` cursors and pet cover text are the likely consumers of the three `INT_Attackable_In_*_Cover` server flags. STRONGLY INFERRED / Strongly inferred; the binding is UNRESOLVED.
- Current server: the constants exist (`crates/entity/src/interaction_flags.rs:90-94`, 163-220) but nothing sets them (C15 not found by the searches performed in `crates/`). CURRENT CIMMERIA IMPLEMENTATION / Not tested.

## Q4 NPC cover selection, entry and exit

| Item | Original (legacy, `.def`) | Current server | Class / label |
|---|---|---|---|
| Per-NPC cover use | `SGWMob.def:136-140` `useCover` INT8; `:64-73` `CombatStance` INT8 ("whether and how I use cover"), `priorStance` | NM-B14 owns the per-role data | EARLIEST LEGACY DATA / Original asset verified |
| Cover state against the target | `SGWMob.def:44-48` `bCoverFromTarget` (CELL_PRIVATE); `:49-58` `lastCoverMove`, `lastCoverCheck` | `cover_hit.rs:86` `cover_standing` | EARLIEST LEGACY DATA / CURRENT CIMMERIA IMPLEMENTATION |
| Selection | No algorithm survives. `cell/SGWMob.py:185` TODO about cover in target selection; `cell/SGWCoverSet.py` is a 6-line empty stub | `crates/cell-cover/src/cell/cover/scoring.rs` (`MAX_COVER_DISTANCE` 30 at line 74, `FLANK_PICK_DOT` line 169); `crates/cell-cover/src/cell/cover/types.rs:92` `score_factor` | EARLIEST LEGACY DATA (absence) / RECONSTRUCTED |
| Reservation | `SGWCoverSet.def:35-72` `reservedCoverNodes`, `publicReservationData`, `reserveCoverSlot`, `releaseCoverSlot`; `SGWMob.def:380-384` `reservedCoverNode`, `:713-719` `onReserveCoverSlot(coverSetId, chunkId, nodeId, slotId, bool)` | `crates/cell-cover/src/cell/cover/reservation.rs:60` `reserve_for_entity`, `:108` `release_slot` | EARLIEST LEGACY DATA (interface) / CURRENT CIMMERIA IMPLEMENTATION |
| Entry (stance) | `SGWMob.def:709-711` `changeStance(INT32)`; GM `SGWGmPlayer.def:307-310` `gmSetMobStance` | `reservation.rs:155` `enter_stance`; `crates/cell-world/src/cell/cover/stance.rs:92` `grant_cover_stance` (constant at :32) grants ability 1451 (effect 4565) | EARLIEST LEGACY DATA / CURRENT CIMMERIA IMPLEMENTATION |
| Exit | Inferred from `releaseCoverSlot`; no exit rule survives | `stance.rs:142` `release_npc_cover`; flank release `scoring.rs:162` `FLANK_RELEASE_DOT` -0.342 (20 deg); `crates/cell-combat/src/cell/service/npc_ai/fight_cover.rs:356` `fire_flank_triggers` | RECONSTRUCTED |
| Peek and fire from cover | None in legacy | `crates/cell-cover/src/cell/cover/peek.rs:109` `find_peek_point`; `fight_cover.rs:252` `blind_in_slot` | RECONSTRUCTED |
| Tuning hooks | `SGWGmPlayer.def:656-682` `regenerateCoverLinks`, `changeCoverWeight(aDistanceWeight, aDefCoverWeight, aOffCoverWeight, ..., aCoverWeight)`, `changeCoverStanceWeight(aStanceName, ...)`; client handlers `0x00c87430`, `0x00c87d00` | Weight names show the original scored distance, defensive cover and offensive cover separately; no weight values survive | ORIGINAL CLIENT VERIFIED (names) / UNRESOLVED (values) |
| Movement mode | `enums.py:1164-1170` `MOB_MOVEMENT_Cover=0` .. `Avoid=6` | `ai_integration.rs:68` `COVER_ARRIVE_RADIUS` 1.5 | EARLIEST LEGACY DATA / RECONSTRUCTED |

Reading: the original shipped the interface for cover-set reservation and stance change, and weighted defensive against offensive cover; the behaviour itself was server Python that is not in the legacy tree. The current `cell-cover` AI fills it in by reconstruction. Group coordination is NM-H04a's, not this packet's.

## Q5 Gap table

Disposition: an existing packet id, a new packet, RECONSTRUCTED (needs D-NM45), excluded with evidence, or blocked. All rows are Not tested in game.

| # | Item | Original | Current (file:line) | Disposition |
|---|---|---|---|---|
| G1 | Node classes and grades | `SGWSpecCoverNode`, `SGWCoverNodeComponent`, height and quality enums (ORIGINAL CLIENT VERIFIED) | `crates/cell-cover/src/cell/cover/types.rs:19`, `:47` (High 1.52 m) | Matches; excluded (no gap) |
| G2 | Node counts, two maps | 236 and 3,788 (ORIGINAL CLIENT VERIFIED) | Seeded corpus per [cover-world-placement.md](../../../reverse-engineering/findings/cover-world-placement.md) | Existing work (NA21 extractor, that finding); excluded here |
| G3 | Stock `CoverLink` lean, peek, slip, mantle | In `Engine.u`, unused by SGW maps | none | Excluded: no baked `CoverLink` in either map, no lean anims |
| G4 | `getUnitCoverHeight` and `getCoverAngles` natives | Not located (UNRESOLVED) | none | Blocked on a Ghidra trace; new RE packet (queue candidate) |
| G5 | Stand and Crouch postures | `AnimMap.xml` Stand/Crouch (ORIGINAL CLIENT VERIFIED) | No pose message (D-NA10) | Blocked on D-NA10; listed for NM-H04c |
| G6 | Auto-crouch in cover | `SystemOptions.xml:744-746` client option | n/a (client side) | Excluded: client-only option, needs no server change |
| G7 | Partial versus stronger cover values | Grades only; values UNRESOLVED | `cover_damage.rs:69` `COVER_RATING` | RECONSTRUCTED (needs D-NM45); no new value proposed |
| G8 | Line of sight | `HEIGHT_LOS` (4 nodes), `cullLOSBlockers` | NPC AI LOS only ([combat-formulas-game-data-evidence.md](../../../reverse-engineering/findings/combat-formulas-game-data-evidence.md) row 7) | RECONSTRUCTED (needs D-NM45) if LOS ever gates hits |
| G9 | Incoming attack direction display | Client DDI (`SelfStatus.lua:47-82`) | n/a (client side; needs `onUnitCombat` with a source, already sent) | Excluded: client-only display |
| G10 | Directional cover per attacker | `getUnitCoverHeight(defender, attacker)`, node arcs (arcs ORIGINAL CLIENT VERIFIED; per-attacker height STRONGLY INFERRED) | `cover_hit.rs:99`, `scoring.rs:186` | RECONSTRUCTED (needs D-NM45): the 20 deg flank angle is not original |
| G11 | Flank and rear as a damage term | None in original | Flank removes cover in `cover_hit.rs:99` | RECONSTRUCTED (needs D-NM45); no original bonus to restore |
| G12 | Ability `positions` (CAS) check | Legacy classifier and feedback codes; 12 FRONT seed rows | none (not found in `crates/`) | New packet (queue candidate): server-only, uses `Constants.py` 45 deg cones (EARLIEST LEGACY DATA) |
| G13 | Firing while moving | UNRESOLVED | none | Excluded with evidence: no original gate found |
| G14 | Movement between cover | Stock slip/mantle unused; `MOB_MOVEMENT_Cover` mode | `ai_integration.rs:68`, `:341` | NM-H04a (repositioning) |
| G15 | `coverDefense`, `coverAccuracy`, `coverQRModifier` units | `alias.xml` 216, 234, 235 | `cover_damage.rs:145-148`, `:161` | RECONSTRUCTED (needs D-NM45) for the QR-to-percent step |
| G16 | `crouchingAccuracy`, `crouchingDefense` | Stats 68/69; ability 1452 | Names only (`stat_buff/mod.rs:91`) | New packet (queue candidate), value RECONSTRUCTED (needs D-NM45) |
| G17 | Height and quality to QR table | UNRESOLVED | `cover_damage.rs:69` | RECONSTRUCTED (needs D-NM45) |
| G18 | Weapon-type dependence | None found | none | Excluded with evidence (C15 not found by the searches performed) |
| G19 | AoE versus cover | UNRESOLVED | none | Blocked: no original evidence |
| G20 | Self and target cover images | Client Lua (ORIGINAL CLIENT VERIFIED) | unknown until G4 (client or server-fed) | Blocked on G4: whether the server feeds the natives is UNRESOLVED |
| G21 | Cover ring | Client Lua | n/a | Blocked on G4 |
| G22 | `INT_Attackable_In_*_Cover` flags | Legacy enum; "auto-set by combat system" | `interaction_flags.rs:90-94`, never set | New packet (queue candidate), server-only; bucket rule RECONSTRUCTED (needs D-NM45) |
| G23 | Hostile cover cursors, pet cover text | Names only; placeholders | none | Blocked on G4 or G22 binding evidence |
| G24 | Per-NPC `useCover`, `CombatStance` | `SGWMob.def:64-73`, `:136-140` | cell-cover AI | NM-B14 |
| G25 | Selection algorithm | None survives | `scoring.rs:74`, `:169`; `types.rs:92` | RECONSTRUCTED (needs D-NM45) |
| G26 | Reservation interface | `SGWCoverSet.def:35-72` | `reservation.rs:60`, `:108` | Matches the interface; excluded |
| G27 | Entry by stance | `changeStance`, Cover Stance 1451 | `stance.rs:32`, `reservation.rs:155` | Matches; excluded |
| G28 | Exit and flank release | No rule survives | `stance.rs:142`, `scoring.rs:162`, `fight_cover.rs:356` | RECONSTRUCTED (needs D-NM45) |
| G29 | Peek and blind fire | None | `peek.rs:109`, `fight_cover.rs:252` | RECONSTRUCTED (needs D-NM45) |
| G30 | Cover weights (distance, defensive, offensive, stance) | Names only (`SGWGmPlayer.def:663-682`) | scoring weights in `scoring.rs` | RECONSTRUCTED (needs D-NM45) |
| G31 | `SGWAnim_BlendByCover` | Class exists, children unknown | none | Blocked on G4-style native trace; queue candidate |

## Open questions

1. What `getUnitCoverHeight` computes, and whether it reads node facing (G4). Resolves G10's angle and the cursor binding. Evidence: a Ghidra trace from string `0x01955658`.
2. What the `SGWAnim_BlendByCover` children were (G31). Evidence: the cooked AnimTree packages that reference the class.
3. Any base QR per height and quality (G7, G17). Evidence: an original server script or a designer document; the client has none.
4. Whether the server set `INT_Attackable_In_*_Cover` per viewer or per target (G22). Evidence: an original packet capture.
