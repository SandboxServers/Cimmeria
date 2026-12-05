# Ashrak appearance evidence (NM-D44)

Packet NM-D44. This collects every reference to the look of template 211 "Ashrak Assassin" that the repo and the original client tree hold, labels each one, and states the look Cimmeria ships today. It follows [ashrak.md](ashrak.md) (NM-D01) and [ashrak-weapon.md](ashrak-weapon.md) (NM-D20, Step 5).

**TEST ONLY / NOT TESTED LIVE.** Every result is a static read of the repo and of a copy of the original client files. No lab, no x64dbg, no running server. Nothing from the client tree is copied into the repo; client files are named by path, export and size only.

Owner decision OD-2 (2026-12-05): research first, keep the look. NM-D15 stays blocked on this packet and on NM-D44b.

## Result in one paragraph

The original client ships a complete male Ashrak armour package (`AR_G_Ashrak.upk`: boots, gloves, five heads with one masked head, legs, five torso textures). No other cooked package (map, body set, archetype, UI) refers to it, and no cooked or seed row ties any of its tiers to template 211 or to any NPC. A similar concept is not proof, so **no appearance change is proposed**. Template 211 keeps its current look (CURRENT CIMMERIA IMPLEMENTATION, below).

## Labels and search status

- Labels are the C2 set: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED.
- Here, ORIGINAL CLIENT VERIFIED means "read from the cooked client package bytes" (the QA build tree, see Method). It does not mean the client was run.
- Seed rows under `db/resources/` are CURRENT CIMMERIA IMPLEMENTATION, whatever their source. The seed is a reconstruction, not the original server database.
- Every search below is C15 `not-searched-exhaustively`, because only one client build was read (see "Not searched").
- No historical third-party evidence is used. The evidence package and its Ashrak images Y-C010..012 ([intake-add5.md](../intake-add5.md) lines 55 and 59, C18: third-party) belong to NM-D44b and were not opened.

## Method and tools

- Client tree read: a copy of `..\SGW\Stargate Worlds-QA\Working\SGWGame` (CookedPC 5,493 files, 5,472 MB), copied to the session scratchpad. Logs, ScreenShots and Cache were left out. The original tree was only read.
- Second tree: `..\SGW\Client\game\Working\SGWGame`. `AR_G_Ashrak.upk` has the same SHA-256 in both trees: `4257E212EF20F728B5047F217F8E0218F647681A83627FA4361C5BC0C0B9F973`, 3,224,387 bytes. The rest of the second tree was compared by name and size only.
- Parser: `tools/upk_parser.py` (Python `PackageReader`), with throwaway decoders in the scratchpad (not committed) for the `BodyComponent` struct arrays.
- Parser validation before use: on a copy of `WP-Goauld.upk` (373,747 bytes, Epic 486 / licensee 8, 68 exports), exports 0-4 read as `WP_AshrakBlade_1A..5A` and export 5 as `WP_Ribbon_Elec_1A`, matching [ashrak-weapon.md](ashrak-weapon.md).
- Package sweep: all 5,488 `.upk`, `.umap` and `.u` files in the copied tree parsed with 0 errors. The query was the case-insensitive regex `ashrak` over each package's name table, import table and export paths.
- Repo sweep: case-insensitive `ashrak` over `db/resources/` seeds and the campaign docs.

Export numbers below are 0-based.

## The current look (CURRENT CIMMERIA IMPLEMENTATION) and that it stays

Template 211, `db/resources/Entities/Seed/entity_templates.sql` line 875:

- body set `BS_GoauldMale.BS_GoauldMale`, `skin_tint` -1772406528, `weapon_item_id` NULL;
- components: `BS_GoauldMale.BS_GM_Boots_00`, `BS_GM_Hair_03`, `BS_GM_Hands_00`, `BS_GM_Head_00`, `BS_GM_Legs_00`, `BS_GM_Torso_00`, and `WP-Goauld.WP_Ribbon_Elec_1A`.

That is the base Goa'uld male body (base boots, hands, head, legs and torso, hair style 03) with the Electricity ribbon device. No `AR_G_Ashrak` part is listed.

