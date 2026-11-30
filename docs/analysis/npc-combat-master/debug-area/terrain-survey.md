# Debug Area terrain, navmesh and cover survey (NM-F02)

**Status.** TEST ONLY / NOT TESTED LIVE. Nothing here was walked in the client or run on a live server. Every number comes from the shipped navmesh data file and the world 1300 cover seed, read by the extractor tools through the build lane; the obstacle rows (NM-F07) come from chunk OBJs extracted from a local client copy (Command 5). The game client is not in git and the chunk OBJs are not committed, so the obstacle rows cannot be reproduced from a clean checkout; they rest on a local client copy. Input for the NM-F03 layout proposal (`debug-area/layout-proposal.md`, not yet written).

**Scope.** Four candidate areas on world 1300 `DebugArea` (see [Debug Area](../../../content/debug-area.md)): the Unas camp, the open terrain around the Z1 plaza, the ground left (west) of the Z1 arrival point, and the cover walls of the hall. Coordinates are BigWorld metres (x, y height, z).

## Method

1. **Navmesh.** `data/spaces/ihpet_crater_light.nav` (world 1300 client map `Ihpet_Crater_Light`; the same file serves world 73 but this survey uses world 1300 rows only).
2. **Anchors.** The Z1 arrival point is (251, 8, -962), taken from the Debug Area doc.
   - Unas camp anchor: the centroid of the twelve world 1300 "Jaffa, male/female, Unas armour" mob rows (spawns 13365-13370 at x 417-437, z -592; spawns 13393-13398 at x 373-393, z -612). Centroid (405, -602). **STRONGLY INFERRED.** The doc gives no camp bounds, so the extent is defined by this survey.
   - Open terrain anchor: the Z1 plaza centre (252, 7, -923), the courtyard of the south compound (doc section on the plaza).
   - Left-of-arrival anchor: (211, -962), 40 m west of the arrival point.
   - Cover walls: the hall's south wall, Rifleman3 marker (181.33, 6.58, -964.62), spawn 13622.
3. **Grid.** A 5 m grid out to 40 m from each anchor (17 x 17 = 289 probes per area). Probe height is the authored row y: 23.09 for the Unas rows (spawn 13365 at y 23.09, `db/resources/Worlds/Seed/spawnlist_debug_area_npcs.sql:125`), 8 for the other areas. Horizontal tolerance 2 m. Vertical tolerance 30 m for the y 8 runs (the snap is generous so each probe lands on the nearest floor; the per-probe `dy` shows the floor offset) and 3 m for the y 23.09 run.
4. **Cover.** Cover nodes from `db/resources/AI/Seed/cover_nodes.sql`, rows with chunk ids 130000000-130099999 (world 1300): 6,324 nodes in 706 sets, as the Debug Area doc states.
5. **Obstacles (NM-F07).** `obj_slab` on chunk OBJs of `Ihpet_Crater_Light`, extracted from a local client copy into the git-ignored `target\nm-f07-obj\chunks` (never committed). Per area: a surface column at the anchor to find the floor height, then two 80 m lines through the anchor (east-west and north-south; 40 m for the hall) with the occupancy band 0.2 m to 1.8 m above that floor. A cell is blocked when a source triangle steeper than 45 degrees crosses the band (cell 0.1 m). See Command 5.

## Tool commands and results

### Command 1: probe grid on the shipped navmesh

```text
pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-navmesh-extractor --bin nav_inspect -- data/spaces/ihpet_crater_light.nav --probes <scratch>/probes-f02.txt --v-tol 30 --gap-pair 17,117 --gap-pair 17,94 --gap-count 3
```

- Probe file: 868 lines (ARRIVAL plus 3 x 289 grid probes; the 4th area is the cover walls, handled by command 2).
- Result: all 868 probes (867 grid plus the arrival) landed (`ok`). The mesh has 371 components (total walkable XZ area 1,306,452 m^2). The probes span 11 components, so the tool exits `3` (probes not on one shared region). That is the expected connectivity answer, not a build failure.
- Largest components: 17 (212,114 m^2, 4,552 polys; the arrival component), 370 (261,945 m^2, the flat sheet at y 0.2), and 117 (25,974 m^2, 120 polys, x 298.8 to 514.5, z -615.4 to -490.0, surface y 15.4; the lower floor of the Unas camp).
- Gap report, `--gap-pair 17,117`: no direct approach within 3 m. A chain of seven hops links them through components 134, 145, 155, 180, 92 and 131: widest gap 1.50 m, total 9.81 m. Gap report, `--gap-pair 17,94`: a direct 1.80 m approach at (330.3, 10.0, -624.1), into component 94 (261 m^2, 14 polys).

