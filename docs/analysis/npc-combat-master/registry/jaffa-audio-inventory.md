# Jaffa audio inventory (NM-J18)

Research packet NM-J18 (Addendum 8, wave J1b). This note lists the sound the original client ships for Jaffa: the weapon banks, the body and stance events, the footsteps, and the missing voice. It feeds D-NM108 ([addendum-8-gate.md](../addendum-8-gate.md)) and row F24 of [jaffa-master-registry.md](jaffa-master-registry.md).

It builds on [re/sound-inventory.md](../re/sound-inventory.md) (NM-C09) and only adds what that note lacks. Names, event paths, counts and hashes only; no audio, wave data or string dumps are in git.

Method: every client file was copied to a scratch folder outside the repo and parsed there. FEV1 project files were read for their strings (`project/group/event` names, sound definitions, wave names). FSB4 bank headers were read for sample counts. Cooked packages were read with `tools/upk_parser.py`. No x64dbg, no live client, nothing written to the client tree.

## Sources and hashes

Paths are relative to the client root (`Working`). The hash is SHA-256 of the copied file, which matches the original byte for byte.

| File | Bytes | SHA-256 |
|---|---|---|
| `Engine\Config\GameplayEngine.ini` | 14233 | `D3A69C03D3D073C0CB6C5ACF822F7797FF00BB65D6885A05501C4E5D98498145` |
| `SGWGame\Content\audio\weapJaf\**` (75 `.fev` + 150 `.fsb`, see note) | - | set digest `191706F5D0BCB7ADA8D43383CDF62E06AB11F1E58A236780B593285452BFCF89` |
| `SGWGame\Content\audio\avatars\animSFX_avatar.fev` | 42350 | `694B3626AEDEB5C674EE54E77294734E922AFD1CD4171C91F89484978D82A9D0` |
| `SGWGame\Content\audio\avatars\animSFX_avatar_cmmn.fsb` | 3398688 | `3C4E8FCA3951F0CA1921D271CB79F11044F770D64FC57E07EEDE3CD40765E93A` |
| `SGWGame\Content\audio\avatars\animSFX_avatar_hm1.fsb` | 1324512 | `54ECE85EF2AE20F32716C3174ECB858825C28DD154712E94C79418290F3ED9E3` |
| `SGWGame\Content\audio\avatars\animSFX_avatar_hm2.fsb` | 735968 | `7E2C50FC3E5846799F28283C609B87F99EB6639AA5BBC58E7A2AFBB5211387C3` |
| `SGWGame\Content\audio\avatars\animSFX_avatar_hm3.fsb` | 551392 | `EA823CDC3323543F47EBEFCD16385E2489D478278E9F1593EE88DFB6BC7ED590` |
| `SGWGame\Content\audio\footsteps\foot_w1.fev` | 10782 | `BD5A4A972A0A66CE0B089103FFC2F7D855BE638285A92C81AC48FB1A74731B9F` |
| `SGWGame\Content\audio\footsteps\foot_w1.fsb` | 2371136 | `4274CD52CFCC35D95500A47F0AAFEE3AAB3C8FC0F777E65FC2DEF3F2FDDDA1FC` |
| `SGWGame\Content\audio\footsteps\foot_w2.fev` | 15266 | `A6C8D64DBFAE9AF03FCC95A1DF875D00F1E4C658B03E2BDFCD0A33AD04A81043` |
| `SGWGame\Content\audio\footsteps\foot_w2.fsb` | 3162688 | `A4F2717109329DE2949028C5FBF94429001EB165B53E907A724C15B868DF29C2` |
| `SGWGame\Content\audio\weapMisc\melee_gen.fev` | 11180 | `DF16C89FC924827A3C8B08E5E483BF19888B2D570EDE917B84E8568FB0915CF5` |
| `SGWGame\Content\audio\weapMisc\melee_gen.fsb` | 977728 | `9D5E32AC4EF2255BB595C33BF66938F98C4499ECAB7C50ECF5A77147FC39C6EA` |
| `SGWGame\Content\audio\ui\activateMG.fev` (false-positive check) | 11550 | `9DD82A5C68078CF806B35E077BE0FD6F6558E1F2B23548AB999F9B8D1A29EC90` |
| `SGWGame\CookedPC\Packages\Character\KD_WP-Jaffa.upk` | 254078 | `3CF58B12160CFA8321B7437C5E0CA70591ECA6A61655C668DA39D3F715700ECC` |
| `SGWGame\CookedPC\Packages\Character\WP-Jaffa.upk` | 6877741 | `22123B123D762304E918A160F85B2CF1369AFC5AB57806DC91161E1B042BDC2F` |
| `SGWGame\CookedPC\Packages\Character\JM_Animation.upk` | 14278016 | `07BD23774A47F00AFD1F5BFEC31301C63D522A2097AEE2544A40F67938B55F49` |
| `SGWGame\CookedPC\Packages\Character\JF_Animation.upk` | 13617769 | `4F8BF58715A2CA29413A62D8AA2A9F792E626B04CABBD006297FE5AD5600C6FC` |
| `SGWGame\CookedPC\Packages\Character\BS_JaffaMale.upk` | 1988974 | `9E08B3942743341379A00584187C1682A4C3CF091DF16FC1FB821C4DD602D9A3` |
| `SGWGame\CookedPC\Packages\Character\BS_JaffaFemale.upk` | 1284866 | `E10683A96130244DC16FE679FC2FB4BF0CADBE1A70CB5C4E5A3DB3C44507EA76` |
| `SGWGame\CookedPC\Packages\Character\NPC_Jaffa.upk` | 323289 | `17B9135AE7B94BD361A5F0A7AC8856E5FB8511C2871E66F83DA80FEC759C4552` |
| `SGWGame\CookedPC\Packages\Character\ACC_JaffaMale.upk` | 82175 | `519EE5B6E7F8E4CE6BF97FA1D3D4C1E5073B93B0AF8E871FBFF33F841F058941` |
| `SGWGame\CookedPC\Packages\Character\ACC_JaffaFemale.upk` | 9854 | `9441BE4A4D96824DA2D28BE84B1704E66DBD8C11990CA2362BD35FAD61677290` |
| `SGWGame\CookedPC\Packages\Character\KD_VOX-Human.upk` | 12753 | `B5E714762D254A994DDEB387B319E74D9E8E632D5440FC698D5318050B6B5863` |
| `SGWGame\CookedPC\Packages\KIS-abilities_jaffa.upk` | 151174 | `AF8431DDF88723AC4251D55AD8344F82D3E774B3519594B2B6B43A7E7B012866` |
| `SGWGame\CookedPC\Packages\KIS-abilities_human.upk` | 5788178 | `EEA0AD485F0B7D3D5734B78B6E02CC303416DB1A95323785EC0F8EBA543C7971` |
| `SGWGame\CookedPC\Packages\Character\SGWAnimTrees.upk` | 1384145 | `871F710C1B48897DE53B19CF075032764EA7D657BA44614FD7BE0122DA4C68FD` |

