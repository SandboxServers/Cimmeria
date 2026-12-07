# Straegis Beacon: map Kismet and evidence review (NM-D47)

Packet NM-D47 of the npc-combat-master campaign, addendum 6 (2026-12-06). It closes the map-Kismet row of the [beacon-encounter.md](beacon-encounter.md) UNRESOLVED table (S9) and gives the inputs D-NM62 proposals (a) and (b) need ([beacon-reconstruction.md](../design/beacon-reconstruction.md) § 4).

**Static evidence only.** Every claim comes from reading cooked client packages with `tools/upk_parser.py` (`PackageReader`, which decompresses LZO and zlib packages). No Ghidra, no x64dbg, no client run, no lab: the question is about data, not code. TEST ONLY / NOT TESTED LIVE. No client bytes are copied into this doc.

Labels follow rule R10 of [work-packets-ad6.md](../work-packets-ad6.md): ORIGINAL CLIENT VERIFIED (read from a client package), STRONGLY INFERRED, RECONSTRUCTED, PROPOSAL, UNRESOLVED. Search results use the ten C15 classes of [audit-template.md](../npc/audit-template.md):14.

## 1. Answer in short

- **No cooked map places a Straegis Beacon or names any Beacon effect, animation or event set.** All 5083 `.umap` files were read, 3890 of them after decompression. `confirmed missing from the inspected sources`.
- **No map Kismet could send a Beacon event set even in principle.** The maps use only stock `Seq*` classes plus three SGW sound actions; none carries an event set, ability or effect id, and no numeric Kismet variable in any map holds a Beacon set, sequence or ability id. ORIGINAL CLIENT VERIFIED.
- **So the wake, pillar, summon, link and deactivate triggers were most likely server-driven (STRONGLY INFERRED; a client-side trigger outside map Kismet is not excluded)**, through abilities 3465-3469 and 3472 (which pair by name with sets 1502-1506 and 1509). The original server is lost, so the trigger itself `unresolved`.
- **New input for (a) and (b):** sets 1503 (call), 1506 (heart), 1509 and 1519 attach to sockets `Heart` and `Center`, which the Fighter body has and the Beacon body lacks; and the `sSkySummon` clip that set 1503 asks for lives only in the Fighter's animations. STRONGLY INFERRED: those sets were played on Fighters, as part of the link. Proposals (a) and (b) stay RECONSTRUCTED (D47-3).

## 2. Trees and tools

| Item | Value |
|---|---|
| Client tree | `<QA tree>\SGWGame\CookedPC` (your `Stargate Worlds-QA\Working` folder; the sweep tree holds 5083 `.umap` and 405 `.upk`; an install with fewer maps, for example 4621, is a different subset and will not reproduce the counts) |
| Parser | `tools/upk_parser.py` `PackageReader`: `parse()`, `names`, `imports`, `exports`, `get_export_class_name`, `read_export_properties` |
| Scripts | Throwaway scratch scripts over the parser (name-table and decompressed-body sweep, Kismet class histogram, numeric-variable scan, per-package import/export probes). Not committed; § 8 gives the method so they can be rewritten. |
| Repo docs read first | [beacon-encounter.md](beacon-encounter.md), [beacon-reconstruction.md](../design/beacon-reconstruction.md), [straegis-fighter-beacon-hostile.md](../../../reverse-engineering/findings/straegis-fighter-beacon-hostile.md), [engage-music.md](engage-music.md), [death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md) |

## 3. Coverage (D47-1)

Every folder under `CookedPC\Maps` was searched. Not searched: four derived files in `Maps\Castle_CellBlock`, `Castle_CellBlock-fffefffd.umap.minimal_with_bulkfix`, `.umap.umap.spliced.recompressed`, `.umap.wall_splice` and `.umap.wall_splice_with_level` (tool outputs derived from one tile, not shipped maps; the original tile is searched). Parse errors: 0 of 5488 packages.

