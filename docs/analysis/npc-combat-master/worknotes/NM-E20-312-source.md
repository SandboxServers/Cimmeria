# NM-E20: the 312-template source search

> Type: reference (search record). Audience: engineers and the NM-E07 / NM-E17 agents; the owner for the question to Lomiada. Last updated: 2026-12-01. Packet: NM-E20 (wave E2). Status: `TEST ONLY / NOT TESTED LIVE`. Companions: [roster-sources.md](../registry/roster-sources.md) (gap G10, the first search), [roster-owners.md](../registry/roster-owners.md) and [roster-owners-excluded.md](../registry/roster-owners-excluded.md) (the register), [tools/npc-roster/README.md](../../../../tools/npc-roster/README.md) (the coverage check).

Docs only. This note edits no register row, seed, code or other doc.

## 1. Result

**No source states "312 templates", and none of the sources searched (section 3) lists 312 NPC or creature templates; the cooked client .upk content, the agent board export and any legacy server database dump were not searched.** The 570 register stays the roster of record. The owner is asking Lomiada for her source (decision BD-L1), and this note gives her one concrete guess to confirm or reject.

| Question | Answer |
|---|---|
| Is there a file, table or document that lists 312 NPC/creature templates? | No. Every source in section 3 was searched; none holds such a list. |
| Does a count of the current templates equal 312? | Yes, by one grouping: **312 = `class = 'mob'` templates whose `event_set_id` is not null** (all of them carry event set 570, "Players default event set"). It equals 312 on 2026-11-29 and today, and was 308 on 2026-11-20. |
| Is that grouping the source? | Unconfirmed. Nothing documents it as an inventory, and a scan of about 100 column properties finds a second, unrelated 312 (section 4), so chance is a live explanation. Treat it as a question for Lomiada, not a finding. |
| Does the register need to change? | No. All 312 ids are already in the register (148 `audit`, 163 `preserve-passive`, 1 `removed (D-NM12)`), so nothing is missing or misrouted. |

Evidence classes used below: ORIGINAL EVIDENCE (the 2009 client, the Editor-download tree), CURRENT CIMMERIA IMPLEMENTATION (seeds, register, code), UNRESOLVED (anything else, including the legacy Giza database, which is a reconstruction).

## 2. Method

- **Database counts.** Read-only `SELECT`s against a scratch database on the bundled Postgres whose `resources.entity_templates` holds the seeds of this branch (570 rows). Nothing was written, reloaded or run in the lab. Helper tool: `psql` from `external/postgresql_server/bin`. The history rows in 3.6 came from a parser that is not in the repo; the rule is: count distinct template_id in every db/resources/Entities/Seed/entity_templates*.sql INSERT at the named revision.
- **Seed cross-check.** A small throwaway Python parser (`python -I`, kept outside the repo) reads every `entity_templates*.sql` at a given revision. At `HEAD` it reproduces the database exactly: 570 templates, 477 `mob`, 223 with an ability set, 312 `mob` with an event set. I used the parser for the history rows in section 3.
- **Register counts.** The register tables in `registry/roster-owners*.md`, parsed by a throwaway script. `python -I tools/npc-roster/coverage_check.py` exits 0 with no findings, so the register and the seeds agree.
- **Grep counts.** `Select-String -Pattern '\b312\b'` over the named paths.
- **Original evidence.** The client tree `SGW\Stargate Worlds-QA` and the Editor-download tree `SGW\Editor-download\extracted` were opened read-only. Nothing was written to either. Each use is named per source (owner decision BD-L2: the Editor-download tree counts as original evidence, with the source stated for each use).
- **Counting rule.** For each source I record every count that could define an "inventory" (templates by class, by spawn, by ability set, distinct names, distinct entity defs) and flag any that is 312 or within 2 of it.

## 3. Sources searched

### 3.1 Result table

