# NM-J36 slicing from V17 S1 (architect ruling)

> **Type:** ruling note. **Date:** 2026-12-14. **Decision:** ARCHITECT RULING D-NM118 ([README § Decisions](../README.md#decisions)). **Packets and rerun plan:** [work-packets-ad8-j36.md](../work-packets-ad8-j36.md). **Inputs:** [lab/nm-v17-results.md § 6](../lab/nm-v17-results.md), [lab/nm-v17-raw/s1-raw.md](../lab/nm-v17-raw/s1-raw.md), [work-packets-ad8-j3.md § 5.7](../work-packets-ad8-j3.md).

## Rulings

1. **Candidate 1, 584 at 3.11-4.31 m by 1380: not a defect.** CURRENT CIMMERIA IMPLEMENTATION: 1380-1383 have no `npc_melee_reach` row, so `melee_reach_m` is 3.0 m. The tactical intent (`cover_band`), the melee pick (`choose_npc_ability_within_reach`) and the D-NM89 hold (`jaffa_waits_for_melee`) all test `dist <= melee_reach_m` on the same 3D distance, and the logged distance is the launch distance (the `decision` row is written in the same call as `handle_use_ability`). ORIGINAL CLIENT VERIFIED: the client's StaffMelee test is `3D centre distance <= method 22 x 100 UU`, with no hysteresis; NM-J26 sends `round(3.0)` = 3. The two lines coincide, so every logged 584 was a ranged shot with the client in StaffRanged, as D-NM89 (OWNER DECISION, 2026-12-08) wants.
   - No hysteresis band: the client has none, and a band on either side splits the server's intent from the client's posture (a band inside 3.0 m would be the visible D-NM89 failure).
   - No reach row for 1380-1383: copying 34's 3.23 m opens a 0.23 m band where the server swings and the client still shows StaffRanged. Template 34 has that band today; S2 checks it (CB-1).
2. **Candidate 2, no sSRtoSM/sSMtoSR sent: not a defect.** ORIGINAL CLIENT VERIFIED (`re/jaffa-weapon-mode.md` § Q4): `TransitionByStance` plays both clips itself on each MeleeDistance flip. The server's inputs are method 22 and method 16 (both sent today). A server send would be a new wire behaviour with no sequence id and would double the clip; D-NM103 and D-NM89 (server-authoritative, no client patch) leave nothing to change. NOT TESTED LIVE: method 22 = 3 arriving, `pawn+0x3D2 = 3` (U9), the clip on screen.
3. **Spec errors corrected in J3 § 5.3.** L01 expected method 22 = 3 for 1380-1383 and 34 (the "4" was ScavDog's 4.07); L02 cites `re/jaffa-weapon-mode.md` § Q4 for the transitions.
4. **Harness.** Every later session drives by teleport only; the nine driver rules are in work-packets-ad8-j36.md § 4.1; the PhysX 2.6.3 prerequisite is in J3 § 5.2 item 5. NM-J39 (Ready, one PR, packet-coder, about 25k tokens) adds 3.5 m stops for the four Staff Jaffa bodies, a 3.12 m stop for 34 and an 8 m turn ring (offsets 0, 30, 45, 90, 135, 180), amending D-NM117's "2 m and 15 m only". Revert proof: drop the partner exclusion in `stop_at`; the test panics `no stop for spawn 14303 at 3.5 m`.

## Slices

- NM-J36: none (no FAIL row, no defect).
- NM-J39: harness stops, `crates/cell/src/cell/service/tests/npc_ai/debug_area/j3_stops.rs` and `debug-area/spawn-registry.md`.
- Conditional (work-packets-ad8-j36.md § 5): CB-1 (34's 3.0-3.23 m band, recommendation (a): Jaffa intent, hold and pick use the client's whole-metre threshold), CB-2 (U9; BlockedDecision only if no server lever exists, recommendation accept as a known limitation), CB-3 (method 22 missing: J26 regression), CB-4 (any 584 at or inside reach: D-NM89 regression).

## Reruns

- **S1 rerun (1380, 1382):** L00, L01, L02 (bursts across 15 to 2, 2 to 3.5, 3.5 to 2 and 2 to 15 m, plus the 12 s stand), L04 and L05 (per-shot tap counts and reviewed frames; 10 launches at 3.5 m closes candidate 1 live), L07, L08 (no god mode), L10, L11, L15 (1382); L03 observation; L06 stays on the owner UAT list.
- **S2 (34, 1381):** L00, L01, L02 burst for 34, L04, L05, the 3.12 m CB-1 check on 34, L09 by teleport round the ring (M1, M2, M3, M7, M8), L10, L11.
- **S3 (switch on):** L12 with the player standing at the 15 m stop while 1383 walks; L13; L14 with each walking step rewritten as a teleport sequence or marked owner-driven.

No owner decision is raised now. Each session still needs the owner's fresh yes and a lease (OD-9).
