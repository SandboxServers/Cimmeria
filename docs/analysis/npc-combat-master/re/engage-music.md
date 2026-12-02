# Combat engagement music: states and triggers (NM-H03)

> **Diataxis type**: reference (evidence record)
> **Audience**: NM-H03b (per-player music state) and anyone restoring combat music
> **Scope**: static reads of cooked client packages (offline copies), the seeds and the Rust server. Nothing here is live-verified: every behavior claim is `TEST ONLY / NOT TESTED LIVE`. No audio was extracted; only cue, bank and node names are cited.
> **Campaign**: [npc-combat-master](../README.md). Packet: [NM-H03](../work-packets-final.md#nm-h03-combat-engagement-music-system-re) (docs only, no code, no seed).

## Summary

- The engagement music system is a client-side Kismet script, `KIS-abilities_human.EngageMusicSystem_Default`, with a subsequence `Balance_Calculator`. It drives one FMOD music event through a `Color` parameter with four states, **Grey, Blue, Yellow, Red**, plus an `Intensity`, `HealthLow` and `FocusLow` parameter. ORIGINAL CLIENT VERIFIED.
- The colour is picked from a "spread": the average enemy level minus the player's level, plus the enemy count minus one. Spread up to 2 is Grey, up to 5 Blue, up to 9 Yellow, above 9 Red. Allies are counted but do not change the colour. ORIGINAL CLIENT VERIFIED (wiring and thresholds); the arithmetic operators are STRONGLY INFERRED (see [Q3](#q3-states-inputs-and-transitions)).
- It is fed by events 5005-5018, which the seed maps to this script in event sets 570 and 1025. The Rust server never fires any of them. CURRENT CIMMERIA IMPLEMENTATION.
- The script keeps its counters in level-scoped named variables (`EMS_*`). In the cooked client those variables are defined only in two historical CellBlock map snapshots, not in any stock zone. So in today's zones the colour can probably not escalate even if the events are fired. STRONGLY INFERRED; a lab probe settles it.
- Recommended path: **`server-only`** (fire the existing events, once per edge; the recipient is UNRESOLVED, Open question 7). That is expected to restore start, stop and the per-event stingers; this is unproven until a lab probe fires 5005 and 5012 in a stock zone (Open questions 1-3). Escalation in stock zones may additionally need a client patch that defines the `EMS_*` variables; that row is in the report's Open items, not here.
- The packet goal paraphrases an EP398 recollection (SGW-H01-c, 1:32:13) of Engage Grey escalating to Engage Blue. That chapter is UNVERIFIED until NM-H01b merges (C18 class Retrospective developer recollection, which only directs a search). The shipped colour names Grey, Blue, Yellow and Red are consistent with the paraphrase; that consistency does not confirm the chapter ([registry](../registry/historical-evidence.md)).

## Evidence key

Each finding carries its contract C18 evidence class and its C2 label. Each search carries a C15 status and names the tree.

| Tree | Path (local, read only; copies made to the scratchpad) |
|---|---|
| QA | `SGW\Stargate Worlds-QA\Working\SGWGame` |
| Launcher | `SGW\Client\game\Working\SGWGame` |
| Editor-download | `SGW\...\Editor-download\extracted\SGWGame` |
| Repo | this worktree: `db/resources/`, `crates/`, `entities/defs/`, `docs/` |

| Asset | Size (bytes) | SHA-256 | Trees |
|---|---|---|---|
| `CookedPC\Packages\KIS-abilities_human.upk` | 5,788,178 | `EEA0AD48...543C7971` | identical in QA, Launcher, Editor-download |
| `Content\audio\globalMR\globalMR.fev` | 20,916 | `8A61A0F8...76DE1AC5` | identical in QA, Launcher, Editor-download |
| `CookedPC\Maps\C62429_CellBlock\C62429_CellBlock.umap` | 131,575 | `B064F45A...5525B439` | QA |
| `CookedPC\Maps\C63682_CellBlock\C63682_CellBlock.umap` | 131,575 | `727FAAE3...D6001834` | QA |

Packages were read with `tools/upk_parser.py` and `tools/kismet_extractor.py` on scratchpad copies. One parser gotcha: in this build a `ByteProperty` tag has **no** enum-name field, although the header version is 486. With the default parser every `MathOperation` and `EventType` byte desynchronises the tag stream and the node's links vanish. Reading with the version forced below 445 decodes them all. Node numbers below are 1-based export indexes in `KIS-abilities_human.upk`.

## Q1: the Kismet sequence

`Sequence EngageMusicSystem_Default` (export 2587) holds three comment frames ("Status", "Combat", "Monitoring") and the subsequence `Balance_Calculator` (2588). Class: Original client asset verified. C2: ORIGINAL CLIENT VERIFIED. C15: confirmed original asset (QA tree, hash-identical in Launcher and Editor-download).

### Events in the script

| Node | Class | Label | EventType byte | Output wiring |
|---|---|---|---|---|
| 2458 | `SeqEvent_CombatStateChanged` | none | n/a | `Enter`: log, `PlayMusic Start` Begin, BC `Combat Enter`, remote event `CombatStopBirds`. `Leave`: log, `PlayMusic Stop` Begin, BC `Combat Leave`, `CombatResumeBirds` |
| 2544 | `SeqEvent_EntityEnemyCombat` | Enemy Aggro | 0 | dedup check, then enemy pool up, `EnemyAggro` prompt, BC `Enemy ++` |
| 2545 | `SeqEvent_EntityEnemyCombat` | Enemy Leash | 1 | dedup check, then enemy pool down, `EnemyLeash` prompt, BC `Enemy --` |
| 2543 | `SeqEvent_EntityEnemyCombat` | Enemy Death | 2 | dedup check, then enemy pool down, `EnemyDeath` prompt, BC `Enemy --` |
| 2531 | `SeqEvent_EntityAllyAction` | Ally Join | 0 | ally pool up, `AllyJoin` prompt, BC `Ally ++` |
| 2532 | `SeqEvent_EntityAllyAction` | Ally Leave | 1 | ally pool down, `AllyLeave` prompt, BC `Ally --` |
| 2536 | `SeqEvent_EntityDeath` | Ally Death | n/a | `Witness` only: if the dead entity is in the squad, ally pool down, `AllyDeath` prompt, BC `Ally --` |
| 2554 | `SeqEvent_HealthMonitor` | none | n/a | `Above`/`Below`: set a low-flag float and poke a `PlayMusic Start` parameter |
| 2552 | `SeqEvent_FocusMonitor` | none | n/a | same, the other flag |
| 2560 | `SeqEvent_PlayerLevelUp` | none | n/a | archetype-specific emitter on bone `ground`, level-up sound, BC `LevelUp Link` |
| 2561 | `SeqEvent_PlayerLevelUp` | none | n/a | no links |
| 2546-2550 | `SeqEvent_EntityMission` | New Mission, Step Advance, Mission Complete, Objective Complete, Objective Unlocked | various | one `PlaySound` each (`mission/gen/new`, `.../step`, `.../complete`, `.../objcomplete`, `.../objunlock`) |

### Music cues (`SeqAct_PlayMusic`)

Eight nodes, each named by its `Cue` property: `Start` (1346), `Stop` (1352), `EnemyAggro` (1349), `EnemyLeash` (1348), `EnemyDeath` (1347), `AllyJoin` (1353), `AllyLeave` (1350), `AllyDeath` (1351). Only `Start` carries a `Parameters` list: `Color`, `FocusLow`, `HealthLow`, `Intensity`, bound to variables of the same names. Each node has the inputs Begin, End, Prompt, Pause, Mute, Reset, Set param 0..3 and IsActive. `Start` and `Stop` are fired on Begin; the six event cues are fired on **Prompt** (a one-shot over the running music). Nothing ever fires `End` on `Start`.

### Variables

- Level-scoped named references (`SeqVar_Named`): `EMS_EnemyCount`, `EMS_EnemyPool`, `EMS_AllyCount`, `EMS_AllyPool`, `EMS_CurrentColor`, `EMS_Enabled`, `EMS_BlueMus`, `EMS_AllyList`. None is defined in this package; see [Q4](#q4-present-but-undriven).
- Local: floats `FocusLow`, `HealthLow`, `Intensity`, and `Modfier` (sic, value 1.0); ints 0, 1, 2, 3 for the colours; a union commented `Color`.
- Per-combatant: a boolean entity variable keyed by the string `Attachment`, read and written with `SeqAct_GetVariable` / `SeqAct_SetVariable` on the enemy. This is the per-enemy de-duplication.

### `Balance_Calculator` (2588)

Inputs: `Ally ++`, `Ally --`, `Enemy ++`, `Enemy --`, `Combat Enter`, `Combat Leave`, `LevelUp Link`. Outputs: `Set Intensity`, `Grey`, `Blue`, `Yellow`, `Red`. External variables: Ally Number (`EMS_AllyCount`), Enemy Number (`EMS_EnemyCount`), Ally Total (`EMS_AllyPool`), Enemy Total (`EMS_EnemyPool`), Modifier (`Modfier`), Intensity. The parent maps `Grey`, `Blue`, `Yellow`, `Red` to `EMS_CurrentColor` = 0, 1, 2, 3, copies that into `Color` and pokes `Start` Set param 0. `Set Intensity` pokes `Start` Set param 3.

Other nodes in the script: `ActivateRemoteEvent` `CombatStopBirds` / `CombatResumeBirds` (ambient birds fall silent in combat), four `SpawnEmitter` (level-up effects per archetype), 23 `Log` nodes with the prefixes `&&&&` and `&&&#`, and unlinked leftovers (`Switch` "Aggro" with three links, `CompareInt`, two `SetBool`, one `SetInt`).

## Q2: events 5005-5018

Names come from `ESequenceEventType` in [`entities/defs/enumerations.xml`](../../../../entities/defs/enumerations.xml) and the same names in `sequence_event_name()` in [`crates/entity/src/abilities/defs.rs`](../../../../crates/entity/src/abilities/defs.rs). The seed's sequence rows are in [`db/resources/Events/Seed/sequences.sql`](../../../../db/resources/Events/Seed/sequences.sql) (lines 2451-2505). The cooked `_570` entry holds the same pairs ([scavdog-attack-binding.md](../../../reverse-engineering/findings/scavdog-attack-binding.md)), which makes the 570 mapping ORIGINAL CLIENT VERIFIED.

| Id | Name | Set 570 seq | Set 1025 seq | Node it should reach (STRONGLY INFERRED) | Server fires it today |
|---|---|---|---|---|---|
| 5005 | Entity_CombatStateChanged | 2694 | 2708 | `CombatStateChanged` Enter/Leave | no |
| 5006 | Entity_HealthMonitor | 2695 | 2709 | `HealthMonitor` | no |
| 5007 | Entity_Mission_NewMission | 2696 | 2710 | `EntityMission` New Mission | no |
| 5008 | Entity_Mission_StepAdvance | 2697 | 2711 | Step Advance | no |
| 5009 | Entity_Mission_Completion | 2698 | 2712 | Objective Complete (by order) | no |
| 5010 | Entity_Mission_ObjectiveUnlocked | 2699 | 2713 | Objective Unlocked | no |
| 5011 | Entity_Mission_MissionComplete | 2700 | 2714 | Mission Complete | no |
| 5012 | Entity_Enemy_Aggro | 2703 | 2715 | `EntityEnemyCombat` EventType 0 | no |
| 5013 | Entity_Enemy_Leash | 2701 | 2722 | EventType 1 | no |
| 5014 | Entity_Enemy_Death | 2702 | 2716 | EventType 2 | no |
| 5015 | Entity_Player_Level | 2704 | 2718 | `PlayerLevelUp` | no |
| 5016 | Entity_FocusMonitor | 2705 | 2719 | `FocusMonitor` | no |
| 5017 | Entity_Ally_Join | 2706 | 2720 | `EntityAllyAction` EventType 0 | no |
| 5018 | Entity_Ally_Leave | 2707 | 2721 | EventType 1 | no |

Class: Original client asset verified (ids, sequences); Strongly inferred (node column).

The node column is STRONGLY INFERRED: the `EventType` bytes 0, 1, 2 of `EntityEnemyCombat` follow the order of 5012, 5013, 5014, and 0, 1 of `EntityAllyAction` follow 5017, 5018. How the client picks the `SeqEvent` node for an event id was not traced in `SGW.exe` (Ghidra was not running this session): UNRESOLVED. C15: not searched in `SGW.exe` (Ghidra not run); searched the QA `KIS-abilities_human.upk` graph and `globalMR.fev` names only, and the findings `npc-attack-presentation.md` and `npc-ai-state-machine.md`, which do not answer it.

**Who raised them in the original.** No original server code or capture exists for these ids; the legacy Python server defines the ids in [`deprecated/python/Atrea/enums.py`](../../../../deprecated/python/Atrea/enums.py) (lines 548-561) and never references them (grep for the names, `music` and `engage` finds no caller). C2: UNRESOLVED. Class: Unresolved (original raiser); Strongly inferred (the script reads the local player's health, focus and level-up). C15: not found by the searches performed (Repo: `deprecated/python`, `crates/`, grep for "music", "engage", event ids 5005-5018). STRONGLY INFERRED: the script reads the local player's health, focus and level-up. Source and recipient are UNRESOLVED. Two readings fit the asset: the local player is the Source (the script reads `SeqVar_Player`, and set 570 is named "Players default event set"), or the NPC is the Source (set 570 is on mob templates, and [npc-attack-presentation.md](../../../reverse-engineering/findings/npc-attack-presentation.md) line 50 says the combat-state event is designed for entities other than the local player). C15: not searched in `SGW.exe`.

**Who raises them in Cimmeria.** Nobody. The only `ESequenceEventType` constant in the cell code is `EVENT_ENTITY_DEATH = 5001` in [`death/side_effects.rs`](../../../../crates/cell-combat/src/cell/abilities/death/side_effects.rs); the other `sequence_map` callers fire ability, hit, item, gate and ring events. CURRENT CIMMERIA IMPLEMENTATION. Class: Current Cimmeria implementation. C15: confirmed missing from the inspected sources (Repo `crates/`).

## Q3: states, inputs and transitions

**States.** The music state is the `Color` parameter of the `Start` cue: Grey (0), Blue (1), Yellow (2), Red (3), plus "not playing" before `Start` Begin and after `Stop` Begin. ORIGINAL CLIENT VERIFIED.

**Difficulty estimate (where it is computed).** All in `Balance_Calculator`, on every `Ally ±`, `Enemy ±` and `Combat Enter/Leave`:

1. Enemy Average = Enemy Total / Enemy Number (node 1267, `MathOperation` byte 3).
2. Adjusted Modifier = Enemy Number − Modifier (1263, byte 1; Modifier is 1.0).
3. Level gap = Enemy Average − player level (1264, byte 1). The player level is read by `GetLevel` on the `SeqVar_Player` pawn on Combat Enter and Leave.
4. Spread = Level gap + Adjusted Modifier (1260, byte 0).
5. Colour: Spread ≤ 2 Grey, ≤ 5 Blue, ≤ 9 Yellow, else Red (`CompareFloat` 2260, 2261, 2262).
6. Intensity: Enemy Total ≤ 1 gives 0.0 (no `Value` stored, class default), ≤ 3 gives 1.0, ≤ 6 gives 2.0, else 3.0 (`CompareFloat` 2257, 2258, 2259).

Wiring, operands and thresholds: ORIGINAL CLIENT VERIFIED. The operator meaning of the bytes (0 add, 1 subtract, 3 divide) is STRONGLY INFERRED: the nodes commented `++` hold 0, those commented `--` hold 1, and an average needs a divide.

Class: Original client asset verified; operator meaning Strongly inferred.

Worked example (same-level enemies, Spread = count − 1): one to three enemies stay Grey, the fourth turns Blue. One enemy three levels above the player is Blue on its own. This is consistent with the unverified EP398 paraphrase (SGW-H01-c); the asset, not the recollection, is the evidence.

**Inputs.** Enemy count and level pool change only through the de-duplicated Aggro, Leash and Death events. The player's own level enters the ally pool on Combat Enter and leaves it on Combat Leave; a level-up during combat adds 1 to the ally pool (a `Gate` opened by Enter, closed by Leave). Ally counts are logged but feed neither colour nor intensity.

**Shipped divergences (what the code does versus the evident intent; STRONGLY INFERRED intent).**

- Intensity compares Enemy **Total** (a sum of levels), not Enemy Number, so at almost any level it sits at 3.0.
- The health and focus wiring is crossed: health-below writes `FocusLow` and pokes Set param 2 (`HealthLow`); focus-below writes `HealthLow` and pokes Set param 1 (`FocusLow`). Each poke therefore sends the other monitor's last value.
- Combat Leave never clears the enemy count or pool; it only logs how many enemies were "left behind". A Combat Enter later logs that combat "resumed" with that count. Counters drift if an Aggro is never matched by a Leash or Death.
- When the enemy pool reaches 0 the script only logs that the battle "should be over"; the music stops only on `CombatStateChanged` Leave.

## Q3b: transitions

| # | Transition | Original input and result | C18 class | C2 |
|---|---|---|---|---|
| 1 | Combat start | 5005, Enter output: `Start` Begin (music on, `Color` = current `EMS_CurrentColor`), birds stop, Combat Enter adds the player's level to the ally pool and recomputes colour and intensity | Original client asset verified | ORIGINAL CLIENT VERIFIED (graph); what selects Enter versus Leave for one event id: UNRESOLVED (Open question 1). C15: not searched in `SGW.exe` (Ghidra not run); searched the QA `KIS-abilities_human.upk` graph and `globalMR.fev` names only, and the findings `npc-attack-presentation.md` and `npc-ai-state-machine.md`, which do not answer it. |
| 2 | Escalation | 5012 for an enemy whose `Attachment` is unset: set it, add its level to the pool, `EnemyAggro` prompt, Enemy +1, recompute; colour rises when Spread crosses 2, 5, 9 | Original client asset verified | ORIGINAL CLIENT VERIFIED |
| 3 | De-escalation | 5013 or 5014 for an enemy whose `Attachment` is set: clear it, subtract its level, prompt, Enemy −1, recompute | Original client asset verified | ORIGINAL CLIENT VERIFIED |
| 4 | Combat end | 5005, Leave output: `Stop` Begin, birds resume, Combat Leave removes the player's level from the ally pool; enemy counters are not reset | Original client asset verified | ORIGINAL CLIENT VERIFIED |
| 5 | Player death | No EMS node handles the local player's death. The `Death` script references `EMS_DeathThreat` and `EMS_GotPlayer`; that link was not traced | Unresolved | UNRESOLVED. C15: not searched exhaustively (QA `KIS-abilities_human.upk`, `Death` sequence not walked) |
| 6 | NPC death | Row 3 with 5014 (`EnemyDeath` prompt). Event 5001 maps to the `Death` script, not to EMS | Original client asset verified | ORIGINAL CLIENT VERIFIED |
| 7 | Leash | Row 3 with 5013 (`EnemyLeash` prompt) | Original client asset verified | ORIGINAL CLIENT VERIFIED |
| 8 | Reset | No reset node. A second Aggro on a counted enemy only logs an error; a Death or Leash on an uncounted one likewise | Original client asset verified | ORIGINAL CLIENT VERIFIED (absence within this script) |
| 9 | Zone transition | No node. The `EMS_*` variables live in the level, so a level change presumably drops them; whether the FMOD music event survives a level change is unknown | Unresolved | UNRESOLVED. C15: not searched exhaustively (QA package and two maps only) |
| 10 | Several opponents entering or leaving | Each distinct enemy counts once (per-enemy `Attachment`); each entry or exit is its own 5012 / 5013 / 5014 | Original client asset verified | ORIGINAL CLIENT VERIFIED |
| 11 | Ally join, leave, death | 5017 / 5018: pool and count change, `AllyJoin` / `AllyLeave` prompt, recompute (colour unaffected). Ally Death needs `SeqEvent_EntityDeath` `Witness` in this script, but no event id maps EMS for death | Original client asset verified (Join, Leave); Unresolved (Ally Death) | Join/Leave ORIGINAL CLIENT VERIFIED; Ally Death reachability UNRESOLVED. C15: not searched in `SGW.exe` (Ghidra not run); searched the QA `KIS-abilities_human.upk` graph and `globalMR.fev` names only, and the findings `npc-attack-presentation.md` and `npc-ai-state-machine.md`, which do not answer it. |
| 12 | Extra: health, focus, level-up, missions | 5006 / 5016 set the low flags (crossed, above); 5015 plays the level-up sound and effect and adds 1 to the ally pool in combat; 5007-5011 play mission sounds, not music | Original client asset verified | ORIGINAL CLIENT VERIFIED |

C15 for rows 1-4, 6-8, 10-12: confirmed original asset (QA tree; same hash in Launcher and Editor-download).

**Music package and cues.** The FMOD project `Content\audio\globalMR\globalMR.fev` contains the names `EnemyAggro`, `EnemyDeath`, `EnemyLeash`, `AllyJoin`, `AllyLeave`, `AllyDeath`, `Color`, `Intensity`, `HealthLow` and `FocusLow` (ASCII name search, no contents copied). Its sample banks include `globalMR_emsG`, `globalMR_emsB`, `globalMR_emsY`, `globalMR_emsR` and `globalMR_emsSt`. Class: Original client asset verified. C2: ORIGINAL CLIENT VERIFIED for the names. That `ems` means Engage Music System and G/B/Y/R/St mean Grey, Blue, Yellow, Red and stings is STRONGLY INFERRED from naming. No other of the 281 `.fev` files in the QA tree carries those names. C15: confirmed original asset (QA, Launcher, Editor-download). The FMOD event path the `Start` cue resolves to was not decoded: UNRESOLVED. C15: not searched in `SGW.exe` (Ghidra not run); searched the `globalMR.fev` names only (QA, Launcher, Editor-download), and the findings `npc-attack-presentation.md` and `npc-ai-state-machine.md`, which do not answer it.

## Q4: present but undriven

- **Present.** The script, its cues and the FMOD project ship in all three trees. ORIGINAL CLIENT VERIFIED. Class: Original client asset verified.
- **Undriven.** The server fires none of 5005-5018. CURRENT CIMMERIA IMPLEMENTATION. Class: Current Cimmeria implementation.
- **Templates.** Set 570 ("Players default event set") is on 312 `mob` and 4 `pet` rows of the entity-template seeds (316); 254 rows have a NULL event set (165 `mob`, 79 `being`, 10 `spawnable`); no template uses set 1025 ("Mob event set"), which the server hard-codes only for death (`send_death_sequence`). No `player` or other class carries 570. Class: Current Cimmeria implementation (the seeds are a later reconstruction, not original server data). C2: CURRENT CIMMERIA IMPLEMENTATION. C15: confirmed over all 16 `db/resources/Entities/Seed/entity_templates*.sql` files (quote-aware split, 570 tuples, 0 unparsed rows). The scavdog finding records that every creature template in its sample uses 570.
- **State variables missing in stock zones.** Every `EMS_*` reference in the script is a `SeqVar_Named`. A raw byte search of all 5,488 cooked packages and maps in the QA tree for `EMS_EnemyCount` found it only in `KIS-abilities_human.upk` and the two historical CellBlock snapshots `C62429_CellBlock` and `C63682_CellBlock`. Their `Main_Sequence` defines `EMS_Enabled` (true), `EMS_EnemyCount`, `EMS_EnemyPool`, `EMS_AllyCount`, `EMS_AllyPool`, `EMS_CurrentColor`, `EMS_DeathThreat`, `EMS_DeathThreatBool`, `EMS_GotPlayer`, `EMS_Source`, `EMS_Target` and `EMS_BlueMus` / `EMS_YellowMus` / `EMS_RedMus`. ORIGINAL CLIENT VERIFIED. Class: Original client asset verified. The stock `Castle_CellBlock` and every other zone have no hit. C15: not searched exhaustively (a package whose name table is compressed would hide a hit; compression flags were not checked per package).
- **Consequence.** The system was apparently being prototyped in CellBlock in the last builds and never wired into the other zones or the server. In a stock zone the counters probably have nowhere to live, so Combat Enter would start the music at Grey and never escalate. STRONGLY INFERRED. Class: Strongly inferred. It depends on how `SeqVar_Named` resolves for a script the `SequenceManager` instantiates on a pawn ([npc-attack-presentation.md](../../../reverse-engineering/findings/npc-attack-presentation.md#the-clients-path-for-onsequence-ghidra-sgwexe)), which was not traced.

## Q5: restoration paths

| Path | What it restores | How it avoids restarts | Several players | Class |
|---|---|---|---|---|
| A. Fire the existing events | Start and stop of combat music and the six stingers in every zone; escalation wherever the `EMS_*` variables resolve | Send 5005 only on the edge of the player's own in-combat state. Send 5012 once when an NPC first enters combat with that player; 5013 or 5014 once when it leashes or dies. Never per attack, target switch or AI tick. The client also ignores a repeat Aggro for a counted enemy | Each client runs its own copy with its own counters. Recipient and Source are UNRESOLVED (Open question 7; C15: not searched in `SGW.exe`); if the player is the Source, look up (1025, id) as `send_death_sequence` does, since set 1025 holds all of 5005-5018 and 570 is not known to be a player set. Two players fighting one NPC would each need their own 5012 if the recipient is the player | `server-only` |
| B. Define the variables in the zones | Escalation Grey to Red in stock zones | as A | as A | `client-patch` (D-NM44; see report Open items) |
| C. Fix the shipped divergences | Intensity from enemy count; uncrossed health/focus | as A | as A | `client-patch` (not recommended: it changes original behaviour) |

**Recommended: A, `server-only`.** It needs no new opcode: the client already handles `onSequence` with event set 570 and these sequence ids. Whether it is harmless is UNPROVEN: the client's handling of an unexpected event id or Source was not read, so the first lab probe must check for a client error before the path ships. B is only needed if a lab probe shows that A does not escalate in a stock zone.

**Server requirements for A (input to NM-H03b).** Keep a per-player set of NPCs the player is engaged with. On insert, fire 5012; on removal by leash, 5013; by death, 5014; the first insert also fires 5005 (enter), and the set emptying fires 5005 (leave). Every 5012 must be paired with exactly one 5013 or 5014, because the client never resets its counters. How the client tells Enter from Leave on one event id is UNRESOLVED (Open question 1). C15: not searched in `SGW.exe` (Ghidra not run); searched the QA `KIS-abilities_human.upk` graph and `globalMR.fev` names only, and the findings `npc-attack-presentation.md` and `npc-ai-state-machine.md`, which do not answer it. The player's `BSF_InCombat` state field is the most likely input (STRONGLY INFERRED), so set it before firing 5005.

## Open questions

1. Which field selects `CombatStateChanged` Enter versus Leave (and `HealthMonitor` / `FocusMonitor` Above versus Below)? Evidence: decompile the `SeqEvent_CombatStateChanged` factory (`0x00dcdc80`, [npc-ai-state-machine.md](../../../reverse-engineering/findings/npc-ai-state-machine.md#combat-state-system)) and its activation, or a lab probe.
2. How does the client map an event id to a `SeqEvent` node inside the script? Evidence: Ghidra on the `SequenceManager` play path (`FUN_00d06f30`, `FUN_00d06dd0`).
3. Do `SeqVar_Named` references resolve in a stock zone? Evidence: lab probe, fire 5012 four times and read the `Color` parameter, or trace named-variable lookup.
4. Does a native path (for example `onStateFieldUpdate` with `BSF_InCombat`) raise `SeqEvent_CombatStateChanged` without the server? [npc-attack-presentation.md](../../../reverse-engineering/findings/npc-attack-presentation.md) notes the event exists but not who raises it.
5. The FMOD event path behind the `Start` cue, and whether it survives a level change.
6. What the `Death` script does with `EMS_DeathThreat` and `EMS_GotPlayer`.
7. Who is the Source of 5005-5018 (player or NPC), and which event set carries them for a player? Evidence: Ghidra on `FUN_00d06f30` and `FUN_00d06dd0`, or a lab probe with each reading.

## Evidence trail

| Claim | Evidence |
|---|---|
| Script, cues, thresholds, wiring | `KIS-abilities_human.upk` exports 2458-2588 and their variables (QA copy, hash above) |
| `ByteProperty` without enum name | the same package decodes cleanly only with the version check below 445; every `MathOperation` and `EventType` then reads 0-3 |
| Event names | [`enumerations.xml`](../../../../entities/defs/enumerations.xml), [`defs.rs`](../../../../crates/entity/src/abilities/defs.rs), [cinematic-system.md](../../../gameplay/cinematic-system.md) |
| Sequence and set mapping | [`sequences.sql`](../../../../db/resources/Events/Seed/sequences.sql), [`event_sets_sequences.sql`](../../../../db/resources/Events/Seed/event_sets_sequences.sql), [`event_sets.sql`](../../../../db/resources/Events/Seed/event_sets.sql) |
| Server fires only 5001 | [`death/side_effects.rs`](../../../../crates/cell-combat/src/cell/abilities/death/side_effects.rs) |
| Named-variable definitions | `C62429_CellBlock.umap`, `C63682_CellBlock.umap` exports 130-180 (QA copies, hashes above) |
| Music project | `globalMR.fev` and its banks (QA, Launcher, Editor-download) |
| Historical lead | [historical-evidence.md](../registry/historical-evidence.md), row SGW-H01-c (unverified until NM-H01b merges) |