- Template 1397 "Ashrak Assassin Test Variant" (`entity_templates.sql` line 877) has the same body and components, at level 1.
- Template 1536 (`db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql` line 372) mirrors 211 for the debug-area lineup.

**This look stays.** NM-D44 proposes no change to these rows (acceptance D44-2). A change needs ORIGINAL CLIENT VERIFIED evidence that ties a specific body set or component list to template 211 or to the Ashrak NPC, and no such evidence was found.

## Reference register

### Client tree (ORIGINAL CLIENT VERIFIED, QA build, C15 not-searched-exhaustively)

| # | Reference | What it holds | Label | Ties to 211? |
|---|---|---|---|---|
| A1 | `CookedPC\Packages\Character\AR_G_Ashrak.upk` | 142 exports, 18 imports, 278 names. Male Ashrak armour set (A2-A6) | ORIGINAL CLIENT VERIFIED | No |
| A2 | Exports 0-4 `AR_GM_AB1_AH100`, `AR_GM_AB2..5_AH200..500` | Boots. Slot `Boots`, mesh `GM_Ashrak_boots100` for all five tiers | ORIGINAL CLIENT VERIFIED | No |
| A3 | Exports 5-9 `AR_GM_AG1..5_AG100..500` | Gloves. Slot `Hands`, mesh is the body set's own `BS_GM_Base_Hands` (no Ashrak glove mesh) | ORIGINAL CLIENT VERIFIED | No |
| A4 | Exports 10-14 `AR_GM_AH1_AH100`, `AR_GM_AH2..5_AH200..500` | Heads. AH1 uses `GM_Ashrak_Head100` on slots `FaceMask` and `Face` and sets the `Face` material to `BS_GM_Head00_MI`. AH2-AH5 use `GM_Ashrak_Head200..500` on slot `Face` only | ORIGINAL CLIENT VERIFIED (slots); the mask reading of AH1 is STRONGLY INFERRED from the slot name `FaceMask` | No |
| A5 | Exports 15-19 `AR_GM_AL1_AL100`, `AR_GM_AL2..5_AL200..500` | Legs. All use `GM_Ashrak_Leg100`. AL1 on slot `Legs`; AL2-AL5 on `LegsPants` (UV slot `legs`) and set the `Legs` material to `BS_GM_Base_Legs00_MI` | ORIGINAL CLIENT VERIFIED | No |
| A6 | Exports 20-24 `AR_GM_AT1..5_AT100..500` | Torso. No mesh: only a `TorsoShirt` material override, `Ashrak_torso100_MI` .. `Ashrak_torso500_MI` | ORIGINAL CLIENT VERIFIED | No |
| A7 | A2-A6 common fields | Each `BodySetList` holds one entry, `BS_GoauldMale`; `Priority` 100 | ORIGINAL CLIENT VERIFIED | No |
| A8 | Exports 25-53 (MaterialInstanceConstant) | `Ashrak_feet/hands/Head/legs/torso###` and female `(F)` instances, on parent materials `Character_D-S-N-T_Tint` and `Character-Mask_DaOM-S-N-T_Tint` | ORIGINAL CLIENT VERIFIED | No |
| A9 | Exports 54-67 (SkeletalMesh) | `GM_Ashrak_boots100`, `GM_Ashrak_Head100..500`, `GM_Ashrak_Leg100`, and the female meshes `GF_Ashrak_Boots100`, `GF_Ashrak_Head100..500`, `GF_Ashrak_Leg100` | ORIGINAL CLIENT VERIFIED | No |
| A10 | Exports 68-141 (Texture2D) | `Ashrak_*` diffuse, normal, specular and mask textures. Named only; not copied or viewed | ORIGINAL CLIENT VERIFIED | No |
| A11 | Female parts in A1 | Female meshes and materials exist, and `BS_GoauldFemale` is imported, but there is **no female `BodyComponent`**: every BodyComponent in the package is male (A2-A7) | ORIGINAL CLIENT VERIFIED | No |
| A12 | `CookedPC\Packages\Weapons\WP-Goauld.upk` exports 0-4 | `WP_AshrakBlade_1A..5A`, the five Ashrak blades (weapons, not the look of the body) | ORIGINAL CLIENT VERIFIED | No (211 holds the ribbon, export 5) |
| A13 | `KD_WP-Goauld.upk` | Kismet sequences `GA-Sing`, `Hit`, `HitCrit`, `HitCrit2x`, `HitGlance`, `HitMiss` and `Recoil` for `AshrakBlade_1A..5A` | ORIGINAL CLIENT VERIFIED | No |
| A14 | `Content\audio\weapGoa\melee\ashrakblade_1a..5a.fev` / `.fsb` | Blade sound banks (fev 3,344 bytes each) | ORIGINAL CLIENT VERIFIED | No |
| A15 | Every other package | No map (`.umap`), body set, archetype, UI or script package names, imports or exports anything matching `ashrak`. No package imports from `AR_G_Ashrak` | ORIGINAL CLIENT VERIFIED (name, import and export tables only) | Negative result |