### Command 2: cover nodes per area (PowerShell parse of the seed)

Counted world 1300 nodes within 40 m (x and z) of each anchor; the hall count is within 20 m of the Rifleman3 marker.

| Area | Cover nodes | Cover sets | x range | z range | y range |
|---|---:|---:|---|---|---|
| Unas camp | 412 | 31 | 365.2 to 444.9 | -641.4 to -562.5 | 7.7 to 24.2 |
| Open terrain (plaza) | 257 | 16 | 213.2 to 291.5 | -962.4 to -884.2 | 6.3 to 7.8 |
| Left of arrival | 157 | 20 | 172.3 to 246.0 | -994.5 to -923.2 | 6.5 to 9.9 |
| Cover walls (hall) | 182 (69 within 20 m) | 25 | 146.0 to 210.8 | -971.8 to -924.6 | 6.5 to 7.9 |

### Command 3: Unas camp grid at the authored height (y 23.09)

```text
nav_inspect data/spaces/ihpet_crater_light.nav --probes <scratch>/probes-f02-unas23.txt --v-tol 3
```

- Binary: the already-built `nav_inspect` from the lane build (`B:\targets\nm-f02\debug\nav_inspect.exe`), run from the worktree; the probe file holds the 17 x 17 grid around the Unas anchor (405, -602) at y 23.09.
- Result: 289 probes, 258 on component 17, 13 on 97, 10 on 117, 4 on 149 and 4 on 88. Of the 258 on component 17, 197 are within the 3 m vertical tolerance; 61 are out of tolerance. 79 probes are out of tolerance in total. Exit `3` (probes not on one shared region).
- The y 8 run in Command 1 is kept as the lower-floor result.

### Command 4: cover walls (hall) point probes

```text
nav_inspect data/spaces/ihpet_crater_light.nav --probes <scratch>/probes-f02-hall.txt --v-tol 3
```

- Binary: the same lane-built `nav_inspect`; six probes: ARRIVAL (251, 8, -962), the Rifleman3 marker (181.33, 6.58, -964.62), (181.33, 6.58, -955), (165, 6.58, -962), (200, 6.58, -962) and (181.33, 6.58, -970).
- Result: ARRIVAL and the four hall points (181.33, 6.58, -964.62), (181.33, 6.58, -955), (165, 6.58, -962) and (200, 6.58, -962) land on component 17 (dy -0.01 m; ARRIVAL dy +0.04 m). (181.33, 6.58, -970) is out of tolerance: dy -8.21 m, a floor level behind the wall. Exit `2` (a probe out of tolerance).

### Command 5: chunk OBJs and `obj_slab` (NM-F07)

```text
pwsh tools/build-lane/lane.ps1 cargo run --release -p cimmeria-navmesh-extractor --bin extract_map -- extract --cooked-root <client>\Working\SGWGame\CookedPC --map Ihpet_Crater_Light --out target\nm-f07-obj\chunks --index target\nm-f07-obj\package_index.bin
pwsh tools/build-lane/lane.ps1 cargo run --release -p cimmeria-navmesh-extractor --bin obj_slab -- target\nm-f07-obj\chunks --at <AREA>=X,FLOOR,Z,HALF,4 --line X0,Z0,X1,Z1 --band FLOOR+0.2,FLOOR+1.8
```

- **Extraction.** 154 chunks, all with geometry; 4,962 mesh actors, 4,849 resolved (97.7%); 113 skipped as collision-disabled; 45 InterpActors baked. 5,306,418 triangles (2,221,663 StaticMesh, 3,078,480 Terrain, 6,275 BSP). Not decoded: `BrushComponent` (647 exports), `ModelComponent` (781), `Polys` (801), so blocking volumes are **not** in these OBJs. Exit 0.
- **Floors (surface columns at each anchor).** Unas camp (405, -602): 7.36 (underside), 15.20 (lower floor) and 23.09 (upper floor; six stacked surfaces). Plaza (252, -923): 6.88. Left of arrival (211, -962): 7.41. Hall marker (181.33, -964.62): 6.58. The hall column matches the marker's authored y 6.58, so the OBJs and the seed share the BigWorld axes. **ORIGINAL CLIENT VERIFIED** (cooked map geometry read by `extract_map`), Original asset verified.
- **Lines.** Positions below are metres along the line from its west or south end; "clear" means no triangle steeper than 45 degrees crosses the band. A clear run is not proof of a walkable floor (Command 1 answers that).

