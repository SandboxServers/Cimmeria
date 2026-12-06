--
-- NPC aggro presentation: the one cue an NPC's witnesses see when it enters
-- combat (NPC combat X6, D-NM57; docs/analysis/npc-combat-master/). One row
-- binds a template to an existing cooked (event set, event) pair. The
-- runtime sends that pair's sequence once per combat entry, to self and
-- witnesses, through `onSequence`.
--
-- Added by NM-S03b. NM-S03c adds the rows, from registry/aggro-donors.md.
-- The loader is
-- crates/cell-catalog/src/cell/spawner/aggro_presentation.rs.
--
-- Name: npc_aggro_presentation; Type: TABLE; Schema: resources; Owner: -
--

CREATE TABLE npc_aggro_presentation (
    template_id integer NOT NULL,
    event_set_id integer NOT NULL,
    event_id integer NOT NULL
);
