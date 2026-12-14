# Jaffa armour catalogue (NM-J16)

Type: research record (analysis). Packet NM-J16, Addendum 8 wave J1b. Input to D-NM107
([addendum-8-gate.md](../addendum-8-gate.md)). It covers the 27 Jaffa armour packages, the three material-only sets
and the named-character components in `NPC_Jaffa`. Static package reads plus a seed read; nothing here was observed on a
live client. Export numbers are 0-based `tools/upk_parser.py` indexes. Seeds were read at commit `93fd81794`.

## Sources and hashes

The local client copy was read once. Each package was copied to a scratch directory and the copy was parsed; the copy and
the original hashed the same. The hashes equal the NM-J02 build-identity record (J0 packet NM-J02; `worknotes/nm-j02-build-identity.md`, on main).

| # | Client file | Bytes | SHA-256 |
|---|---|---|---|
| 1 | `SGWGame/CookedPC/Packages/Character/AR_J_Apophis.upk` | 3911667 | `D95BA2A5F973D791D6A6FCC0CF294FC53A9807E02D5EAAB4DE5CD6D5F594DBF8` |
| 2 | `SGWGame/CookedPC/Packages/Character/AR_J_Asian.upk` | 2102277 | `0EE1A949A19BBE3050FADBD5AB3EEA1CB309890DE6637EC95A2278F88E0FD421` |
| 3 | `SGWGame/CookedPC/Packages/Character/AR_J_Bull.upk` | 1436527 | `D00C3A28FE6FBF4C84D7C926B43C5A71DB771FD811909CF871427AB6B4B7557F` |
| 4 | `SGWGame/CookedPC/Packages/Character/AR_J_Cat.upk` | 1768799 | `BC213965E9CF2C87F12DA435DA07F82497325B20B7476B9F362BD3F362FAB312` |
| 5 | `SGWGame/CookedPC/Packages/Character/AR_J_Cobra.upk` | 1597467 | `1CE697A6AC4FAD875B75E021BD697A9468A4BF079CFE143F2551D854F6485B7C` |
| 6 | `SGWGame/CookedPC/Packages/Character/AR_J_Croc.upk` | 2188149 | `480E0799C6B15C078BFB221468D254BB579414F2420598BD56B558F4BE2C9C96` |
| 7 | `SGWGame/CookedPC/Packages/Character/AR_J_Demon.upk` | 1976328 | `877D46D67C76691669FCE4D889C0FCE1F68155F2BC5CC025431E2C7795D8A103` |
| 8 | `SGWGame/CookedPC/Packages/Character/AR_J_Dragon.upk` | 1874040 | `903BA137E4129BCA1741835F1C4E7CD030E44E1BDB3083AD448C864A9F41594D` |
| 9 | `SGWGame/CookedPC/Packages/Character/AR_J_Eagle.upk` | 1923961 | `3BA684DEAAD313FA5E2DE24B775BF9B990AE24C1CBE7A6CF1BF60AD3FEEEF3E5` |
| 10 | `SGWGame/CookedPC/Packages/Character/AR_J_Falcon.upk` | 1983633 | `948D7AE2D31C592627AF76C2EB428065738655BEE2B1F17EDFD5B8CF24085B0B` |
| 11 | `SGWGame/CookedPC/Packages/Character/AR_J_Horse.upk` | 1875589 | `D1EE586FE724DB9B24BA92DC93183509C95CF141DBF6845B27B4228935C831DB` |
| 12 | `SGWGame/CookedPC/Packages/Character/AR_J_Horus.upk` | 781595 | `98C00A7BFA2ED5F849D8713223DDC7320A48B6F347A86CDF81152A3795C6FC9D` |
| 13 | `SGWGame/CookedPC/Packages/Character/AR_J_Hyena.upk` | 2239653 | `8F2EB2974F8A3A70DA5E2A4BA5176D71229C009B64579BB820E9CE5C4C125AC8` |
| 14 | `SGWGame/CookedPC/Packages/Character/AR_J_Jackal.upk` | 1588657 | `FBC0563D65447E5AF7B4CFEF644C3B4B365621E7349C204B11952AFFECAEED97` |
| 15 | `SGWGame/CookedPC/Packages/Character/AR_J_Jaffazon.upk` | 1948151 | `2DB899204FB669FFFD763A2AC26D8C05FAF4021ED3418405F42A3F27FF6139EB` |
| 16 | `SGWGame/CookedPC/Packages/Character/AR_J_Mayan.upk` | 2048348 | `8BEA2869C3A695ECD22DA4CBBD2B6201CADD9092584C01588568AB61AD44FF97` |
| 17 | `SGWGame/CookedPC/Packages/Character/AR_J_Morgan.upk` | 1022964 | `B79DD67E32900288725F1D4FEAA2A013BBAD51D22ECA7F653137504D1C334D95` |
| 18 | `SGWGame/CookedPC/Packages/Character/AR_J_Morrigan.upk` | 1649206 | `4ECCAF3DF051B2050AE090689D500030E44C3428076B46E37963DB46F26CA96A` |
| 19 | `SGWGame/CookedPC/Packages/Character/AR_J_Naga.upk` | 2358438 | `6A11573B0C071ABC36D2D9C62DCCEB32F28CF878FF393A5E15E7B8B9ED781202` |
| 20 | `SGWGame/CookedPC/Packages/Character/AR_J_Praxis.upk` | 3010716 | `0DDF566A05A9BD7F5F22DF7411B9D89215DECC7322BDE7012DB28F7A4EE99D74` |
| 21 | `SGWGame/CookedPC/Packages/Character/AR_J_Ra.upk` | 5722747 | `CFB1CD46C47B5911C93B1F1AE710349C746B9C2C73F07742DC0A81C70C88725D` |
| 22 | `SGWGame/CookedPC/Packages/Character/AR_J_Standard.upk` | 2011126 | `EF7CD72C3B0A4DB695FF80B207AFD78712FD162872E64565074DB30BF4E58FE2` |
| 23 | `SGWGame/CookedPC/Packages/Character/AR_J_Svarog.upk` | 2499192 | `711C87E6E8C3D56ECD4653207E305AB456467F6D9FA55F1116827618D6DB6A48` |
| 24 | `SGWGame/CookedPC/Packages/Character/AR_J_Tiki.upk` | 1659039 | `AC682403CD835253CD5BA719866A655B5EE1CBD39DE5F02DD7C235719707BA29` |
| 25 | `SGWGame/CookedPC/Packages/Character/AR_J_Unas.upk` | 2987000 | `134FA2B4247C6CE2872960AF8487E875C6A6EE628EF750DAB30A8A519A08A23C` |
| 26 | `SGWGame/CookedPC/Packages/Character/AR_J_Viking.upk` | 1854058 | `834A8B28950FD334160273F5EDD59AB77C3E334FC36C0E16BEC6CDBD023B0ED4` |
| 27 | `SGWGame/CookedPC/Packages/Character/AR_JF_Clothing00.upk` | 2374016 | `8D76BA59710499BEFAC33BC6244900B2988B4FC30DEA30A1D0412373BA304B59` |
| 28 | `SGWGame/CookedPC/Packages/Character/NPC_Jaffa.upk` | 323289 | `17B9135AE7B94BD361A5F0A7AC8856E5FB8511C2871E66F83DA80FEC759C4552` |

