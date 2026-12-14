# NM-J32 ruling 1: the pinned Jaffa pair has no clear stop

Brief: the NM-J32 packet-coder returned `blocked` under the packet § 4.2 stop rule. Test `j3_stops_exist_for_every_staff_jaffa_fixture` panics with `no stop for spawn 14303 at 2 m` (lane log `logs/nm-j32/20261213-162125-8752.log`). Worktree `nm-j32`, branch `npc-combat-master/j3-j32`, HEAD `c361a5dcf`, two files uncommitted.

## Finding

- Spawn 14303 (template 1380) at (40, -890) and spawn 14304 (template 1381, aggro 28, reach 30 m with the +2 m clearance) at (40, -900) are 10 m apart (seed `db/resources/Worlds/Seed/spawnlist_debug_area_reference.sql` lines 20-21). CURRENT CIMMERIA IMPLEMENTATION.
- The same blocks more than the coder saw: every 15 m point around 14303 lies 5-25 m from 14304, and every 2 m and 15 m point around 14304 lies inside 14303's reach (1380 also has aggro 28). So rule (c) fails for both spawns at both distances, 4 of the 12 stops. Geometry only, STRONGLY INFERRED; the test stopped at the first failure.
- The pair is one station on purpose: group `jaffa` in `layout_guard.rs` `ALLOWED_GROUPS` ("Pinned Jaffa pair, one station in the reach guard"), and `reference/mod.rs` `live_db_debug_area_reference_spawn_moves` pins the 48 m gaps from 14301 and 14302 to both. The V16 Jaffa rows share these attempts (§ 1). The other four J3 spawns (14305, 14306, 14361, 14363) have no neighbour of this kind; their margins are 40 m or more (§ 3.1, the NM-F04 pins).
- The game already has the tool to pull one of the pair alone: `.despawn [entityId]` removes an NPC until the next server restart and saves nothing (`docs/guides/placing-npcs-and-objects.md`, CURRENT CIMMERIA IMPLEMENTATION; that it outlives the 20 s respawn is NOT TESTED LIVE).

## Ruling (ARCHITECT RULING D-NM117)

Re-spec rule (c), not the seed. A J3 spawn that is a member of a pinned pull pair ignores its partner in rule (c), and the lab session despawns the partner before any row on that spawn. Every other hostile still counts. The distances stay 2 m and 15 m for all six spawns. No seed row moves.

Rejected:
- **Move or remove 14304 (seed change).** It breaks the authored station, the NM-F04 gap pins and the V16 overlap. It also breaks § 2 rule 6 (only J31 adds seed rows in J3) and starts a re-placement loop against the layout guard. Nothing in D-NM116 is touched either way, because D-NM116 covers the look-coverage guard for template 1382, not spawn positions.
- **A different stop distance for 14303.** No distance up to 15 m clears a 30 m reach from a neighbour 10 m away, and L05 needs 2 m (melee, D-NM89).
- **"No stop; use another target."** 1380 is the male row of S1 and 1381 the S2 Lieutenant. Both carry C17 cells (D-NM114). The packet's intent is a stop for each J3 spawn.
- **Exempt the whole `ALLOWED_GROUPS` table.** Too wide; only this one pair is a J3 target.

D-NM89, D-NM107 and D-NM112..D-NM116 are unchanged: the fixtures, names, aggro values and lineup exemption stay as they are.

## What the implementer changes (one Sonnet packet-coder, worktree `nm-j32`, same branch, same commit subject)

1. `crates/cell/src/cell/service/tests/npc_ai/debug_area/j3_stops.rs` (stays at most 200 lines):
   - Add `const PULL_PARTNERS: &[(i32, i32)] = &[(14303, 14304)];` with a doc comment: "The pinned Jaffa pair (layout_guard group `jaffa`) is one station 10 m apart; each ignores the other in rule (c) and the lab despawns the partner first (D-NM117)."
   - Add `fn partner_of(spawn_id: i32) -> Option<i32>`, symmetric over `PULL_PARTNERS`.
   - In `stop_for`, the rule (c) filter also skips `Some(r.spawn_id) == partner_of(spawn_id)`. Update the `stop_for` doc comment to say so.
   - Self-check, in the test before the loop: for each pair, assert that the partner lies inside the other's reach (`xz <= aggro_radius.unwrap_or(DEFAULT_AGGRO_M) + STOP_CLEARANCE_M`) and that both are hostile world-1300 records. Message: `"pull partners {a}/{b} no longer overlap; remove the D-NM117 exemption"`. Then an exemption that has stopped being needed fails, instead of hiding a moved spawn.
   - For a partnered spawn, print `.despawn partner <id> first` on the line before its two `.gotolocation` lines.
   - Keep the `mesh`/`occ` signature deviation (accepted). Keep the eight bearings and the 18 m default.
   - Extend the test doc comment with the D-NM117 sentence. The revert proof stays as the packet says (14305 x +200).
2. `crates/cell/src/cell/service/tests/npc_ai/debug_area/mod.rs`: the existing `mod j3_stops;` line, unchanged.
3. `docs/analysis/npc-combat-master/debug-area/spawn-registry.md` (CRLF): the table "J3 player stops (NM-J32)" with columns Spawn, Template, Distance, `.gotolocation`, Before the pull. Fill "Before the pull" with "`.despawn` 14304 (D-NM117)" for both 14303 rows, "`.despawn` 14303 (D-NM117)" for both 14304 rows, and "none" for the rest. Label: TEST ONLY / NOT TESTED LIVE.
4. `docs/analysis/npc-combat-master/work-packets-ad8-j3.md` (CRLF; Edit keeps it):
   - § 4.2 rule (c): append "except a pull partner listed in `PULL_PARTNERS` (D-NM117)".
   - § 5.2 item 7: add "for 14303 or 14304, find the partner's entity id with `entity_query` and `.despawn` it before the first pull; confirm with `entity_query` that it is gone, and again after the target's L10 respawn".
   - § 5.2: add item 8: "Each session starts from a fresh server start (a `.despawn` lasts until restart; S3 needs its own switch anyway)."
   - § 5.4: S1's NPC cell becomes "1380 (14303, 14304 despawned) and 1382 (14305), one at a time"; S2's becomes "34 (14361) and 1381 (14304, 14303 despawned)".

Lane, unchanged from the packet: `fmt`, `clippy --all-targets -- -D warnings`, `nextest run -p cimmeria-cell j3_stops -- --no-capture`, the revert proof, then rule 3's sentinel and target-scan calls.

**Stop, unchanged:** if any other spawn or distance (14305, 14306, 14361, 14363, or a partnered spawn at a bearing blocked by navmesh or line of sight) has no stop, return `blocked` naming it. Do not widen `PULL_PARTNERS`, add bearings or change the clearance.

## Records

- This ruling adds the D-NM117 row to the README decision table. D-NM116 (from `nm-j31-ruling-1.md`) is still the orchestrator's to record.
- No owner decision. The change is to test scope and to the lab procedure, uses an existing GM command and needs no client patch. OD-9 (a fresh yes per lab session) is unchanged.