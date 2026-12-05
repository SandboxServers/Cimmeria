# Combat music: #2182 validation and the escalation system (NM-H07)

> **Diataxis type**: reference (evidence record)
> **Audience**: the lab row that validates combat music (its own lab row; NM-V13 is the sound-propagation row of NM-H08), and anyone restoring combat music
> **Scope**: a code read of PR #2182, and static reads of offline copies of the client music project and `SGW.exe`. No audio was extracted or played; only names, ids, sizes and hashes are cited. **Not tested in the game.**
> **Campaign**: [npc-combat-master](../README.md). Packet: NM-H07 ([work-packets-add5b.md](../work-packets-add5b.md)), decision D-NM44 ([addendum-5-disposition.md](../addendum-5-disposition.md)). Builds on the NM-H03 record [engage-music.md](engage-music.md); read that first for the Kismet script.

## Summary

- **H07-1, default state.** PR #2182 (NM-H03b) is **off by default**. The cell reads `CIMMERIA_ENGAGE_MUSIC` once at start, and only `1`, `true` or `yes` turns it on; no config, deploy file or script in the repo sets it. CURRENT CIMMERIA IMPLEMENTATION (sources in [§1](#1-what-2182-sends)). No finding for the orchestrator: the change meets the D-NM44 "default off" rule.
- When on, #2182 sends four `onSequence` edges per player from event set 1025: combat Enter/Leave (5005), Enemy Aggro (5012), Leash (5013) and Death (5014), to that player only. It never sends `Color` or `Intensity`; the client computes them. CURRENT CIMMERIA IMPLEMENTATION.
- **New: the music project is an FMOD Ex interactive music project.** `globalMR.fev` carries a music-system chunk with cues, parameters, themes, segments, links and conditions, not a plain event list. The Kismet `SeqAct_PlayMusic` cue names (`Start`, `EnemyAggro` and the rest) are cue names in that chunk. That answers part of NM-H03 Open question 5. ORIGINAL CLIENT VERIFIED (names, ids and byte values); the chunk meaning is STRONGLY INFERRED from my offline decode ([§2.8](#28-how-the-chunk-was-read)).
- **H07-2, escalation states.** Two parameters drive the combat music. `Color` 0-3 picks one of four combat themes: **Grey** (bank `globalMR_emsG`), **Blue** (`emsB`), **Yellow** (`emsY`) and **Red** (`emsR`). `Intensity` picks a variant inside a theme: three tiers in Grey, Blue and Yellow, four in Red. The music re-checks `Color` at the end of every segment and moves between themes through a bridge segment. STRONGLY INFERRED (decode), labels in [§2.4](#24-escalation-states-h07-2).
- `HealthLow`, `FocusLow` and `RandSeed` are declared but no condition reads them, so the crossed health/focus wiring NM-H03 found cannot be heard. STRONGLY INFERRED.
- Two cue pairs never sound: `AllyJoin` and `AllyLeave` point at themes with no samples, and `EnemyCrit` and `AllyOuch` have sampled stings but no Kismet node prompts them. ORIGINAL CLIENT VERIFIED (absence of samples and of nodes); "never sounds" is STRONGLY INFERRED.
- **Map requirement.** The music project is one scene that holds every cue, so nothing in it is per zone. The zone requirement is NM-H03's: the `EMS_*` counters are defined only in the two historical CellBlock maps. In a stock zone the music is therefore expected to start in Grey and never escalate. STRONGLY INFERRED.
- **H07-3.** No external or new music is proposed. The only client patch mentioned (defining the `EMS_*` variables in stock zones) stays a proposal, for after the lab row.

## Evidence key

C2 labels and C18 classes as in the [contract](../README.md). Each search names its tree and its C15 status.

| Tree | Path (local, read only; copies in the scratchpad) |
|---|---|
| QA | `SGW\Stargate Worlds-QA\Working` |
| Repo | this worktree at `3513e0402` (origin/main, which contains #2182) |

| Asset (QA tree) | Size (bytes) | SHA-256 |
|---|---|---|
| `SGWGame\Content\audio\globalMR\globalMR.fev` | 20,916 | `8A61A0F8...76DE1AC5` (same as NM-H03) |
| `SGWGame\Content\audio\genmus\genStings.fev` | 3,728 | `B08755CC...3549BA61` |
| `binaries\SGW.exe` | 31,228,448 | `109F3077...E4925783` |

Bank sizes in `globalMR\`: `emsG` 1,930,240; `emsB` 1,892,064; `emsY` 1,852,864; `emsR` 1,687,744; `emsSt` 1,981,120 (the combat banks); plus `cast1-3`, `toll1-4`, `sgc1`, `beta1`, `logMain`, `logPrax`, `logSGU`.

## 1. What #2182 sends

PR #2182 "feat(npc): server-driven engagement music edges, default off (NM-H03b)", merged 2026-12-02. Code: [`engage_music.rs`](../../../../crates/cell-combat/src/cell/combat/engage_music.rs), tests [`engage_music_tests.rs`](../../../../crates/cell-combat/src/cell/combat/engage_music_tests.rs). All rows: CURRENT CIMMERIA IMPLEMENTATION (code read; not run in the game).

**When.** A reconciler, `engage_music_tick`, runs on the cell's 100 ms tick ([`message_loop.rs`](../../../../crates/cell/src/cell/service/message_loop.rs) line 121). For each player it compares the set of non-player entities in the player's `threatened_mobs` with the set it has already announced, and sends only the differences. Nothing is sent per attack, per target switch or per AI tick.

| Edge | Trigger | Event id (set 1025, seq) | Source, Target |
|---|---|---|---|
| Enter | the announced set goes from empty to non-empty | 5005 (2708) | player, player |
| Aggro | an NPC joins the player's set | 5012 (2715) | player, NPC |
| Leash | an NPC leaves the set alive | 5013 (2722) | player, NPC |
| Death | an NPC leaves the set dead | 5014 (2716) | player, NPC |
| Leave | the set stays empty for `OOC_HOLSTER_DELAY` (10 s, [`aggro.rs`](../../../../crates/cell-combat/src/cell/combat/threat/aggro.rs) line 129); a new Aggro inside that window cancels it | 5005 (2708) | player, player |
| Player death | Leash for every announced NPC, then Leave; the state is cleared | 5013..., 5005 | as above |

**What.** Each edge is one `onSequence` client method, routed `SelfOnly` through `wire_ledger::send` with context `engage_music`. The argument block is `build_on_sequence_args_pair(seq, source, target, 0)` in [`kismet.rs`](../../../../crates/wire/src/cell/kismet.rs): sequence id, Source, Target, PrimaryTarget 1, ImpactTime 0.0, no NVPs, ViewType 0, InstanceId 0. If the sequence row is missing, nothing is sent and `engage_music_skipped` is logged. Telemetry, target `threat`: `engage_music_mode` once at start, `engage_music_edge` per edge, and `engage_music_color`, a server-side mirror of the client's colour formula that is logged and never sent.

**Default.** `parse_enabled` (line 72) accepts `1`, `true` or `yes`, trimmed, any case; anything else, or the variable unset, is off. `enabled_from_env` reads it once ([`message_loop.rs`](../../../../crates/cell/src/cell/service/message_loop.rs) line 40) and the tick returns at once when off. Tests `disabled_sends_nothing_and_stores_nothing` and `parse_enabled_and_ems_color_thresholds` guard it. `git grep ENGAGE_MUSIC` finds only the server doc table ([`main.rs`](../../../../crates/server/src/main.rs) line 26, "off"), [combat-system.md](../../../gameplay/combat-system.md), the observability target catalog and the test-readiness queue; no `.env`, compose, launcher or setup file sets it. C15: confirmed missing from the inspected sources (Repo, all tracked files).

**Checks against the client evidence.**

| Point | Status |
|---|---|
| Event ids and sequence ids match the seed and NM-H03's table | CURRENT CIMMERIA IMPLEMENTATION, matches [engage-music.md](engage-music.md) Q2 |
| Uses set 1025; the seed puts set 570 on 312 mob templates and 1025 on none. Both sets hold 5005-5018 | divergence by design (NM-H03 Q5 path A advice); whether the client accepts 1025 for a player Source is UNRESOLVED (NM-H03 Open question 7) |
| Player as Source | RECONSTRUCTED (NM-H03 left Source and recipient UNRESOLVED) |
| One event id for Enter and Leave; what tells them apart in the client | UNRESOLVED (NM-H03 Open question 1); #2182 relies on the player's combat state field being set first. STRONGLY INFERRED |
| Every Aggro paired with one Leash or Death | CURRENT CIMMERIA IMPLEMENTATION; matches the client's no-reset counters (NM-H03 Q3b row 8) |
| `Color` and `Intensity` left to the client | consistent with the client asset: `Balance_Calculator` computes them (NM-H03 Q3). ORIGINAL CLIENT VERIFIED for the asset |

## 2. The client music system

### 2.1 Two layers

1. **Kismet** in `KIS-abilities_human.upk`: the `EngageMusicSystem_Default` script counts enemies, computes `Color` and `Intensity`, and calls eight `SeqAct_PlayMusic` nodes by cue name. Fully described in [engage-music.md](engage-music.md). ORIGINAL CLIENT VERIFIED.
2. **FMOD Ex interactive music** in `globalMR.fev`: a chunk tagged `comp` (at file offset `0x239`, 0x4F7B bytes) with sub-chunks `cues`, `prms` (parameters), `lnks` (links with `cond`/`cprm` conditions), `lfsh`/`lfsd` (links from each segment), `tlns`, `sgms` (segments, each listing samples by bank), `thms` (themes) and `scns` (one scene mapping cue to theme). ORIGINAL CLIENT VERIFIED (tags and offsets); their meaning is STRONGLY INFERRED (the tags match FMOD Designer's music system, and the ids cross-reference consistently, [§2.8](#28-how-the-chunk-was-read)).

In `SGW.exe` the RTTI name `.?AVUSeqAct_PlayMusic@@` is present (file offset `0x19C2C50`). The FMOD imports are `fmod_event.dll`, `fmod_event_net.dll` and `fmodex.dll`; by name the client imports `FMOD_EventSystem_Create` and `Event`, `EventParameter`, `DSP` and `System` methods, and **no** `MusicSystem` or `MusicPrompt` symbol. ORIGINAL CLIENT VERIFIED (string search of a copy). So the music calls, if made, go through the event system's virtual interface rather than a named import. STRONGLY INFERRED. The `SeqAct_PlayMusic` native was not decompiled: how a cue name becomes a music prompt is UNRESOLVED. C15: not searched in Ghidra; searched the `SGW.exe` copy's strings only.

### 2.2 Cues

The `cues` table lists 38 cue names with ids; the scene maps each cue id to a theme. Combat cues:

| Cue (id) | Kismet node (NM-H03) | Theme | Bank | Audible content |
|---|---|---|---|---|
| `Start` (0x0E) | 1346, Begin | 0x17, one segment, no samples | none | a silent router that jumps to the colour theme ([§2.5](#25-transitions)) |
| `Stop` (0x0D) | 1352, Begin | 0x12, one segment | `emsG`, 1 sample | an ending phrase |
| `EnemyAggro` (0x0F) | 1349, Prompt | 0x1A, 5 segments | `emsSt` | 4 stings, one per colour |
| `EnemyDeath` (0x10) | 1347, Prompt | 0x1B | `emsSt` | 4 stings, one per colour |
| `EnemyLeash` (0x11) | 1348, Prompt | 0x1C | `emsSt` | 4 stings, one per colour |
| `AllyDeath` (0x12) | 1351, Prompt | 0x1D | `emsSt` | 4 stings, one per colour |
| `AllyJoin` (0x13) | 1353, Prompt | 0x1F, 5 segments | none | **silent**: no segment has a sample |
| `AllyLeave` (0x14) | 1350, Prompt | 0x1E, 5 segments | none | **silent** |
| `EnemyCrit` (0x15) | none | 0x20 | `emsSt` | 4 stings, **never prompted** |
| `AllyOuch` (0x16) | none | 0x21 | `emsSt` | 4 stings, **never prompted** |

Names, ids, theme and bank references: ORIGINAL CLIENT VERIFIED. Cue-to-theme and "silent / never prompted": STRONGLY INFERRED. The four combat loop themes (Grey 0x18, Blue 0x19, Yellow 0x22, Red 0x23) have no cue of their own; only `Start`'s router and the bridges reach them.

The other 28 cues are zone and screen music in the same scene: `cast_*` (6, banks `cast1-3`), `toll_*` (5, `toll1-4`; one is spelled `tolll_hope`), `logon_praxis`, `logon_sgu`, `logon_title` (`logPrax`, `logSGU`, `logMain`), `sgc_milit1` (`sgc1`), `beta1_ent` (`beta1`), and silent ones: `sgc_welc1`, `sgc_milit2` and `sgc_reveal` point at themes with no samples, and the nine `agno_*` cues map to no theme at all. ORIGINAL CLIENT VERIFIED (bytes); "silent" STRONGLY INFERRED. Which map or screen prompts these was not searched (out of scope).

`genStings.fev` is a separate, plain FMOD event project (banks `genStings_creepy`, `_opcore`, `_nmgoauld`; events such as `eerie1L`, `gateReveal`, `micro1`) with no music-system chunk. Nothing ties it to combat. ORIGINAL CLIENT VERIFIED (strings); C15: not searched for callers.

### 2.3 Parameters

| Id | Name | Set by (NM-H03) | Read by a condition |
|---|---|---|---|
| 2 | `Color` | `Start` Set param 0 | yes: 13 equality and 45 range conditions; picks the theme and the sting |
| 1 | `Intensity` | `Start` Set param 3 | yes: 13 conditions; picks the variant inside a theme |
| 5 | `FocusLow` | `Start` Set param 1 (crossed) | **no** |
| 6 | `HealthLow` | `Start` Set param 2 (crossed) | **no** |
| 7 | `RandSeed` | nothing | **no** |
| 8 | `sgcmilit1` | not in the EMS script | yes: 6 conditions, values 0-4, inside the `sgc_milit1` theme only |

Names and ids: ORIGINAL CLIENT VERIFIED. Condition counts: ORIGINAL CLIENT VERIFIED (count of `cprm` records by parameter id). The parameter records hold no ranges (each `prmd` is 4 bytes, the id only). C15 for "no": confirmed missing from the inspected source (every `cprm` in `globalMR.fev`).

### 2.4 Escalation states (H07-2)

**Colour (theme).** Values from the Kismet script (NM-H03 Q3): Spread ≤ 2 Grey, ≤ 5 Blue, ≤ 9 Yellow, else Red.

| `Color` | State | Main theme | Bank | Hub segment | Intensity picker |
|---|---|---|---|---|---|
| 0 | Grey | 0x18 | `emsG` | 0x90 | 0x4A |
| 1 | Blue | 0x19 | `emsB` | 0x94 | 0x4B |
| 2 | Yellow | 0x22 | `emsY` | 0x88 | 0x70 |
| 3 | Red | 0x23 | `emsR` | 0x8C | 0x75 |

Labels Grey, Blue, Yellow, Red: ORIGINAL CLIENT VERIFIED (the Kismet `Balance_Calculator` output names, values 0-3). Value-to-bank mapping: STRONGLY INFERRED (decode: `Start`'s router sends `Color` = 0 to the segment whose samples are in `emsG`, 1 to `emsB`, 2 to `emsY`, 3 to `emsR`). This settles NM-H03's guess that `ems` G/B/Y/R are the four colours. Each sting theme also has a fifth slot for `Color` 3-4 with no samples; the script never sets 4.

**Intensity (variant).**

| Theme | `Intensity` = 0 | 0 < I ≤ 1 | 1 < I ≤ 2 | above |
|---|---|---|---|---|
| Grey | segment 0x42 | 0x44 | 0x45 (I ≥ 1.01) | 0x45 |
| Blue | 0x46 | 0x47 | 0x48 (I ≥ 1.01) | 0x48 |
| Yellow | 0x71 | 0x72 | 0x73 (I ≥ 1.01) | 0x73 |
| Red | 0x76 | 0x77 | 0x78 | 0x79 (I ≥ 2.01) |

Thresholds: ORIGINAL CLIENT VERIFIED (the floats 0, 0.01, 1, 1.01, 2, 2.01, 3 in the `cprm` records). Operator meaning: STRONGLY INFERRED (operator 0 = equals; 6 = within (low, high]; 2 = at least low, used only for the top tier). The script's Intensity is 0-3 and, by NM-H03's shipped divergence, sits at 3 for almost any fight, so in practice the **top tier of each theme plays**. STRONGLY INFERRED. Blue segment 0x49 and Yellow segment 0x74 have samples but no link reaches them. ORIGINAL CLIENT VERIFIED (no link targets them); whether something else plays them is UNRESOLVED.

### 2.5 Transitions

STRONGLY INFERRED (decode of `lnkd` from/to ids, `lfsd` segment-to-link tables and their conditions):

1. **Start.** `Start` → router 0x40 → by `Color`: 0 → 0x4A, 1 → 0x4B, 2 → 0x70, 3 → 0x75.
2. **Inside a theme.** The picker chooses a variant by `Intensity` (§2.4). Each variant links unconditionally to its theme's hub.
3. **At the hub** the music re-reads `Color`. The same colour goes back to that theme's picker. A different colour goes to a bridge segment owned by the target theme, then to the target hub. So escalation and de-escalation happen at a segment boundary, never mid-phrase. All twelve colour pairs have a bridge (for example Grey hub 0x90 → 0x95 Blue, 0x89 Yellow, 0x8E Red; Red hub 0x8C → 0x93 Grey, 0x86 Blue, 0x8B Yellow).
4. **Stings.** `EnemyAggro`, `EnemyDeath`, `EnemyLeash` and `AllyDeath` are prompted over the running loop; each picks one of four stings by `Color` (=0, (0,1], (1,2], (2,3]).
5. **Stop.** Link 0x13F from the Grey picker to the `Stop` segment 0x34 carries a non-parameter condition (`cms`, 9 bytes); how `Stop` ends the Blue, Yellow and Red loops was not decoded. UNRESOLVED.

Segment lengths, tempo and fade rules were not decoded.

### 2.6 Zone and map requirements

| Requirement | Status |
|---|---|
| The combat cues live in one scene with every other cue; nothing in the music project is per zone or per map | ORIGINAL CLIENT VERIFIED (one `scnd` record, 38 cue-theme pairs) |
| `globalMR.fev` and the five `ems*` banks must be loaded. Who loads them and when was not traced | UNRESOLVED. C15: not searched in Ghidra |
| The `EMS_*` counters exist only in `C62429_CellBlock` and `C63682_CellBlock` | ORIGINAL CLIENT VERIFIED (NM-H03 Q4) |
| In a stock zone: `Start` probably plays Grey and never escalates; the stings play their Grey slot | STRONGLY INFERRED (NM-H03 Q4, plus §2.4: an unset `Color` reads as 0) |
| Whether a combat `Start` replaces or overlaps a zone cue that is playing in the same scene | UNRESOLVED |

### 2.7 Reconciliation with the audio inventory

[audio-voice-inventory.md](../../../client/audio-voice-inventory.md) §3 says things this decode contradicts. Not edited here (outside the packet); listed for its owner:

| Inventory says | This decode |
|---|---|
| `emsG` is "Green" (success) | Grey, `Color` 0 (STRONGLY INFERRED; Kismet names it Grey) |
| `Intensity`, `HealthLow`, `FocusLow`, `RandSeed` range 0-1 | `Intensity` conditions run 0-3 and `Color` 0-4; the other three are read by no condition |
| Four parameters | six, including `Color` and `sgcmilit1` |
| `sgc_welc1`, `sgc_milit2`, `sgc_reveal` are SGC themes | their themes have no samples |
| genStings event names "not extractable" | they are readable (`eerie1L`, `gateReveal` and others) |

### 2.8 How the chunk was read

FEV1 file, version bytes `00 00 3A 00`. Each music sub-chunk is `u32 size` (including the 8-byte header) plus a four-letter tag, nested; a scratch script tiled the `comp` chunk exactly with no remainder. Field layouts used: `cprm` = u16 operator, u16 parameter id, u16 zero, f32 low, f32 high; `lnkd` = u32 link id, u32 target segment; `lfsd` = u32 segment id, u16 link count, then link ids; `sgmd` = u32 segment id, u32 theme id, then sample records naming a bank; `scnd` = u32 scene id, u16 count, then (cue id, theme id) pairs; the `cues` and `prms` name lists are `entl` records (count, ids, then NUL-separated names in the same order). Byte values: ORIGINAL CLIENT VERIFIED. Field meanings: STRONGLY INFERRED from internal consistency: every cue and theme id the scene names exists; each hub has exactly four colour links, one per value 0-3; every `Color` range set is contiguous; every segment that names an `ems` bank belongs to the theme of that colour. No published FMOD Ex format description was consulted. The scripts and dumps stay in the session scratchpad, not in the repo.

## 3. Technical validation plan (for its own lab row, not NM-V13)

Purpose: decide whether #2182 may leave "default off". Nothing below has been run. It needs the user's OK and a lab lease; a server-only flag on the lab cell, no client patch.

**Setup.** Lab server with `CIMMERIA_ENGAGE_MUSIC=1` on the lab cell only. Client music volume up (the options event `Event_Option_MusicVolume` exists in `SGW.exe`). Packet tap on the lab session. Record what the lab can record; if audio capture is not available, a human listens.

**What to log.**

| Source | What | Expected |
|---|---|---|
| Server, target `threat` | `engage_music_mode` | `enabled=true` once at cell start |
| Server, target `threat` | `engage_music_edge` | one row per edge, with player, NPC, event id |
| Server, target `threat` | `engage_music_color` | the server's mirror of the colour; compare with what is heard |
| Server, wire ledger | rows with context `engage_music` | one `onSequence` per edge |
| Packet tap | `onSequence` | sequence 2708, 2715, 2722 or 2716, Source and Target as in §1 |
| Client | crash report, client log, error dialogs | none |
| Client telemetry | FMOD seam | **note:** the seam hooks `Event::start` and `Event::stop` imports only ([`fmod.rs`](../../../../crates/client-telemetry/src/hooks/seams/fmod.rs)); music cues use the music system, so they are not expected to show there. A music-system hook is a later proposal, not part of this row |

**Rows.**

| # | Do | Hear | Log |
|---|---|---|---|
| V1 | Flag off; fight one NPC | no new music | no `engage_music_edge`, no 27xx `onSequence` |
| V2 | Flag on, stock zone; hit one same-level NPC | combat music starts; an Aggro sting over it | Enter then Aggro, once each |
| V3 | Keep fighting, switch targets, use several abilities | no restart, no repeated sting | no new edges |
| V4 | Kill it; wait 10 s | Death sting at the kill; after about 10 s the ending phrase and silence | Death, then Leave about 10 s later |
| V5 | Re-aggro within 10 s of the last kill | music continues, no new start | Aggro only, no Leave or Enter |
| V6 | Pull and run until it leashes | Leash sting | Leash, then Leave after 10 s |
| V7 | Fight four same-level NPCs, or one 3+ levels above | stock zone: stays Grey (expected); a change of theme would refute §2.6 row 4 | four Aggro rows; `engage_music_color` shows Blue |
| V8 | Die in combat | music ends | one Leash per engaged NPC, then Leave |
| V9 | Two players, one NPC | each player hears their own music | edges only to each player's own session |

**Pass.** V1-V6, V8 and V9 behave as written with no client error. V7 is information, not pass or fail: a Grey-only result confirms the `EMS_*` gap and opens the client-patch question below. **Fail** on any client error, a restart mid-fight, a sting per hit, or music that does not stop. On fail, the flag stays off and the edge that failed goes back to NM-H03b.

**Telling Grey from Blue by ear.** The four themes use different banks, so the music changes audibly. If a human cannot tell, record the row and compare against a second run with V7's crowd. A sample-name trace would need the music-system hook mentioned above.

## 4. Scope limits (H07-3)

- No external, licensed or newly composed music is proposed. Everything above is the shipped `globalMR` project and banks.
- Client patch, **proposal only**: define the `EMS_*` named variables in stock zone `Main_Sequence`s, copied from the CellBlock snapshots (NM-H03 path B). It is only worth raising if V7 stays Grey. It needs a maintainer decision, a lab load before publishing, and the signed manifest. Not built here.
- Not proposed: fixing the shipped Intensity and health/focus divergences, or wiring `EnemyCrit` and `AllyOuch`. Those change original behaviour.

## Open questions

1. How does `SeqAct_PlayMusic` turn a cue name into a music prompt, and when is `globalMR.fev` loaded? Evidence: decompile the class behind `.?AVUSeqAct_PlayMusic@@` and the event-system setup (headless Ghidra).
2. How does `Stop` end the Blue, Yellow and Red loops, and what is the `cms` condition? Evidence: decode the theme and `cms` records further, or the Ghidra read in 1.
3. Does a combat `Start` replace a zone cue? Evidence: lab, in a zone with zone music (a `cast_*` or `toll_*` cue playing).
4. NM-H03 Open questions 1, 3 and 7 (Enter versus Leave, named-variable resolution in stock zones, Source and set) are still open; V2, V7 and the packet tap answer them in the lab.

## Evidence trail

| Claim | Evidence |
|---|---|
| #2182 behaviour and default | [`engage_music.rs`](../../../../crates/cell-combat/src/cell/combat/engage_music.rs) (`ENV_VAR` line 40, `parse_enabled` line 72), [`message_loop.rs`](../../../../crates/cell/src/cell/service/message_loop.rs) lines 40 and 121, [`kismet.rs`](../../../../crates/wire/src/cell/kismet.rs), [`aggro.rs`](../../../../crates/cell-combat/src/cell/combat/threat/aggro.rs) line 129, `gh pr view 2182` |
| Music chunk, cues, parameters, themes, segments, links | `globalMR.fev` (QA copy, hash above): `cues` at `0x241`, `prms` at `0x477`, `lnks` at `0x52B`, `sgms` at `0x194C`, `thms` at `0x45DB`, `scnd` at `0x5076` |
| genStings is a plain event project | `genStings.fev` (QA copy, hash above), strings only |
| Client music classes and FMOD imports | `SGW.exe` (QA copy, hash above): RTTI `.?AVUSeqAct_PlayMusic@@`, source path `.\Src\UnSequenceMusic.cpp`, import names |
| Kismet script, colours, `EMS_*` maps | [engage-music.md](engage-music.md) |
| FMOD seam scope | [`fmod.rs`](../../../../crates/client-telemetry/src/hooks/seams/fmod.rs) |
