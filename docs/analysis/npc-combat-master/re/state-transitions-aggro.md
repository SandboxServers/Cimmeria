# NM-S01: original NPC state transitions and how aggro was shown

**Type:** RE finding. **Packet:** NM-S01. **Date:** 2026-12-01.

**DOCS ONLY / NOT TESTED IN GAME.** Static reading only: the cooked Kismet paks, the cooked character packages and the FMOD `.fev` banks (all read from offline scratchpad copies), the `.def` files and `enumerations.xml`, the legacy Python under `deprecated/python/`, the seeds, the current crates and the repo's RE findings. No lab, no x64dbg, no Ghidra session, no client launch. No client bytes are copied here; quoted names are ten words or fewer. No code, seed or wire change.

Spec: [NM-S01](../work-packets-ad4b.md#nm-s01-original-state-transitions-and-aggro-presentation-re).

## TL;DR

- The NPC AI state (`AIState`, `EAIState` 0-11) is a cell-only property. The client never learns it. The only per-NPC combat signal the client gets is the **`BSF_InCombat` bit of `onStateFieldUpdate`**; its edge makes the client re-key that being's stance AnimSet (`0x00e01c90` → `0x00e7b4c0`). That is the original per-NPC "aggro look", and the client chooses it.
- The original build binds exactly one client reaction to the aggro-family Kismet events (5005-5018): the **Engage Music** script, a global music cue (`globalMR` `EnemyAggro`), not a per-NPC animation. `Entity_Alert` (5003) and the six stance events (5100-5105) have **no sequence** in the cooked Kismet paks.
- No mob or NPC body package holds a clip named Alert, Notice, Aggro, Taunt or Roar. No mob FMOD bank holds an alert, growl or roar event. Draw and holster are weapon `ComponentKismetData` (`*-Equip`/`*-Unequip`), owned by the weapon, not the body.
- Whether the original server sent `onSequence` 5005/5012 on aggro is **UNRESOLVED**: no original server data exists, and the legacy emulator never sent it.
- The current server sends the `BSF_InCombat` edge to witnesses (`combat_stance.rs`), `onTargetUpdate`, and the death sequence 5001. It sends no 5005/5012 sequence.

## Vocabulary and caps

C2 labels: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Each claim also carries its C18 class, and **no label is higher than its C18 class allows** (the same per-class reading of the C2 cap as [health-focus.md](health-focus.md#vocabulary-and-caps)):

| C18 class | Highest C2 label |
|---|---|
| Design, developer statement or recollection, concept art | STRONGLY INFERRED |
| Original client asset verified | ORIGINAL CLIENT VERIFIED |
| Original executable behaviour statically verified | ORIGINAL CLIENT VERIFIED |
| Not implemented in the inspected original build | ORIGINAL CLIENT VERIFIED (absence), with the build and a C15 status |
| Original server data verified | EARLIEST LEGACY DATA (`db/resources` does not qualify: it is a reconstruction) |
| Current Cimmeria implementation (read from code) | CURRENT CIMMERIA IMPLEMENTATION |

Short forms in tables: **OCV** ORIGINAL CLIENT VERIFIED, **ELD** EARLIEST LEGACY DATA, **CCI** CURRENT CIMMERIA IMPLEMENTATION, **SI** STRONGLY INFERRED. C18 short forms: *asset*, *exe*, *absence*, *legacy*, *current*, *design*.

Each search carries one of the ten C15 statuses of [work-packets-ad4c.md](../work-packets-ad4c.md) and names its tree. "Original client verified" always means read from a shipped file, never seen running.

**Legacy Python caveat.** `deprecated/python/` is the Atrea/Giza emulator. Its names and argument lists mirror the original `.def`s, so its names are ELD; its transition logic is the emulator authors' own and is cited only as "what the legacy emulator did", not as original server behaviour.

## Trees searched

| Tree | What was read | Identity | C15 note |
|---|---|---|---|
| QA, `Working\SGWGame\SourceCache.en-us\` | `CookedDataKismetSetEvent.pak` (676 entries), `CookedDataKismetSeqEvent.pak` (1974 entries), `CookedBehaviorEvents.pak` | SHA-256 `7001949F…56FC`, `D2417385…4A74B` | `confirmed original asset`. In this install the cooked paks live here, not under `CookedData\` as health-focus.md names it |
| QA, `Working\SGWGame\CookedPC\Packages\Character\` | All 130 packages (543 MB): name tables, plus the class of every `AnimSequence` export (5,599 sequences) | parsed with `tools/upk_parser.py` | `confirmed original asset` for the names cited |
| QA, `Working\SGWGame\Content\audio\` | All 281 `.fev` banks, byte scan for event names | | `confirmed original asset` for the names cited |
| QA, `Working\SGWGame\CookedPC\` maps and packages (`.umap`, `.upk`; 5,488 files, 5.31 GB, none over 200 MB) | Level Kismet: whole-file byte scan for `SeqEvent_EntityAlert`, `SeqEvent_EntityEnemyCombat`, `SeqEvent_CombatStateChanged` | | `not searched exhaustively`: `SeqEvent_EntityAlert` in no file; `SeqEvent_EntityEnemyCombat` only in `KIS-abilities_human.upk`; `SeqEvent_CombatStateChanged` in `KIS-abilities_human.upk` and `Cimmeria_Lab1.umap` |
| QA, `Working\binaries\SGW.exe` | Not re-read; addresses are cited from the repo's RE findings | SHA-256 `109F3077…5783` | `not searched exhaustively` by this packet |
| Launcher install, `SGW\Client\game` | Not copied; the two Kismet paks hashed, both equal to QA (`7001949F`, `D2417385`) | Packages 408 identical to QA, 0 differ; maps and FEV 4,173 identical ([mechanical-unfold.md § 2.1](mechanical-unfold.md#21-trees-read)) | `original asset in another distribution` (identical by hash) |
| Editor download, `SGW\Editor-download\extracted\SGWGame` | `CookedPC\Packages\Character` and `Content\audio` `.fev` hashed against QA; `CookedPC` `.umap` and `.upk` compared by size; no `SourceCache.en-us`, so no Kismet paks | Character: 129 of 130 identical by hash (`wep_ag.upk` in QA, `Wep-AG.upk` in Editor); `.fev`: 280 identical by hash, 12 Editor-only (music, dialog, heavy weapons), 1 QA-only (`ui\prp_gen.fev`); other `Packages`: `HT-Building.upk` differs, `HT-Building_orig.upk` Editor-only; `Maps`: 654 differ by size, 509 QA-only, 553 Editor-only | `confirmed original asset` for the 409 identical files; `not searched exhaustively` for the differing and extra files |
| Repo | `entities/defs/`, `deprecated/python/`, `db/resources/`, `crates/`, `docs/` | `main` at `6dbe77aa0` | current |

## 1. State inventory

| State or field | Values | Where it lives | Label |
|---|---|---|---|
| `AIState` (INT32, default 1) | `EAIState`: Spawning 0, Idle 1, Investigating 2, Fighting 3, Leashing 4, Dead 5, Despawning 6, Follow 7, Patrol 8, Wander 9, Submit 10, Error 11 | `SGWMob.def` 26-30, `CELL_PUBLIC`; enum `enumerations.xml` 369-383 | OCV (*asset*: the `.def` ships with the client); the client never receives it |
| `CombatStance` (INT8) | `EStance`: Undefined 0, Defensive 1, Conservative 2, Aggressive 3 | `SGWMob.def` 64-68; `enumerations.xml` 190 | OCV (*asset*) |
| `Aggression` (INT8, default 3) | `EMobAggressionLevel`: HOSTILE 1, SUSPICIOUS 2, NEUTRAL 3, FRIENDLY 4, DEFAULT 5 | `SGWMob.def` 88-92, `CELL_PUBLIC`; `enumerations.xml` 437 | OCV (*asset*) |
| `aggressionOverrides`, `stateLock` (INT8), `stateHistory` (PYTHON), `errorAIState` | per-player overrides; AI bookkeeping | `SGWMob.def` 329, 322-326, 504-508, 498 | OCV (*asset*) |
| `bStateField` | `BSF_*` bits; `BSF_InCombat` = bit 3, `BSF_Holster` = bit 8 | `enumerations.xml` 296-304; sent by `onStateFieldUpdate(INT32)`, `interfaces/SGWBeing.def` 197 | OCV (*asset*) |
| Kismet event ids | `ESequenceEventType`: Entity_Spawn 5000, Entity_Death 5001, Entity_Despawn 5002, Entity_Alert 5003, Entity_CombatStateChanged 5005, Entity_HealthMonitor 5006, Entity_Enemy_Aggro 5012, Entity_Enemy_Leash 5013, Entity_Enemy_Death 5014, stance Enter/Exit 5100-5105 | `enumerations.xml` 763 | OCV (*asset*) |
| `EKismetViewType` | Witness 0, NonWitness 1, Finish 2, EventInvoker 3, EventWitness 4 | `enumerations.xml` 1575 | OCV (*asset*) |

The movement-type switch at `0x00deb660` is **not** an NPC state channel; it is the GM `onShowPath` visualiser (NA10, [npc-ai-state-machine.md](../../../reverse-engineering/findings/npc-ai-state-machine.md#key-finding-7-movement-types-server-driven-fsm)). OCV (*exe*, from the finding).

## 2. Sends per transition, and the client function each reaches

The original server's code is lost. Column "Legacy emulator" is what `deprecated/python/cell/SGWMob.py` did (ELD names, emulator logic). Column "Original server" is what the `.def` and cooked data make available, and whether there is evidence it was used.

| Transition | Legacy emulator send (file:line) | Client method and function reached | Original server: evidence | Label, C15 |
|---|---|---|---|---|
| Spawn → Idle | `doAiSpawnAction` 296-305 reloads the ammo stat and sets Idle; `createOnClient` 36-41 sends `onAggressionOverrideUpdate` and `onEntityProperty` only when `aggressionOverride` is set | `onAggressionOverrideUpdate` (SGWMob flat 27) → `GameMob_onAggressionLevelUpdate` `0x00d31bd0`, stores at `GameMob+0x16c` | Kismet 5000 is bound in set 1025 (seq 2753 → `KIS-abilities_human.Death`), so a spawn sequence existed in data | Client side OCV (*exe*, [npc-aggression-broadcast.md](../../../reverse-engineering/findings/npc-aggression-broadcast.md)); server use UNRESOLVED, `unresolved` |
| Idle → Investigating | none (no Investigating state: "TODO: Add other states here!") | none: no client method carries this state | `Entity_Alert` 5003 has no sequence in either Kismet pak or any seed | OCV (*absence*, QA build, `confirmed missing from the inspected sources`) |
| Idle → Fighting (aggro) | `threatGenerated` 72 → `aiBeginCombat` 157-163: `setStateFlag(BSF_InCombat)`, broadcast to witnesses (`SGWBeing.py` 746-755) | `onStateFieldUpdate` → `GameBeing_OnStateFieldUpdate` `0x00e01c90` (XOR delta, bits 0-7) → on the bit-3 edge `UpdateCombatStanceWeaponSet` `0x00e7b4c0`; also fires `StateFieldChanged` to `GameProxyPlayer` and `USGWTargetIndicator` | The bit and its client consumer exist; the flag is the only per-NPC channel the client reads | Client OCV (*exe*, [state-flag-broadcast.md](../../../reverse-engineering/findings/state-flag-broadcast.md)); legacy emulator logic RECONSTRUCTED (names ELD) |
| Idle → Fighting, threat list | `onAddedToThreatList` (`SGWCombatant.def` 202) | `GamePlayer_onHasThreatUpdate` `0x00e07570` → indicator add `0x00c6bd20` | Player-side HUD, not NPC presentation | OCV (*exe*, finding) |
| Idle → Fighting, target | none in legacy | `onTargetUpdate` (`interfaces/SGWBeing.def` 185) | Target-of-target, not presentation | OCV (*asset*) |
| Idle → Fighting, Kismet | none (enums.py 548-561 define the ids; nothing fires them) | `onSequence` (`SGWSpawnableEntity.def` 87) → set 1025 / 570 → 5005 or 5012 → Engage Music (§ 3.1) | Bound in cooked data; no record of the original server firing it | Binding OCV (*asset*); firing UNRESOLVED, `unresolved` |
| Fighting → Leashing | none (no Leashing state) | none per NPC; 5013 → Engage Music (music off) | Bound in data, firing unknown | Binding OCV (*asset*); firing UNRESOLVED |
| Fighting → Idle | `doAiFightingAction` 272: unset `BSF_InCombat`, broadcast | same `0x00e01c90` → `0x00e7b4c0` on the falling edge | as above | Client OCV (*exe*); legacy emulator logic RECONSTRUCTED (names ELD) |
| any → Dead | `doAiAction` 308; `onDead` → `onRemovedFromThreatList` | `GamePlayer_onHasThreatUpdate` → indicator remove `0x00e083a0`; 5001 → `KIS-abilities_human.Death` | 5001 bound in sets 1025 (seq 2140) and 570 (seq 1104) | OCV (*asset*/*exe*); see [death-presentation.md](death-presentation.md) |
| Despawning | none | 5002 has no sequence | | OCV (*absence*, QA build, `confirmed missing from the inspected sources`) |
| Stance change | none | 5100-5105 have no sequence; stance AnimSet follows `BSF_InCombat`, not `CombatStance` | | OCV (*absence*, QA build, `confirmed missing from the inspected sources`) |

## 3. Client aggro assets

### 3.1 Kismet

Event coverage in the two cooked Kismet paks (QA) matches the seeds row for row ([engage-music.md](engage-music.md)):

| Event | Set 1025 "Mob event set" | Set 570 "Players default" | Script |
|---|---|---|---|
| 5000 Entity_Spawn | seq 2753 | none | `KIS-abilities_human.Death` |
| 5001 Entity_Death | seq 2140 | seq 1104 | `KIS-abilities_human.Death` |
| 5005 CombatStateChanged | 2708 | 2694 | `EngageMusicSystem_Default` |
| 5012 Enemy_Aggro | 2715 | 2703 | `EngageMusicSystem_Default` |
| 5013 Enemy_Leash | 2722 | 2701 | `EngageMusicSystem_Default` |
| 5006-5018 (rest) | one each | one each | `EngageMusicSystem_Default` |
| 5002, 5003, 5100-5105 | none | none | — |

Label OCV (*asset*), C15 `confirmed original asset`; the empty rows are OCV (*absence*, QA build), `confirmed missing from the inspected sources`. `CookedBehaviorEvents.pak` holds only a 4-byte `MetaData` entry, so no behaviour event could have played an aggro reaction in this build: OCV (*absence*), `confirmed missing from the inspected sources`.

The client Kismet classes exist (`SeqEvent_EntityAlert`, `SeqEvent_EntityEnemyCombat` with EventType Aggro/Leash/Death, `SeqEvent_CombatStateChanged` RTTI `0x01e519c0`, `SeqCond_IsInCombat` `0x01dc56d0`), so a level designer *could* have wired them: C15 `available but not activated` for Entity_Alert. OCV (*exe*, [npc-ai-state-machine.md](../../../reverse-engineering/findings/npc-ai-state-machine.md#kismet-ai-events)).

Level Kismet (QA `CookedPC`, `.umap` and `.upk`), byte scan without size limits: no file holds `SeqEvent_EntityAlert`; `SeqEvent_EntityEnemyCombat` appears only in `KIS-abilities_human.upk`; `SeqEvent_CombatStateChanged` appears in `KIS-abilities_human.upk` and `Cimmeria_Lab1.umap`. C15 `not searched exhaustively`: the bindings inside those level graphs were not parsed.

### 3.2 AnimSet clips

Search: name-table scan of all 130 QA `Character` packages for `alert|notice|aggro|taunt|roar|draw|equip|holster|unholster|growl|howl|threat|warn|shout|bark|engage|combatidle|ready|weaponup|raise` (case-insensitive), and the class of each hit export.

| Hit | Where | What it is | Label, C15 |
|---|---|---|---|
| `xShout` | `HM_`, `HF_`, `GM_`, `GF_`, `JM_`, `JF_Animation.upk` | an avatar body clip name (the `x` prefix family); no NPC binding found | OCV (*asset*), `confirmed original asset`; use as an NPC alert is not shown |
| `HM-`/`JF-`/`GA-`/`AS-Equip` and `-Unequip` (per weapon class) | `KD_WP-Human`, `KD_WP-Jaffa`, `KD_WP-Goauld`, `KD_WP-Asgard`, and the `WP-*` packages | `ComponentKismetData` exports: the weapon's draw and holster cue, owned by the weapon | OCV (*asset*), `confirmed original asset` |
| `*Holster*` | `AR_*` packages; body-set packages `BS_HumanMale`, `BS_HumanFemale`, `BS_JaffaMale`, `BS_JaffaFemale`, `BS_GoauldMale`, `BS_GoauldFemale`; and `HM_Mesh` | `AR_*`: armour meshes and textures (holster straps); `BS_*` and `HM_Mesh`: a name `Holster` whose kind (socket, bone, slot) was not determined | `AR_*`: not animation; `BS_*` and `HM_Mesh`: `not searched exhaustively` |
| `PFX-aggro`, `PFX-aggroPlayer`, `PFX-aggroTarget`, `PFX-ThreatenAll` | `PFX-abilities.upk` | particle effects for abilities | OCV (*asset*); ability VFX, not an NPC state reaction |
| `*Detaunt*` | `KD_WP-Asgard`, `WP-Asgard`, `VFX-Weapons` | Asgard detaunt beam hits | not aggro presentation |
| Alert, Notice, Aggro, Taunt, Roar, Growl | every `MOB_*` and `NPC_*` package | **no hit** | OCV (*absence*, QA build), `not found by the searches performed` |

The `MOB_*` packages hold 5-32 sequences each (`MOB_Lenny` 32, `MOB_StraegisFighter` 25, `MOB_BattleWalker` 20); `NPC_Human`, `NPC_Jaffa`, `NPC_Goauld`, `NPC_Asgard`, `NPC_Serrakin`, `MOB_AN_Android` and `MOB_Horden` hold none (humanoid NPCs borrow the avatar AnimSets). The sequence *names* beyond the keyword list were not tabulated: `not searched exhaustively`.

### 3.3 FMOD events

Search: byte scan of all 281 QA `.fev` banks for the same family plus `vox|vocal|yell|scream`.

| Hit | Bank | What it is | Label, C15 |
|---|---|---|---|
| `EnemyAggro` | `globalMR\globalMR.fev` | the music cue the Engage Music script plays | OCV (*asset*), `confirmed original asset` |
| `statecast_alert`, `statecast_taunt` | `abilities\abil_hum.fev` | player ability cast sounds (Taunt) | OCV (*asset*); ability, not NPC alert |
| `vocalizations` group | `avatars\animSFX_avatar.fev` | avatar body vocal group | OCV (*asset*); NPC binding not shown, `not searched exhaustively` |
| `alertDart`, `alertXBR` | `weapTau\...` | weapon projects (brass), see [sound-inventory.md](sound-inventory.md) | not an alert |
| `bark` (dogs), `calib_alert`, `door_shout` | `ambOD_luc`, `ambOD_agno`, `prp_cast` | ambient and prop sounds | not NPC aggro |
| growl, roar, aggro vocal per mob | `mobs\mob_scav.fev`, `mobs\mob_caDroneFlyer.fev` | **no hit** (scav: attack, breathe, death, hit, shake) | OCV (*absence*, QA build), `not found by the searches performed` |

## 4. Who chose the reaction, and does it replay

| Channel | Chosen by | Replays? | Label |
|---|---|---|---|
| `BSF_InCombat` stance re-key | **Client**: the server sends a bit; `0x00e01c90` reacts only to an XOR edge | No: once per edge; a resend with the same bit changes nothing. A target change while still Fighting leaves the bit set, so the XOR delta is 0 and the client does not re-key (OCV, exe) | OCV (*exe*) |
| `onSequence` 5005/5012 Engage Music | **Server** picks event and view type; the client plays whatever set and script the data binds | Plays once per `onSequence` call; replay depends on how often the server sends it | Binding OCV (*asset*); original send cadence UNRESOLVED |
| Aggression override | Server value, client stores it | No visual reaction found | OCV (*exe*) |
| Threat indicator | Server (`onAddedToThreatList`), client HUD | Per add/remove | OCV (*exe*) |
| Alert animation, roar, shouted warning | — | — | OCV (*absence*): no asset, no binding in the QA build |

The NID Guard sequence in the Lomiada addendum (§ 8.1: draw weapon, stance, turn, alert animation, shout, vocalization) is a request, not evidence. Of its parts, the original build ships the stance re-key and the weapon `Equip` cue; the alert clip, shout and vocal are not found. SI at most (*design*).

## 5. Current Cimmeria transitions

All CCI (*current*), read at `6dbe77aa0`. Paths under `crates/cell-combat/src/cell/`.

| Transition | File:line | Client-visible send |
|---|---|---|
| Idle → Fighting (proximity) | `service/npc_ai/idle_aggro.rs`: `npc_ai_idle_auto_aggro` 51, reaggro window 84, closest target 134-143, `generate_threat(.., AggroCause::Proximity)` 165-171, `enter_combat_unannounced` log 178-191 | `request_appearance_refresh` 192, `onTargetUpdate` 205; the player's own `onStateFieldUpdate` deliberately withheld (155-164) |
| Preemptable → Fighting (threat) | `combat/threat/aggro.rs`: preemptable states 247-254, `set_ai_state_on(.., Fighting, ..)` 262-267, `log_aggro_acquired` 279 | none directly |
| `BSF_InCombat` edge | `service/npc_ai/combat_stance.rs`: `sync_combat_stance` 82, set/clear 102-105, announce 110, `send_entity_method_to_witnesses(ON_STATE_FIELD_UPDATE)` 124-127 | `onStateFieldUpdate` to witnesses on each edge |
| Idle → Investigating | `service/npc_ai/investigate.rs` 30; entered only by content `SetNpcPoi` (`crates/cell-content/src/cell/content/executor/world/mod.rs` 208, 249; dispatch `dispatch.rs` 239) | movement only; back to Idle 57/129 |
| Fighting → Leashing → Idle | `service/npc_ai/leash/begin.rs` 222; `service/npc_ai/leash/mod.rs` 247-248 | movement only; gates reject Leashing targets (`service/npc_ai/aggro_gates.rs` 117) |
| any → Dead | `combat/state.rs` 71; `abilities/death/side_effects.rs` 26, 41 | `onSequence` 5001 via set 1025; `onTargetUpdate` (`death/mod.rs` 205) |
| Spawn (witness enters view) | `crates/cell-world/src/cell/space_manager/aoi.rs` 167-177 (outside the base path above) | `onAggressionOverrideUpdate`, only when an override is set; a faction-derived NPC sends nothing, as in legacy |
| Submit (surrender) | `service/npc_ai/lifecycle/mod.rs` 192-206 | `onAggressionOverrideUpdate` NEUTRAL to witnesses |
| Pet → Fighting | `service/npc_ai/pet/engage.rs` 214 | as the threat path |
| 5005/5012/5013 Kismet | not sent anywhere | none (see [engage-music.md](engage-music.md)) |

## 6. Closing table: per family

One row per body family in [roster-owners.md](../registry/roster-owners.md). "Per-NPC aggro look" is what the QA build can show today with no client patch. Body packages as in [sound-inventory.md](sound-inventory.md). Asgard has no audit row: preserve passive.

| Family (templates) | Per-NPC aggro look in the QA build | Alert/roar clip | Aggro sound | Label, C15 |
|---|---|---|---|---|
| Human (24 NID Guard and similar) | `BSF_InCombat` stance re-key; weapon `HM-Equip_*` cue | none (`xShout` avatar clip unbound) | none per NPC; Engage Music global | OCV; `not searched exhaustively` (`xShout` binding not traced) |
| Jaffa | stance re-key; `JF-Equip_*` | none | none per NPC | OCV; `not found by the searches performed` |
| Unas (105-110, 132-137) | `BSF_InCombat` edge only; body rig not traced | none | none | OCV (*absence*); `not found by the searches performed` |
| Goa'uld (210, 1404/1545) | stance re-key; `GA-Equip_Ribbon_*` | none | ribbon `arm` sound via weapon KD | OCV; `confirmed original asset` (equip) |
| Ashrak (211) | stance re-key; blade weapon | none | none per NPC | OCV (*absence*); `not found by the searches performed` |
| DroneTank / retrieval unit (4, 145, 1563) | none beyond state bit | none in `MOB_CA_DroneTank` | none | OCV (*absence*); `not found by the searches performed` |
| Malfunctioning Drone (69, 1396) | none beyond state bit | none in `MOB_Goauld_Drone` | `mob_caDroneFlyer` has idle/hover, no alert | OCV (*absence*); `not found by the searches performed` |
| Ancient Drone (81) | none | none | no FMOD bank | OCV (*absence*); `not found by the searches performed` |
| BattleWalker (70) | none | none | no FMOD bank | OCV (*absence*); `not found by the searches performed` |
| Straegis Beacon (77) | wake clips exist, untriggered ([mechanical-unfold.md](mechanical-unfold.md)) | `Activate`/`Wakeup_*`, not aggro-named | no FMOD bank | OCV; `available but not activated` |
| Straegis Fighter (78), Titan (79) | none | none | no FMOD bank | OCV (*absence*); `not found by the searches performed` |
| Carnosaur (71) | none | none | none | OCV (*absence*); `not found by the searches performed` |
| Lenny (73, 1557) | none | none | none | OCV (*absence*); `not found by the searches performed` |
| AMBRat (74), Rhinolion (75), Twilla Tree (80) | none | none | none | OCV (*absence*); `not found by the searches performed` |
| ScavDog (76) | none | none | `mob_scav`: attack, breathe, shake; no alert | OCV (*absence*); `not found by the searches performed` |
| Android (1562) | none (`MOB_AN_Android` holds no sequences) | none | none | OCV (*absence*); `not found by the searches performed` |
| Microwave Emitter deployable (400) | none | none | none | OCV (*absence*); `not searched exhaustively` |
| Pets and summons (10, 350-353) | stance re-key where humanoid | none | none | OCV; `not found by the searches performed` |

Every family: the server-chosen Engage Music cue (5005/5012) is bound in data but not sent by the current server, and its original send is UNRESOLVED.

## Open items

- **Original send of 5005/5012/5013.** No original server data; would be resolved by a period capture or a developer statement (the latter caps at SI).
- **Editor tree**: no differing Character package and no Kismet pak; the 12 Editor-only `.fev` are music, dialog and heavy-weapon banks.
- **AnimSequence names** were scanned by keyword only; a full per-family clip table is not tabulated.
- **`vocalizations` and `xShout`**: whether any NPC KD binds them was not traced.
- **`SGW.exe`** addresses are cited from findings, not re-verified in this packet.