Note on the weapJaf row: the 225 files were listed one by one, with size and hash, in the NM-J18 coder report (not committed). The set digest is SHA-256 over the sorted lines `<rel path> <bytes> <SHA-256>` joined by `\n`. The voice search (below) also read every other `.fev` in the audio tree; those files are not Jaffa evidence and are not listed. Reproduce: ``$root = '<client root>\Working'; $l = Get-ChildItem "$root\SGWGame\Content\audio\weapJaf" -Recurse -File | ForEach-Object { '{0} {1} {2}' -f $_.FullName.Substring($root.Length + 1), $_.Length, (Get-FileHash $_.FullName -Algorithm SHA256).Hash } | Sort-Object``; then SHA-256 (UTF-8, no BOM) of ``($l -join "`n")``. The sort is Sort-Object's default (culture-sensitive); an ordinal sort gives a different digest.

## 1. Weapon banks (§ 19 "70 FEV, 140 FSB4")

ORIGINAL CLIENT VERIFIED (FSB4 headers, FEV strings, `GameplayEngine.ini` `[FMODAudio.Projects]`).

| Folder | Projects (`.fev`) | Banks (`.fsb`) | Samples | Main banks | `_misc` banks | ini lines |
|---|---|---|---|---|---|---|
| `weapJaf\staff` | 35 | 70 | 490 | 280 | 210 | 161-195 |
| `weapJaf\zat` | 35 | 70 | 455 | 280 | 175 | 196-230 |
| `weapJaf\cannon` | 5 | 10 | 65 | 40 | 25 | 156-160 |

