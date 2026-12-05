# Known-limitation audit: 33 claims checked against Lomiada's point 3 (architect, 2026-12-01)

Lomiada's point 3 (2026-12-01): exhaust original assets and alternative bindings before calling anything a known limitation. The handoff requires it: "continue searching available original builds before considering any reconstruction" (`evidence/lomiada-master-handoff-2026-11-29.txt` line 350) and a "Missing original asset inventory" deliverable (line 1064). This note checks every known-limitation or "permanent" claim in the ledger at origin/main c5aa1e51b. It is the input list for wave C4 ([work-packets-c4.md](../work-packets-c4.md)) and for the entry rule of NM-G07 and client-patch-requirements § 3 ([work-packets-r3d.md § Amendments](../work-packets-r3d.md#amendments-to-existing-packets)).

Evidence class of this note: CURRENT CIMMERIA IMPLEMENTATION (a read of the ledger and of the asset-tree file names); nothing here is live-verified.

Key: **QA** = the QA build was searched. **ED** = the Editor-download tree was searched. **Alt** = alternative binding routes were tried. **Verdict** = whether the claim is exhausted, and the missing step.

Owner answers that change the verdicts (2026-12-01): **BD-L2 YES**, the Editor-download tree counts as original evidence (provenance "community 64-bit editor distribution, source stated per use"), so an editor-tree hit closes a row as `recover`. **BD-L4 YES**, a same-function donor may be bound as RECONSTRUCTED after the original sources are exhausted, each use listed for review, so a donor hit closes a row as `rebind`. BD-L3, BD-L5 and BD-L7 stay open and keep their rows at `owner decision`.

## Sound

