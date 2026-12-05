# Sound propagation, observer timing and the double-delay audit (NM-H02)

Packet NM-H02, wave J0. Docs-only reverse engineering: no code, seed or wire change. Nothing here was tested in game; every row is `Not tested` in the live client.

**Scope.** Where each of the seven combat timings is decided, how the client delays a sound by distance and for whom, whether any server message carries sound timing, and whether the server's projectile delay (NM-A16, NM-A17) stacks with a client delay. NM-A26b owns U1 (the `SpeedSound` value) and the per-script `SpeedSoundDelay` reads; this file reads only the shared subsequence wiring and never states a `SpeedSound` value. `re/client-combat-timing-2.md` (NM-A26b) had not merged when this was written; nothing here depends on it.

**Sources.** Client packages read offline from copies (D-NM33), never from the client tree:

| Copy | Tree | SHA-256 | Size |
|---|---|---|---|
| `KIS-abilities_human.upk` | QA build `Stargate Worlds-QA\Working\SGWGame\CookedPC\Packages` | `EEA0AD48...7C3971` | 5,788,178 B |
| `KIS-LogicModules.upk` | same | `5D8DBF4A...7AFC80FA` | n/a |
| `Engine.u`, `SGWGame.u` (and the other six `.u`) | QA build `SGWGame\Content\FRScript` | not recorded | 5,246,729 B; 177,888 B |

Export numbers are 1-based (the `upk_parser` dump prints 0-based `[N-1]`). Decoding used `tools/upk_parser.py` and `tools/kismet_extractor.py` with raw tag reads for nodes that carry a `ByteProperty` (decoded raw, as in `re/ashrak-weapon.md`).

**Historical source (C18).** SGW-H01 1:41:32 says original sound reached a listener after the visual, by distance. C18 class: Retrospective developer recollection; C2 label at most STRONGLY INFERRED. It sets no number. It directed the search below, which found the mechanism in the client scripts (C18 class: Original executable behaviour statically verified; C2: ORIGINAL CLIENT VERIFIED for the wiring).

## 1. The seven timings

Each row names where the timing is decided and its C2 label. "Server" means Cimmeria today; the original server's choices are UNRESOLVED unless stated.

