# NM-J02: build and client identity for the Jaffa campaign (J0)

Packet NM-J02 (Addendum 8, wave J0; absorbs NM-U70). Docs only. Read-only: the client tree was hashed with `Get-FileHash` and nothing was written there. No client bytes, images, audio or string dumps are in this note: identifiers, paths, sizes and hashes only (R7b).

Labels follow R8. Hashes are facts about one local copy of the client, read in this pass; they say nothing about which build the colo testers or players ran (see section 4).

## 1. Server build (a)

| Field | Value | Label |
|---|---|---|
| Main sha at writing | `2019922fed7dcb4d3fd4ae342b0d6294ce28b078` (`git rev-parse main`) | CURRENT CIMMERIA IMPLEMENTATION (git) |
| Latest release tag | `v2026-12-07.1` (`git tag --list 'v2026-12-*' --sort=-creatordate`, first entry) | CURRENT CIMMERIA IMPLEMENTATION (git) |
| Release tag sha | `ecb15108abde04135d685b95549bab196f053797` (`git rev-list -n1 v2026-12-07.1`) | CURRENT CIMMERIA IMPLEMENTATION (git) |
| Previous release tag | `v2026-12-01.2`, sha `7200913f739e4e8d8641f5cf0d1a9c7219337208` (from `worknotes/nm-u00-dec7-log-pull.md` section 1) | CURRENT CIMMERIA IMPLEMENTATION (git) |
| Running commit on 2026-12-07 | `ecb15108a` (`service.version` on the session rows, NM-U00 section 1) | CURRENT CIMMERIA IMPLEMENTATION (server log, `worknotes/nm-u00-dec7-log-pull.md` section 1) |
| Image digest, 2026-12-07 | `sha256:22237c5a885eb3ec32f88ce82690bc2c4bf659bf4ec92e83165090eb6dce174a` (`latest-prerelease`) | CURRENT CIMMERIA IMPLEMENTATION (image inspection, `worknotes/nm-u00-dec7-log-pull.md` section 1) |
| Worktree base for this note | `93fd81794` (J0 plan commit); this note's content is not a server change | CURRENT CIMMERIA IMPLEMENTATION (git) |

The image config `Created` and the image label `created` differ by about 57 minutes (NM-U00); which clock each records is UNRESOLVED.

## 2. Client copy and the read set (b)

