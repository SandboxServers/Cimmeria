# NR-32b coder report

Status: code written, UNVERIFIED (lane refused: 9 GB free on B:, below the 10 GB floor).

Changes: seed rows 210, 211 (entity_templates.sql) and lineup 1535, 1536 set to 4 with C5 comments; harset HARSET_SET_PROBE_TEMPLATES rebased (set 5 synthetic, Option<i32>); goauld.rs mod harset (no-DB + live_db_ashrak_fights_with_set_4); evidence-registry B6 row. No sentinels consumed.

Not yet run: fmt check, clippy, nextest, live-db harset.

Verified (continuation 2): fmt clean, clippy -p cimmeria-cell-combat --all-targets -D warnings ok, nextest harset+goauld 33 passed, live-db-test harset 109 passed.
