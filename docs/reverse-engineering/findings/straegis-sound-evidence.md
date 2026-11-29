# Straegis Titan, Fighter and Beacon sound evidence

> **TEST ONLY / NOT TESTED LIVE.** Every finding here comes from reading cooked client files and seeds. No client ran, no sound was heard, no Ghidra or x64dbg session ran, and no lab was used. Nothing here changes code or seeds.

- **Campaign:** npc-combat-v1-2, packet NY-54h ([reconcile handoff](../../analysis/npc-combat-v1-2/worknotes/lomiada-handoff-2026-11-29-reconcile.md))
- **Date:** 2026-11-29
- **Sources:** the user's local client copy at `..\SGW\Stargate Worlds-QA\Working`: all 281 `.fev` files under `SGWGame\Content\audio`, `Engine\Config\GameplayEngine.ini`, every `.pak` under `SGWGame\SourceCache.en-us`, every `.upk` and `.umap` under `SGWGame\CookedPC`, and the 1,950 other files in the tree (FSB, BIK, pak, upk and umap excluded from that last pass). Seeds under `db/`. The client copy is read-only; no client file was copied into the repo.
- **Tools:** `tools/upk_parser.py` and short `python -I` byte, FEV and `zipfile` scans kept outside the repo; equivalents are in [Reproduce](#reproduce).
- **Related:** [straegis-titan-assets.md](straegis-titan-assets.md), [straegis-titan-vfx-and-tasker.md](straegis-titan-vfx-and-tasker.md), [straegis-fighter-beacon-hostile.md](straegis-fighter-beacon-hostile.md), [scavdog-attack-binding.md](scavdog-attack-binding.md), [NR-34r worknote](../../analysis/npc-combat-v2/worknotes/NR-34r.md)
- **Audio sign-off:** Lomiada signs off audio (D-NY8). This doc records evidence only. It proposes no sound, no substitute and no binding (Q8).

## Summary

The client ships exactly one Straegis-named FMOD project, `abilities\abil_strae.fev`. It holds one event group, `beam`, with nine events named after schools (`life`, `comm`, `alleg`, `force`, `know`, `dest`, `matt`, `conf`, `creat`), each with five waves in three banks. `GameplayEngine.ini` loads the project, but nothing else in the client names it: no cooked pak, no package, no map and no seed. No mob FEV exists for the Titan, the Fighter, the Beacon or the tasker. No Straegis body package imports a sound class, and every body's `BodySounds` is empty. `KIS-abilities_straegis` `KIS-SA_Beam_Source`, the Fighter's beam sequence, has no `SeqAct_PlaySound`. Across the 29 cooked Straegis event sets the only sound value is `sfx1=abil_hum/statecast/interupt` on the interrupt sequence, and that string names no event (the bank event is `interrupt`). So the original client gives a Titan, Fighter or Beacon sequence nothing to play except, possibly, the nine `abil_strae/beam/*` events, and nothing in the client binds those to any Straegis action. (Summary of sections 1-8; each claim carries its class and label there. ORIGINAL CLIENT VERIFIED / Original asset verified for the absences; the abil_strae/beam/* paths are STRONGLY INFERRED / Strongly inferred.)

## Evidence classes

Every claim carries two labels: the campaign class, then Lomiada's label (Q11).

- **ORIGINAL CLIENT VERIFIED / Original asset verified** covers what a cooked file stores, and what a full search did not find in it. No sound was played, so nothing here is "Original behavior verified".
- **EARLIEST LEGACY DATA / Strongly inferred** marks the Giza-era seeds. They are not client assets, and here they only record absence.
- **STRONGLY INFERRED / Strongly inferred** marks a reading of verified data, such as an FMOD event path built from a verified project, group and event name.
- **UNRESOLVED / Unresolved** marks a question the files do not settle. Each one names the evidence that would settle it.
- **Not tested** applies to every runtime statement. No row is CURRENT CIMMERIA IMPLEMENTATION: this packet changes no code.

## 1. FMOD inventory

| Fact | Class |
|---|---|
| `SGWGame\Content\audio` holds 281 `.fev` projects. A keyword scan of every one (`strae`, `titan`, `tasker`, `beacon`, `crystal`, `fighter`, `beam`) finds `strae` only in `abilities\abil_strae.fev`. | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `titan`, `tasker`, `beacon` and `fighter` appear in no FEV. | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Other `beam` hits belong to other content: `asgard\prp_asga` (`beam_in`, `beam_out`) and `tollana\prp_toll` (`comm_beam`). `crystal` hits only `ui\crystalMG.fev`, the crystal minigame. | ORIGINAL CLIENT VERIFIED / Original asset verified |
| The only creature projects are `mobs\mob_caDroneFlyer.fev` and `mobs\mob_scav.fev`. No Straegis mob project exists. | ORIGINAL CLIENT VERIFIED / Original asset verified |
| The Agnos projects (`agnos\ambOD_agno.fev`, `agnos\pfx_agno.fev`, `agnos\prp_agno.fev`) hold only ambience, water, fire, generator and machinery waves (for example `s_ambOD_agn_calib`, `m_pfx_agn_eleh2o_strike1`, `s_prp_agn_trees_powergain`). None is Straegis-named. | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `GameplayEngine.ini` section `[FMODAudio.Projects]` (line 64) loads `abil_strae=abilities\abil_strae.fev` at line 66, next to `abil_hum` at line 65. The Agnos projects are at lines 75, 94 and 100; `mob_caDroneFlyer` and `mob_scav` at lines 91-92. | ORIGINAL CLIENT VERIFIED / Original asset verified |

## 2. `abil_strae.fev`

The file is 8,945 bytes, magic `FEV1`, version `0x003a0000`. The project name is `abil_strae` and its banks are `abil_strae_beams1`, `abil_strae_beams2` and `abil_strae_beams3`. The category tree is `master` → `music`, `Client_sfx` → `sfx` → `Eng` → `Client_characters` → `characters`, plus a `special` category at offset `0x166`. There is one top-level event group, `beam`, at offset `0x18a`. It has 0 user properties, 0 subgroups and 9 events of type 8, the same event type `abil_hum` uses. (ORIGINAL CLIENT VERIFIED / Original asset verified)

Each event has five waves, `beams/m_abil_strae_beam_<event>1.wav` to `<event>5.wav`.

| Event path | First name offset | Bank | Class |
|---|---|---|---|
| `abil_strae/beam/life` | `0x1a3` | `abil_strae_beams1` | STRONGLY INFERRED / Strongly inferred |
| `abil_strae/beam/force` | | `abil_strae_beams1` | STRONGLY INFERRED / Strongly inferred |
| `abil_strae/beam/matt` | | `abil_strae_beams1` | STRONGLY INFERRED / Strongly inferred |
| `abil_strae/beam/comm` | `0x3ab` | `abil_strae_beams2` | STRONGLY INFERRED / Strongly inferred |
| `abil_strae/beam/conf` | | `abil_strae_beams2` | STRONGLY INFERRED / Strongly inferred |
| `abil_strae/beam/know` | | `abil_strae_beams2` | STRONGLY INFERRED / Strongly inferred |
| `abil_strae/beam/alleg` | | `abil_strae_beams3` | STRONGLY INFERRED / Strongly inferred |
| `abil_strae/beam/creat` | `0x11e5` | `abil_strae_beams3` | STRONGLY INFERRED / Strongly inferred |
| `abil_strae/beam/dest` | | `abil_strae_beams3` | STRONGLY INFERRED / Strongly inferred |

The project, group, event and wave names are ORIGINAL CLIENT VERIFIED / Original asset verified. Only the joined path is STRONGLY INFERRED: it follows the `project/group/event` grammar that the `abil_hum` paths in the cooked sequences use. The FSB bank contents were not scanned.

## 3. Nothing names `abil_strae`

| Search | Result | Class |
|---|---|---|
| Every `.pak` under `SourceCache.en-us`, ASCII and UTF-16 | 0 hits | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Every `.upk` and `.umap` under `CookedPC`, ASCII and UTF-16 | 0 hits | ORIGINAL CLIENT VERIFIED / Original asset verified |
| The 1,950 other files under `Working` (FSB, BIK, pak, upk, umap excluded) | Only `GameplayEngine.ini` (2) and `abil_strae.fev` itself (103) | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Every file under `db/` | 0 hits for `abil_strae` | EARLIEST LEGACY DATA / Strongly inferred |

The project is loaded and never named. Whether `SGW.exe` builds an `abil_strae/...` path at runtime from parts was not checked; see [Open questions](#open-questions).

## 4. Cooked Kismet sequences and event sets

### Sequences (`CookedDataKismetSeqEvent.pak`)

263 sequences carry an sfx NVP. By first path segment: `abil_hum` 256, `exp_m67` 5, `prp_asga` 1, plus 9 numeric values (`0.6` six times, `3.9`, `2.2`, `1.0`) that look like volume or delay values. None starts with `abil_strae`. (ORIGINAL CLIENT VERIFIED / Original asset verified)

No Straegis-named sequence carries an sfx NVP:

| Sequences | Content | Class |
|---|---|---|
| 2822-2826 | Aura `Effect_Target`, `sEmitAura`, socket `Heart` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 2827-2831 | `Str-Beaconactivate` (`Origin`), `BeaconCall` (`Heart`, `sSkySummon`), `BeaconDeactivate`, `BeaconDeath` (`Origin`), `Beaconheart` (`Center`) | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 2832-2833 | `Str-Death` (`Center`) | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 2834 | `Str-StraegisBeacon00` (`Center`) | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 2835, 2839, 2840 | `Deployable_Target` `GroundCrystalHold`, `GroundFrostHold`, `GroundVoidHold`, lifespan 30, socket `ground` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 2836-2838 | `Effect_Source` `GroundCrystal`, `GroundFrost`, `GroundFrostHold`, `sAffectGround` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 2844-2847 | `Beaconheart` (`Heart`), `RangedAuraWhiteLight`, `SkyCrystalSummon` (`sSkySummon`), `SkyCrystalHit` (`ground`) | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 2852-2856 | `KIS-abilities_straegis.KIS-SA_Beam_Source` with `beamWeapon` `singBeamDarkLight`, `singBeamGravity`, `singBeamLifeForce`, `singBeamQuickSilver`, `singBeamWhiteLight` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| 1751 | `Castle_Cellblock-fffffffe.Main_Sequence.StraegisAttack`, EventID 6000, no NVPs | ORIGINAL CLIENT VERIFIED / Original asset verified |

The gaps 2841-2843 and 2848-2851 are generic entries (`WFX-AoEPhaseMedium`, `MoraleBoostHead`, `Melee*` keys), not Straegis.

### Event sets (`CookedDataKismetSetEvent.pak`)

29 sets are Straegis-named: 747 and 1497-1531. Across all of them the only sound value is `sfx1=abil_hum/statecast/interupt`, 22 times, always on an `Effect_Source` for EventID 1002 (`Ability_Interrupt`), in sequences 2927-2944 and 2978-2982. Sets 747, 1510, 1514, 1515, 1519, 1520 and 1522 carry no sound at all. No set names a cast, hit, beam, death or vocal sound. (ORIGINAL CLIENT VERIFIED / Original asset verified)

`abil_hum.fev`'s `statecast` group has the event `interrupt`; only its wave is spelled `statecast/m_abil_hum_statecast_interupt.wav` ([scavdog-attack-binding.md](scavdog-attack-binding.md) Q3.1). The set string `abil_hum/statecast/interupt` therefore names no event. (ORIGINAL CLIENT VERIFIED / Original asset verified for both names.) That the lookup fails and plays nothing is STRONGLY INFERRED / Strongly inferred and Not tested. [NR-34r](../../analysis/npc-combat-v2/worknotes/NR-34r.md) reports the same pattern for the Beacon sets. The seed `db/resources/Events/Seed/sequences_nvp.sql` carries the same string (for example sequences 2857-2859). (EARLIEST LEGACY DATA / Strongly inferred)

The interrupt string is an `abil_hum` (human) path. Recording it here is not a proposal to use any human sound for Straegis (Q8).

## 5. `KIS-abilities_straegis.upk`

UE3 version 486, licensee 8, 116 names, 18 imports, 20 exports. The imports are the classes `SeqAct_ComponentSlotData`, `SeqAct_PlayOneShot`, `SeqAct_SetParticleSysParam`, `SeqAct_SpawnEmitter`, `SeqEvent_ActionEnd`, `Sequence`, `SequenceFrameWrapped` and seven `SeqVar_*` classes, the packages `Engine`, `VFX-Weapons` and `SGC`, and `ParticleSystem 'blank'`. All 20 exports sit under `KIS-SA_Beam_Source` (the `Sequence` export is #6). No `SeqAct_PlaySound` class is imported and the name table holds no sound term (`SoundCue`, `AudioComponent`, `PlaySoundEvent`, `sfx1`, `FMOD`: 0 each). `KIS-SA_Beam_Source` plays no sound. (ORIGINAL CLIENT VERIFIED / Original asset verified)

For contrast, `KIS-abilities_human.upk` imports `SeqAct_PlaySound` and stores `PlaySoundEvent` 58 times and `AudioComponent` 33 times; its `Effect_Source` (#2609) plays `sfx1` through PlaySound #1545, and `Effect_Target` (#2610) plays `sfx1` and `sfx2` through #1546 and #1547 ([straegis-titan-vfx-and-tasker.md](straegis-titan-vfx-and-tasker.md)). The NVP `sfx1` only sounds when a sequence that reads it has a PlaySound action. (ORIGINAL CLIENT VERIFIED / Original asset verified)

## 6. Per-body coverage

Counts below are ASCII plus UTF-16 occurrences in the whole package.

| Body | Package facts | Class |
|---|---|---|
| Titan | `Character\MOB_StraegisTitan.upk`, 266 names, 25 imports. No sound or notify class import. `SoundCue`, `SoundNodeWave`, `AnimNotify_Sound`, `AnimNotify_SGWSound`, `AudioComponent`, `SeqAct_PlaySound`, `sfx1`, `abil_`, `mob_`, `FMOD`: 0 each. `BodySounds` appears once, as a name (#29). `BodySounds`, `BodyParticles` and `KismetData` are all empty ([straegis-titan-assets.md](straegis-titan-assets.md)). | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Fighter | `Character\MOB_StraegisFighter.upk`, 691 names, 91 imports. No sound or notify class import; same zero counts. The name `Notify` (#420) exists, but no `AnimNotify*` class is imported. `BodySounds` is empty. `KismetData` holds 11 entries: `Death_MOB_StraegisFighter`, five `STR-HandToHand_Melee_*` and five `STR-Sing_Beam_*` (#637-#641), whose beam weapons are the names `singBeamDarkLight` to `singBeamWhiteLight` (#562-#566) ([straegis-fighter-beacon-hostile.md](straegis-fighter-beacon-hostile.md)). | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Beacon | `Character\MOB_StraegisBeacon.upk`, 224 names, 28 imports. No sound or notify class import; same zero counts. `BodySounds` is empty. One KismetData object, `Death_MOB_StraegisBeacon`; 10 sequences, no AnimNotifies. | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Shared | `Character\Straegis.upk` and `Character\Straegis-VFX.upk`: 0 for every sound term above. | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Seeds | `db/resources/Entities/Seed/creature_v2_events.sql` has no sfx rows (NR-05, NR-06, D-NY2). No seed sfx names Straegis. | EARLIEST LEGACY DATA / Strongly inferred |

## 7. What a Straegis sequence could name in `sfx1`

The only original Straegis-named events are the nine in [§ 2](#2-abil_straefev): `abil_strae/beam/life`, `comm`, `alleg`, `force`, `know`, `dest`, `matt`, `conf` and `creat`.

- Nothing in the client binds any of them to a Titan, Fighter or Beacon sequence ([§ 3](#3-nothing-names-abil_strae)). (ORIGINAL CLIENT VERIFIED / Original asset verified for the absence)
- A sequence's `sfx1` only plays if that sequence has a PlaySound action. `KIS-SA_Beam_Source` has none ([§ 5](#5-kis-abilities_straegisupk)), so an `sfx1` on the five Fighter beam sequences would not sound without a client patch. That is STRONGLY INFERRED / Strongly inferred and Not tested. The shared `KIS-abilities_human` `Effect_Source` and `Effect_Target` do play `sfx1`, and the Straegis aura, beacon, ground and sky-crystal sequences use those classes.
- The Fighter's five beam weapons (DarkLight, Gravity, LifeForce, QuickSilver, WhiteLight) do not match the nine event names. Only `life` and LifeForce share a word, and that is a name likeness, not a binding. (UNRESOLVED / Unresolved)
- What the nine names mean is not in the client. [audio-voice-inventory.md](../../client/audio-voice-inventory.md) § 5 calls them "Asgard Strae class beam abilities by school of knowledge". No client file ties `abil_strae` to Asgard or to a player class; `strae` reads more naturally as a short form of Straegis. That reading is STRONGLY INFERRED / Strongly inferred, from the name alone.

## 8. Missing assets

Each row is ORIGINAL CLIENT VERIFIED / Original asset verified as an absence, from the full searches above.

| Missing | Covers |
|---|---|
| A Straegis creature FEV (no `mob_strae*`, `mob_titan*`, `mob_beacon*`) | Vocals, idle, alert, attack, hit reaction and death for all three bodies |
| Any Titan sound | Titan attacks, `CreateTasker`, `DetonateTasker`, movement, death |
| Any tasker sound | The tasker exists only as animation, VFX and text names ([straegis-titan-vfx-and-tasker.md](straegis-titan-vfx-and-tasker.md)) |
| A Fighter melee sound | The five `STR-HandToHand_Melee_*` entries |
| A Fighter beam binding | `abil_strae/beam/*` exists but is named nowhere; `KIS-SA_Beam_Source` has no PlaySound |
| Beacon sounds | `Str-Beaconactivate`, `BeaconCall`, `BeaconDeactivate`, `BeaconDeath`, `Beaconheart` |
| Aura, ground and sky-crystal sounds | Sequences 2822-2826, 2835-2840, 2845-2847 |
| Body-level sound | `BodySounds` is empty on all three bodies; no AnimNotify sound object in any of them |
| A working interrupt cue | `abil_hum/statecast/interupt` names no event |

No replacement is proposed for any row (Q8). Lomiada signs off audio (D-NY8).

## 9. Client playback path (static, unmerged source)

The sound telemetry work found one call site for `FMOD::Event::start` (IAT `0x017f00a4`, thunk `0x013945c8`): `0x00903698` in `FUN_009035f0`, the `USGWAudioComponent` play routine (fastcall). The event path is the FString at component `+0x58`/`+0x5c`, the `Event*` is at `+0x90` and the flags at `+0x64`. Lookup goes through `FUN_0055eaf0` (EventSystem vtable `+0x48`); the post-start reporter `FUN_0055d970` is an empty stub, so a failed lookup is silent according to that source. `FUN_009035f0` has 17 callers, among them `UAnimNotify_SGWSound`, `UInterpTrackSound` and the `GameEntity` methods `0x00e9c4e0` and `0x00e9c700`. The executable is the QA `SGW.exe`, 31,228,448 bytes, SHA-256 `109F3077…25783`. (STRONGLY INFERRED / Strongly inferred: reported by the unmerged sound-telemetry work and not re-verified here; Not tested at runtime.)

**Source: unmerged.** These facts come from `docs/analysis/client-sound-telemetry/README.md` and the agent memory note `client-sound-telemetry-fmod.md` in the main checkout. Neither is merged at the time of writing; re-check the addresses against the merged version.

## Open questions

| Question | Class | Evidence that would settle it |
|---|---|---|
| Does any runtime code build an `abil_strae/...` path from parts? | UNRESOLVED / Unresolved | A breakpoint or lab log at `FUN_0055eaf0` recording every event path while a Straegis Fighter fights; or a Ghidra string and xref search for `abil_strae`, `strae` and `beam/` in `SGW.exe` |
| Does `abil_hum/statecast/interupt` fail and play nothing? | STRONGLY INFERRED / Not tested | The same `FUN_0055eaf0` log, showing a null `Event*` for that path |
| Which Straegis action, if any, the nine schools were meant for | UNRESOLVED / Unresolved | Design text or an original-server record naming them; no client file holds one |
| Do the FSB banks hold any Straegis-named wave the FEV does not list? | UNRESOLVED / Unresolved | A name dump of `abil_strae_beams1-3.fsb` and of every `mob_*` and Agnos FSB |
| Does any Agnos event name a Straegis action under another name? | UNRESOLVED / Unresolved | A full event dump of the three Agnos FEVs (this pass listed waves only) |
| Does the Fighter's `'Weapon'` slot data carry a sound field? | UNRESOLVED / Unresolved | A property decode of the `ComponentKismetData` exports in `MOB_StraegisFighter.upk` that hold `singBeam*` |

## Cross-reference targets

- [audio-voice-inventory.md](../../client/audio-voice-inventory.md) § 5 (lines 329-336): the "Asgard Strae class beam abilities" reading has no client evidence; it should cite this doc and mark the reading as unsupported. Not edited in this packet.
- [NR-34r worknote](../../analysis/npc-combat-v2/worknotes/NR-34r.md) line 71: agrees with § 4 on the Beacon sets.
- The campaign evidence registry for npc-combat-v1-2: add the rows in § 8.
- `docs/analysis/client-sound-telemetry/README.md` (unmerged): when it merges, § 9 should link to it.

## Reproduce

Run from the client's `Working` folder, read-only, with `python -I`.

```text
# FEV keyword scan: print printable strings containing a keyword
for each SGWGame\Content\audio\**\*.fev: re.findall(rb'[\x20-\x7e]{3,}', data), keep strae|titan|tasker|beacon|crystal|fighter|beam

# abil_strae anywhere in cooked data (ASCII and UTF-16)
for each SGWGame\SourceCache.en-us\*.pak: zipfile entries containing b'abil_strae' or 'abil_strae'.encode('utf-16-le')
for each SGWGame\CookedPC\**\*.upk|*.umap: same byte search

# sfx NVPs in the sequence pak
CookedDataKismetSeqEvent.pak: count <KismetScriptNVPs Value=... Name="sfx*"> by first path segment

# Straegis event sets and their sfx values
CookedDataKismetSetEvent.pak: entries matching strae|titan|beacon; list each KismetInstance's sfx* NVPs

# Package imports and names
python -I tools/upk_parser.py SGWGame\CookedPC\Packages\KIS-abilities_straegis.upk --names 200
python -I tools/upk_parser.py SGWGame\CookedPC\Packages\Character\MOB_StraegisFighter.upk --imports 2000
```
