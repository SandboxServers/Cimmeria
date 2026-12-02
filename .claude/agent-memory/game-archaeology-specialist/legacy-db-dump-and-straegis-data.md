---
name: legacy-db-dump-and-straegis-data
description: Legacy Giza resources DB dump location (deprecated/db-monolithic-sql) and what it holds for Straegis 78/79; SGW\Src has no SGW content
metadata:
  type: reference
---

- The legacy (Giza-era) resources DB dump is `deprecated/db-monolithic-sql/db-deprecated/resources.sql`, about 23 MB. Use it as source "a+" for any search of legacy NPC data. It is legacy data, capped at EARLIEST LEGACY DATA. Today's `db/resources/` seeds were split from it in commit `4b8dea9f2`.
  - Template rows there have no health, focus, armour or rank columns. Level 1 is a placeholder on every row.
  - The spawn tables are small: `spawnlist` has 167 rows and `respawners` has 7.
- Straegis Titan 79 and Fighter 78 (NM-D34-79d, 2026-12-01):
  - Both legacy rows match today's seed, except the ability set is NULL.
  - Neither has a spawn row.
  - No original CME value exists in any source we hold.
  - Full record: `docs/analysis/npc-combat-master/re/straegis-original-data.md`.
- The legacy generic mob selection rule is in `deprecated/python/cell/SGWMob.py:233-292`. It casts the first usable ability in set order and retries after 0.5 s when nothing is usable.
- `C:\Users\Steve\source\projects\SGW\Src` holds engine and tool source only, with no SGW content. It returned 0 Straegis hits in 3,922 text files. Don't re-search it for content data.

Related: [[npc-name-ids-ny07]], [[straegis-titan-assets-nx04]].
