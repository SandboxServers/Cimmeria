# NY-54j: NID cover cadence (investigation)

**TEST ONLY / NOT TESTED LIVE.** No runtime code changed. Tests:
`crates/cell-combat/src/cell/service/npc_ai/detector_tests/cover_cadence.rs` (plus the `mod cover_cadence;` line in `detector_tests/mod.rs`).

Scope: cover-specific timing only. The general 2 s AI cadence (sync-hiccup H3, `message_loop.rs:240`) belongs to NY-53n and is not re-measured here. NY-53n merged first on the integration branch; its tests `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/sync_cadence.rs` measure the general 2 s AI cadence and S4; this packet's `cover_cadence.rs` measures only cover timing, with no shared helper and no test name in common.

## Verdict

**No defect: no cover code adds lag of its own beyond the 2 s AI cadence (CURRENT CIMMERIA IMPLEMENTATION; Lomiada label: Not tested, code read only).** Two design facts that look like lag follow from the same cadence and are not bugs: (a) the pick and the arrival are each noticed only on an AI tick (Findings 1, 4); (b) a cover walk drops every launch until arrival (Finding 3).

## Findings

| # | Fact | Where | Class | Lomiada label |
|---|---|---|---|---|
| 1 | A cover pick installs its route in the same AI tick (`walk_to_cover_slot`). The NPC first moves on the next 100 ms pass, because `npc_movement_tick` runs before `npc_ai_tick` in a pass. So trigger to first move is the wait for an AI tick (0-2 s from the aggro/hit) plus about 100 ms. | `fight_cover.rs:177`, `chase/cover_slot.rs`, `message_loop.rs:232,240` | CURRENT CIMMERIA IMPLEMENTATION | Not tested (code read; pinned by `investigation_a_cover_pick_installs_the_route_and_drops_the_launch`) |
| 2 | Cover is re-evaluated once per AI tick (2 s) per NPC. A seek that finds no slot while in range waits `SEEK_RETRY` = 4 s (every second AI tick); out of range it rescans every tick. A held slot is checked (flank, reach) every AI tick. | `cell-cover/.../ai_integration.rs:56,317-381,417` | CURRENT CIMMERIA IMPLEMENTATION | Not tested (pinned by `investigation_a_seek_with_no_slot_waits_out_seek_retry`) |
| 3 | **A cover move drops the launch.** `fight.rs:241` returns on `CoverRoute::ToSlot` before the ability launch. The pick tick launches nothing, and every later AI tick launches nothing until the NPC is within `COVER_SNAP_RADIUS` (0.5 u), or within `COVER_ARRIVE_RADIUS` (1.5 u) with no route left (`has_arrived`). How many launches a walk costs depends on the template's `move_speed`, which this packet did not read (Not tested): a walk shorter than 2 s costs one launch, a longer one costs one per AI tick. | `fight.rs:240-244`, `fight_cover.rs:222-228` | CURRENT CIMMERIA IMPLEMENTATION | Not tested (pinned by `investigation_a_walking_npc_launches_nothing_on_later_ai_ticks`) |
| 4 | Arrival is noticed only by an AI tick. At the slot the next AI tick takes the stance and launches in the same pass. The wait from standing on the slot to the first shot is 0-2 s of AI cadence, no cover timer. | `fight_cover.rs:168-175`, `fight.rs:442-482` | CURRENT CIMMERIA IMPLEMENTATION | Not tested (pinned by `investigation_a_standing_at_the_slot_the_next_ai_tick_fires_559`) |
| 5 | Template 24 / ability 559: the fixture gives the NPC 559 as a ranged ability (`max_range` 30, warmup 0, cooldown 8 s, DB-less `AbilityDef`). The seed's real 559 def was not read through a live-DB test. A 559 launch is delayed (not dropped for good) by a cover move: it fires on the first AI tick after arrival. | tests above | CURRENT CIMMERIA IMPLEMENTATION; STRONGLY INFERRED for the seed def | Not tested |

## Open questions

- Is 2 s the original cadence? Evidence that would settle it: NY-53n O2/O3, or an original-server capture. UNRESOLVED / Unresolved.
- Does the original NPC fire while walking to cover? Evidence: the Atrea cover state machine in the client/server RE (`spec.npcs.cover-behavior`); not read in this packet. UNRESOLVED / Unresolved.
- Is the dropped launch during a walk what Lomiada sees as "laggy"? Evidence: a lab row L3 measurement of cast-to-cast spacing for template 24 while it takes cover. UNRESOLVED / Test blocked (no lab in this packet).

## Not done (by rule)

No tactical redesign (handoff 6.1), no damage, HP, cooldown or difficulty change, no generic substitution (D-NY2). A candidate fix, for the owner only: let an NPC that already has a shot (in range, LOS) fire while it walks. It changes combat pacing, so it needs an owner call; it is not cut.
