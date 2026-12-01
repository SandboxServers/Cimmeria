--
-- NPC projectile travel (D-NM6, NM-A16): how long an NPC projectile takes from
-- launch to impact, per ability and caster weapon component (the body component whose Kismet slot data draws the projectile).
-- An NPC whose components carry no row for the ability keeps immediate damage. The weapon is part of the key because
-- ability 584 is shared by the Jaffa staff (tracer) and the Ashrak Electricity ribbon (beam, delay UNRESOLVED).
-- Exactly one of speed_m_per_s (delay = distance / speed) or fixed_ms (a fixed delay) is set. `source` names the
-- packet and evidence class of the value. The loader is
-- crates/cell-catalog/src/cell/spawner/npc_projectile_travel.rs.
--
-- Name: npc_projectile_travel; Type: TABLE; Schema: resources; Owner: -
--

CREATE TABLE npc_projectile_travel (
    ability_id integer NOT NULL,
    weapon_component character varying(1000) NOT NULL,
    speed_m_per_s real,
    fixed_ms integer,
    source text NOT NULL,
    CONSTRAINT npc_projectile_travel_one_of CHECK (((speed_m_per_s IS NULL) <> (fixed_ms IS NULL)))
);