Repo sources: `db/resources/Entities/Seed/entity_templates*.sql` (every template that names a Jaffa component),
`db/resources/Items/Seed/items.sql`, `db/resources/Archetypes/Seed/char_creation_choices.sql`,
[re/twilla-slot-links.md](../re/twilla-slot-links.md) (variant selector), [audit/jaffa-set390.md](../audit/jaffa-set390.md)
and [audit/jaffa.md](../audit/jaffa.md) (template roles).

## How a component is built

ORIGINAL CLIENT VERIFIED (package tags). Each `BodyComponent` holds a `BodyVisuals` array; each element (a variant) has
`BodySetList`, `Priority`, `CompositeMeshes` (skeletal mesh plus `BodyUVs` slot and optional `OverrideMaterial`),
`CompositeMaterials` (slot material swaps), `BodySockets`, `BodyParticles`, `BodySounds` and `KismetData`. No level,
tier or rank field exists in any decoded component.

ORIGINAL CLIENT VERIFIED (static, [re/twilla-slot-links.md](../re/twilla-slot-links.md) line 113): the client draws the
first variant whose `BodySetList` contains the pawn's body set (`pawn+0x3c0`); an empty list never matches and a
component with no match is skipped.

Decoder note: an earlier pass of this packet read an 8-byte component header and saw only the first variant, which made
most components look male-only. With the 4-byte header the twilla note records, every variant decodes. The tallies
below come from the corrected pass.

## Body-set coverage (all 267 components)

ORIGINAL CLIENT VERIFIED.

| Variant pattern | Components | Where |
|---|---|---|
| Male + Female | 193 | every component of the 20 regular style packages and of `AR_JF_Clothing00`, except the rows below |
| Female + Male (female first) | 8 | all of `AR_J_Jackal` |
| Male + Female with an empty female variant | 22 | `AR_J_Ra` `AR_JM_R*` (the female variant lists `BS_JaffaFemale` and draws nothing) |
| Male only | 13 | `AR_J_Ra` `AR_Ra_*` (10), `NPC_Jaffa` Bratac head (1), Teal'c hands and head (2) |
| Female only | 29 | all 23 of `AR_J_Jaffazon`, the 6 Mohkatan components in `NPC_Jaffa` |
| `BS_RaJaff` only | 1 | `AR_J_Ra` #32 `BC_RaJaffa` (FName number 501, seed name `BC_RaJaffa_500`) |
| Null male entry + Female | 1 | `AR_JF_Clothing00` #4 `AR_JM_JT1_JT100` (the male variant's list holds a null; a male body never matches) |

The `AR_JM_` prefix on almost every component name says nothing about sex: the female templates name the same
components and get their female variant. STRONGLY INFERRED consequence: a missing female variant does not explain the
female display question NM-E11 for any template in the seeds. The one gap would be a female Ra, and no female template
uses Ra.

## Package catalogue

