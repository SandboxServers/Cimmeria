# NM-A19: target-frame failure causes per body

**TEST ONLY / NOT TESTED LIVE.** Static analysis only: headless Ghidra on `SGW.exe` (`-readOnly`, Probe tokens), the stock `UnitFrames.lua`, the client's `GameplayEngine.ini`, and cooked `.upk` packages read with `tools/upk_parser.py`. No lab, no x64dbg, no live client. Nothing here was seen running. No code, seed or patch changes.

Builds on [target-frame-portrait.md](target-frame-portrait.md) (NM-A08: P1-P4, R1-R5, S1-S6, the NM-K06 proposal), [nm-a04-target-frame.md](../worknotes/nm-a04-target-frame.md) (the server cascade per template), the NF-02 rows in [uat-row-map-1.md](../evidence/uat-row-map-1.md), [uat-row-map-2.md](../evidence/uat-row-map-2.md) and [uat-row-map-3.md](../evidence/uat-row-map-3.md), and [straegis-titan-assets.md](../../../reverse-engineering/findings/straegis-titan-assets.md).

Evidence classes: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Each claim also carries a status label. "Original behavior verified" means read from the binary, a stock script or a cooked package, never observed running.

## Verdict

| Question | Answer | Class / label |
|---|---|---|
| Can a Lua raise blank Health and Focus for one NPC body? | Not through any named path. R3 (`unitName`) and R4 (`getEffectInfo`) are now ruled out as raises, and R2 stays ruled out (the faction table and the server). No entity-dependent raise is left in `refreshUnitFrame` (updateLevel and updatePVPFlag rest on A08, not re-read). | STRONGLY INFERRED / Strongly inferred |
| Is the portrait framing per class or per body? | Per skeletal mesh. Every target portrait asks for the socket `Top` (one global INI value); a mesh without `Top` falls back to the bone `Origin`. | ORIGINAL CLIENT VERIFIED / Original behavior verified |
| Does missing `Top` explain the four FAIL rows? | No. One FAIL body has `Top` (Fighter 78) and three PASS bodies lack it (70, 81, 1396). Two FAIL rows (34, 211) use humanoid skeletons that have `Top`. | ORIGINAL CLIENT VERIFIED (sockets) / STRONGLY INFERRED (the inference) |
| Does the client recapture a portrait when the body finishes loading? | Yes. The PortraitManager subscribes to `Event_AppearanceJob_Completed` for the portrait's entity and re-attaches and recaptures. P2 only applies when the mesh is still not drawable after that event. | RECONSTRUCTED / Reconstructed |
| Per-body cause named for each FAIL row? | **Partly.** Titan 79 has a named framing cause (P3); Beacon 77's framing is a candidate only, UNRESOLVED until TF-2 confirms bad framing. Fighter 78, Jaffa 34 and Ashrak 211 have no body-intrinsic cause; the tester wrote, under spawn 14363, that the portrait/Health/Focus UI "sometimes shows, sometimes not" in general (row-map-1 L216-218), which is a body-independent remark; it fits a timing cause (P1 or P2) or one part of a three-part criterion. These stay **UNRESOLVED** until the TF rows run. | UNRESOLVED / Unresolved |

## A08 open questions, answered

