# Asset trees: census of the Editor-download tree (NM-C15a)

Part of wave C4 ([work-packets-c4.md](../work-packets-c4.md#nm-c15a-census-of-the-editor-download-asset-tree)). Contract C15 amendment: [work-packets-r3d.md](../work-packets-r3d.md#contract-c15-amendment-asset-trees). Owner answer BD-L2 (2026-12-01): the Editor-download tree counts as original evidence.

Evidence class of this file: ORIGINAL CLIENT VERIFIED (C18 class: Original client asset verified, under BD-L2) for the file names, sizes and hashes below (read by name and size only; no package, audio or map bytes were read or copied). The editor `.ini` FMOD lines are a generated, adapted config, so they are STRONGLY INFERRED as to the original binding, not ORIGINAL CLIENT VERIFIED; the QA `GameplayEngine.ini` stays ORIGINAL CLIENT VERIFIED. Provenance of the Editor-download tree: "community 64-bit editor distribution, source stated per use". Nothing here is live-verified.

Reading rule for this file: every search names the tree it read. Name and ini-line searches only; no package reads. Commands are PowerShell; the three roots are referred to as QA, Launcher and Editor below.

## § 1 Trees

| Tree | Root (read only) | Role | `.upk` | `.umap` | `.fev` | `.fsb` | `.ini` | `.u` | other | total |
|---|---|---|---|---|---|---|---|---|---|---|
| QA | `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame` | the campaign's reference client build (C14) | 412 | 5083 | 281 | 567 | 15 | 8 | 609 | 6975 |
| Launcher | `C:\Users\Steve\source\projects\SGW\Client\game` | the build testers run (its `Working\SGWGame` holds the same `Config\DefaultEngine.ini` hash as QA) | 410 | 3892 | 281 | 567 | 30 | 8 | 924 | 6112 |
| Editor | `C:\Users\Steve\source\projects\SGW\Editor-download\extracted\SGWGame` | community 64-bit editor distribution (BD-L2) | 411 | 5132 | 292 | 638 | 19 | 9 | 698 | 7199 |

`Config\SGWEngine.ini` (SHA256 of the file, from `(Get-FileHash -Algorithm SHA256 '<path>').Hash`):

- Editor: `16CB44ECD0058C00A0758DA1454B2B9CF9FA86FDE98DFF08A6A2735249B44E9D` (34955 bytes).
- QA: **no `Config\SGWEngine.ini`**. The QA tree has only `Config\DefaultEngine.ini` (SHA256 `5E5A9A4C3055733B10CEAF41D937B38B9E91C38302C4BCCB8B600C98B96D0F96`), and `Config\Linux\*`.
- Launcher: **no `Config\SGWEngine.ini`** under its `Working\SGWGame`; `Working\SGWGame\Config\DefaultEngine.ini` has the QA hash. Its FMOD project list is in `Working\Engine\Config\GameplayEngine.ini` (SHA256 `D3A69C03D3D073C0CB6C5ACF822F7797FF00BB65D6885A05501C4E5D98498145`), the same file the QA build reads through `Stargate Worlds-QA\Working\Engine\Config\GameplayEngine.ini` (same hash).

The Editor tree's `Config\DefaultEngine.ini` (SHA256 `76436F51E19A8F3DB8257275C07E0A068DF461640AE239D0717D28F06E82C60F`, 1686 bytes) differs from QA's (1557 bytes).

Counts reproduce with:

```
$r = 'C:\Users\Steve\source\projects\SGW\Editor-download\extracted\SGWGame'
Get-ChildItem -LiteralPath $r -Recurse -File | Group-Object { $e = $_.Extension.ToLowerInvariant(); if (@('.upk','.umap','.fev','.fsb','.ini','.u') -contains $e) { $e } else { 'other' } } | Select-Object Name, Count
```

## § 2 Name diff, QA against Editor

Key: path relative to the root, lower-cased. Command:

```
$qaR = 'C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame'
$edR = 'C:\Users\Steve\source\projects\SGW\Editor-download\extracted\SGWGame'
$qa = Get-ChildItem -LiteralPath $qaR -Recurse -File | ForEach-Object { [pscustomobject]@{K=$_.FullName.Substring($qaR.Length).ToLowerInvariant(); S=$_.Length} }
$ed = Get-ChildItem -LiteralPath $edR -Recurse -File | ForEach-Object { [pscustomobject]@{K=$_.FullName.Substring($edR.Length).ToLowerInvariant(); S=$_.Length; P=$_.FullName.Substring($edR.Length)} }
$qaH = @{}; foreach ($f in $qa) { $qaH[$f.K] = $f.S }
$edH = @{}; foreach ($f in $ed) { $edH[$f.K] = $f }
$edOnly = $ed | Where-Object { -not $qaH.ContainsKey($_.K) }
$qaOnly = $qa | Where-Object { -not $edH.ContainsKey($_.K) }
$diff = $ed | Where-Object { $qaH.ContainsKey($_.K) -and $qaH[$_.K] -ne $_.S }
$diff | Group-Object { [IO.Path]::GetExtension($_.K) } | ForEach-Object { "$($_.Name) $($_.Count)" }
"editor-only $($edOnly.Count); QA-only $($qaOnly.Count); same name, size differs $($diff.Count)"
```

Results:

- Editor-only: **792** (the packet expected 769). Common to both: 6407.
- QA-only: **568**.
- Same name, different size: **677** (the packet expected 3). The three named files: `CookedPC\Maps\Agnos\Agnos_MapData.upk` (Editor 2823222 bytes, QA 480), `CookedPC\Maps\Ihpet_Crater_Light\Ihpet_Crater_Light_MapData.upk` (Editor 6167790, QA 6608373) and `CookedPC\Packages\HT-Building.upk` (Editor 66246330, QA 66048982). All three differ, as the packet expected. The other 674 differ by extension: `.umap` 652, `.ini` 10, `.lua` 8, `.layout` 3, `.scheme` 1. The packet's 3 is the `.upk`-only count; the three `.upk` named above are the only `.upk` that differ.

Editor-only by extension: `.umap` 552, `.fsb` 72, `.fev` 12, `.upk` 6, `.u` 9, `.ini` 9, other 132 (`.bmp` 121, `.txt` 7, `.rar` 2, `.bin` 1, `.log` 1). Editor-only by top folder: `CookedPC` 678, `Content` 98, `Config` 15, `Logs` 1.

QA-only by extension: `.umap` 503, `.upk` 7, `.u` 8, `.ini` 5, `.fev` 1, `.fsb` 1, other 43.

Editor-only `.umap` by folder (count): `CookedPC\Maps\Egypt_World` 401, `CookedPC\Maps\Pertho_World` 122, `CookedPC\Maps\Asgard_Hgh_Council` 26, `CookedPC\Maps\Castle` 1, `Content\Maps\SGW_Saved` 2.

Editor-only `.upk` (6): `Content\Maps\LocalShaderCache-PC-D3D-SM3.upk`, `CookedPC\Maps\Asgard_Hgh_Council\Asgard_Hgh_Council_MapData.upk`, `CookedPC\Maps\Egypt_World\Egypt_World_MapData.upk`, `CookedPC\Maps\Pertho_World\Pertho_World_MapData.upk`, `CookedPC\Packages\HT-Building_orig.upk`, `CookedPC\Packages\Character\Wep-AG.upk`.

Editor-only `.fev` (12), all under `Content\audio`: `agnos\mus\AgnosMR.fev`, `dialog\agnos\Dialog.fev`, `dialog\castle\dialog_castle.fev`, `dialog\harset\d_Harset.fev`, `dialog\lucia\d_lucia.fev`, `dialog\tollana\d_tollana.fev`, `genmus\generalMR.fev`, `lucia\mus\luciaMR.fev`, `weapTau\heav\gatGun.fev`, `weapTau\heav\heavy_m2bro.fev`, `weapTau\heav\heavy_m60.fev`, `weapTau\heav\heavy_mk48m0.fev`.

Editor-only `.fsb` (72), by folder (count; names in the same folder, `Content\audio\` prefix omitted):

- `agnos\mus` 1: `agnosMR.fsb`.
- `dialog\agnos` 8: `d_agnos_DisablePowerFacility`, `d_agnos_Extermination`, `d_agnos_IfWeCantHaveIt`, `d_agnos_NoOneCan`, `d_agnos_OrbInnoculation`, `d_agnos_TowerSoundsImportant`, `d_agnos_TrapForMetcalfe`, `d_agnos_WholeStory` (all `.fsb`).
- `dialog\castle` 2: `lore_castle.fsb`, `quest_castle.fsb`.
- `dialog\harset` 22: d_Harset_AncientReadingsOnLucia, d_Harset_BurtonolCampusRaid, d_Harset_ButteringUpOpheltes, d_Harset_DidThatJustHappen, d_Harset_ExtraordinaryRecon, d_Harset_ForStudyExperimentation, d_Harset_GateToAgnos, d_Harset_GoldamsInterception, d_Harset_HarsetTurnIn, d_Harset_HowDidBurtonolGetHere, d_Harset_HungryInfo, d_Harset_IllanasBurtonolPayoff, d_Harset_MagmaLifeRaid, d_Harset_MakingBandersnatch, d_Harset_PresentForEnemies, d_Harset_PuttingItTogether, d_Harset_ReinsOfRa, d_Harset_RollosBandersnatch, d_Harset_ToHebridan, d_Harset_TollaksDrone, d_Harset_TollanTech, d_Harset_ValasTrulyEnormousScore (all `.fsb`).
- `dialog\lucia` 13: d_lucia_AudienceWithOpheltes, d_lucia_BurtonolBribe, d_lucia_BurtonolCampusRaid, d_lucia_CargoTheft, d_lucia_DirtOnJordin, d_lucia_GreenBootBreakIn, d_lucia_HeistPlans, d_lucia_MendSlaveCages, d_lucia_NetansAid, d_lucia_TaintedKassa, d_lucia_ValasBigScore, d_lucia_ValasEvenBiggerScore, d_lucia_ValasTrulyEnormousScore (all `.fsb`).
- `dialog\tollana` 19: d_tollana_ApartmentHunting, d_tollana_AsmodaiSafari, d_tollana_BelethsOtherLackey, d_tollana_BelethsRetreat, d_tollana_BlackMarket, d_tollana_BookDelivery, d_tollana_BookoftheGates, d_tollana_DataStream, d_tollana_GaapProspects, d_tollana_HarsetTurnIn, d_tollana_HungryInfo, d_tollana_InfiltrateResort, d_tollana_InternRescue, d_tollana_MuseumRubbleSearch, d_tollana_RaidingNarimsLibrary, d_tollana_TiesThatBind, d_tollana_TollanaTech, d_tollana_TravellsBetrayal, d_tollana_VacationsOver (all `.fsb`).
- `genmus` 2: `generalMR_discov.fsb`, `generalMR_myst.fsb`.
- `lucia\mus` 1: `luciaMR_poi.fsb`.
- `weapTau\heav` 4: `gatGun.fsb`, `heavy_m2bro.fsb`, `heavy_m60.fsb`, `heavy_mk48m0.fsb`.

Editor-only `.ini` and `.u`: `Config\` `DefaultLightmass.ini`, `SGWEditor.ini`, `SGWEditorKeyBindings.ini`, `SGWEditorUserSettings.ini`, `SGWEngine.ini`, `SGWGame.ini`, `SGWInput.ini`, `SGWLightmass.ini`, `SGWPort.ini`; `Content\Script\` `Core.u`, `Engine.u`, `GameFramework.u`, `GFxUI.u`, `GFxUIEditor.u`, `IpDrv.u`, `SGWEditor.u`, `SGWGame.u`, `UnrealEd.u`.

`Development\Src` is present one level above the census root, at `Editor-download\extracted\Development\Src` (names only: 4229 files, 2012 `.uc`, 918 `.cpp`, 839 `.h`; its `SGWGame` folder holds 51 files). `extracted\Development` also holds `README_Fix165.txt` (2008 bytes), `Src.rar` and `Src Fix121.rar`. The census root `SGWGame` contains none of this; its siblings under `extracted` are `Binaries`, `ChangeLog`, `Development`, `Engine` and `reports`.

## § 3 FMOD

Read: the `[FMODAudio.Projects]` block of each ini (content lines only; no `.fev` or `.fsb` read). Editor-block lines are STRONGLY INFERRED as to the original binding (generated, adapted config; § 5), not ORIGINAL CLIENT VERIFIED.

- Editor: `Config\SGWEngine.ini`, block at lines 690 to 960 (269 `key=value` entries).
- QA: no `SGWEngine.ini`. The FMOD block is in `Stargate Worlds-QA\Working\Engine\Config\GameplayEngine.ini`, lines 64 to 345 (269 `key=value` entries; the same file the launcher reads, and the ledger's `re/sound-inventory.md` line 9 cites it as ORIGINAL CLIENT VERIFIED).

Diff by key: all 269 `key=value` entries are identical in both blocks. The only lines present in one block and not the other are the 5 QA lines 116 to 120 (`ashrakblade_1a` to `ashrakblade_5a`, written without `=`), which the editor `SGWEngine.ini` block does not carry. Raw `.fev` line counts differ (QA 274 across the whole file, Editor 269 across the whole file).

Ashrak blade (sound row M3, [re/sound-inventory.md](sound-inventory.md) line 151): the event set `ashrakblade_1a` to `ashrakblade_5a` (`weapGoa\melee\ashrakblade_N a.fev`, and `.fsb`) exists in both QA and Editor trees by name (10 files each). **The Editor `SGWEngine.ini` declares no `ashrakblade` key**, so the blade event is not activated there either. The Editor block declares `abil_strae` (line 692) and `humanblade_1a` to `humanblade_5a` (lines 898 to 902). The client's `GameplayEngine.ini` lines 116 to 120 carry the ashrak lines without a `=`, which is the M3 finding (ini patch needed). M3 keeps its verdict: present but not activated; the editor ini does not supply the binding. The editor tree's own `extracted\Engine\Config\GameplayEngine.ini` (SHA256 `BA1CE47E174C4B3FC047AFBE4455E52C49A2DD0196896A72A74101654E2E7217`) has the same five lines without `=` at lines 120 to 124 and `abil_strae` at line 70, so M3 is the same in both.

Mob projects (row M7): the editor block declares only `mob_caDroneFlyer` (line 715) and `mob_scav` (line 716), the same two as QA. No change.

## § 4 Editor-tree column

Columns: claim, source, search terms, editor tree `hit` (path), `miss` or `n/a`, new C15 status. A name hit shows the file exists in the Editor tree, not that the claim's asset content matches; the content step belongs to NM-C09b and NM-C13c. New C15 status: `hit` = a candidate for C09b or C13c to read; `miss` by name with no alternative route tried here = `not-searched-exhaustively` until the C09b or C13c route trail is recorded. A hit marked `also in QA` is not new evidence; only rows marked `editor-only` are.

Audit rows of [worknotes/known-limitation-audit.md](../worknotes/known-limitation-audit.md) whose ED column is `no`, plus rows 29, 32 and 33:

| Row | Claim | Source | Search terms (names) | Editor tree | New C15 status |
|---|---|---|---|---|---|
| 1 | 70 and 81 attack and hit sound | `client-patch-requirements.md` § 3 | `drone`, `weapAsg` | hit: `Content\audio\weapAsg\attack\drone_attack_1a.fev` (10 `weapAsg` names) | hit (also in QA; no new editor find; C09b reads the banks) |
| 2 | Straegis 77-79 body sound (`abil_strae`) | `creatures-mechanicals.md` line 135 | `abil_strae`, `Straegis` | hit: `Content\audio\abilities\abil_strae_beams1.fsb`, `..._beams2.fsb` (4 names); ini declares `abil_strae` (line 692) | hit (also in QA; no new editor find; BD-L3 still open for the school mapping) |
| 3 | SMG hit on target for 24 and 1395 | `re/sound-inventory.md` M1 | `SMG`, `SMG_1A` | hit: `Content\audio\weapTau\smg\SMG_1A.fev` (60 `SMG` names; no hit-named event by name) | hit (also in QA; no new editor find; C09b checks the event content) |
| 4 | Jaffa and Goa'uld pain and death | `audit/goauld.md` line 51 | `Jaffa`, `Goauld`, editor `.fsb` dialog banks | hit: 11 `Jaffa` and 17 `Goauld` names (for example `Content\audio\goauld\prp_goa_appliances.fsb`); no Jaffa- or Goa'uld-named dialog bank among the 72 editor-only `.fsb` | hit (also in QA; no new editor find; for the banks named, C09b reads) |
| 5 | Ashrak blade event, not activated | `re/sound-inventory.md` M3 | `ashrakblade` | hit: `weapGoa\melee\ashrakblade_1a..5a` `.fev` and `.fsb`; ini: **miss** (no `ashrakblade` key in `SGWEngine.ini`) | hit (files, also in QA; no new editor find); ini miss (client patch stays, NM-D15) |
| 10 | Absent for 71-75 and 80 | `creatures-mechanicals.md` | `MOB_*` body names | hit for `MOB_BattleWalker`, `MOB_AncientDrone`, `MOB_StraegisTitan`, `MOB_StraegisBeacon` (packages, by name) | hit (also in QA; no new editor find; packages only; sounds not read) |
| 11 | Bull Jaffa 82 unarmed | `KD_WP-Human` `HM-Hand2Hand_*` | `Hand2Hand`, `HM-Hand2Hand` | miss (0 names) | not-searched-exhaustively |
| 12 | U4 (HMn voice) and U2 (FMOD case) | `re/sound-inventory.md` open items | `HMn`, FMOD keys | n/a (U2: no key case differs, § 3) | not-searched-exhaustively (U4: `HMn` 0 names; U2 closed by § 3) |
| 13 | PRU `Flyer_Animset` has no attack clip | `creatures-mechanicals.md` lines 22, 33 | `Flyer_Animset` | miss (0 names) | not-searched-exhaustively |
| 14 | 74 AMBRat has no attack clip | `creatures-mechanicals.md` line 181 | `AMBRat` | hit: `CookedPC\Packages\Character\MOB_AMBRat.upk` (package name; clip not read) | hit (also in QA; no new editor find; C13c reads the AnimSet) |
| 15 | Female ribbon melee `sMAttack` | `audit/goauld.md` line 64 | `sMAttack` | miss (0 names) | not-searched-exhaustively |
| 16 | Burst and crit hits `sHitS` / `sHitC` | `re/oneshot-route.md` line 66 | `sHitS`, `sHitC` | miss (0 names) | not-searched-exhaustively |
| 17 | 1562 lineup bind pose | `creatures-mechanicals.md` line 239 | `1562` | miss (0 names) | not-searched-exhaustively |
| 18 | 77 `<Unknown Ability>` | `creatures-mechanicals.md` line 120 | `Unknown` | miss by name (not answerable by name; ability tables are package content) | not-searched-exhaustively (C13c) |
| 19 | Lo'taur and Prime pet event sets | `ability-evidence.md` line 283 | `Lo_taur`, `Lotaur`, `Prime` | miss (0 names) | not-searched-exhaustively; BD-L7 open |
| 29 | Twilla upper half (OD-5) | `worknotes/NM-D22.md` | `Twilla` | hit: `CookedPC\Packages\Character\MOB_TwillaTree.upk` (package name) | hit (also in QA; no new editor find); owner-gated (OD-5) |
| 32 | NM-D19 log names, BabyLenny 1557, G4 turret model | `worknotes/known-limitation-audit.md` row 32 | `HT-Building`, `Lenny`, `turret` | hit: `CookedPC\Packages\HT-Building_orig.upk` (editor-only, § 2); `CookedPC\Packages\Character\MOB_Lenny.upk`; turret: only `Content\audio\weapTau\turret\turret_gen.fev` and `.fsb`, no turret model by name (miss) | hit: `HT-Building_orig.upk` (editor-only), `MOB_Lenny.upk` (also in QA; no new editor find); turret model miss |
| 33 | OD-2 option (c), "another client build" (`re/ashrak-weapon.md` lines 56, 258) | `owner-decisions.md` | `Wep-AG`, `Development` | hit: `CookedPC\Packages\Character\Wep-AG.upk` (editor-only, § 2); `Development\Src` hit: `extracted\Development\Src` (names only; C09b and C13c read it) | hit (`Wep-AG.upk`, editor-only; `Development\Src`); C09b and C13c read them |

Rows 6 to 9 (ED `n/a`) and row 20 (ED `n/a`) are not searched in this census.

Overflow: the search `git grep -n -E "absent-verified|not-found-by-search|not-searched-exhaustively" -- docs/analysis/npc-combat-master/re docs/analysis/npc-combat-master/registry docs/analysis/npc-combat-master/audit` returns **434 lines** in 19 files on the census base (merge-base 6dbe77aa0; 444 lines in 20 files once this file is added, because it quotes the three labels; add the pathspec `:!docs/analysis/npc-combat-master/re/asset-trees.md` to reproduce 434). `origin/main` at a08cba667 has since added `re/beacon-encounter.md` (14 lines) and `re/tactical-roles.md` (21 lines), so the same search there, excluding this file, gives 469 lines in 21 files. The packet expected about 75. The audit rows above (18) plus those lines are past the 80-row limit. The audit rows were finished first; the grep lines are listed as `not-searched (C15a overflow)` under Open items, and the architect cuts the follow-up.

## § 5 Provenance

Facts known from the tree (names only; no content read):

- The Editor tree carries `ChangeLog\README_Fix*.txt` files, from `README_Fix75.txt` to `README_Fix170.txt` (gaps in the numbering), and `Development\README_Fix165.txt`. These are the editor distribution's own change notes.
- `extracted\README_CONFIG.txt` says the editor configs are adapted from SGW's ("Adaptations vs. original SGW"; FMOD audio device -> ALAudio.ALAudioDevice), and that `SGWGame\Config\SGW*.ini`, including `SGWEngine.ini`, are generated: "Delete generated SGWGame\Config\SGW*.ini after replacing configs so they regenerate." File times: `ChangeLog\README_Fix75.txt` 2026-10-11 15:04, `ChangeLog\README_Fix170.txt` 2026-10-14 23:39, `extracted` folder 2026-10-16. `ChangeLog` also holds `bwexport_button_fix116.md`.
- Source, download date and version of the distribution are not recorded in the tree. The per-use provenance string is "community 64-bit editor distribution, source stated per use" (BD-L2).
- Evidence class of every Editor-tree find: ORIGINAL CLIENT VERIFIED (C18: Original client asset verified), the same class as a QA-tree find (BD-L2). Each citation names the tree and this provenance. This class covers file existence by name; a config line in an adapted file is not original-era evidence.

## § 6 Leads

- `Packages\Character\Wep-AG.upk` (Editor-only): against [owner-decisions.md](../owner-decisions.md) option (c) "wait for another original build", and `re/ashrak-weapon.md` "another client build is the next source" (audit row 33). Name hit only; C09b and C13c read it. Its content is not read here.
- `extracted\Development\Src` (editor-side source, one level above the census root, § 2: 4229 files, 2012 `.uc`, 918 `.cpp`, 839 `.h`): against [owner-decisions.md](../owner-decisions.md) option (c) and `re/ashrak-weapon.md` "another client build is the next source" (audit row 33). Name hit only; C09b and C13c read it. Its content is not read here.
- `HT-Building_orig.upk` (Editor-only) and the 552 editor-only `.umap` (§ 2): against BabyLenny 1557, the G4 turret model and the D19 log names (audit row 32). Name hits only. `MOB_Lenny.upk` is a name hit in the Editor tree (common to both trees by name). The turret model is a miss by name.

## Open items

- Editor-only `.fev` and `.fsb` content: not read (C09b).
- Overflow (C15a), `not-searched (C15a overflow)`: the 434 `git grep` lines on the census base (6dbe77aa0), per file: `re/ashrak-weapon.md` 6, `re/beacon-circles.md` 5, `re/beacon-emitter-end.md` 8, `re/group-tactics.md` 14, `re/mechanical-unfold.md` 10, `re/player-melee-path.md` 3, `re/sound-propagation.md` 3, `re/twilla-slot-links.md` 3, `re/twilla-top-tree.md` 6, `re/twilla-upper-half.md` 2, `re/upk-patcher-capability-audit.md` 17, `registry/bindings-organic.md` 10, `registry/roster-defects-creatures-pets.md` 35, `registry/roster-defects-humanoid-goauld.md` 34, `registry/roster-defects-jaffa-set390.md` 248, `registry/roster-defects-jaffa.md` 18, `registry/roster-sources.md` 10, `audit/creatures-mechanicals.md` 1, `audit/goauld.md` 1 (all under `docs/analysis/npc-combat-master/`), plus, on `origin/main` at a08cba667, `re/beacon-encounter.md` 14 and `re/tactical-roles.md` 21.
- Owner decisions still open, not changed here: BD-L3 (row 2), BD-L5, BD-L7 (row 19).