| Maps folder | `.umap` files | Searched |
|---|---:|---|
| Agnos | 692 | yes |
| Agnos_Library | 37 | yes |
| Beta_Site_Evo_1 | 631 | yes |
| C43485_CellBlock | 65 | yes |
| C55124_CellBlock | 65 | yes |
| C57050_CellBlock | 65 | yes |
| C58674_CellBlock | 65 | yes |
| C60130_CellBlock | 65 | yes |
| C62429_CellBlock | 65 | yes |
| C63682_CellBlock | 65 | yes |
| Castle | 145 | yes |
| Castle_CellBlock | 65 | yes |
| Cimmeria_Lab1 | 2 | yes |
| Dakara_E1 | 401 | yes |
| Dakara_E1_StoryRm | 2 | yes |
| Debug | 5 | yes |
| Harset | 73 | yes |
| Harset_CmdCenter | 17 | yes |
| Harset_Market | 10 | yes |
| Harset_StorageRm | 10 | yes |
| Ihpet_Crater_Dark | 155 | yes |
| Ihpet_Crater_Light | 155 | yes |
| Login_Map | 2 | yes |
| Lucia | 892 | yes |
| Menfa_Dark | 271 | yes |
| Menfa_Light | 271 | yes |
| Omega_Site | 133 | yes |
| Omega_Site_CmdCenter | 25 | yes |
| Sewer_Falls | 73 | yes |
| SGC | 17 | yes |
| SGC_W1 | 37 | yes |
| Tollana | 505 | yes |
| Tollana_Curia | 2 | yes |
| **Total** | **5083** | 3890 compressed, all decompressed |

The other 405 packages under `CookedPC` (`.upk`: 361 under `Packages`, 13 under `UI`, 31 `*_MapData.upk` under `Maps`) were swept with the same name search (§ 5).

The three Beacon spawns in the repo seeds (13304 and 14346, template 77; 14028, template 1568) are all in world 1300 `DebugArea`, which loads `Ihpet_Crater_Light` (`db/resources/worlds.sql:322`). No seed places template 77 or 1568 in another world. The Ihpet_Crater_Light maps had no Beacon hit of any kind.

## 4. What the maps name

Searched terms, case-insensitive, in the name table and in the decompressed export bodies (UTF-8 and UTF-16): `beacon`, `straegis`, `skysummon`, plus the exact names `MOB_StraegisBeacon`, `Str-Beaconactivate`, `Str-BeaconCall`, `Str-BeaconDeactivate`, `Str-BeaconDeath`, `Str-Beaconheart`, `Str-StraegisBeacon00`, `Str-BeaconWake*`, `sSkySummon`, `sBeacon`.

| Map hit | What the name is | Kismet | Beacon NPC? |
|---|---|---|---|
| About 29 `Agnos-*` tiles and `Menfa_Dark-00020003` | Terrain textures `Straegis00_D/E/N/S` | none involved | no |
| `Lucia-00070002.umap` | `STR-Beacon00`, a StaticMesh imported from `STR-Props`, used by one `StaticMeshActor`'s `StaticMeshComponent` (export 576) | none references it | no: a decorative prop |
| `Lucia-00070002.umap` | Textures `Straegis-Crystals_D/E/N/S` | none involved | no |
| `Castle_CellBlock-fffffffe.umap` and the six `C*_CellBlock-fffffffe.umap` copies | A `Sequence` named `StraegisAttack` | see below | no |

`StraegisAttack` (checked in `Castle_CellBlock-fffffffe.umap`, export 953): `SeqEvent_Designer` export 922 ("Designer 0: Begin Matinee", `MaxTriggerCount 0`) starts `SeqAct_Interp` export 892, with `SeqAct_Log` comment nodes. The matinee drives `CameraActor` export 89 at (-6151.8, -14167.8, 2656) with a director track. It is a designer-fired cinematic camera move. It names no pawn, emitter, animation or event set. ORIGINAL CLIENT VERIFIED (export reads).

No map names any Beacon effect, `sSkySummon`, `sBeacon` or `MOB_StraegisBeacon`. `confirmed missing from the inspected sources` for all 5083 maps.

### 4.1 Kismet class inventory