ORIGINAL CLIENT VERIFIED for counts, slots and mesh families. "Templates today" is CURRENT CIMMERIA IMPLEMENTATION
(seeds; the kit rows 82 to 139 are EARLIEST LEGACY DATA per [audit/jaffa-set390.md](../audit/jaffa-set390.md)).
Lineup = DebugArea Visual Lineup rows 1452 to 1524 (`entity_templates_debug_area_lineup.sql`), a display use, not combat.
Slot letters: B boots, G gloves or bracers, H helmet, L legs or skirt, T torso.

| Package | BC | MIC | SkelMesh | Mesh family (M / F) | Templates today (male; female) |
|---|---|---|---|---|---|
| `AR_J_Asian` | 8 | 10 | 15 | `JM_Asn_*300` / `JF_Asn_*300` | 83; 112; lineup 1456, 1497 |
| `AR_J_Bull` | 7 | 7 | 14 | `JM_Bull_*` / `JF_Bull_*` | 82; 113; lineup 1455, 1498 |
| `AR_J_Cat` | 9 | 13 | 14 | `JM_Cat_*300` / `JF_Cat_*300_F` | 84; 114; lineup 1457, 1499 |
| `AR_J_Cobra` | 8 | 8 | 17 | `JM_Cobra_*300` / `JF_Cobra_*300_F` | 85; 115; lineup 1458, 1500 |
| `AR_J_Croc` | 7 | 13 | 16 | `JM_Crc_*500` / `JF_Crc_*500_F` | 86; 116; lineup 1459, 1501 |
| `AR_J_Demon` | 5 | 14 | 18 | `JM_Dem_*500` / `JF_Dem_*500_F` | 87; 117; lineup 1460, 1502 |
| `AR_J_Dragon` | 12 | 12 | 17 | `JM_Adr_*400` / `JF_Adr_*400` (part letter A) | 88; 118; lineup 1461, 1503 |
| `AR_J_Eagle` | 5 | 10 | 16 | `JM_Eag_*500` / `JF_Eag_*500` | 89; 119; lineup 1462, 1504 |
| `AR_J_Falcon` | 11 | 12 | 20 | `JM_Fal_*200` / `JF_Fal_*200_F` | 90; 120; lineup 1463, 1505 |
| `AR_J_Horse` | 10 | 10 | 16 | `JM_Hor_*300` / `JF_Hor_*300_F` | 91; 121; lineup 1464, 1506 |
| `AR_J_Hyena` | 8 | 14 | 22 | `JM_Hye_*400` / `JF_Hye_*400` | 92; 122; lineup 1465, 1507 |
| `AR_J_Jackal` | 8 | 12 | 16 | `JF_Jac_*200` / `JM_Jac_*200` | 93, 1343; 123; lineup 1466, 1508 |
| `AR_J_Jaffazon` | 23 | 17 | 6 | female only, `JZN_*` (5 torso, 3 pants, 3 glove looks) | none |
| `AR_J_Mayan` | 9 | 10 | 20 | `jm_may_*400` / `jf_may_*400` | 94; 124; lineup 1467, 1509 |
| `AR_J_Morrigan` | 6 | 11 | 15 | `JM_Mor_*200` / `JF_Mor_*200_F` | 95; 125; lineup 1468, 1510 |
| `AR_J_Naga` | 8 | 11 | 16 | `JM_Nag_*400` / `JF_Nag_*400` | 96; 126; lineup 1469, 1511 |
| `AR_J_Praxis` | 23 | 20 | 28 | two sets: `P*` (`JM/JF_Praxis_*`), `D*` (`JM/JF_DB_*`, `PraxisDB_*` MICs) | P: 97, 159, 160, 163, 189, 200, 201, 209, 221, 351, 352, 1371, 1380, 1381; D: 98; female P 128, D 127; lineup 1470, 1471, 1486 to 1488, 1492, 1494, 1512, 1513 |
| `AR_J_Ra` | 33 | 26 | 22 | `Ra_*` (no sex prefix); `BC_RaJaffa` whole-body `Ra` mesh, `BS_RaJaff` body set, PhysicsAsset | 99, 142, 143, 144, 202 to 205, 1406; lineup 1472, 1483, 1484, 1489, 1490; `BS_RaJaff` 1495 |
| `AR_J_Standard` | 8 | 12 | 22 | `JM_*100` / `JF_*00`; `Z*` pair `JM/JF_Std_Boots`, `_Bracers` | 34, 35, 100, 206 to 208, 440 to 442, 444, 1310 to 1313, 1333, 1340, 2306, 2307, 2309, 63808, 63831 to 63842, 63861; 129; lineup 1453, 1473, 1491, 1493, 1514 |
| `AR_J_Svarog` | 8 | 21 | 26 | `JM_Sva_*20x` / `JF_Sva_*20x` | 101, 1342; 130; lineup 1474, 1515 |
| `AR_J_Tiki` | 7 | 8 | 14 | `JM_Tik_*500` / `JF_Tik_*500` | 102; 131; lineup 1475, 1516 |
| `AR_J_Unas` | 16 | 19 | 32 | `BS_Unas_*`, `Unas_*` / `Unas_*_F` | 105 to 110; 132 to 137; lineup 1476 to 1481, 1517 to 1522 |
| `AR_J_Viking` | 8 | 11 | 19 | `JM_Vik_*400` / `JF_Vik_*400` | 111; 138; lineup 1482, 1523 |
| `AR_JF_Clothing00` | 11 | 7 | 14 | Council (`CH`, `CT`), base-body (`JB`, `JL`, `JT`), Prisoner (`P*`), Sholva (`S*`) | 59, 63801 (with Bratac head); 139; lineup 1454, 1524 |
| `AR_J_Apophis` | 0 | 12 | 0 | materials only | none |
| `AR_J_Horus` | 0 | 9 | 0 | materials only | none |
| `AR_J_Morgan` | 0 | 11 | 0 | materials only | none |

