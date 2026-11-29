# NM-B06 NID cover selection (investigation)

Status: TEST ONLY / NOT TESTED LIVE. No runtime code changed. Evidence: CURRENT CIMMERIA IMPLEMENTATION (scorer read in source; per-term table and hold rows from the live-DB test run). Lane log (per-term table and hold rows, rerun with `--no-capture`): `C:\Users\Steve\AppData\Local\cimmeria-build\logs\nm-b06\20261129-160141-73076.log`, last check `status=ok exit=0` for `live-db-test.ps1 nid_cover_selection --no-capture`.

## Source and tests

- Scorer: `crates/cell-cover/src/cell/cover/scoring.rs` (weights `distance` 1.0, `def_cover` 1.0, `off_cover` 0.5, `move_` 0.3, `cross_path` 0.2, `cover` 1.0; `MAX_COVER_DISTANCE` 30 m).
- Investigation: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/reference/nid_cover_selection_investigation.rs`, tests `investigation_nid_cover_scores` (table and pick, no DB) and `live_db_investigation_nid_cover_choice` (live DB `sgw_nm_b06`, six AI passes per distance). Both assert: the table pick is `130000176/0` at 8, 12 and 18 m; `130000145/1` is a candidate; pass 1 holds nothing and pass 6 holds `130000145/1`. Both passed on the rerun; the DB ran (`reload-db: OK`, `2 passed`).

## Findings

1. At 8, 12 and 18 m the table pick is `130000176/0` (idx 1287) at scores 3.488, 3.557, 3.600. The runner-up is `130000228/0` or `130000177/1`. The candidate `130000145/1` (move 6.40 m; `130000145/0` at 6.05 m is nearer but faces away) scores 2.713, 2.789, 2.936. Status: Current Cimmeria runtime observed (table, not the live pass).
2. Which term rejects `130000145/1` (130000145/1, 6.40 m from the NID; the packet asks for the rear wall node(s) but names none, so this note uses this node and the west-of-NPC `rear` label, which is `pos.x < npc.x` only; 130000145/0, 6.05 m, is nearer but faces away). The table test prints the six scorer terms per candidate with the default `CoverWeights`; they sum to `score_node` within 1e-4 for every candidate. Pick `130000176/0` minus `130000145/1`, weighted terms from the lane log:

| Player distance | Distance (w 1.0) | Orientation (w 1.5) | Walk (w 0.3) | Cross path (w 0.2) | Cover quality (w 1.0) | Gap (pick minus near) |
|---|---|---|---|---|---|---|
| 8 m | +0.415 (0.841 vs 0.426) | +0.146 (1.494 vs 1.348) | -0.151 (0.085 vs 0.236) | +0.025 (0.068 vs 0.043) | +0.340 (1.000 vs 0.660) | 0.775 (3.488 vs 2.713) |
| 12 m | +0.375 (0.926 vs 0.551) | +0.178 (1.478 vs 1.300) | -0.151 (0.085 vs 0.236) | +0.025 (0.068 vs 0.043) | +0.340 (1.000 vs 0.660) | 0.768 (3.557 vs 2.789) |
| 18 m | +0.257 (1.000 vs 0.743) | +0.193 (1.447 vs 1.254) | -0.151 (0.085 vs 0.236) | +0.025 (0.068 vs 0.043) | +0.340 (1.000 vs 0.660) | 0.664 (3.600 vs 2.936) |

   Reading: the walk term is the only term that favours `130000145/1` (by 0.151 at every distance). The distance term (cover-to-threat distance, saturating at 30 m) is the largest single term against it at 8 m (+0.415) and 12 m (+0.375). At 18 m the cover quality term is the largest (+0.340 against +0.257), because quality does not change with distance and the distance gap shrinks. Orientation adds +0.146 to +0.193 and cross path +0.025. Both nodes face the threat (item 6), so the orientation gap is small. Status: Current Cimmeria runtime observed (table values, not the live pass).
3. Live hold: the live NID holds `130000145/1` from AI pass 2 onward at 8, 12 and 18 m; pass 1 holds no slot. The table pick never selects `130000145/1`, so the live hold does not come from this scorer pick. Status: Current Cimmeria runtime observed (live-DB). Cause UNRESOLVED.
4. Engagement range: the table pick is the same node (`130000176/0`) at 8, 12 and 18 m, so the scorer shows no response to player distance. The NID's preferred range (seed field or constant) is not traced in this packet. Not tested.
5. No change (per packet step 4): a cover walk drops launches (`fight.rs` lines 240-244, NY-54j). Fire-while-walking is D-NM7 (fire only when facing the target, with line of sight).
6. Facing: each table line carries `facing_threat` (the node's facing has a positive cosine with the direction to the player) or `facing_away`. `130000176/0` and `130000145/1` face the threat at all three distances; `130000145/0` faces away at all three. The candidates facing away (the wall-side nodes behind the NID):
   - 8 m (26 nodes): 130000145/0, 130000158/0, 130000158/3, 130000158/5, 130000160/1, 130000161/0, 130000161/2, 130000163/1, 130000177/0, 130000177/2, 130000193/1, 130000195/0, 130000195/3, 130000199/0, 130000201/0, 130000201/3, 130000202/0, 130000202/3, 130000205/0, 130000205/1, 130000206/4, 130000207/1, 130000209/1, 130000209/2, 130000217/0, 130000228/2.
   - 12 m (26 nodes): the 8 m set, with 130000195/2 added and 130000201/3 dropped.
   - 18 m (27 nodes): the 8 m set, with 130000195/2 and 130000201/1 added and 130000201/3 dropped.
   Status: Current Cimmeria runtime observed (table).

## Acceptance

- Rejecting term: the distance term (+0.415 at 8 m, +0.375 at 12 m) is the largest single term against `130000145/1`; at 18 m the cover quality term is (+0.340 against +0.257). The walk term (-0.151 at every distance) is the only term for `130000145/1`. Status: Current Cimmeria runtime observed (table values). The table does not explain the live hold (item 3).
- Seed check: the node is not missing from the seed; it is scored (rows present in the 8, 12 and 18 m table).

## NM-B07 shape (no code)

Keep the scorer's cover weights, but make the choice of cover depend on the NPC's engagement band, not on the cover-to-threat distance alone. NM-B07 adds a band term that rewards the node whose NPC-to-threat distance sits in the NID's preferred range, and a hold rule: a slot the NPC already holds is kept while it stays in band and in line of sight, so the live hold is explained by the rule rather than by chance. Firing while repositioning follows D-NM7 (shot only when facing the target and in line of sight); `fight.rs` lines 240-244 stay untouched in NM-B06 and NM-B07 needs its own line-range decision.

## Open items

- B. Trace what keeps `130000145/1` held from pass 2 (slot hold path outside the table pick).
- C. Trace the NID's preferred engagement range (seed field or constant).