| # | Source | Evidence class | Command or method | Counts it gave | 312? |
|---|---|---|---|---|---|
| A | `git log -S312` commits | CURRENT CIMMERIA IMPLEMENTATION | `git log -S312 --format=%h -- docs/analysis` (and each commit's diff, `git show <sha> -- docs/analysis`, lines with `\b312\b`) | 93 commits match the pickaxe before this note's own commits (the note itself adds more) (the brief's 15 is the subset from one earlier slice); none states a template inventory | No (3.2) |
| B | `entities.xml` copies in all worktrees | ORIGINAL (the file is the client's) | `Get-FileHash` of `entities\entities.xml` in each of 309 worktrees plus the main checkout | 302 copies, one hash; 7 worktrees lack the file; 18 entity types | No |
| C | Client tree `entities.xml` | ORIGINAL (client install) | compare `Stargate Worlds-QA\Common\res\entities` with `entities/` of the repo | 41 of 43 files byte-identical; 1 differs (`SGWEntity.def`); 1 client-only (`editor/DO_NOT_DELETE.txt`) | No |
| D | Client `.def` files in depth | ORIGINAL (client install) | `python -I` ElementTree count of `Properties`, `ClientMethods`, `CellMethods`, `BaseMethods` per `.def` | 36 `.def` files; 1233 members in 34 parsed files (431 properties, 172 client methods, 468 cell methods, 162 base methods) | No (3.3) |
| E | `docs/gap-analysis*` | CURRENT CIMMERIA IMPLEMENTATION | `Select-String '\b312\b'` over `docs/gap-analysis.md` and the other `gap-analysis*` files | 0 lines | No |
| F | SGW handoff pack v1.2 | UNRESOLVED (a third-party pack) | same grep over `docs/analysis/sgw-handoff-pack-v1.2` | 2 lines, neither about NPCs (3.4) | No |
| G | Editor-download tree | ORIGINAL (the Editor-download tree, BD-L2) | path listing, grep of `SGWGame\Config`, `Content\XML`, `Development\Src\SGW*`, file counts by type | 7199 files under `SGWGame`; no NPC or creature template data (3.5) | No |
| H | Project Giza references and the Giza database | UNRESOLVED (third-party reconstruction, not 2009 server data) | `git show 4b8dea9f2:.../entity_templates.sql` and `deprecated/db-monolithic-sql/db-deprecated/resources.sql`, rows counted by parser | **153** templates (133 mob, 14 being, 6 spawnable); 167 spawnlist rows | No (3.6) |
| I | `crates/.../debug_area_combat/roster/` code | CURRENT CIMMERIA IMPLEMENTATION | file list, line counts, grep | 22 test files, no template count, 0 lines with 312 | No |
| J | `tools/npc-roster/` output | CURRENT CIMMERIA IMPLEMENTATION | `python -I tools/npc-roster/coverage_check.py` | exit 0, no findings; the tool prints nothing on a pass; 0 lines with 312 in its files | No |
| K | The register | CURRENT CIMMERIA IMPLEMENTATION | parse of `roster-owners.md` and `roster-owners-excluded.md` | 570 rows; groupings in 3.7 | No |
| L | The live templates table (from the brief) | CURRENT CIMMERIA IMPLEMENTATION | SQL counts in section 4 | 570, 477, 223, 517, 305, 310, 314 (all ruled out before this packet) | No, except the grouping in section 5 |

Rows A to K were not searched before this packet. L is repeated so the table is complete.

### 3.2 A: the `git log -S312` commits

The pickaxe finds commits that add or remove the text `312` anywhere in their diff, so most hits are line numbers, hashes, coordinates and sequence ids. I opened the diff of every commit and read each added or removed line containing `312` as a whole word. Result, grouped:

| Group | Commits (short) | What `312` is |
|---|---|---|
| This campaign | `ca036bdc6` (#2128), `0c2a641ec` (#2105), `228cab1cc` (#2106) | template id 312, the "Debug Hub - Power Systems Crafting Station" (`not-npc`); and the packet text asking for "the 312-template inventory" (NM-E16, step 1). The phrase is written only in the NM-E16 packet text (work-packets-r3b.md:271) and in roster-sources.md (S1, G10); in both it is a request or a not-found record, not a list. |
| NPC combat docs | `5abdce319` (#2089), `05564fe10` (#2083), `e80c3b262` (#2117) | the same crafting station row in the placeholder inventory; ability sequence id 312 (`KIS-SA_Sing_Target`); sequence range 309-312 |
| UPK patcher | `4a2a98e99` (#2122), `a12994a0b` (#2119), `5c6af71c9` (#2115) | a name-table index `Dynamic [312]` and a file size containing `...704,312` |
| Crafting | `b3c384408` (#909), `4f3e0db03` (#868) | entity templates **310 to 314** are crafting stations; a blueprint line with a `312` column |
| Handoff pack | `d34d02771` (#674) | mission id 312 "Figuring Out the Plasma Beings"; "312 original production map files" (3.4) |
| Harset | `ea992a46f`, `79c2592a0`, `06f10900a` | spawn id 312, a spawnlist row, coordinates |
| Code line numbers | `066e4b913` (#2098), `851e9a1c5`, `eb919fa35`, `4ed823288`, `0bd5a2aec`, `20fc5a4df`, `720f1d23f`, `355ce51e7`, `88d4a1942`, others | source line numbers such as `spawn.rs:302-312`, `train.rs:235-312`, `orchestrator.rs:312` |
| Numbers in tools output | `b82e54f5b`, `ee899c2c0`, `8384862b8`, `733b183ad`, `32bb51b5d`, `2e813e7ab` | "312 events", "312.55 seconds", `$312.00` token cost |
| Map and asset data | `c32b28714`, `2e63719d4`, `d02501165`, `ce6da5adf`, `ea992a46f` | a StaticMesh row, `"names": 312`, actor coordinates |
| Docs prose | `ca52713b6` (#1948) | "`spawnlist.sql:1171` is `spawn_id` 412 with `template_id` 312. These are other namespaces." |
| No visible 312 in the added lines | About 53 commits (the rest) | no whole-word 312 in the diff; the pickaxe matched 312 inside a longer number such as 1312, 13312, 3123 or 3125 (spot-checked in 5 commits); none concerns NPC counts |

Conclusion for A: no commit adds or removes a statement that an inventory of 312 NPC or creature templates exists. The earlier search's reading ("none obviously about NPC counts") is confirmed by reading the diffs.

### 3.3 B, C, D: `entities.xml` and the `.def` files

| Item | Command | Count |
|---|---|---|
| Repo `entities/entities.xml` | tag count | 18 entity types: SGWSpawnableEntity, SGWBeing, SGWPlayer, SGWGmPlayer, SGWMob, SGWPet, SGWDuelMarker, SGWBlackMarket, Account, SGWEntity, SGWPlayerGroupAuthority, SGWSpaceCreator, SGWSpawnRegion, SGWSpawnSet, SGWPlayerRespawner, SGWCoverSet, SGWEscrow, SGWChannelManager |
| Worktree copies | `Get-FileHash` over 309 worktrees | 302 identical copies (hash prefix `834880A187`), 7 without the file |
| Client tree `...\Common\res\entities\entities.xml` | tag count and byte compare | 18 types, byte-identical to the repo |
| Client `Client\game\Common\res\entities` | file list | the same 36 `.def` files as `Stargate Worlds-QA\Common` |
| Repo `entities/defs` | `git ls-files` | 36 `.def` files (18 entity defs, 18 interface defs; `alias.xml` and `enumerations.xml` are not `.def`) |
| `.def` members, client | throwaway parser | 1233 (431 + 172 + 468 + 162); largest `SGWPlayer.def` 243, `SGWMob.def` 135, `SGWGmPlayer.def` 134, `MinigamePlayer.def` 98 |
| `.def` members, repo | same | 1252 in 35 parsed files; the 19 difference is mostly the unparsed client `SGWEntity.def` (client 5138 bytes, repo 4875 bytes), so the two are not comparable |
| Any per-file count 305-320 | scan | none |
| `\b312\b` in the client `res/entities` tree | `Select-String` | no lines |

The parser could not read `SGWEntity.def` in the client tree and one file in the repo; both totals are therefore "at least". No `.def` or `entities.xml` row describes an NPC template: the client knows entity classes, not templates. Templates are server data (`resources.entity_templates`).

Distinct entity defs, the one count here that could pass for an "inventory": 18 types, 36 `.def` files. Neither is 312.

### 3.4 F: the SGW handoff pack v1.2

Two lines contain `312`, in `docs/analysis/sgw-handoff-pack-v1.2/pack/references/`:

| File | Line | Meaning |
|---|---|---|
| `source_extracts/missions names descriptions and ids(1).txt` | 562 | mission id 312, "Figuring Out the Plasma Beings" |
| `world_content/SGW_Ihpet_Complete_Dev_Master_v1.md` | 1577 | a P0 task row: "312 original production map files" for Ihpet worlds 72/73 (the `Ihpet-*` map files in the client: 310 `.umap` files by prefix in the Editor-download tree, a related but different count) |

Neither is an NPC or creature template list. The pack's own audits (`audits/`) do not state a template count. Do not mistake the Ihpet map-file figure for the inventory: it is a map-file count, and the pack gives no template list.

### 3.5 G: the Editor-download tree (BD-L2: original evidence)

Source named for each use: `SGW\Editor-download\extracted` (the Editor install, a 2009 build). Read-only.

| Probe | Result |
|---|---|
| `Development\Src\SGWGame` | 51 files: 43 `.uc`, 3 `.h`, 2 `.cpp`, 1 `.inc`, 1 `.sha`, 1 `.vcproj`. NPC-related names: `BWNPCFilter.uc`, `SGWPawn.uc`, `SGWGamePawn.uc`, `SGWOfflineGamePawn.uc`. These are classes, not a template list. |
| `Development\Src\SGWEditor` | 5 files, no NPC data |
| `SGWGame` file counts | 7199 files: 5132 `.umap`, 638 `.fsb`, 411 `.upk`, 292 `.fev`, 150 `.layout`, 121 `.bmp`, 94 `.int`, 93 `.lua` |
| `.upk` by prefix | `AR` 48, `Ter` 23, `Cine` 16, `VFX` 16, `MOB` 15, `KIS` 14; 130 under a `Character` path; 15 named `MOB*` (the main client's `CookedPC` has the same 130 and 15) |
| `.umap` by world prefix | Lucia 892, agnos 683, Beta 631, Menfa 542, Tollana 507, Dakara 403, Egypt 401, Ihpet 310 |
| Any directory and extension group of 305-320 files | none |
| `\b312\b` in `Development\Src\SGWGame`, `SGWGame\Config`, `Content\XML` (3 files: `BindableActions*.xml`, `SystemOptions.xml`) | no lines |
| `Content\Script` | compiled `.u` packages and `Manifest.txt`; the only `312` is binary noise inside `Engine.u` |
| `Content\Maps` | shader caches; no NPC data |
| Other `.def` files in the tree (52) | FaceFX, TBB, libPNG, vorbis export lists; none is a BigWorld entity def |

Closest figure: 310 `Ihpet` `.umap` files, which is the same family as the handoff pack's "312 original production map files". It counts maps and is not a template count. The Editor-download tree has no NPC template table, because templates lived in the server database, which the tree does not contain.

### 3.6 H: Project Giza references and the Giza-era table

Giza is the reconstruction the seeds started from, so it is not original evidence. The table in `deprecated/db-monolithic-sql/db-deprecated/resources.sql`, and the first per-object seed (`4b8dea9f2`, 2026-03-02), are the earliest data in the repository. Both parse to the same 153 templates:

| Count | Value |
|---|---|
| Templates | 153 (ids unique) |
| By class | 133 `mob`, 14 `being`, 6 `spawnable` |
| With a faction | 141; with a level 142; with an ability set 3; with an event set 129; with a name id 69 (61 distinct); with a loot table 2 |
| `mob` with an event set | 129 |
| Legacy spawnlist rows | 167 |
| Other counts 100-700 in the legacy dump | `event_sets` 675, `speakers` 602, `blueprints` 498, `char_creation_visgroups` 300, `special_words` 280, `trainer_abilities` 169, `archetype_ability_tree` 169, `point_set_points` 117 |

None is 312. The Giza table is smaller than any later state, so it cannot be the origin of a 312 list. References to Giza in `docs/` (38 files) concern placeholders and provenance markers (6 lines in the seeds mention legacy or Giza origin, for example the `EARLIEST LEGACY DATA` markers); none carries a template count.

The seed history gives the growth of the current table, which matters for section 5:

| Revision (last commit before) | Templates | `mob` | `mob` with event set | With an ability set |
|---|---|---|---|---|
| 2026-05-24 and 2026-09-17 (`d65bf97c3`, `58a9e21c9`) | 153 | 133 | 129 | 3 |
| 2026-10-12 (`337bc72f9`) | 449 | 392 | 227 | 57 |
| 2026-11-01 (`851e9a1c5`) | 559 | 466 | 301 | 58 |
| 2026-11-20 (`21329df89`) | 566 | 473 | 308 | 58 |
| 2026-11-29 (`e1c514648`) and `HEAD` | 570 | 477 | **312** | 223 |

### 3.7 K: the register

| Grouping | Counts | 312? |
|---|---|---|
| Disposition | 239 `audit`, 241 `preserve-passive`, 88 `not-npc`, 2 `removed (D-NM12)` | No; no union of groups gives 312 |
| Owner | NM-E02 199, NM-E03 186, NM-E04 43, NM-E05 35, NM-E06 19, `-` 88 | No; no union gives 312 |
| Tags | `added-E09` 323 (largest), `set-390` 101, `set-4` 37, `set-3` 32 | No tag in 305-320 |
| Category (11) | no single group; unions of 4 to 7 categories reach 312 | Not meaningful: with 11 groups, unions hit most totals by chance |
| Seed file (16) | no single group; many unions reach 312 | Not meaningful, for the same reason |

## 4. Counts of the live templates table

All from `resources.entity_templates` (570 rows) and `resources.spawnlist` (853 rows, 17 worlds). A "312?" of "no" also means no value within 2 unless stated.

Reproduce the key counts with these queries. Run them against any database whose resources.entity_templates was loaded from the seeds at HEAD (570 rows).

```sql
SELECT count(*), count(*) FILTER (WHERE class='mob'), count(ability_set_id), count(event_set_id), count(*) FILTER (WHERE class='mob' AND event_set_id IS NOT NULL) FROM resources.entity_templates;  -- 570, 477, 223, 316, 312
SELECT count(*), count(DISTINCT template_id) FROM resources.spawnlist;  -- 853, 517
SELECT count(*) FILTER (WHERE class='mob'), count(*) FILTER (WHERE class IN ('mob','pet')) FROM resources.entity_templates WHERE template_id NOT BETWEEN 1410 AND 1599;  -- 310, 314
```

| Count | Value | 312? |
|---|---|---|
| Templates | 570 | no |
| By class | `mob` 477, `being` 79, `spawnable` 10, `pet` 4 | no |
| Id blocks | below 1410: 305; Debug Area block 1410-1599: 167; 1600 and up: 98 | no (305 is 7 away) |
| `mob` outside 1410-1599 | 310 | no (2 away) |
| `mob` + `pet` outside 1410-1599 | 314 | no (2 away) |
| With an ability set | 223; 23 distinct ability sets | no |
| `mob` with an ability set | 218; without 259 | no |
| Spawned (in `spawnlist`) | 517 distinct templates | no |
| By spawn and class | `mob` 663 rows / 435 templates; `being` 170 / 72; `spawnable` 20 / 10 | no |
| Spawn rows per world and templates per world | none between 300 and 325 | no |
| Distinct `template_name` | 570 | no |
| Distinct `display_name` (184 not null) | 183 (171 among `mob`) | no |
| Distinct `name_id` (401 not null) | 221 (160 among `mob`) | no |
| Distinct `name` | 6 | no |
| Distinct `body_set` | 33 (29 among `mob`) | no |
| Distinct looks (body set, two colours, skin tint) | 52 (48 among `mob`) | no |
| Distinct (body set, ability set) pairs | 50 | no |
| Distinct (name id, level, faction) | 282 | no |
| `event_set_id` not null | **316** (all event set 570), of which 312 `mob` and 4 `pet` | **316 is 4 away; the `mob` part is 312** |
| `components` not null | 485 | no |
| Faction 1 | 422 | no |
| `mob` + faction 1 | 346 | no |
| Level 1 | 371 | no |
| `spawn_sets` / `respawners` / `spawn_points` rows | 5 / 24 / 0 | no |
| `ability_sets` rows | 24 | no |

## 5. The grouping that yields 312

**`class = 'mob'` and `event_set_id IS NOT NULL`: 312 templates.**

```sql
SELECT count(*) FROM resources.entity_templates
WHERE class = 'mob' AND event_set_id IS NOT NULL;  -- 312
```

What it is: event set 570 is "Players default event set". Every `mob` that carries it counts. The 4 `pet` rows carry it too, so the whole not-null count is 316. The other 165 `mob` rows (161 of them are the Debug Area lineup passive display actors) have no event set.

Composition of the 312:

| By | Value |
|---|---|
| Id block | 232 below 1410, 6 in 1410-1599, 74 from 1600 up |
| Ability set | 136 with one, all in the below-1410 block |
| Spawned | 272 of 312 (192 + 6 + 74) |
| Register disposition | 148 `audit`, 163 `preserve-passive`, 1 `removed (D-NM12)` |
| Register owner | NM-E02 154, NM-E03 111, NM-E04 22, NM-E05 16, NM-E06 9 |
| In the register | 312 of 312 |

The 258 templates outside it are 91 `audit`, 78 `preserve-passive`, 88 `not-npc` and 1 `removed`.

Why it is a candidate: it is the set "mob templates that behave as combat-capable NPCs with a normal event set", it excludes the 161 lineup display actors, and it equals 312 on 2026-11-29, the day of the Lomiada handoff and the base of the campaign. It was 308 nine days earlier, so if Lomiada counted it, she counted it at the state of the repo she reviewed.

Why it is not accepted as the source:

- **Chance is a live explanation.** I scanned all 102 single-column values across 25 template properties and every combination of up to 3 of them, looking for a group of exactly 312 or 258 (570 minus 312). That found 29 hits. At two properties, the hits are `class = mob AND event_set not null` (312), the same set restated as `event_set not null AND flags = 0` (312), and `name_id not null AND respawn_secs null` (312, an unrelated group). The scan covers about 5 000 pairs against 570 possible counts, so a few exact hits are what chance alone produces. (scan script not kept; the two named pair hits were re-checked by SQL and are exact: event_set_id IS NOT NULL AND flags = 0 gives 312, name_id IS NOT NULL AND respawn_secs IS NULL gives 312)
- **No document defines the set this way.** Nothing in the repo or the handoff text names (the board export was not searched) "mobs with the default event set" as an inventory.
- **The handoff text itself never says "312".** It says "the previously established NPC and creature master inventory" (handoff line 831). The number comes from the review message, which is not committed.

## 6. Conclusion

1. None of the sources searched (client tree, Editor-download tree, Giza table, handoff pack) lists 312 NPC or creature templates. The cooked .upk content was not searched. The largest older table (the Giza reconstruction) has 153.
2. No repo document or commit states a 312-template inventory; every `312` is another namespace (a crafting station template, a mission id, an ability sequence, a map-file count, a line number).
3. No count of templates, spawns, ability sets, names, looks, defs or register groups equals 312, with one exception: the 312 `mob` templates that carry the default event set (section 5). That match is unconfirmed and may be chance.
4. **The 570 register stays the roster of record.** The register already contains all 312 candidate ids, so even if that is Lomiada's list, no template is missing and no row changes.
5. **BD-L1 stays open.** The owner is asking Lomiada for her source: the file, table or query she means by "the 312-template inventory", and the date of the data she counted.

### 6.1 Question for Lomiada (for the owner to send)

> Which 312-template inventory did you mean in the review: a file, a table or a query, and from which build or date? The repo has 570 templates. The only grouping we found that gives exactly 312 is "mob-class templates carrying the default event set". If that is your list, say so and we will close the gap; if not, please point us at the source.

### 6.2 What changes if she answers

| Her answer | Action | Owner |
|---|---|---|
| "Mobs with the default event set" | Record it in `roster-sources.md` as the S1 definition; no register change | NM-E07 |
| A file or table we do not have | Place it under `docs/analysis/npc-combat-master/evidence/`, diff it row by row against the register (one row per id: present, class, owner) | NM-E07 for old matrices, NM-E17 for new rows |
| A different count of the same seeds | Ask for the query; rerun section 4 against it | NM-E20 reopened |

## 7. Documentation debt and follow-ups

- `registry/roster-sources.md` section 2 and gap G10 still say "not located". This packet may not edit it; NM-E07 or the integration owner should add a pointer to this note and the section 5 candidate. G10 stays `not-found-by-search` until Lomiada answers.
- The brief names `e07_link_check.py`; the script does not exist in this checkout, so I checked this note's links by hand (every relative link above points at a file that exists).
- Decisions BD-L1 and BD-L2 are named in the packet brief, but I did not find a text of either in `docs/analysis/npc-combat-master/`; the owner-decisions file should carry them.
- The mob-with-event-set count was 312 only from 2026-11-29. If Lomiada counted earlier, this grouping cannot be her source; the history table in 3.6 shows the dates.
- Not done: the agent board export (no board access in this run) and the client's cooked `.upk` content for creature template tables (the client holds no templates; see 3.3).