Other facts, ORIGINAL CLIENT VERIFIED: `AR_J_Falcon` components carry an `AnimationSet` entry and import
`JM_Animation`; `AR_J_Demon` holds a MIC named `DELTE_ME`; `AR_J_Ra` repeats each `AR_Ra_*` name twice (different FName
numbers), one plain and one scarred or crystal-backpack look (`Ra_Crystals` socket, `Straegis-Crystals_MI`).
`AR_JF_Clothing00` imports `AR_H_Clothing00`. The Prisoner boot and pants components use the male mesh in both variants.

CURRENT CIMMERIA IMPLEMENTATION: `items.sql` names components from 18 of these packages (player armour items);
`char_creation_choices.sql` names three `AR_J_Standard` components in six rows. No seed names `AR_J_Apophis`, `AR_J_Horus`,
`AR_J_Morgan` or `AR_J_Jaffazon` in a template or item.

## Material-only sets

ORIGINAL CLIENT VERIFIED: `AR_J_Apophis`, `AR_J_Horus` and `AR_J_Morgan` hold only `MaterialInstanceConstant` and
`Texture2D` exports. Every MIC's parent is a generic character master material (`Character_D-S-N-T_Tint` or
`Character-Mask_DaOM-S-N-T_Tint`), so the parent does not name the mesh it was made for.

- `AR_J_Apophis`: 12 MICs, `Apophis-*_MI` (Armor, Body-Armor, Foot-Armor, Hand-Armor, Helmet, Leg-Armor, Mantle, Skirt),
  with `-F` copies of Body-Armor, Hand-Armor, Leg-Armor and Skirt. No package in this set has `Apophis` meshes.
- `AR_J_Horus`: 9 MICs, `Horus-*_MI` (Armor, Belt, Boots, Buckle, Gauntlets, Helmet, Pauldron, Sash, Skirt).
- `AR_J_Morgan`: 11 MICs whose names are identical to the 11 MIC names in `AR_J_Morrigan` (`JM_Mor_*200_MI`,
  `JF_Mor_Pauldron200_MI`, `JF_Mor_Torso200_MI`). STRONGLY INFERRED: an alternate material set for the Morrigan meshes,
  a recolour of the same armour.

No component in the 28 packages read references these MICs. UNRESOLVED: what, if anything, applied them in 2009. No client
evidence links them to a template, a spawn or an item.

## Original combinations versus RECONSTRUCTED ones

ORIGINAL CLIENT VERIFIED: the client defines each component, meaning one slot's pieces such as `AR_JM_BT1_BT100BS100` =
Bull torso plus shoulder pads. None of the 28 packages read holds a table saying which template, NPC or rank wore which
set of components. STRONGLY INFERRED: the per-template choice of one component per slot lived on the server, as it does
in the seeds. So:

- Every component listed above is original data.
- Every per-template combination in the seeds is EARLIEST LEGACY DATA (Project Giza seeds), not client data. Where the
  combination is all that is known, the template's original look is UNRESOLVED.
- STRONGLY INFERRED: the suffix chain in a name (`ST100`, `ST100SS100`, `ST100SS100SP100`) adds one piece per step, and
  the seeds give lieutenants the longer chains (159 `PT100PT101PC100PS100` versus 160 `PT100`). That is a role choice in
  legacy data. Neither the client nor this read ties chain length to level; NM-J16 treats armour complexity as no level
  indicator, per the D-NM107 wording.

Components no template uses today (CURRENT CIMMERIA IMPLEMENTATION), the pool a RECONSTRUCTED combination would draw on:

