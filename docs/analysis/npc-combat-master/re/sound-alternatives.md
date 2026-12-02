# Alternative sound sources for the absent NPC rows (NM-C09b)

Part of wave C4 ([work-packets-c4.md](../work-packets-c4.md#nm-c09b-alternative-sound-sources-for-the-absent-rows)). Input: the missing-asset table of [sound-inventory.md](sound-inventory.md) (rows M1, M2, M7, M8, M10, M11 and open items U2 to U5). Trees and name census: [asset-trees.md](asset-trees.md). Owner answers: BD-L2 (Editor tree is original evidence), BD-L3 (U5 school mapping, open), BD-L4 (same-function donors may be bound and labelled RECONSTRUCTED after the original sources are exhausted). Outputs feed NM-E13, E13b and NM-G07 (`reconstruction-proposals.md`).

**Evidence classes.** A file found by name in a tree is ORIGINAL CLIENT VERIFIED (C18: Original client asset verified) for its existence only. Nothing here reads a `.fsb`, `.upk` or any other package body. A `.fev` is read for its ASCII event names only (wave content not read). No client bytes are copied. Sizes come from `Get-Item`. Where an outcome depends on what an event contains, the C2 label is STRONGLY INFERRED or UNRESOLVED, not higher. Outcome labels: `recover`, `rebind` (RECONSTRUCTED), `owner decision (BD-L3)`, `reconstruction-proposal`, `Known limitation`.

**Trees (C15 search status and tree read on every search).** QA: `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame` (the C14 reference build). Editor: `C:\Users\Steve\source\projects\SGW\Editor-download\extracted\SGWGame` (BD-L2, provenance "community 64-bit editor distribution, source stated per use"). Both trees were read by `Glob` and `Grep` on file names, ini lines and the ASCII event names of `.fev` files only, with `Get-Item` for sizes. No recursive `Get-ChildItem`.

## § 1 Routes

The six routes of the packet, in order, with the search used for each:

| Route | What was searched | Tree read |
|---|---|---|
| (i) both trees by name | the row's own project, bank or KD name, from `asset-trees.md` § 2 to § 4 | QA and Editor |
| (ii) same-family donor body bank | the body bank of a same-family body name (`mob_*.fev`, `animSFX_avatar*`) | QA and Editor |
| (iii) weapon or ability banks | `weapAsg\attack\drone_attack_*`, `weapTau\heav\*`, `abilities\abil_strae*` | QA and Editor |
| (iv) Seq-effect `sfx1` NVP | `sfx1` values in `db/resources` that an existing sequence already uses, filtered for `weap`, `mob_`, `melee`, `HM-`, `Hit`, `vox`, `avatar`, `KD_` | repo seeds (`db/resources`) |
| (v) player-avatar vox and editor dialog banks | `*vox*`, `*avatar*`, `*traegis*`, `*hand2hand*`, `*Jaffa*`, `*Goauld*` `.fsb` | QA and Editor |
| (vi) `KD_WP-Human` `HM-Hand2Hand_*` donor | the KD entries named in `sound-inventory.md` M11 | QA (package, by name in the census) |

Ini check for the weapon bank: `Stargate Worlds-QA\Working\Engine\Config\GameplayEngine.ini` (the FMOD project list, `asset-trees.md` § 3) has no `weapAsg` line at all; its only matches for `weapAsg`, `ashrakblade` or `drone_attack` are the five `ashrakblade` lines 116 to 120, which have no `=`.

## § 2 Route results and outcome per row

| Row | (i) both trees by name | (ii) same-family donor | (iii) weapon or ability bank | (iv) existing `sfx1` | (v) vox or dialog bank | (vi) Hand2Hand donor | Outcome |
|---|---|---|---|---|---|---|---|
| M1 (24, 1395) SMG hit | miss: `KD_WP-Human` has no `HM-Hit_SMG_1A`; `SMG_1A.fev` (both trees) has no hit-named event (C15a row 3) | miss: no human firearm hit bank of a same-family name | candidates, not used: Editor tree (community 64-bit editor distribution, source stated per use) `weapTau\heav\gatGun`, `heavy_m60`, `heavy_m2bro`, `heavy_mk48m0` (`.fev` and `.fsb`; no QA match; `.fsb` 2112192, 863008, 1271056 and 649456 bytes). Heavy weapons, not the SMG; event content not read | exp_m67/atk/hit: not used (explosion bank); no existing `sfx1` names a `weapTau` bank | not applicable: the human vox set is M2, not a firearm hit | not applicable: `HM-Hand2Hand_*` is melee, not a firearm hit | `reconstruction-proposal`; the heavy banks are candidates for NM-G07 only |
| M2 (24, 1395) human pain and death vocals | hit: `animSFX_avatar.fev` and `animSFX_avatar_hm1.fsb` (1324512 B), `_hm2.fsb` (735968 B), `_hm3.fsb` (551392 B), `_cmmn.fsb` (3398688 B) in QA and Editor; `KD_VOX-Human` `Hit_HM*` and `Death_HM*` in QA (per `sound-inventory.md` M2, not re-read) | not applicable: the human set is the original of its own function | not applicable: no weapon or ability bank in a vocal row | miss: no existing `sfx1` names an `animSFX_avatar` event; no NPC binding row found (U4 gates it) | hit (the human set) | not applicable: the human set is not a Hand2Hand donor | `recover` for the human row (QA and Editor, by name); the binding row needs U4; no `npc_ability_presentation` row exists for 24 or 1395 (checked in db/resources/Entities/Seed), so NM-E13 adds a Hit and a Death sequence with sfx1 = the hm* event path after U4 is answered; events hm1_hit, hm1_hitC, hm1_death (and hm2, hm3) in animSFX_avatar.fev |
| M2 (34, 1380, 1381, 211, 82) Jaffa and Goa'uld pain and death | miss: no VOX KD for Jaffa or Goa'uld; no Jaffa- or Goa'uld-named vox bank in either tree | miss: no Jaffa or Goa'uld body bank | not applicable: no weapon or ability bank in a vocal row | miss: no existing `sfx1` names a Jaffa or Goa'uld bank | miss: no Jaffa- or Goa'uld-named dialog bank among the 72 editor-only `.fsb` (C15a row 4) | not applicable: `KD_WP-Human` Hand2Hand is melee, not a vocal set | `rebind` to the human voice set (see Donor uses); RECONSTRUCTED |
| M7 (81) attack | miss by name (`MOB_AncientDrone` package, no FMOD path) | miss: no mob bank for 81 | candidate: `weapAsg\attack\drone_attack_1a..5a` (`.fev` and `.fsb`, both trees, `drone_attack_1a.fsb` 2795936 B in both) | miss: no existing `sfx1` names `weapAsg` | not applicable: no vocal row | not applicable: no unarmed row | `rebind` to `weapAsg\attack\drone_attack_1a..5a`; RECONSTRUCTED (Donor uses) |
| M7 (81) hit | miss | candidate, not used: `mob_caDroneFlyer.fev` (QA 4967 B, Editor too); a flyer bank, not shown to be the same body family; event content not read | candidate: `weapAsg\attack\drone_attack_1a..5a` events `atk/hit`, `atk/hitCrit`, `atk/hitGlance` (same banks as the attack row; names read from the `.fev`, wave content not read) | miss: no existing `sfx1` names `weapAsg` | not applicable: no vocal row | not applicable: no unarmed row | `rebind` to `weapAsg\attack\drone_attack_1a..5a` (`atk/hit`); RECONSTRUCTED (Donor uses) |
| M7 (81) death | miss | candidate, not used: `mob_caDroneFlyer.fev` (QA 4967 B, Editor too); a flyer bank, not shown to be the same body family; event content not read | miss: the `drone_attack` events read are attack group `atk` only; no death event | miss | not applicable: no vocal row | not applicable: no unarmed row | `reconstruction-proposal` |
| M7 (70) attack and hit | miss (`MOB_BattleWalker` package only) | miss | candidate: `weapAsg\attack\drone_attack_1a..5a` for attack and hit; body 70 shares ability 1216 and the drone kit with 81 (`entity_templates.sql` line 111, STRONGLY INFERRED in the seed comment; `npc_ability_presentation.sql` row (70, 1216, 1619)) | miss: no existing `sfx1` names `weapAsg` | not applicable: no vocal row | not applicable: no unarmed row | `rebind` to `weapAsg\attack\drone_attack_1a..5a`; RECONSTRUCTED (Donor uses) |
| M7 (70) death | miss (`MOB_BattleWalker` package only) | miss | miss: no `weapAsg` or `weapTau` walker bank | miss | not applicable: no vocal row | not applicable: no unarmed row | `reconstruction-proposal` |
| M8 (77, 78, 79) Straegis body attack and death | miss: no `*traegis*` file under `Content\audio` in either tree (the `MOB_Straegis*` packages are in `CookedPC\Packages\Character` only); `MOB_StraegisTitan` and `MOB_StraegisBeacon` packages only | miss | candidate, owner-gated: the beam family `abilities\abil_strae.fev` and `abil_strae_beams1.fsb`, `_beams2.fsb`, `_beams3.fsb` (both trees, identical sizes: beams1 2735040 B, beams2 2904608 B, beams3 2875648 B) | miss: no existing `sfx1` names `abil_strae` | not applicable: no vocal row | not applicable: no unarmed row | `owner decision (BD-L3)` for the beam family (school mapping U5); body attack and death `reconstruction-proposal` |
| M10 (71, 72, 73, 74, 75, 80) attack, hit, death | miss: packages only (`MOB_BattleWalker`, `MOB_AncientDrone`, `MOB_StraegisTitan`, `MOB_StraegisBeacon`; `MOB_AMBRat` for 74, C15a row 14); no mob FEV for any of them | miss: the only body banks are `mob_caDroneFlyer` and `mob_scav`; neither is shown to belong to these bodies | miss | miss | not applicable: no vocal row | not applicable: no unarmed row | `reconstruction-proposal` for all six bodies |
| M11 (82) unarmed attack and hit | miss: no Hand2Hand export in `KD_WP-Jaffa` (C15a row 11 for the name search) | miss: no Jaffa body bank, `mob_caDroneFlyer` and `mob_scav` are the only mob banks | miss: no weapon bank (`weapAsg`, `weapTau`, `abil_strae`) is an unarmed set | miss: no existing `sfx1` names a Hand2Hand or Jaffa bank, § 5 | miss: no `*hand2hand*` or `*Jaffa*` vox bank, § 5 | hit: `KD_WP-Human` `HM-Hand2Hand_*` [216..223] (QA package) | `rebind` to that donor; RECONSTRUCTED (Donor uses) |

Per M row of `sound-inventory.md`: M1 reconstruction-proposal; M2 recover (human), rebind (Jaffa and Goa'uld) [split: two functions]; M7 rebind (81 and 70 attack and hit), reconstruction-proposal (death) [split by sound]; M8 owner decision (BD-L3) for the beam family, reconstruction-proposal for body sounds [split: two functions]; M10 reconstruction-proposal; M11 rebind. The M2 and M7 rows above are the sub-rows of those outcomes.

The Known limitation label is not used here. D-NM27's condition was not checked in this packet, so no row is closed as a known limitation.

## § 3 Open items U2 to U5 (no outcome label applies)

These are questions, not sound rows. Each is recorded with its route results and stays open.

| Item | Route results | Status |
|---|---|---|
| U2 FMOD case (`hitcrit` or `hitCrit`) | `asset-trees.md` § 3: all 269 ini keys are identical in both blocks; no key differs by case alone. Runtime lookup behaviour needs a logged `getEvent` result, which no name search can give | UNRESOLVED (needs a runtime log) |
| U3 Bull Jaffa fists KD | (i) and (vi): `KD_WP-Jaffa` has no Hand2Hand export; the item's `ComponentSlotData` is package content, not a name | UNRESOLVED (needs the item package read) |
| U4 HMn voice for an NPC human body | `HMn` names: 0 in the Editor tree (C15a row 12); 0 in the QA tree (this packet's `Glob`). Whether the body picks an `HMn` voice needs its KismetData slot list | UNRESOLVED (needs the body's slot list) |
| U5 `abil_strae` school per Straegis attack | no client file maps the school to an attack; the beam banks in § 2 are candidates only | `owner decision (BD-L3)` |

## § 4 Donor uses for review

Every `rebind` in § 2. Owner review (BD-L4) is needed before NM-E13 binds them.

| Row | Body or bodies | Donor path (tree) | Sequence or NVP served | Why no original exists |
|---|---|---|---|---|
| M2 Jaffa and Goa'uld | 34, 1380, 1381, 211, 82 | `Content\audio\avatars\animSFX_avatar_hm1.fsb`, `_hm2.fsb`, `_hm3.fsb` with `avatars\animSFX_avatar.fev` (QA and Editor); events `hm1_hit`, `hm1_hitC`, `hm1_death` and the `hm2_*` and `hm3_*` set; `hm4` is excluded (its events exist, `animSFX_avatar_hm4.fsb` is in neither tree); the human `KD_VOX-Human` events | the pain and death vocal events of those bodies: no Hit or Death sequence row exists in `db/resources` for them; NM-E13 adds one per body | no Jaffa or Goa'uld vox bank and no VOX KD for either exists in either tree |
| M7 81 attack | 81 | `Content\audio\weapAsg\attack\drone_attack_1a.fev` to `_5a.fev` with the `.fsb` banks (QA and Editor); `sfx1` value `drone_attack_1a/atk/sing` and `drone_attack_1a/atk/burstASR` (event names read; banks 2a to 5a not checked per bank) | no `npc_ability_presentation` row for body 81 (the seed holds only 70, 80 and 1396 for the drone abilities); NM-E13 adds a presentation row and a sequence with `sfx1` = the value above | the body has no mob bank; no `weapAsg` project line in the QA `GameplayEngine.ini` (a registration patch would be needed, which is not in this packet) |
| M7 81 hit | 81 | the same banks; `sfx1` value `drone_attack_1a/atk/hit` (also `hitCrit`, `hitGlance`) | no row for body 81; NM-E13 adds a presentation row and a sequence with `sfx1` = `drone_attack_1a/atk/hit` | the same as M7 81 attack |
| M7 70 attack and hit | 70 | the same banks; `sfx1` values `drone_attack_1a/atk/sing` and `drone_attack_1a/atk/burstASR` (attack), `drone_attack_1a/atk/hit` (hit) | attack: sequence 3129 (event set 1619, row (70, 1216, 1619)): add sequences_nvp (3129, 'sfx1', 'drone_attack_1a/atk/sing') and a burstASR value as the packet chooses; hit: no hit sequence on set 1619 (only 3129); NM-E13 adds a hit sequence with sfx1 = drone_attack_1a/atk/hit | body 70 has no walker bank; it shares ability 1216 and the drone kit with 81 (STRONGLY INFERRED, seed comment); the same `weapAsg` registration gap as M7 81 |
| M11 | 82 | `KD_WP-Human` `HM-Hand2Hand_*` [216..223] (QA package) | the attack and hit sequences of body 82 | no Hand2Hand KD in `KD_WP-Jaffa`; the Bull Jaffa's fists item (U3) is unresolved |

## § 5 Search log (C15)

- Editor, `Glob` `**/weapAsg/**/*drone*` under `Content\audio`: 10 files (`attack\drone_attack_1a..5a`, `.fev` and `.fsb`). QA, same pattern: the same 10 files.
- QA and Editor, `Glob` `**/weapAsg/**`, `abil_strae*`, `mob_*.fev`, `*traegis*`, `*hand2hand*`: the names in § 2 only. No `*traegis*` and no `*hand2hand*` file under `Content\audio` in either tree. `Glob` `**/*{Jaffa,Goauld,hand2hand,Hand2Hand}*` under `Content\audio`: no file in either tree.
- Editor, `Glob` `**/weapTau/**/heav*`: 6 files (`heavy_m2bro`, `heavy_m60`, `heavy_mk48m0`, `.fev` and `.fsb`). `Glob` `**/weapTau/heav/*`: 8 files in weapTau\heav (gatGun, heavy_m2bro, heavy_m60, heavy_mk48m0, .fev and .fsb); the glob heav* matches 6, gatGun does not. QA: none (`No files found`).
- Editor, `Glob` `**/weapTau/**/*hit*.fsb`: none. Editor `Glob` `**/abil_strae*`: 4 files. QA: 4 files of the same names.
- QA and Editor, `Glob` `**/*{vox,Vox,avatar}*`: QA 5 files, Editor 5 files (`avatars\animSFX_avatar.fev`, `_cmmn.fsb`, `_hm1.fsb`, `_hm2.fsb`, `_hm3.fsb`). No `*vox*` file name in either tree.
- QA and Editor, `Glob` `**/*HMn*`: none.
- `Grep` (case-insensitive) of the repo seeds (`db/resources`) for `sfx1` values matching `weap`, `mob_`, `melee`, `HM-`, `Hit`, `vox`, `avatar`, `KD_`: `mob_scav/s/attack` (sequence 3100, `db/resources/Events/Seed/scavdog_events.sql`), a ScavDog value (row M9, not in scope); and `exp_m67/atk/hit` (sequences 333, 1757, 1885, 1907, 1908 in `db/resources/Events/Seed/sequences_nvp.sql`), an explosion hit, not a firearm or drone hit, not used. No value names a `weapTau`, `weapAsg`, `abil_strae` or human vox bank.
- `Grep` of QA `GameplayEngine.ini` for `weapAsg|ashrakblade|drone_attack`: the five `ashrakblade` lines 116 to 120 only.

## Open items

- The `sfx1` value of each `recover` and `rebind` is an event path from the `.fev` ASCII strings (event names read; wave content not read). Where `db/resources` holds no row, § 4 says so and NM-E13 adds one. The body SequenceNames and KismetData of bodies 81 and 82 are not read in this name-only pass and NM-E13 must read them.
- The `mob_caDroneFlyer` candidate for M7 hit and death, and the `weapTau\heav` candidates for M1, need event-content reads before any of them is used. Those reads are package reads and are out of this packet.
- The `weapAsg` ini registration for M7 81 is a client-patch question, not an asset question.
- U2 (runtime log), U3 (item package), U4 (slot list) and U5 (BD-L3) remain open.
