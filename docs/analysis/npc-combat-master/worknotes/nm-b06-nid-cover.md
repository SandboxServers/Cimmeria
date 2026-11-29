# NM-B06 NID cover selection (investigation)

Status: TEST ONLY / NOT TESTED LIVE. No runtime code changed. Evidence: CURRENT CIMMERIA IMPLEMENTATION (scorer read in source; table and hold rows from the live-DB test run). Lane log: `C:\Users\Steve\AppData\Local\cimmeria-build\logs\nm-b06\20261129-153748-50284.log`, last check `status=` line recorded in the report.

## Source and tests

- Scorer: `crates/cell-cover/src/cell/cover/scoring.rs` (weights `distance` 1.0, `def_cover` 1.0, `off_cover` 0.5, `move_` 0.3, `cross_path` 0.2, `cover` 1.0; `MAX_COVER_DISTANCE` 30 m).
- Investigation: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/reference/nid_cover_selection_investigation.rs`, tests `investigation_nid_cover_scores` (table, no DB) and `live_db_investigation_nid_cover_choice` (live DB `sgw_nm_b06`, 3 passes per distance). Both passed; the DB ran.

## Findings

1. At 8, 12 and 18 m the table pick is `130000176/0` (idx 1287) at scores 3.488, 3.557, 3.600. The runner-up is `130000228/1` or `130000177/1`. The candidate `130000145/1` (move 6.40 m, the nearest) scores 2.713, 2.789, 2.936. Status: Current Cimmeria runtime observed (table, not the live pass).
2. Which term rejects `130000145/1` (the node the packet calls the rear wall; the test's "rear" label is only `pos.x < npc.x`, not wall orientation). Per-term values are not logged, so the split below is computed from the logged `move_dist` and `threat_dist` with the default weights:

| Player distance | Distance term, pick minus rear (w 1.0) | Move term, pick minus rear (w 0.3) | Gap (pick minus rear) | Residual (def/off/cross/quality) |
|---|---|---|---|---|
| 8 m | +0.414 | -0.151 | 0.775 | +0.512 |
| 12 m | +0.375 | -0.151 | 0.768 | +0.544 |
| 18 m | +0.257 | -0.151 | 0.664 | +0.558 |

   Reading: the move term is the only term that favours the rear node. The distance term (cover-to-threat distance, saturating at 30 m) favours the far node by 0.26 to 0.41. The residual group (`def_cover` x1.5 through `off_cover`, `cross_path` and cover quality) favours the pick by about 0.5 at every distance. So the rejecting terms are the cover orientation and quality group and the distance term. The orientation/quality split is UNRESOLVED until the node's `orient` and `quality` are logged per term.
3. Live hold: the live NID holds `130000145/1` from AI pass 2 onward at 8, 12 and 18 m; pass 1 holds no slot. The table pick never selects `130000145/1`, so the live hold does not come from this scorer pick. Status: Current Cimmeria runtime observed (live-DB). Cause UNRESOLVED.
4. Engagement range: the table pick is the same node (`130000176/0`) at 8, 12 and 18 m, so the scorer shows no response to player distance. The NID's preferred range (seed field or constant) is not traced in this packet. Not tested.
5. No change (per packet step 4): a cover walk drops launches (`fight.rs` lines 240-244, NY-54j). Fire-while-walking is D-NM7 (fire only when facing the target, with line of sight).

## Acceptance

- Rejecting term: the cover orientation and quality group (`def_cover`, `off_cover`, `quality`) outweighs the move term by about 0.5 at every distance; the distance term is second. Per-term confirmation needs the logged split (open item A).
- Seed check: the node is not missing from the seed; it is scored (rows present in the 8, 12 and 18 m table).

## NM-B07 shape (no code)

Keep the scorer's cover weights, but make the choice of cover depend on the NPC's engagement band, not on the cover-to-threat distance alone. NM-B07 adds a band term that rewards the node whose NPC-to-threat distance sits in the NID's preferred range, and a hold rule: a slot the NPC already holds is kept while it stays in band and in line of sight, so the live hold is explained by the rule rather than by chance. Firing while repositioning follows D-NM7 (shot only when facing the target and in line of sight); `fight.rs` lines 240-244 stay untouched in NM-B06 and NM-B07 needs its own line-range decision.

## Open items

- A. Log `def_cover`, `off_cover`, `cross_path` and `quality` per candidate to split the residual group.
- B. Trace what keeps `130000145/1` held from pass 2 (slot hold path outside the table pick).
- C. Trace the NID's preferred engagement range (seed field or constant).
