--
-- Encounter ownership settings: the expiry and range of an NPC's encounter
-- ownership (NM-O03b; OWNER DECISION D-NM63 item 9, D-NM66 PROPOSAL; packet
-- docs/analysis/npc-combat-master/work-packets-o03.md § NM-O03b). One row
-- (id = 1) holds the expiry in seconds, the range in metres and the loot reservation
-- in seconds (D-NM76/D-NM78). A missing row makes the loader use 30 s, 150 m and 30 s, with a WARN.
-- The loader is
-- crates/cell-catalog/src/cell/spawner/encounter_ownership.rs.
--
-- Name: encounter_ownership_settings; Type: TABLE; Schema: resources; Owner: -
--

CREATE TABLE resources.encounter_ownership_settings (
    id          smallint PRIMARY KEY CHECK (id = 1),
    expiry_secs real NOT NULL CHECK (expiry_secs > 0),
    range_m     real NOT NULL CHECK (range_m > 0 AND range_m < 'Infinity'::real),
    loot_reservation_secs real NOT NULL DEFAULT 30 CHECK (loot_reservation_secs > 0)
);
