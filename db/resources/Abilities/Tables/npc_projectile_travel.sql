--
-- NPC projectile travel (D-NM6, NM-A16): how long an NPC projectile takes from
-- launch to impact, per ability. One row per ability with evidence; an ability
-- without a row keeps immediate damage. Exactly one of speed_m_per_s (delay =
-- distance / speed) or fixed_ms (a fixed delay) is set. `source` names the
-- packet and evidence class of the value. The loader is
-- crates/cell-catalog/src/cell/spawner/npc_projectile_travel.rs.
--
-- Name: npc_projectile_travel; Type: TABLE; Schema: resources; Owner: -
--

CREATE TABLE npc_projectile_travel (
    ability_id integer NOT NULL,
    speed_m_per_s real,
    fixed_ms integer,
    source text NOT NULL,
    CONSTRAINT npc_projectile_travel_one_of CHECK (((speed_m_per_s IS NULL) <> (fixed_ms IS NULL)))
);