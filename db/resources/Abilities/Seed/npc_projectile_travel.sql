--
-- Data for Name: npc_projectile_travel; Type: TABLE DATA; Schema: resources; Owner: -
--
-- D-NM6 / NM-A16. Table: resources/Abilities/Tables/npc_projectile_travel.sql.
-- Only rows with client or legacy evidence (docs/analysis/npc-combat-master/re/staff-projectile.md section 6).
-- Ashrak ribbon (584/710 beam), Launch Grenade, mission grenades and thrown items are UNRESOLVED: no row.
-- 584 Staff Auto Attack: the client draws the staff tracer at KIS #3049 FloatValue 10000.0 UU/s
-- (ORIGINAL CLIENT VERIFIED, static). 10000 UU/s / 100 UU per metre (ABILITY_RANGE_UNITS_PER_METRE) = 100 m/s.
INSERT INTO npc_projectile_travel (ability_id, speed_m_per_s, fixed_ms, source) VALUES (584, 100, NULL, 'NM-C08 ORIGINAL CLIENT VERIFIED (re/staff-projectile.md section 6)');