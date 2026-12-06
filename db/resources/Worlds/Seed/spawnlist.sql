--
-- TOC entry 3238 (class 0 OID 63107)
-- Dependencies: 255
-- Data for Name: spawnlist; Type: TABLE DATA; Schema: resources; Owner: -
--

--
-- Harset hub respawn / stationary policy (packet H13, defect H-B7).
--
-- The 14 Harset mob rows -- eight Praxis Jaffa Guards (template 160) on
-- the stargate plaza, four Praxis Jaffa Lieutenants (159) on the two
-- door thresholds, Petbe (163) and Anat (43, world 68) -- carry
-- `respawn_secs = 30` and `is_stationary = true`. Before this, every
-- Harset NPC was one-shot: `mark_npc_dead` only stamps `respawn_at`
-- when `respawn_secs` resolves, so clearing the plaza emptied it until
-- a server restart. 30s is the "typical mob" floor documented on
-- `entity_templates.respawn_secs`, applied uniformly rather than tiered
-- because no Harset template has a `loot_table_id` -- the delay only
-- controls how fast world density is restored, never a farm rate.
--
-- Deliberately per-spawn, not per-template: templates 159 and 160 are
-- shared with the Castle hub (world 8, spawns 119/121/123/124), so a
-- template-level delay would silently change those too. Note the
-- precedence -- `COALESCE(spawnlist.respawn_secs,
-- entity_templates.respawn_secs)` in `cell/spawner/npcs.rs` means these
-- rows override whatever packet H11 later puts on the template.
--
-- `is_stationary` is interim, per decision D-H06: `harset.nav` is split
-- into 1,939 disconnected components and world 68 has no mesh at all,
-- so an NPC chasing across a boundary hits the `no_path` branch in
-- `npc_ai/fight.rs` and freezes mid-pursuit. The flag routes it to the
-- hold-position-and-fire branch, which is correct for a sentry anyway.
-- It gates fight-time pathing ONLY -- patrol, wander and follow never
-- read it -- so it is not a movement lock. Revisit after GH1.
-- (2026-09-26: both premises are dated. NA26/NA28 rebuilt harset.nav and
-- added harset_cmdcenter.nav for world 68, NA15 replaced the freeze with
-- hold-then-home, and NA29 made five world-57 rows mobile. The rows that
-- stay stationary do so per D-H06.)
--
-- Ring switches (template 3), the DHD (1) and the merchant basket (164)
-- are props that can never enter combat, so they stay NULL; a delay on
-- them would read as intent to the next author.
--
-- Removed by H13: spawn 1 (template 23, "Loot debug item") and spawn 42
-- (template 25, "Interaction Debug NPC - DO NOT USE"), both standing on
-- the gate plaza in the player's face on arrival. `spawnlist` has no
-- enabled/dev column, so deletion was the only available gate. Both
-- templates remain in `entity_templates.sql` and a GM reconstitutes
-- either on demand with `.spawn 23` / `.spawn 25`.
--

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (28, -95.8899994, 34.5909996, -98.8079987, 2.09426737, 12, 24, 'MessHall_Guard2', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (27, -49.6899986, 24.6700001, -127.110001, 3.1414969, 12, 24, 'Cellblock_ArmoryGuard1', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (26, -131.479996, 24.6700001, -116.969994, 0, 12, 24, 'Barracks_Guard2', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (29, -96.25, 34.5909996, -91.5899963, 2.09426737, 12, 24, 'MessHall_Guard1', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (36, -136.384995, 24.6709976, -135.671005, 0, 12, 24, 'Barracks_Guard3', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (25, -118.409996, 24.6700001, -118.349998, 1.57079637, 12, 24, 'Barracks_Guard1', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (78, 39.5439987, -51.9140015, -129.919998, 3.13986993, 18, 65, 'Omega_Site_Modi', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (22, -287.290009, 67.2600021, -115.040001, 0, 12, 22, '329_CellDoorButton', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (15, -322.509979, 73.4720001, -209.830002, 1.57079637, 12, 21, 'ArmYourself_GuardBody', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (31, -98.5799942, 39.5499992, -77.0899963, 0, 12, 24, 'Hallway03_Guard', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (34, -52.6599998, 25.763998, -151.12999, 0, 12, 19, 'Cellblock_TerminalX', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (16, -187.714005, 55.848999, -141.503998, 4.71238899, 12, 19, 'Preparation_Terminal', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (12, -234.039993, 66.5199966, -124.699997, 1.57079637, 12, 18, 'ArmYourself_AmbernolVial', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (6, -289.808014, 65.473999, -113.139, 3.1414969, 12, 17, 'Prisoner_329', NULL);

-- Chain-armed spawn (NA13, D-NA01a): seeded NEUTRAL (3) so the guard stays
-- passive until chain 1008 (enter Castle_CellBlock.Region8) runs
-- `set_aggression 1` + `generate_threat 1000` on it. Without the override
-- its faction (10) derives HOSTILE and it would engage before Region8.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, aggression_override) VALUES (20, -289.464996, 68.5419998, -154.275986, 3.1414969, 12, 15, 'ArmYourself_NIDGuard', NULL, 3);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (19, -328.299988, 73.4720001, -210.269989, 1.57079637, 12, 14, 'ArmYourself_FrostBody', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (8, -130.449997, 24.6709976, -92.0699997, 1.57079637, 12, 13, 'Cellblock_WoodenCrate', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (7, -191, 54.7199974, -138.587997, 3.1414969, 12, 10, 'Preparation_ColMarsh', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (11, -201.25, 56.079998, -131.610001, 1.57079637, 12, 8, 'Preparation_SMG1A', NULL);

-- Chain-armed spawn (NA13, D-NA01a): seeded NEUTRAL (3) so the drone does not
-- fire before the Ambernol vial interaction; chain 1032 then runs
-- `set_aggression 1` + `generate_threat 1000` on it.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, aggression_override) VALUES (10, -220.257004, 66.7440033, -121.375, 4.71238899, 12, 4, 'ArmYourself_PrisonerRetrievalUnit', NULL, true, 3);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (79, -54.8799973, 26.0799999, -163.839996, 1.04607904, 12, 3, 'Cellblock_ArmoryRingSwitch', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (17, -193.919998, 56.3199997, -152.160004, 1.10139823, 12, 3, 'Preparation_RingSwitch', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (23, -218.080002, 67.0400009, -122.719994, -0.56776464, 12, 3, 'HackTheRings_Switch', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (86, -61.348999, 34.5909996, -69.0319977, 0, 12, 24, 'Hallway04_Guard', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (222, 61.9690399, 1.77149999, 77.1715775, 3.11704898, 68, 43, 'CmdCenter_Anat', NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (224, -176.697678, -41.2540016, 125.271324, 5.93957376, 57, 164, 'FirstBug', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (4, -25.7569981, -67.8280029, 15.1359997, 0, 57, 3, 'HarsetRingLeftBottom', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (33, -101.5, 24.6700001, -51.2999992, 1.57079637, 12, 24, 'Hallway05_Guard2', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (52, 199.988998, 1.31099999, 43.6080017, 0, 58, 29, 'SGCW1_GenHammond', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (53, 177.320007, 1.31099999, 43.3409996, 0, 58, 30, 'SGC_W1_Tealc', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (54, 178.688995, 1.31099999, 66.5899963, 3.13986993, 58, 31, 'SGC_W1_Airman', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (55, 241, 2.52999997, 18.0960007, 3.13986993, 58, 32, 'SGC_W1_ElevatorButton1', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (56, -33.2260017, 1.31099999, 36.4720001, 1.59985006, 58, 33, 'SGC_W1_SamCarter', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (57, -52.0559998, 1.31099999, -44.9900017, 0, 58, 34, 'SGC_W1_TacticsJaffa1', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (58, -69.4560013, 1.31099999, -44.0849991, 0, 58, 34, 'SGC_W1_TacticsJaffa2', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (59, 210.781006, 1.31099999, -273.390015, 0, 58, 35, 'SGC_W1_ClearJaffa1', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (60, 209.334, 1.31099999, -280.5, 0, 58, 35, 'SGC_W1_ClearJaffa2', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (61, 188.104996, 1.31099999, -258.789001, 0, 58, 35, 'SGC_W1_ClearJaffa3', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (62, 179.442001, 1.31099999, -271.589996, 0, 58, 35, 'SGC_W1_ClearJaffa4', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (63, 123.702003, 1.31099999, -215.981995, 0, 58, 35, 'SGC_W1_ClearJaffa5', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (64, 258.118988, -10.8479996, 40.0859985, 0, 58, 36, 'SGC_W1_Crate', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (65, 172.923004, -8.47599983, 5.34700012, 0, 58, 35, 'SGC_W1_GroomJaffa1', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (66, 172.923004, -8.47599983, 5.34700012, 0, 58, 35, 'SGC_W1_GroomJaffa2', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (67, 172.923004, -8.47599983, 5.34700012, 0, 58, 35, 'SGC_W1_GroomJaffa3', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (68, 169.498993, -5.62699986, 45.0880013, 0, 58, 37, 'SGC_W1_GateTerminal1', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (32, -100.159996, 24.6700001, -43.8950005, 1.57079637, 12, 24, 'Hallway05_Guard1', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (30, -128.852997, 39.5519981, -73.5339966, 3.1414969, 12, 24, 'Hallway01_Guard', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (82, -113.485001, 39.5519981, -63.0419998, 0, 12, 24, 'Hallway02_Guard', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (69, -45.5530014, 1.31099999, -271.557007, 2.49991012, 58, 35, 'SGC_W1_JaffaBomb', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (70, -42.1049995, 1.31099999, -273.911011, 0, 58, 38, 'SGC_W1_NaqBomb', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (71, -9.51399994, 1.31099999, 42.1949997, 0, 58, 35, NULL, NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (72, -12.5530005, 1.31099999, -43.637001, 0, 58, 32, NULL, NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (73, 172.850998, 1.31099999, 53.2080002, 0, 58, 31, 'SGCW1_AirmanWalking', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (74, -85.6729965, 1.31099999, -248.613998, 0, 58, 39, 'SGC_W1_FirearmBody', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (75, -45.8569984, 1.31099999, -274.438995, 0, 58, 40, 'SGCW1_AirmanBody', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (76, -62.4490013, 2.29999995, -257.394989, 1.59985006, 58, 32, 'SGC_W1_ElevatorButton2', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (77, -5.03599977, 1.31099999, 47.5610008, 0, 58, 35, NULL, NULL);

-- SGC_W1 Col. Carter's desk SMG (Class Start v6 CS-05, RECONSTRUCTION). The
-- prop M1562 step 4627 "Take the sub-machine gun from Col. Carter's desk."
-- is pressed on (chains 3033 / 3035 / 3037). Placed from the cooked map
-- (SGC_W1 chunk 0000ffff, the room whose only moving doors belong to the
-- Kismet sequence `CartersLabDoors` and which holds Carter's spawn 56):
--   * the desk is the centre one of three desk peninsulas on the lab's west
--     wall, on Carter's own axis (z 36.5) and under the main console: an
--     EM-Counter02 run dressed with office chairs, lamps, planners, pens,
--     phones and view screens (MAP-LANDMARK). No actor is named for the desk
--     or the gun, so which of the three is "hers" is inferred.
--   * its top is a flat up-facing collision surface at y 2.38 over
--     x -50.5..-48.0, z 36.0..37.5; the floor is 1.28 (MAP-GEOMETRY).
--   * (-49.2, 36.75) is the gap between the desk's two prop clusters, at
--     least 0.4 m from every prop origin; y is the top + 0.03.
-- Heading pi/2 as the CellBlock row for the same mesh (spawn 11); the mesh's
-- own long axis has not been seen in a client. Id 81: the first unused id
-- after SGC_W1's rows (52-77); no block is reserved for SGC_W1.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (81, -49.2, 2.41, 36.75, 1.57079637, 58, 411, 'SGC_W1_CarterDeskSMG', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (80, -87.0400009, 46.2399979, -160.319992, 2.59664607, 12, 3, 'Cellblock_UnusedRingSwitch', NULL);

-- CB-N04a (2026-10-17): Cellblock ambient cast, cells. Friendly Op-CORE
-- prisoners (faction 1, no ability set), held in place by is_stationary.
-- Placement, nav probe and guard clearance:
-- docs/analysis/cellblock-continuation/worknotes/cb-n04-seal.md.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (520, -271.0, 65.45, -135.0, 1.570796, 12, 176, 'Cellblock_Ambient_Prisoner1', NULL, true);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (521, -254.0, 65.45, -135.0, 4.712389, 12, 176, 'Cellblock_Ambient_Prisoner2', NULL, true);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (87, 352.691986, 70.2720032, 952.320007, 0, 8, 48, 'Castle_Coppleman', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (37, 4.40700006, -68.9570007, 31.5249996, 3.13996291, 57, 1, 'Harset_DHD', NULL);

-- RECONSTRUCTION (CA05 scope addition, worknotes/ca05.md "Zone-wide hostile respawn timers"):
-- no shipped World 8 spawn row set respawn_secs at all (spawner reads
-- `COALESCE(spawnlist.respawn_secs, entity_templates.respawn_secs)`, both NULL everywhere),
-- so nothing hostile in Castle ever respawned -- the original SpawnSet timers were never
-- recovered (`spawn_sets.sql`/`spawn_points.sql` are both empty). Every hostile World 8 row
-- (templates 145 Prisoner Retrieval Unit, 146 NID Guard - Castle outside, 148 NID Guard -
-- Castle inside, plus this packet's own Castle_Romney/Castle_Muelbach/Castle_BravoOfficer*
-- above) gets the same respawn_secs=120 for one consistent zone-wide value. Non-hostile
-- World 8 NPCs (Gerschon, Copplemann, Marsh, Moh'katan, the Jaffa guards at Checkpoint
-- Alpha, the DHD, the Access Panel, both Zuritska rows, the comms terminal) are left NULL
-- (no death-gated mission step touches them; a one-shot NPC that "never respawns" is the
-- correct behavior for a unique named character).
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (90, 364.778015, 70.2720032, 921.562012, 0, 8, 145, 'Castle_PRU1', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (92, 330.490997, 41.1819992, 653.107971, 0, 8, 147, 'Castle_AccessPanel', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (93, 782.252991, 29.809, 374.493988, 0, 8, 146, 'Castle_NidGuard2', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (94, 850.327026, 29.677, 384.031006, 0, 8, 146, 'Castle_nidGuard3', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (95, 904.536011, 28.5310001, 501.947998, 0, 8, 146, 'Castle_NidGuard4', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (96, 924.85199, 24.2639999, 485.769012, 0, 8, 146, 'Castle_NidGuard5', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (97, 923.387024, 24.2639999, 472.053009, 0, 8, 146, 'Castle_NidGuard6', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (98, 939.864014, 24.2639999, 495.997009, 0, 8, 145, 'Castle_PRU2', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (99, 906.872009, 26.5900002, 535.080994, 0, 8, 146, 'Castle_NidGuard7', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (100, 891.768005, 24.2639999, 453.825989, 0, 8, 146, 'Castle_NidGuard8', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (101, 962.408997, 24.7989998, 469.571991, 0, 8, 146, 'Castle_NidGuard9', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (102, 940.247009, 24.2639999, 526.40802, 0, 8, 146, 'Castle_NidGuard10', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (104, 589.320984, 24.0149994, 610.692993, 0, 8, 146, 'Castle_NidGuard11', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (105, 581.228027, 22.0650005, 638.406982, 0, 8, 146, 'Castle_NidGuard12', NULL, 120);

-- NM-D42: y grounded to the castle.nav floor (was 17.3050003, floor 17.677). TEST ONLY / NOT TESTED LIVE.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (106, 613.719971, 17.68, 625.083984, 0, 8, 145, 'Castle_PRU3', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (107, 648.77301, 20.3920002, 631.796997, 0, 8, 146, 'Castle_NidGuard13', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (108, 623.005005, 19.2490005, 564.64801, 0, 8, 146, 'Castle_NidGuard14', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (109, 686.63501, 25.1779995, 475.608002, 0, 8, 146, 'Castle_NidGuard15', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (110, 758.171997, 29.8799992, 421.436005, 0, 8, 146, 'Castle_NidGuard16', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (111, 554.335022, 24.3710003, 607.067017, 0, 8, 145, 'Castle_PRU4', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (114, 359.778992, 70.2720032, 983.057983, 0, 8, 145, 'Castle_PRU5', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (112, 429.638, 70.1110001, 996.55603, 1.79999995, 8, 149, 'Castle_SgtGerschon', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (115, 326.414001, 70.2720032, 933.495972, 0, 8, 148, 'Castle_NidGuard17Inside', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, loot_table_id) VALUES (89, 381.843994, 70.2720032, 997.200012, 0, 8, 148, 'CastleNidGuardXInside', NULL, 120, 7);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (116, 294.158997, 55.3919983, 894.442993, 0, 8, 148, 'CastleNidGuard18Inside', NULL, 120);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (118, 810.731995, 55.2010002, 515.012024, 0, 8, 10, 'Castle_ColMarsh', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (121, 786.973999, 55.3019981, 517.007996, 0, 8, 160, 'Castle_PrJaffaGuard1', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (120, 807.478027, 55.2080002, 515.395996, 0.800000012, 8, 54, 'Castle_Mohkatan', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (119, 809.015015, 55.2080002, 514.406006, 0.300000012, 8, 159, 'Castle_PrJaffaLieuternant', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (123, 790.049011, 55.2299995, 515.414978, 0.400000006, 8, 160, 'Castle_PrJaffaGuard2', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (124, 788.481995, 55.2229996, 511.394012, 1.29999995, 8, 160, 'Castle_PrJaffaGuard3', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (2, 806.27002, 55.0999985, 517.23999, 2.37899995, 8, 162, 'Castle_DHD', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (39, 209.748001, -1.00800002, -552.89801, -2.4000001, 19, 1, 'Tollana_DHD', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (40, 629.596008, -60.9129982, 381.289001, 0, 23, 1, 'Beta_Site_Evo_1_DHD', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (223, -165.512543, -41.2696266, 99.4154739, 3.21522403, 57, 163, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (129, -171.774002, -27.0149994, 235.979996, 0, 57, 3, 'HarsetRingLeftTop', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (130, 215.817993, -34.125, 39.4179993, 0, 57, 3, 'HarsetRingRight', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (128, -194.459, -40.1669998, 81.2750015, 0, 57, 3, 'HarsetRingLeft', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (135, 34.5750008, -35.7700005, 55.6980019, 0, 18, 3, 'OmegaSiteBeamToCmdCenter', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (136, 191.981995, -48.9300003, -122.780998, 0, 18, 3, 'OmegaSiteBeamRight', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (132, 34.4099998, -42.6500015, -75.4629974, 0, 18, 3, 'OmegaSiteBeamCenter', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (133, -18.5569992, -29.4899998, -207.522003, 0, 18, 3, 'OmegaSiteBeamBottom', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (134, -210.149994, -36.7299995, -92.3310013, 0, 18, 3, 'OmegaSiteBeamLeft', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (137, 6.12099981, 35.2299995, 9.98700047, 0, 80, 3, 'OmegaSiteCmdCenterBeam', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (138, 56.6879997, -182.143997, -28.7070007, 0, 15, 3, 'LuciaRingCenterTop', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (139, -90.9049988, -182.085007, -128.337997, 0, 15, 3, 'LuciaRingCenterLeft', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (140, 227.171005, -182.072998, -128.270004, 0, 15, 3, 'LuciaRingCenterRight', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (141, 67.586998, -163.302994, -142.606003, 0, 15, 3, 'LuciaRingCenter1', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (142, 67.2340012, -146.643997, -375.816986, 0, 15, 3, 'LuciaRingCenter2', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (143, -189.376007, -170.645004, -720.789001, 0, 15, 3, 'LuciaRing_fff8fffe', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (232, 4.69599581, -58.6540871, -188.246613, 0, 57, 159, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (145, 1113.26599, -146.867996, 214.621994, 0, 15, 3, 'LuciaRing_0002000b', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (146, 118.615997, -15.4420004, 739.77301, 0, 15, 3, 'LuciaRing_00070001', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (147, -761.302002, -173.593002, -160.951996, 0, 15, 3, 'LuciaRing_fffefff8', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (233, -5.13134289, -58.6591301, -188.338028, 6.2586422, 57, 159, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (149, 746.554993, -19.2099991, 68.75, 0, 23, 3, 'BetaSite_00000007', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (148, 146.716003, 8.5909996, 403.27301, 0, 23, 3, 'BetaSite_Ring_00040001', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (151, 700.47998, 157.949997, 70.3649979, 0, 23, 3, 'BetaSite_Beam_000007_Ship', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (152, 834.53302, 20.7049999, 773.976013, 0, 23, 3, 'BetaSite_Ring_00070008', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (235, -4.43621397, -67.6082916, -231.103455, 1.57079601, 57, 159, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (236, 4.33233595, -67.6082916, -231.151123, 4.71238899, 57, 159, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (153, 72.1409988, -167.167999, -75.0699997, 2.5999999, 15, 1, 'Lucia_DHD', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (154, 245.442993, 8.93599987, -983.388977, 0, 73, 1, 'Ihpet_Crater_Light_DHD', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (155, 235.244003, -1.10899997, -571.307983, 0, 19, 3, 'Tollana_Ring_fffa0002', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (156, -766.127014, 9.5, 379.945007, 0, 19, 3, 'Tollana_Ring_0003fff8', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (41, 42.6040001, -51.9140015, -134.313995, 0.5, 18, 1, 'Omega_Site_DHD', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (157, 246.192993, 8.94099998, -984.065002, 0, 72, 1, 'Ihpet_Dark_DHD', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (158, -42.2970009, -193.567993, 400.56601, 0, 77, 1, 'Menfa_Dark_DHD', NULL);

-- Ring pads never walk. This one sits 1.9 m off the shipped Menfa_Dark mesh,
-- which made the NPC-AI spawn detector report it as unable to path on every
-- boot. Marking it stationary silences that false alarm; the coordinates
-- are unchanged.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (159, 102.723999, -193.828003, 486.110992, 0, 77, 3, 'Menfa_Dark_Ring_00040001', NULL, true);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (160, 25.1140003, 29.4500008, 425.727997, 0, 77, 3, 'Menfa_Dark_Ring_00040000', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (161, 340.713989, 22.4319992, -52.1450005, 0, 77, 3, 'Menfa_Dark_Ring_ffff0003', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (162, 404.408997, 38.651001, -418.958008, 0, 77, 3, 'Menfa_Dark_Ring_fffb0004', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (163, 84.939003, 6.73099995, -160.723999, 0, 77, 3, 'Menfa_Dark_Ring_fffe0000', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (164, -142.886002, 28.9500008, -309.699005, 0, 77, 3, 'Menfa_Dark_Ring_fffcfffe', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (165, -25.1550007, 9.77000046, -184.884003, 0, 77, 3, 'Menfa_Dark_Ring_fffeffff', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (166, 75.8270035, 8.03199959, -13.6389999, 0, 77, 3, 'Menfa_Dark_Ring_ffff0000', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (167, -264.253998, 12.9700003, 441.229004, 0, 77, 3, 'Menfa_Dark_Ring_0004fffd', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (168, -323.920013, 30.2719994, 163.039001, 0, 77, 3, 'Menfa_Dark_Ring_0001fffc', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (169, -469.971008, 18.7520008, 297.895996, 0, 77, 3, 'Menfa_Dark_Ring_0002fffb', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (170, 691.112, -43.1679993, -20.7689991, 0, 77, 3, 'Menfa_Darj_Ring_ffff0006', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (172, 750.802979, -45.9249992, 70.086998, 0, 77, 3, 'Menfa_Dark_Ring_00000007_WTF', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (173, 627.874023, -45.9749985, 69.887001, 0, 77, 3, 'Menfa_Dark_Ring_00000006_WTF', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (175, 352.251007, -142.628006, -526.934021, 0, 77, 3, 'Menfa_Dark_Ring_fffa0003', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (176, -144.205002, -73.0439987, -547.747009, 0, 77, 3, 'Menfa_Dark_Ring_fffafffe_WTF', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (177, -203.425995, -70.2300034, -638.767029, 0, 77, 3, 'Menfa_Dark_Ring_fff9fffd', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (179, -267.266998, -72.7669983, -546.619995, 0, 77, 3, 'Menfa_Dark_Ring_fffafffd_WTF', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (180, -617.122986, -109.262001, -455.718994, 0, 77, 3, 'Menfa_Dark_Ring_fffbfff9', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (181, -767.549988, -45.5880013, 126.154999, 0, 77, 3, 'Menfa_Dark_Ring_0001fff8_WTF', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (182, -704.012024, -42.8699989, 34.9430008, 0, 77, 3, 'Menfa_Dark_Ring_0000fff8', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (184, -644.380005, -45.5810013, 126.182999, 0, 77, 3, 'Menfa_Dark_Ring_0001fff9', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (185, -618.619995, -44.2919998, 464.38501, 0, 77, 3, 'Menfa_Dark_Ring_0004fff9_WTF', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (187, -677.40802, -41.5929985, 372.477997, 0, 77, 3, 'Menfa_Dark_Ring_0003fff9', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (38, 98.086998, -16.7689991, 237.335007, 3.1415, 61, 1, 'Dakara_E1_DHD', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (144, 639.210022, -131.910995, -599.18103, 0, 15, 3, 'LuciaRing_fff90006', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (188, 183.636002, 94.7699966, 857.731018, 0, 15, 3, 'LuciaRing_00080001', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (234, -18.6429996, -68.9227982, 11.3282003, 1.59534001, 57, 160, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (225, -18.7497005, -68.9227982, 19.3561001, 1.54615676, 57, 160, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (231, 18.5478001, -68.9227982, 11.3548994, 4.73683691, 57, 160, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (230, 29.6623993, -68.9227982, 22.3821983, 0, 57, 160, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (229, 21.5998001, -68.9227982, 22.1867008, 6.25854588, 57, 160, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (228, 18.6380997, -68.9227982, 19.4368992, 4.68784523, 57, 160, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (227, -29.5678005, -68.9227982, 22.3317986, 0, 57, 160, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (226, -21.5496998, -68.9227982, 22.1611977, 6.25854588, 57, 160, NULL, NULL, true, 30);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (127, 26.1189976, -67.8280029, 15.4709997, 0, 57, 3, 'HarsetRingRightBottom', NULL);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (237, 5.97424412, 0.351500005, 11.9172192, 3.58337903, 2, 166, NULL, NULL);

-- RECONSTRUCTION (CA05, worknotes/ca05.md "Interrogation Block" -- HIGH confidence):
-- anchored on one of 36 CA-Cell_Doorway01_Pf0 prefab instances recovered from
-- Castle-000a0002.umap (raw UE3 X=104258.69, Y=26799.88, Z=6679.10), converted via
-- server.x=rawY/100, server.y=rawZ/100, server.z=rawX/100 (formula confirmed against
-- the existing Castle.ThroneRoom (2049) and the Stargate/DHD prefab, both within a few
-- units of their known seeded positions). Independently corroborated by a second prefab
-- family: 36 `EM-ViewScreen03_Pf0` instances (the per-cell door screens, a variant that
-- appears in NO other Castle tile) occupy the same two tiles at y=69.27 -- i.e. ~2.5 units
-- up the wall from this row's 66.79 floor -- on a grid spanning x[228.32, 333.29] and
-- z[1021.82, 1099.58], which is the corridor bbox point set 2082 uses. Exact spot within the
-- cell is a MEDIUM-confidence placement at the doorway itself.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (238, 268.0, 66.79, 1042.59, 3.14159274, 8, 168, 'Castle_Zuritska_Cell', NULL);

-- Two separable claims here; only the second is a reconstruction.
--
-- ORIGINAL_DATA -- the room's NAME AND FLOOR. Dialog 2576 screen 96821
-- (`dialog_screens.sql:11759`) says "take him to **the Communications room on Level 5**. He
-- has to patch me into the Castle's comm systems". So a Communications room exists, it is on
-- Level 5, and its purpose is the comm systems. None of that is inferred, and the point set's
-- name is not a label this packet invented.
--
-- RECONSTRUCTION (MEDIUM confidence) -- WHERE it is. The dialog gives no coordinate, and no
-- map asset carries the string "Communications" or "Level 5", so the room had to be matched
-- to geometry. It IS located, on a fourth recon pass: the first three searched the map name
-- tables for comm/terminal/workstation and found nothing, and texts.sql moniker 7720
-- `DN_Ob_D_HumanViewScreen_Castle_CommTerminal` supplies the missing search term -- the assets
-- are called *screens*, never "terminals". Scanning all 145 tiles for the screen/monitor
-- families turns up exactly one enclosed room built around a monitor wall, in
-- Castle-00080002.umap:
--   * two `CA-Monitor_Wall00_Pf0` PrefabInstances (`GP-Monitor_Wall00`) side by side at
--     server (268.38, 55.48, 852.20) and (275.04, 55.48, 852.20) -- a double-wide monitor
--     wall, the only one in the Castle that is not set dressing in another named room;
--   * two `CA-SecurityLock00_Pf0` above them at (266.96, 60.29, 851.82) and
--     (276.53, 60.29, 851.82) -- the room is access-controlled, which fits a Level-5
--     communications room and nothing else the Castle has;
--   * three `Ca-StasisCamber_Wallstation00` sharing the same z=852.08 wall at x 264.89 /
--     271.79 / 278.79, floor height y=55.20;
--   * two `CA-normal_room_corner_a_00` corner meshes at (261.40, 62.55, 861.20) and
--     (282.49, 62.55, 861.20), which is what actually bounds the room: x[261.4, 282.5],
--     monitor wall on z=852.2, opposite side near z=861.2.
-- The earlier draft of this row placed the comms actors in the Castle-00090003 room at
-- (388-392, 55.2, 930-944) because it also has a six-screen `EM-ViewScreen02_Pf0` bank.
-- That was wrong: the same room holds four `CA-SymbioteChamber00` and five
-- `Ca-StasisCamber_Wallstation01` at x 398.2-398.8, so it is CA15's symbiote chamber and its
-- screens are the stasis monitors. Do not put mission 704 there.
-- Existing spawn 116 (CastleNidGuard18Inside, (294.16, 55.39, 894.44)) stands on this same
-- y~55.2 interior level ~40 units away, so the floor is real and populated -- and y~55 is one
-- interior level below the Interrogation Block (y~66.79) and above the throne room (y~41-48),
-- which is consistent with "Level 5" but does not prove it, since nothing maps the game's
-- floor numbering onto these heights. MEDIUM not HIGH for that reason: the room's identity is
-- matched by set dressing, so confirm the exact standing spot -- and that this room is the one
-- on Level 5 -- with an in-client `.location` walk before UAT M3. The NAME is not in question.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (239, 271.7, 55.2, 858.0, 0, 8, 168, 'Castle_Zuritska_Comms', NULL);

-- RECONSTRUCTION (CA05, worknotes/ca05.md "Interrogation Block" -- HIGH confidence):
-- second cell-corridor segment in Castle-000a0003.umap (raw X=104258.69, Y=32063.88,
-- Z=6679.10), same conversion formula as Castle_Zuritska_Cell above. Romney is placed in
-- the second half of the corridor (interpreted as "Interrogation Room 02").
-- respawn_secs=120: mission 703 completes on `entity_death Castle_Romney`; the shipped seed
-- sets no respawn on any NID template (146/148 both NULL), which would permanently lock 703
-- for every other player in the shared world after the first kill. No existing NID-guard
-- value to copy, so this uses the packet's own fallback (120s) per the missions 702-704
-- worker's finding (docs/analysis/castle-rebuild/worknotes/ca05.md).
-- UAT CORRECTION (2026-09-18 colo playtest, docs/analysis/playtests/2026-09-18-colo-castle
-- section 8.5): the placement above is WRONG in practice. Tile Castle-000a0003 is an
-- unfinished mirror wing the original developers sealed off -- untextured blocking wall,
-- hole in the floor, solid panel where the connecting door should be -- so (320.64, 66.79,
-- 1042.59) can only be reached with GM `.gotoxyz` or client `ghost`. A raw umap read cannot
-- see that. Romney now stands at the far (dead) end of the ACCESSIBLE wing's cell corridor,
-- ~24 units past Zuritska's door, on a line the playtest PROVED walkable: the player and the
-- escort traversed x 240..277 at z ~1036 (movement.npc waypoints for npc 100112, 00:28:50-
-- 00:29:38 UTC). heading = +PI/2 faces back along the corridor toward the approaching
-- player. MEDIUM confidence on the exact spot; HIGH that it is reachable. Also: heading 0
-- faces +Z, which for a cell on the +Z side of the corridor is the BACK WALL -- hence the
-- PI heading on Castle_Zuritska_Cell above.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (240, 244.0, 66.79, 1036.0, 1.57079637, 8, 169, 'Castle_Romney', NULL, 120);

-- RECONSTRUCTION (CA05, worknotes/ca05.md "Bunker above Checkpoint Bravo" -- MEDIUM-HIGH
-- confidence): objective 2799 (mission_objectives.sql:6629) states outright that Muelbach
-- "is holed up in the bunker above Checkpoint Bravo", so she does NOT stand at the
-- checkpoint with the officers (this row previously placed her at (960, 25, 490), inside
-- the Humvee cluster, which contradicts that line). The Castle tree has exactly one bunker
-- asset elevated over the checkpoint: the `CastleEast_SmallBunkerTunnel` PrefabInstance in
-- Castle-0004000a.umap at server (1004.16, 48.00, 413.60) -- 23 units above and ~85 units
-- from the Checkpoint Bravo cluster (y 24.2-28.5), versus `EM-Bunker_Frost00`(_Pf0) at
-- (985.65, 27.95, 495.64)/(962.06, 24.26, 471.59), which are level with the checkpoint and
-- therefore not "above" it. The tunnel is a lit interior with its floor at exactly y=48.00
-- (the prefab and a co-located TriggerVolume, with EM-Brace_Wall01 at 48.00,
-- EM-Pipe_Floor_Med00 at 49.32, EM-WallLight01_Pf0 wall lights at 54.08 and CA-Cell_Decor03
-- ceiling decor at 56.02 above it), spanning x[1001,1017] z[406,423]; she is placed on that
-- floor midway between the two wall-light pairs (x 1007.2 / 1014.9). Not HIGH because no
-- asset is named "Bravo"/"Checkpoint", so the checkpoint identification the "above" relation
-- is measured against is itself inferred from set dressing.
-- respawn_secs=120: mission 708 step 2416 completes on `entity_death` of Muelbach or any
-- Bravo officer; same shared-world lockout concern and fallback as Castle_Romney above.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (241, 1008.0, 48.0, 414.0, 0, 8, 170, 'Castle_Muelbach', NULL, 120);

-- RECONSTRUCTION (CA05, worknotes/ca05.md "Checkpoint Bravo" -- MEDIUM confidence): inside
-- the Humvee/bunker cluster in Castle-00040009.umap -- three `EM-Humvee00` PrefabInstances
-- at server (950.60, 24.20, 496.75), (960.41, 28.51, 478.33), (973.96, 25.12, 471.08) with
-- `EM-Bunker_Frost00_Pf0` at (962.06, 24.26, 471.59); a parked Humvee alongside bunker set
-- dressing reads as a military checkpoint, though no "Bravo"/"Checkpoint" named asset exists
-- to confirm the label. Objective 2798 ("NID Officers at Checkpoint Bravo may have a Control
-- Crystal", mission_objectives.sql:6625) is what puts the officers HERE and Muelbach in the
-- bunker above -- the two options on step 2416 are deliberately in different places.
-- N=3 officers per packet default. The exact ground height at each spot is not decodable
-- until the terrain decoder lands (CA14), so y is taken from the nearest recovered asset.
-- respawn_secs=120, same reasoning as Castle_Romney above.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (242, 955.0, 25.0, 475.0, 0, 8, 171, 'Castle_BravoOfficer1', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (243, 965.0, 25.0, 485.0, 0, 8, 171, 'Castle_BravoOfficer2', NULL, 120);
-- NA24 (UAT-1 D): officer 3 moved from (970, 26, 478), which sits 1.57 u outside castle.nav's
-- walkable edge (a Humvee footprint), to the nearest interior floor point; it wrote an
-- npc_off_mesh WARN every 30 s with nobody in Castle. Guarded by crates/entity/tests/castle_navmesh.rs.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (244, 968.0, 25.2, 477.0, 0, 8, 171, 'Castle_BravoOfficer3', NULL, 120);

-- RECONSTRUCTION (CA05, worknotes/ca05.md "Checkpoint Bravo" -- LOW confidence on the
-- position, this is the weakest coordinate in the packet): objective 2794 ("(Option #1)
-- Force a guard to surrender and reveal what he knows", mission_objectives.sql:6619) names
-- no location at all, and unlike 2798/2799 there is nothing to anchor him to. Placed inside
-- the Checkpoint Bravo cluster because step 2415's other option is the throne-room Access
-- Panel (spawn 92) and putting the two options in different rooms matches how 2416's pair
-- is laid out. A competing reading -- a guard nearer the gate/Checkpoint Alpha, since 2415
-- is about why the gate is malfunctioning -- is equally consistent with the text; resolve it
-- in the in-client pass, not from the map assets. Non-hostile, so no respawn timer.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (245, 958.0, 25.0, 480.0, 0, 8, 172, 'Castle_SurrenderGuard', NULL);

-- RECONSTRUCTION (CA05, worknotes/ca05.md "Communications room" -- MEDIUM confidence):
-- on the y=55.20 comms-room floor, centred between the two monitor walls (x 268.38 and
-- 275.04) and 2.8 units out from the z=852.2 wall they are mounted on, so the interactable
-- prop stands in front of the screens it represents and the player can reach it from the
-- room side. See Castle_Zuritska_Comms above for the full evidence chain. `heading` is 0
-- like every other Castle prop row (spawns 2, 92); the facing that would turn it toward the
-- monitor wall is unverified, so this does not invent one -- fix it in the same in-client
-- `.location` pass that confirms the room.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (246, 271.7, 55.2, 855.0, 0, 8, 173, 'Castle_CommsTerminal', NULL);

--
-- NEW CONTENT (Castle population): ambient World 8 friendlies (spawns 189-212) and
-- hostiles (247-282), templates 174-186, patrol point sets 2086-2093. Ledger with the
-- placement table, the nav probe results and the UAT steps:
-- docs/analysis/castle-population/README.md.
--
-- Story frame, from the shipped dialogs: the Castle is an NID prison and the Op-CORE
-- prisoners are breaking out from the inside. Gerschon holds the Armory ("lots of
-- people heading for the gate and the NID guys are not happy", 2573); Copplemann's
-- fire team was wiped out by NID reinforcements (2574); Marsh and Moh'katan's Praxis
-- Jaffa are pinned at the Stargate, unable to dial (2584). Cut content 4982-4985 adds
-- stasis-sick marines and Ogilvie running the Level-5 infirmary supply.
--
-- Placement rules every row below was checked against (and the live-DB guards in
-- crates/cell-catalog/src/cell/spawner/tests/live_db_castle_population.rs pin):
--   * on castle.nav (crates/entity/tests/castle_navmesh.rs checks every world-8 row);
--     y is the navmesh floor height at (x, z), not a guess;
--   * no hostile's aggro radius (plus 3 u for where a player stands) reaches a
--     respawner, the Armory ring pad, or a mission actor the player must talk to or
--     use (Gerschon, Copplemann, both Zuritskas, the comms terminal, the Access
--     Panel, Marsh, Moh'katan, the DHD); patrols are checked along the whole loop;
--   * faction-1 friendlies stand outside every hostile's aggro radius, by 5 u or
--     more: faction 1 never fights, so one in range would stand idle beside a live
--     guard. The caged `Castle_Pop_Prisoner*` rows are exempt (behind cell doors).
--     The `Castle_Standoff_*` rows are the other exemption: since NPC-vs-NPC combat
--     (#1009) they are faction 3 on the standoff templates 187-189 and stand inside
--     a hostile's reach on purpose, so they fight it (D-CP11).
--   * hostiles take respawn_secs = 120, the zone-wide Castle value (CA05).
-- Faction-1 friendlies carry no respawn timer: they cannot be damaged, so they never
-- die. The standoff rows can die now and take the same 120 s as the hostiles.
-- Nothing here is chain-spawned or tagged by a content chain (D-CA06: Castle actors
-- are static spawnlist rows), except the Mission 1520/1521 props below (13801, 13802),
-- which are static rows a chain references by tag.

-- Armory / ring-pad arrival (component 250). Four armed marines at the weapon
-- lockers around Gerschon (112), two of them on the 3 u wander template 175, and one
-- stasis-sick marine. All stay 8 u or more off the ring pad (466.4, 991.5, r 3.5).
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (189, 446.0, 70.34, 1000.5, 0, 8, 174, 'Castle_Pop_Armory_Soldier1', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (190, 458.5, 70.18, 995.5, 0, 8, 174, 'Castle_Pop_Armory_Soldier2', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (191, 437.0, 70.18, 1003.0, 1.570796, 8, 175, 'Castle_Pop_Armory_Soldier3', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (192, 451.0, 70.18, 988.0, 4.712389, 8, 175, 'Castle_Pop_Armory_Soldier4', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (193, 432.5, 70.18, 986.0, 0, 8, 176, 'Castle_Pop_Armory_Wounded1', NULL);

-- 701 hallway: Copplemann's dead fire team (2574, "They didn't make it"), prop
-- corpses along the corridor walls around her (87 at 352.7, 952.3), clear of the
-- corridor centreline her escort walks to the Infirmary.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (194, 367.5, 70.38, 947.5, 4.712389, 8, 180, 'Castle_Pop_Hall_MarineCorpse1', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (195, 367.5, 70.38, 958.0, 3.141593, 8, 180, 'Castle_Pop_Hall_MarineCorpse2', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (196, 349.5, 70.38, 962.0, 1.570796, 8, 180, 'Castle_Pop_Hall_MarineCorpse3', NULL);

-- Level-5 infirmary / Op-Core Triage (inside point set 2051 `Castle.Infirmary`, next
-- to respawner 3 'Op-Core Triage Respawn'). Dialog 4985 has Copplemann's marines
-- bringing the sick here and Ogilvie "in charge of" the supply; objective text 19893
-- ("Speak to Ogilvie to learn where the Ambernol is stored") puts him in this
-- infirmary. Tag `Castle_Ogilvie` is stable for CA15, which may bind a dialog to him;
-- today he is ambient only.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (197, 362.0, 70.18, 886.0, 4.712389, 8, 179, 'Castle_Ogilvie', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (198, 352.0, 70.18, 885.0, 1.570796, 8, 177, 'Castle_Pop_Infirmary_Medic1', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (199, 349.0, 70.48, 883.5, 1.570796, 8, 176, 'Castle_Pop_Infirmary_Sick1', NULL);
-- Mission 1520 dispenser (CS-02c1, CIMMERIA_AUTHORING): the interact tag chain 1371 uses. Nearest hostile 30.8 u (Castle_PRU1, aggro 18 u).
-- On navmesh component 250 with Ogilvie (spawn 197); the dispenser template is 412.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (13801, 356.0, 70.18, 892.0, 0, 8, 412, 'Castle_MedDispenser', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (13802, 356.0, 70.18, 896.0, 0, 8, 413, 'Castle_SymbioteTank', NULL, true);
-- Castle hub quartermaster (CS-05S2a, CIMMERIA_AUTHORING)
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (13804, 440.0, 70.22, 992.0, 1.5708, 8, 415, 'Castle_HubQuartermaster', NULL, true);
-- Romney's file cabinet (CS-08bS, CIMMERIA_AUTHORING)
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (13805, 232.0, 66.79, 1036.0, 1.57079637, 8, 416, 'Castle_FileCabinet', NULL);
-- Castle defense_q1 sentry (CS-04bD2a, CIMMERIA_AUTHORING): front courtyard, east of the Castle.CastleFrontCourtyard box, on navmesh component 250 with the Infirmary.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (13808, 518.0, 28.18, 640.0, 5.119, 8, 419, 'Castle_DefenseQ1_Sentry', NULL, true);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (13809, 440.0, 70.22, 984.0, 1.5708, 8, 424, 'Castle_HubSupplyOfficer', NULL, true);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (14096, 790.0, 59.7, 530.0, 5.3559, 8, 425, 'Castle_DefenseQ3_Giver', NULL, true);

-- Interrogation Block (accessible wing, component 250 -- never 501, the sealed mirror
-- wing): four unarmed prisoners inside cells on both sides of the corridor, as set
-- dressing. They are the documented exemption from the friendly clearance rule.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (200, 234.0, 66.98, 1048.0, 3.141593, 8, 176, 'Castle_Pop_Prisoner1', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (201, 284.0, 66.98, 1048.0, 3.141593, 8, 176, 'Castle_Pop_Prisoner2', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (202, 290.0, 66.98, 1050.0, 3.141593, 8, 176, 'Castle_Pop_Prisoner3', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (203, 236.0, 66.98, 1024.0, 0, 8, 176, 'Castle_Pop_Prisoner4', NULL);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (13806, 270.0, 66.98, 1050.0, 3.141593, 8, 417, 'Castle_Pop_Prisoner5', NULL);

-- Front Courtyard standoff (#1009, D-CP11): Sgt. Stanton and four marines pushed out
-- from the east barricade onto the slope below it, 18-28 u from Castle_PRU4
-- (554.3, 24.4, 607.1) and in its line of sight, so their 30 u aggro radius engages
-- it and it fights back. No other field hostile is within 30 u and 4 u of height.
-- Positions and headings (facing PRU4) from castle.nav and castle.occ; the guard is
-- crates/cell/src/cell/service/tests/npc_ai/castle_standoff.rs.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (204, 532.0, 25.97, 624.0, 2.219484, 8, 188, 'Castle_Standoff_SgtStanton', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (205, 535.0, 24.54, 612.0, 1.820599, 8, 187, 'Castle_Standoff_Courtyard_Soldier1', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (206, 538.0, 23.34, 615.0, 2.022892, 8, 187, 'Castle_Standoff_Courtyard_Soldier2', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (207, 535.0, 24.61, 621.0, 2.195220, 8, 187, 'Castle_Standoff_Courtyard_Soldier3', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (208, 538.0, 26.26, 627.0, 2.455076, 8, 187, 'Castle_Standoff_Courtyard_Soldier4', NULL, 120);

-- Checkpoint Alpha (component 116): the three standoff Praxis Jaffa (#1009, D-CP11,
-- template 189) hold the foot of the north-east ramp the Bravo road climbs, 11-15 u
-- from Castle_NidGuard7 (906.9, 26.6, 535.1), which they fight. The room itself is
-- 25-30 u above every field hostile, out of any aggro band, so the Jaffa had to come
-- down the ramp to engage. One more Jaffa (template 160, faction 1) stays at the back
-- of the room as the wounded one. Nothing can show "wounded" (no pose or per-spawn
-- health column), so that row is narrative only.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (209, 894.0, 29.09, 527.0, 1.010109, 8, 189, 'Castle_Standoff_Alpha_Jaffa1', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (210, 894.0, 30.23, 536.0, 1.640451, 8, 189, 'Castle_Standoff_Alpha_Jaffa2', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (211, 897.0, 29.44, 530.0, 1.095101, 8, 189, 'Castle_Standoff_Alpha_Jaffa3', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (212, 795.0, 56.26, 520.0, 1.570796, 8, 160, 'Castle_Pop_Alpha_WoundedJaffa', NULL);

-- Castle hall loot (Decision (@Cadacious, 2026-09-28)): the three HallPost
-- guards, CastleNidGuardXInside (89) and the north patrol pair on the
-- corridor to the Interrogation Block roll loot table 7 through the per-spawn
-- `loot_table_id` override; their templates keep tables 4/5 everywhere else.
-- 701 hallway hostiles. A three-guard post (L4 lead, L3, L2) holds the junction room
-- at the top of Copplemann's corridor, 40 u or more from her; two patrol pairs walk parallel
-- lines 3 u apart (the north corridor to the Interrogation Block and the west hall
-- toward the Comms level), dwelling 4 s at each end; a Prisoner Retrieval Unit (145)
-- patrols the Interrogation Block antechamber.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, loot_table_id) VALUES (247, 351.0, 70.38, 1000.5, 1.570796, 8, 183, 'Castle_Pop_HallPost_1', NULL, 120, 7);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, loot_table_id) VALUES (248, 356.0, 70.38, 1006.0, 1.570796, 8, 182, 'Castle_Pop_HallPost_2', NULL, 120, 7);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, loot_table_id) VALUES (249, 350.0, 70.38, 993.0, 1.570796, 8, 181, 'Castle_Pop_HallPost_3', NULL, 120, 7);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, patrol_path_id, patrol_point_delay, loot_table_id) VALUES (250, 279.0, 70.18, 952.0, 0, 8, 182, 'Castle_Pop_HallPatrolN_1', NULL, 120, 2086, 4, 7);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, patrol_path_id, patrol_point_delay, loot_table_id) VALUES (251, 282.0, 70.18, 952.0, 0, 8, 181, 'Castle_Pop_HallPatrolN_2', NULL, 120, 2087, 4, 7);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, patrol_path_id, patrol_point_delay) VALUES (252, 262.0, 70.18, 929.0, 1.570796, 8, 182, 'Castle_Pop_HallPatrolW_1', NULL, 120, 2088, 4);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, patrol_path_id, patrol_point_delay) VALUES (253, 262.0, 70.18, 932.0, 1.570796, 8, 181, 'Castle_Pop_HallPatrolW_2', NULL, 120, 2089, 4);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, patrol_path_id) VALUES (254, 256.0, 70.25, 996.0, 1.570796, 8, 145, 'Castle_Pop_HallPRU_1', NULL, 120, 2090);

-- Castle pre-Romney chest (Decision (@Cadacious, 2026-09-28), RECONSTRUCTION):
-- in the nook at the west end of the HallPost room, 3-4 u from HallPost_1/_3,
-- which guard it, and 19 u off the Armory-to-Romney route. Template 410;
-- chains 1274-1276 open it once per character while 703 is active.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (283, 350.0, 70.38, 997.0, 1.570796, 8, 410, 'Castle_PreRomneyChest', NULL);

-- Interrogation Block: Romney's escort, 5-6 u from him (240) and 19 u or more from
-- Zuritska's cell door (238), so talking to Zuritska does not pull them.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (255, 248.0, 67.18, 1032.5, 1.570796, 8, 182, 'Castle_Pop_IntBlock_1', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (256, 249.0, 67.18, 1039.5, 1.570796, 8, 181, 'Castle_Pop_IntBlock_2', NULL, 120);

-- Symbiote Chamber side room (isolated navmesh component 468): two guards and a PRU,
-- is_stationary because nothing can path in or out of the pocket.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (257, 386.0, 55.38, 940.0, 3.141593, 8, 182, 'Castle_Pop_Symbiote_1', NULL, true, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (258, 391.0, 55.38, 925.0, 0, 8, 181, 'Castle_Pop_Symbiote_2', NULL, true, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (259, 383.0, 55.38, 932.0, 1.570796, 8, 145, 'Castle_Pop_Symbiote_3', NULL, true, 120);

-- Comms approach: two guards in the antechamber the 704 escort walks through, 27 u or
-- more from Zuritska's comms spot (239) and the terminal (246).
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (260, 266.0, 55.38, 885.0, 0, 8, 182, 'Castle_Pop_CommsDoor_1', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (261, 277.0, 55.38, 887.0, 0, 8, 181, 'Castle_Pop_CommsDoor_2', NULL, 120);

-- Transition corridors between the Comms level and the Throne Room (zero spawns
-- before this pass): a post in the cross-shaped room at y 48, a three-guard post at
-- the (365, 48.5, 783) cover cluster, a pair in the east side room at y 43, and a
-- patrol pair walking the big room above the Throne Room entrance.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (262, 370.0, 48.32, 826.0, 0, 8, 182, 'Castle_Pop_TransA_1', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (263, 378.0, 48.22, 828.0, 0, 8, 181, 'Castle_Pop_TransA_2', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (264, 360.0, 48.38, 768.0, 0, 8, 183, 'Castle_Pop_TransB_1', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (265, 366.0, 48.38, 772.0, 0, 8, 182, 'Castle_Pop_TransB_2', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (266, 357.0, 48.38, 758.0, 0, 8, 181, 'Castle_Pop_TransB_3', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (267, 410.0, 43.38, 770.0, 4.712389, 8, 182, 'Castle_Pop_TransC_1', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (268, 420.0, 43.97, 770.0, 4.712389, 8, 182, 'Castle_Pop_TransC_2', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, patrol_path_id, patrol_point_delay) VALUES (269, 352.0, 48.38, 714.0, 1.570796, 8, 181, 'Castle_Pop_TransPatrol_1', NULL, 120, 2091, 4);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, patrol_path_id, patrol_point_delay) VALUES (270, 352.0, 48.38, 717.0, 1.570796, 8, 181, 'Castle_Pop_TransPatrol_2', NULL, 120, 2092, 4);

-- Throne Room: four guards on the main floor (y 38.4) between the pillar pairs,
-- 22 u or more from the Throne respawner (345, 41.2, 650) and 36 u from the Access
-- Panel (92).
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (271, 366.0, 38.38, 643.0, 4.712389, 8, 183, 'Castle_Pop_Throne_1', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (272, 366.0, 38.37, 663.0, 4.712389, 8, 183, 'Castle_Pop_Throne_2', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (273, 376.0, 38.33, 643.0, 4.712389, 8, 182, 'Castle_Pop_Throne_3', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (274, 376.0, 38.37, 663.0, 4.712389, 8, 182, 'Castle_Pop_Throne_4', NULL, 120);

-- Outdoor field, west: three exterior guards (L4 lead, L3, L2) around the rock at the
-- (621, 19.5, 702) cover cluster and a PRU patrolling a loop round it.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (275, 611.0, 18.38, 703.0, 3.926991, 8, 186, 'Castle_Pop_FieldW_1', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (276, 619.0, 18.28, 695.0, 3.926991, 8, 185, 'Castle_Pop_FieldW_2', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (277, 628.0, 18.41, 690.0, 3.926991, 8, 184, 'Castle_Pop_FieldW_3', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, patrol_path_id) VALUES (278, 600.0, 20.02, 690.0, 1.570796, 8, 145, 'Castle_Pop_FieldW_4', NULL, 120, 2093);

-- Muelbach's bunker (component 116): two exterior guards on the approach at the
-- (992, 47.4, 432) cover cluster, and two interior guards in the room past her at the
-- (1054, 48, 430) cluster. Both pairs are 17 u or more from Muelbach (241).
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (279, 985.0, 47.67, 427.0, 4.712389, 8, 185, 'Castle_Pop_BunkerApproach_1', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (280, 994.0, 47.58, 425.0, 4.712389, 8, 184, 'Castle_Pop_BunkerApproach_2', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (281, 1052.0, 48.18, 432.0, 4.712389, 8, 183, 'Castle_Pop_BunkerTunnel_1', NULL, 120);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs) VALUES (282, 1058.0, 48.18, 426.0, 4.712389, 8, 182, 'Castle_Pop_BunkerTunnel_2', NULL, 120);

--
-- Command Center population (packet H12, placement cluster PL-C).
--
-- RECONSTRUCTION, no in-client walk. Every coordinate below is a map-data
-- estimate labelled with its evidence class and confidence in
-- `docs/analysis/harset-rebuild/placements/C-interiors-68-69-70.md`; the owner
-- corrects them in one pass after a playtest. Method:
-- `placements/METHOD.md`.
--
-- Floor heights are `obj_slab` levels over the extracted
-- `Harset_CmdCenter` chunk OBJ, cross-checked against three AUTHORED
-- anchors in the same map, which is what makes them better than guesses:
--
--   * spawn 222 (Anat) at y 1.77149999 sits on the `obj_slab` 1.70 dais
--     (x[56.5,69.5] z[69.5,83.0]) -- 7 cm above it;
--   * point set 2079 (`Harset_CmdCenter.HarsetTransition`) carries
--     y = 0.320000291, which is the entry-hall floor level exactly;
--   * respawner 21 (`Command Center Respawn`, (0, 0.355, -20)) sits on the
--     same 0.32 floor, 3.5 cm above it.
--
-- Spawn Y is therefore `floor + 0.05` throughout: both authored anchors sit
-- 3.5-7 cm above their floor, and erring high is safe (`is_point_valid`
-- allows +4.0 up, only -1.2 down) while erring low risks clipping.
--
-- Headings are derived, never 0. The convention is fixed by the existing
-- Harset rows: heading = atan2(dx, dz), i.e. 0 = +Z and pi/2 = +X. Proof in
-- the seed itself -- lieutenants 235 (x -4.44, heading pi/2) and 236
-- (x +4.33, heading 3pi/2) face each other across the z=-231 threshold, and
-- plaza guards 225/234 (x -18.7, heading ~pi/2) face inward while 228/231
-- (x +18.6, heading ~3pi/2) do the same from the other side. Anat's
-- 3.11704898 (~pi) then means she faces -Z, down the stair at x[60,66]
-- z[62,70] that is the only way onto her dais: "face the way a visitor
-- arrives", which is the Castle lesson this packet must not repeat.
--
-- All rows are `is_stationary = true`. When these rows were written, world
-- 68 had no navmesh at all, so an NPC that tried to path would hit the
-- `no_path` branch and freeze (decision D-H06, same reasoning as the plaza
-- sentries). NA26 (2026-09-25) added data/spaces/harset_cmdcenter.nav; the
-- rows stay stationary because they are talk NPCs with nowhere to go. Every row is
-- non-hostile by template (faction 1 or 3, never 10) per D-H03/D-H04: 68 is
-- a shared council room and nothing here is ever a kill target.
-- `respawn_secs = 30` on every row for consistency with the 14 existing
-- Harset rows (D-H17); none of these can die today, so it is future-proofing
-- rather than live behaviour.
--
-- Rooms referenced below, all from `obj_slab` on the chunk OBJ:
--   entry hall   x[-13.1, 10.6]  z[-37.6,  15]  floor  0.32  (arrival + 2079)
--   cross hall   x[  -90,   55]  z[   17,  32]  floor  0.32
--   north hall   x[  -32,   30]  z[   32,  92]  terraced 0.3 -> 1.90 platform
--   lab wing     x[ 27.5,   69]  z[  -31,  11]  floor  0.32
--   ops room     x[  -56,  -28]  z[  -30,  12]  floor -0.64, centre dais 0.00
--   Anat's dais  x[ 56.5, 69.5]  z[ 69.5,  83]  floor  1.70
--

-- Ba'al at the head of the north hall. MAP-GEOMETRY/INFERRED, MEDIUM: the
-- arrival point (0, 0.355, -20), the entry hall, the cross hall and the
-- terraced north hall all share the x~0 axis, so the processional route of
-- the building ends on the 1.90 platform at z[76,92] -- the one place a
-- Goa'uld lord holds court. The competing reading is "beside Anat on her
-- dais"; if the playtest prefers it, use (65.0, 1.75, 77.17) with the same
-- heading and nothing else changes.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (340, 2.0, 1.95, 88.0, 3.14159274, 68, 42, 'CmdCenter_Baal', NULL, true, 30);

-- Anat's Royal Guard, on her dais at her right hand, facing the stair she
-- faces. MAP-GEOMETRY + AUTHORED-adjacency, MEDIUM-HIGH: "near Anat" is the
-- only spec text (harset-tags.md) and spawn 222 pins where that is. 3.5 m
-- from her, clear of the 3.8-high dais columns at x 59 and x 67, z 80.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (341, 58.5, 1.75, 77.0, 3.14159274, 68, 209, 'CmdCenter_RoyalGuard', NULL, true, 30);

-- Anat's symbiote tank (1353, 741), on her dais at her left hand, 4 m from
-- her and reachable from the stair. MAP-GEOMETRY + SPEC-DESCRIPTIVE, MEDIUM:
-- the template is literally named "Anat's Symbiote Tank", so the dais is
-- where it belongs; the exact metre is not evidenced. Deliberately NOT
-- placed on one of the six map `GA-PuzzleStation00` actors -- template 245
-- draws that same mesh, and co-locating would z-fight the map's own copy.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (342, 66.0, 1.75, 77.0, 3.14159274, 68, 245, 'CmdCenter_SymbioteTank', NULL, true, 30);

-- Moh'katan in the entry hall, 13 m up the corridor from the arrival point
-- and facing it. MAP-GEOMETRY + INFERRED, MEDIUM: he offers 1324 "Present
-- Yourself", the Jaffa faction-entry mission, so he is the first NPC a new
-- arrival must find; the entry hall is the only room every arrival crosses.
-- Offset to x -5 so he does not stand in the corridor's centre line.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (343, -5.0, 0.37, -8.0, 2.74680114, 68, 54, 'CmdCenter_Mohkatan', NULL, true, 30);

-- Col Marsh, west side of the ops room's central briefing dais, facing it.
-- MAP-LANDMARK + MAP-GEOMETRY, MEDIUM: the room at x[-56,-28] z[-30,12] has
-- a sunken -0.64 floor, eight `GA-Monitor01` wall banks mounted on both side
-- walls (x -27.0/-27.2 and -57.3/-57.4 at z -3.7 and -14.9), a raised 0.00
-- central dais at x[-46,-38] z[-30,-4] with a 0.30 console ridge along its
-- south half, and a gated entrance (two `GA-Fence01` at x -45.3/-38.3, z 4,
-- with four TriggerVolumes on them). That is a war room, and Marsh is the
-- ranking Tau'ri officer on Harset. Which of the three officers stands
-- where inside it is not evidenced.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (344, -49.5, -0.59, -14.0, 1.57079637, 68, 10, 'CmdCenter_Marsh', NULL, true, 30);

-- Capt Copplemann, east side of the same dais, facing it -- Marsh's mirror.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (345, -35.5, -0.59, -14.0, 4.71238899, 68, 48, 'CmdCenter_Copplemann', NULL, true, 30);

-- Blackstock inside the ops room's gated entrance, facing the dais.
-- INFERRED, LOW: the spec says "office" and no room in the map is an office
-- -- there is no small enclosed space with a desk asset anywhere in the
-- decoded geometry. Placed with the other two Tau'ri officers because he is
-- 1374's report target and the ops room is the only Tau'ri-coded room; the
-- "office" claim is recorded as unresolved, not silently satisfied. Also
-- note H14 may instead want `Harset_Blackstock` (same template 214) in world
-- 57 -- one of the two must be dropped, and the coordinator picks.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (346, -50.0, -0.59, 6.0, 2.76109171, 68, 214, 'CmdCenter_Blackstock', NULL, true, 30);

-- Nerus in the lab, 2.4 m in front of the console row and facing the wing's
-- west doorway (the way a visitor enters). MAP-LANDMARK + MAP-GEOMETRY,
-- MEDIUM-HIGH on the room, MEDIUM on the metre: the east wing holds the
-- map's only laboratory signature -- four `GA-PuzzleStation00` consoles in a
-- row at (32.12 / 33.95 / 35.68 / 37.43, 0.32, -27.88), three
-- `GA-WaterTower00` tanks at (48.48, -25.36), (63.36, -14.60) and
-- (63.36, -0.40), and 26 `GA-Viewscreens00` in banks along its walls -- and
-- the packet says "Nerus 53 (lab)". This is the same room the H15 point set
-- `Harset_CmdCenter.Lab` (2120) covers, so a 1241 Lab scan and Nerus agree
-- by construction.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (347, 34.8, 0.37, -25.5, 0.18962985, 68, 53, 'CmdCenter_Nerus', NULL, true, 30);

-- Opheltes at the foot of the north hall's terraced ramp, facing back down
-- toward the cross hall. INFERRED, LOW: nothing in any chain, mission row or
-- spec line says where Opheltes stands -- the tag registry lists him with no
-- note. Placed on the first terrace of the processional route so he is
-- findable at all rather than left unseeded, since the row is cheap and a
-- wrong-but-reachable NPC is correctable in one edit; a wrong-but-sealed one
-- is the Romney mistake. Clear of the z[32,36] pillars at x -18/-22.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (348, -10.0, 0.45, 36.0, 3.14159274, 68, 215, 'CmdCenter_Opheltes', NULL, true, 30);

-- Athena on the north hall's 1.90 platform, off the centre line, facing the
-- ramp. INFERRED, LOW on the metre. Not in the H12 scope list but required
-- by packet H32 (mission 1363 step 4047 talks to five shared-hub NPCs and
-- "Athena 44 needs a spawn (H12)"), and `CmdCenter_Athena` is already in the
-- tag registry, so the row is added here rather than leaving H32 blocked on
-- a second placement pass. Flag it to the coordinator if 1363 wants her
-- elsewhere.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (349, -18.0, 1.95, 84.0, 2.49809170, 68, 44, 'CmdCenter_Athena', NULL, true, 30);

-- NOT SEEDED HERE, on purpose (see the `## No idea` section of the cluster
-- file): the sarcophagus and the lab consoles named in the H12 scope. Both
-- lack an `entity_templates` row (H11 seeded 240-248 and neither is among
-- them), the audit records them as "asset strings only, no actor", and the
-- map already draws four consoles in the lab, so an invented prop template
-- would double a mesh that is already on screen. Nothing in any written
-- chain interacts with either.

-- PLACEMENT PASS B (packet H14, world 57 Harset hub exterior).
-- Ledger: docs/analysis/harset-rebuild/placements/B-world57-population-and-regions.md
-- Method: docs/analysis/harset-rebuild/placements/METHOD.md
--
-- Every coordinate below is a GUESS with a recorded evidence class and
-- confidence, not a pin. The ledger row (id PL-B-nn) carries the evidence,
-- the checks run, how to verify it in-client and how to correct it. Correct
-- these rows; do not re-derive them.
--
-- ONE FACT THAT SHAPES THE WHOLE BLOCK. `data/spaces/harset.nav` does not
-- cover the hub's upper quarters at their real floor height. A ring probe
-- around every named Jaffa Zone landmark (the tent rows, the barracks, the
-- high-wall arch, both fountains, the military tent, `FirstBug` itself)
-- found NO on-mesh point within 12 m at the floor y the geometry actually
-- has (-41.3, from `obj_slab`); the nearest mesh polygons sit 7-11 m above
-- or below it. The two AUTHORED rows in that quarter -- Petbe (spawn 223)
-- and `FirstBug` (spawn 224) -- are themselves off-mesh for the same
-- reason, so "off-mesh" here is a statement about the navmesh, not about
-- the placement. World 57 is `navmesh_mode = 'advisory'` (H53), so an
-- off-mesh spawn is not rubber-banded; it does mean NPC pathing there is
-- dead, which is why every row below was `is_stationary = true`.
-- NA29 (owner decision 2026-09-25): on the NA26 harset.nav, 303, 304, 306,
-- 307 and 313 are on-mesh with a clear agent-radius disc (13/13 samples at
-- r = 0.6) and path to points 3 m away and to the gate, so they are now
-- `is_stationary = false`. 308 stays stationary: it sits 3.44 m ABOVE the
-- rebuilt surface and passes `is_point_valid` only on the 4.0 jump
-- tolerance -- see its own comment.
-- Consequence: rows on the stargate plaza are placed on-mesh on the hub
-- component (187); rows in the Jaffa Zone, at the shield towers and on the
-- palace terrace are placed on the TRUE GEOMETRY FLOOR from `obj_slab` and
-- recorded as off-mesh. See GH1.
--
-- SECOND OPINION: the REBUILT mesh (Castle-nav session, humanoid agent,
-- 374 components instead of 1,939) covers this ground and is used here only
-- to answer "could a player walk to this spot", never to validate a row --
-- the tests load the shipped `data/spaces/harset.nav`, which is unchanged.
-- On the rebuilt mesh 14 of these 15 rows are on-mesh and all 14 are on ONE
-- component (11) together with the gate, the plaza exit, all four reachable
-- ring pads, Petbe (223) and `FirstBug` (224). Two rows were moved after
-- that check rather than left where the first pass put them:
--   * `SecondBug` (306) z 117.5 -> 118.5: it sat 1.40 m outside the
--     containment gate at the mesh edge.
--   * `Harset_ShieldTower2` (309) moved off the tower's -31.1 pad up to the
--     -28.25 terrace. The rebuilt mesh puts that pad on component 280 -- an
--     ISLAND, not connected to the plaza -- which is the Castle "Romney in
--     a sealed wing" failure exactly. The terrace beside it is component 11
--     and is the floor `obj_slab` gives 272 m^2 at y[-28.5, -28.0].
-- The remaining outlier is `Harset_ShieldTower1` (308), whose hillside Y is
-- already flagged LOW.
--
-- `heading` is atan2(dx, dz) radians, 0 = +Z (cell/service/npc_ai/fight.rs
-- line 633). Every value below is derived from an approach direction or
-- from the landmark the entity faces -- never left at 0, which is the
-- Castle lesson (reconstructed rows all faced walls).
--

-- PL-B-01 / PL-B-02: Hansen and Jacobs. Spec observation "left of the gate,
-- walking outward". Left of the gate is -X (arriving through the gate at
-- z=38 the player walks outward toward -Z, past the two `GA-GuardPost00`
-- prefabs at z=3.5, and left of that heading is -X). Placed just outside
-- the authored plaza guard line (spawns 225/234 at x=-18.6) at the same
-- floor y those rows use, so they read as a pair standing off the walkway.
-- They face the gate (the way a visitor arrives) rather than outward: the
-- 2009 walk cannot be reproduced until GH1 gives world 57 patrol paths.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (300, -24.0, -68.9227982, 14.0, 0.7836, 57, 212, 'Harset_Hansen', NULL, true, 30);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (301, -26.5, -68.9227982, 18.5, 0.935, 57, 213, 'Harset_Jacobs', NULL, true, 30);

-- PL-B-03: Lo'rak in the bazaar. Two merchant clusters exist in world 57:
-- the lower-level one at y=-60 (x 100-126, z 51-94) and the merchant street
-- that runs south out of the stargate plaza at y=-69.2 (`GA-MerchantTent00`
-- through `03`, x 19-46, z -13 to -105). Lo'rak is placed in the second,
-- because it is the one on the hub navmesh component (187) and therefore
-- the one a player reaches on foot from the gate. Faces back up the street
-- toward the plaza exit at (0, 4) -- the direction a customer arrives from.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (302, 22.0, -68.9, -30.0, 5.709, 57, 201, 'Harset_Lorak', NULL, true, 30);

-- PL-B-04 / PL-B-05: the two 1326 Lan'toc Jaffa (chains 6335 and 6336 in
-- harset_jaffa_chains.sql expect exactly these tags). Two individuals of
-- template 204 because the accept/reject outcome belongs to the NPC and the
-- engine has no way to pick between two dialogs on one tag (H22).
-- Placed in the Jaffa Zone's west tent row, between the `JF-Tent03` row at
-- x=-154.5 and `GA-Barracks01` at (-198.1, 84.4), 5 m apart so they read as
-- two men standing in the camp street rather than one entity. Both face the
-- `HarsetRingLeft` pad at (-194.5, -40.2, 81.3), which is how a player
-- arrives in this quarter.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (303, -160.0, -41.28, 84.0, 4.6335, 57, 204, 'Harset_FormerRaJaffa', NULL, false, 30);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (304, -160.0, -41.28, 89.0, 4.4921, 57, 204, 'Harset_FormerRaJaffa2', NULL, false, 30);

-- PL-B-06: the Suspicious Jaffa (1371 / 1322 arrest target). The one
-- Jaffa Zone placement in this block that IS on-mesh: the shipped mesh has
-- a rectangular fragment (component 853, x -163 to -158, z -30 to -21) that
-- coincides with a tent floor at y=-42.1, and `obj_slab` confirms the real
-- floor there too (100 m^2 at y[-42, -41]). A man lurking inside a tent in
-- the south camp is also what the name suggests. Faces the south camp's
-- fountain (`TOL-FluidPlaneCircle_Flat00` at -176.6, -41.0, -5.0), i.e.
-- diagonally out of the tent toward the camp's open ground.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (305, -159.0, -41.28, -26.0, 5.5862, 57, 205, 'Harset_SuspiciousJaffa', NULL, true, 30);

-- PL-B-07 / PL-B-08: `SecondBug` and `ThirdBug`, the other two 742 baskets.
-- The AREA is authored, not guessed: step 2504 is literally "Hide the
-- listening devices in the Jaffa area in Harset", and the existing
-- `FirstBug` (spawn 224) sits in the north Jaffa camp at (-176.7, -41.25,
-- 125.3). Both new baskets go in the same camp so the player does not cross
-- the map three times: one beside `JF-Tent01`/`JF-Tent03` at x=-185, one
-- beside the `JF-Tent03` row at x=-147. `obj_slab` confirms the floor at
-- y[-42, -41] in both columns. Each faces the tent it belongs to.
-- `respawn_secs` is set for consistency with D-H17; a prop never dies, so
-- it never fires.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (306, -186.0, -41.28, 118.5, 2.8993, 57, 164, 'SecondBug', NULL, false, 30);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (307, -147.0, -41.28, 104.5, 3.6932, 57, 164, 'ThirdBug', NULL, false, 30);

-- PL-B-09 / PL-B-10 / PL-B-11: the three shield towers (1240 "examine 3
-- Shield Towers"). Strong landmark evidence: the map contains exactly three
-- `GA-Tow*` instances and the mission wants exactly three towers --
-- `GA-TowTall01` (-226.0, -41.4, 37.7), `GA-TowMed00` (-166.1, -31.1,
-- 234.8), `GA-TowShort01` (0.0, -30.7, 288.8). Template 243 is a console
-- mesh (`GA-PuzzleStation00`), not the tower itself, so each row is the
-- examinable console set 3-4 m off its tower's pivot and facing it. Y is
-- the tower prefab's own origin height in each case, which `obj_slab`
-- confirms as a real surface; tower 1 is the weakest of the three because
-- its column is a hillside with no flat level at all (0.0 m^2 flat<=5deg).
-- Tower 2's console is the exception: it stands on the -28.25 terrace rather
-- than on the tower's own -31.1 pad, because the rebuilt mesh says that pad
-- is an unreachable island. Its heading still faces the tower pivot.
-- Tower 1's console (308) is the one Harset row NA29 kept `is_stationary`:
-- on the NA26 mesh its y -41.36 is 3.44 m above the nearest walkable
-- surface, accepted only by the 4.0 jump tolerance, probably on a raised
-- platform the extractor does not decode. A mobile NPC here would be
-- grounded 3.4 m down the first time it paths. Re-pin Y from a `.location`
-- reading at the tower base before making it mobile.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (308, -223.0, -41.36, 37.72, 4.7124, 57, 243, 'Harset_ShieldTower1', NULL, true, 30);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (309, -168.0, -28.25, 233.5, 1.2094, 57, 243, 'Harset_ShieldTower2', NULL, true, 30);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (310, -3.0, -30.72, 285.5, 0.7378, 57, 243, 'Harset_ShieldTower3', NULL, true, 30);

-- PL-B-12: Shield Controls (1374 objective 4087). No landmark names it, so
-- this is reasoned from neighbouring evidence and is the lowest-confidence
-- row in the block. `GA-Props:GA-Viewscreens00` is the map's ONLY Goa'uld
-- control-panel prop -- one instance, at (-88.3, -28.9, 213.9) -- and the
-- shield towers are Goa'uld (`GA-`) tech, so the Goa'uld screen bank is the
-- best candidate for the Goa'uld shield console. `obj_slab` finds a real
-- constructed floor there (128 m^2 at y[-31.0, -30.5], 502 tris), which is
-- the Y used; the prop stands 1.7 m west of the screens and faces them.
-- The competing reading is that the controls are inside the Command Center
-- (world 68) -- if the in-client pass finds nothing here, that is where to
-- look next, and this row should be deleted rather than moved.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (311, -90.0, -30.7, 213.9, 1.5557, 57, 248, 'Harset_ShieldControls', NULL, true, 30);

-- PL-B-13 / PL-B-14: the Bank (1374 objective 4088, 1352) and its banker.
-- `GA-Props:GA-Bank00` has five instances and three of them sit on top of a
-- `CA-Arch:CA-Courtyard_Str00`, which is why the name alone is weak
-- evidence. The tie-break is geometry: of the five, only the Jaffa-Zone
-- courtyard pair at (-187.9 / -184.5, -41.4, 162.3) is ON the navmesh
-- (component 1441, dy -0.13 m), and `obj_slab` gives it a 180 m^2 floor at
-- y[-42, -41]. A walkable courtyard is what a bank needs; the other four
-- instances are 5-68 m off any mesh. Storage Lo'taur (template 219, the
-- banker per the tag registry and audit defect 15) stands 2.5 m off the
-- anchor, facing the courtyard centre.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (312, -184.5, -41.28, 162.27, 4.7492, 57, 248, 'Harset_BankAnchor', NULL, true, 30);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (314, -186.0, -41.28, 160.0, 0.5814, 57, 219, 'Harset_StorageLotaur', NULL, true, 30);

-- PL-B-15: Petbe's quarters exterior search object (1244 step 3619, 1243
-- objective anchor). Two candidate sites, neither decisive:
--   (a) the terrace at (-165, -28.2, 233) carrying the map's only two
--       `HP-Props:HP-Brazier00` instances -- a unique art family appears
--       exactly once in a map when it belongs to one named place -- reached
--       by the `HarsetRingLeftTop` ring pad 7 m away at y=-27.0, with a
--       272 m^2 floor at y[-28.5, -28.0] from `obj_slab`;
--   (b) beside Petbe's own authored spawn 223 at (-165.5, -41.3, 99.4).
-- (a) is seeded: a ring pad implies a destination that matters, and where
-- a Goa'uld stands on duty is not where he sleeps. If the in-client pass
-- finds no building on that terrace, move this row to (b).
-- Note the shield-tower-2 console (spawn 309) stands on the same terrace;
-- a tower in the palace forecourt is coherent, and the two regions
-- deliberately overlap.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (313, -160.5, -28.25, 232.6, 5.0039, 57, 244, 'Harset_PetbeQuarters', NULL, false, 30);

-- Mission 1664 (FZ-19). 360: Sgt. Kaerlia by the Stargate (nav-probed, HA-01b2; fallback (8, -68.95, 36)).
-- 380: the Command Center door control. PLACEHOLDER position 3.4 m north of point set 2078
--      (z -243.52..-238.41); the lab pins the real panel (D-PU6, BlockedEvidence).
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (360, -5.0, -68.95, 30.0, 0.0, 57, 260, 'Harset_Kaerlia', NULL, true, 30);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary, respawn_secs) VALUES (380, 0.0, -67.6, -235.0, 0.0, 57, 261, 'Harset_CmdDoor', NULL, true, 30);

--
-- NEW CONTENT (debug hub): spawns 400-404, the debug hub in the
-- Castle_CellBlock stasis room (world 12), templates 300-304. Full write-up:
-- docs/content/debug-hub.md. The ids start at 400 because the Harset rebuild
-- reserves 300-399.
--
-- ALWAYS SEEDED, BY OWNER DECISION. These are plain rows that every player
-- sees, in the room every new character wakes up in. `spawnlist` has no
-- dev/enabled column, and the owner chose visible-to-all over gating. Contrast
-- Harset packet H13 (header of this file), which deleted spawns 1 and 42
-- (templates 23 and 25) from the Harset gate plaza because they stood in the
-- player's face on arrival. These stand along the room's A-B wall instead.
--
-- Placement. The room is point set 2032 `Castle_Cellblock.Region1`, corners
-- A(-347.17, -230.14) B(-327.67, -240.70) C(-318.89, -224.51) D(-338.39,
-- -213.94) in XZ, D being the raised exit threshold. The five sit on a line
-- 3 units in from the A-B wall, 3 units apart, at the respawner's floor height
-- (respawner 8 'Stasis Chamber' is at y = 73.472). The slot closest to the
-- respawner is left empty, so the nearest NPC is 5.5 units from where a new
-- character appears. Headings face the room centre (-333.03, -227.32),
-- yaw = atan2(dx, dz). There is no navmesh or occluder data for this room:
-- the placement still needs an in-client check.
--
-- None of them respawns or carries an aggression override (the crate is an
-- unkillable container). Every spawn in this room is is_stationary: service
-- NPCs never walk, and the navmesh covers this room only in patches, so a
-- mobile spawn here can fail find_path's start box and posted a spawn_off_mesh WARN on every instance
-- of this per-login world (2026-09-29). The crate's tag is unique so no
-- entity_dead_tag chain or kill objective can match.
--
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (400, -343.9, 73.472, -228.49, 1.4638, 12, 300, 'DebugHub_Vendor', NULL, true);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (401, -341.26, 73.472, -229.92, 1.2651, 12, 301, 'DebugHub_Trainer', NULL, true);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (402, -338.63, 73.472, -231.35, 0.9473, 12, 302, 'DebugHub_DialogNpc', NULL, true);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (403, -333.35, 73.472, -234.21, 0.0464, 12, 303, 'DebugHub_LivewireTerminal', NULL, true);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (404, -330.72, 73.472, -235.64, -0.271, 12, 304, 'DebugHub_LootCrate', NULL, true);

-- The Prison Boot Control is at the stasis-room centre, about 1.4 u from the
-- player's spawn (respawner 8); it is cellblock-boot-lock D-BL1; it must stay
-- `is_stationary`.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (284, -333.03, 73.472, -227.32, 0.0, 12, 1250, 'Cellblock_PrisonBootControl', NULL, true);

-- Pets campaign, PT-07: spawn 450, the debug hub's pet trainer (template 360,
-- docs/content/debug-hub.md). Pets own spawns 450-469. It takes the next slot
-- on the hub line after the crate: 3 units in from the A-B wall, 3 units past
-- spawn 404, about 2.1 units in from the B-C wall and 10.9 from the respawner.
-- Heading faces the room centre, yaw = atan2(dx, dz). It cannot die, so no
-- respawn_secs or aggression override; stationary like every hub spawn.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (450, -328.08, 73.472, -237.07, -0.4698, 12, 360, 'DebugHub_PetTrainer', NULL, true);

-- Bank and Vault campaign, BV-04: spawn 470, the debug hub's Banker (template
-- 370, docs/content/debug-hub.md). The bank campaign owns spawns 470-489. The
-- A-B line is full up to the B corner and the crafting corner (CraftHub_*,
-- 410-414) takes the A-D side, so the Banker stands at the middle of the B-C
-- wall, 3 units in: 8.9 units from the respawner, at least 6.3 from every
-- other hub NPC, 9.2 from the C-D exit wall. Heading faces the room centre,
-- yaw = atan2(dx, dz). It cannot die, so no respawn_secs or aggression override; stationary like every hub spawn.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (470, -325.92, 73.472, -231.18, -1.0739, 12, 370, 'DebugHub_Banker', NULL, true);

-- BV-10a: spawns 471 and 472, the debug hub's Team and Command Bankers
-- (templates 371 and 372, docs/content/debug-hub.md). The B-C wall line
-- (3 units in) is full from B to the mail clerk (450, 430, 470, 490) and has
-- one slot left past 490, 2.4 units from the C-D wall; the A-B line is full,
-- crafting takes the D-A wall. So the org Bankers stand in a second row, 6
-- units in from the B-C wall, each in the gap between two wall NPCs so that
-- none hides another from the room centre: 471 between the Banker and the
-- mail clerk (11.1 along from B), 472 past the mail clerk (14.9 along). In
-- XZ: 471 is 3.55 from 470 and from 490, 3.8 from 472, 5.0 from 431 and 6.6
-- from the respawner; 472 is 3.55 from 490, 6.4 from 470, 3.5 from the C-D
-- wall and 9.0 from the respawner. Headings face the room centre (-333.03,
-- -227.32), yaw = atan2(dx, dz). They cannot die, so no respawn_secs
-- or aggression override; stationary like every hub spawn.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (471, -327.65, 73.472, -228.09, -1.4294, 12, 371, 'DebugHub_TeamBanker', NULL, true);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (472, -325.84, 73.472, -224.74, -1.9148, 12, 372, 'DebugHub_CommandBanker', NULL, true);

-- Social-systems campaign, SS-U3: spawn 490, the debug hub's Gate Mail Clerk
-- (template 390, docs/content/debug-hub.md). Social owns spawns 490-499;
-- 491-499 stay reserved. The A-B line is full (its only open slot, next to the
-- respawner, stays empty on purpose), the crafting corner takes the D-A wall and
-- the Banker (470) the middle of the B-C wall. So the clerk stands on the B-C
-- wall past the Banker, towards C: 3 units in from it and 13 units along it
-- from B, which is 3.8 from the Banker, 5.4 from the C-D exit wall and 10.1
-- from the respawner. Heading faces the room centre, yaw = atan2(dx, dz). He
-- cannot die, so no respawn_secs or aggression override; stationary like every hub spawn.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (490, -324.11, 73.472, -227.84, -1.5123, 12, 390, 'DebugHub_MailClerk', NULL, true);

-- Organizations campaign, ORG-05: spawns 430 and 431, the debug hub's Team and
-- Command registrars (templates 330 and 331, docs/content/debug-hub.md).
-- Organizations own spawns 430-449; 432-449 stay reserved. The A-B line is full,
-- the crafting corner takes the D-A wall, and the Banker (470) and the mail
-- clerk (490) the B-C wall from its middle towards C. So the registrars stand
-- as a pair between the pet trainer (450) and the Banker: the Team registrar on
-- the B-C wall, 3 units in from it and 6.1 along it from B, and the Command
-- registrar 3 units further into the room, level with it. That is 3.0 apart,
-- at least 3.1 from every other NPC (the Banker, the pet trainer and
-- the crate) and 6.1 from the
-- respawner. Heading faces the room centre, yaw = atan2(dx, dz). They cannot
-- die, so no respawn_secs or aggression override; stationary like every hub spawn.
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (430, -327.40, 73.472, -233.91, -0.7086, 12, 330, 'DebugHub_TeamRegistrar', NULL, true);
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (431, -330.04, 73.472, -232.48, -0.5276, 12, 331, 'DebugHub_CommandRegistrar', NULL, true);

--
-- NEW CONTENT (debug hub, crafting): spawns 410-414, the crafting stations
-- (templates 310-313) and the crafting supplies vendor (314) in the stasis
-- room. The crafting campaign owns spawns 410-429. Always seeded, like
-- 400-404 (same owner decision, docs/content/debug-hub.md).
--
-- Placement. The A-B wall holds 400-404 and the pet trainer, so these stand
-- along the D-A wall, D(-338.39, -213.94) to A(-347.17, -230.14): 3 units in
-- from it, at 6.0, 8.6, 11.2, 13.8 and 16.4 units from A (2.6 apart, the
-- vendor nearest A), at the respawner's floor height (y 73.472). The nearest
-- is 7.4 units from the respawner and 3.1 from the hub vendor (400). Headings
-- face the room centre (-333.03, -227.32), yaw = atan2(dx, dz). The station
-- reach is 5 units, so a player standing between two stations reaches both.
-- As for 400-404, there is no navmesh or occluder data for this room: the
-- placement still needs an in-client check.
--
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (414, -341.67, 73.472, -226.29, 1.6889, 12, 314, 'CraftHub_Supplies', NULL, true);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (410, -340.43, 73.472, -224.01, 1.9913, 12, 310, 'CraftHub_Station_BioMedical', NULL, true);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (411, -339.2, 73.472, -221.72, 2.3079, 12, 311, 'CraftHub_Station_Electronics', NULL, true);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (412, -337.96, 73.472, -219.44, 2.583, 12, 312, 'CraftHub_Station_PowerSystems', NULL, true);

INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (413, -336.72, 73.472, -217.15, 2.7937, 12, 313, 'CraftHub_Station_Materials', NULL, true);

--
-- Black Market campaign, BM-07: spawn 405, the debug hub's Black Market
-- auctioneer (template 305). The campaign owns spawns 405-409; 406-409 stay
-- reserved. Tag `BlackMarket_Auctioneer`, not `DebugHub_*`: the hub's staged
-- dispatch test counts that prefix.
--
-- Placement. The A-B, B-C and D-A walls are full (the hub line, the Bankers
-- and mail clerk, the crafting corner), so he stands on the C-D exit wall:
-- 2.8 units in from it and 12.8 along it from corner D, beside
-- the doorway rather than in it. That is 3.45 from the Command Banker (472),
-- 5.6 from the Team Banker (471), 6.9 from the mail clerk (490) and 8.0 from
-- the respawner, at the respawner's floor height (y 73.472). The heading faces
-- the room centre (-333.03, -227.32), yaw = atan2(dx, dz). As for the other
-- hub spawns there is no navmesh or occluder data for this room: the
-- placement still needs an in-client check.
--
-- No in-world auctioneer is seeded. The cooked client carries no NPC
-- placements (spawns were server data) and the reconstructed spawn list has
-- no auctioneer anywhere; the Black Market's own trader, Machra, belongs to
-- Tollana (world 19), which has no spawns here.
--
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, is_stationary) VALUES (405, -328.48, 73.472, -222.52, -2.3829, 12, 305, 'BlackMarket_Auctioneer', NULL, true);

-- Debug Area DHD (world 1300, packet DA-07). The DHD beside the map's own
-- gate prop, at the same spot as the world-73 DHD on the same client map
-- (spawn 154). Template 1 carries INT_DHD, so right-clicking it opens the
-- dialling UI; a GM who does gets every gate this server can enter
-- (stargates.debug_dial_hub, gate 29). Id 13800 is DA-07's, above the
-- DA-02..04 spawn blocks (13000-13799).
INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (13800, 245.442993, 8.93599987, -983.388977, 0, 1300, 1, 'DebugArea_DHD', NULL);

--
-- TOC entry 3335 (class 0 OID 0)
-- Dependencies: 256
-- Name: spawnlist_spawn_id_seq; Type: SEQUENCE SET; Schema: resources; Owner: -
--


-- Past every seeded row and every reserved campaign spawn block (debug hub
-- 400-404, black market 405-409, crafting 410-429, organizations 430-449, pets 450-469, bank
-- 470-489, social 490-499, the Debug Area 13000-13799 for DA-02..DA-04), so
-- a row inserted without a spawn_id (the `.savespawn` seed SQL) never takes a
-- used or reserved id. Raise the floor when a new block is reserved above
-- 13799; live_db_spawnlist_sequence.rs
-- and live_db_seed_sequences.rs guard it. `last_value` keeps a reload from
-- ever lowering it. Same form as the crafting CR-11 footers.
SELECT pg_catalog.setval('spawnlist_spawn_id_seq', GREATEST((SELECT MAX(spawn_id) FROM spawnlist), (SELECT last_value FROM spawnlist_spawn_id_seq), 13799), true);