- Copy hashed: the launcher install under `<SGW>\Client\game\Working\` (`<SGW>` is the local SGW project folder, outside the repo). It is the first copy the `re/` notes cite (`animation-alternatives.md`, C15). Root for every relative path below is `<SGW>\Client\game\Working\`.
- `game\sgw\` in this repo is not populated (`.gitkeep` and `README.md` only), so the `SGWGame\CookedPC` tree was used. The QA copy and the Editor copy were not hashed; their identity is UNRESOLVED.
- Hash method: `Get-FileHash -Algorithm SHA256`. Each file was read in place and not copied.

### 2.1 Executable, config and named packages (44 files)

Covers `SGW.exe`, `AnimMap.xml`, the packages named in the Read-first and Questions lines of NM-J11 to NM-J19 (`WP-Jaffa`, `KD_WP-Jaffa`, `KIS-abilities_human`, `KIS-abilities_jaffa`, `SGWAnimTrees`, `BS_JaffaMale`, `BS_JaffaFemale`, `JM_Animation`, `JF_Animation`, `NPC_Jaffa`, `KD_WP-Human`, `PFX-abilities`, `VFX-Weapons`), the `footsteps\foot_w2` FEV and FSB (NM-J18), and the 27 `AR_J_*` / `AR_JF_*` armour packages (the 27 of addendum-8-disposition row 17).

| Relative path | Size (bytes) | SHA-256 |
|---|---|---|
| `binaries\SGW.exe` | 31228448 | 109F307763A5C6C59FF484840739860BDC7163092F0644343D0B2C03E4925783 |
| `SGWGame\Config\AnimMap.xml` | 10926 | 8BEF6C142DAC8E34D626727C655ACE1F7B7995A5AAB2800A5C1937914573CAF6 |
| `SGWGame\CookedPC\Packages\Character\SGWAnimTrees.upk` | 1384145 | 871F710C1B48897DE53B19CF075032764EA7D657BA44614FD7BE0122DA4C68FD |
| `SGWGame\CookedPC\Packages\Character\WP-Jaffa.upk` | 6877741 | 22123B123D762304E918A160F85B2CF1369AFC5AB57806DC91161E1B042BDC2F |
| `SGWGame\CookedPC\Packages\Character\KD_WP-Jaffa.upk` | 254078 | 3CF58B12160CFA8321B7437C5E0CA70591ECA6A61655C668DA39D3F715700ECC |
| `SGWGame\CookedPC\Packages\Character\BS_JaffaMale.upk` | 1988974 | 9E08B3942743341379A00584187C1682A4C3CF091DF16FC1FB821C4DD602D9A3 |
| `SGWGame\CookedPC\Packages\Character\BS_JaffaFemale.upk` | 1284866 | E10683A96130244DC16FE679FC2FB4BF0CADBE1A70CB5C4E5A3DB3C44507EA76 |
| `SGWGame\CookedPC\Packages\Character\JF_Animation.upk` | 13617769 | 4F8BF58715A2CA29413A62D8AA2A9F792E626B04CABBD006297FE5AD5600C6FC |
| `SGWGame\CookedPC\Packages\Character\JM_Animation.upk` | 14278016 | 07BD23774A47F00AFD1F5BFEC31301C63D522A2097AEE2544A40F67938B55F49 |
| `SGWGame\CookedPC\Packages\Character\NPC_Jaffa.upk` | 323289 | 17B9135AE7B94BD361A5F0A7AC8856E5FB8511C2871E66F83DA80FEC759C4552 |
| `SGWGame\CookedPC\Packages\Character\KD_WP-Human.upk` | 355111 | BE57CFBDF9E8AE81A3BCD17E351E68D8783677EC228F9C529DED4763631A7B91 |
| `SGWGame\CookedPC\Packages\Character\PFX-abilities.upk` | 63670695 | 5D1C3D43529CCC786D6C763C95335466E2EF9D1EF22C870215BC1F06C8345F0E |
| `SGWGame\CookedPC\Packages\Character\VFX-Weapons.upk` | 36905934 | 9A5826E5E2A777787DF9B89AFBF9BA1E618A48D208214BAADD93A19BD573B24C |
| `SGWGame\CookedPC\Packages\KIS-abilities_human.upk` | 5788178 | EEA0AD485F0B7D3D5734B78B6E02CC303416DB1A95323785EC0F8EBA543C7971 |
| `SGWGame\CookedPC\Packages\KIS-abilities_jaffa.upk` | 151174 | AF8431DDF88723AC4251D55AD8344F82D3E774B3519594B2B6B43A7E7B012866 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Apophis.upk` | 3911667 | D95BA2A5F973D791D6A6FCC0CF294FC53A9807E02D5EAAB4DE5CD6D5F594DBF8 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Asian.upk` | 2102277 | 0EE1A949A19BBE3050FADBD5AB3EEA1CB309890DE6637EC95A2278F88E0FD421 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Bull.upk` | 1436527 | D00C3A28FE6FBF4C84D7C926B43C5A71DB771FD811909CF871427AB6B4B7557F |
| `SGWGame\CookedPC\Packages\Character\AR_J_Cat.upk` | 1768799 | BC213965E9CF2C87F12DA435DA07F82497325B20B7476B9F362BD3F362FAB312 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Cobra.upk` | 1597467 | 1CE697A6AC4FAD875B75E021BD697A9468A4BF079CFE143F2551D854F6485B7C |
| `SGWGame\CookedPC\Packages\Character\AR_J_Croc.upk` | 2188149 | 480E0799C6B15C078BFB221468D254BB579414F2420598BD56B558F4BE2C9C96 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Demon.upk` | 1976328 | 877D46D67C76691669FCE4D889C0FCE1F68155F2BC5CC025431E2C7795D8A103 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Dragon.upk` | 1874040 | 903BA137E4129BCA1741835F1C4E7CD030E44E1BDB3083AD448C864A9F41594D |
| `SGWGame\CookedPC\Packages\Character\AR_J_Eagle.upk` | 1923961 | 3BA684DEAAD313FA5E2DE24B775BF9B990AE24C1CBE7A6CF1BF60AD3FEEEF3E5 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Falcon.upk` | 1983633 | 948D7AE2D31C592627AF76C2EB428065738655BEE2B1F17EDFD5B8CF24085B0B |
| `SGWGame\CookedPC\Packages\Character\AR_J_Horse.upk` | 1875589 | D1EE586FE724DB9B24BA92DC93183509C95CF141DBF6845B27B4228935C831DB |
| `SGWGame\CookedPC\Packages\Character\AR_J_Horus.upk` | 781595 | 98C00A7BFA2ED5F849D8713223DDC7320A48B6F347A86CDF81152A3795C6FC9D |
| `SGWGame\CookedPC\Packages\Character\AR_J_Hyena.upk` | 2239653 | 8F2EB2974F8A3A70DA5E2A4BA5176D71229C009B64579BB820E9CE5C4C125AC8 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Jackal.upk` | 1588657 | FBC0563D65447E5AF7B4CFEF644C3B4B365621E7349C204B11952AFFECAEED97 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Jaffazon.upk` | 1948151 | 2DB899204FB669FFFD763A2AC26D8C05FAF4021ED3418405F42A3F27FF6139EB |
| `SGWGame\CookedPC\Packages\Character\AR_J_Mayan.upk` | 2048348 | 8BEA2869C3A695ECD22DA4CBBD2B6201CADD9092584C01588568AB61AD44FF97 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Morgan.upk` | 1022964 | B79DD67E32900288725F1D4FEAA2A013BBAD51D22ECA7F653137504D1C334D95 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Morrigan.upk` | 1649206 | 4ECCAF3DF051B2050AE090689D500030E44C3428076B46E37963DB46F26CA96A |
| `SGWGame\CookedPC\Packages\Character\AR_J_Naga.upk` | 2358438 | 6A11573B0C071ABC36D2D9C62DCCEB32F28CF878FF393A5E15E7B8B9ED781202 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Praxis.upk` | 3010716 | 0DDF566A05A9BD7F5F22DF7411B9D89215DECC7322BDE7012DB28F7A4EE99D74 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Ra.upk` | 5722747 | CFB1CD46C47B5911C93B1F1AE710349C746B9C2C73F07742DC0A81C70C88725D |
| `SGWGame\CookedPC\Packages\Character\AR_J_Standard.upk` | 2011126 | EF7CD72C3B0A4DB695FF80B207AFD78712FD162872E64565074DB30BF4E58FE2 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Svarog.upk` | 2499192 | 711C87E6E8C3D56ECD4653207E305AB456467F6D9FA55F1116827618D6DB6A48 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Tiki.upk` | 1659039 | AC682403CD835253CD5BA719866A655B5EE1CBD39DE5F02DD7C235719707BA29 |
| `SGWGame\CookedPC\Packages\Character\AR_J_Unas.upk` | 2987000 | 134FA2B4247C6CE2872960AF8487E875C6A6EE628EF750DAB30A8A519A08A23C |
| `SGWGame\CookedPC\Packages\Character\AR_J_Viking.upk` | 1854058 | 834A8B28950FD334160273F5EDD59AB77C3E334FC36C0E16BEC6CDBD023B0ED4 |
| `SGWGame\CookedPC\Packages\Character\AR_JF_Clothing00.upk` | 2374016 | 8D76BA59710499BEFAC33BC6244900B2988B4FC30DEA30A1D0412373BA304B59 |
| `SGWGame\Content\audio\footsteps\foot_w2.fev` | 15266 | A6C8D64DBFAE9AF03FCC95A1DF875D00F1E4C658B03E2BDFCD0A33AD04A81043 |
| `SGWGame\Content\audio\footsteps\foot_w2.fsb` | 3162688 | A4F2717109329DE2949028C5FBF94429001EB165B53E907A724C15B868DF29C2 |