A histogram of every Kismet class over all 5083 maps found only stock UE3 classes (`SeqEvent_*`, `SeqAct_*`, `SeqCond_*`, `SeqVar_*`, `Sequence`, `SequenceFrame`) plus `SGWSeqAct_ApplyDSP`, `SGWSeqAct_DSPEffect` and `SGWSeqAct_PauseSound`. No map name table holds a property name containing `EventSet`, `AbilityID`, `EffectID`, `KismetSet` or `SequenceID`. ORIGINAL CLIENT VERIFIED.

What this rules out:

- **Sending a set or ability from a map.** No map class has a field for it. `confirmed missing from the inspected sources`.
- **Spawning a Beacon effect from a map.** `SeqAct_SpawnEmitter` (4659 instances across the maps) needs its particle system as an import by name; no map imports any `Str-Beacon*` system. `confirmed missing from the inspected sources`.
- **A numeric id hidden in a variable.** A scan of all 30109 `SeqVar_Int`, `SeqVar_Float` and `SeqVar_RandomInt` value fields in every map found no value equal to sets 1502-1506, 1509, 1519, sequences 2827-2831, 2834, 2844, abilities 3465-3469, 3472, or records 5253-5261. `confirmed missing from the inspected sources`. (A first pass that also read non-value fields matched `ObjPosX` editor coordinates and `ParentSequence` object references by coincidence; those are not ids.)

Two map-level combat events exist: `SeqEvent_CombatStateChanged` and `SeqEvent_HealthMonitor`, one each in 16 persistent maps (Cimmeria_Lab1, Dakara_E1, Dakara_E1_StoryRm, Harset and its three rooms, both Ihpet_Crater maps, Lucia, Menfa_Light, Omega_Site, Omega_Site_CmdCenter, Sewer_Falls, SGC, Tollana_Curia). [engage-music.md](engage-music.md) reads these as the combat-music and bird graph; they name no Beacon asset, so they do not touch the Beacon. STRONGLY INFERRED from that doc plus this sweep; their graphs were not re-read per map here.

## 5. Non-map packages

| Package | Beacon content | C15 |
|---|---|---|
| `Straegis-VFX.upk` | Every `Str-Beacon*` particle system: activate, Call, Deactivate, Death, heart, heartDeact, WakeBegin, WakeBuff, WakeDark/Energy/Light Area and Beam, WakeIdle, StraegisBeacon00 | `confirmed original asset` |
| `Character\MOB_StraegisBeacon.upk` | Body, `Str-BeaconDeath` (death hook) | `confirmed original asset` |
| `Character\MOB_StraegisFighter.upk`, `Character\Straegis.upk` | Fighter AnimSet `Generic`, including the clips `sSkySummon` and `sBeacon`; no other package holds either name | `confirmed original asset` |
| `GLB_Components.upk` | `MOB_StraegisBeacon` in the component registry | `confirmed original asset` |
| `KIS-abilities_straegis.upk` | Only `KIS-SA_Beam_Source` (20 exports); no Beacon name | `confirmed missing from the inspected sources` |
| `Cine-Marsh_Straegis.upk` | 2 exports: an `ObjectRedirector` and a `TextureMovie` (Bink video); no Kismet | `confirmed missing from the inspected sources` |
| `VFX-AgnosEnergyMob.upk` | `AGN-EC2_Skysummon00`, an Agnos effect unrelated to Straegis | not a hit |

### 5.1 Sockets the Beacon sets attach to

The sets' attach points come from [beacon-encounter.md](beacon-encounter.md) Step 1 (event-set table). Socket names come from the body packages' name tables and `SkeletalMeshSocket` exports.

| Body | Sockets |
|---|---|
| Straegis Fighter (`MOB_StraegisFighter.upk`) | LLow, RLow, `Center` (Bone_Chest), `Heart` (Bone_Heart), Loot, LHigh, RHigh, Priority, Text, Buff, DeBuff, ground, Top |
| Straegis Beacon (`MOB_StraegisBeacon.upk`) | One socket, `Loot` (bone `Origin`); no `Center`, no `Heart`. `Top` is in the name table but is not a socket |