| # | Timing | Decided where | What it is | C2 label |
|---|---|---|---|---|
| T1 | Sound source time | Server: when the Source `onSequence` (event 1001) is sent, at fire (`crates/cell-combat/src/cell/abilities/use_ability/fire.rs`, launch part, before the `defer_target_part` call at `:334`). Client: `KIS-SA_Sing_Source` starts on `SeqEvent_ActionEnd` #2425; the shot sound `PlaySound` #1554 is on the branch #726 -> #1868 -> CompareBool #2202 -> `SpeedSoundDelay` #2615 -> #1554, in parallel with `Delay` #886 (0.04 s) -> `Delay` #888 ("sfx lead", a weapon-data float), not behind them; #886/#888 gate only the recoil and one-shot nodes, the emitter #2031 and ConeAccent1 #1553 (#1871 -> #2205 -> #1870 -> #2204, no `SpeedSoundDelay`). Brass `PlaySound` #1552 is reached through CompareFloat #2279 and has no `SpeedSoundDelay`. | The moment the shot sound is emitted at the shooter, before propagation. | ORIGINAL CLIENT VERIFIED (Kismet wiring, `re/staff-projectile.md`, `re/sound-inventory.md`); CURRENT CIMMERIA IMPLEMENTATION (send time) |
| T2 | Propagation delay | Client only: every `SpeedSoundDelay` subsequence (16 in `KIS-abilities_human.upk`, § 2). `SeqAct_GetDistance` (A = the subsequence's `Origin`, B = `SeqVar_Player`) then `SeqAct_MathOperations` with `MathOperation` = 3 (`OPER_Divide`, `Engine.u` script text) by the named variable `SpeedSound`, then `SeqAct_Delay` with that `Duration`, then `FinishSequence`. | delay = distance(Origin, local pawn) / `SpeedSound`, computed in each observer's own client. | ORIGINAL CLIENT VERIFIED (wiring); `SpeedSound` value: NM-A26b's U1 |
| T3 | Projectile flight | Client: `SeqCond_CompareFloat` #2277 on the event's `ImpactTime`; at 0 the bolt life is `GetDistance` #1054 / `MathOperations` #1296 with `SeqVar_Float` #3049 (`re/staff-projectile.md` chain). Server: sends `ImpactTime` 0.0 (`crates/cell-combat/src/cell/abilities/use_ability/sequence.rs:74`), so the client always takes the distance branch. Server flight model: `ProjectileTravel::delay` = distance / speed (`crates/cell-world/src/cell/space_manager/npc_combat_timing.rs:24`), speed from `npc_projectile_travel` (one row, § 4). | How long the bolt is seen in flight, and how long the server waits before the target part. | ORIGINAL CLIENT VERIFIED (client branch); CURRENT CIMMERIA IMPLEMENTATION (server delay and the 0.0) |
| T4 | Impact | Server: `defer_target_part` (`crates/cell-combat/src/cell/abilities/use_ability/projectile_travel.rs:30`) queues the target part; `drain_due_hits` (`projectile_travel.rs:97`) sends the hit sequence, damage and effect results when due. Client: the Target script fires on `SeqEvent_EffectPulse` (#2504 NORMAL, #2505 CRIT, #2506-#2508) or `SeqEvent_ActionEnd` #2428 in `KIS-SA_Sing_Target` #2620; hit effects wait behind `Delay` #904 ("sfx lead" float #3079, loaded from weapon data by `ComponentSlotData` #802) and, only when the Source's `pfxCharge` variable is true, `Delay` #902 (0.8 s) first. The hit sound `PlaySound` #1563 waits behind `SpeedSoundDelay` #2621 (Origin = target). | When the hit lands in the server, and when the client shows it. | CURRENT CIMMERIA IMPLEMENTATION (server); ORIGINAL CLIENT VERIFIED (client wiring) |
| T5 | Animation timing | Client: the attack animation plays when the Source `onSequence` arrives (`re/client-combat-timing.md` Q1). The target's hit reaction (`PlayOneShot` #1411 crouch, #1412 stand) runs after `Delay` #904 and only when the target is not the local player (`SeqCond_CompareObject` #2368 against `SeqVar_Player` #3778; `re/player-hit-slot.md`). | Shooter swing and target flinch relative to T1 and T4. | ORIGINAL CLIENT VERIFIED |
| T6 | Network and render latency | Transport: server send to client receipt, not measured anywhere in the repo. Remote entity positions have no render delay: the client builds only `USGWAvatarFilter`, which extrapolates from the previous row, so a turn is drawn about one row (100 ms) late ([remote-yaw-filter.md Q3](remote-yaw-filter.md#q3-render-delay-cadence-and-a-worked-60-fps-example)); the 0.1 to 1.0 s delay at `0x00e824f0` belongs to the BW class, which is never built. Sequences play on arrival, so a bolt can leave from where the client still draws the shooter, one row late (STRONGLY INFERRED). Combat text waits on the CombatQueue drain (`FUN_00eb11a0`, `FUN_00eb1230`, `FUN_00eb0a70`, `FUN_00eb0470`; `re/client-combat-timing.md`). | Delay the observer adds before any script runs, and drift between drawn position and sequence. | ORIGINAL CLIENT VERIFIED (no render delay, remote-yaw-filter.md Q3); UNRESOLVED (transport delay) |
| T7 | Erroneous timing | Emergent; no single site. Candidates: a client delay stacked on the server's travel delay (audited in § 4: none found for the travel row); damage before the client's delayed visual where the server adds no delay (3503, § 4); the NID 24 "sound too late" report (NM-D18 goal), which T2 explains if the observer is far from the source or `SpeedSound` is small (U1). | A delay that is a bug, not a design. | UNRESOLVED (each candidate needs a lab row, § 5) |

## 2. Client propagation

### 2.1 Which actor's distance

Every `SpeedSoundDelay` subsequence measures from its `Origin` to `SeqVar_Player`. `SeqVar_Player.GetObjectValue` (`Engine.u` script text) takes the first `PlayerController` from `WorldInfo.AllControllers` and returns its `Pawn`, or the controller itself when there is no pawn. In a client the only `PlayerController` is the local one. So the distance is to the **local pawn**, not to the camera or the audio listener.

- ORIGINAL CLIENT VERIFIED for the wiring (16 of 16 `SeqAct_GetDistance` nodes inside a `SpeedSoundDelay` take B from a `SeqVar_Player`; table below).
- STRONGLY INFERRED that `SeqAct_GetDistance` measures actor `Location` to actor `Location`: its `Activated` is native (`CppText` only) and the native body was not decompiled. C15: not-searched-exhaustively (the native function in `SGW.exe` was not located).
- When the local player has no pawn (dead and released, or in a cinematic), `SeqVar_Player` returns the controller, whose location is UNRESOLVED.

| Subsequence | Parent script | GetDistance | Origin (A) | Player (B) |
|---|---|---|---|---|
| #2595, #2596 | `KIS-SA_Burst_Source` | #1046, #1047 | #2943, #2944 | #3760, #3761 |
| #2598, #2599 | `KIS-SA_Burst_Target` | #1048, #1049 | #2945, #2946 | #3764, #3765 |
| #2604, #2605 | `KIS-SA_Deployable_Mine_Target` | #1050, #1051 | #2947, #2948 | #3767, #3768 |
| #2608, #2609 | `KIS-SA_Deployable_Target` | #1052, #1053 | #2949, #2950 | #3770, #3771 |
| #2615 | `KIS-SA_Sing_Source` | #1055 | #2951 | #3775 |
| #2617 | `KIS-SA_Sing_Source_GrenadeLauncher` | #1057 | #2952 | #3776 |
| #2619 | `KIS-SA_Sing_Source_Ground` | #1059 | #2953 | #3777 |
| #2621 | `KIS-SA_Sing_Target` | #1060 | #2954 | #3780 |
| #2626-#2629 | `KIS-wip_ability` | #1065-#1068 | #2955-#2958 | #3781-#3784 |

`Origin` is bound per use: in `KIS-SA_Sing_Source` it is object #3625, the same object `GetDistance` #1054 measures the bolt from (the shooter side); in `KIS-SA_Sing_Target` it is #3658, the event's Primary Target. No `Melee`, `Beam` or `Effect` script has a `SpeedSoundDelay`: their sound delays are fixed `Delay` nodes (`re/sound-inventory.md` triggers table).

### 2.2 When it is sampled

Once, when the subsequence's `SeqEvent_SequenceActivated` fires: `GetDistance` -> `MathOperations` -> `Delay` -> `FinishSequence` is a straight chain with no loop (#2615: #2577 -> #1055 -> #1297 -> #889 -> #981; #2621: #2580 -> #1060 -> #1306 -> #905 -> #984). Movement of either actor during the delay does not change it. ORIGINAL CLIENT VERIFIED (wiring). For the shot sound that moment is the Source event itself (#726 -> #1868 -> #2202 -> #2615, no Delay in front); for the hit sound it is when `SetString` #1881 runs (T4).

### 2.3 Per observer

Yes. Kismet runs in each client, and `SeqVar_Player` resolves to that client's own pawn, so each observer gets its own delay from its own distance. The shooter's own client hears its shot with a delay from the muzzle-side Origin to its own pawn (near zero, STRONGLY INFERRED from the geometry). ORIGINAL CLIENT VERIFIED (mechanism); the per-observer outcome is `Not tested`.

### 2.4 World, map and planet parameters

| Parameter searched | Result | C2 | C15 and trees |
|---|---|---|---|
| Speed of sound value | The named variable `SpeedSound` (`SeqVar_Named` #3420 in #2615, #3423 in #2621, `ExpectedType` float). The name also appears in `KIS-LogicModules.upk` and `KIS-abilities_tests.upk`; its value and owner are NM-A26b's U1. | ORIGINAL CLIENT VERIFIED (the name) | found; QA build `CookedPC`, all 15 `KIS*.upk` copies scanned by name |
| `SpeedSoundDelay` in other ability packages | Only `KIS-abilities_human.upk` holds it. `KIS-abilities_jaffa`, `_goauld`, `_straegis`, `_asgard`, `_asguard`, the `_m16` three, `KIS-Abilities`, `KIS-Global`, `KIS-DialogVO`, `KismetAudioAssets` have neither name. | ORIGINAL CLIENT VERIFIED (absence by name) | not found by the searches performed; same 15 copies |
| `.ini` keys for sound speed, Doppler, temperature, atmosphere, attenuation, low-pass, occlusion, rolloff | None. Audio sections are `[FMODAudio.Projects]` (event-project list, `GameplayEngine.ini:64`), `[Engine.AudioDevice]` (`+SoundGroups`), `[Engine.AudioVolume]` (`+VolumeControlRoot`), `[SGWGame.SGWSoundGroup]` (`DyingSound`, `HitSound`, `KnockedDownSound`), `[ALAudio.ALAudioDevice]` (`MaxChannels`, `UseEffectsProcessing`, `TimeBetweenHWUpdates`, `MinOggVorbisDuration`, `DeviceName`). The device is `Engine.SGWFModAudioDevice` (`BaseEngine.ini:188`). | ORIGINAL CLIENT VERIFIED (absence) | not found by the searches performed; every `*.ini` under QA `Working` |
| Script properties for Doppler, temperature, atmosphere, speed of sound | None in the eight `.u` packages. `Engine.u` has stock UE3 audio names only (`SoundNodeAttenuation`, `bAttenuate`, `bAttenuateWithLowPassFilter`, `dBAttenuationAtMax`, the `ATTENUATION_*` enum, `ReverbVolume`, `ReverbSettings`, `bCheckSoundOcclusion`, `OcclusionCheckInterval`). | ORIGINAL CLIENT VERIFIED (absence) | not found by the searches performed; QA `FRScript` copies |
| `WorldInfo` or map package properties | `WorldInfo` has no sound-speed property, but that does not bound the value: `SeqVar_Named` `SpeedSound` is resolved by name, so a `SeqVar_Float` named `SpeedSound` in a map's Kismet or in `KIS-LogicModules` could give one map its own value. Map packages were not opened. | UNRESOLVED | not-searched-exhaustively (maps) |
| Planet or world table in the server data | No such column found in `db/resources` or `db/sgw`: `speed_of_sound`, `sound_speed` and `speedsound` have zero hits; `temperature` (10 hits) and `atmosphere` (66 hits) occur only inside text values (dialog, item, mission, text and mesh-name rows under `db/resources/*/Seed/*.sql`), not as columns or column names. Listed; no sound-speed field, kept UNRESOLVED. `weatherSetId`, Wind and Weather exist on the wire (§ 3); no link to `SpeedSound` was found. | UNRESOLVED | searched (`db/resources`, `db/sgw`; grep) |

Conclusion: the only propagation parameter found is the named variable `SpeedSound` (scope and per-map override UNRESOLVED, U1). No temperature, atmosphere or per-planet value exists in the scripts or `.ini` files searched.

### 2.5 Attenuation and filtering

Combat sounds are FMOD events: `SeqAct_PlaySound` carries a `PlaySoundEvent` string (`Engine.u` property list: `PlaySoundEvent`, `ExtraDelay`, `SoundDuration`, `Param0`..`Param3`), and the human ability events live in the FMOD project `abil_hum` (`abilities\abil_hum.fev`, `GameplayEngine.ini:65`). Distance attenuation, rolloff and any low-pass for these events would be FMOD event 3D properties inside the `.fev` file, or FMOD system settings in `SGW.exe`; neither was decoded. The UE3 `SoundCue` attenuation path (`SoundNodeAttenuation`) is present in the engine but is not the path these `PlaySound` nodes use (STRONGLY INFERRED from the string event name). Status: UNRESOLVED. C15: not-searched-exhaustively (the 281 `.fev` files under QA `Working` are binary and were not parsed; `SGW.exe` FMOD setup not read). `SeqAct_PlaySound.ExtraDelay` exists as a property; no ability `PlaySound` read here sets it (the dumps of #1552, #1554, #1562, #1563 show no `ExtraDelay` tag).

## 3. Replication: does any server message carry sound timing?

No. The only timing field in any client method is `ImpactTime` (FLOAT) on `onSequence`, method 1 in `docs/protocol/client-method-dispatch-table.md:96`; the `.def` comment calls it "How long before the 'impact' of the projectile" (`entities/defs/SGWSpawnableEntity.def:92`). A search of all four dispatch tables (`cell-method`, `client-method`, `message`, `sgwplayer-base-method`) for `sound`, `delay` and `impact` finds only that row; `entities/defs` has no `Sound` field. The client feeds `ImpactTime` only to Source-side scripts: of every `SeqEvent_*` in `KIS-abilities_human.upk`, those with a connected `Impact Time` output are the `ActionEnd`, `EffectInit` and `EffectPulse` events of `Burst_Source`, `Deployable_Mine_Source`, `Deployable_Source`, `Sing_Source`, `Sing_Source_GrenadeLauncher`, `Sing_Source_Ground`, `superAbilityCDEffectSource`, `superAbilityGeneral` and `wip_ability`. No Target script connects it (#2504, #2505, #2428 in `Sing_Target` expose the link with no variable). The two world messages that carry environment values are not sound parameters: `setupWorldParameters` (22 arguments, `crates/wire/src/mercury/world_data/mod.rs:146-171`: world id, `weatherSetId`, time scale, gravity and movement speeds) and `onTimeofDay` (`FLOAT Time, FLOAT Wind, INT8 Weather`, `docs/protocol/client-method-dispatch-table.md:273`) have no sound-speed or sound-delay field. Whether the client's `SpeedSound` variable reads Wind or Weather is UNRESOLVED (U1). ORIGINAL CLIENT VERIFIED (arguments). Cimmeria sends 0.0. ORIGINAL CLIENT VERIFIED (client side); CURRENT CIMMERIA IMPLEMENTATION (the 0.0).

## 4. Double-delay audit

Server delay = time from the Source `onSequence` to the target part (hit sequence, damage, effect results). Client delay = what the Target script adds after it receives the hit, plus what the Source script uses for the bolt.

| Row | Server delay before damage and hit sequence | Client delays for the same shot | Verdict | C2 |
|---|---|---|---|---|
| `npc_projectile_travel` 584 + `WP-Jaffa.WP_Staff_Plasma_4A` (the only row; also A29's 584 Jaffa row) | distance / 100 m/s (`npc_projectile_travel.sql`; `npc_combat_timing.rs:24`), NPC casters only: players, pets and credited casters resolve at once (`projectile_travel.rs:27-53`) | Source: bolt life distance / #3049 because `ImpactTime` is 0 (T3); that is a visual, not a hold on the hit. Target (`Sing_Target`): no `ImpactTime` input; `Delay` #904 (weapon "sfx lead" float) before hit effects, VOX and flinch; `Delay` #902 0.8 s only if the Source's `pfxCharge` is true; `SpeedSoundDelay` #2621 on the hit sound only. | `single`. Travel time is counted once, on the server. The client adds a fixed presentation lead (#904, and #902 when charged) and propagation on the hit sound; neither is a second travel delay. | ORIGINAL CLIENT VERIFIED (client wiring); CURRENT CIMMERIA IMPLEMENTATION (server) |
| A29 584 Ashrak ribbon (`WP-Goauld.WP_Ribbon_Elec_1A`, beam) | none (no travel row; lands at fire) | `KIS-SA_Beam_Source`: #748 -> `Delay` #820 (node Duration 0.38 s; Duration linked to Float #2983, which holds no stored value and is set from weapon data) -> CompareObject #2334 (`A != B` output only) -> {#1984, `PlaySound` #1528, #822}, and #822 (Duration linked to `SeqVar_Union` #4292) -> {#1528, #2132}; #748 also feeds #1377; no `SpeedSoundDelay`, no `ImpactTime` consumer in any Target script. The ribbon's own beam timing is A29's open item. | `single` (server adds none; the client delay is fixed and sound-only as far as read). Impact delay of the beam visual stays UNRESOLVED. | CURRENT CIMMERIA IMPLEMENTATION (server); STRONGLY INFERRED (client) |
| A29 3501 Titan Ranged Attack (beam) | none (cooldown expiry only) | Titan beam spawns `abilityDelay` + 1.0 s (`SpawnDelay`) after `ActionEnd`; `abilityDelay` is 0 (`docs/reverse-engineering/findings/straegis-titan-beam-heart.md`; `re/titan-restoration.md`). The Titan route is `KIS-abilities_human.KIS-SA_Beam_Source_Generic`; no Beam script has a `SpeedSoundDelay` (§ 2.1). | `single` (client only). Note: damage lands about 1.0 s before the beam is drawn; that is early damage, not a double delay. | ORIGINAL CLIENT VERIFIED (client values); CURRENT CIMMERIA IMPLEMENTATION (server) |
| A29 3502 Create Tasker (ground marker) | none | one-shot particle timeline of about 4.6 s (`docs/reverse-engineering/findings/straegis-titan-vfx-and-tasker.md`) | `single` (client only) | STRONGLY INFERRED |
| A29 3503 Detonate Tasker (delayed impact) | none: the target part resolves at fire | one-shot `DentonateTasker_FINAL` of about 3.3 s; where in it the detonation falls is not decoded | `unknown`: one delay at most, but whether the server's immediate damage precedes the visual detonation needs the timeline offset. Not a double. | STRONGLY INFERRED (client); CURRENT CIMMERIA IMPLEMENTATION (server) |

No row is `double`. Nothing reopens A16/A17 on this evidence. Rows with no delay on either side (the melee and hitscan rows of A29) are out of the audit's scope.

## 5. Four-observer measurement plan

Symbols: `d_X` = distance from the sound origin to observer X's pawn at the moment the subsequence starts; `S` = `SpeedSound` (U1, NM-A26b); `v` = the travel row's speed; `D` = shooter-to-target distance at fire; `L` = the weapon's "sfx lead" (T4 #904 at the target, read per weapon; #888 at the shooter gates recoil and emitters, not the shot sound); `r_X` = observer X's transport delay (T6, unmeasured). `t0` = server send time of the Source `onSequence`, from the packet tap. Tolerance: one 100 ms server tick (the NM-V01 V01-3 tolerance) plus one row (100 ms) for anything tied to a drawn position, the lag of `USGWAvatarFilter` ([remote-yaw-filter.md Q3](remote-yaw-filter.md#q3-render-delay-cadence-and-a-worked-60-fps-example)).

The shooter is a staff Jaffa (34) unless the row says otherwise.

| Observer | Measure | Expected relation | Tolerance | Lab row |
|---|---|---|---|---|
| O1 attacking player (a player shooting the NPC) | own shot sound onset, bolt visual, impact effect, damage number | Player casts are never deferred (`projectile_travel.rs:53`): damage at `t0`. Shot sound at `t0 + r + d_O1/S` with `d_O1` near 0. Bolt visual lasts `D` / #3049. If the player's weapon has a travel row in future, impact visual and damage would differ by `D/v`. | one tick | NM-V01 V01-15a (new): a player fires a staff at the NPC at two distances; log sound onset and damage text against `t0` |
| O2 target (the player the NPC shoots) | NPC shot sound onset, bolt arrival, hit sound, damage number | Shot sound: `t0 + r + D/S`. Hit sequence and damage: `t0 + D/v` server side, shown at `+ r`. Hit effects after `L` (#904); no flinch (local-player gate #2368). Hit sound: `+ d/S` with `d` near 0 (origin is the observer). Bolt arrival on screen vs damage: equal within tolerance (#3049 = 10000 UU/s = 100 m/s = `v`; the check is the in-game confirmation). | one tick; one row for the bolt's start point | NM-V01 V01-15b (new; extends V01-4 with sound onset and hit-sound onset columns at 10 m and 20 m) |
| O3 nearby bystander (a second client within a few metres of the target) | shot sound onset, hit sound onset, flinch, damage number on the NPC's target | Shot sound `+ d_O3,shooter/S`; hit sound `+ d_O3,target/S`; flinch shown (target is not O3's pawn). Damage text only if O3's client shows other players' combat text (`playerOnlySCT` gate `FUN_00eb1630`, UNRESOLVED for bystanders). | one tick | NM-V01 V01-15c (new): two clients, O3 beside the target |
| O4 distant bystander (as O3 but far, inside view range) | same as O3 | Same formulas with larger `d`; the sound gap between O3 and O4 is `(d_O4 - d_O3)/S` for each sound; visuals differ only by `r_O4 - r_O3`. | one tick plus one row | NM-V01 V01-15d (new); NM-D18 D18-L1 (new): repeat O3/O4 against NID 24 (spawn 14300) to tell propagation from a late trigger |
| O5 (extra) bystander behind cover | shot and hit sound onset and loudness | Delay as O4 (distance only; no path or occlusion term is in the Kismet). Loudness change behind cover would come from FMOD or UE3 occlusion, UNRESOLVED (§ 2.5). | one tick | extra row, NM-D18 D18-L2 (optional) |

Every row is `Not tested`. Two clients are needed for O3 to O5 (the lab allows several clients per daemon; the lab rule is ask first).

## 6. Open items

- U1 (the `SpeedSound` value and where it is set) stays with NM-A26b. `KIS-LogicModules.upk` is the first place to look: it holds the name.
- The native `SeqAct_GetDistance::Activated` in `SGW.exe` (pawn location vs eye or bone) was not decompiled.
- FMOD 3D settings (event min/max distance, rolloff, Doppler scale) in `abil_hum.fev` and `SGW.exe` were not decoded (§ 2.5).
- `pfxCharge` per weapon (gates `Delay` #902, 0.8 s) and the "sfx lead" float per weapon (#888, #904) are weapon-data reads; their values per NPC weapon belong to the per-script reads (NM-A26b).
- 3503: offset of the detonation inside `DentonateTasker_FINAL` (decides whether server damage is early).
- Bolt speed: settled statically. #3049 is 10000 UU/s (`re/staff-projectile.md` C2), 100 m/s at 100 UU per metre, which equals the seeded `npc_projectile_travel` row (`db/resources/Abilities/Seed/npc_projectile_travel.sql`). ORIGINAL CLIENT VERIFIED (static). Only an in-game check that the drawn bolt arrives with the server hit remains (O2 row), `Not tested`.

Sections 7 to 11 were added by NM-H08 and answer some of the items above (FMOD settings, the native `GetDistance`). The bullets above are kept as written by NM-H02.

## 7. NM-H08: how the runtime resolves the unit of `SpeedSound` 345.708

Packet NM-H08 (spec `work-packets-add5b.md` lines 111-116; owner decision D-NM49a). Docs-only. Nothing here was tested in the game. `SGW.exe` was read offline from a copy (QA build `Working\binaries`, SHA-256 `109F3077...E4925783`, 31,228,448 B) with headless Ghidra (`tools/re/ghidra-headless/Probe.java`, `IF:`, `BYTES:`, `X:` tokens, read-only, `-noanalysis`); the import table was dumped from the same copy with `pefile`. `Engine.u` script text was read from a copy of QA `SGWGame\Content\FRScript\Engine.u`. Addresses are virtual addresses at image base `0x00400000`.

### 7.1 Where the value lives

| Claim | Evidence | C2 | C15 and tree |
|---|---|---|---|
| 345.708 (`FloatValue` 345.7080078125, comment `UM/sec`) is held only by a `SeqVar_Float` named `SpeedSound` in each persistent map's `TheWorld.<Map>.Main_Sequence`, 23 maps. | NM-A26b, `re/client-combat-timing-2.md` § 4.1 (name-table scan of 5488 packages and maps). Not re-scanned here. | ORIGINAL CLIENT VERIFIED (cited) | `found`; QA `CookedPC` only |
| Native code never sets it. | `SpeedSound` absent from `SGW.exe` as ASCII and UTF-16 (`client-combat-timing-2.md` § 4.4). | ORIGINAL CLIENT VERIFIED (cited) | `found` (whole-binary scan) |
| FMOD initialisation does not set it or any speed-of-sound value. | FMOD init is `FUN_0055f5f0` (§ 8.1); no float near 343 or 345 is passed; FMOD Ex has no speed-of-sound parameter (§ 7.3). | ORIGINAL CLIENT VERIFIED (init read) | `found` (function read in full) |
| No `.ini` key holds it. | § 2.4 row 3; `client-combat-timing-2.md` § 4.1. | ORIGINAL CLIENT VERIFIED (absence, cited) | not found by the searches performed; QA `Working` `.ini` files |

### 7.2 The unit chain, step by step

`SpeedSoundDelay` computes `Delay.Duration = GetDistance(Origin, local pawn) / SpeedSound` (§ 2.1, § 2.2). Each step's unit:

1. **`SeqAct_GetDistance` returns Unreal units.** Native `Activated` is `USeqAct_GetDistance__vfunc_85` at `0x006b85c0` (read `0x006b85c0`..`0x006b8969`). It collects the object variables linked as `A` and `B` (the names at `0x0186d998` and `0x0186d99c` are the UTF-16 strings `A` and `B`, bytes `41 00 00 00 42 00 00 00`), and for each object: if it is of the class cached at `0x01ee3a48` (loaded by `0x00770e90`) and has a non-null `+0x1b0`, it uses that object instead (STRONGLY INFERRED: a Controller swapped for its Pawn); then it adds the actor's `+0xdc`/`+0xe0`/`+0xe4` floats (the actor `Location`, STRONGLY INFERRED from the stock UE3 layout). Each sum is scaled by `1.0 / count` (the 1.0f is `[0x017f7ea0]` = `00 00 80 3f`), so each side is the mean location of its linked objects. The result is `sqrt(dx*dx + dy*dy + dz*dz)` stored to the action's `+0xdc` (`0x006b8912`..`0x006b8931`). There is no scale factor anywhere in the function. So the distance is actor `Location` to actor `Location` in Unreal units, not eye height or a bone. ORIGINAL CLIENT VERIFIED (instruction read); C15 `found`. This closes the § 2.1 and § 6 item on the native body.
2. **`SeqAct_MathOperations` divides with no scaling.** Its `Activated` is UnrealScript: `case OPER_Divide: Result=A/B;` (copy of `Engine.u`, script text at file offset 4,468,681). ORIGINAL CLIENT VERIFIED; C15 `found`.
3. **`SeqAct_Delay` takes seconds.** Stock UE3 `Duration` is in seconds; the ability scripts' fixed delays (0.04 s, 0.8 s) only make sense as seconds (`re/client-combat-timing-2.md` § 3). STRONGLY INFERRED (stock engine plus usage).
4. **The client's world scale is 100 UU per metre.** The float at `0x018cad90` is `00 00 c8 42` (100.0f); `FUN_00eaf310` divides the pawn location by it ([client-generic-region-hit-test.md](../../../reverse-engineering/findings/client-generic-region-hit-test.md) line 31), and about 55 code references read it, including the move sender `FUN_00dd06a0` and entity-manager code. A second constant agrees: the FMOD position feed scales UU by `[0x01812f3c]` = `0a d7 23 3c` (0.01f) before handing positions to FMOD (§ 7.3). ORIGINAL CLIENT VERIFIED (both constants read); C15 `found`.

**Result.** The runtime takes `SpeedSound` as Unreal units per second: delay = distance in UU / 345.708. That is 3.457 m/s, so 0.2893 s per metre of distance (2.89 s at 10 m, 5.79 s at 20 m). Read as metres per second it would be 0.00289 s per metre (0.029 s at 10 m). The comment `UM/sec` agrees with the runtime unit (UU per second, NM-A26b's reading). 345.708 m/s is close to the physical speed of sound in air (about 343 m/s at 20 °C), so a designer typing metres per second into a UU per second field is the likely origin of a factor-100 mismatch: STRONGLY INFERRED (C18: Strongly inferred; no design document or developer statement was found).

**H08-1 label.** The unit resolution is ORIGINAL CLIENT VERIFIED for every step from distance to delay: UU / (value) = seconds, with no hidden scale in `GetDistance`, `MathOperations` or FMOD. What is not resolved is whether an ability script's `SpeedSound` link reaches the map's 345.708 at all. That link is **UNRESOLVED**, with this missing step: the resolver `0x006c92f0` climbs `ParentSequence` (`+0x44`) only (`client-combat-timing-2.md` § 4.4), and nobody has shown how the client parents a runtime ability-script instance. The lead `0x00f86f60` was read to `0x00f87183` here: it tests the object against several sequence-object classes (caches `0x01ee328c`, `0x01ee32a8`, `0x01ee32a4`, `0x01ee3288`, `0x01ee3270`) and, for a `SeqVar_Named` with a set `FindVarName` (`+0x94`), passes the name to `0x00f86e40` with constants (2, 1, 1); the read part never calls `0x006c92f0` or touches `+0x44`. It looks like code that builds a node's label, not a resolver (STRONGLY INFERRED from shape); C2 UNRESOLVED; C15 `not-searched-exhaustively`. To close it, any one of: (a) read the caller of `USequence__vfunc_96` for ability-script instances and the `+0x44` writer for them; (b) a non-freezing logging breakpoint on `0x006c93cf` (found) and `0x006c93be` (chain exhausted) while a Burst NPC fires, on a lab client (lab use needs the owner's yes); (c) the timestamps of § 10, whose slope alone tells which branch the client takes (§ 9).

### 7.3 FMOD does not add or change a propagation delay

- **FMOD Ex has no propagation delay.** Its 3D model applies distance attenuation and Doppler pitch shift; it has no speed-of-sound or delay-by-distance setting. `System::set3DSettings(dopplerscale, distancefactor, rolloffscale)` sets only the Doppler scale, the units per metre and the rolloff scale. Source: the FMOD Ex 4.x programmer's API documentation (third-party product documentation, not the client). C2 STRONGLY INFERRED (applies documented SDK behaviour to the shipped DLLs).
- **`SGW.exe` never calls `set3DSettings`.** The import table from `fmodex.dll`, `fmod_event.dll` and `fmod_event_net.dll` (all three in QA `Working\binaries`) has no `set3DSettings`, and the strings `set3DSettings`, `DistanceFactor`, `DopplerScale`, `RolloffScale` and `SpeedOfSound` occur in `SGW.exe` neither as ASCII nor as UTF-16. ORIGINAL CLIENT VERIFIED (absence); C15 not found by the searches performed (import table and whole-binary string scan of the copy). The system object could still be reached through a vtable call rather than an import; none was seen in the init function (§ 8.1).
- So FMOD's distance factor stays at its default 1.0 (one FMOD unit per metre), Doppler scale 1.0 and rolloff scale 1.0. Defaults from the FMOD documentation; C2 STRONGLY INFERRED.
- **The client feeds FMOD in metres.** `Event::set3DAttributes` (IAT `0x017f00a0`, thunk `0x013945c2`) is called only from `FUN_00903410`. That function takes the source location (`+0x68`..`+0x70`, transformed through the owner's matrix when bit 0 of `+0x64` and `+0x50` are set), multiplies the position and the owner's velocity (`+0xf4`..`+0xfc`) by `[0x01812f3c]` = 0.01f, and passes the orientation vector (`+0x80`..`+0x88`) unscaled (`0x00903546`..`0x009035e6`). UU times 0.01 is metres, which matches distance factor 1.0. ORIGINAL CLIENT VERIFIED (instruction read); C15 `found`.

Consequence: the only distance-based sound delay in the client is the Kismet `SpeedSoundDelay`. FMOD attenuates and Doppler-shifts in metres correctly, so a factor-100 mismatch, if there is one, sits only in the map variable, not in the audio engine.

## 8. NM-H08: the three effects, kept apart

### 8.1 FMOD buffering: what the init sets

`FUN_0055f5f0` (a constructor, vtable `0x0183cfcc`) builds the audio system only if `[0x01ee1254]` is set and bit `0x10` of `+0x40` is set. In order: `FMOD::EventSystem_Create` (IAT `0x017f007c`); a call to thunk `0x013945da` with `0x464d` (not identified); two vtable calls (`+0x10`, `+0x1c`) that return the low-level system; `getDriverCaps` (thunk `0x0139453e`); `setSpeakerMode` (thunk `0x01394538`); **`setDSPBufferSize(1024, 10)` only when the driver caps have bit `0x2`** (`TEST byte ptr [ESP+0x14],0x2`); `EventSystem::init(300, 0x80, 0, 0)`; then `setAdvancedSettings` (thunk `0x0139452c`) with a 0x44-byte struct whose only set field (struct offset `0x30`) is 0.01f from `[0x01812f3c]`; if init returns `0x39` it retries with speaker mode 2. ORIGINAL CLIENT VERIFIED (instruction read).

- Bit `0x2` of the caps is `FMOD_CAPS_HARDWARE_EMULATED` and `0x39` is `FMOD_ERR_OUTPUT_CREATEBUFFER`; offset `0x30` of a 0x44-byte FMOD Ex `FMOD_ADVANCEDSETTINGS` is `vol0virtualvol`. All three names come from the FMOD Ex 4.2x headers, not the binary. STRONGLY INFERRED. None of them is a distance or delay setting.
- **Latency bound.** On the emulated-driver path the mixer buffer is 1024 × 10 = 10,240 samples: about 213 ms at 48 kHz, 232 ms at 44.1 kHz. Otherwise FMOD's default applies (1024 × 4 = 4096 samples, about 85 to 93 ms; FMOD documentation, STRONGLY INFERRED). The output sample rate was not read (`setSoftwareFormat` is not imported, so it is the FMOD default; value not confirmed). Which path a given lab machine takes is UNRESOLVED until it is measured.
- The buffering is a **constant per machine**: it does not depend on distance, on the ability or on the observer's role.

### 8.2 How the three effects differ

| Effect | Where it comes from | How it grows with distance `d` (observer to sound origin) | Expected size | C2 |
|---|---|---|---|---|
| E1 factor-100 unit mismatch | `SpeedSoundDelay`: `d_UU / 345.708` (§ 7.2) | Linear: slope 0.2893 s per metre if the map value is reached; 0.00289 s per metre if the value were meant and read as m/s; if the link is empty, no distance term at all (the divisor's default was not read) | 2.89 s at 10 m (as shipped and linked) | ORIGINAL CLIENT VERIFIED (formula); link UNRESOLVED |
| E2 ability timing | Server send time of the Source and Target sequences (T1, T4), the projectile row `D/v` (§ 4), and the fixed Kismet delays: Sing Source `Delay` #886 0.04 s and #888 ("sfx lead") gate recoil and emitters, not the shot sound; Sing Target `Delay` #904 ("sfx lead") and #902 (0.8 s, charged only) | None from the observer's distance. `D/v` grows with shooter-to-target distance `D` at 0.01 s per metre (100 m/s), which is the same for every observer | 0 to about 0.85 s plus `D/v` | ORIGINAL CLIENT VERIFIED (client delays); CURRENT CIMMERIA IMPLEMENTATION (server) |
| E3 FMOD buffering | `setDSPBufferSize` and the output device (§ 8.1) | None | about 0.09 to 0.23 s, constant per machine | STRONGLY INFERRED (size) |

The separating rules:

- **E1 is the only term that depends on the observer's own distance.** Hold the shooter and target fixed and move only the observer: any change in audible-shot time is E1. A slope near 0.29 s/m means the map value is linked and the mismatch is live; a slope near 0.003 s/m (below the 100 ms tolerance over 20 m) is indistinguishable from zero and means the link is empty or the value is not used.
- **E2 is the same for every observer** once client receipt is subtracted: it shows as the gap between client receipt and animation or muzzle onset (visual), and does not depend on distance.
- **E3 is the gap between the client handing an event to FMOD and the sound leaving the speaker.** It is measured directly by § 10's `t_fmod` vs `t_aud` pair, so it never needs to be inferred from a slope.

## 9. NM-H08: what a double delay would look like

D-NM49a says "no double delay". A double delay would be the same physical interval counted twice. The candidates, and their signatures in the § 10 data:

| Candidate | Signature | How to rule out |
|---|---|---|
| Server travel `D/v` and the client bolt life `D/#3049` both holding the hit | Impact visual later than `t_rx(target part) + L`, by about `D/v` | § 4 found no client hold on the target part (`single`); confirm with `t_imp - t_rx(target)` = `L` (plus #902 if charged) at all three distances |
| Propagation applied by Kismet and again by FMOD | Audible-shot slope about twice the E1 slope, or `t_aud - t_fmod` growing with distance | § 7.3: FMOD has no propagation delay; confirm `t_aud - t_fmod` is flat in distance |
| Propagation applied on the shot and again on the hit sound for the same sound | Hit sound later than the impact visual by more than `d_target/S` | The two subsequences are separate (#2615 Source, #2621 Target) and have different origins (§ 2.1); confirm the hit-sound gap uses the target's distance only |
| A server-side sound delay on top of the client one | Source `onSequence` sent later than fire, growing with distance | No server message carries sound timing (§ 3); confirm `t_srv` of the Source sequence is the fire tick |

A slope of 0.58 s/m (2 × E1) on audible shot or audible impact, or any distance term in `t_aud - t_fmod`, is a double delay. None is expected from the static evidence; every row is `Not tested`.

## 10. NM-H08: NM-V13 measurement plan

NM-V13 is the lab row for this plan. It extends § 5 (O1-O5) with the timestamps D-NM49a lists; it does not replace V01-15a..d, D18-L1 or D18-L2. Running it needs the owner's yes and a lab lease; this packet ran nothing.

**Setup.** One NPC shooter with a `SpeedSoundDelay` script (a Sing or Burst weapon: staff Jaffa (34) for Sing; any Burst NPC for the D18-L1 check), one target player, and observers on separate clients. Shooter and target stay fixed at `D` = 10 m. Observers stand at three distances from the shooter, `d` = 5 m, 10 m and 20 m (positions from the server entity snapshot, not by eye), at least 4 m off any target line. Each observer repeats at least five shots. Run one map that defines `SpeedSound` (Castle_CellBlock) and, if an NPC can be staged there, one that does not (a consumers-only map, § 11) so the empty-link case shows.

**Audio isolation.** Several clients on one machine mix into one output. Each observer's audio must be captured per process (Windows process-loopback capture, Windows 10 2004 or later) or on its own machine, or the onsets cannot be told apart. The FMOD output device and sample rate of each machine are recorded with the run, since E3 depends on them.

| # | Timestamp | What it marks | How it is captured | C2 of the capture method |
|---|---|---|---|---|
| 1 | `t_srv` server event | Server sends the Source `onSequence` (event 1001) for the shot | `server_packet_tap_read` row time for that session; cross-check the fire line in `server_log_tail` | CURRENT CIMMERIA IMPLEMENTATION (tools exist) |
| 2 | `t_rx` client receipt | The observer's client receives that `onSequence` | Client telemetry DLL event on the client-method receive for `onSequence`, merged onto the server clock by `lab_timeline`. Which existing hook covers this receive is UNRESOLVED; if none, a new hook is a lab-tooling change (not in this packet) | UNRESOLVED |
| 3 | `t_anim` animation onset | Shooter's attack animation starts on the observer's screen | Screen recording (`lab_record_start`) frame of first shooter motion; or a telemetry hook on the sequence play path (addresses in agent memory `npc-attack-presentation.md`, not yet a finding) | STRONGLY INFERRED (method) |
| 4 | `t_muz` muzzle onset | First muzzle or emitter frame (#2031 for Sing) | Same recording, first frame with the flash | STRONGLY INFERRED (method) |
| 5 | `t_fmod` shot handed to FMOD | The shot `PlaySound` reaches FMOD (after Kismet's `SpeedSoundDelay`) | The existing client-telemetry FMOD seam: telemetry target `client.audio.event`, `action` = `start`, event `name`, IAT `0x017f00a4` (`crates/client-telemetry/src/hooks/seams/fmod.rs`); it is rate-limited per (action, name), so check the throttle does not drop repeated shots before relying on it for five shots per distance; or Kismet `PlaySound` activation | ORIGINAL CLIENT VERIFIED (import address); the seam is static code, "not yet seen from a live client" per its own header, so STRONGLY INFERRED that it emits |
| 6 | `t_aud` audible shot | Shot sound leaves the speaker | Per-process loopback audio, onset by energy threshold, aligned to the client clock by a known marker (for example a UI click sound with a telemetry timestamp) | STRONGLY INFERRED (method) |
| 7 | `t_imp` impact | Hit effect first drawn at the target | Screen recording, first impact frame; server side, `t_srv` of the target-part sequence from the packet tap | STRONGLY INFERRED (method) |
| 8 | `t_fmod_hit`, `t_aud_hit` audible impact | Hit sound handed to FMOD, then heard | As rows 5 and 6, for the hit event | as rows 5 and 6 |
| 9 | `d`, `D` distance | Observer to shooter, observer to target, shooter to target, at `t_srv` | `server_entity_get` positions at fire; the client samples distance once at subsequence start (§ 2.2), so positions must not change during the shot | CURRENT CIMMERIA IMPLEMENTATION |

**Derived intervals and expected values.**

- `t_rx - t_srv`: transport (T6), any value; subtracted from everything after.
- `t_anim - t_rx`, `t_muz - t_rx`: E2 visual timing, expected flat in `d`.
- `t_fmod - t_rx`: E1 plus any fixed Kismet delay before the shot `PlaySound` (no Delay node sits before the shot `PlaySound` on the Sing path, § 1 T1; the start event `SeqEvent_ActionEnd` #2425 may add a latency after receipt that was not measured, so the intercept holds it). Expected: `d / 3.457 m/s` (1.45 s, 2.89 s, 5.79 s at 5, 10, 20 m) if linked; flat if not.
- `t_aud - t_fmod`: E3, expected flat in `d`, about 0.09 to 0.23 s.
- `t_imp - t_rx(target part)`: E2 hit timing, `L` (plus 0.8 s if charged).
- `t_aud_hit - t_fmod_hit`: E3 again. `t_fmod_hit` minus the target-part receipt: E1 from the observer-to-target distance (the hit subsequence's `Origin` is the target, § 2.1), after the `SetString` #1881 start point (T4).

Fit `t_fmod - t_rx` against `d` by least squares over the three distances. Slope 0.29 s/m: E1 live as shipped. Slope under 0.01 s/m: no E1 (empty link or the value is not used). Slope 0.58 s/m: double delay (§ 9). Intercept: fixed Kismet delays. Tolerance per point: one 100 ms server tick plus one video frame; at least five shots per distance.

## 11. NM-H08: planetary and per-map differences

- **One value everywhere it is defined.** Every one of the 23 defining maps holds 345.708 (`client-combat-timing-2.md` § 4.1 table: Beta_Site_Evo_1, the CellBlock instances, Castle, Dakara_E1, Harset, Ihpet, Lucia, Menfa, Omega_Site, Sewer_Falls, SGC_W1, Tollana and their variants). No planet has its own speed of sound. ORIGINAL CLIENT VERIFIED (cited); C15 `found`, QA `CookedPC` only.
- **Seven maps define no value** (Cimmeria_Lab1, Dakara_E1_StoryRm, Harset_Market, Harset_StorageRm, SGC, SGC_W1-00000002, Tollana_Curia). Their consumers come from the `WeatherSystem_Default_Seq` prefab. Whether an ability sound on these maps gets any propagation delay is UNRESOLVED (same missing link as § 7.2, plus the divisor default). These maps are where per-map behaviour could differ, not by value but by presence.
- **No other per-world parameter.** No temperature, atmosphere or per-planet sound field in the scripts, `.ini` files, wire messages or server seeds (§ 2.4, § 3). The weather prefab's use of `SpeedSound` (`KIS-LogicModules.upk` #1016 and #1039, consumers only) may delay thunder by distance; not read (UNRESOLVED).
- The Editor-download tree was not read. C15 `not-searched-exhaustively` for that tree.

**H08 acceptance.**

- H08-1: unit resolution labelled ORIGINAL CLIENT VERIFIED for the runtime chain (UU / 345.708 = seconds, § 7.2); the ability-script link to the map value is UNRESOLVED with its missing step and three ways to close it (§ 7.2).
- H08-2: every timestamp D-NM49a names (server event, client receipt, animation, muzzle, audible shot, impact, audible impact, distance) is in § 10 with its capture method, plus `t_fmod` to isolate buffering.
- H08-3: no change is proposed. 345.708 stays as shipped; the factor-100 reading stays STRONGLY INFERRED until § 10 shows a slope.
