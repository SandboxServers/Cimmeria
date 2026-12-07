--
-- Encounter ownership settings seed (NM-O03b). Table: resources/Entities/Tables/encounter_ownership_settings.sql.
--
-- OWNER DECISION D-NM63 item 9 (30 s, 2026-12-06); range 150 m = PLAYER_AOI_RADIUS (D-NM66, PROPOSAL); loot reservation 30 s (loot_reservation_secs, D-NM78); tunable
--
-- Data for Name: encounter_ownership_settings; Type: TABLE DATA; Schema: resources; Owner: -
--

INSERT INTO resources.encounter_ownership_settings (id, expiry_secs, range_m, loot_reservation_secs) VALUES (1, 30, 150, 30);
