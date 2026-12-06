---
title: "NM-B12 NPC separation worknote"
type: reference
audience: engineers
last_updated: 2026-12-06
---

# NM-B12: NPC separation (D-NM31)

Companions: [npc-ai.md](../../../gameplay/npc-ai.md), [body-dimensions registry](../registry/body-dimensions.md) (quantity 7), [observability catalog](../../../architecture/observability-target-catalog.md) (`make_room`), [campaign README](../README.md).

## Summary

NM-B12 spreads several NPCs on one target so they do not stand inside each other or the target. It is **RECONSTRUCTED** (owner decision D-NM31, 2026-12-05): no original evidence shows how the original server spread attackers (NM-B09, NM-B10). Everything below is **TEST ONLY / NOT TESTED LIVE**. Code is in `npc_ai/separation/` (B12a geometry, B12b in-reach step, B12c plan-time spread). Branch `npc-combat-master/b12-packet`.

## Rulings

- R-B12-1: one mechanism, separation (V02-C), RECONSTRUCTED.
- R-B12-2: ranged hold (V02-H) has no code; per-family bands are seed data.
- R-B12-3: stationary (V02-S) is no change; a stationary NPC is an obstacle, never moved.
- R-B12-4: flying (V02-F) is no change; NM-D41/D42 own height.
- R-B12-5: radii are `body_radius_m`, 0.5 m with no row, 0.25 m for a player; overlap below r_a + r_b less 0.05 m.
- R-B12-6: two steps, plan-time goal spread (B12c) then in-reach step (B12b).
- R-B12-7: melee reach, ranged distance, cover and slot walkers are never touched; no damage, Health, cooldown, wire or turn-rate change.
- R-B12-8: an NPC inside the player steps out to r_self + 0.25; the routed goal per body is pinned.
- R-B12-9: lone controls 71 at 120 deg and 73 at 240 deg, 15 m, run first.
- R-B12-10: pets, other players, navigation clearance (0.6 m baked) and the Titan 9.25 m cylinder are known limits. Also: a higher-id NPC in a cover slot that a lower-id mobile NPC overlaps stays overlapped (neither moves: the cover NPC is never moved, and a lower id yields only to a holder or a lower id).
- R-B12-11: no per-template switch and no group tactics (D-NM45) in B12.

## Mechanism

- **Plan time:** the goal moves round the target on its own stop ring to the first point clear of other NPCs' route ends. Rings up to 6 m (`SPREAD_MAX_RING`); a clear earlier goal is kept; no extra path requests.
- **In reach:** an NPC overlapping its target, or an NPC with priority (lower id, stationary, not Fighting), takes one navmesh-slid step round the target at its current distance, capped at max range less 0.25 m, at most once per 3 s (`LeashState::separate_at`). `make_room_walking` skips the attack arm; `make_room_cornered` fires in place.

## Measured (live-DB tests, `live-db-test.ps1 separation --no-capture`, log 20261206-030914-11588)

Lone controls (FU-1):

| Template | Bearing | Stop | First launch |
|---|---|---|---|
| 71 | 120 deg | 3.00 m | step 3, 3.00 m |
| 73 | 240 deg | 3.00 m | step 3, 3.00 m |

Routed goal per body (distance to player = stop):

| Template | Goal | Stop |
|---|---|---|
| 71 | 1.67 m | 1.67 m |
| 73 | 1.00 m | 1.00 m |
| 75 | 2.51 m | 2.51 m |
| 79 | no route (ranged pick, attacked from 15 m), dropped | n/a |
| 82 | 1.00 m | 1.00 m |

Queue goals (three NPCs): (251.0, -725.0), (250.5, -725.866), (250.5, -724.134). Distinct points 1.0 m apart on the ring.

Four-NPC melee crowd, 30 s (`plans` 1 and `moves` 0 each, 15 launches in 16-30 s each):

| NPC | Template | Final to player |
|---|---|---|
| 0 | 82 | 3.00 m |
| 1 | 82 | 1.00 m |
| 2 | 73 | 1.32 m |
| 3 | 71 | 3.37 m |

Pairs: 0-1 3.95, 0-2 2.59, 0-3 1.95, 1-2 1.80, 1-3 4.35, 2-3 3.72 m. No pair is stacked.

Convergence Case B: before B12, the Jaffa stacked at 0.00 m. After: no stack; the nearest Jaffa stops at 1.00 m. Which Jaffa plans first is random per process (HashMap walk in `ai_driven_npc_entity_ids`), so observed modes were [1, 1, 1], [1, 1, 1.32] and [3.0, 1, 1.32]; the pin is on the nearest.

B12b rows (`stationary_neighbour`, `inside_the_player`, `two_overlapping`): the tests ran and passed (18 `separation` tests after the review fix), but the printed distances are not in the B12b reports, so they are not copied here.

Revert proofs. Reviewer-run: `holds = false` fails `stationary_neighbour`; `in_flight` forced false fails both new B12b live tests; the straight goal fails only `queue_spreads_at_plan_time`. Coder-run, not re-run by a reviewer: ring + 1.0 fails `queue_spreads_at_plan_time` plus four unit tests. Coder-reported, reconstructed from earlier notes, not re-run (NOT TESTED LIVE): removing the fight.rs insertion fails the new B12b tests and Case B; flipping the id priority fails `the_higher_id_yields`. Known gap: an always-true `cooldown_elapsed` fails only the unit test, not the live move bound.

Counts at the last review: 22 `separation` live-DB, 3 `convergence`, 981 `cimmeria-cell`, 1099 `cimmeria-cell-combat`.

## V02 rows

- V02-C: B12's live check. Not run.
- V02-H: no change, ranged bands are 0/0 seed ranges (R-B12-2).
- V02-S: no change, the Twilla is rooted on purpose (R-B12-3).
- V02-F: no change, NM-D41/D42 own it (R-B12-4).

## Gated items

| Item | Gate |
|---|---|
| V02-C live check | NM-V02 and the user's lab yes; not a B12 blocker |
| Titan 79 9.25 m cylinder vs 7.2 m reach | UNRESOLVED; NM-V02 lab evidence |
| Per-family ranged bands (V02-H) | seed data; follow-up |
| Per-template switch | follow-up; no owner call |
| Flying hover (V02-F) | NM-D41/D42 |

## Tested versus not tested

- Tested: live-DB tests on a seeded roster (Debug Area), plus unit tests of the geometry.
- Not tested: the lab, the original client, pets, other players, any live run.
- Untested branches: the cornered branch (make_room_cornered; no test builds a cornered NPC) and the separate_at write (removing it passes every separation live-DB test; the move-count bound is the only guard on the 3 s rate limit).

## Proposed follow-ups

- Per-template separation switch (seed column).
- Per-family ranged bands (seed data).
- Per-body navigation clearance (from B04, quantity 5).
- Split `npc-ai.md` (still over 700 lines).
