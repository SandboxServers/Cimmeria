# Asset census: historical sources beyond the Editor-download tree (NM-C15b)

Part of wave C4. Builds on the Editor-download census ([re/asset-trees.md](../re/asset-trees.md), NM-C15a) and the 33-claim audit ([worknotes/known-limitation-audit.md](../worknotes/known-limitation-audit.md)). Contract C15 amendment: [work-packets-r3d.md](../../npc-combat-master/work-packets-r3d.md#contract-c15-amendment-asset-trees). Packet: `NM-C15b` in [work-packets-ad4c.md](../work-packets-ad4c.md).

## § 0 Scope, method and labels

- Read only. No file was opened for its bytes, copied, or written into any client tree. Packages, audio, maps and `.fev` content were not read.
- Method: file names, file counts, file sizes and SHA256 hashes, one scoped listing per source. The name-level recipe of NM-D33 (work-packets-ad4b.md, NM-D33 step 1) was applied to three trees: QA, Launcher and Editor. The other sources were searched by name only where listed in § 2.
- Evidence labels (Contract C18). Hashes, counts and names observed in this packet are recorded as observations of the named file (marked "verified") and carry no C2 label of their own. Every claim and class assignment in § 3 is labelled STRONGLY INFERRED, from name-level searches. Nothing was tried in game or in the lab. No label here is above STRONGLY INFERRED.
- Lines marked *carried from session 1, not re-verified* come from the first coder session of this packet. They were not repeated in this session.
- Trees: QA = `SGW\Stargate Worlds-QA\Working\SGWGame`; Launcher = `SGW\Client\game` (its `Working\SGWGame`); Editor = `SGW\Editor-download\extracted\SGWGame`. The root names are the same as in [re/asset-trees.md](../re/asset-trees.md) § 1.
- C15 classes are the ten of the packet's Contract C15 amendment. A row is a `Known limitation` only with `not found by the searches performed` or `confirmed missing from the inspected sources`, and only with every tree of NM-C15b listed. No row meets that bar yet (§ 6).

## § 1 Sources

### § 1.1 Launcher install (`SGW\Client\game`)

- Identity: the launcher-managed client. The manifest `launcher-installed.json` at its root holds an `applied_patches` array of 13 entries and `seed_adopted: False` (verified). The QA build lists 12 applied patches (*carried from session 1, not re-verified*).
- `SGW.exe` in `Working\binaries`: SHA256 prefix `109F3077`, the same prefix as QA's `Working\binaries\SGW.exe` (verified, both).
- Package count: `Working\SGWGame` holds 5758 files (verified). QA's `Working\SGWGame` holds 6975 files (verified; equal to the QA total in [re/asset-trees.md](../re/asset-trees.md) § 1).
- Version differences from QA (*carried from session 1, not re-verified*): 0 launcher-only files; 1217 QA-only files (1191 of them `.umap`); 3 `.lua` files with size differences. The arithmetic 6975 - 5758 = 1217 agrees with the count above. The three `.lua` names are not recorded here.
- `HT-Building.upk` in Launcher: hash not re-checked in this session. Session 1 reported it byte-identical to the Editor's `HT-Building_orig.upk`; that is the § 3 row 32 lead.
- Compatibility: this is the build testers run. It is the closest build to the lab client, but the lab pins QA (C14), so differences are recorded, not used as the reference.
- Coverage: full name and count listing (this session); name searches as in § 2. Missing or unreadable files: none observed.

### § 1.2 Other folders under `SGW\`

Top-level folders (names only, verified): `Client`, `Editor-download`, `map-backups`, `Src`, `Stargate Worlds-QA`. No other client build is present under `SGW\`.

- `Stargate Worlds-QA` is the QA build (§ 1.1 and [re/asset-trees.md](../re/asset-trees.md)).
- `Client` is the launcher install (§ 1.1). `Editor-download` is the Editor tree of NM-C15a.
- `map-backups`: 226 files (verified). Project map backups, not a client build. No `.upk` or `.fsb` package identity; not searched for content.
- `Src`: 4229 files (verified). The editor-side source tree, same count as `Development\Src` in NM-C15a (*carried*). Name hits for the NPC terms are in § 2; contents not read.
- Build-numbered CellBlock folders (QA only, verified): seven folders under `CookedPC\Maps`, `C43485_CellBlock`, `C55124_CellBlock`, `C57050_CellBlock`, `C58674_CellBlock`, `C60130_CellBlock`, `C62429_CellBlock`, `C63682_CellBlock`, with 65, 65, 66, 66, 66, 66 and 66 files, 460 in total (verified). They are absent from Launcher and Editor (*carried from session 1, not re-verified*). The note `HistoricalCellBlocks.install.txt` matches these folders by number only (*carried*). The folder `Castle_CellBlock` (70 files) is a different name and is not one of the seven.

### § 1.3 Legacy Python server (`deprecated/python/`)

- 167 files (verified). No package identity; source text, not a client.
- NPC-term text hits: 16 files (*carried from session 1, not re-verified*). Not opened in this session.
- Compatibility: not a client source. It can show server-side names and ids; it cannot bind a client asset.

### § 1.4 Legacy DB dumps (`external/`)

- `external/` exists at the repository root, untracked. Its top-level folder names (verified): `_downloads`, `openssl_src`, `postgresql`, `postgresql_server`, `python`, `qt`, `recast`, `SDL`, `signoz`, `soci`.
- Count: 37580 files (verified in the main checkout copy, read only). Session 1 counted 37605 (*carried*). The 25-file difference is not explained here.
- Content: third-party and PostgreSQL trees only, by folder name. No game database dump was seen. `_downloads` was not opened.
- Result: no game DB dump under `external/`, so the `not-searched: external/ absent` branch of the spec does not apply.

### § 1.5 Seed history (`git log --all -- db/resources/`)

Deleted seed files under db/resources/, by commit (verified with `--diff-filter=D`). None is an NPC-row file:

- `space_castle_cellblock_chains.sql` (`Content/Seed`): 3 deletion events (`73a99e6bc`, `33cbc7522`, `bfca38bd4`), all dated 2026-09-17.
- `consumables_chains.sql` (`Content/Seed`): 2 events (`23dc0e30f`, `e27f8c17e`), dated 2026-09-28.
- `cover_nodes_manifest.json` (`AI/Seed`): 1 event (`e9653a73b`), dated 2026-09-25.
- Row-level NPC deletions inside modified seed files were not searched in this packet (not searched exhaustively).

Total: 6 events on 3 paths (verified). These are server seed files. They bind server ids to content and are not client assets. Their rows were not reconstructed here.

### § 1.6 Not read

- Betaarchive and Naquadah leads: **not read** (no web tool in this packet). The leads come from the packet brief, not from spec step 1.

## § 2 Name-level search matrix

Counts of file names per tree (verified this session, name only; names are matched with regex, not extension-filtered):

| Term | QA | Launcher | Editor | Note |
|---|---|---|---|---|
| `melee_gen.fev` | 1 | 1 | 1 | present in all three trees |
| `Hand2Hand` | 0 | 0 | 0 | body-package names are not in file names |
| `47977`, `4046` (leads 0.8299, 0.8348) | 0 | 0 | 0 | `not present locally` |
| `Horden` | 1 | 1 | 1 | one name hit per tree: CookedPC\Packages\Character\MOB_Horden.upk (package contents not read); see § 7 |
| `drone` | 19 | 19 | 20 | matches the spec's 19-20 |

Other terms (`ashrakblade` 10, `Jaffa` 11, `Goauld` 14) are the session 1 figures for the same three trees (*carried, not re-verified*). Zero name hits for `Flyer_Animset`, `sMAttack`, `sHitS`, `sHitC`, `1562`, `Lo'taur`, `Prime`, `Unknown` and `HMn` (*carried, not re-verified*). A zero name hit does not exclude a clip or a row inside a package; those are `not searched exhaustively` below.

## § 3 Reclassification of the 33 audit rows

Columns: row (audit numbering), claim (short), C15 class, prior verdict in the audit, changed (yes/no), packet that picks it up. Class codes: **AN** available but not activated; **IB** available but incorrectly bound; **OA** original asset in another distribution; **NE** not searched exhaustively; **U** unresolved. Every class is STRONGLY INFERRED from the name-level search of § 2 and the audit's own reads.

| Row | Claim | C15 class | Prior verdict | Changed | Packet |
|---|---|---|---|---|---|
| 1 | Sound M7, 70 and 81 (CP-L1) | AN (`weapAsg drone_attack_*`) | not exhausted | yes | NM-C09b |
| 2 | Sound M8, Straegis 77-79 (CP-L2) | AN (`abil_strae`) | not exhausted | yes | NM-C09b |
| 3 | M1 SMG hit, 24 and 1395 | NE (generic weapon banks, Editor `weapTau`) | not exhausted | no | NM-C09b |
| 4 | M2 Jaffa and Goa'uld pain and death | NE (player-avatar vox, Editor `.fsb`) | not exhausted | no | NM-C09b; human half NM-E13 |
| 5 | M3 Ashrak blade | AN (needs ini event) | owner NM-C15a | yes | NM-D15 (CP-P5) |
| 6 | M4 `melee_punch` | IB (`melee_gen.fev`, misreferenced) | mislabelled | no | NM-E13 (r3d) |
| 7 | M5 interrupt misspelling | IB (seed string) | not a limitation | no | NM-E13 (r3d) |
| 8 | M6 drone hit, 69 and 1396 | AN (seed binding) | mislabelled | yes | NM-E13 (r3d) |
| 9 | M9 ScavDog 76 hit and death | AN (seed binding) | mislabelled | yes | NM-E13 (r3d) |
| 10 | M10 absent for 71-75 and 80 | NE (Editor tree, donors) | not exhausted | no | NM-C09b |
| 11 | M11 Bull Jaffa 82 unarmed (`HM-Hand2Hand`) | NE (zero name hits in 3 trees; donor not read) | not exhausted | no | NM-C09b |
| 12 | U4 HMn voice, U2 FMOD case | NE (zero `HMn` name hits in 3 trees) | open items | no | NM-C09b |
| 13 | PRU `Flyer_Animset` attack clip | NE (donor `Tank_Animset` not read) | not exhausted | no | NM-C13c |
| 14 | 74 AMBRat attack clip | NE (donor AnimSets not read) | not exhausted | no | NM-C13c |
| 15 | Female ribbon `sMAttack` | NE (zero name hits; male donor not read) | not exhausted | no | NM-C13c |
| 16 | `sHitS` / `sHitC` burst and crit | NE (code route, not an asset search) | not exhausted | no | NM-C13c; NM-E13b |
| 17 | 1562 lineup bind pose | NE (zero name hits in 3 trees) | not exhausted | no | NM-C13c |
| 18 | 77 and 3500-3510 `<Unknown Ability>` | NE (Editor ability tables not read) | not exhausted | no | NM-C13c; BD-L5 |
| 19 | Lo'taur and Prime pet abilities | NE (zero name hits in 3 trees) | no owner packet | no | BD-L7 (owner decision) |
| 20 | Straegis pet abilities deal no damage | U (gameplay defect, not an asset) | routed NM-E07 | no | NM-E07 (r3d) |
| 21 | 81 no attack before NM-K08 | NE (owned; asset search not the blocker) | owned | no | NM-K08 |
| 22 | Titan phases | NE (owned; not an asset question) | owned | no | NM-K03, K04 |
| 23 | Row 3120 | NE (owned; not an asset question) | owned | no | NM-C14 |
| 24 | `goauld.md` lines 56, 57 | NE (owned) | owned | no | NM-D15 |
| 25 | `jaffa.md` lines 83, 237, 247 | NE (owned) | owned | no | NM-C08, D10 |
| 26 | Assignment rows, owner unnamed | U (no owner named) | check at NM-E07 gate | no | NM-E07 gate |
| 27 | `re/titan-restoration.md` line 78 | NE (server-only effect) | fine | no | none |
| 28 | Target-frame portrait P1-P4 | NE (owned) | owned | no | NM-A20 |
| 29 | Twilla upper half (OD-5) | U (owner-gated) | owner-gated | no | OD-5 (owner) |
| 30 | U15 Sockets | U (tooling, no consumer) | fine | no | none |
| 31 | Horden (D-NM9) | U (MOB_Horden.upk present by name in QA, Launcher and Editor; contents and the missing assets not read) | owner decided, no reconstruction | yes | NM-D33, then D-NM41 |
| 32 | BabyLenny 1557, G4 turret, D19 log names | NE (`MOB_Lenny.upk` name hit; turret model miss by name) | not exhausted | yes | NM-C13c |
| 33 | `Wep-AG.upk` and editor `Src` for OD-2 option (c) | OA (`Wep-AG.upk` present, Editor only; content not read) | owner NM-C15a | yes | NM-C09b, NM-C13c |

Row 7 changes its verdict wording only: the packet (NM-E13 r3d) is the same as the audit's.

Rows 21-23 and 25 are owned temporary limitations: their owner packet is named, so the asset question is not their blocker. Class NE is used only because no asset search was run for them here.

### § 3.1 CP-L rows of `client-patch-requirements.md` § 3

- **CP-L1** = audit row 1: class **AN** (`weapAsg drone_attack_*` present, not activated, as the audit notes). Editor tree not searched exhaustively. Packet NM-C09b. Changed.
- **CP-L2** = audit row 2: class **AN** (`abil_strae` present, not activated). Editor tree not searched exhaustively. The beam mapping is BD-L3 (owner, open). Packet NM-C09b. Changed.

## § 4 Class tally (33 rows)

- AN: 5 (rows 1, 2, 5, 8, 9).
- IB: 2 (rows 6, 7).
- OA: 1 (row 33).
- U: 5 (rows 20, 26, 29, 30, 31).
- NE: 20 (the rest).
- Confirmed original asset: 0. Reconstructed: 0. Incompatible with the current body or client build: 0. Not found by the searches performed: 0. Confirmed missing from the inspected sources: 0.

## § 5 Changed-rows summary

Changed (verdict or owner differs from the audit):

| Rows | From | To | Packet |
|---|---|---|---|
| 1, 2 (CP-L1, CP-L2) | not exhausted | AN, activation step named | NM-C09b |
| 5 | owner NM-C15a | AN, routed to the client patch | NM-D15 (CP-P5) |
| 8, 9 | mislabelled | AN, seed binding | NM-E13 (r3d) |
| 31 | owner decided, fine | U, search reopened | NM-D33, then D-NM41 |
| 32 | owner NM-C15a, then NM-C13c | NE, turret and log names still open | NM-C13c |
| 33 | owner NM-C15a | OA (`Wep-AG.upk` in the Editor tree) | NM-C09b, NM-C13c |

Every changed row names a packet (C15b-3). Row 7 changes wording only (§ 3).

## § 6 Known-limitation status

- No row is a Known limitation yet. The rows that could be (11, 12, 17, 19) are NE, because this packet searched three trees by name only. A Known limitation needs a `not found` or `confirmed missing` class with every NM-C15b tree listed; that means the content searches of NM-C09b and NM-C13c, plus the sources of § 1.
- CP-L1 and CP-L2 stay pending (r3d): they are not limitations.

## § 7 Deviations, gaps and open items

- Betaarchive and Naquadah leads: **not read** (no web tool). Recorded as a deviation.
- The Horden name hit is MOB_Horden.upk in all three trees; its contents are not read here and are left to NM-D33.
- Row-level NPC deletions inside modified seed files were not searched in this packet (not searched exhaustively).
- The file `docs/reverse-engineering/findings/horden-assets.md` exists in this worktree; its NM-D33 section was not read in this packet.
- Session 1 figures marked *carried* were not re-verified in this session.
- External count: 37580 here against 37605 in session 1; not reconciled.
- `HT-Building.upk` identity in QA and Launcher: not re-checked (carried).
- Name-level zero hits do not exclude clips or rows inside packages; those rows stay NE.
- The lab was not used. No game was run. No client tree was written.