| Area (floor y, band) | Line | Longest clear runs | Blocked stretches (world coordinates) |
|---|---|---|---|
| Unas upper (23.09, 23.29-24.89) | E-W x 365-445, z -602 | 13.15 m (x 367.4-380.5); 7.85 m; east of x 390 none over 6.85 m | 19 cuts. x 365.7-367.4 (1.65 m) and x 380.5-382.5 (2.0 m); then 0.35-1.25 m cuts about every 5 m from x 390 to x 444 |
| Unas upper | N-S z -642 to -562, x 405 | 20.75 m (z -602.1 to -581.4); 15.3 m (z -577.3 to -562) | 11 cuts. z -640.9 to -616.1: nine cuts of 0.25-0.7 m; z -602.8 to -602.1 (0.7 m, at the anchor); z -581.4 to -577.3 (4.05 m) |
| Unas lower (15.20, 15.40-17.00) | E-W x 365-445, z -602 | 80 m (whole line) | none |
| Unas lower | N-S z -642 to -562, x 405 | 56 m (z -618 to -562) | 14 cuts of 0.15-1.0 m between z -641 and -618 |
| Plaza (6.88, 7.08-8.68) | E-W x 212-292, z -923 | 80 m (whole line) | none |
| Plaza | N-S z -963 to -883, x 252 | 49.8 m (z -958.3 to -908.5); 23.8 m (z -906.8 to -883) | five thin cuts at z -962.6 to -958.3; z -908.5 to -908.3 and z -907.1 to -906.8 |
| Left of arrival (7.41, 7.61-9.21) | E-W x 171-251, z -962 | 22.65 m (x 206.3-229.0); 16.9 m (x 182.6-199.5); 12 m (x 239-251) | x 181.1-182.3 (1.15 m); x 199.5-199.8 (0.3 m); four other cuts of 0.3 m or less; eight cuts of 0.15-0.5 m between x 229 and x 239 |
| Left of arrival | N-S z -1002 to -922, x 211 | 44.5 m (z -973.2 to -928.7) | **z -1001.3 to -973.2 (28.15 m, solid on the x 211 line)**; z -928.65 to -928.6 (0.05 m); z -928.3 to -928.1 |
| Hall (6.58, 6.78-8.38) | E-W x 161.3-201.3, z -964.62 | 14.1 m (x 176.3-190.4, holds the marker x 181.33); 10.25 m (x 161.3-171.6) | x 171.6-174.1 (2.5 m); x 190.4-193.5 (3.05 m); x 196.2-199.3 (3.1 m); five cuts under 1 m (0.25-0.85 m) |
| Hall | N-S z -984.62 to -944.62, x 181.33 | 11.35 m (z -984.6 to -973.3); 10.3 m (z -954.9 to -944.6); 4.7 m (z -960.4 to -955.7); 3.95 m (z -971.9 to -968.0); 3.2 m (z -966.9 to -963.7, holds the marker) | z -973.0 to -971.9 (1.05 m); **z -963.7 to -960.4 (3.3 m)**; z -955.7 to -954.9 (0.8 m); three cuts of 0.3 m or less |

Cut lists of 0.3 m or less are transcribed from the lane logs and are informational; layout work uses the clear runs and the blocks of 1 m or more.

- Logs: lane logs `nm-f07/20261130-085539` (extraction), `-085737` (columns) and `-085753` to `-085826` (ten line runs), under the lane's per-worktree log directory.

## Per-area survey

Each probe covers a 5 m x 5 m cell, so probe counts give a sampled share of the 80 m x 80 m grid (289 cells). Counts are not areas.

### 1. Unas camp (anchor 405, -602)