What A15 means:

- No cooked map places an Ashrak with a costume, and no body set or archetype bundles the Ashrak parts.
- No cooked UI image, icon or concept image is named for the Ashrak in CookedPC.
- The sweep read name, import and export tables. It did not decompress and search property values for strings such as component names stored as text. A map that names a component only inside a string property would be missed. That is one reason the status stays `not-searched-exhaustively`.

### Repo (CURRENT CIMMERIA IMPLEMENTATION unless stated)

| # | Reference | What it holds | Label | Ties to 211? |
|---|---|---|---|---|
| R1 | `entity_templates.sql` lines 875 and 877; `entity_templates_debug_area_lineup.sql` line 372 | Templates 211, 1397, 1536: base `BS_GoauldMale` parts plus `BS_GM_Hair_03` and the Elec ribbon (see "The current look") | CURRENT CIMMERIA IMPLEMENTATION | Yes, this is 211 |
| R2 | `db/resources/Visuals/Seed/body_components.sql` (30 matches) | Rows for all 25 `AR_G_Ashrak.AR_GM_*` components and the blades, e.g. line 189 (AL1, slot `Legs`), line 2129 (AB1, slot `Boots`) | CURRENT CIMMERIA IMPLEMENTATION | No |
| R3 | Same file, body sets and meshes on those rows | Each row lists **both** `BS_GoauldMale` and `BS_GoauldFemale` and pairs a `GM_` with a `GF_` mesh. The client package lists only `BS_GoauldMale` (A7) and has no female BodyComponent (A11). The female half of these rows is RECONSTRUCTED; it is not in the client package | RECONSTRUCTED (female half) | No |
| R4 | Same file, AT rows (lines 217, 449, 1101) | Slots `{}` and meshes `{}`. Matches A6: the torso is a material override, not a mesh | CURRENT CIMMERIA IMPLEMENTATION, consistent with A6 | No |
| R5 | `db/resources/Visuals/Seed/body_component_visuals.sql` | The 25 male Ashrak rows (five slots, five tiers), e.g. AL2 line 115 (`LegsPants`, `GM_Ashrak_Leg100`), AH1 line 335 (`FaceMask`, `GM_Ashrak_Head100`); see [ashrak.md](ashrak.md) | CURRENT CIMMERIA IMPLEMENTATION, consistent with A2-A6 | No |
| R6 | `db/resources/Visuals/Seed/skeletal_meshes.sql` (14 matches) | `AR_G_Ashrak.GM_Ashrak_*` and `GF_Ashrak_*` mesh rows, e.g. line 817 (`GM_Ashrak_Head100`), line 1157 (`GM_Ashrak_Leg100`) | CURRENT CIMMERIA IMPLEMENTATION, consistent with A9 | No |
| R7 | `db/resources/Items/Seed/items.sql` (27 matches) | Blade items 5094-5124 (`Rak'tel` .. `Rak'nor'esh`, `visual_component` `WP-Goauld.WP_AshrakBlade_1A..5A`) and item 2851 "Ashrak Symbiote" (line 648, icon `IconMissing`). No item names an `AR_G_Ashrak` armour component | CURRENT CIMMERIA IMPLEMENTATION | No |
| R8 | `db/resources/Texts/Seed/texts.sql` line 54574 | name_id 7751 `DN_Mb_Harset_Ashrak_Pvt_42-45_Fac` = "Ashrak Assassin". The moniker places the original NPC on Harset at levels 42-45; it says nothing about the look | CURRENT CIMMERIA IMPLEMENTATION | Name only |
| R9 | `texts.sql`, other NPC names | "Certus' Kull Ashrak" 7778, "SGC Ra Ashrak" 7891, "Ashrak" 7945, "Ashrak Ambusher" 8076, "Ashrak Informant" 8290, "Ra's Ashrak" 8297; empty texts 8148, 8852, 20160 (`NPC_Mob_Harset_RaAshrak_FG_NAME`) | CURRENT CIMMERIA IMPLEMENTATION | No (other NPCs) |
| R10 | `texts.sql` line 40626 `DN_Pet_Ashrak_Tier_1` (empty); line 36233 ability 2825 "Summon Ashrak" | A pet tier name with no text; see `docs/analysis/pets/research/content-inventory.md` line 170 | CURRENT CIMMERIA IMPLEMENTATION | No |
| R11 | `db/resources/Missions/Seed/mission_steps.sql` lines 2394, 2396 (mission 1573, disabled), 4478 (mission 395), 4610 (mission 414) | "Kill the Ashrak that Ra sent to eliminate you", "Take the Ashrak's knife as your own", "Defeat Ra's Ashrak Goa'uld, Icarus" | CURRENT CIMMERIA IMPLEMENTATION | No look described |
| R12 | `db/resources/Dialogs/Seed/dialog_screens.sql` (16 matches), e.g. lines 17559, 24976, 25012 | Lore lines: Ra's Ashrak are "remarkably stealthy", "highly trained assassins equipped with the latest Goa'uld technology", "Ra's huntress Ashrak" | CURRENT CIMMERIA IMPLEMENTATION | No look described; "huntress" points at a female Ashrak, not at 211 |
| R13 | [ashrak.md](ashrak.md) (NM-D01) and [ashrak-weapon.md](ashrak-weapon.md) Step 5 (NM-D20) | The armour tier for 211 is UNRESOLVED; owner options a/b/c; tier-3 item 4476 is only a weak hint | as labelled there | No |