| A08 Q | Answer | Evidence | Class / label |
|---|---|---|---|
| Q1: what does `unitName` return for an unresolved name? | Always a string. Never nil. | See [Q1](#q1-unitname) | ORIGINAL CLIENT VERIFIED / Original behavior verified |
| Q2: is `IconLoc`, `TimeRemaining` or `TotalTime` ever nil? | Only for an index outside 1..count or a missing being; then the table holds only `Error`. For indices the stock loop uses, all three are set. | See [Q2](#q2-geteffectinfo) | ORIGINAL CLIENT VERIFIED (code) / STRONGLY INFERRED (reachability) |
| Q3: does the Titan skeleton carry the Face socket? | No. Face socket name is `Top`; `Mesh_StraegisTitan` has one socket, `Loot` on `Origin`. The portrait attaches to bone `Origin`. | See [Q3](#q3-portrait-socket-and-framing) | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Q4: `AggressionLevel` constant values | Hostile 1, Suspicious 2, Neutral 3, Friendly 4, Default 5. Matches the server's `EMobAggressionLevel`. | See [Q4](#q4-aggressionlevel-constants) | ORIGINAL CLIENT VERIFIED / Original behavior verified |
| Q5: faction table rows 16-43, column 10 | Only the values 1, 3 and 4. No row holds 5 or a value outside 1..5. | See [Q5](#q5-faction-table-column-10) | ORIGINAL CLIENT VERIFIED / Original asset verified |

### Q1 `unitName`

- The binding is at `0x00ab9bb0` (Ghidra had no function there; it was force-created for this read). It runs the tolua argument checks, calls `0x00aec4d0`, and pushes the result as a wide string. Its only raise is `#ferror in function 'unitName'` on a wrong argument type. `updateName` passes `frameData.UnitID`, a number, so that raise cannot fire. ORIGINAL CLIENT VERIFIED / Original behavior verified.
- `0x00aec4d0` returns, in order: a name from a map for the player-like unit ids 4..9; else the wide string at GameBeing+0x10c, reached through `0x00c67120` (slot to entity id, map at +0x130, 0 when unmapped) and a dynamic cast to GameBeing; else an empty string. ORIGINAL CLIENT VERIFIED / Original behavior verified.
- So an NPC with no `name_id` text (75, 70, 82, 76 in nm-a04) shows an empty or default name, not a raise. **R3 is ruled out.** The A08 R3 note ("binding in an undefined region near `0x00ab9cd1`") is superseded: `0x00ab9cd1` sits inside `0x00ab9bb0`.

### Q2 `getEffectInfo`

- `0x00aec290` finds the effect with `0x00e08440(being+0x40, index-1)` and fills `Name`, `Description`, `IconLoc`, `TargetCollectionMethod`, `Beneficial`, `Hidden`, `Channeled`, `Flags`, `TotalTime`, `TimeRemaining`. ORIGINAL CLIENT VERIFIED / Original behavior verified.
- `IconLoc` comes from `0x00d2d050`: the effect definition's string at +0x4c, or the static default at `0x01e24ebc` when the definition is null. Never nil. ORIGINAL CLIENT VERIFIED / Original behavior verified.
- `TotalTime` is the effect's float at +0xc; `TimeRemaining` comes from `0x00e085e0` (0 when the effect is gone). Both are numbers. A 0/0 in the Lua gives NaN, which does not raise. ORIGINAL CLIENT VERIFIED / Original behavior verified.
- The only table without these keys is an out-of-range index or a missing being: it holds only `Error = "Could not get effect for given unit and index"`. The stock loop runs 1..`getEffectCount`, read from the same list in the same call, so the miss would need the list to change between the two calls inside one Lua function. STRONGLY INFERRED / Strongly inferred: **R4 is not reachable.**

### Q3 portrait socket and framing

- The PortraitManager constructor `0x00e6bad0` reads `[Portrait] FaceSocket` (code default `Top`, string `0x019de598`) into +0x38/+0x3c and `FullBodySocket` (default `Origin`) into +0x40/+0x44. The client's `Working\Engine\Config\GameplayEngine.ini` sets `FaceSocket=Top`, `FullBodySocket=Origin` (L392-394). ORIGINAL CLIENT VERIFIED / Original behavior verified.
- `updateImage` passes `UIPortraitStyle.Face` and `UIPortraitUpdate.OneShot` (stock `UnitFrames.lua` L215), so a target portrait always asks for `Top`. ORIGINAL CLIENT VERIFIED / Original behavior verified.
- `0x00e6a430` picks +0x38 for the Face style (else +0x40) and calls `0x007f54c0(meshComponent->SkeletalMesh, name)`. That function scans only the mesh's **Sockets** array (data +0xc8, count +0xcc, socket name at +0x3c/+0x40). It never looks up a bone of that name. A miss attaches the capture to the bone `Origin` with an identity transform (`0x0060f820`); a hit attaches to the socket (`0x0060f9c0`). ORIGINAL CLIENT VERIFIED / Original behavior verified.
- The mesh is the one on the actor's mesh component (actor+0x34c), so framing follows the body's skeletal mesh, not the entity class or the template. For a composite humanoid, the mesh is STRONGLY INFERRED to be the BodySet's `RefSkelMesh` (the humanoid PASS rows frame correctly, which fits).
- The camera distance is set by `0x00e69b20` from the render-target size and a vector length on the capture; how that maps to a framed head for each mesh size was not resolved. UNRESOLVED.
- A null `SkeletalMesh` on a non-null mesh component would make `0x007f54c0` read null+0xcc: a native access violation, not a blank portrait. No row shows a crash; HYPOTHESIS only (UNRESOLVED).

Sockets read from the cooked packages (ORIGINAL CLIENT VERIFIED / Original asset verified; `upk_parser.py` on `CookedPC\Packages\Character`):

| Template(s) | BodySet (seed) | `RefSkelMesh` | `Top` socket | Portrait attach |
|---|---|---|---|---|
| 24, 1395 | `BS_HumanMale` | `HM_RefSkelMesh` | `Top` on `Bip01_Head` | head |
| 34, 82 | `BS_JaffaMale` | `JM_RefSkelMesh` | `Top` on `Bip01_Head` | head |
| 211 | `BS_GoauldMale` | `GM_RefSkelMesh` | `Top` on `Bip01_Head` | head |
| 78 | `BS_MOB_StraegisFighter` | `StraegisFighter` | `Top` on `Bone_Head` (13 sockets) | head |
| 4 | `BS_MOB_DroneFlyer` | `CADRoneFlyer` | `Top` on `Body` (14 sockets) | body |
| 77 | `BS_MOB_StraegisBeacon` | `Beacon_Mesh` | none (`Loot` on `Origin`) | `Origin` (P3) |
| 79 | `BS_MOB_StraegisTitan` | `Mesh_StraegisTitan` | none (`Loot` on `Origin`) | `Origin` (P3) |
| 70 | `BS_MOB_BattleWalker` | `BattleWalker_Mesh` | none (`Loot` on `Origin`) | `Origin` (P3) |
| 81 | `MOB_AncientDrone_BS` | `AncientDrone_Mesh` | none (`Loot` on `Origin`) | `Origin` (P3) |
| 1396, 69 | `MOB_Goauld_Drone` | `MOB_GoauldDrone00` | none (`Muzzle` on `c_Head`) | `Origin` (P3) |

The BodySet column is CURRENT CIMMERIA IMPLEMENTATION (seed rows in `entity_templates.sql` and `entity_templates_debug_area_roster.sql`). Correction to the A08 summary of NF-02 controls: PRU template 4 uses `BS_MOB_DroneFlyer`, which **has** `Top`; it is not an `Origin` body.

**The Titan.** `Origin` is at the feet of a 35.27 m mesh (top at 3527.3 UU, straegis-titan-assets.md). A Face capture on `Origin` aims at the ground between its legs. STRONGLY INFERRED / Strongly inferred: the Titan portrait shows feet, ground or the inside of the mesh, not a face. The other `Origin` bodies (70, 81, 1396) are a few metres tall and PASSed, so `Origin` framing reads as acceptable on small bodies (CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (owner UAT, not this packet): the UAT rows).

### Q4 `AggressionLevel` constants

Registered at `0x00ad40c0` (inside the large CEGUI registration function), each through a shared constant getter: `Default` → `0x00a9e630` (5.0; name string `0x018100bc`), `Hostile` → `0x00aa2360` (1.0), `Suspicious` → `0x00a9eab0` (2.0), `Neutral` → `0x00a9ea90` (3.0), `Friendly` → `0x00a9e610` (4.0). Class name string `0x01955ba0`. ORIGINAL CLIENT VERIFIED / Original behavior verified. The server enum `EMobAggressionLevel` (1 HOSTILE .. 5 DEFAULT) matches (CURRENT CIMMERIA IMPLEMENTATION). The A08 "STRONGLY INFERRED" on this mapping is now verified.

### Q5 faction table column 10

`0x019d3428 + (row × 44 + 10) × 4`, rows 0-43: `3 4 1 1 3 3 4 3 1 4 4 1 3 3 3 3 1 3 3 3 3 4 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3 3`. Only 1, 3, 4. ORIGINAL CLIENT VERIFIED / Original asset verified. With Q4, every faction path lands on a defined `Colors` row; **R2 cannot come from the faction table** for column 10.

## Health, Focus, name and effects paths

All rows: ORIGINAL CLIENT VERIFIED / Original behavior verified (stock `UnitFrames.lua`), unless marked.

| Part | Path | Max value source | Depends on the portrait call? |
|---|---|---|---|
| Name | `updateName` (L222-232): `Colors[unitHostilityToPlayer(id)]`, then `unitName` → `NameText:setText` | n/a | No. Runs before `updateImage`. |
| Portrait | `updateImage` (L211-220) → `createCharacterPortrait` `0x00ac58d0` → `0x00ae2b20` → `0x00e6b890` | n/a | It is the portrait call. Never raises from entity data (R1). |
| Health | `onStatUpdated(nil, id, Stat.Health)` (L145-171) → `getUnitStat` `0x00aebf80`; bar = `current / max`, text coloured by hostility | the being's stat `max` (server `onStatUpdate` / `onStatBaseUpdate`; `[0, H, H]` for every NF-02 template, nm-a04, CURRENT CIMMERIA IMPLEMENTATION) | No. Runs after the portrait call, which returns normally on every P path. Also runs alone on every `StatUpdated` event. |
| Focus | same, `Stat.Focus` | `[0, 200, 200]` in every NF-02 template (nm-a04, CURRENT CIMMERIA IMPLEMENTATION) | No, as for Health. |
| Effects | `onUnitEffectsUpdate` (L325-385) → `getEffectCount`, `getEffectInfo` `0x00aec290` | n/a | No. Q2 removes its only raise. |
| Level and PvP flag | updateLevel (L234-242), updatePVPFlag | n/a | No. Not re-read here; A08 rows 2 and 6: no raise found (STRONGLY INFERRED). |
| Show | `ContainerWin:show()` | n/a | Reached on every path now named. |

A missing stat makes `getUnitStat` return a table without fields; neither branch runs and the bar keeps its previous value (R5, A08). That is a silent Health or Focus blank if the target is picked before the stat arrives. The server cascade sends stats before the client can select (A08 S4, CURRENT CIMMERIA IMPLEMENTATION), so this is not expected; STRONGLY INFERRED.

So Health and Focus do not depend on the portrait call, and the name and effects paths cannot abort the refresh. A FAIL row whose Health and Focus were missing needs a cause outside these paths: `unitExists` false (H-d of NY-54a; frame hidden), a frame hidden by an earlier refresh and never re-shown, or a tester reading of the three-part criterion. UNRESOLVED / Unresolved.

## Late streaming and recapture

- `0x00e6b890` ends with `0x00e6b480`, which registers a CME member callback `PortraitManager::*(Event_AppearanceJob_Completed const*, GameEntitySubject)` for the portrait's entity: handler `0x00e6b180`, registered through `0x00e6ca60` → `0x00a37790`. `0x00e6b540` (called from the release path `0x00e6b810`) unregisters it. RECONSTRUCTED / Reconstructed (RTTI names in the registration path).
- `0x00e6b180`: for each style (Face, FullBody) with a render target, it re-runs `0x00e6a430(..., create = 1)` (re-attach to `Top` or `Origin`), re-applies `0x00e69b20` with the stored rate, and calls `0x00e69bf0` (STRONGLY INFERRED: trigger capture). So a OneShot portrait taken before the body's appearance job finished is recaptured when it does finish. RECONSTRUCTED / Reconstructed.
- The Lua side recaptures only on a mapping change, at registration and on `ExperienceUpdate` (A08). ORIGINAL CLIENT VERIFIED / Original behavior verified.
- What is left of P2: the job completes, but the mesh or its textures are still streaming, so the recapture draws an empty or low-mip mesh. Or the job already completed before the target was picked, the select capture ran too early in the frame, and no later event fires. Both are STRONGLY INFERRED and need TF-9.
- P1 is still live: if the select happens while the slot is not yet mapped to the entity, or the entity has no actor, `0x00e6a430` returns 0 before `0x00e6b480` registers anything. No recapture follows until the next Lua refresh. STRONGLY INFERRED / Strongly inferred.

## A19-1 Cause table

UAT rows are the PR 2100 NF-02 rows (CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (owner UAT, not this packet): owner UAT record, 2026-11-29). Status labels for the cause column: "Named" means a static cause is tied to the body; "Candidate" means one or more causes fit but none is confirmed; "None" means no failure to explain.

| # | Spawn / tmpl | Body (`RefSkelMesh`) | UAT | Cause | Evidence | Evidence class | Fix class |
|---|---|---|---|---|---|---|---|
| 1 | 14320 / 79 Titan, row 2 (portrait) | `Mesh_StraegisTitan`, no `Top` | NT | Named: P3, `Origin` on a 35 m body | Q3 socket table; mesh height | ORIGINAL CLIENT VERIFIED (asset, code) / STRONGLY INFERRED (framing result) | `.upk` (F-U1) or native (F-N1) |
| 2 | 14320 / 79 Titan, row 3 (Health and Focus) | same | NT | None named. Server sends Health 250/250 and Focus 200/200 (H-b refuted); no raise path left | nm-a04 row 79; Q1, Q2 | CURRENT CIMMERIA IMPLEMENTATION / STRONGLY INFERRED | none expected; prove with TF-3..TF-5 |
| 3 | 14345 / 78 Straegis Fighter | `StraegisFighter`, `Top` on `Bone_Head` | FAIL | Candidate: P1 or P2 timing, or one part of the criterion. Not P3. Cascade identical in shape to NID 24 | Q3 table; nm-a04 row 78 | UNRESOLVED / Unresolved | per TF result: Lua (F-L2) or native (F-N2) |
| 4 | 14346 / 77 Straegis Beacon | `Beacon_Mesh`, no `Top` | FAIL | Candidate: P3 (`Origin` on a stationary beacon) plus a P1/P2 timing cause. Health and Focus failure not explained | Q3 table; nm-a04 row 77 | ORIGINAL CLIENT VERIFIED (socket) / UNRESOLVED (failure) | `.upk` (F-U1) for framing; per TF result for the rest |
| 5 | 14360 / 1395 armed human | `HM_RefSkelMesh`, `Top` | PASS | None | regression row | CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (owner UAT, not this packet) | n/a (control) |
| 6 | 14361 / 34 staff Jaffa | `JM_RefSkelMesh`, `Top` | FAIL | Candidate: P1 or P2 timing on an 11-component body. Same skeleton as Bull Jaffa 82, which PASSed, so not body-intrinsic. Its seed component list carries `BS_JM_Base_Torso00_00` twice; whether that delays the appearance job is UNRESOLVED | Q3 table; nm-a04 row 34; seed `entity_templates.sql` row 34 | UNRESOLVED / Unresolved | per TF result: Lua (F-L2) or native (F-N2) |
| 7 | 14362 / 211 Ashrak | `GM_RefSkelMesh`, `Top` | FAIL | Candidate (weak): P1 or P2 timing. Row 1 of the same spawn also FAILs (naked render; ashrak.md Q1), but the naked body is a complete GM_RefSkelMesh with Top, so no path from the appearance to a blank portrait is shown | uat-row-map-1 rows 1, 4; ashrak.md Q1, Q2 | UNRESOLVED / Unresolved | per TF result: Lua (F-L2) or native (F-N2); the 211 seed fix is F-S4 (appearance only, not a portrait fix) |
| 8 | 14363 / 82 Bull Jaffa | `JM_RefSkelMesh`, `Top` | PASS (intermittent) | Candidate: the same timing cause as 34. Tester: "sometimes it shows, sometimes not". The PASS is recorded "intermittent", so 82 is not a clean control. | raw UAT notes, spawn 14363 | CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (owner UAT, not this packet) / UNRESOLVED | per TF result |
| 9 | 14364 / 1396 hostile drone | `MOB_GoauldDrone00`, no `Top` | PASS | None. `Origin` framing accepted on a small body | Q3 table | ORIGINAL CLIENT VERIFIED / CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (owner UAT, not this packet) | n/a (control) |
| 10 | 14348 / 70 BattleWalker | `BattleWalker_Mesh`, no `Top` | PASS | None. Nameless and no method 11 (nm-a04), yet PASS: those differences do not blank the frame (Q1) | Q1; nm-a04 row 70 | ORIGINAL CLIENT VERIFIED / CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (owner UAT, not this packet) | n/a (control) |
| 11 | 14349 / 81 Ancient Drone | `AncientDrone_Mesh`, no `Top` | PASS | None | Q3 table | ORIGINAL CLIENT VERIFIED / CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (owner UAT, not this packet) | n/a (control) |
| 12 | 14300 / 24 NID Guard | `HM_RefSkelMesh`, `Top` | PASS | None | regression row; NY-54b baseline | CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (owner UAT, not this packet) | n/a (control) |
| 13 | 14301 / 4 PRU | `CADRoneFlyer`, `Top` on `Body` | PASS | None | Q3 table | ORIGINAL CLIENT VERIFIED / CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (owner UAT, not this packet) | n/a (control) |

**Working controls.** Head-socket controls: NID 24 and armed human 1395 (same `HM_RefSkelMesh`). `Origin`-fallback controls: BattleWalker 70 and Ancient Drone 81. The TF rows use 24 as the primary control and 70 as the `Origin` control.

**Not caused by.** The FAIL set is not separated from the PASS set by socket presence, name presence (70 nameless PASS; 78, 34, 211 named FAIL), method 11 (70 and 82 lack it and PASS; 82 PASSed only intermittently, so only 70 is a clean PASS for this), component count, Health max or Focus (nm-a04). ORIGINAL CLIENT VERIFIED and CURRENT CIMMERIA IMPLEMENTATION for each input; the conclusion is STRONGLY INFERRED.

**P4.** No row ties P4 to a body: render-target creation depends on the 128x128 target, not on entity data (A08 P4, STRONGLY INFERRED / Strongly inferred). No FAIL row is attributed to P4. It stays UNRESOLVED until TF-2 shows a blank portrait with a drawn mesh and a K06-silent log. Fix class if it ever fires: native only (D-NM29, not proposed). UNRESOLVED / Unresolved.

## A19-2 Fix list per cause

| Id | Cause | Fix | Class | Owner decision | Target TF rows | Status |
|---|---|---|---|---|---|---|
| F-S1 | R2 (out-of-range aggression override) | Keep sending overrides only in 1..5 and pin it with a test (A08 S1). | Server (NM-A13) | none | TF-1, TF-3, TF-4 | Proposed. Defence only: no row shows R2. |
| F-S2 | R3 | Drop A08 S2 as a target-frame lever: `unitName` never returns nil. Nameless NPCs stay a naming question (D-NM15, D-NY2), not a frame fix. | Server (NM-A13) | none | TF-1 | Proposed: drop |
| F-S3 | R4 | Drop A08 S3 as a target-frame lever: `IconLoc` is never nil for a listed effect. | Server (NM-A13) | none | TF-6 | Proposed: drop |
| F-S4 | Ashrak appearance (row 7) | Fix the 211 component list under NM-D15; it is not a proposed portrait fix. Re-run TF-2 on 211 after the seed change only to see whether the portrait changes. | Server seed (NM-D15) | none | TF-2 | Proposed; belongs to the Ashrak packet, not A13 |
| F-L1 | Any raise in `refreshUnitFrame` | NM-K06 as specified in A08 (pcall wrappers, fallback image, one log line per failure). With R2-R4 ruled out it is a guard and a probe: its log line shows any raise the static read missed. | Lua (D-NM11, NM-K06) | D-NM11 approved | TF-1..TF-8 with and without K06 | Proposed (K06 spec unchanged) |
| F-L2 | P1 or P2 timing (rows 3, 4, 6, 7, 8) | A20 cut: after `refreshUnitFrame` for the target frame, re-run `updateImage` once on a short delay (for example 0.5 s and 2 s) while the same unit stays mapped. Lua only; no new event. | Lua (D-NM11, NM-A20) | D-NM11 is a pcall patch only: the owner confirms that a delayed re-capture is inside D-NM11 (else OD-5) before this cut; then report to the owner before shipping | TF-2, TF-7, TF-9 | Proposed; cut only if TF-2/TF-9 show a timing cause |
| F-U1 | P3 on large bodies (Titan 79, Beacon 77) | Add a `Top` `SkeletalMeshSocket` to `Mesh_StraegisTitan` (and `Beacon_Mesh` if TF-2 shows bad framing) on a head or upper-body bone, with a relative offset. Small `Origin` bodies (70, 81, 1396) PASS and need nothing. | `.upk` (NM-A20; the Titan socket may ride the D-NM24 Titan patch) | D-NM29 YES (2026-11-30): separate, versioned, reversible patch, reported to the owner before shipping | TF-2 | Proposed; needs a bone choice from the Titan skeleton (104 track bones) |
| F-N1 | P3 alternative | Native: when the Face socket misses, fall back to the mesh bounds top instead of `Origin`. Only if a `.upk` edit is rejected. | Native | D-NM29 YES; report before shipping | TF-2 | Not proposed while F-U1 is open |
| F-N2 | P1 (no actor at select, no event later) | Native: when `0x00e6a430` returns 0 for a mapped slot, register the appearance-job callback anyway so the recapture fires. Only if F-L2 cannot reach the case. | Native | D-NM29 YES; report before shipping | TF-2, TF-9 | Not proposed until TF-9 runs |
| F-S5 | A08 S4, S5, S6 | None. A08 ruled all three out as levers (stats and appearance already precede select; no server trigger recaptures a portrait; capture mode and socket come from the client). Unchanged by this packet. | Server | none | n/a | Ruled out (A08) |
| F-N3 | P4 | Native: log or retry when 0x00e6b890 cannot create the render target. | Native | D-NM29 YES; report before shipping | TF-2 | Not proposed; no row shows P4 |

F-S1..F-S3 feed NM-A13's gate; F-L2, F-U1, F-N1 and F-N2 are NM-A20 cuts. A cause the TF rows do not reproduce gets no fix and stays a Known limitation in NF-02. STRONGLY INFERRED / Proposed.

## A19-3 Lab reproduction list for NM-V03 (TF-1..TF-9)

Run each row on: control 24 (NID, head socket), control 70 (BattleWalker, `Origin`), failing 78, 77, 34, 211, 82 and Titan 79 (spawn 14320). Run the whole list twice: stock client, then with NM-K06. Debug Area, world 1300. Each pass first picks a target that is already fully drawn, and again within 1 s of the NPC entering view (fresh respawn or fresh login), because the candidates are timing causes. Record per cell: PASS, FAIL or blank, plus the K06 log line if any.

Cause to templates: P3 (framing on Origin) = Titan 79 and Beacon 77, with 70 and 81 as Origin PASS controls. P1/P2 (timing) = 78, 34, 211 and 82, with 24 as the head-socket PASS control. Data or name = 70, 82 and 75/76 (nameless; TF-1, TF-5). R2-R4 (raise) = every row, read from the K06 log.

| Row | Check | How | What separates the causes | Probe (read-only) |
|---|---|---|---|---|
| TF-1 | Name | Select the NPC; read the name text. | Empty name with frame shown = nameless template, not a raise (Q1). | `type(unitName(Unit.Target))`, `unitName(Unit.Target)` |
| TF-2 | Portrait | Select; screenshot the portrait. Wait 5 s; screenshot again. Re-select. | Blank then filled = P2 (late recapture). Blank until re-select = P1 or P2 (P2 when streaming continues after the appearance event and no later recapture occurs, see Late streaming); TF-9 or another probe must separate them. Feet or ground = P3. | `unitExists(Unit.Target)`; K06 log; the A20 delayed call if built |
| TF-3 | Health shown | Select; read the Health text and bar. | Blank here with TF-1 shown does not rule out a Lua abort: `updateName` runs before the portrait and Health updates, so a later raise can leave the name visible. Check the refresh error or K06 log first (Q1, Q2), then `getUnitStat`. | `getUnitStat(Unit.Target, Stat.Health)` fields |
| TF-4 | Focus shown | As TF-3 for Focus. | As TF-3. | `getUnitStat(Unit.Target, Stat.Focus)` |
| TF-5 | Max values | Compare text to the seed max (Health 250, 2350 for 211; Focus 200). | Wrong max = data (nm-a04), not the frame. | as TF-3/TF-4 |
| TF-6 | Updates in combat | Hit the NPC 3 times; watch Health and Focus change; apply one effect. | Bars move but portrait stays blank = portrait-only cause (P1-P3). Effects icon shown = one effect lookup succeeded; it does not rule out R4 on another lookup or a later refresh. | `getEffectCount(Unit.Target)`, `getEffectInfo(Unit.Target, 1).IconLoc` |
| TF-7 | Target switch | Switch 24 → failing NPC → 24 → failing NPC. | A failure that follows the order of selection = timing (P1); one that follows the body = P3 or data. | `unitExists` per switch |
| TF-8 | Death and respawn | Kill while targeted; keep the target through respawn. | Frame after respawn matches a fresh select (nm-a04 sends leave plus re-enter). | as TF-2 |
| TF-9 | Late streaming | Teleport into view of the NPC from far away and select it in the first second; repeat after 10 s. | First-second blank, later fine = P2; still blank after 10 s and a re-select = P1 or framing. | timestamp of select vs NPC enter (lab timeline) |

Expected under NM-K06 (A08 "Expected under NM-V03-2"): the fallback image shows where the stock portrait failed only if a raise occurred. With R1-R4 ruled out, K06 is expected to change nothing visible; a K06 log line on any row is a new finding. STRONGLY INFERRED / Not tested live.

## Corrections for other docs (not edited here)

- A08 R3 row, S2 row and Q1: `unitName` is the function `0x00ab9bb0`; it always returns a string. R3 ruled out.
- A08 R4 row, S3 row and Q2: `IconLoc` defaults through `0x00d2d050`; R4 not reachable.
- A08 R2 paragraph: `AggressionLevel` constants and faction column 10 rows 16-43 are now read (Q4, Q5).
- A08 P2 row: the client has a native recapture on `Event_AppearanceJob_Completed` (`0x00e6b480` → `0x00e6b180`); "no recapture until the next refresh" is too strong.
- A08 P3 row: framing is per skeletal mesh and the socket name is `Top` (INI); five roster bodies read from their packages lack it (79, 77, 70, 81, 1396/69), not only the Titan; the seed socket lists suggest more (Rhinolion, Carnosaur, AMBRat, Lenny; CURRENT CIMMERIA IMPLEMENTATION, packages not read).
- NY-54a H-a: refuted for raises (A08); H-c ruled out for column 10 across all 44 rows.

## Open items

- Which part of the three-part criterion failed on rows 3, 4, 6 and 7 is not recorded. TF-1..TF-5 split it. UNRESOLVED.
- The FAIL cause for 78, 34, 211 and the Beacon's Health and Focus is UNRESOLVED until TF-2, TF-7 and TF-9 run.
- The camera framing math in `0x00e69b20` and whether `Origin` framing is acceptable on mid-sized bodies (Beacon) are UNRESOLVED.
- The composite humanoid mesh carrying the `RefSkelMesh` sockets is STRONGLY INFERRED from the PASS rows, not read.
- `0x00e69bf0` as "trigger capture" is STRONGLY INFERRED from its call site.
- No lab, no x64dbg: every client-behavior claim here is TEST ONLY / NOT TESTED LIVE.
