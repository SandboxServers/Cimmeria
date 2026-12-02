# Debug Area combat layout proposal (NM-F03)

| | |
|---|---|
| Type | Reference (a plan NM-F04 applies as written; the reasons are inline, not a tutorial) |
| Audience | Engineers and packet writers applying or guarding the layout (NM-F04, NM-F05, NM-F06) |
| Last updated | 2026-12-01 |
| Status | Proposal for D-NM19. **TEST ONLY / NOT TESTED LIVE.** No seed, code or test changed by this document. |
| Companions | [spawn-registry.md](spawn-registry.md) (what exists today), [terrain-survey.md](terrain-survey.md) (navmesh and obstacle survey), [NM-F07 ruling](../worknotes/NM-F07.md) (obstacles are unverified), [NM-F03 spec](../work-packets-f.md#nm-f03-debug-area-layout-proposal-for-d-nm19), [NM-F04](../work-packets-f.md#nm-f04-move-the-debug-area-spawns-gated-on-d-nm19), [NM-F05](../work-packets-f.md#nm-f05-aggro-overlap-and-on-navmesh-guard-for-debug-area-combat-spawns), [NM-F06](../work-packets-f.md#nm-f06-teleport-commands-and-the-manual-test-route), [NM-D11](../work-packets-d2.md#nm-d11-ashrak-test-only-variant-the-tester-can-kill), [Debug Area station guide](../../../content/debug-area.md#reach-between-stations) |

## Summary

You get a layout in which no two hostile combat spawns in world 1300 overlap their aggro, with two moves and one new row:

- **Two spawns move.** 14301 (PRU) moves from (60, -850) to (150, -840). 14302 (ScavDog) moves 5 m south, from (90, -900) to (90, -905).
- **One spawn is placed.** 14365 (the NM-D11 Ashrak variant, template 1397, seeded by NM-D11) goes to (190, -890).
- **Every other spawn keeps its coordinates.** That includes the arena shelf, the cover course, both respawners and 14300 (the NID reference pinned by the cover investigation).
- **The rule is met for all 1205 non-group pairs** (51 spawns with 14365). Today 3 non-group pairs fail (14300-14301, 14300-14302, 14301-14303); the two moves clear all 3. Pairs inside an allow-list group are exempt, as in NM-F05. The smallest margin is 0.0 m (14301-14361, exactly 40 m), so NM-F04 must copy the coordinates without rounding.
- **Teleport route:** 30 stops, one per group or lone spawn, in the order under [Route order](#route-order).
- **Obstacles are unverified for every placement here.** F07 measured only three lines (see [Obstacle status](#obstacle-status)); none of the new points sits on one.

## Evidence and status

| Claim | Evidence class | Status |
|---|---|---|
| Navmesh polygons, component 17, surface heights | ORIGINAL CLIENT VERIFIED (`ihpet_crater_light.nav`, queried with `nav_inspect`) | Original asset verified |
| Aggro, assist, wander values, R per spawn | CURRENT CIMMERIA IMPLEMENTATION (world-1300 seeds, templates) | Not tested (seed values read from the .sql files; nothing run live) |
| R rule and the 40 m floor | CURRENT CIMMERIA IMPLEMENTATION (NM-D11 step 3, NM-F05) | Reconstructed (an authored test rule, not an original value) |
| Chosen coordinates and route | RECONSTRUCTED | Reconstructed, not tested |
| Free of blocking geometry near each point | UNRESOLVED | Unresolved (F07 FU-3: obstacles not checked against runtime collision) |
| Patrol path 13200 sweep check | STRONGLY INFERRED (the guard ignores patrol extent) | Strongly inferred |

## The rule

For two spawns a and b outside a group, the horizontal distance must be at least `max(40, R(a) + R(b) + 2)` metres. `R = max(aggro, assist; 18 where both are null) + wander radius`. Seed values: Praxis arena 28, NID arena 30, Green and Yellow 26, riflemen 25, operatives 10, assist trio 10, leash 12, wanderer 26 (wander 8 included), NID reference 26, Jaffa pair 28, every null-null spawn 18. Neutral targets 13640 and 13641 carry `aggression_override` 3 and count as 18 in the table.

### Allow-list for NM-F05

Each entry is one `ALLOWED_GROUPS` constant with the comment shown. Pairs inside a group are exempt; pairs across groups are checked.

| Group | Members | Comment for the allow-list |
|---|---|---|
| arena | 13600-13605, 13610-13613 | Z6 squads face each other on purpose on one shelf; the arena tests pin the shelf at y -11.12 and the pull map. |
| rifle | 13620, 13621, 13622 | Cover course: three riflemen share one cover set; the cover tests pin the rows and markers. |
| respawn | 13630-13633 (hostile), 13640, 13641 (neutral) | Death test station beside respawner 131; the pinned respawner coordinates decide it. The neutral targets cannot aggro, so NM-F05 should also skip rows with `aggression_override` 3; the allow-list entry keeps the group honest either way. |
| yard | 13210, 13211, 13212 | Faction yard hostiles are one rally group (13211 assist 26). |
| trio | 13243, 13244, 13245 | Assist test: the three must rally each other. |
| jaffa | 14303, 14304 | Pinned Jaffa pair, one station in the reach guard. |

## Moves

| Spawn | From (x, y, z) | To (x, y, z) | Moved | Area (from -> to) | Reason | Obstacles |
|---|---|---|---|---|---|---|
| 14301 PRU (template 4) | 60, 5.52, -850 | 150, 0.12, -840 | 90.5 m | Z12 combat reference -> plaza, beside 14361 (Z14 roster block) | Failed 14300-14301 (41.2 m, need 46) and 14301-14303 (44.7 m, need 48). The nearest open navmesh that clears every spawn, the patrol segment and the hub rows is at (150, -840): it is a ranged reference, so it needs open ground, not cover. It lands 40.0 m from 14361 (need 40). | Unverified |
| 14302 ScavDog (template 76) | 90, 5.13, -900 | 90, 5.41, -905 | 5.0 m | Z12 combat reference -> Z12 (unchanged) | Failed 14300-14302 (41.2 m, need 46). A 5 m step south is the smallest move that clears it (now 46.1 m) and keeps the melee reference on the same slope. | Unverified |
| 14365 Ashrak variant (template 1397) | seeded (NM-D11) | 190, 6.66, -890 | new | none -> plaza, Z14 roster block | NM-D11 adds the row; its spot comes from the radii and the navmesh. It sits 41.2 m from 14361, 46.6 m from 13620, 94 m from the arrival so a tester reaches it in one walk from spawn. R is 18 (template 211's value, which 14362 also uses). | Unverified |

The registry's Z12 block (14300-14304) loses 14301.

Heights are the navmesh surface at the point (`nav_inspect`, h-tol 1 m, v-tol 0.3 m, all three on component 17 with dy 0.00). The spawner grounds Y at runtime; keep these values in the seed so a placement test can pin them.

NM-F04 changes no other seed row, but it must update every doc row that cites the old coordinates: spawn-registry.md rows 14301 and 14302 and the Z12 overlap line at :146; docs/content/debug-area.md:669-671 (terrace description, 14301 no longer there); docs/guides/unified-uat.md NC-U4 and NC-U5 (:1260-1261); docs/guides/uat-specs/debug-area.toml :2154, 2161, 2198; docs/analysis/npc-combat-reference/uat-checklist.md :74, 75, 83; docs/analysis/npc-combat-v1-2/uat-checklist.md :65, 82. New stand points are 5 m from the new spawn and need a nav_inspect check before they go in. The PRU and ScavDog tests find their rows by tag (`DebugArea_Ref_PRU`, `DebugArea_Ref_ScavDog`), not by coordinate, so the moves do not touch them. Re-check `reference/` and `corrective/` once after the move (CURRENT CIMMERIA IMPLEMENTATION, Not tested).

### What stays, and why

| Spawn or group | Coordinates | Why it stays |
|---|---|---|
| Arena 13600-13613 | shelf y -11.12, x 343-378, z -744..-696 | Arena tests and the pull map pin the shelf. |
| Cover riflemen 13620-13622 | (166, -930), (142, -958), (181.33, -964.62) | Cover markers are tied to these rows. |
| Respawn station 13630-13641 | x 430-469, z -922..-911 | `death_respawn` pins respawners 130 (251, 8, -962) and 131 (438, 10.4, -916). |
| 14300 NID reference | (100, 5.38, -860) | The NM-B06 cover investigation observes this exact spot. 14302 and 14301 move instead. |
| Everything else | unchanged | Already clears the rule against every neighbour; see the table below. |

### Obstacle status

[F07](../worknotes/NM-F07.md) measured three lines: plaza E-W z -923, plaza N-S x 252, and left of the arrival z -962. A clear run is not proof of a walkable floor (blocking volumes are not decoded and 113 mesh actors are skipped). Every placement and stop in this document is therefore **obstacles unverified** until a V02 walk or a later F07 pass confirms it. The strip z -1001 to -973 on the x 211 line stays UNRESOLVED. The Unas camp stays reserved with no spawn: its upper floor (y 23.09) has dense cuts and its lower floor is on component 117, unreachable from the arrival ([survey](terrain-survey.md#1-unas-camp-anchor-405--602)).

## Distances

Computed by script over all 1205 non-group pairs of the 51 spawns (the 50 registry rows with the moves applied, plus 14365): **0 violations**. The method is under [Appendix: check script](#appendix-check-script). The table gives each spawn's nearest non-group neighbour; margin is distance minus need.

| Spawn | Template | x | y | z | R | Nearest non-group neighbour | R(nb) | Distance | Need | Margin |
|---|---|---|---|---|---|---|---|---|---|---|
| 13210 | 35 | 436 | -1.61 | -800 | 18 | 14364 | 18 | 62.1 | 40 | +22.1 |
| 13211 | 24 | 440 | -1.11 | -796 | 26 | 14364 | 18 | 67.1 | 46 | +21.1 |
| 13212 | 78 | 436 | -1.86 | -792 | 18 | 13602 | 28 | 75.3 | 48 | +27.3 |
| 13240 | 1340 | 28 | 12.39 | -760 | 18 | 13241 | 26 | 48.1 | 46 | +2.1 |
| 13241 | 1341 | 74 | -0.25 | -746 | 26 | 13240 | 18 | 48.1 | 46 | +2.1 |
| 13242 | 1342 | 60 | 5.08 | -680 | 12 | 13244 | 10 | 56.9 | 40 | +16.9 |
| 13243 | 1343 | 116 | -7.19 | -696 | 10 | 13242 | 12 | 58.2 | 40 | +18.2 |
| 13244 | 1343 | 116 | -7.19 | -690 | 10 | 13242 | 12 | 56.9 | 40 | +16.9 |
| 13245 | 1343 | 116 | -7.19 | -710 | 10 | 13241 | 26 | 55.3 | 40 | +15.3 |
| 13600 | 1370 | 378 | -11.12 | -738 | 28 | 13211 | 26 | 84.9 | 56 | +28.9 |
| 13601 | 1371 | 378 | -11.12 | -741 | 28 | 13211 | 26 | 82.9 | 56 | +26.9 |
| 13602 | 1370 | 378 | -11.12 | -744 | 28 | 13211 | 26 | 80.9 | 56 | +24.9 |
| 13603 | 1372 | 354 | -11.12 | -738 | 30 | 14321 | 18 | 88.8 | 50 | +38.8 |
| 13604 | 1372 | 354 | -11.12 | -741 | 30 | 14321 | 18 | 86.0 | 50 | +36.0 |
| 13605 | 1372 | 354 | -11.12 | -744 | 30 | 14321 | 18 | 83.3 | 50 | +33.3 |
| 13610 | 1373 | 364 | -11.12 | -700 | 26 | 14348 | 18 | 95.6 | 46 | +49.6 |
| 13611 | 1373 | 364 | -11.12 | -696 | 26 | 14348 | 18 | 94.2 | 46 | +48.2 |
| 13612 | 1374 | 343 | -11.12 | -700 | 26 | 14348 | 18 | 76.5 | 46 | +30.5 |
| 13613 | 1374 | 343 | -11.12 | -696 | 26 | 14348 | 18 | 74.7 | 46 | +28.7 |
| 13620 | 1375 | 166 | 6.7 | -930 | 25 | 14365 | 18 | 46.6 | 45 | +1.6 |
| 13621 | 1375 | 142 | 6.7 | -958 | 25 | 14360 | 18 | 62.0 | 45 | +17.0 |
| 13622 | 1375 | 181.33 | 6.58 | -964.62 | 25 | 14365 | 18 | 75.1 | 45 | +30.1 |
| 13630 | 1376 | 466 | 13.33 | -911 | 10 | 14364 | 18 | 68.7 | 40 | +28.7 |
| 13631 | 1376 | 466 | 13.91 | -915 | 10 | 14364 | 18 | 71.7 | 40 | +31.7 |
| 13632 | 1376 | 466 | 14.25 | -919 | 10 | 14364 | 18 | 74.8 | 40 | +34.8 |
| 13633 | 1376 | 469 | 12.86 | -913 | 10 | 14364 | 18 | 72.2 | 40 | +32.2 |
| 13640 | 1377 | 430 | 9.86 | -910 | 18 | 14364 | 18 | 51.0 | 40 | +11.0 |
| 13641 | 1377 | 430 | 10.03 | -922 | 18 | 14364 | 18 | 62.8 | 40 | +22.8 |
| 14300 | 24 | 100 | 5.38 | -860 | 26 | 14302 | 18 | 46.1 | 46 | +0.1 |
| 14301 | 4 | 150 | 0.12 | -840 | 18 | 14361 | 18 | 40.0 | 40 | +0.0 |
| 14302 | 76 | 90 | 5.41 | -905 | 18 | 14300 | 26 | 46.1 | 46 | +0.1 |
| 14303 | 1380 | 40 | 5.38 | -890 | 28 | 14363 | 18 | 50.0 | 48 | +2.0 |
| 14304 | 1381 | 40 | 5.25 | -900 | 28 | 14302 | 18 | 50.2 | 48 | +2.2 |
| 14320 | 79 | 540 | 16.62 | -710 | 18 | 13211 | 26 | 131.9 | 46 | +85.9 |
| 14321 | 72 | 320 | -1.93 | -820 | 18 | 14347 | 18 | 71.6 | 40 | +31.6 |
| 14340 | 74 | -25 | 30.45 | -770 | 18 | 14343 | 18 | 42.4 | 40 | +2.4 |
| 14341 | 71 | -20 | 33.16 | -725 | 18 | 14340 | 18 | 45.3 | 40 | +5.3 |
| 14342 | 75 | -20 | 37.13 | -670 | 18 | 14341 | 18 | 55.0 | 40 | +15.0 |
| 14343 | 73 | 5 | 16.1 | -800 | 18 | 14362 | 18 | 42.2 | 40 | +2.2 |
| 14344 | 80 | 125 | -12.1 | -765 | 18 | 14345 | 18 | 45.3 | 40 | +5.3 |
| 14345 | 78 | 120 | -8.87 | -810 | 18 | 14301 | 18 | 42.4 | 40 | +2.4 |
| 14346 | 77 | 205 | -10.47 | -800 | 18 | 14347 | 18 | 45.3 | 40 | +5.3 |
| 14347 | 69 | 250 | -8.61 | -805 | 18 | 14346 | 18 | 45.3 | 40 | +5.3 |
| 14348 | 70 | 275 | 5.35 | -665 | 18 | 13613 | 26 | 74.7 | 46 | +28.7 |
| 14349 | 81 | 195 | -2.16 | -845 | 18 | 14301 | 18 | 45.3 | 40 | +5.3 |
| 14360 | 1395 | 80 | 21.31 | -960 | 18 | 14302 | 18 | 55.9 | 40 | +15.9 |
| 14361 | 34 | 150 | 5.62 | -880 | 18 | 14301 | 18 | 40.0 | 40 | +0.0 |
| 14362 | 211 | 46 | 5.19 | -810 | 18 | 14343 | 18 | 42.2 | 40 | +2.2 |
| 14363 | 82 | 10 | 5.19 | -850 | 18 | 14303 | 28 | 50.0 | 48 | +2.0 |
| 14364 | 1396 | 420 | 4.13 | -860 | 18 | 13640 | 18 | 51.0 | 40 | +11.0 |
| 14365 | 1397 | 190 | 6.66 | -890 | 18 | 14361 | 18 | 41.2 | 40 | +1.2 |

> NM-D14 (D-NM12) removed spawn 14321 after these figures were computed; rows that name it are history.

> NM-D14 (D-NM12) removed spawn 14321 after these figures were computed; rows that name it are history.

The closest pairs, in margin order (all pass):

| Pair | Distance | Need | Margin |
|---|---|---|---|
| 14301-14361 | 40.0 | 40 | 0.0 |
| 14300-14302 | 46.1 | 46 | +0.1 |
| 14361-14365 | 41.2 | 40 | +1.2 |
| 13620-14365 | 46.6 | 45 | +1.6 |
| 14303-14363 | 50.0 | 48 | +2.0 |
| 13240-13241 | 48.1 | 46 | +2.1 |
| 14343-14362 | 42.2 | 40 | +2.2 |
| 14302-14304 | 50.2 | 48 | +2.2 |
| 14301-14345 | 42.4 | 40 | +2.4 |
| 14340-14343 | 42.4 | 40 | +2.4 |

### Checks outside the pair rule

| Check | Result |
|---|---|
| Patrol 13240 on path 13200, (28, -760) to (26, -644) (STRONGLY INFERRED; the guard ignores patrol extent) | Every other spawn is at least `18 + R + 2` from the segment. The tightest: 13241 at 46.2 m (margin +0.2), 13242 at 33.4 m (+1.4), 14343 at 46.1 m (+8.1). Neither moved spawn is near it. |
| Non-combat world-1300 rows (321 hub, gallery and plaza rows) | The three moved or placed spawns are at least 40 m from each: nearest 89.9 m (14301), 144.0 m (14302), 45.9 m (14365). |
| Respawners 130 and 131 | 14301 is 158 and 298 m away, 14302 171 and 348 m, 14365 94 and 249 m. The respawn test rows are unchanged, so that guard's result does not change. |
| Navmesh | All 51 positions are on component 17 within 1 m horizontally. 14364 at (420, 4.13, -860) is 3.0 m off the surface vertically and 14348 is 1.8 m; the spawner grounds Y, so leave them (Strongly inferred). |

## Coverage

| What the layout covers (r3b amendment) | Where |
|---|---|
| Open terrain | Plaza and gallery span x 100-295, z -960..-810 (14345-14349, 14360-14365). |
| Unas camp | Reserved; no placement (obstacles, component 117). |
| Isolated melee and ranged encounters | 14300, 14301, 14302, 14345, 14361, 14363, 14365 and the creature singles, each at least 40 m from any other. |
| Cover | Cover course 13620-13622 (hall, x 142-181, z -964..-930). |
| Room for large creatures | 14320 Titan, 14321 Horden, 14341, 14342, 14348 have at least 40 m of clearance. |
| Stationary NPC spots | 14344 Twilla Tree, 14346 Beacon. |
| Mechanical encounters | 14347, 14348, 14349, 14364. |
| Mixed groups | Arena, yard, assist trio, pinned Jaffa pair. |
| Multi-player spots | The plaza E-W line and the left-of-arrival 22.65 m clear run ([survey](terrain-survey.md#2-open-terrain-plaza-anchor-252--923)) hold groups of testers; no spawn sits on them. Obstacles unverified. |

## Route order

Thirty stops, one per group or lone spawn, in a fixed order from the arrival (251, -962), 2079 m in all as the sum of straight-line steps (the walking distance is longer). Each stop is on component 17 (within 0.8 m horizontally and 0.2 m vertically) and at least R + 6 m from every spawn, so you arrive outside every aggro radius (RECONSTRUCTED; wander and patrol NPCs move, so stops 12, 19 and 20 (patrol, leash, wanderer) can be nearer than the table says). Run a stop with `.gotolocation DebugArea x y z`. Obstacles unverified at every stop.

| # | Stop | Covers | Kind | x | y | z | Nearest spawn | Dist | Step from previous |
|---|---|---|---|---|---|---|---|---|---|
| 1 | single | 14349 | mechanical | 175 | -0.05 | -860 | 14349 | 25.0 | 127 m |
| 2 | single | 14365 | Ashrak variant (kill test) | 175 | 0.91 | -870 | 14365 | 25.0 | 10 m |
| 3 | rifle | 13620, 13621, 13622 | cover course (3) | 135 | 6.68 | -925 | 13620 | 31.4 | 68 m |
| 4 | single | 14360 | ranged human | 55 | 29.73 | -960 | 14360 | 25.0 | 87 m |
| 5 | single | 14302 | melee reference | 70 | 9.56 | -920 | 14302 | 25.0 | 43 m |
| 6 | jaffa | 14303, 14304 | pinned Jaffa pair | 75 | 5.19 | -885 | 14302 | 25.0 | 35 m |
| 7 | single | 14300 | ranged reference | 75 | 5.19 | -880 | 14302 | 29.2 | 5 m |
| 8 | single | 14361 | melee Jaffa | 125 | 1.82 | -880 | 14361 | 25.0 | 50 m |
| 9 | single | 14301 | ranged reference (drone) | 125 | -3.96 | -840 | 14301 | 25.0 | 40 m |
| 10 | single | 14345 | melee | 95 | -4.45 | -810 | 14345 | 25.0 | 42 m |
| 11 | single | 14344 | stationary | 100 | -4.48 | -765 | 14344 | 25.0 | 45 m |
| 12 | single | 13240 | patrol | 50 | 6.07 | -770 | 13240 | 24.2 | 50 m |
| 13 | single | 14362 | Goa'uld ribbon | 70 | 3.5 | -810 | 14362 | 24.0 | 45 m |
| 14 | single | 14363 | unarmed melee | -5 | 21.45 | -830 | 14363 | 25.0 | 78 m |
| 15 | single | 14343 | creature | -20 | 29.19 | -800 | 14343 | 25.0 | 34 m |
| 16 | single | 14340 | creature | -25 | 31.65 | -795 | 14340 | 25.0 | 7 m |
| 17 | single | 14341 | creature (large) | -20 | 34.4 | -700 | 14341 | 25.0 | 95 m |
| 18 | single | 14342 | creature (large) | -20 | 36.79 | -695 | 14342 | 25.0 | 5 m |
| 19 | single | 13242 | leash | 45 | 10.25 | -690 | 13242 | 18.0 | 65 m |
| 20 | single | 13241 | wanderer | 55 | 3.73 | -720 | 13241 | 32.2 | 32 m |
| 21 | trio | 13243, 13244, 13245 | assist trio (3) | 100 | -4.82 | -700 | 13243 | 16.5 | 49 m |
| 22 | single | 14348 | mechanical (large) | 250 | 0.59 | -665 | 14348 | 25.0 | 154 m |
| 23 | arena | 13600..13613 | arena (10) | 320 | -10.81 | -725 | 13612 | 34.0 | 92 m |
| 24 | single | 14346 | stationary | 185 | -6.21 | -815 | 14346 | 25.0 | 162 m |
| 25 | single | 14347 | mechanical | 230 | -5.29 | -820 | 14347 | 25.0 | 45 m |
| 26 | single | 14321 | large creature | 295 | -4.54 | -820 | 14321 | 25.0 | 65 m |
| 27 | single | 14364 | mechanical | 395 | -2.81 | -860 | 14364 | 25.0 | 108 m |
| 28 | yard | 13210, 13211, 13212 | yard hostiles (3) | 415 | -6.67 | -775 | 13212 | 27.0 | 87 m |
| 29 | single | 14320 | large creature | 515 | 12.38 | -710 | 14320 | 25.0 | 119 m |
| 30 | respawn | 13630..13641 | respawn test (6) | 455 | 14.77 | -935 | 13632 | 19.4 | 233 m |

NM-F06 turns this table into the command list. Stop 30 is last on purpose: it is 19.4 m from the lethal operatives and 25.5 m from respawner 131. Which respawner takes you after a death there is UNRESOLVED (Not tested); the death_respawn test pins both respawners but not the choice.

## Open items

- **D-NM19** (owner): approve or amend this layout before NM-F04 applies it.
- **NM-F04 hand-off (doc rows):** the same paths as the note under Moves: spawn-registry.md rows 14301, 14302 and :146; docs/content/debug-area.md:669-671; docs/guides/unified-uat.md:1260-1261; docs/guides/uat-specs/debug-area.toml :2154, :2161, :2198; docs/analysis/npc-combat-reference/uat-checklist.md :74, :75, :83; docs/analysis/npc-combat-v1-2/uat-checklist.md :65, :82.
- **NM-F05 allow-list:** copy the table above verbatim. Decide whether the guard filters neutrals by `aggression_override` 3 or leaves 13640/13641 to the respawn group; the guard text says "hostile spawns", which excludes them.
- **Respawn station vs respawner 131:** the operatives sit 28-31 m from the respawner (aggro 10) and the neutral targets 10 m. This is unchanged and pinned; the reach guard in the station guide covers it. Not re-argued here.
- **FU-3 (F07):** obstacles near the three placed points and 30 stops are Unresolved until a V02 walk or the next F07 pass.
- **14365:** needs its template 1397 row from NM-D11 first; R 18 assumes template 211's null aggro and assist. If NM-D11 sets a radius, recompute the 14361, 13620 and 14301 margins.
- **Documentation debt:** [the campaign README index](../README.md) lists `debug-area/spawn-registry.md` but not this file or `terrain-survey.md`; add both at the next ledger edit (this packet edits only this file).

## Appendix: check script

Input is a dict of spawn id to `(x, z, R)` with the moves applied and a map of spawn id to group name. It prints violations and per-spawn nearest neighbours.

```python
import math
def need(a, b): return max(40, a[2] + b[2] + 2)
def dist(a, b): return math.dist(a[:2], b[:2])
bad = []
for i, ka in enumerate(sp):
    for kb in list(sp)[i + 1:]:
        if grp.get(ka) and grp.get(ka) == grp.get(kb): continue
        if dist(sp[ka], sp[kb]) < need(sp[ka], sp[kb]): bad.append((ka, kb))
assert not bad, bad
```

The patrol check measures the distance from each spawn to the segment (28, -760)-(26, -644) and compares it with `18 + R + 2`. Navmesh checks use `nav_inspect data/spaces/ihpet_crater_light.nav --probes FILE --v-tol 0.3 --h-tol 1 --max-components 999 --quiet`.