- **Walkable size.** 289 grid cells, of which 189 are on component 117 (the lower floor of the camp, 25,974 m^2 in total), 59 on the arrival component 17, 18 on component 88, 11 on 149, 10 on 95, and 1 each on 94 and 103. The lower floor is on component 117 at surface y 15.4; the y = 8 probe height snaps to the y 15.4 floor 7.39 m above it (log `dy` -7.39). The Unas rows stand higher, on component 17 at y 23.09 (Command 3).
- **Connected to the arrival point.** **Yes** for the upper floor where the Unas rows stand (y 23.09): 258 of 289 cells on the arrival component 17 at y 23.09 (197 of them within the 3 m vertical tolerance). The lower floor (component 117, surface y 15.4, 25,974 m^2) is not reached from the arrival except through the seven-hop chain (9.81 m, widest 1.5 m). **EVIDENCE:** CURRENT CIMMERIA IMPLEMENTATION (navmesh data), Not tested live.
- **Cover nodes.** 412 nodes in 31 sets, heights up to 24.2 m (the densest cover in the survey).
- **Obstacles.** Measured (Command 5). Upper floor (y 23.09): the east-west line is cut 19 times, with 0.35-1.25 m cuts about every 5 m from x 390 to x 444, so no clear run east of x 390 exceeds 6.85 m; the longest is 13.15 m (x 367.4-380.5). North-south: dense cuts south of z -616, a 0.7 m cut at the anchor and a 4.05 m block at z -581.4 to -577.3; the longest run is 20.75 m (z -602.1 to -581.4). Lower floor (y 15.20): the east-west line is clear for 80 m; north-south it is clear for 56 m north of z -618, with 14 cuts to the south. The regular 5 m cuts on the upper floor read as posts, railings or tent frames. Measurement **ORIGINAL CLIENT VERIFIED**, Original asset verified; the reading of what the cuts are is **INFERRED** (cut width and spacing only; no actor names were read). Blocking volumes are not included. Not tested live.
- **Suitable encounter types.** Groups and boss in the camp core, on the y 23.09 floor, which is on the arrival component 17 (the 25,974 m^2 lower floor is not reachable from the arrival). Ranged and cover tests fit the dense cover. Melee tests on the y 23.09 floor need no bridge, since that floor is the arrival component 17. Upper-floor area not measured. **Strongly inferred** from the areas above, not tested.

### 2. Open terrain (plaza, anchor 252, -923)

- **Walkable size.** 288 of 289 cells on component 17 (the arrival component); one cell on component 34. The plaza is continuous ground about 80 m x 80 m at y 6.3 to 7.8.
- **Connected to the arrival point.** **Yes** (288 of 289 grid cells on the arrival component). **CURRENT CIMMERIA IMPLEMENTATION**, Not tested live.
- **Cover nodes.** 257 in 16 sets; the cover is low (y 6.3 to 7.8).
- **Obstacles.** Measured (Command 5). At floor y 6.88 the east-west line is clear for all 80 m. North-south: thin cuts in the first 4.7 m (z -962.6 to -958.3), then 49.8 m clear (z -958.3 to -908.5), two thin cuts at z -908.5 and -907.1, then 23.8 m clear. The extracted mesh geometry shows no wall-sized obstacle on either line (blocking volumes and the 113 skipped mesh actors are not in these OBJs). Measurement **ORIGINAL CLIENT VERIFIED**, Original asset verified. Blocking volumes are not included. Not tested live.
- **Suitable encounter types.** Melee, ranged and groups: the flattest, most connected ground in the survey. Boss fits the open centre. **Strongly inferred.**

### 3. Left of arrival (anchor 211, -962)