- Staff and Zat together are the 70 FEV and 140 FSB4 of Addendum 8 § 19. Cannon is a further 5 + 10.
- Each staff and Zat project is `<weapon>_<element>_<tier>`, for the elements elec, fire, ice, melee, plasma, radiation and sonic, at tiers 1a to 5a. Cannon is `cannon_plasma_1a` to `5a` only.
- Every project has two banks: `<project>` (8 samples: 3 sing, 2 hit-hard, 3 hit-soft) and `<project>_misc` (staff 6, Zat 5, cannon 5).
- Each `_misc` bank holds 3 miss waves plus the hand waves: `open` and `shut` (all three weapons), and on the staff the `chargeASR` sustain.

### Event layout

ORIGINAL CLIENT VERIFIED (FEV event and sound-definition names).

| Group | Staff events | Zat events | Cannon events | Sound definitions behind them |
|---|---|---|---|---|
| `atk` | `sing`, `hit`, `hitCrit`, `hitGlance`, `miss` | same | same | `/sing` (3 waves), `/hithard` (2), `/hitsoft` (3), `/miss` (3) |
| `hand` | `arm`, `away`, `chargeASR` | `arm`, `away` | `arm`, `away` | `/open`, `/shut`, `/chargeASR` (staff only) |

- `hit`, `hitCrit` and `hitGlance` all draw from the same `/hithard` and `/hitsoft` definitions. The FEV holds no separate crit or glance wave.
- Correction to [docs/client/audio-voice-inventory.md](../../../client/audio-voice-inventory.md): it says each weapon `.fev` has `sing`, `empty`, `reload` and `sustain`. That is not true of `weapJaf`. The Jaffa projects have the events above and no `empty`, `reload` or `sustain`.
- Cross-race borrow, ORIGINAL CLIENT VERIFIED: every staff `/chargeASR` definition names `../../weapons_goauld/ribbons/ml_ribbon_<element>_<tier>_atk_sustain.wav`. The Jaffa staff charge is the Goa'uld ribbon sustain wave, bundled into the Jaffa `_misc` bank.
- Authoring defect, ORIGINAL CLIENT VERIFIED: `staff_fire_2a.fev` names the banks `staff_fire_3a` and `staff_fire_3a_misc`, while its sound definitions name the 2a waves. Which bank FMOD actually loads for that project is UNRESOLVED.

## 2. Weapon KismetData: which event each attack uses

ORIGINAL CLIENT VERIFIED (`KD_WP-Jaffa.upk`: 510 FMOD path strings, one on each of 510 of the 597 ComponentKismetData exports). Each KD export binds one trigger to one event. `<W>` stands for one `Staff_<Element>_<Tier>`, `Zat_<Element>_<Tier>` or `Cannon_Plasma_<Tier>` suffix. Export numbers in this note are 0-based parser indexes; NM-J15 and NM-J13 count from 1 (add 1 to compare).

| KD export family | Event | Count | Export range | Resolves in client audio? |
|---|---|---|---|---|
| `JF-Sing_<W>` | `<w>/atk/sing` | 75 | 437-441, 444-513 | yes |
| `JF-Hit_<W>` | `<w>/atk/hit` | 75 | 46-50, 53-122 | yes |
| `JF-HitCrit_<W>`, `JF-HitCrit2x_<W>` | `<w>/atk/hitCrit` | 150 | 125-129, 132-201, 202-206, 209-278 | yes |
| `JF-HitGlance_<W>` | `<w>/atk/hitGlance` | 75 | 280-284, 287-356 | yes |
| `JF-Miss_<W>` | `<w>/atk/miss` | 75 | 358-362, 365-434 | yes |
| `JF-ChargeStart_Staff_<E>_<T>` | `staff_<e>_<t>/hand/chargeASR` | 35 | 7-41 | yes |
| `JF-ChargeStart_Cannon_Plasma_<T>` | `cannon_plasma_<t>/hand/chargeASR` | 5 | 2-6 | **no**: cannon projects have no `chargeASR` event |
| Defaults `JF-ChargeStart`, `JF-Hit`, `JF-HitCrit`, `JF-HitCrit2x`, `JF-HitGlance`, `JF-Miss`, `JF-Sing` | `staff_plasma_1a/...` | 7 | 1, 45, 123, 124, 279, 357, 436 | yes |
| `JF-Sing_MEL1H`, `JF-Sing_MELSM` | `melee_gen/h2h/miss` | 2 | 442, 443 | yes |
| `JF-Hit_MEL1H_Sing`, `JF-Hit_MELSM_Sing` | `melee_gen/1h/hit`, `melee_gen/sm/hit` | 2 | 51, 52 | yes |
| `JF-HitCrit*_MEL*`, `JF-HitGlance_MEL*` | `melee_gen/{1h,sm}/{hitcrit,hitglance}` | 6 | 130, 131, 207, 208, 285, 286 | case only: the FEV spells `hitCrit`, `hitGlance` (U2 of NM-C09) |
| `Anm_JF-Staff_Melee_Info`, `JF-Staff_Melee_01`, `_02` | `melee_punch/atk/hit`, `melee_punch/atk/miss` | 3 | 0, 514, 515 | **no**: no `melee_punch` project (M4 of NM-C09) |