| Set | Effect | Attach | On the Beacon body | On the Fighter body |
|---|---|---|---|---|
| 1502 activate | `Str-Beaconactivate` | Origin | bone `Origin` only (no socket of that name) | bone `Origin` only (no socket of that name) |
| 1503 call | `Str-BeaconCall`, anim `sSkySummon` | Heart | no socket, no clip | socket and clip |
| 1504 deactivate | `Str-BeaconDeactivate` | Origin | bone `Origin` only (no socket of that name) | bone `Origin` only (no socket of that name) |
| 1505 death | `Str-BeaconDeath` | Origin | bone `Origin` only (no socket of that name) | bone `Origin` only (no socket of that name) |
| 1506 heart | `Str-Beaconheart` | Center | no socket | yes |
| 1509 beacon 00 | `Str-StraegisBeacon00` | Center | no socket | yes |
| 1519 heart target | `Str-Beaconheart` | Heart | no socket | yes |

ORIGINAL CLIENT VERIFIED for the socket lists. That a missing socket means the set was meant for a Fighter is STRONGLY INFERRED: the client's fallback when a socket is missing (bone lookup or origin) was not read. That `Origin` attaches to the bone is STRONGLY INFERRED.

## 6. Trigger class per function (D47-2)

"Map Kismet" is the class for a map-level trigger. "Overall" is the class for the trigger anywhere.

| Function | Sets | Map Kismet | Overall | Notes |
|---|---|---|---|---|
| Wake | 1502 | `confirmed missing from the inspected sources` | `unresolved` | Server-driven through ability 3465 (STRONGLY INFERRED from the name pairing). What made the server send it is lost. |
| Pillar | 1509 (`Str-StraegisBeacon00`) | `confirmed missing from the inspected sources` | `unresolved` | Ability 3472. Attaches at `Center`, which the Beacon lacks (§ 5.1). Whether the "pillar" is on the Beacon at all is UNRESOLVED. |
| Summon | 1503 | `confirmed missing from the inspected sources` | `unresolved` | The `sSkySummon` clip and `Heart` socket are the Fighter's (§ 5.1). STRONGLY INFERRED: a Fighter casts the call. What it summons is UNRESOLVED. The clip and socket exist on the Fighter (`confirmed original asset`); that a Fighter plays the call is STRONGLY INFERRED. |
| Link | 1506, 1519 | `confirmed missing from the inspected sources` | `unresolved` | Source and target sets both name `Str-Beaconheart`; 1519 is a target set at `Heart`. STRONGLY INFERRED from names, sockets and the Fighter dialogs: a Beacon-to-Fighter heart link. |
| Deactivate | 1504 | `confirmed missing from the inspected sources` | `unresolved` | Ability 3467. Its record name repeats 3466's (`Str-Beaconcall`), so the pairing is by order only. |

## 7. Proposal inputs

Each field carries its label. None is upgraded by this packet (D47-3): the map search ruled out a map trigger but found no original trigger to replace the reconstruction with.

### 7.1 D-NM62 (a): relay or link to Straegis Fighters

| Field | Value | Label |
|---|---|---|
| Trigger | Beacon alive and a Straegis Fighter within link range | RECONSTRUCTED (no original trigger exists in any package) |
| Range | No value in any client package; a new seed value | RECONSTRUCTED |
| Buff | A server-only effect on each linked Fighter; size is a design choice | RECONSTRUCTED |
| Lifecycle | Start on link; refresh while both live and in range; end on Beacon death or range loss | RECONSTRUCTED |
| Visual (optional) | Set 1506 on the Beacon side and 1519 on the Fighter (`Heart`); 1506 attaches at `Center`, which the Beacon lacks, so test where it renders first | STRONGLY INFERRED pairing; placement UNRESOLVED |
| End | Beacon death (the death burst 1505 already plays) or the Fighter leaving range | RECONSTRUCTED |

### 7.2 D-NM62 (b): wake on aggro