- **Walkable size.** 270 of 289 cells on component 17; the other 19 cells are small pockets: 8 on component 26, 7 on component 23 and 4 on component 22 (edges at the west limit, x 171 to 176).
- **Connected to the arrival point.** **Yes** for 270 of 289 cells. The pockets are not connected at this probe height. **CURRENT CIMMERIA IMPLEMENTATION**, Not tested live.
- **Cover nodes.** 157 in 20 sets, heights 6.5 to 9.9.
- **Obstacles.** Measured (Command 5). At floor y 7.41 the east-west line has clear runs of 22.65 m (x 206.3-229.0), 16.9 m (x 182.6-199.5) and 12 m (x 239-251), with a 1.15 m block at x 181.1-182.3 and eight short cuts between x 229 and x 239. North-south: the south 28.15 m (z -1001.3 to -973.2) is solid in the band (a structure or ground steeper than 45 degrees), then 44.5 m clear (z -973.2 to -928.7). This is the x 211 line only and is not reconciled with the 270 navmesh cells above (the southern rows may be a different floor under the 30 m probe tolerance); treat placements at z < -973 as obstacles unverified. Measurement **ORIGINAL CLIENT VERIFIED**, Original asset verified; what the solid stretch is remains **UNRESOLVED** (the next source: a mesh-actor list for chunks `fff60001` and `fff60002`). Blocking volumes are not included. Not tested live.
- **Suitable encounter types.** Melee and ranged on the connected ground; cover tests fit the 157 nodes. Keep NPCs off the western pockets. **Strongly inferred.** Not tested.

### 4. Cover walls (hall, Rifleman3 marker 181.33, -964.62)

- **Walkable size.** **Yes** at the Rifleman3 marker (181.33, -964.62) and at the hall points (181.33, -955), (165, -962) and (200, -962), all on component 17 (Command 4, point probes, not a grid). The point 5.4 m south of the marker, (181.33, -970), is off the mesh by 8.21 m (floor behind the wall). **CURRENT CIMMERIA IMPLEMENTATION**, Not tested live.
- **Connected to the arrival point.** **Yes** at the Rifleman3 marker and the hall points listed above: they are on the arrival component 17 (Command 4). **CURRENT CIMMERIA IMPLEMENTATION**, Not tested live.
- **Cover nodes.** 182 in 25 sets (69 within 20 m of the Rifleman3 marker), heights 6.5 to 7.9; the south-wall markers of the hall are the densest wall cover in the survey.
- **Obstacles.** Measured (Command 5). At floor y 6.58 the marker stands in a clear run 3.2 m deep (z -966.9 to -963.7) and 14.1 m wide (x 176.3-190.4). North of it, a 3.3 m block at z -963.7 to -960.4 (the wall or cover object the marker faces); south of it, a 1.05 m block at z -973.0 to -971.9; the navmesh point at z -970 is 8.21 m off the mesh (Command 4), but that point lies in a 3.95 m clear run (z -971.9 to -968.0), so the OBJ band does not explain the drop. East-west, blocks of 2.5 m (x 171.6-174.1), 3.05 m (x 190.4-193.5) and 3.1 m (x 196.2-199.3) cross the line. Measurement **ORIGINAL CLIENT VERIFIED**, Original asset verified; the wall reading is **STRONGLY INFERRED**. Blocking volumes are not included. Not tested live.
- **Suitable encounter types.** Cover (ranged NPCs behind the wall, melee in the hall). Group encounters fit the hall only at the probed points; the hall interior is not gridded. **Strongly inferred.** Not tested.

## Findings for the layout

- The plaza, most of the left-of-arrival ground, the hall points at the Rifleman3 marker and the Unas camp's upper floor (y 23.09) are on the arrival component 17. The pockets west of x 176 and the Unas lower floor (component 117) are not.
- The Unas camp has two floors. The Unas rows stand at y 23.09 on the arrival component 17. The lower floor (component 117, y 15.4) has no direct approach within 3 m of the arrival component; only a seven-hop chain (widest gap 1.5 m) links them.
- The Unas lineup rows (spawns 13936-13941 and 13977-13982, gallery labels "Unas") sit at x 306 to 336, z -937 to -952: outside all four grids. They are not part of the camp anchor.

## Open items

- **Obstacles (NM-F07).** Measured on two lines per area, not a grid: an obstacle off both lines is not seen. Blocking volumes (`BrushComponent`, 647 exports) are not decoded by `extract_map`, so invisible walls are missing (**Known limitation**). 113 mesh actors (2.3%) are absent: `extract_map` skips them as collision-disabled. The chunk OBJs live only in the git-ignored `target\nm-f07-obj\`; a rerun needs a local client copy.
- **Probe height.** The y 23.09 run (Command 3) closes this for the Unas camp's upper floor; the lower floor (surface 15.4) was probed only through the y = 8 floor offset in Command 1.
- **Anchor ambiguity.** The Unas anchor uses the twelve mob rows only. The lineup rows are excluded (see Findings).
- **Not tested live.** No row here was walked in the client; the navmesh path results are data-level only.
