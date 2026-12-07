# SMG impact candidates and listening sheet (NM-H09, D-NM49b)

Packet [NM-H09](../work-packets-add5b.md#nm-h09-smg-impact-candidates-and-listening-sheet-d-nm49b), wave X4. It feeds owner question AD5-3 in [owner-decisions.md](../owner-decisions.md). This page lists options and evidence. It decides nothing.

The question: which original Stargate Worlds sound could be the bullet impact when the NID guards (template 24 (`WP-Human.WP_SMG_1A`); template 15 (Cellblock Guard) carries `WP_Pistol_1A` (seed; see `design/ad5-3-listening-sheet.md` § 4)) hit a target? Row M1 of [sound-inventory.md](sound-inventory.md) records that no SMG-specific hit sound exists. [sound-alternatives.md](sound-alternatives.md) (NM-C09b) proposed a reconstruction.

Owner rule D-NM49b ([addendum-5-disposition.md](../addendum-5-disposition.md)) applies: listen and compare, because a filename is not acoustic evidence. No unrelated weapon, explosion or melee sound may be used. Record the resource and label it RECONSTRUCTED.

**Every candidate below is UNRESOLVED as a sound until a person has listened to it.** The labels in the tables cover only what the files and the client data show: that a file exists, and how the client reaches it.

## Method and sources

All reading was offline, on copies in a scratch directory outside the repository. No client tree was written to. No audio, bank or package is committed.

| Source | Path (tree-relative) | What was read |
|---|---|---|
| QA tree | `Stargate Worlds-QA\Working\SGWGame\Content\audio\` | 281 `.fev` projects: wave names, event and sound-definition names (printable-string dump) |
| Editor tree (BD-L2; community 64-bit editor distribution) | `Editor-download\extracted\SGWGame\Content\audio\` | 292 `.fev` projects. The 12 that exist only in the Editor tree are music, dialogue and `weapTau\heav\*` |
| QA banks | `weapTau\alertXBR\alertSing.fsb`, `alertCMN.fsb`, `alertBrass.fsb`, `weapTau\alertDart\alertDart.fsb`, `weapTau\smg\SMG_1A.fsb` | FSB4 sample headers: name, length in samples, sample rate, channels |
| Editor banks | `weapTau\heav\gatGun.fsb` (FSB3), `heavy_m60.fsb`, `heavy_m2bro.fsb`, `heavy_mk48m0.fsb` | the same header fields |
| Weapon KismetData | `CookedPC\Packages\Character\KD_WP-Human.upk` (QA) | export bodies, read with `tools/upk_parser.py` `PackageReader`. NUL-terminated FMOD paths were extracted with the regex recipe in [sound-inventory.md](sound-inventory.md) |
| Project registration | `Stargate Worlds-QA\Working\Engine\Config\GameplayEngine.ini` | `alertDart` line 232, `alertXBR` line 233, `smg_1a` line 322 |

The `alertXBR` and `alertDart` `.fev` and `.fsb` files are byte-identical in the QA and Editor trees (SHA-256 compared). Duration is length in samples divided by the sample rate in the bank header. No bank was encrypted. Each bank's header starts with `FSB4`, apart from `gatGun.fsb`, which starts with `FSB3`.

Export numbers in this page count from 1 in the export table. Some earlier pages count from 0, so their numbers are one lower.

## 1. Finding: the original client wires a generic small-bore hit sound

The SMG-specific absence in row M1 still stands. No `HM-Hit_*SMG*` KismetData exists, and `SMG_1A.fev` has no hit event. But `KD_WP-Human` does name a hit sound for every ballistic `HM-Hit_*` entry. These are not SMG-named: they come from the generic bullet-impact project `alertXBR`.

| KD export (1-based) | Name | FMOD path | Label |
|---|---|---|---|
| 290 | `HM-Hit_SBR_burstASR` | `alertXBR/sbr/burst/hit` | ORIGINAL CLIENT VERIFIED (KD string) |
| 291 | `HM-Hit_SBR_Sing` | `alertXBR/sbr/sing/hit` | ORIGINAL CLIENT VERIFIED (KD string) |
| 359, 360 | `HM-HitCrit2x_SBR_burstASR`, `_Sing` | `alertXBR/sbr/{burst,sing}/hitCrit` | ORIGINAL CLIENT VERIFIED (KD string) |
| 426, 427 | `HM-HitCrit_SBR_burstASR`, `_Sing` | `alertXBR/sbr/{burst,sing}/hitCrit` | ORIGINAL CLIENT VERIFIED (KD string) |
| 494, 495 | `HM-HitGlance_SBR_burstASR`, `_Sing` | `alertXBR/sbr/{burst,sing}/hitGlance` | ORIGINAL CLIENT VERIFIED (KD string) |
| 562, 563 | `HM-HitMiss_SBR_burstASR`, `_Sing` | `alertXBR/sbr/{burst,sing}/miss` | ORIGINAL CLIENT VERIFIED (KD string) |
| `ARPC_T1`-`T5`, `HLPT_T1`-`T5` (hit, crit, glance, miss) | ammo-variant entries | the same `alertXBR/sbr/...` paths | ORIGINAL CLIENT VERIFIED (KD string) |
| `EMP`, `EXP`, `INCD` `T1`-`T5`, `LBR` (hit, crit, glance, miss) | ammo-variant entries | `alertXBR/lbr/...` (large bore) | ORIGINAL CLIENT VERIFIED (KD string) |
| 236, 305, 372, 440, 508 | `HM-Hit*_DART_Sing` | `alertDart/sbr/{hit,hitCrit,hitGlance,miss}` | ORIGINAL CLIENT VERIFIED (KD string) |

[hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md) maps the NID guard's Burst ability 559 to `HM-Hit_SBR_burstASR`, and its Sing ability 584 to `HM-Hit_SBR_Sing`. That link is **STRONGLY INFERRED** there, and [reference-npc-presentation.md](../../../reverse-engineering/findings/reference-npc-presentation.md) leaves open which hit entry a shot reaches: SBR or an ammo variant. The two guard paths were already recorded in hit-reaction-pipeline.md (§ 2 tables, exports 289 and 290 there, 0-based); what this page adds is the full `alertXBR` and `alertDart` routing, the waves and the durations.

So **the original client may already play `alertXBR/sbr/*/hit` when a guard's shot lands**, with no server change. This page does not confirm that. It needs a lab or packet check (see Open questions, Q1).

**Reconciliation note.** Row 3 of [worknotes/known-limitation-audit.md](../worknotes/known-limitation-audit.md) says the ballistic `HM-Hit_{ARPC,EMP,EXP,HLPT,...}_*` entries "name no FMOD path". The export-body scan for this packet found an `alertXBR` path in every one of them. The audit's verdict that no SMG-specific hit sound exists is unaffected. That sentence was not edited here, because doing so is out of scope. It is flagged in the packet report.

## 2. Candidates (step 1)

### 2.1 Events

| # | FMOD event | Project, banks | Sound definitions the event can draw on (string dump) | Client route | Label |
|---|---|---|---|---|---|
| C1 | `alertXBR/sbr/sing/hit` | `alertXBR.fev`; `alertSing.fsb` | `/sbr_hit_sing_wood` (8 waves); tentatively also `/sbr_zip_sing` | KD export 291 `HM-Hit_SBR_Sing`, Sing_Target `Hit` key; ini line 233 | file and route ORIGINAL CLIENT VERIFIED; reached by the guard STRONGLY INFERRED; sound UNRESOLVED |
| C2 | `alertXBR/sbr/burst/hit` | same | `/sbr_hit_burst_wood` (the same 8 `sbr_hit_sing_wood` waves); tentatively also `/sbr_miss_burst` | KD export 290 `HM-Hit_SBR_burstASR`, Burst_Target `HitBurst` key | as C1 |
| C3 | `alertXBR/sbr/{sing,burst}/hitCrit`, `hitGlance` | same; `hitGlance` tentatively adds `alertCMN.fsb` | sing or burst wood waves; `hitGlance` tentatively adds `/xbr_rico` | KD exports 359, 360, 426, 427, 494, 495 | as C1 |
| C4 | `alertXBR/lbr/{sing,burst}/hit` (large bore) | same; `alertSing.fsb` | `/lbr_hit_sing_wood`, `/lbr_hit_burst_wood` (8 waves) | KD `HM-Hit_LBR_*`, `EMP`, `EXP`, `INCD` | file and route ORIGINAL CLIENT VERIFIED; the guard does not reach it on evidence; sound UNRESOLVED |
| C5 | `alertDart/sbr/hit` (and `hitCrit`) | `alertDart.fev`; `alertDart.fsb` | `/hit`, `/hitCrit` (9 waves each) | KD export 236 `HM-Hit_DART_Sing`; ini line 232 | file and route ORIGINAL CLIENT VERIFIED; sound UNRESOLVED. A different weapon (dart): see § 3, row X8 |

The mapping from event to sound definition is **UNRESOLVED**. It comes from a partial byte read of the event layers in `alertXBR.fev`, which matched one-byte sound-definition indices against the definition order (0 `lbr_hit_burst_wood` ... 10 `xbr_rico`). That read gave clean results only for `lbr/sing/hit` (indices 1 and 4) and `sbr/sing/hit` (indices 6 and 9). No FEV1 parser was used, so the "tentatively" items above may be wrong.

The wave list under each sound definition (§ 2.2) comes straight from the string dump, and is ORIGINAL CLIENT VERIFIED as file content.

### 2.2 Waves and durations

`alertSing.fsb` (34 samples, mono). In the sing and burst hit definitions, each wave name is followed by `[alertSing]`.

| Wave | Rate (Hz) | Duration (s) | Wave | Rate (Hz) | Duration (s) |
|---|---|---|---|---|---|
| `sbr_hit_sing_wood1` | 44100 | 0.486 | `lbr_hit_sing_wood1` | 44100 | 0.486 |
| `sbr_hit_sing_wood2` | 44100 | 0.566 | `lbr_hit_sing_wood2` | 32000 | 0.566 |
| `sbr_hit_sing_wood3` | 44100 | 0.479 | `lbr_hit_sing_wood3` | 32000 | 0.479 |
| `sbr_hit_sing_wood4` | 44100 | 0.345 | `lbr_hit_sing_wood4` | 32000 | 0.344 |
| `sbr_hit_sing_wood5` | 44100 | 0.214 | `lbr_hit_sing_wood5` | 32000 | 0.307 |
| `sbr_hit_sing_wood6` | 44100 | 0.629 | `lbr_hit_sing_wood6` | 32000 | 0.629 |
| `sbr_hit_sing_wood7` | 44100 | 0.469 | `lbr_hit_sing_wood7` | 32000 | 0.469 |
| `sbr_hit_sing_wood8` | 44100 | 0.267 | `lbr_hit_sing_wood8` | 32000 | 0.267 |

In seven of the eight pairs, the small-bore and large-bore waves have the same duration. The exception is wood5 (0.214 s and 0.307 s). The lbr waves are mostly stored at 32000 Hz. This suggests they share recordings, but the suggestion rests on durations, not on listening, so it is UNRESOLVED.

The "wood" in the names suggests impacts on wood, not on a body. A filename is not evidence, so the listener checks this point (§ 4).

Other banks:

| Bank | Waves | Durations (s) |
|---|---|---|
| `alertSing.fsb` misses | `sbr_miss_sing1`-`9`, `lbr_miss_sing1`-`9` (whizz or zip sounds, by event name) | 0.077 to 0.385 |
| `alertCMN.fsb` (14) | `xbr_rico1`-`14` | 0.384 to 2.579 (rico5 is the longest) |
| `alertDart.fsb` (27) | `m_dart_hit_sing_hit1`-`9` | 0.156 to 0.368 |
| | `m_dart_hitCrit_sing_hit1`-`9` | 0.218 to 0.368 |
| | `m_dart_miss_sing_hit1`-`9` | 0.061 to 0.086 |
| `SMG_1A.fsb` (reference, § 4) | `m_smg_1a_atk_sing1`-`5` | 0.655 to 0.769 |
| | `ml_smg_1a_atk_sustain` | 0.802 |

## 3. Exclusions (step 2)

| # | Source | What it is | Why it is excluded | Label |
|---|---|---|---|---|
| X1 | `weapTau\heav\gatGun`, `heavy_m60`, `heavy_m2bro`, `heavy_mk48m0` (Editor tree only) | firing, sustain, end and handling sounds of heavy weapons. `gatGun` has an `impacts` category but no impact event or wave | not impact sounds; a different weapon | ORIGINAL CLIENT VERIFIED (file content) |
| X2 | `weapTau\exp\gl_1a`-`5a` (`atk/impact`) | grenade-launcher impact | explosion | ORIGINAL CLIENT VERIFIED (names) |
| X3 | `weapTau\exp\exp_m67`, `exp_c4`, `exp_mine` (`hit` event; `exp_m67/atk/hit` is a seed `sfx1` value, NM-C09b) | grenade, charge, mine | explosion | ORIGINAL CLIENT VERIFIED (names) |
| X4 | `weapMisc\melee_gen` (`1h`, `2h`, `punch`, `sm` hit), `weapTau\melee\humanblade_*`, `ashrakblade_*` | melee impacts | melee | ORIGINAL CLIENT VERIFIED (names) |
| X5 | `weapJaf\staff\staff_*`, `weapJaf\zat\zat_*`, `weapJaf\cannon\cannon_plasma_*`, `weapGoa\ribbon\ribbon_*`, `weapAsg\attack\drone_attack_*` (`hit`, `hitCrit`, `hitGlance` events) | energy-weapon impacts of other factions | unrelated weapons | ORIGINAL CLIENT VERIFIED (names) |
| X6 | `weapTau\{ar,lmg,pistol,rifle,shotgun,smg,turret,flame}` (96 projects) | Tau'ri firearm projects | no `hit`, `impact`, `rico`, `miss` or `zip` event or wave in any of them (string dump, QA) | ORIGINAL CLIENT VERIFIED (absence by string dump) |
| X7 | `genprp\prp_gen`, `ui\prp_gen` (`fence_hit*`, `Efence_hit*`) | prop sounds of fences | not a weapon impact on a target | ORIGINAL CLIENT VERIFIED (names) |
| X8 | `alertDart` (C5) | dart-gun impact | a different weapon. It stays on the list only because the KD routes it through `sbr`. The owner may strike it under D-NM49b | open, for the owner |
| X9 | `beta\ambOD_beta` (`staff_Distwhiz`), `genamb\ambOD_fx` (crickets), `mob_scav`, `mob_caDroneFlyer`, `animSFX_avatar` (vocals, row M2), `abil_hum` (`stickyhit`) | ambience, creatures, vocals, an ability | not bullet impacts. They matched the name filter by accident or belong to another function | ORIGINAL CLIENT VERIFIED (names) |
| X10 | `alertXBR/*/miss`, `missTest`, `brass/*` | whizz past, near miss, shell-casing drop | not an impact. Misses serve only as comparison references in § 4 | ORIGINAL CLIENT VERIFIED (names) |

## 4. Listening sheet (step 3)

**How to listen.** Extract the waves from copies of the banks listed in § 2.2, using any FSB4 extractor, outside the repository. Never commit the extracted audio. Play each candidate wave, then the references in the same session, at the same volume.

**References:**

- **R1** is the SMG shot: `smg_1a/atk/sing`, waves `m_smg_1a_atk_sing1`-`5` in `SMG_1A.fsb`.
- **R2** is the SMG burst: `smg_1a/atk/burstASR` in the same bank. Which of `m_smg_1a_atk_sing1`-`5` and `ml_smg_1a_atk_sustain` the event plays is UNRESOLVED (no FEV1 parse); play all six.
- **R3** is the large-bore bullet hit: `lbr_hit_sing_wood1`-`8`.
- **R4** is a bullet miss or whizz: `sbr_miss_sing1`-`9`.

Fill in the blank columns. Leave a cell blank if you are unsure, rather than guessing.

| Candidate | Waves to play | Compare against | Bullet on a body? (Y/N/?) | Bullet on wood or a prop? (Y/N/?) | Fits after R1/R2 (1-5) | Distinct from R3? (Y/N) | Notes | Listener, date |
|---|---|---|---|---|---|---|---|---|
| C1 `alertXBR/sbr/sing/hit` | `sbr_hit_sing_wood1`-`8` | R1, R3, R4 | | | | | | |
| C2 `alertXBR/sbr/burst/hit` | `sbr_hit_sing_wood1`-`8` (played in quick succession, as a burst) | R2, R3 | | | | | | |
| C3a `sbr/*/hitCrit` | as C1 | C1 | | | | | | |
| C3b `sbr/*/hitGlance` ricochet layer | `xbr_rico1`-`14` | C1, R4 | | | | | | |
| C4 `alertXBR/lbr/*/hit` | `lbr_hit_sing_wood1`-`8` | R1, C1 | | | | | | |
| C5 `alertDart/sbr/hit` | `m_dart_hit_sing_hit1`-`9` | R1, C1 | | | | | | |
| C5b `alertDart/sbr/hitCrit` | `m_dart_hitCrit_sing_hit1`-`9` | C5 | | | | | | |

Listening can confirm or reject only the acoustic fit. Whether the client already plays C1 or C2 for the guards is a separate question (Open questions, Q1).

## 5. AD5-3: options for the owner (not decided)

| Option | What it means | Evidence | Open point |
|---|---|---|---|
| A | Accept the original route: the guard's hits use `HM-Hit_SBR_*` and `alertXBR/sbr/*`, as the client data is wired | KD strings ORIGINAL CLIENT VERIFIED; guard link STRONGLY INFERRED | Q1: does the client already play it? If yes, row M1 may need no reconstruction |
| B | Pick C1 or C2 explicitly as the reconstruction of the SMG impact, labelled RECONSTRUCTED under D-NM49b | as A, plus the listening result | needed only if Q1 shows the sound is not played |
| C | Pick C4, the large-bore hit | waves on file; no guard route | heavier ammo class; acoustic fit UNRESOLVED |
| D | Pick C5, the dart hit | waves on file; a different weapon | may break D-NM49b ("no unrelated weapon") |
| E | None fits; M1 stays absent | listening rejects every candidate | none |

## Open questions

- **Q1.** When a guard's Burst 559 or Sing 584 hits, does the original client play `alertXBR/sbr/*/hit` today? Evidence that would settle it: a lab run with FMOD logging, or a breakpoint on the play path while the guard shoots. Neither is part of this packet. Lab use needs the user's yes.
- **Q2.** Which sound definitions does each `alertXBR` event layer really play? A full FEV1 parse of the event layers would settle it.
- **Q3.** Are the sbr and lbr wood waves the same recordings? Listening would settle it, or a waveform comparison after extraction.
- **Q4.** FMOD case sensitivity (KD `hitcrit` against bank `hitCrit`) is still open from NM-C09. It does not affect C1 or C2, whose KD strings use the bank's case.
