--
-- NPC melee reach: the creature-specific melee reach of a template (NX-32c, D-NY13;
-- docs/analysis/npc-combat-v1-2/). One row binds a template to the distance, in
-- metres from the NPC's centre, that its melee swings reach. A template with no
-- row keeps NPC_MELEE_RANGE (3.0 m). The loader is
-- crates/cell-catalog/src/cell/spawner/npc_melee_reach.rs, and the lookup is
-- crates/cell-combat/src/cell/service/npc_ai/melee_reach.rs.
--
-- Name: npc_melee_reach; Type: TABLE; Schema: resources; Owner: -
--

CREATE TABLE npc_melee_reach (
    template_id integer NOT NULL PRIMARY KEY,
    reach_m real NOT NULL
);