Per-tier quirks, ORIGINAL CLIENT VERIFIED: the plasma staff ChargeStart exports for tiers 2A to 5A ([28]-[31]) all point to `staff_plasma_1a/hand/chargeASR`. So every plasma staff plays the tier-1 charge, including template 34's 4A staff (NM-C09 row 34).

Hand (draw and holster), ORIGINAL CLIENT VERIFIED (`WP-Jaffa.upk`, 29 `AnimNotify_SGWSound`): `staff_<e>_<t>/hand/arm` (14) and `.../hand/away` (13) on the weapon's own animations, plus `staff_serp/hand/arm` [138] and `staff_serp/hand/away` [139]. No project named `staff_serp` exists, so the serpent-staff pair is a dead reference.

`KIS-abilities_jaffa.upk` holds 2 `SeqAct_PlaySound` objects but no FMOD path string. What they play is UNRESOLVED (they may hold an object reference or be empty).

### Per ability (Jaffa templates in this campaign)

| Template / ability | Trigger | Event the client would play | Label |
|---|---|---|---|
| 34 Staff Jaffa, 584 (ranged), 710 | Seq-ranged sing, lead 0.15 | `staff_plasma_4a/atk/sing` via [467] | ORIGINAL CLIENT VERIFIED (NM-C09) |
| 34, charge-up | ChargeStart | `staff_plasma_1a/hand/chargeASR` via [30] (Goa'uld ribbon sustain wave) | ORIGINAL CLIENT VERIFIED |
| 34, on the target | hit sequences 2002-2006 | `staff_plasma_4a/atk/{hit,hitCrit,hitGlance,miss}` via the [76], [155], [232], [310], [388] set | ORIGINAL CLIENT VERIFIED (NM-C09) |
| 34, draw and holster | weapon animation notify | `staff_plasma_4a/hand/arm`, `/away` (if that tier is among the 14 and 13) | STRONGLY INFERRED: the per-tier list was not expanded |
| 82 Bull Jaffa, 733 (unarmed) | Seq-melee | none: `KD_WP-Jaffa` has no Hand2Hand export | ORIGINAL CLIENT VERIFIED absence (NM-C09 M11); which KD the fists item binds is NM-C09 U3 |
| Any Zat-armed Jaffa | sing / hit / miss | `zat_<e>_<t>/atk/...` via [479]-[513] and peers | ORIGINAL CLIENT VERIFIED binding; no seeded Jaffa template carries a Zat or Cannon component today (CURRENT CIMMERIA IMPLEMENTATION, NM-J15 § 6), so the row applies only once D-NM106 assigns one |

## 3. Body, stance and death events (`animSFX_avatar`)

ORIGINAL CLIENT VERIFIED: the Jaffa body animations play human avatar foley. `JM_Animation.upk` holds 270 and `JF_Animation.upk` 275 `AnimNotify_SGWSound` objects. Every one names either `animSFX_avatar/...` or `foot_w2/...`. All are written in lower case; the FEV spells several events in mixed case (`RXtoSR`, `hitKD_A`), which is the open case question U2.

| Group in the notifies | Events reached (JM; JF the same) |
|---|---|
| `gen` | `jumpup`, `jumpdn`, `pdaarm`, `pdaaway`, `pdaidle1`, `pdaidle2` |
| `rx` | `death`, `death2`, `hitkd_a`, `hitkd_b`, `loot_a`, `loot_b`, `grengrab`, `grenthrow`, `rxto1h`, `rxto2h`, `rxtohk`, `rxtosm`, `rxtosr` |
| `sr` | `death`, `death2`, `hitkd_a`, `hitkd_b`, `loot_a`, `loot_b`, `srtorx` |
| `1h`, `2h` | `death`, `death2`, `hitkd_a`, `hitkd_b`, `loot_a`, `loot_b`, `1htorx` / `2htorx` |
| `hk` | `death`, `death2`, `hitkd_a`, `hitkd_b`, `hktorx` |
| `sm` | `hitkd_a`, `hitkd_b`, `loot_a`, `loot_b`, `smtorx` |

No Jaffa animation notify names a `vox/...` event. ORIGINAL CLIENT VERIFIED.

### What the FEV has behind those events

ORIGINAL CLIENT VERIFIED (`animSFX_avatar.fev`, banks `animSFX_avatar_cmmn`, `_hm1`, `_hm2`, `_hm3`):

- **Events.** Every stance group (1H, 2H, HK, RX, SM, SR) defines `death`, `death2`, `hitKD_A`, `hitKD_B`, `loot_A`, `loot_B` and `stunned`. RX adds `RXto1H`, `RXto2H`, `RXtoHK`, `RXtoSM`, `RXtoSR`, `grenLoad`, `grenGrab` and `grenThrow`. HK, SM and SR add `HKtoRX`, `SMtoRX` and `SRtoRX`. The SM group also has `death` in the FEV, but no Jaffa animation calls it.
- **Switch sound definitions.** Only these exist: `1HtoRX`, `2HtoRX`, `MEtoRX`, `RAtoRX`, `RXto1H`, `RXto2H`, `RXtoRA`, `RXtoHK` and `HKtoRX`. There is **no** `RXtoSR`, `SRtoRX`, `RXtoSM` or `SMtoRX` definition.
- **Death sound definition.** Apart from the human vocal sets, the only one is `/events/hxm_death`, whose waves `m_avatar_hxm_stance_death1` to `3` sit in the `cmmn` bank.

So:

- `rx/rxtosr` and `sr/srtorx` exist as events, and the Jaffa body calls both. Which wave they play is UNRESOLVED: the FEV's event-to-definition table was not decoded. The likeliest targets are `RXtoRA` and `RAtoRX` (ranged-weapon switch), STRONGLY INFERRED from the names only.
- `rx/death`, `rx/death2`, `sr/death` and `sr/death2` most likely resolve to `hxm_death`, a body-fall foley, not a voice. STRONGLY INFERRED: it is the only non-vocal death definition, but the mapping table was not decoded.
- Which stance a staff-armed Jaffa sits in (SR or another code) is UNRESOLVED. That `SR` means the staff-ready stance is STRONGLY INFERRED only, from the RX-to-SR pairing on the Jaffa body.

## 4. Footsteps (`foot_w2`)

ORIGINAL CLIENT VERIFIED:

- `foot_w2.fev` has 8 surface groups (`dirt`, `gravel`, `hard`, `metal`, `mud`, `sand`, `snow`, `wood`), each with `Fast` and `Slow` (16 events). Its sound definitions `w2shoe_run_*` and `w2shoe_walk_*` name `../../sound_effects/footsteps/` waves. `foot_w2.fsb` holds 82 samples.
- `foot_w2` and `foot_w1` are registered at `GameplayEngine.ini` lines 83 and 82.
- `JM_Animation` and `JF_Animation` each carry 124 footstep notifies, all `foot_w2/hard/fast` or `foot_w2/hard/slow`. No Jaffa notify names `foot_w1` or a surface other than `hard`.

This verifies the claim in `audio-voice-inventory.md` that weight class 2 is the Jaffa footstep set, which that doc stated without evidence. Whether the engine swaps `hard` for the surface under the foot at run time is UNRESOLVED; the notify only names `hard`.

## 5. No Jaffa voice bank (§ 19)

ORIGINAL CLIENT VERIFIED, by absence:

- No `.fev` or `.fsb` in the audio tree has a project, group, event or bank whose name contains `jaffa`, a `jm`/`jf` voice prefix, or `JM1`/`JF1`. The one `Jf3` hit is binary noise inside `ui\activateMG.fev`.
- `KD_VOX-Human.upk` is the only `KD_VOX*` package. It binds `Death`, `Hit`, `HitCrit`, `HitCrit2x` and `HitGlance` for HM1 to HM4 to `animsfx_avatar/vox/hm<n>_{death,hit,hitC}`, plus four `test/vox/hm<n>_intro` exports for which no `test` project exists.
- `BS_JaffaMale`, `BS_JaffaFemale`, `NPC_Jaffa`, `ACC_JaffaMale` and `ACC_JaffaFemale` hold no FMOD path and no sound or notify class. `BS_JaffaMale` and `BS_JaffaFemale` do carry the names `BodySounds` and `BS_HM_VOXSlot_00`: a human-named voice slot on the Jaffa body. Whether that slot is filled was UNRESOLVED (NM-C09 U4); NM-J62 parsed it: [§ 8.1](#81-does-an-original-shared-voice-exist) shows it holds the 20 human `KD_VOX-Human` voice references, so the "voiceless" reading below is superseded.
- In `animSFX_avatar`, `vox/hm4_*` events exist, but there is no HM4 sound definition and no `_hm4` bank. A body bound to HM4 would be silent even if the slot were filled. ORIGINAL CLIENT VERIFIED.

## 6. What a player hears today

STRONGLY INFERRED from client data only; NOT TESTED LIVE. The server sends abilities and sequences, and the client chooses the sounds. This note did not read Cimmeria server code or capture a session; nothing here was observed in a running client.

- **Staff Jaffa (template 34):** the plasma staff shot (`staff_plasma_4a/atk/sing`), the tier-1 charge (a Goa'uld ribbon wave), and hit, crit, glance or miss impacts on the target.
- **Moving and stance changes:** heavy-armour footsteps on `hard`, the RX-to-SR stance foley if it resolves (above), jumps and loot foley.
- **Knockdown and death:** `hitkd_*` and `death*` stance foley, likely the `hxm_death` body fall.
- **No vocal at all:** no grunt, pain cry or death cry, unless the `BS_HM_VOXSlot_00` slot pulls in a human HM voice. That would be a human voice on a Jaffa body, not a Jaffa voice.
- **Bull Jaffa (82):** no punch sound from `KD_WP-Jaffa` (M11); only the body foley above.

## 7. Input for D-NM108

- The original data defines no Jaffa voice. Any Jaffa combat vocal Cimmeria adds would be RECONSTRUCTED audio identity, which Addendum 8 § 19 forbids ("Do not fabricate a voice").
- The one open path to an *original* assignment is `BS_HM_VOXSlot_00` on the Jaffa body (U4). If that slot names an HM voice, the client already plays it and the server needs to do nothing. If it is empty, voiceless is what the 2009 data specifies.
- Superseded by [§ 8.1](#81-does-an-original-shared-voice-exist) (NM-J62): the VOXSlot parse shows an assignment (the human male voice slot), so the server adds no voice and the client plays whatever that slot gives it (OWNER DECISION D-NM108).

## 8. Sound identity per presentation (NM-J62, D-NM108)

Research packet NM-J62 (Addendum 8, wave J6). It answers the owner's D-NM108 (OWNER DECISION, 2026-12-12: no fabricated Jaffa voices; keep an original shared voice if one exists, otherwise weapon sounds, footsteps, foley, hit and death sounds). It adds one new client read to the sections above and changes the answer to question U4.

### 8.1 Does an original shared voice exist?

Method (NM-J62): `BS_HumanMale.upk`, `BS_JaffaMale.upk` and `BS_JaffaFemale.upk` were copied to a scratch folder outside the repo and parsed with `tools/upk_parser.py` (imports, exports and tagged properties). Nothing was written to the client tree; no x64dbg, no live client, no lab. Client files read (SHA-256 of the copy):

| File | Bytes | SHA-256 |
|---|---|---|
| `SGWGame\CookedPC\Packages\Character\BS_HumanMale.upk` | 3614853 | `E819144BB50FF179899D72602A3F96E83948279FC8608E1BAE9F503CC19F1BF2` |
| `SGWGame\CookedPC\Packages\Character\BS_JaffaMale.upk` | 1988974 | `9E08B3942743341379A00584187C1682A4C3CF091DF16FC1FB821C4DD602D9A3` (matches the hash in the sources table) |
| `SGWGame\CookedPC\Packages\Character\BS_JaffaFemale.upk` | 1284866 | `E10683A96130244DC16FE679FC2FB4BF0CADBE1A70CB5C4E5A3DB3C44507EA76` (matches) |

| Finding | Label |
|---|---|
| Both Jaffa body packages import the `BodyComponent` `BS_HM_VOXSlot_00` from `BS_HumanMale`, and both Jaffa bodies list it in their `DefaultComponents` ([re/jaffa-unarmed-variants.md](../re/jaffa-unarmed-variants.md) § 1). | ORIGINAL CLIENT VERIFIED (parser import tables, this packet; `DefaultComponents` from NM-J14) |
| That slot (`BS_HumanMale` export 56, listing index) is **filled**: its `KismetData` array holds 20 object references, and the matching imports in `BS_HumanMale` are `Death_HM1` to `Death_HM4`, `Hit_HM1` to `Hit_HM4`, `HitCrit_HM1` to `HitCrit_HM4`, `HitCrit2x_HM1` to `HitCrit2x_HM4` and `HitGlance_HM1` to `HitGlance_HM4` (all `ComponentKismetData`). Its meshes, sockets, particles and `BodySounds` lists are empty. | ORIGINAL CLIENT VERIFIED for the 20 names; the pairing of array entry to import follows the sequential reference values (-28 to -47) read from the raw bytes, which this packet did not decode with a struct-aware reader (STRONGLY INFERRED) |
| Those `KD_VOX-Human` exports bind `animsfx_avatar/vox/hm<n>_{death,hit,hitC}` (§ 5). Banks exist for HM1 to HM3 only, so HM4 is silent. | ORIGINAL CLIENT VERIFIED (§ 5) |
| Which of HM1 to HM4 a given Jaffa pawn uses (an `ActorID_HM<n>` imports also exist in `BS_HumanMale`) was not read. | UNRESOLVED |
| That the client actually plays a vocal for a Jaffa pawn, and for which events, was not observed. | UNRESOLVED; NOT TESTED LIVE |

Answer to U4: the slot is not empty. The 2009 data gives Jaffa bodies the **human male voice slot**, the same shared set every human body uses. There is no Jaffa-specific voice (§ 5 stands). So an original shared voice exists in the data, and it is a human one. Per D-NM108 ("keep an original shared voice if one exists") the server fabricates nothing and sends nothing extra: the client chooses it from the body. This replaces the recommendation in § 7 ("keep Jaffa voiceless") and the "no vocal at all" line in § 6: whether a Jaffa grunts depends on a live check, not on missing data.

What was not checked: that `BS_HM_VOXSlot_00` is applied to NPC pawns at run time (the `DefaultComponents` rows are a body definition, and which components an NPC pawn actually loads was not traced); the per-pawn HM selection; whether case mismatches (U2) stop `vox/hm<n>_*` from resolving.

### 8.2 Sounds per presentation

Every row is the client's choice from its own data; "server sent" is never "client played". Labels as in § 2 to § 4. All rows are NOT TESTED LIVE.

| Presentation | Weapon | Footsteps | Foley and stance | Hit (taking damage) | Death |
|---|---|---|---|---|---|
| Staff Jaffa, plasma 4A (34; 189 after NM-J51) | `staff_plasma_4a/atk/{sing,hit,hitCrit,hitGlance,miss}`, charge `staff_plasma_1a/hand/chargeASR` (Goa'uld ribbon wave), draw and holster `hand/arm`, `hand/away` (tier list not expanded) | `foot_w2/hard/{fast,slow}`, ORIGINAL CLIENT VERIFIED | `rx/rxtosr`, `sr/srtorx` (wave UNRESOLVED), jump and loot foley | stance `hitkd_a`, `hitkd_b` knockdown foley; vocal `hm<n>_hit` / `hitC` through the VOX slot if § 8.1 holds | stance `death`, `death2` (likely `hxm_death` body fall, STRONGLY INFERRED); vocal `hm<n>_death` through the VOX slot if § 8.1 holds |
| Unarmed Jaffa, set 390 (82 Bull Jaffa and 92 Hyena Jaffa; also 143 and 144 until NM-J52/J53) | none: no Hand2Hand export in `KD_WP-Jaffa` (M11); the human `WP_HandToHand_1A` default component is the open U3 | same | same | same | same |
| Zat-armed Jaffa | `zat_<e>_<t>/atk/...` | same | same | same | same; applies only once D-NM106 assigns a Zat, since no seeded template has one (§ 2) |
| Cannon-armed Jaffa | `cannon_plasma_<t>/atk/...`; the `chargeASR` binding has no event (§ 2) | same | same | same | same; applies only once D-NM106 assigns a cannon |

No Jaffa-specific voice, grunt or cry exists in any presentation. The sound plan for Cimmeria's Jaffa is therefore: no added voice; the weapon, footstep, foley, hit and death rows above; and, as an original but human voice, whatever the VOX slot gives the client.

### 8.3 List for NM-J71 sound rows (owner UAT items, none graded by an agent)

Each item is a listening check with the answer recorded as heard, not heard or unsure, with the presentation variant and the UTC window. Ten eligible runs per presentation variant apply as for the other J7 rows.

| Row | Presentation | What the tester listens for | Settles |
|---|---|---|---|
| S1 | Staff Jaffa (34) | A plasma shot sound per attack (`sing`), a charge sound before it, a hit or miss sound on the target | § 2 rows for 34 |
| S2 | Staff Jaffa | Footsteps while it walks and runs, heavy step sound, no silence | § 4 |
| S3 | Staff Jaffa | Any grunt, pain cry or death cry when it is hit and when it dies; record yes or no, and whether it sounds like a human voice | § 8.1 (is the VOX slot active; which HM voice) |
| S4 | Staff Jaffa | A foley sound on the stance change into and out of combat | `rx/rxtosr`, `sr/srtorx` waves |
| S5 | Staff Jaffa | A body-fall sound (not a cry) on death | `hxm_death` mapping |
| S6 | Bull Jaffa (82) | Whether a punch sound plays on its unarmed attacks (silent if U3 resolves to no KD; a human Hand2Hand punch sound if it binds KD_WP-Human) | M11, U3 |
| S7 | Any Jaffa | Whether the vocal differs between two Jaffa of the same template (HM selection), and whether any Jaffa is silent (HM4) | § 8.1 selection |
| S8 | Zat or cannon Jaffa | Zat or cannon sound per attack; only after D-NM106 assigns one | § 2 Zat and Cannon rows |

The rows fit the owner's D-NM108 test: any vocal heard is the original human slot, not Cimmeria audio. If S3 hears nothing at all, voiceless in combat is what the client plays, and no server change is wanted. If it hears a human voice, that is the original behaviour and the owner may accept or reject it as a presentation choice; the server still adds nothing.

## Answers

1. **Staff and Zat banks:** ORIGINAL CLIENT VERIFIED. There are 35 staff and 35 Zat projects with 70 banks each: 490 and 455 samples. Events are `atk/{sing,hit,hitCrit,hitGlance,miss}` plus `hand/{arm,away}`, and the staff adds `hand/chargeASR`, which uses Goa'uld ribbon waves. Cannon adds 5 projects, 10 banks and 65 samples.
2. **`rx/rxtosr`:** ORIGINAL CLIENT VERIFIED as an event the Jaffa body calls. Its wave is UNRESOLVED: there is no `RXtoSR` sound definition, and `RXtoRA` is STRONGLY INFERRED.
3. **`sr/death`, `rx/death`:** ORIGINAL CLIENT VERIFIED as events the Jaffa body calls. That they resolve to the `hxm_death` body-fall foley, not a voice, is STRONGLY INFERRED.
4. **`foot_w2`:** ORIGINAL CLIENT VERIFIED as the Jaffa footstep set. It has 8 surfaces x Fast/Slow, and the Jaffa notifies name only `hard`.
5. **Event per ability and transition:** ORIGINAL CLIENT VERIFIED for template 34 (584, 710): sing `staff_plasma_4a`, charge `staff_plasma_1a`, impacts `staff_plasma_4a`. Bull Jaffa 733 has no event (absence). Transitions are in § 3.
6. **Jaffa voice bank:** ORIGINAL CLIENT VERIFIED absent. A player today hears weapon, footstep and body foley and no Jaffa-specific vocal; a human HM vocal may play through BS_HM_VOXSlot_00 (§ 8.1, UNRESOLVED, NOT TESTED LIVE).

## What this does not settle

- U2 (case): whether FMOD finds lower-case event names such as `rx/rxtosr`, `vox/hm1_death` and `melee_gen/1h/hitcrit` against the FEV's mixed-case names. Every Jaffa body notify depends on it. Settled by a logged `getEvent` result.
- U4 (voice slot): settled by NM-J62 for the slot contents (§ 8.1). Still open: which HM voice a Jaffa pawn selects, and whether the slot is applied to NPC pawns.
- Which wave the `RXtoSR`, `SRtoRX` and stance `death` events play. Settled by decoding the FEV event-to-sound-definition table.
- Whether the footstep `hard` surface is swapped at run time for the surface underfoot.
- Which animation sequence each notify sits on (stance names to Jaffa animation names). The sequence names were not parsed.
- What the 2 `SeqAct_PlaySound` in `KIS-abilities_jaffa` play.
- Which bank `staff_fire_2a` loads, given its bank names say 3a.
- Anything about what the Cimmeria server currently sends. No server code or session was examined for this packet.