### 2.2 Jaffa staff, Zat and Cannon audio (225 files, not listed per file)

Per-file lines are kept out of git (150-line cap). The `weapJaf\staff` set (105 files), `weapJaf\zat` (105 files) and `weapJaf\cannon` (15 files) under `Content\audio\weapJaf\`. Total 100,372,457 bytes. Staff 58,862,858 bytes; Zat 34,700,149 bytes; Cannon 6,809,450 bytes.

- Manifest SHA-256 (sorted lines `<relative path>  <size>  <SHA-256>`, each ended by LF including the last, UTF-8 without BOM, then SHA-256 of that text): `EC69D7F311CC2DFEB401244FCBE08EEDADD947B43370B3E5939C11EC54866C3F`
- Reproduce: see section 3. The per-file hashes are the `Get-FileHash` values of each file; the manifest is regenerated by the same command.
- Name search: no file whose name starts `WFX-` exists in the launcher `CookedPC` (0 files), so `WFX-SecurityZatTracer` (NM-J15) is not in a package with that prefix; its package is UNRESOLVED for NM-J15 to find.

## 3. How to reproduce (c)

```powershell
$root = '<SGW>\Client\game\Working'
# 2.1: the named files (paths as listed in the table)
Get-ChildItem -LiteralPath "$root\binaries\SGW.exe" | ForEach-Object { '{0}  {1}  {2}' -f 'binaries\SGW.exe', $_.Length, (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash }
# 2.2: the audio manifest, sorted, then hashed as LF-joined text
$lines = Get-ChildItem "$root\SGWGame\Content\audio\weapJaf" -Recurse -File | Sort-Object FullName | ForEach-Object { '{0}  {1}  {2}' -f $_.FullName.Substring($root.Length+1), $_.Length, (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash }
$text = (($lines | ForEach-Object { $_ + [char]10 }) -join '')
[BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash([Text.UTF8Encoding]::new($false).GetBytes($text))).Replace('-','')
```

## 4. Not known (d), all UNRESOLVED

- The colo client build (the build the December 7 testers ran) is not recorded in any row read in NM-U00; UNRESOLVED.
- The player's client build for the December 7 reports is not recorded; UNRESOLVED.
- Whether the launcher copy hashed here equals either build above; UNRESOLVED until a build hash from the colo or the player is compared.
- The QA and Editor copies (`Stargate Worlds-QA`, `Editor-download`) were not hashed; UNRESOLVED.
- The image config `Created` versus label `created` clock difference (section 1); UNRESOLVED.
- The Cine-Intro and `ACC_Jaffa*` packages were not named by any J1 packet and were not hashed.
- Which FEV and FSB files other than `weapJaf` and `footsteps\foot_w2` carry the `rx/rxtosr`, `sr/death` and `rx/death` events NM-J18 names is not located in this pass; NM-J18 hashes any further file it reads (R13); UNRESOLVED.