## Answers

1. **Body set.** The only body set any Ashrak reference names is `BS_GoauldMale` (A7, R1). Template 211 already uses it. ORIGINAL CLIENT VERIFIED for the armour package; CURRENT CIMMERIA IMPLEMENTATION for 211.
2. **Mesh names.** `GM_Ashrak_boots100`, `GM_Ashrak_Head100..500`, `GM_Ashrak_Leg100` (A9). Their link to 211 is UNRESOLVED.
3. **Textures.** `Ashrak_*` Texture2D exports 68-141 in A1, named only (A10). Their link to 211 is UNRESOLVED.
4. **Cooked concept or UI images.** None named for the Ashrak in CookedPC (A15). ORIGINAL CLIENT VERIFIED negative, `not-searched-exhaustively`. Images outside the client (Y-C010..012) are NM-D44b's.
5. **Mission and dialog text.** Lore only (R11, R12). No text describes the armour, the mask or a tier.
6. **Which tier, and whether 211 wore any armour at all.** UNRESOLVED. That `AR_G_Ashrak` exists and is male-only fits the idea of a male Ashrak NPC wearing it (STRONGLY INFERRED at best). That is a similar concept, not proof, and it does not pick a tier.

## Not searched (why the status is not-searched-exhaustively)

- Any client build other than the QA build (the second tree was compared by name, size and one hash).
- String and property values inside decompressed map and Kismet packages (only name, import and export tables were swept).
- `CookedData*.pak` and the client Lua for component names stored as text.
- Retail spawn data or original server data (not in the repo).
- The third-party evidence package and its images (NM-D44b, blocked).

## Hand-off

- NM-D15 stays blocked. Nothing here changes D15-F1 or the owner options in [ashrak-weapon.md](ashrak-weapon.md).
- NM-D44b (workbooks and images Y-C010..012) may add historical evidence. Under OD-2 that evidence would still have to meet the bar in "The current look" before any row changes.
- R3 (female body sets on the `AR_G_Ashrak` seed rows) is a seed reconstruction the client does not support. It does not affect template 211, so it is recorded here and not changed.
