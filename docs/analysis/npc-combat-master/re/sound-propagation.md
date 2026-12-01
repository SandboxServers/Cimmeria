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