| # | Claim (file:line) | Evidence today | QA | ED | Alt | Verdict / missing step |
|---|---|---|---|---|---|---|
| 1 | CP-L1 / M7: 70 and 81 have no attack or hit sound (`client-patch-requirements.md` § 3; `audit/creatures-mechanicals.md` lines 95, 108) | NM-C09: body package, ini, FEV list | yes | no | no | **Not exhausted.** `weapAsg drone_attack_*` is present but not activated and was never evaluated for 70 and 81 (`re/sound-inventory.md` line 163). Also missing: the editor tree, the Seq-effect `sfx1` route. Owner: NM-C09b. |
| 2 | CP-L2 / M8: Straegis 77-79 have no body sound; `abil_strae` present but not activated (`client-patch-requirements.md` § 3; `creatures-mechanicals.md` line 135) | NM-C09 | yes | no | partial | **Not exhausted.** The U5 school mapping is an owner decision (BD-L3, open); editor tree unsearched; no donor body search. Owner: NM-C09b. Batch 1 (2026-12-05): absent-verified, see [NM-C16 batch 1](#nm-c16-batch-1-content-level-re-search-p0-rows-game-archaeology-specialist-2026-12-05). |
| 3 | M1: no SMG hit on target for 24 and 1395 (`re/sound-inventory.md`) | NM-C09 | yes | no | no | **Not exhausted.** The generic weapon-impact banks the player SMG uses (through an `sfx` NVP) are untried, and so are the editor `weapTau` banks. Owner: NM-C09b. Batch 1 (2026-12-05): absent-verified, see [NM-C16 batch 1](#nm-c16-batch-1-content-level-re-search-p0-rows-game-archaeology-specialist-2026-12-05). |
| 4 | M2: Jaffa and Goa'uld pain and death absent; human vox present but not activated (`audit/goauld.md` line 51) | NM-C09 | yes | no | no | **Not exhausted.** Player-avatar Jaffa and Goa'uld vox banks are untried, and so are the 72 editor `.fsb` (dialog banks). The human half is binding work for NM-E13 (r3d). Owner: NM-C09b. Batch 1 (2026-12-05): absent-verified (Jaffa, Goa'uld); exists-needs-binding (human); .fsb banks not-searched-exhaustively, see [NM-C16 batch 1](#nm-c16-batch-1-content-level-re-search-p0-rows-game-archaeology-specialist-2026-12-05). |
| 5 | M3: Ashrak blade sound present but not activated; needs an ini patch | NM-C09 | yes | no | n/a | **Correctly routed** as a client patch (NM-D15, CP-P5). Check the editor `SGWEngine.ini` for the event first. Owner: NM-C15a. |
| 6 | M4: `melee_punch` "absent" (`audit/goauld.md` line 34) | NM-C09 | yes | n/a | n/a | **Mislabelled.** The waves sit inside `melee_gen.fev`: `exists-misreferenced`. Bind it (NM-E13 r3d). |
| 7 | M5: interrupt misspelling for 4 and 77 | NM-C09 | yes | n/a | n/a | **Not a limitation.** A seed string fix (NM-E13 r3d). |
| 8 | M6: drone hit for 69 and 1396 (`creatures-mechanicals.md` line 80) | NM-C09 | yes | n/a | n/a | **Mislabelled.** Present but not activated: `exists-needs-binding`, seed binding (NM-E13 r3d). |
| 9 | M9: ScavDog 76 hit and death (`creatures-mechanicals.md` line 205) | NM-C09 | yes | n/a | n/a | **Mislabelled.** Present but not activated: seed binding (NM-E13 r3d). Batch 1 (2026-12-05): exists-needs-binding (confirmed), see [NM-C16 batch 1](#nm-c16-batch-1-content-level-re-search-p0-rows-game-archaeology-specialist-2026-12-05). |
| 10 | M10: absent for 71-75 and 80 | NM-C09 | yes | no | no | **Not exhausted.** Editor tree; same-family donor banks. Owner: NM-C09b. |
| 11 | M11: Bull Jaffa 82 unarmed | NM-C09 U3 | yes | no | no | **Not exhausted.** `KD_WP-Human` `HM-Hand2Hand_*` is named as a donor but was not evaluated. Owner: NM-C09b. |
| 12 | U4 (HMn voice) and U2 (FMOD case) | NM-C09 open items | partial | no | n/a | Open items, not yet limitations. NM-C09b closes or carries them. |

## Animation

| # | Claim (file:line) | Evidence today | QA | ED | Alt | Verdict / missing step |
|---|---|---|---|---|---|---|
| 13 | PRU `Flyer_Animset` has no attack clip (`creatures-mechanicals.md` lines 22, 33; `registry/bindings-mechanical.md` lines 132, 141) | AnimSet read | yes | no | no | **Not exhausted.** Donor `Tank_Animset` `sFire` of body 1563 not evaluated; editor tree. Owner: NM-C13c. |
| 14 | 74 AMBRat has no attack clip (`creatures-mechanicals.md` line 181) | AnimSet read | yes | no | no | **Not exhausted.** Donor AnimSets unchecked; editor tree. Owner: NM-C13c. |
| 15 | Female ribbon melee has no `sMAttack`; "client-patch candidate" (`audit/goauld.md` line 64) | AnimSet read | yes | no | no | **Not exhausted.** The male ribbon AnimSet donor is unchecked. Owner: NM-C13c. |
| 16 | Burst and crit hits look for `sHitS` / `sHitC`, which no organic body has (`re/oneshot-route.md` line 66; `registry/bindings-organic.md` lines 47, 57) | RE | yes | no | no | **Not exhausted.** The server-side route is untried: send the single-shot or melee hit key for creature targets. No client patch. Owner: NM-C13c (code reading; the change goes to NM-E13b). |
| 17 | 1562 lineup bind pose (`creatures-mechanicals.md` line 239) | lineup | yes | no | no | **Not exhausted.** Mesh and AnimSet search in both trees. Owner: NM-C13c. |

## Abilities and pets

| # | Claim (file:line) | Evidence today | QA | ED | Alt | Verdict / missing step |
|---|---|---|---|---|---|---|
| 18 | 77 `<Unknown Ability>` (`creatures-mechanicals.md` line 120, D-NX4); 3500-3503 and 3510 `<Unknown Ability>`, "needs a client patch decision" (`registry/ability-evidence.md` line 285) | client table | yes | no | no | **Not exhausted.** Untried: a server-side remap to client-known ids with the same effect, no client patch; that is BD-L5 (open). Editor ability tables unsearched. NM-C13c records the candidate ids. Batch 1 (2026-12-05): absent-verified in QA and launcher only (see batch row 18), see [NM-C16 batch 1](#nm-c16-batch-1-content-level-re-search-p0-rows-game-archaeology-specialist-2026-12-05). |
| 19 | Lo'taur and Prime pet abilities have no event set, "Pets follow-up" (`ability-evidence.md` line 283; `audit/pets-dummies.md` lines 46, 86) | none | partial | no | no | **No owner packet.** NM-C13c lists candidates; ownership is BD-L7 (open). |
| 20 | Straegis pet abilities deal no damage (`ability-evidence.md` line 284) | none | n/a | n/a | n/a | **A gameplay defect, not presentation.** Routed to NM-E07's rows (r3d amendment). Not a limitation. |

## Temporary limitations with an owner

| # | Claim (file:line) | Owner | Verdict |
|---|---|---|---|
| 21 | `creatures-mechanicals.md` line 105 (81 has no attack before NM-K08) | NM-K08 | owned |
| 22 | `creatures-mechanicals.md` line 145 (Titan phases) | NM-K03, K04 | owned |
| 23 | `creatures-mechanicals.md` line 160 (row 3120) | NM-C14 | owned |
| 24 | `goauld.md` lines 56, 57 | NM-D15 | owned |
| 25 | `jaffa.md` lines 83, 237, 247 | NM-C08, D10 | owned |
| 26 | `jaffa-set390.md` line 51 (row 8); `humanoid-ranged.md` line 283 | assignment rows | **Check the owner at the NM-E07 gate** (r3d amendment). Neither line names a packet. |
| 27 | `re/titan-restoration.md` line 78 | optional, server-only Origin effect | fine |
| 28 | `re/target-frame-portrait.md` line 135 (P1-P4) | NM-A20 | owned |

## Owner-gated or tooling

| # | Claim (file:line) | Verdict / missing step |
|---|---|---|
| 29 | Twilla upper half (`worknotes/NM-D22.md`, OD-5) | Properly owner-gated. The editor tree was touched only in the NM-K18-FU15 review (report archive), not in the ledger. NM-C15a records it. |
| 30 | U15 Sockets (`worknotes/waveKV.md`) | A tooling limitation with no consumer. Fine. |
| 31 | Horden (D-NM9) | The owner decided no reconstruction. Fine. |
| 32 | NM-D19 log names (D-NM15, BlockedEvidence); BabyLenny 1557 UNRESOLVED; G4 turret model `not-found-by-search` | **Not exhausted.** Editor tree (552 extra `.umap`, `HT-Building_orig.upk`). Owner: NM-C15a, then NM-C13c. |
| 33 | `owner-decisions.md` option (c) of OD-2, "wait for another original build"; `re/ashrak-weapon.md` lines 56, 258, "another client build is the next source" | **That build may be here:** check `Wep-AG.upk` and the editor `Src` tree. Owner: NM-C15a. Its evidence class is settled by BD-L2 YES (owner 2026-12-01). |

## Summary

- 33 claims checked.
- **Exhausted or owned:** 11 (rows 5, 21-25, 27-31).
- **Owner unnamed:** 1 (row 26), checked at the NM-E07 gate.
- **Mislabelled** (bind, do not limit): 4 (rows 6-9), routed to NM-E13 (r3d).
- **Not exhausted:** 16 (rows 1-4, 10-19, 32-33), routed to NM-C15a, C09b and C13c (wave C4). Row 12 holds two open items, not limitations; it counts here because NM-C09b must close or carry them.
- **Wrongly classed as presentation:** 1 (row 20), routed to NM-E07.
- **No row had searched the Editor-download tree.**
- NM-C16 batch 1 changed the C15 status of rows 2, 3, 4, 9 and 18; the counts above are the 2026-12-01 counts.

Correction to the scope report (architect report 1, 2026-12-01): its summary gave 13 exhausted and 15 not exhausted, but its own row lists give 11 and 16 (11 + 1 + 4 + 16 + 1 = 33). The row lists are right; this note uses them.

## NM-C16 batch 1: content-level re-search, P0 rows (game-archaeology-specialist, 2026-12-05)

The rows above that touch the P0 NPCs (76, 77, 78, 79, 15/24, 34) were searched again inside the content, not by file name: decompressed `.upk` name tables, export bodies and tagged properties (the repo's `tools/upk_parser.py`), the XML members of the cooked `.pak` zips, and the strings inside the `.fev` projects. All reads were of copies in a scratch directory (D-NM33); nothing from the client is in git. Not tested in the game.

**Trees read.** QA = `Stargate Worlds-QA\Working\SGWGame`. L = the launcher install `Client\game\Working\SGWGame`. ED = `Editor-download\extracted\SGWGame`. In QA and L, the cooked paks `CookedDataAbilities.pak` (SHA-256 `9B67E8FD24C6502C…`) and `CookedDataKismetSeqEvent.pak` (`D2417385A9F71A62…`) are identical. ED has no `CookedData*.pak`. These packages are byte-identical in all three trees: the eight P0 packages (`MOB_ScavDog`, `MOB_StraegisFighter`, `MOB_StraegisTitan`, `MOB_StraegisBeacon`, `KD_WP-Human`, `KD_WP-Jaffa`, `KD_MOBs`, `BS_JaffaMale`), `KD_VOX-Human`, and the `.fev` files `mob_scav`, `abil_strae`, `animSFX_avatar` and `SMG_1A`. So for rows 2, 4 and 9 the ED read gives the same answer as the QA read for those packages and FEV files; rows 3 and 18 name the trees they read. Evidence class of every result: ORIGINAL CLIENT VERIFIED (static content read), unless the row says otherwise.

| # | Content query | Result | New C15 status |
|---|---|---|---|
| 2 | Searched the `BodySounds` ArrayProperty value on every `BodyComponent` export of `MOB_StraegisFighter`, `MOB_StraegisTitan` and `MOB_StraegisBeacon`, and searched for `AnimNotify_SGWSound` / `SoundEventName` in all 23 QA `Character` `MOB_*` and `BS_*` packages. Also searched every `sfx*` NVP in `CookedDataKismetSeqEvent.pak` (1,973 members) and `CookedDataKismetSetEvent.pak` (675) for `abil_strae` and `strae`. | `BodySounds` is an empty array (count 0) on all three bodies. The only package with `AnimNotify_SGWSound` is `MOB_CA_DroneTank`: `SoundEventName` = `mob_caDroneFlyer/s/death1`, `/death2`, `/hit` and `/idle`. That is the original route that binds a creature's sound on the AnimSet. Straegis sequences 2822-2847 and sets 1497-1508 carry only `pfx` `Straegis-VFX.Str-*` and no `sfx`. Every `sfx` value in the sequence pak names one of three banks: `abil_hum` (256), `exp_m67` (5), `prp_asga` (1). | **absent-verified** (no body-sound binding in any read tree). The `abil_strae` beam family stays `exists-needs-binding` under BD-L3 (owner). |
| 3 | Listed the events in `weapTau\smg\SMG_*.fev` (20 projects). Read every FMOD path in the `KD_WP-Human` export bodies whose name contains `/hit`. Searched the `HM-Hit_*` KismetData names for `SMG`. | `SMG_1A` has only `atk/sing`, `atk/burstASR`, `hand/empty` and `hand/reload`, with no hit event. `KD_WP-Human` has 80 `smg_*` paths, all `atk` or `hand`. Its `/hit` paths belong to only `alertDart`, `alertXBR`, `humanblade_1a`-`5a` and `melee_gen`. The ballistic `HM-Hit_{ARPC,EMP,EXP,HLPT,...}_*` entries name no FMOD path, and no `HM-Hit_*SMG*` entry exists. Only SMG_1A was compared across trees; the other SMG_*.fev were read in QA. | **absent-verified** for an SMG-specific hit-on-target sound. The `melee_gen` hit events are a same-function donor under BD-L4, not yet evaluated. |
| 4 | Read `KD_VOX-Human` (62 names, 73 exports): every FMOD path in its bodies. Read the `animSFX_avatar.fev` `VOX` group. Searched `BS_JaffaMale` names and bodies for `vox`, `VOX` and `/`. Searched the sequence and set paks for `vox_jaffa`, `jaffa/` and `pain`. | `KD_VOX-Human` names only `animsfx_avatar/vox/hm{1-4}_{hit,hitC,death}` (plus `test/vox/hm{1-4}_intro`). The `animSFX_avatar` `VOX` group has exactly `hm1`-`hm4` `death`, `hit` and `hitC`, with no Jaffa or Goa'uld voice. `BS_JaffaMale` carries the name `BS_HM_VOXSlot_00` but no KD_VOX import and no FMOD path. No sequence or set `sfx` names a Jaffa vox. The only Jaffa hits in the pak are dialog `SoundBankName` rows (sets 637 and 640). | Jaffa and Goa'uld pain and death: **absent-verified** in the avatar FEV and the KD packages. Human half: **exists-needs-binding** (`KD_VOX-Human`, NM-E13). The 72 ED dialog `.fsb` banks: **not-searched-exhaustively**, carried to batch 2. |
| 9 | Read the event list in `mobs\mob_scav.fev`. Read `MOB_ScavDog` `BodySounds` and its notify classes. Searched both event paks for `mob_scav` and `ScavDog`. | `mob_scav` group `s` holds `attack` (5 waves), `breathe` (2), `death` (3), `hit` (5) and `shake` (3). `MOB_ScavDog` `BodySounds` count is 0, and there is no `AnimNotify_SGWSound`. Its ComponentKismetData are `Mul_MOB_ScavDog_Death`, `_Hit`, `_HitCrit` and `_HitCrit2x`, with no `sfx`. No pak member names `mob_scav`. | **exists-needs-binding** (confirmed at content level: the bank exists and no original binding names it). |
| 18 | Searched the member keys of `CookedDataAbilities.pak` (1,887 members), plus the content strings `Straegis`, `Strae`, `Titan`, `Tasker` and `Beacon`. | The numeric keys run from 34 to 3498, with none at 3499 or above, so 3500-3503 and 3510 are not in the catalogue. No ability is named for `Titan` or `Tasker`. Straegis-named ids: 1156 (Disengage), 1240 (Explode), 2101, 2388, 2826, 2834, 2847 (Dissonance), 3491, 3493, 3495, 3496 (Summon Straegis) and 3472 (StraegisBeacon). Beacon ids: 3465-3469. These candidates were already recorded (`npc/straegis-fighter-78.md`, `re/beacon-encounter.md:70-72`). The `CookedDataEffects` keys go past 3499, but those are effect ids, not ability ids. | **absent-verified in QA and the launcher install** (the client catalogue knows no ability 3500-3503 or 3510); the Editor tree has no ability pak, so its ability tables are **not-searched-exhaustively**. The remap stays BD-L5 (owner). |
| 32 | G4 turret model; BabyLenny 1557 | Not re-searched in batch 1 (the ED `.umap` and `HT-Building_orig.upk` read is batch 2). | unchanged: **not-found-by-search** |

Batch 1 reclassified five rows at content level (2, 3, 4, 9, 18) and carries one (32) to batch 2. Every reclassification is a static read; none was played or tested in the game. P0 NPCs 15/24 have no audit row of their own other than row 3 (SMG hit for 24 and 1395).

**The evidence package arrived, complete** (correcting `intake-add5.md` § 5): `SGW_24h_Review_Evidence_Paket.zip`, SHA-256 `2336CE307B3C5A8E6828B22F76F5180E3F0EE06A34C89C175540458E15E7DA94`, 26,471,468 bytes, six members. This batch used only the reaudit workbook's `2026 Straegis` and `Candidate Abilities` sheets, and only as a cross-check (C18 class: third-party research workbook, not original evidence). No image entered git.
