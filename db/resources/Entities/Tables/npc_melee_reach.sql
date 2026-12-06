--
-- NPC melee reach: the creature-specific melee reach of a template (NX-32c, D-NY13;
-- docs/analysis/npc-combat-v1-2/). One row binds a template to the distance, in
-- metres from the NPC's centre, that its melee swings reach. A template with no
-- row keeps NPC_MELEE_RANGE (3.0 m). The loader is
-- crates/cell-catalog/src/cell/spawner/npc_melee_reach.rs, and the lookup is
-- crates/cell-combat/src/cell/service/npc_ai/melee_reach.rs.
--
-- body_radius_m (NM-B04, contract C8): the body's collision radius in metres
-- (registry/body-dimensions.md column 2). The effective melee reach is
-- reach_m + body_radius_m, never below 1.0 m (COMBINED_RADII). A chasing NPC
-- stops at body_radius_m + 0.25 m (the player's radius), never below 1.0 m
-- and never beyond its effective reach. A template with no row keeps 3.0 m.
--
-- Name: npc_melee_reach; Type: TABLE; Schema: resources; Owner: -
--

CREATE TABLE npc_melee_reach (
    template_id integer NOT NULL,
    reach_m real NOT NULL,
    body_radius_m real NOT NULL DEFAULT 0
);