| Package | Unused components (`AR_JM_` omitted) |
|---|---|
| Bull | `BL1_BS100BT100` |
| Cat | `CG1_CG100`, `CH1_CH100`, `CT1_CT100` |
| Cobra | `CL1_CS100`, `CL1_CS100CT100`, `CT1_CT100` |
| Croc | `CL1_CS100`, `CT1_CT100` |
| Dragon | `AG1_AB100`, `AG1_AG100`, `AH1_AH100`, `AL1_AS100`, `AL1_AS100AT100`, `AT1_AT100`, `AT1_AT100AS100` |
| Falcon | `FG1_FB100`, `FG1_FG100`, `FL1_FS100`, `FT1_FT100`, `FT1_FT100FP100`, `FT1_FT100FS100` |
| Horse | `HG1_HB100`, `HG1_HG100`, `HH1_HH100`, `HT1_HT100`, `HT1_HT100HP100` |
| Hyena | `HG1_HG100`, `HL1_HS100HB100`, `HT1_HT100HS100` |
| Jackal | `JL1_JS100`, `JT1_JT100`, `JT1_JT100JS100` |
| Jaffazon | all 23 |
| Mayan | `ML1_MB100MS100`, `ML1_MB100MT100`, `MT1_MT100`, `MT1_MT100MS100` |
| Morrigan | `MT1_MT100` |
| Naga | `NG1_NG100`, `NL1_NT100`, `NT1_NT100` |
| Praxis | `DL1_DL100`, `DL1_DL100DB100`, `DL1_DL100DT100`, `DT1_DT100`, `DT1_DT100DT100`, `PG1_PB100`, `PG1_PG100`, `PL1_PL100`, `PT1_PC100`, `PT1_PT100PT101PC100`, `PT1_PT101` |
| Ra | `RH1_RH102`, `RH1_RH103` (scarred and plain face), `RL1_RS100RB100RS100`, the 6 `RL1_RS101*`/`RS102*` legs, `RT1_RT100RP100`, `RT1_RT101`, `RT1_RT101RP100`, `RT1_RT102`, `RT1_RT102RP100`, all 10 `AR_Ra_*` |
| Standard | `ZB1_ZH100`, `ZG1_ZG100` |
| Svarog | `SG1_SG100SB100SB101`, `SL1_SL100SB100SB101`, `ST1_ST100SB100` |
| Tiki | `TL1_TS100`, `TT1_TT100` |
| Unas | `UB1_UH101` (militia boots), `UG1_UG100UB100` (militia bracer) |
| Viking | `VG1_VG100`, `VL1_VS100`, `VT1_VT100VS100` |
| `AR_JF_Clothing00` | `JT1_JT100`, `PB1_PH100`, `PL1_PL100`, `PT1_PT100`, `SB1_MH100`, `SL1_ML100`, `ST1_MT100` |

PROPOSAL (RECONSTRUCTED, for D-NM107). Each line would need the decision before any seed change:

1. Female templates 112 to 138 keep their current components. Each already has a female variant, so no reconstruction
   is needed to give them a female look. RECOMMENDED: no change; settle NM-E11 by a live look instead.
2. `AR_J_Jaffazon` is the only female-authored Jaffa armour, and nothing uses it. A RECONSTRUCTED female kit (for
   example torso `JT1_JT10x[JP100]`, legs `JL1_JL10xJS100[JB100][JT100]`, gloves `JG1_JG10x`, boots `JB1_JH100`)
   could dress female templates whose original look is unknown. Female body set only; a male template would draw
   nothing.
3. Ra variants: `RT1_RT101`/`RT102`, `RH1_RH102`/`RH103` and `RL1_RS101*`/`RS102*` (scar and face materials) could
   tell apart Ra templates 99, 142 to 144 and 202 to 205, which today share near-identical sets. Male only.
4. `AR_Ra_*` (two looks per slot) and `AR_J_Standard` `Z*` boots and bracers are complete alternates with no user.
   Whether they were 2009 NPC sets or player-item sets is UNRESOLVED.
5. STRONGLY INFERRED: Apophis, Horus and Morgan cannot be reached from the server: no component in the 28 packages read references their MICs (other packages were not searched), and a template can
   only name components. Using them needs new or patched cooked components, a client patch and a maintainer decision.
   Not proposed.

## `NPC_Jaffa` named-character components

ORIGINAL CLIENT VERIFIED (package), CURRENT CIMMERIA IMPLEMENTATION (template users).

| # | Component | Body set | Content | Templates |
|---|---|---|---|---|
| 0 | `AR_JM_Bratac_Head_BC` | Male | `NPC_JM_Bratac_Head00` | 59, 63801, lineup 1454 (with `AR_JF_Clothing00` Council robe) |
| 5 | `AR_JM_Tealc_Hands_BC` | Male | base hands + `NPC_JM_Tealc_Hands00_MI` | 30, 63802, lineup 1452 |
| 6 | `AR_JM_Tealc_Head_BC` | Male | `NPC_JM_Tealc_Head00` | 30, 63802, lineup 1452 |
| 1 to 4, 7 | Mohkatan Gloves, Helmet, Legs, Torso, Boots | Female | imports of the female Falcon meshes `JF_Fal_*200_F` from `AR_J_Falcon` | 54, lineup 1496 |
| 8 | `NPC_JM_Mohkatan_Head_BC` | Female | `NPC_JF_Mohkatan_Head00` | 54, lineup 1496 |

`NPC_Jaffa` also carries redirectors toward a human-male Bratac head (`NPC_HM_Bratac_Head00_*`). Jaffa-only: every named
component lists only `BS_JaffaMale` or only `BS_JaffaFemale`, so a human or other body set never matches it, and every
template using one has a Jaffa body set. ORIGINAL CLIENT VERIFIED for the lists; the "never matches" consequence
follows from the selector rule above. Mohkatan is the Falcon armour, female variant, with a unique head: STRONGLY
INFERRED to be a named Falcon-kit Jaffa.

## Answers

