# NM-B06 NID cover selection (investigation)

Status: TEST ONLY / NOT TESTED LIVE. No runtime code changed. Evidence: CURRENT CIMMERIA IMPLEMENTATION (scorer and seek read in source; per-term table, seek pick and hold rows from the live-DB test run). Lane log (per-term table, seek pick and hold rows, rerun with `--no-capture`): `C:\Users\Steve\AppData\Local\cimmeria-build\logs\nm-b06\20261129-162102-63160.log`, last check `status=ok exit=0 ran=123.732s` for `live-db-test.ps1 nid_cover_selection --no-capture`.

## Source and tests

- Scorer: `crates/cell-cover/src/cell/cover/scoring.rs` (weights `distance` 1.0, `def_cover` 1.0, `off_cover` 0.5, `move_` 0.3, `cross_path` 0.2, `cover` 1.0; `MAX_COVER_DISTANCE` 30 m).
- Seek limits: `crates/cell-cover/src/cell/cover/ai_integration.rs:397-405` (`IN_RANGE_MAX_MOVE` 10 m, line 53, when the target is in range; `PICK_RANGE_MARGIN` 2 m, line 51).
- Investigation: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/reference/nid_cover_selection_investigation.rs`, tests `investigation_nid_cover_scores` (table, unlimited pick and seek pick, no DB) and `live_db_investigation_nid_cover_choice` (live DB `sgw_nm_b06`, 6 AI passes per distance). Both assert: the unlimited pick is `130000176/0` at 8, 12 and 18 m; the seek pick is `130000145/1` at 8, 12 and 18 m; `130000145/1` is a candidate; pass 1 holds nothing and pass 6 holds `130000145/1`. Both passed on the rerun; the DB ran (`reload-db: OK` into `sgw_nm_b06`, `2 passed`, `10464 skipped` are other tests in the nextest filter; the reload logged a temp-file lock from a concurrent run and counted 366 content chains, against 955 in the earlier run, and the picks were unchanged).

## Findings

1. Scorer without reach limits: at 8, 12 and 18 m the unlimited pick is `130000176/0` (idx 1287, 21.49 m from the NID) at scores 3.488, 3.557, 3.600. The runner-up is `130000228/1` at 8 and 12 m (3.3947, 3.3516) and `130000228/0` at 18 m (3.4435); `130000177/1` follows. Status: Current Cimmeria runtime observed (table, not the live pass).
2. The AI never scores `130000176/0`. When the target is in range, the seek caps the walk at `IN_RANGE_MAX_MOVE` (10 m) and the threat at attack range minus `PICK_RANGE_MARGIN` (`ai_integration.rs:397-405`), and `pick_best_filtered` drops every node over the walk cap before scoring. This is a hard filter, not a score term. `130000176/0` (21.49 m) is filtered at 8, 12 and 18 m by the walk cap at every distance; at 18 m its distance to the player (32.16 m) also exceeds the 28 m threat limit (30 m default range minus 2 m), and at 12 m it clears that limit by 0.23 m (27.77 m). Among the nodes within 10 m, `130000145/0` (6.05 m) and `130000217/0` (7.34 m) face away and are not pickable, and `130000145/1` (6.40 m, facing the threat) is the only pickable one. The seek pick is therefore `130000145/1` at every distance: scores 2.713, 2.789, 2.936 with threat distances 12.79, 16.52, 22.29 m (lane log, `seek pick` lines). The seek's shot check and slot reservations are not modelled in `pick_seek`. Status: Current Cimmeria runtime observed (lane log seek pick rows) plus source read.
3. Live hold: the live NID holds `130000145/1` from AI pass 2 onward at 8, 12 and 18 m; pass 1 holds no slot. The hold is explained by the same 10 m walk cap (at 18 m also by the threat limit): `130000145/1` is the only pickable node the cap leaves in reach, so it is the seek pick at each distance. Status: Current Cimmeria runtime observed (live-DB) plus source read.
4. Engagement range: the unlimited pick is the same node (`130000176/0`) at 8, 12 and 18 m, so the scorer alone shows no response to player distance. The NID's preferred range (seed field or constant) is not traced in this packet. Not tested.
5. No change (per packet step 4): a cover walk drops launches (`fight.rs` lines 240-244, NY-54j). Fire-while-walking is D-NM7 (fire only when facing the target, with line of sight).
6. Facing: each table line carries `facing_threat` (the node's facing has a positive cosine with the direction to the player) or `facing_away`. `130000176/0` and `130000145/1` face the threat at all three distances; `130000145/0` faces away at all three. The candidates facing away (the wall-side nodes behind the NID):
   - 8 m (26 nodes): 130000145/0, 130000158/0, 130000158/3, 130000158/5, 130000160/1, 130000161/0, 130000161/2, 130000163/1, 130000177/0, 130000177/2, 130000193/1, 130000195/0, 130000195/3, 130000199/0, 130000201/0, 130000201/3, 130000202/0, 130000202/3, 130000205/0, 130000205/1, 130000206/4, 130000207/1, 130000209/1, 130000209/2, 130000217/0, 130000228/2.
   - 12 m (26 nodes): the 8 m set, with 130000195/2 added and 130000201/3 dropped.
   - 18 m (27 nodes): the 8 m set, with 130000195/2 and 130000201/1 added and 130000201/3 dropped.
   Status: Current Cimmeria runtime observed (table).

## Scorer table (without the reach limits: what the score alone prefers)

The per-term table below is the scorer without the reach limits, the score alone. The table test prints five columns (orientation is `def_cover` + `off_cover`, the scorer's six weights). Pick `130000176/0` minus `130000145/1`, weighted terms from the lane log:

| Player distance | Distance (w 1.0) | Orientation (w 1.5) | Walk (w 0.3) | Cross path (w 0.2) | Cover quality (w 1.0) | Gap (pick minus near) |
|---|---|---|---|---|---|---|
| 8 m | +0.415 (0.841 vs 0.426) | +0.146 (1.494 vs 1.348) | -0.151 (0.085 vs 0.236) | +0.025 (0.068 vs 0.043) | +0.340 (1.000 vs 0.660) | 0.775 (3.488 vs 2.713) |
| 12 m | +0.375 (0.926 vs 0.551) | +0.178 (1.478 vs 1.300) | -0.151 (0.085 vs 0.236) | +0.025 (0.068 vs 0.043) | +0.340 (1.000 vs 0.660) | 0.768 (3.557 vs 2.789) |
| 18 m | +0.257 (1.000 vs 0.743) | +0.193 (1.447 vs 1.254) | -0.151 (0.085 vs 0.236) | +0.025 (0.068 vs 0.043) | +0.340 (1.000 vs 0.660) | 0.664 (3.600 vs 2.936) |

Reading: on score alone the walk term is the only term that favours `130000145/1` (by 0.151 at every distance). The distance term (cover-to-threat distance, saturating at 30 m) is the largest single term favouring `130000176/0` at 8 m (+0.415) and 12 m (+0.375). At 18 m the cover quality term is the largest (+0.340 against +0.257), because quality does not change with distance and the distance gap shrinks. Orientation adds +0.146 to +0.193 and cross path +0.025. These terms explain why the score alone prefers `130000176/0`; they do not explain the AI's choice, which the walk cap decides (item 2). Status: Current Cimmeria runtime observed (table values, not the live pass).

## Acceptance

- Reach cap (replaces the former "rejecting term" bullet): `130000176/0` is removed by `IN_RANGE_MAX_MOVE` (21.49 m walk against the 10 m cap), a hard filter, not a score term (at 18 m the 28 m threat limit also removes it). Among the nodes within the cap, `130000145/1` is the only one that faces the threat, so the seek pick is `130000145/1` at 8, 12 and 18 m (lane log `seek pick` rows). Status: Current Cimmeria runtime observed (lane log) plus source read.
- Seed check: the node is not missing from the seed; it is scored (rows present in the 8, 12 and 18 m table).

## NM-B07 shape (no code)

Keep the scorer's cover weights, but make the choice of cover depend on the NPC's engagement band, not on the cover-to-threat distance alone. NM-B07 adds a band term that rewards the node whose NPC-to-threat distance sits in the NID's preferred range, and a hold rule: a slot the NPC already holds is kept while it stays in band and in line of sight. The live hold is explained by the 10 m walk cap, and at 18 m also by the 28 m threat limit (item 3). NM-B07 has to decide between raising or removing `IN_RANGE_MAX_MOVE` for ranged NPCs and adding an engagement-band term, since the band term alone cannot reach a node the 10 m cap filters out. Firing while repositioning follows D-NM7 (shot only when facing the target and in line of sight); `fight.rs` lines 240-244 stay untouched in NM-B06 and NM-B07 needs its own line-range decision.

## Open items

- C. Trace the NID's preferred engagement range (seed field or constant).
- D. The live NID's ability range (it sets the threat limit; 30 m assumed). At 12 m `130000176/0` clears the 28 m limit by 0.23 m, so a shorter real range removes it there too. Carried to NM-B07.
