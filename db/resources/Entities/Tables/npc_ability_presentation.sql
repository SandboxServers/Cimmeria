--
-- NPC ability presentation: which event set an NPC's ability sequence uses
-- (NPC combat V1.2, D-NY4; docs/analysis/npc-combat-v1-2/). One row binds a
-- creature-specific event set to a shared ability for one template. The
-- sequence send uses `event_set_id` instead of the ability's own set when
-- the caster's template matches; no other caster is affected.
--
-- Added by NPC combat V1.2 (NY-24a). The table is empty until NY-31 adds the
-- first row. The loader is
-- crates/cell-catalog/src/cell/spawner/ability_presentation.rs, and the
-- override is logged as the C6 `presentation_override` row (NY-24b).
--
-- Name: npc_ability_presentation; Type: TABLE; Schema: resources; Owner: -
--

CREATE TABLE npc_ability_presentation (
    template_id integer NOT NULL,
    ability_id integer NOT NULL,
    event_set_id integer NOT NULL
);
