# Debug Area terrain, navmesh and cover survey (NM-F02)

**Status.** TEST ONLY / NOT TESTED LIVE. Nothing here was walked in the client or run on a live server. Every number comes from the shipped navmesh data file and the world 1300 cover seed, read by the extractor tools through the build lane. Input for the NM-F03 layout proposal (`debug-area/layout-proposal.md`, not yet written).

**Scope.** Four candidate areas on world 1300 `DebugArea` (see [Debug Area](../../../content/debug-area.md)): the Unas camp, the open terrain around the Z1 plaza, the ground left (west) of the Z1 arrival point, and the cover walls of the hall. Coordinates are BigWorld metres (x, y height, z).

## Method

1. **Navmesh.** `data/spaces/ihpet_crater_light.nav` (world 1300 client map `Ihpet_Crater_Light`; the same file serves world 73 but this survey uses world 1300 rows only).
2. **Anchors.** The Z1 arrival point is (251, 8, -962), taken from the Debug Area doc.
   - Unas camp anchor: the centroid of the twelve world 1300 "Jaffa, male/female, Unas armour" mob rows (spawns 13365-13370 at x 417-437, z -592; spawns 13393-13398 at x 373-393, z -612). Centroid (405, -602). **STRONGLY INFERRED.** The doc gives no camp bounds, so the extent is defined by this survey.
   - Open terrain anchor: the Z1 plaza centre (252, 7, -923), the courtyard of the south compound (doc section on the plaza).
   - Left-of-arrival anchor: (211, -962), 40 m west of the arrival point.
   - Cover walls: the hall's south wall, Rifleman3 marker (181.33, 6.58, -964.62), spawn 13622.
3. **Grid.** A 5 m grid out to 40 m from each anchor (17 x 17 = 289 probes per area), probe height y = 8, horizontal tolerance 2 m, vertical tolerance 30 m (the snap is generous so each probe lands on the nearest floor; the per-probe `dy` shows the floor offset).
4. **Cover.** Cover nodes from `db/resources/AI/Seed/cover_nodes.sql`, rows with chunk ids 130000000-130099999 (world 1300): 6,324 nodes in 706 sets, as the Debug Area doc states.
5. **Obstacles.** `obj_slab` was not run (see Open items).

## Tool commands and results

### Command 1: probe grid on the shipped navmesh

```text
pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-navmesh-extractor --bin nav_inspect -- data/spaces/ihpet_crater_light.nav --probes <scratch>/probes-f02.txt --v-tol 30 --gap-pair 17,117 --gap-pair 17,94 --gap-count 3
```

- Probe file: 868 lines (ARRIVAL plus 3 x 289 grid probes; the 4th area is the cover walls, handled by command 2).
- Result: all 867 grid and arrival probes landed (`ok`). The mesh has 371 components (total walkable XZ area 1,306,452 m^2). The probes span 11 components, so the tool exits `3` (probes not on one shared region). That is the expected connectivity answer, not a build failure.
- Largest components: 17 (212,114 m^2, 4,552 polys; the arrival component), 370 (261,945 m^2, the flat sheet at y 0.2), and 117 (25,974 m^2, 120 polys, x 298.8 to 514.5, z -615.4 to -490.0, surface y 15.4).
- Gap report, `--gap-pair 17,117`: no direct approach within 3 m. A chain of seven hops links them through components 134, 145, 155, 180, 92 and 131: widest gap 1.50 m, total 9.81 m. Gap report, `--gap-pair 17,94`: a direct 1.80 m approach at (330.3, 10.0, -624.1), into component 94 (261 m^2, 14 polys).

### Command 2: cover nodes per area (PowerShell parse of the seed)

Counted world 1300 nodes within 40 m (x and z) of each anchor; the hall count is within 20 m of the Rifleman3 marker.

| Area | Cover nodes | Cover sets | x range | z range | y range |
|---|---:|---:|---|---|---|
| Unas camp | 412 | 31 | 365.2 to 444.9 | -641.4 to -562.5 | 7.7 to 24.2 |
| Open terrain (plaza) | 257 | 16 | 213.2 to 291.5 | -962.4 to -884.2 | 6.3 to 7.8 |
| Left of arrival | 157 | 20 | 172.3 to 246.0 | -994.5 to -923.2 | 6.5 to 9.9 |
| Cover walls (hall) | 182 (69 within 20 m) | 25 | 146.0 to 210.8 | -971.8 to -924.6 | 6.5 to 7.9 |

## Per-area survey

Each probe covers a 5 m x 5 m cell, so probe counts give a sampled share of the 80 m x 80 m grid (289 cells). Counts are not areas.

### 1. Unas camp (anchor 405, -602)