| Field | Value | Label |
|---|---|---|
| Trigger | First player entering the Beacon's aggro range | RECONSTRUCTED (map Kismet ruled out, server trigger lost) |
| Range | The Beacon template's existing aggro radius from the seed | RECONSTRUCTED |
| Buff | None | n/a |
| Lifecycle | One-shot on wake; no repeat while the Beacon stays in combat; re-arm on leash reset or respawn | RECONSTRUCTED |
| Set to send | **1502 only** (`Str-Beaconactivate`, Origin, on the Beacon). Not 1503 (the Fighter's call), not 1504 (deactivate), not 1505 (death), not 1509 or 1519 | 1502 exists and its `Origin` attach matches the Beacon's `Loot` socket bone: STRONGLY INFERRED (attach-by-bone not read); its use as the wake: STRONGLY INFERRED from its name. The optional 1506 in beacon-reconstruction.md § 4 (b) is not proposed here: it attaches at `Center`, which the Beacon lacks (§ 5.1). |
| End | Set 1502 ends on `Ability_End` (event 1001); nothing else to stop | ORIGINAL CLIENT VERIFIED (set event), behaviour NOT TESTED LIVE |

## 8. NM-V10

Pending V10. The session 2 results are outside git (the campaign README records that session 2 ran on 2026-12-06 with its results files kept out of git), and the worktree holds only `lab/nm-lab-s1-results.md` and `lab/nm-v00-results.md`. When V10 lands, check: does set 1502 render at the Beacon's Origin, and does 1505 play once on death?

## 9. Method, to reproduce

1. Walk `CookedPC` for `.umap` and `.upk`. For each, `PackageReader(path).parse()`; the reader decompresses compressed packages.
2. Name sweep: match the § 4 terms against `names`. Body sweep: read each export's decompressed bytes and search for the same terms in UTF-8 and UTF-16.
3. Class histogram: count `get_export_class_name` for classes starting `Seq` or `SGW`; list name-table entries containing `eventset`, `abilityid`, `effectid`, `kismetset`, `sequenceid`, `setid`.
4. Numeric scan: for every `SeqVar_Int`, `SeqVar_Float` and `SeqVar_RandomInt`, read the value fields (`IntValue`, `FloatValue`, `Min`, `Max`) with `read_export_properties` and compare against the id list in § 4.1.
5. Hits: list imports and exports naming the term, then the exports whose bytes hold that import or name index, and read their properties (this found export 576 in Lucia and export 953 in Castle_CellBlock).
6. Sockets: list `SkeletalMeshSocket` exports in the body packages and read `SocketName` and `BoneName`.

## 10. UNRESOLVED

| # | Question | What would settle it |
|---|---|---|
| 1 | What made the original server send abilities 3465-3469 and 3472 | Nothing left in the client; a server capture or the original server data (lost) |
| 2 | Where set 1506 or 1509 renders on the Beacon, which has no `Center` socket | Decompile the client's socket lookup fallback, or a lab cast of each set on the Beacon |
| 3 | What the Fighter's `sSkySummon` call summons | No client evidence found; `unresolved` |
| 4 | What the Fighter's `sBeacon` clip is for (planting or linking a Beacon?) | No set names it; not found in any Kismet |
| 5 | The 16 `CombatStateChanged` and `HealthMonitor` graphs per map | Per-map graph read; not needed for the Beacon (they name no Beacon asset) |

## 11. Searches

| # | What | Where | C15 |
|---|---|---|---|
| D47-S1 | Beacon names, effects, `sSkySummon`, `sBeacon` | all 5083 maps, decompressed | `confirmed missing from the inspected sources` (only the § 4 decoys) |
| D47-S2 | Kismet classes able to send a set or ability | all 5083 maps | `confirmed missing from the inspected sources` |
| D47-S3 | Beacon ids in numeric Kismet variables | all 5083 maps, 30109 variables | `confirmed missing from the inspected sources` |
| D47-S4 | Beacon names in non-map packages | 405 `.upk` under `CookedPC` | `confirmed original asset` (§ 5) |
| D47-S5 | `Center` and `Heart` sockets on the Beacon body | `MOB_StraegisBeacon.upk` | `confirmed missing from the inspected sources` |
| D47-S6 | The original server trigger | lost | `unresolved` |

This closes S9 in [beacon-encounter.md](beacon-encounter.md) for map Kismet and `Cine-Marsh_Straegis.upk`. S10 (telegraph or ring systems outside Straegis-VFX) is unchanged.
