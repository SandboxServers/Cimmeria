# AD5-3 listening sheet: impact candidates C1 and C2 (NM-H12)

> Type: reference (listening sheet). Packet NM-H12, wave A6-2. Base: `b3d711a56`. Input: [re/smg-impact-candidates.md](../re/smg-impact-candidates.md) (NM-H09, called "H09" below). It feeds owner question AD5-3 in [owner-decisions.md](../owner-decisions.md) under rule D-NM49b. This sheet recommends nothing and selects nothing. The listening is the owner's or Lomiada's, offline, from their own client copy. No audio, bank or excerpt is in git. Not tested in the game.

Paths are relative to `docs/analysis/npc-combat-master/` unless they start with `docs/` or `db/`. Client paths are relative to the QA tree `Stargate Worlds-QA\Working\SGWGame\`. Export numbers count from 1. FSB sample indices count from 0.

## 1. What was read for this sheet

All reads were offline and read-only, from the local QA client copy. Nothing was written to a client tree.

| Source (QA tree) | Size, SHA-256 (first 16 hex) | What was read |
|---|---|---|
| `Content\audio\weapTau\alertXBR\alertSing.fsb` | 902 912 bytes, `1343e9ef32bbc95b` | FSB4 header: 34 samples, their order (index), name, length, rate, channels, stored size |
| `Content\audio\weapTau\alertXBR\alertXBR.fev` | 17 296 bytes, `e9f6cc6095dcffd0` | printable strings: sound definitions and their wave lists |
| `Content\audio\weapTau\smg\SMG_1A.fsb` | 376 224 bytes, `a954445caefdc940` | FSB4 header, for references R1 and R2 |
| `CookedPC\Packages\Character\WP-Human.upk` | not hashed | every `BodyComponent` export, scanned for the import indices of the four `HM-Hit*_SBR_*` KD entries (`tools/upk_parser.py` `PackageReader`) |
| `db/resources/Entities/Seed/entity_templates.sql` at `b3d711a56` | n/a | which templates carry which `WP-Human` component |

A listener can compare the size and hash prefix against their own copy before listening.

## 2. Fields for C1 and C2

| Field | C1 | C2 | Label |
|---|---|---|---|
| FEV event path | `alertXBR/sbr/sing/hit` | `alertXBR/sbr/burst/hit` | ORIGINAL CLIENT VERIFIED (KD strings, H09 § 1) |
| FEV project | `Content\audio\weapTau\alertXBR\alertXBR.fev` (`GameplayEngine.ini` line 233) | same | ORIGINAL CLIENT VERIFIED (H09) |
| FSB bank | `alertSing.fsb` (same folder) | same | ORIGINAL CLIENT VERIFIED (wave entries tagged `[alertSing]`, H09 § 2.2) |
| Sound definition | `/sbr_hit_sing_wood` (definition 6 of 0..10); tentatively also `/sbr_zip_sing` (9) | `/sbr_hit_burst_wood` (definition 5, same order); tentatively also `/sbr_miss_burst` (7) | definitions exist: ORIGINAL CLIENT VERIFIED; which one each event plays: UNRESOLVED (H09 Q2, no FEV1 parse) |
| Waves in the definition | `small_bore_rounds/sbr_hit_sing_wood1`..`8` (FEV offset `0x3275`) | the same eight waves (FEV offset `0x2ffd`) | ORIGINAL CLIENT VERIFIED (string dump) |
| Sample names and indices | § 2.1 | § 2.1 (same samples) | ORIGINAL CLIENT VERIFIED (FSB4 header) |
| Duration | 0.214 s to 0.629 s per wave (§ 2.1) | same per wave; the length of a burst is UNRESOLVED (§ 3) | ORIGINAL CLIENT VERIFIED (per wave) |
| Single or burst | single: one hit pulse per Sing result | burst route: one `HitBurst` pulse per Burst result; whether the event retriggers inside one burst is UNRESOLVED | § 3 |
| KD entry | `KD_WP-Human` export 291 `HM-Hit_SBR_Sing`, key `Hit`, SequenceEvent 7, `WFX-bullethit` | export 290 `HM-Hit_SBR_burstASR`, key `HitBurst`, SequenceEvent 7, `WFX-bulletburst` | ORIGINAL CLIENT VERIFIED (H09 § 1; [hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md) § 2, 0-based there) |
| Weapons and routes | § 4 | § 4 | § 4 |
| Offline playback | § 5 | § 5 | § 5 |

**C1 and C2 draw on the same eight recordings.** Both definitions list `sbr_hit_sing_wood1`..`8`, and the bank holds each wave once. Offline, the two candidates sound the same. What can differ in the game is the definition's playback settings (volume, pitch, randomisation, retrigger), which were not decoded: UNRESOLVED. So the listening judges the eight waves once, and the choice between C1 and C2 follows the weapon and the route in § 4, not the event name.

### 2.1 Samples in `alertSing.fsb`

All are mono. Stored size is about 2.00 bytes per sample, which suggests 16-bit PCM (STRONGLY INFERRED; the mode flag `0x100130` was not decoded). The vgmstream subsong number is the index plus 1 (NOT TESTED).

| Wave (C1 and C2) | Index | Subsong | Rate (Hz) | Samples | Duration (s) |
|---|---|---|---|---|---|
| `sbr_hit_sing_wood1` | 18 | 19 | 44100 | 21454 | 0.486 |
| `sbr_hit_sing_wood2` | 28 | 29 | 44100 | 24951 | 0.566 |
| `sbr_hit_sing_wood3` | 2 | 3 | 44100 | 21118 | 0.479 |
| `sbr_hit_sing_wood4` | 11 | 12 | 44100 | 15193 | 0.345 |
| `sbr_hit_sing_wood5` | 17 | 18 | 44100 | 9416 | 0.214 |
| `sbr_hit_sing_wood6` | 27 | 28 | 44100 | 27754 | 0.629 |
| `sbr_hit_sing_wood7` | 1 | 2 | 44100 | 20698 | 0.469 |
| `sbr_hit_sing_wood8` | 9 | 10 | 44100 | 11760 | 0.267 |

### 2.2 References (from H09 § 4, with indices)

| Ref | What | Bank | Indices (wave) |
|---|---|---|---|
| R1 | SMG shot `smg_1a/atk/sing` | `weapTau\smg\SMG_1A.fsb` | 0 (`m_smg_1a_atk_sing1`), 4 (`sing2`), 5 (`sing3`), 1 (`sing4`), 3 (`sing5`) |
| R2 | SMG burst `smg_1a/atk/burstASR` (which waves: UNRESOLVED, play all six) | same | R1's five, plus 2 (`ml_smg_1a_atk_sustain`, 0.802 s) |
| R3 | large-bore hit `lbr_hit_sing_wood1`..`8` | `alertSing.fsb` | 33, 23, 16, 8, 0, 20, 10, 5 (wood1..wood8) |
| R4 | small-bore miss `sbr_miss_sing1`..`9` | `alertSing.fsb` | 29, 22, 14, 6, 31, 24, 15, 7, 32 (sing1..sing9) |

**R3 against C1/C2.** The sbr and lbr hit waves are not byte-identical, even where length and rate match (`wood1`: 21454 samples at 44100 Hz in both; the stored data differs). Whether they are the same recording processed differently is UNRESOLVED (H09 Q3) and is the listener's call.

## 3. Single or burst

- **C1, single.** `KIS-SA_Sing_Target` (event set 262) reads key `Hit` from the Source's `Weapon` slot KD. One hit pulse (events 2002..2006) per damage result (hit-reaction-pipeline.md § 2). ORIGINAL CLIENT VERIFIED (keys), STRONGLY INFERRED (the slot).
- **C2, burst route.** `KIS-SA_Burst_Target` (set 289) reads key `HitBurst`. Its `burstLength` default is `0.4` (hit-reaction-pipeline.md § 2). The SMG fire entry `HM-BurstASR_SMG_1A` carries `0.067`, about 15 rounds a second if it is the repeat interval (STRONGLY INFERRED meaning). Whether the hit sound plays once per pulse, or repeats across `burstLength`, was not traced: UNRESOLVED.
- **Listening protocol for C2 (PROPOSAL).** Play each wave once, then as a train of six starts 0.067 s apart (about 0.4 s), in the same session. The train is a listening aid only; it is not evidence of what the client does.

## 4. Weapons and routes that reach each candidate

**Weapons (STRONGLY INFERRED).** In `WP-Human.upk`, the int32 import index of each `HM-Hit*_SBR_*` entry was searched for in each `BodyComponent` export's serial data. This is a raw byte match, not a parsed `KismetData` array. The matches fall on whole weapon families and agree with the 85-entry `WP_SMG_1A` list in [reference-npc-presentation.md](../../../reverse-engineering/findings/reference-npc-presentation.md). Three `Texture2D` matches were discarded as chance bytes.

| Component family (variants) | `HM-Hit_SBR_Sing` (C1) | `HM-Hit_SBR_burstASR` (C2) | Seed templates at `b3d711a56` |
|---|---|---|---|
| `WP_SMG_*` (20: 1A..5D) | yes | yes | `WP_SMG_1A` on template 24 NID Guard and others (33 references in `entity_templates.sql`) |
| `WP_AR_*` (20) | yes | yes | none |
| `WP_Pistol_*` (10) | yes | no | `WP_Pistol_1A` on template 15 Cellblock Guard and 219 Storage Lo'taur |
| `Dp_Standard`, `Dp_Offensive`, `Dp_Defensive` 100..400 (12 deployables) | yes | yes | `Dp_Standard100` on template 400 Deployable: Microwave Emitter |
| `WP_Rifle`, `WP_LMG`, `WP_HMG`, `WP_Shotgun`, `WP_Dartgun`, `WP_GL`, `WP_Flamethrower`, `WP_HumanBlade`, `WP_HandToHand`, grenades, `EM-*` | no match | no match | n/a |

**Routes.**

| Candidate | Template script | Key | NID guard ability (template 24) | Label |
|---|---|---|---|---|
| C1 | `KIS-SA_Sing_Target`, event set 262 | `Hit` (NVP `hitDamage`) | 584 | KD and keys ORIGINAL CLIENT VERIFIED; guard link STRONGLY INFERRED (hit-reaction-pipeline.md § 2) |
| C2 | `KIS-SA_Burst_Target`, event set 289 | `HitBurst` | 559 | as C1 |

- **Which entry a shot reaches.** A shot may reach the SBR entry or an ammo-variant entry (`ARPC`, `HLPT` route to the same `alertXBR/sbr/*` paths; `EMP`, `EXP`, `INCD`, `LBR` route to `alertXBR/lbr/*`). Which one: UNRESOLVED (reference-npc-presentation.md, SMG section).
- **Local-player skip.** Both target scripts skip their source-KD animation branch when the target is the local player (`Burst_Target` 2338, `Sing_Target` 2368; ORIGINAL CLIENT VERIFIED wiring). Whether the hit sound sits behind the same compare was not traced: UNRESOLVED. In game, a listener may hear nothing when the guard shoots them; a guard shooting another entity is the safer case.
- **Whether the client already plays C1 or C2** for the guards is H09 Q1, still UNRESOLVED. Listening answers only the acoustic fit.

**Reconciliation note.** H09 says the NID guards are "templates 15 and 24, `WP-Human.WP_SMG_1A`". At `b3d711a56`, template 15 is the Cellblock Guard and carries `WP-Human.WP_Pistol_1A`, which lists the Sing entry only. On this evidence template 15 reaches C1 and not C2. Which abilities template 15 uses was not checked here. H09 was not edited (out of scope); flagged in the packet report.

## 5. How to play each sample offline

- **No tool in the repository.** `tools/` and `crates/` hold no FSB reader or player (searched for `FSB4`, `.fsb`, `vgmstream`, `fsbext`; the only FMOD code is the telemetry seam below). No `vgmstream-cli`, `fsbext` or `ffplay` was on the PATH of the machine that prepared this sheet.
- **Third-party option (NOT TESTED).** vgmstream reads FSB4 banks: the command-line build or the foobar2000 or Winamp plugin. With the command line, copy the bank to a scratch folder outside the repository and outside the client tree, then run `vgmstream-cli -s <subsong> -o <scratch>\c1_wood<N>.wav <scratch>\alertSing.fsb`, with the subsong from § 2.1. `fsbext` (Luigi Auriemma) can extract every sample from a copy instead. Neither tool is bundled, vetted or required by this repository.
- **Rules.** Never write into the client tree. Never commit an extracted wave, bank or recording. Delete the scratch copies when done.
- **If no tool can be used: listen in game.** That becomes a proposed lab row, not run here:
  - **PROPOSAL, lab row H12-L1.** A NID guard (template 24) fires Sing 584 and Burst 559 at an entity other than the local player. Read `client.audio.event` rows (`action` = `start`) from the telemetry seam in `crates/client-telemetry/src/hooks/seams/fmod.rs` for event names under `alertXBR`. The seam's name format has not been seen live. The row needs the owner's yes per run (OD-9) and a lease. It would also settle H09 Q1.

## 6. Score table (for the listener; leave a cell blank if unsure)

Listener: ______  Date: ______  Client copy (hash prefix of `alertSing.fsb`): ______

| Candidate | Weapon | Matches (yes / no / unsure) | Notes |
|---|---|---|---|
| C1 `alertXBR/sbr/sing/hit` | `WP_SMG_1A`, single shot (584) | | |
| C1 `alertXBR/sbr/sing/hit` | `WP_Pistol_1A` (templates 15, 219) | | |
| C1 `alertXBR/sbr/sing/hit` | `WP_AR_*`, single shot | | |
| C1 `alertXBR/sbr/sing/hit` | `Dp_*` deployables | | |
| C2 `alertXBR/sbr/burst/hit` | `WP_SMG_1A`, burst (559) | | |
| C2 `alertXBR/sbr/burst/hit` | `WP_AR_*`, burst | | |
| C2 `alertXBR/sbr/burst/hit` | `Dp_*` deployables | | |

Per-wave notes (optional; same blank rule):

| Wave | Bullet on a body? (Y/N/?) | Distinct from R3? (Y/N/?) | Notes |
|---|---|---|---|
| `sbr_hit_sing_wood1` | | | |
| `sbr_hit_sing_wood2` | | | |
| `sbr_hit_sing_wood3` | | | |
| `sbr_hit_sing_wood4` | | | |
| `sbr_hit_sing_wood5` | | | |
| `sbr_hit_sing_wood6` | | | |
| `sbr_hit_sing_wood7` | | | |
| `sbr_hit_sing_wood8` | | | |

## 7. Acceptance and open items

- **H12-1.** Every § 2 field has a value with a label, or is UNRESOLVED with the search named. C15 class for the C1/C2 waves: `confirmed original asset` (QA tree; H09 found the `alertXBR` files byte-identical in the Editor tree). C15 class for the event-to-definition mapping and the burst retrigger: `unresolved`.
- **H12-2.** Both tables in § 6 are blank.
- **Open.** H09 Q1 (does the client play it today: lab row H12-L1); H09 Q2 (FEV1 event layers); H09 Q3 (sbr against lbr recordings); the local-player skip for sound; which abilities template 15 uses.