# NM-J39 ruling 1: no 8 m turn ring for spawn 14361 (template 34)

> **Type:** architect ruling. **Date:** 2026-12-14. **Input:** `.claude/reports/npc-combat-master/NM-J39-coder.md` (blocked: `no turn ring for spawn 14361`, all 8 bases x 2 signs). **Ruling:** ARCHITECT RULING D-NM118 (amendment 1).

## Ruling

Accept an absent ring for 14361. No radius, offset or seed change.

- L09 is a humanoid turning row (J3 § 5.4: M1 yaw, M2 arrival, M7 `pre_turn_hold`, M8 frames). Nothing in it is specific to template 34; the stepped-turn path is the same for every Staff Jaffa body.
- S2 already has a second Staff Jaffa, 1381 at 14304 (14303 despawned), and its 8 m ring exists (base 45, sign -1). **L09 in S2 runs on 14304, not 14361.** The other uses of the ring are L15 (14305, ring `+90`, found) and nothing for 14361.
- 14361 keeps its 3.5 m and 3.12 m stops (both found); CB-1 needs only the 3.12 m one.
- Why not a second radius or offset set: it would need a diagnostic run to find which stop fails (likely the NR pen walls: the J32 15 m stop also missed bearing 0), costs another lane round, and buys a ring no row uses.

## Exact change for the packet-coder (replaces § 3 Write 1.2, 1.4 and 2 where they differ)

Worktree, rules 1-8, lane order, file caps and commit subject are unchanged from `work-packets-ad8-j36.md` § 3. Keep the uncommitted work in the worktree; change only this:

1. `j3_stops.rs`, after `TURN_OFFSETS_DEG`, add:
   `/// Spawns that need a turn ring: L09 runs on 14304 (1381) in S2, L15 uses 14305 +90; 14361 (template 34) has no 8 m ring and no row needs one (D-NM118 amendment 1).`
   `const TURN_RING_SPAWNS: [i32; 3] = [14303, 14304, 14305];`
2. In `j3_rerun_stops_exist_for_the_staff_jaffa_bodies`, wrap the `turn_ring` call and its prints in `if TURN_RING_SPAWNS.contains(&id) { ... }`. The panic text stays `"no turn ring for spawn {id}"`. Add one sentence to the test's doc comment: `Turn rings are required for TURN_RING_SPAWNS only.` The revert proof is unchanged (drop the partner exclusion in `stop_at`; panic `no stop for spawn 14303 at 3.5 m`).
3. Lane order as rule 3, then the revert proof, then the doc table, then commit.

## Expected output and doc table

The test must print these (from the blocked run; any difference is a stop, return `blocked`):

| Spawn | Template | Stop | .gotolocation |
|---|---|---|---|
| 14303 | 1380 | 3.5 m | `40.00 4.93 -886.50` |
| 14304 | 1381 | 3.5 m | `40.00 5.19 -896.50` |
| 14305 | 1382 | 3.5 m | `175.00 17.85 -1021.50` |
| 14361 | 34 | 3.5 m | `150.00 5.68 -876.50` |
| 14361 | 34 | 3.12 m | `150.00 5.68 -876.88` |
| 14303 | 1380 | ring base 0 sign 1 | six lines `+0` .. `+180` |
| 14304 | 1381 | ring base 45 sign -1 | six lines |
| 14305 | 1382 | ring base 0 sign 1 | six lines |

`spawn-registry.md` § `J3 rerun stops (NM-J39)`: as § 3 Write 2, but **23 rows**: four 3.5 m rows, one 3.12 m row, and six ring rows each for 14303, 14304 and 14305 (18), coordinates copied from the test output. After the table add the line: "14361 (template 34) has no 8 m turn ring (all 8 bases x 2 signs fail); no row needs one. L09 in S2 runs on 14304 (1381) (D-NM118 amendment 1)." `Before the pull`: `.despawn 14304` for 14303 rows, `.despawn 14303` for 14304 rows, `none` otherwise.

## Ledger edits owed (architect, not this packet)

- `work-packets-ad8-j36.md` § 3 Goal and Stop rule: ring for 14303-14305 only. § 4.3 S2: "L09 by teleport round the 14304 ring" (14303 despawned), not 34's.
- README § Decisions: D-NM118 amendment 1 as above.