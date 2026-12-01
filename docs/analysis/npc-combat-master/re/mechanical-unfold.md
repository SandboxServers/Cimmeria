# NM-H06b: which robot unfolds, and how

**TEST ONLY / NOT TESTED LIVE.** Every finding here comes from offline reads of copies of the client trees. No lab run, no x64dbg, no live client.

> **Packet:** NM-H06b ([work-packets-final.md](../work-packets-final.md), Wave J1), 2026-12-01.
> **Question:** a developer recalls a robot with a mechanical unfold ([historical-evidence.md](../registry/historical-evidence.md), row SGW-H01-d). Which NPC is it, and how does the unfold play?
> **Labels:** each finding carries a C18 class ([§ Contract C18](../work-packets-final.md#contract-c18-historical-evidence-classes)) and a C2 label. Each search carries a C15 status (`found`, `absent-verified`, `not-searched-exhaustively`) and names the tree it read.
> **Copyright:** this doc cites paths, export numbers, names, sizes and hash prefixes only. No client bytes, transcript text or decompiled body is copied.

## TL;DR

- **No sequence named `unfold` or `fold` exists on any mechanical mesh in any of the three trees.** The only `fold` names are static props and a material-expression class. C18 Not implemented in the inspected original build. ORIGINAL CLIENT VERIFIED (absence), QA tree build (`SGW.exe` 31,228,448 bytes, § 2.1), Editor download and launcher install, C15 `absent-verified` for AnimSequence names.
- **So which robot the developer meant is UNRESOLVED.** No template can be called "the unfolding robot" on asset evidence alone. Nothing below assigns the recollection to a body.
- **The strongest dormant-to-awake candidate is the Straegis Beacon** (templates 77 and 1568). Its one package holds a full cycle: `Wakeup_PreBegin`, `Wakeup_Begin`, `Wakeup_End`, `Wakeup_Idle`, `Activate`, `Deactivate_Begin` and `Deactivate_Idle`. The clips are ORIGINAL CLIENT VERIFIED. The match to the recollection is STRONGLY INFERRED at most, and only as a candidate.
- **The second candidate is the BattleWalker** (templates 70 and 1569). Its `sRtoT` and `sTtoR` clips pair with a separate `BattleWalker_Turret_Anim` set. A robot-to-turret transform is STRONGLY INFERRED from the names and the set. The packet rule forbids assigning the unfold to it without asset evidence, and no asset names it an unfold.
- **No cooked trigger exists for any of these clips.** No map, Kismet package, cooked sequence-event script, ability, effect or `SGW.exe` string names them. On both bodies the clips are reachable only through the `Playback` one-shot node. Starting them would need a server-sent sequence event that plays a one-shot. STRONGLY INFERRED.
- **Neither body has any sound.** No FMOD bank, `BodySounds` entry or Kismet sound names the Beacon or the BattleWalker ([sound-inventory.md](sound-inventory.md) § Mechanical). ORIGINAL CLIENT VERIFIED (absence).

## 1. Historical source

| Row | What it says (paraphrase) | C18 class | C2 label |
|---|---|---|---|
| SGW-H01-d (EP398, 1:37:59) | Chapter titled "mechanical personality" in the EP398 sound chapter list (1:37:59); the transcript was not read. The robot and the unfold come from the packet brief, not the source | Retrospective developer recollection | UNRESOLVED (the registry lists the row as unverified; EP398 not fetched) |
| SGW-H05-h1 (EP442, 1:17:11) | Straegis parts were meant to separate, reassemble, orbit a torso and levitate | Retrospective developer recollection | STRONGLY INFERRED at most |

The registry's "what would confirm it" for SGW-H01-d is a search of the cooked packages for the trigger-time script. § 2 is that search. It found clips but no trigger (§ 4.2).

SGW-H05-h1 describes Straegis bodies that come apart. That fits a Straegis unfold better than a walker, but it is a second recollection, not an asset. It raises no label above STRONGLY INFERRED.

## 2. Searches

### 2.1 Trees read

| Tree | Path (outside the repo) | What was copied and read | Notes |
|---|---|---|---|
| QA | `SGW\Stargate Worlds-QA\Working\SGWGame` | 420 `.upk`/`.u` (2.737 GB), 5,364 `.umap`/`.fev` (2.888 GB), the `.lua`, `.int`, `.ini`, `.layout` and `.txt` files, 24 cooked `.pak`, 6 `.xml`, `SGW.exe` (31,228,448 bytes) | Baseline tree |
| Launcher install | `SGW\Client\game` | Only files that differ from QA | Packages: 408 identical, 0 differ, 10 extra (engine packages: `EngineResources`, `EditorMeshes` and the like). Maps and FEV: 4,173 identical, 0 differ, 0 extra |
| Editor download | `SGW\Editor-download\extracted\SGWGame` | Only files that differ from QA | Packages: 402 identical, 10 differ, 8 extra (`*MapData`, the `.u` script packages, `HT-Building(_orig)`, `LocalShaderCache`, `Wep-AG`). Maps and FEV: 4,208 identical, 652 differ, 564 extra |

Every read was on a copy in the session scratchpad. Nothing was written to a client tree.

### 2.2 Searches run

| # | Search | Tree | Result | C15 |
|---|---|---|---|---|
| S1 | Every `AnimSequence` export's `SequenceName`, `SequenceLength`, `NumFrames` and outer AnimSet, plus every `SkeletalMesh` export (96 QA packages hold one or both) | QA, launcher, Editor | Inventory; transform hits in § 3 | `found` |
| S2 | `SequenceName` regex `fold\|deploy\|transform\|activ\|open\|close\|wake\|transition\|rtot\|ttor\|extend\|retract\|assembl\|pack\|expand\|collapse\|sleep\|dormant\|awak\|boot\|power\|shutdown\|stand\|unfurl\|morph\|setup\|emerge\|rise` | QA, launcher, Editor | Hits only in the packages of § 3 and in `ANM-Props` (BigFlower `Open`/`Close`, a plant) | `absent-verified` for `unfold`/`fold` |
| S3 | Name-table scan of every package and map for the brief's keywords plus `wakeup`, `sleep`, `dormant`, `powerup`, `standup` and similar | QA, launcher, Editor | The only `fold` names are `LUS-BoxUnfolded00` (a slum box prop), `FMaterialUniformExpressionFoldedMath`, scaffold names, and `EM-DeployBridge*`/`EM-DeployCrane*` (static Earth Military props) | `absent-verified` |
| S4 | Name-table scan of 6,715 packages and maps for the exact transform names (`Wakeup_*`, `Deactivate_*`, `Activate`, `sRtoT`, `sTtoR`, `PtoA`, `DTransition`, `sCrouchtoStand`, `sStandtoCrouch`) | QA, Editor | Each name lives only in its own body package (plus `Straegis.upk` for the Fighter pair). `Activate` also appears in `UI\Flash\Activate.upk` (a Flash minigame, `GFxMovieInfo`) and `VFX-Weapons` | `absent-verified` for a map or Kismet reference |
| S5 | Raw byte grep, ASCII and UTF-16, for `unfold`/`Unfold`/`Fold` in the 10 packages that do not parse (Editor `.u` script packages and `LocalShaderCache`) | Editor | `Engine.u` holds cloth and editor comments only; no animation name | `absent-verified` |
| S6 | Every entry of the 24 cooked `.pak` ZIPs (abilities, effects, items, dialogs, missions, interactions, the Kismet sequence and set events, text strings) for the transform names and the two body names | QA | Only prose (stealth abilities, dialog and mission text). Sequence-event rows name a Kismet script and an event, not a clip; the only mechanical script names are `KIS-SA_Deployable_*`, `KIS-SA_Beam_Source` and the camera-only Cellblock `StraegisAttack` Matinee | `absent-verified` for a cooked trigger row |
| S7 | `SGW.exe` copy, ASCII and UTF-16, for the transform names | QA | None | `absent-verified` |
| S8 | All 281 `.fev` banks for `beacon`, `battlewalker`, `walker`, `straegis`, `unfold`, `wakeup`, `robot`, `mech` | QA | None. The mechanical banks are `mob_caDroneFlyer`, `turret_gen`, `drone_attack_*` and `abil_strae` (nine beam schools) | `absent-verified` |
| S9 | `BodyComponent.KismetData`, `BodySounds`, `BodySet` and AnimTree nodes of the Beacon and BattleWalker packages | QA | § 4 | `found` |
| S10 | Seeds: `entity_templates*.sql`, `db/resources/Visuals/Seed/body_components.sql`, `db/resources/Visuals/Seed/body_sets.sql` for the mechanical bodies | Repo | § 3 template column | `found` |

The `.pak` and `.fev` searches (S6, S8) ran on the QA tree only. The launcher tree holds no differing map or FEV file. The Editor tree's 652 differing maps were name-table scanned (S3, S4) but not byte-grepped for Matinee curve data.

## 3. Candidates

Every row is ORIGINAL CLIENT VERIFIED (C18 Original client asset verified) for the clip, unless marked otherwise. The templates come from `db/resources/Entities/Seed/entity_templates.sql`, `entity_templates_debug_area_lineup.sql` (1562-1570), `entity_templates_debug_area_roster.sql` (1396) and `entity_templates_beta_e1.sql` (2333) (CURRENT CIMMERIA IMPLEMENTATION) and from [bindings-mechanical.md](../registry/bindings-mechanical.md). Package paths are under `CookedPC\Packages\Character\` in the QA tree.

| Body package (size, SHA-256 prefix) | Mesh export | Clip (export, length, frames, AnimSet) | Templates (mesh link) | Reading of the clip | Label |
|---|---|---|---|---|---|
| `MOB_StraegisBeacon.upk` (746,988, `F14273E3197CD54B`) | 35 `Beacon_Mesh` | `Wakeup_PreBegin` (13, 2.533 s, 76), `Wakeup_Begin` (14, 0.867 s, 26), `Wakeup_End` (15, 2.500 s, 75), `Wakeup_Idle` (16, 0.700 s, 21), `Deactivate_Idle` (17, 1.033 s, 31), `Deactivate_Begin` (18, 1.333 s, 40), `Activate` (19, 1.433 s, 43); all `Beacon_Anim` (export 21) | 77 "Straegis Beacon", 1568 lineup; body set `BS_MOB_StraegisBeacon`, component `MOB_StraegisBeacon00_00` | A dormant, wake, active and deactivate cycle | Clips ORIGINAL CLIENT VERIFIED; reading STRONGLY INFERRED |
| `MOB_BattleWalker.upk` (1,341,766, `D5D5F1A8EB936CB5`) | 241 `BattleWalker_Mesh` | `sRtoT` (44, 3.100 s, 93), `sTtoR` (45, 3.600 s, 108), `BattleWalker_Generic_Anim`; turret set `BattleWalker_Turret_Anim`: `sRAttack1` (46), `sHit` (47), `sDeath1` (48), `sDeath1Pose` (49) | 70 "BattleWalker", 1569 lineup; `BS_MOB_BattleWalker`, `MOB_BattleWalker00` | Robot to turret and back | Clips ORIGINAL CLIENT VERIFIED; reading STRONGLY INFERRED |
| `MOB_Goauld_Drone.upk` (658,693, `AB4694AEC94AEA22`) | 133 `MOB_GoauldDrone00` | `PtoA` (28 in `Combat`, 39 in `Relaxed`; 2.333 s, 70) | 69 "Malfunctioning Drone", 1396, 1565, 2333 (disabled prop) | Passive to active; not an unfold | Clip ORIGINAL CLIENT VERIFIED; reading STRONGLY INFERRED |
| `MOB_StraegisFighter.upk` (4,652,028, `759AA1DBC45A1A75`) | 1755 `StraegisFighter` | `sCrouchtoStand` (35, 0.667 s, 20), `sStandtoCrouch` (53, 0.967 s, 29), `Generic`; same pair in `Straegis.upk` (27, 45) | 78, 1567, 350 (summoned pet) | A posture change | ORIGINAL CLIENT VERIFIED |
| `MOB_StraegisTitan.upk` (4,283,273, `C453D28597A9B202`) | 39 | `DTransition` (17, 2.700 s, 81) | 79, 1570 | A damage-state change ([titan-restoration.md](titan-restoration.md)) | ORIGINAL CLIENT VERIFIED |
| `MOB_AncientDrone.upk` (1,607,745, `4ACE842B47F8E710`) | 131 | `Spawn` (21, 1.167 s, 35), `Idle2_begin` (19), `Idle2_End` (20) | 81, 1566 | An appear clip; no SequenceListPlayer to play it | ORIGINAL CLIENT VERIFIED |
| `WP-Human.upk` (20,425,743, `7A4056D7FB169BF5`) | 360..374, the `DP-*`/`Dp-*` deployables | Only `Idle` (8, 4.0 s) in `DP_IdleAnim` | No NPC template; player deployables | No unfold clip | ORIGINAL CLIENT VERIFIED (absence) |

Bodies with no transform clip: `MOB_CA_DroneTank` (templates 4, 145, 1563, 1564), `MOB_AN_Android` (1562, no AnimSequence) and `BS_Drones` (Attack, Base, Defense and Science drones, no AnimSequence). ORIGINAL CLIENT VERIFIED (absence).

H06b-2: every candidate above links mesh to template through the seed `body_set` and `components` columns. No row assigns the recollection to a template.

## 4. Best candidate: Straegis Beacon (templates 77, 1568)

The Beacon is the best candidate because it is the only mechanical body with a full dormant-to-active cycle. This is a ranking of candidates, not an identification. Whether the developer meant the Beacon is UNRESOLVED.

### 4.1 The body, item by item

| Item | Finding | C18 | C2 |
|---|---|---|---|
| Folded idle | `Deactivate_Idle` (export 17, 1.033 s) is the only dormant loop candidate. The AnimTree's always-on node is `AnimNodeSequence` export 10, which loops `Idle` (2.500 s), not `Deactivate_Idle` | Original client asset verified | ORIGINAL CLIENT VERIFIED (node); STRONGLY INFERRED (reading) |
| Activation trigger | No cooked asset starts the cycle (§ 2.2 S4, S6, S7). The tree is `AnimTree` 22 to `SGWAnim_MaskChooser` 33 (`PlaybackChooser`, choice `Playback`) over the `Idle` node 10 and `SGWAnim_SequenceListPlayer` 34 (`Playback`, with an empty cooked `Sequences` list). A wake can play only as a one-shot on `Playback` | Original client asset verified | ORIGINAL CLIENT VERIFIED (tree); UNRESOLVED (trigger) |
| Unfold | `Wakeup_PreBegin`, `Wakeup_Begin`, `Wakeup_End` (5.9 s together), then `Wakeup_Idle` or `Activate`. The order comes from the names | Original client asset verified | ORIGINAL CLIENT VERIFIED (clips); STRONGLY INFERRED (order) |
| Deactivation | `Deactivate_Begin` (1.333 s) into `Deactivate_Idle` | Original client asset verified | ORIGINAL CLIENT VERIFIED (clips); STRONGLY INFERRED (order) |
| Sounds by name | None. No FEV bank, `BodySounds` is empty, and the only `KismetData` entry is `Abilities` to `Death_MOB_StraegisBeacon` (export 25) | Not implemented in the inspected original build | ORIGINAL CLIENT VERIFIED (absence), QA tree build (`SGW.exe` 31,228,448 bytes), `absent-verified` |
| Defensive posture | No guard or shield clip. The Beacon has `Hit` (11) and `sDeath1` (20) only | Not implemented in the inspected original build | ORIGINAL CLIENT VERIFIED (absence) |
| Mechanical locomotion | None. The tree has no `BlendBySpeed` and the set has no walk or run clip. The Beacon is a stationary body | Original client asset verified | ORIGINAL CLIENT VERIFIED |
| Vocalisations and threat sounds | None found (same searches as sounds) | Not implemented in the inspected original build | ORIGINAL CLIENT VERIFIED (absence) |
| Must the server send an event? | Yes, if the cycle is to play at all. The clips are reachable only through `Playback`. The one-shot path is `KIS-SA_Effect_Source` through `SeqAct_PlayOneShot` from a server-sent sequence event. The BodySet caches `Playback`, so the node lookup finds it ([creature-oneshot-activation.md](../../../reverse-engineering/findings/creature-oneshot-activation.md)) | Original executable behaviour statically verified (path); inference for this body | STRONGLY INFERRED |

### 4.2 What the server would send

No original sequence row plays any Beacon clip (S6). A restoration would need a new sequence row in `db/resources/` with a one-shot NVP that names `Wakeup_Begin` (and so on), sent when the Beacon aggroes. That is new authoring (RECONSTRUCTED), not restoration. It needs an owner decision before a packet writes it. Whether playback needs a client patch is STRONGLY INFERRED at most: the BodySet caches `Playback`, but what fills `SequenceListPlayer.Sequences` is unread (open item O3). The one-shot NVP key and the chaining of several clips are not verified here (open item O3).

### 4.3 The second candidate: BattleWalker (templates 70, 1569)

| Item | Finding | C2 |
|---|---|---|
| Folded idle | None: the tree's idles are `Idle1`..`Idle5` under `AnimNodeRandom` 22 | ORIGINAL CLIENT VERIFIED |
| Transform | `sRtoT` (3.100 s) and `sTtoR` (3.600 s); a turret set with its own attack, hit and death | ORIGINAL CLIENT VERIFIED (clips); STRONGLY INFERRED (robot-to-turret) |
| Trigger | None cooked. `KismetData` holds only the shared `MOB-Hit*` and `MOB-Death` graphs | ORIGINAL CLIENT VERIFIED (absence) |
| Locomotion | `StandingBlendBySpeed` (export 20) over `sWalk` (23) and `sRun` (24) | ORIGINAL CLIENT VERIFIED |
| Sounds | None ([sound-inventory.md](sound-inventory.md) § Mechanical) | ORIGINAL CLIENT VERIFIED (absence) |
| Server event | The same `Playback` one-shot path (BodySet caches `Playback`, per [creature-oneshot-activation.md](../../../reverse-engineering/findings/creature-oneshot-activation.md)). Once in turret mode the body would need the turret set's clips, and no node switches AnimSets | STRONGLY INFERRED; turret-mode handling UNRESOLVED |

A turret transform is not an unfold, and the packet rule forbids assigning the recollection to the BattleWalker without asset evidence. It stays a candidate only.

## 5. A lead that is not asset evidence

Two cooked dialogs (`CookedDataDialogs.pak` entries `_1514` and `_1566`) ask the player to activate drones at the Loop of Kon Garat. C18 Original client asset verified (the text). This names no body, mesh or template. Linking it to a drone body is UNRESOLVED and needs the mission's spawn data (open item O4). The seeds hold one body that fits: template 2333, the disabled malfunctioning drone (`MOB_Goauld_Drone` body, `entity_templates_beta_e1.sql`). Whether the dialogs mean it is UNRESOLVED; the drone has `PtoA` (§ 3), a passive-to-active clip, and no unfold clip.

## 6. Corrections and confirmations

- [bindings-mechanical.md](../registry/bindings-mechanical.md) § 2.4 says no clip is invented from `Activate` or `Wakeup_*`. This doc agrees and adds the export numbers, lengths and the tree wiring.
- [creature-oneshot-activation.md](../../../reverse-engineering/findings/creature-oneshot-activation.md) says the BattleWalker can play a one-shot. This doc adds that its transform clips have no cooked trigger.
- No earlier doc is contradicted.

## 7. Open items

| Id | Question | What would settle it |
|---|---|---|
| O1 | Which robot did the developer mean? | The EP398 chapter at 1:37:59 rewatched for a named NPC or visible footage; a second build with a clip named for the unfold |
| O2 | Is `Deactivate_Idle` the Beacon's spawn pose? | An NM-V lab probe that plays each Beacon clip through a seeded one-shot and screenshots it |
| O3 | Can one sequence row chain `Wakeup_PreBegin` to `Wakeup_End` to `Activate`? | Read how `SequenceListPlayer.Sequences` is filled (U5 in [creature-animation-path.md](../../../reverse-engineering/findings/creature-animation-path.md)) |
| O4 | Which bodies are the Kon Garat drones? | The mission's spawn and interaction rows for dialogs 1514 and 1566 |
| O5 | Does any of the 652 differing Editor maps hold a Matinee that drives a Beacon or BattleWalker clip? | A Matinee track decoder over those maps; the name-table scan (S4) found no reference |

Proposed client-patch rows: none proposed. That playback needs no patch is STRONGLY INFERRED for the Beacon and UNRESOLVED for the BattleWalker turret set (§ 4.3). Adding sounds would need a new FEV bank (a client asset), which is already covered by the missing-sound rows (M7, M8) in [sound-inventory.md](sound-inventory.md).
