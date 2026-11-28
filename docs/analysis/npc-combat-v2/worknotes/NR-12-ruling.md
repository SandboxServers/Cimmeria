# NR-12 ruling: B1 lineup rows whose source carries another set

Date: 2026-11-28. Author: architect. Trigger: the NR-12 coder returned blocked (worknote `nr-12/docs/analysis/npc-combat-v2/worknotes/NR-12.md`). The NR-11 guard `debug_area_lineup_live_db_sets_mirror_the_source` failed on (lineup, set, source, source set) (1412, 366, 24, 3), (1426, 366, 146, 3), (1436, 366, 178, NULL), (1438, 366, 215, 3), (1448, 366, 170, 3).

## Ruling: re-spec. No guard exception; the mirror rule (D-NR4) wins over the batch-spec row

1. **(a) Four lineup rows take their source's V1 set 3, not 366.** 1412 (source 24 NID Guard), 1426 (146 NID Guard - Castle outside), 1438 (215 Opheltes) and 1448 (170 Castle_Muelbach) go to set **3**. Set 3 is the V1 "NID guard (SMG)" set (559 Automatic Weapon Auto Attack), so these actors still carry a real firearm set. This is a recorded deviation from batch-spec section 4.
2. **The sources keep set 3.** 24, 146, 170 and 215 already had V1 set 3 (the V1 proof of the 559 path), so NR-01 never put them in the B1 backlog. weapon-map.md point 2 chose a new set 366 so that the NID Guard would not change. 24, 146 and 170 are hostile (faction 10) world NPCs. Moving them to 366 would add 595 to live hostile combat, which is out of scope.
3. **(b) Template 178 moves to 366, so 1436 keeps 366.** 178 Castle_SgtStanton is a genuine B1 firearm human: an SMG body, faction 1, level 50, the base look of 188 Castle_SgtStanton_Standoff (which is on NR-12's list), and it has no world spawn (placeholder-inventory.md:192). NR-01 dropped it only because it has no spawn. Arming it changes nothing in any world, and its source then mirrors cleanly.
4. **(c) The guard stays as NR-11 merged it.** The failing run above is its proof.

## What the coder edits (worktree nr-12; R1-R11 unchanged)

- `entity_templates.sql`, row `VALUES (178,` (hint: line 568): `ability_set_id` NULL to 366. Put the B1 C5 line above it: `-- STRONGLY INFERRED (NR-12): AR/SMG human -> set 366 (559 + 595), weapon-map.md`.
- lineup 1412, 1426, 1438, 1448: set 366 to 3. Replace the set-366 C5 line on each with `-- STRONGLY INFERRED (NR-12): lineup mirrors source <src> set 3 (D-NR4)`, using 24, 146, 215 and 170 for `<src>`.
- lineup 1436: no change (366 with the B1 comment).
- `roster/firearms.rs`:
  - `SET_366` becomes 13 ids: 10, 174, 175, 178, 187, 188, 419, 425, 1331, 1410, 1433, 1434, 1436.
  - Add the set-3 mirrors (1412, 1426, 1438, 1448) to the pairs next to the set-1 mirrors (1411, 1450). The count assert becomes 19.
  - `WORLD_FIREARMS` adds 178 (9 ids).
  - Update the doc comments to match: 13 on 366, 4 on set 3, 2 on set 1.
  - Test 2 (the 174 probe) is unchanged.
- `evidence-registry.md` B1 table:
  - NR-12 row (~322): 13 templates on 366, 178 included; 1412, 1426, 1438 and 1448 mirror V1 set 3; 1411 and 1450 mirror set 1. Deviation: "D-NR4 mirror over batch-spec section 4; see worknotes/NR-12-ruling.md".
  - Runtime-test row (~41): the three firearms.rs tests, plus the lineup guard.
  - Run R6.
- No other file changes. `live_db_castle_population` and `live_db_castle_standoff` name 178 for faction and level only, so they still pass. Name both in Findings.

## Evidence and lane

- Lane steps 1-5. `debug_area_lineup` must pass and `firearm` must pass with the new counts.
- Revert proofs:
  - 174 to NULL fails tests 1 and 2.
  - 1412 back on 366 fails the guard; this run already shows it.
  - Restore from a backup copy, never with git checkout.
- Report Findings: this deviation, and that batch-spec section 4 and the NR-12 rows table in work-packets-batches.md are superseded by this note. The wave-2 reviewer checks NR-12 against this note, not batch-spec. The architect folds it into the ledger at wave close.

## Effect on other packets

- **General rule from now on:** a lineup row always carries exactly its source's set. A row with a `NoTemplate_` tag carries none. When a spec row conflicts with that, the coder applies the mirror (or NULL), records the deviation and does not block. This matches the NR-13 deviation (DroneTank 1563, no source, stays NULL).
- **NR-13:** covered by its own deviation. 1564 mirrors source 4, so it must equal template 4's set; the reviewer checks this.
- **NR-14:** 1554 and its source 74 both go to 380 in one packet; no conflict.
- **NR-15:** no change. 178 now resolves from set 366, so the printed Unresolved count drops by one.
- **NR-26a/26b:** the general rule applies to every row.
- **NR-34:** pins nothing touched here.