- **Walkable size.** 289 grid cells, of which 189 are on component 117 (the camp mass, 25,974 m^2 in total), 59 on the arrival component 17, 18 on component 88, 11 on 149, 10 on 95, and 1 each on 94 and 103. The camp core is on component 117 at surface y 15.4; the probe height y = 8 snaps to floors 7 to 8 m below, which the `dy` column shows.
- **Connected to the arrival point.** **No** for the camp core. Component 117 is reached from arrival only through the seven-hop chain above (9.81 m total, widest gap 1.5 m). The west edge of the grid (x 365 to 385) lies on component 17, so the camp is partly connected by ground at its edge. **EVIDENCE:** CURRENT CIMMERIA IMPLEMENTATION (navmesh data), Not tested live.
- **Cover nodes.** 412 nodes in 31 sets, heights up to 24.2 m (the densest cover in the survey).
- **Obstacles.** Not measured (`obj_slab` blocked). **Test blocked.**
- **Suitable encounter types.** Groups and boss in the camp core, since the mass is large (25,974 m^2). Ranged and cover tests fit the dense cover. Melee tests need the bridge (the chain) to be walked or the camp to be reached on foot from the arrival. **Strongly inferred** from the areas above, not tested.

### 2. Open terrain (plaza, anchor 252, -923)

- **Walkable size.** 288 of 289 cells on component 17 (the arrival component); one cell on component 34. The plaza is continuous ground about 80 m x 80 m at y 6.3 to 7.8.
- **Connected to the arrival point.** **Yes** (288 of 289 grid cells on the arrival component). **CURRENT CIMMERIA IMPLEMENTATION**, Not tested live.
- **Cover nodes.** 257 in 16 sets; the cover is low (y 6.3 to 7.8).
- **Obstacles.** Not measured (`obj_slab` blocked). **Test blocked.**
- **Suitable encounter types.** Melee, ranged and groups: the flattest, most connected ground in the survey. Boss fits the open centre. **Strongly inferred.**

### 3. Left of arrival (anchor 211, -962)

- **Walkable size.** 270 of 289 cells on component 17; the other 19 cells are small pockets: 8 on component 26, 7 on component 23 and 4 on component 22 (edges at the west limit, x 171 to 176).
- **Connected to the arrival point.** **Yes** for 270 of 289 cells. The pockets are not connected at this probe height. **CURRENT CIMMERIA IMPLEMENTATION**, Not tested live.
- **Cover nodes.** 157 in 20 sets, heights 6.5 to 9.9.
- **Obstacles.** Not measured (`obj_slab` blocked). **Test blocked.**
- **Suitable encounter types.** Melee and ranged on the connected ground; cover tests fit the 157 nodes. Keep NPCs off the western pockets.

### 4. Cover walls (hall, Rifleman3 marker 181.33, -964.62)

- **Walkable size.** Not probed as its own grid. The hall lies inside the west part of the "left of arrival" grid (x 171 to 251, z -1002 to -922), so its walkability is **not measured** here; NM-F03 must probe it directly.
- **Connected to the arrival point.** Not measured (see above). **UNRESOLVED.**
- **Cover nodes.** 182 in 25 sets (69 within 20 m of the Rifleman3 marker), heights 6.5 to 7.9; the south-wall markers of the hall are the densest wall cover in the survey.
- **Obstacles.** The wall itself is the obstacle; source geometry not measured (`obj_slab` blocked). **Test blocked.**
- **Suitable encounter types.** Cover (ranged NPCs behind the wall, melee in the hall). Group encounters need the connectivity answer first.

## Findings for the layout

- Only the plaza and most of the left-of-arrival ground are reachable from the arrival point on the shipped mesh. **The Unas camp core is not** (component 117), so any Unas-camp encounter that a player must walk to needs NM-F03 to either place it on component 17 or record the bridge.
- The Unas-armour rows sit at surface y 15.4 on component 117, but the Debug Area rows are authored at y 8 for other spawns; NM-F03 must check the Unas heights before placement.
- The Unas lineup rows (spawns 13936-13941 and 13977-13982, gallery labels "Unas") sit at x 306 to 336, z -937 to -952: outside all four grids. They are not part of the camp anchor.

## Open items

- **`obj_slab` not run (Test blocked).** It needs a directory of cooked chunk OBJs for `ihpet_crater_light`. None exists in the repo or `data/cache`, and client source files may not be copied into the repo. Obstacle fields stay open for all four areas.
- **Hall connectivity not probed** (see area 4).
- **Probe height.** All probes used y = 8, so the Unas camp (surface 15.4) was probed through its floor offset; a camp-height probe run would tighten the walkable-size figures.
- **Anchor ambiguity.** The Unas anchor uses the twelve mob rows only. The lineup rows are excluded (see Findings).
- **Not tested live.** No row here was walked in the client; the navmesh path results are data-level only.