- **Q1 Components and materials of the 27 packages:** ORIGINAL CLIENT VERIFIED; the package catalogue table gives the
  counts, mesh families and slot sets (258 components across 24 packages plus `NPC_Jaffa`'s 9, 267 in all).
- **Q2 Material-only sets:** ORIGINAL CLIENT VERIFIED that Apophis, Horus and Morgan hold only MICs and textures with
  generic parents and no referencing component in the 28 packages read; Morgan = Morrigan MIC names, STRONGLY INFERRED as a Morrigan recolour.
- **Q3 Which templates use each:** CURRENT CIMMERIA IMPLEMENTATION; see "Templates today", with the unused-component
  table for what nothing uses. Jaffazon, Apophis, Horus and Morgan have no user.
- **Q4 Original versus RECONSTRUCTED combinations:** ORIGINAL CLIENT VERIFIED that components are original and that the
  client holds no per-template combination; seed combinations are EARLIEST LEGACY DATA; PROPOSAL items 1 to 5 are the
  RECONSTRUCTED candidates for D-NM107.
- **Q5 Named-character components:** ORIGINAL CLIENT VERIFIED; Bratac head (59, 63801, 1454), Teal'c hands and head
  (30, 63802, 1452), Mohkatan set (54, 1496); all Jaffa-only by body set.
- **Q6 Armour as level:** ORIGINAL CLIENT VERIFIED that no component field carries level or rank; the chain length in
  legacy seeds is a role choice, not client data.

## What this does not settle

- How any of these looked on the live client; nothing here was observed (TEST ONLY / NOT TESTED LIVE). NM-E11's female
  display question stays UNRESOLVED. This read rules out only a missing female variant as its cause.
- What 2009 NPC wore which combination; the client does not record it.
- Where Apophis, Horus and Morgan MICs were applied, if anywhere; no reference was found in these packages. Other
  packages were not searched.
- Whether `AR_Ra_*`, the Standard `Z*` pair and Jaffazon were NPC or player-item sets.
- Which MIC each component's CompositeMaterials slot swap names (the package table gives MIC counts only; MIC names are listed only for Apophis, Horus and Morgan).
- The client's behaviour for the `AR_JF_Clothing00` #4 null entry beyond the selector rule (STRONGLY INFERRED skip).
- Mesh bounds, sockets and animation use of these meshes (see NM-D32 and [body-dimensions.md](body-dimensions.md)).

## Client inspection of body fit and animation sets (NM-J61, D-NM107)

Type: research record. Packet NM-J61, wave J6, input to the D-NM107 batch (the owner ruled 2026-12-12 that armour is decided by
client inspection and that debug clones must be distinguishable from production). Static package reads only; nothing was
run on a live client, no debugger, no lab (TEST ONLY / NOT TESTED LIVE).

### Method and hashes

Four packages were copied from the local client tree to a scratch directory and parsed there with `tools/upk_parser.py`
and a throwaway decoder for the AnimSet `Sequences` array (not committed). The client tree was never written to. Each copy
hashed the same as its original. No client bytes, strings dumps or images are stored in git; the sequence names below are
the same kind of identifier the sibling `re/` notes already quote.

| # | Client file | Bytes | SHA-256 |
|---|---|---|---|
| 29 | `SGWGame/CookedPC/Packages/Character/BS_JaffaMale.upk` | 1988974 | `9E08B3942743341379A00584187C1682A4C3CF091DF16FC1FB821C4DD602D9A3` |
| 30 | `SGWGame/CookedPC/Packages/Character/BS_JaffaFemale.upk` | 1284866 | `E10683A96130244DC16FE679FC2FB4BF0CADBE1A70CB5C4E5A3DB3C44507EA76` |
| 31 | `SGWGame/CookedPC/Packages/Character/JM_Animation.upk` | 14278016 | `07BD23774A47F00AFD1F5BFEC31301C63D522A2097AEE2544A40F67938B55F49` |
| 32 | `SGWGame/CookedPC/Packages/Character/JF_Animation.upk` | 13617769 | `4F8BF58715A2CA29413A62D8AA2A9F792E626B04CABBD006297FE5AD5600C6FC` |

The 28 armour packages above were not read again; every armour fact in this section is the NM-J16 read with its hashes.

### The body sets and their AnimSets

ORIGINAL CLIENT VERIFIED (package tables). `BS_JaffaMale` is a `BodySet` export (index 52) with 52 `BodyComponent`
exports: base boots, hands, legs, torso and three base heads (`BS_JM_Base_*`), `BS_JM_Head_00..09`, `Hair_00..09`,
`FaceHair_01..09` and `FacePaint_01..09`, plus `Boots_00`, `Hands_00`, `Legs_00`, `Torso_00`. `BS_JaffaFemale` is a
`BodySet` export (index 38) with 38 components: the same slots with `BS_JF_` names, `Head_00..09`, `Hair_01..09`,
`FacePaint_01..09` and **no `FaceHair`**. Both import the nine AnimSet names `Generic`, `Hand2Hand`, `Knife`, `OneHanded`,
`Relaxed`, `StaffMelee`, `StaffRanged`, `StaffShared` and `TwoHanded`, the male set from package `JM_Animation`, the
female set from `JF_Animation`. The female package also imports `BS_JaffaMale` and `BS_HumanMale` (a base-body share;
what it draws from them was not decoded).

ORIGINAL CLIENT VERIFIED. Each animation package exports those same nine `AnimSet` objects; every AnimSet's preview
skeleton is `BS_JaffaMale.JM_RefSkelMesh`, including those in `JF_Animation` (the female sets are authored on the male
reference skeleton). Sequence counts per AnimSet (from the `Sequences` array; the package holds 739 `AnimSequence`
exports each):

| AnimSet | Male (`JM_Animation`) | Female (`JF_Animation`) |
|---|---|---|
| `Generic` | 68 | 65 |
| `Hand2Hand` | 79 | 76 |
| `Knife` | 56 | 74 |
| `OneHanded` | 144 | 139 |
| `Relaxed` | 75 | 72 |
| `StaffMelee` | 29 | 27 |
| `StaffRanged` | 93 | 92 |
| `StaffShared` | 47 | 49 |
| `TwoHanded` | 147 | 144 |

(Four male sequences, two in `Generic` and one each in `OneHanded` and `TwoHanded`, had no readable name in the
throwaway decode; counts include them, names do not. Every female sequence read.)

The staff sets, ORIGINAL CLIENT VERIFIED by name:

- `StaffMelee` (male 29, female 27): idles, turns, `sHit`, `sHitC`, the `HitKD` trio, `sMAttack1..3`, loot, `sStoC`.
  The male set also holds `sIdle2` and `sIdle3`; the female set does not.
- `StaffRanged` (male 93, female 92): the `AIM` direction grid (`sAIM_*` and `cAIM_*`, centre, left, right, and the
  `_L_` and `_R_` rows), `sAimIdle`, `sAimRIdle`, `RecoilBlend`, `sHit`, `sHitC`, `sMAttack1`. Same male-only `sIdle2`,
  `sIdle3`; female-only `cHitS`.
- `StaffShared` (male 47, female 49): death (`sDeath1`, `sDeath2` and poses), run, walk, strafe, jump families, stun.
  Male has `sReload3` that female lacks. **Female also has `sHitS`, `cHitS` and `cCtoS`; male has none of the three.**

So a male Jaffa carries no burst-hit (`sHitS`) clip in any staff AnimSet, the fact [bindings-humanoid.md](bindings-humanoid.md)
row "staff" records; a female Jaffa carries one, in `StaffShared`. That row's "no `StaffShared` set" means no hit names
there: the `StaffShared` AnimSet itself exists in both packages. UNRESOLVED: whether a staff-wielding Jaffa loads
`StaffShared` at all (the stance-union question in [re/ashrak-weapon.md](../re/ashrak-weapon.md) § stances), so whether a
female `sHitS` would ever play is not settled; STRONGLY INFERRED only that a clip existing is a precondition.

### Which armour fits which body

ORIGINAL CLIENT VERIFIED (NM-J16 selector rule and tallies), restated per body: the client draws a component variant only
if its `BodySetList` names the pawn's body set.

| Pawn body set | AnimSets | Components that draw | Components that draw nothing |
|---|---|---|---|
| `BS_JaffaMale` | `JM_Animation`, preview skeleton `JM_RefSkelMesh` | 193 Male+Female, 8 Female+Male (Jackal), 22 Ra `AR_JM_R*`, 13 male-only (10 `AR_Ra_*`, Bratac head, Teal'c hands and head) and `BC_RaJaffa` only for body set `BS_RaJaff` | the 29 female-only (23 Jaffazon, 6 Mohkatan) and `AR_JF_Clothing00` #4 `AR_JM_JT1_JT100` (null male entry) |
| `BS_JaffaFemale` | `JF_Animation`, same preview skeleton | everything in the Male+Female and Female+Male rows, the 29 female-only, and `AR_JF_Clothing00` #4 | the 13 male-only, the 22 Ra components (empty female variant), `BC_RaJaffa` |

Consequences by template group (CURRENT CIMMERIA IMPLEMENTATION for the group membership, "Templates today" above):

| Group | Templates | Fit | Original look |
|---|---|---|---|
| Male armoured (20 style packages) | 34, 35, 59, 63801, 82 to 98, 100 to 102, 105 to 111, 159, 160, 163, 189, 200, 201, 206 to 209, 221, 351, 352, 440 to 442, 444, 1310 to 1313, 1333, 1340, 1342, 1343, 1371, 1380, 1381, 2306, 2307, 2309, 63808, 63831 to 63842, 63861 | male variant of every component exists; `JM_Animation` | UNRESOLVED per template; the client holds no per-template combination |
| Female armoured | 112 to 139, lineup 1497 to 1524 | female variant of every component exists; `JF_Animation` | UNRESOLVED; no female template has a known staff kit |
| Ra | 99, 142 to 144, 202 to 205, 1406 | male only. A female body draws nothing from `AR_J_Ra` | UNRESOLVED; no female Ra exists in the seeds and none could be built from this package |
| Named | 30, 63802 (Teal'c), 59, 63801 (Bratac) male only; 54 (Mohkatan) female only | matches the body set each lists | the head and hands are original; the rest is seed choice |
| Unused look sets | `AR_J_Jaffazon` (female only), `AR_Ra_*`, Standard `Z*` | draws only on the stated body | no 2009 user known (J16 PROPOSAL 2 and 4) |

Template 443 is a Goa'uld hologram and is not a Jaffa template.

### Per-template sections

Only templates whose armour or body set is not already settled by a seed plus the table above need their own section.
Two are in the Addendum 8 J3 contract; both are debug clones, so neither is a production look.

#### Template 1382, `DebugArea J3 TEST Staff Jaffa Female` (debug clone)

- **Debug name rule.** ARCHITECT RULING D-NM112: the name carries `J3 TEST`, so a lab frame and the server log tell it
  from production (D-NM107, OWNER DECISION 2026-12-12). PROPOSAL (J63 cuts): the same `<wave> TEST` prefix on any later
  debug clone; a production template never carries it. The registry lists the clone as a debug clone with no C17 row.
- **Body and armour.** RECONSTRUCTED, definition from the J3 contract ([work-packets-ad8-j3.md](../work-packets-ad8-j3.md) table, template 1382; no seed row exists yet): template 129's `BS_JaffaFemale` body set and its five `AR_J_Standard` components
  `AR_JM_SB1_SH100` (boots), `SG1_SG100` (gloves), `SH1_SH100` (helmet), `SL1_SS100` (legs) and
  `ST1_ST100SS100SP100` (torso), plus the `BS_JF_*` base components. The seed copy of 129 is the lineup row 1514 (EARLIEST
  LEGACY DATA for the combination). These are the Standard package's female variants (NM-J16 tally: every Standard
  component has a Male+Female pair); that tally was not re-decoded here.
- **Fit.** ORIGINAL CLIENT VERIFIED that the female variant of a Standard component draws on `BS_JaffaFemale`. Templates 34 and 35 (male staff Jaffas) use four of the same Standard components (all but `SG1_SG100`, torso without `SP100`),
  so the clone is close to the male Standard staff kit with a female body, not a known original female staff Jaffa. UNRESOLVED: no original female Staff template is known.
- **AnimSet.** `JF_Animation`: `StaffRanged` 92 sequences (aim grid, recoil, `sMAttack1`) and `StaffMelee` 27, matching
  ability set 4 (584 ranged, 710 melee). Differences from the male Staff Jaffa (templates 34 and 1380): no `sIdle2` or
  `sIdle3`; has `sHitS`, `cHitS` (see above). The weapon attachment is the weapon component named by the J3 contract,
  not read here (J11 owns it).
- **Not checked.** The five Standard components' female `CompositeMeshes` were not decoded in this packet; their mesh
  fit to the female skeleton rests on NM-J16. No live look.

#### Template 1383, `DebugArea J3 TEST Staff Jaffa Cover` (debug clone)

- **Debug name rule.** As 1382: `J3 TEST` in the name (D-NM112).
- **Body and armour.** Definition from the J3 contract ([work-packets-ad8-j3.md](../work-packets-ad8-j3.md) table, template 1383; no seed row exists yet): template 1380 unchanged except its name and `use_cover`: `BS_JaffaMale` with the `AR_J_Praxis`
  components 1380 holds (EARLIEST LEGACY DATA; 1380 is the DebugArea twin of 160, roster A line 109) and a staff.
- **Fit.** ORIGINAL CLIENT VERIFIED that every `AR_J_Praxis` component has a male variant (J16 tally, 23 components, none
  in the male-only or female-only rows). AnimSet `JM_Animation`, `StaffRanged` 93 sequences, which is the set the cover
  fixture's walk-fire needs.
- **Original look.** UNRESOLVED for the Praxis Jaffa Guard in 2009. The client names no combination.

### What this adds for the J63 cuts

- A seed cut that gives a template armour can always satisfy the body fit from this section: pick a package whose
  variant list matches the template's body set. The two non-fits to avoid are Ra on a female body and any male-only
  named component on a female body.
- RECOMMENDED: do not pair a female template with the male-only `AR_Ra_*` or `BC_RaJaffa` kits.
- The female staff clips differ from the male (`sHitS`, `cHitS` present; `sIdle2`, `sIdle3` absent). The owner may want
  a female V-row on J7 for the burst-hit case before 1382 becomes production.
- No production armour is decided by this packet. The D-NM107 batch still needs the owner's pick per template group.

### Not checked in NM-J61

- No armour package was re-read; all armour facts are NM-J16's.
- `CompositeMeshes`, mesh bounds, sockets and materials of any component.
- Whether a staff-wielding Jaffa loads `StaffShared`, and which sequence a hit plays on a live client.
- The AnimSet `bAnimRotationOnly` and track-bone data beyond the names and counts above.
- The four male sequences with no readable name in the throwaway decode.
- Any client behaviour; nothing here was observed.

### Documentation debt

- [bindings-humanoid.md](bindings-humanoid.md) lines 20 and 85 need a correction. Its staff row (line 20) and its "No sHitS/cHitS" note (line 85) say `StaffMelee` and `StaffRanged` have no `sHitS`/`cHitS` and that there is no `StaffShared` set. The `StaffShared` AnimSet exists in both packages: female `StaffShared` holds `sHitS`, `cHitS` and `cCtoS`, and male `StaffShared` holds none of the three. Female `StaffRanged` holds `cHitS`. Not edited here: NM-J61 writes only this file.
- [audit/jaffa.md](../audit/jaffa.md) line 51 needs the same correction. Its hit-reaction row says there are no `sHitS`/`cHitS`, which must carry the female `StaffShared` exception. Not edited here.
- The female `sHitS` finding is not yet in `bindings-humanoid.md` or the J7 sound and animation rows.
