--
-- Encounter ownership exceptions: a template whose kills do not follow the
-- default ownership rule (NM-O03b; D-NM37). `mode` is `shared` (every in-range
-- contributor joins the members) or `scripted` (logged as unsupported at load,
-- still inserted). `evidence` cites the source for the row. The loader is
-- crates/cell-catalog/src/cell/spawner/encounter_ownership.rs.
--
-- Name: encounter_ownership_exception; Type: TABLE; Schema: resources; Owner: -
--

CREATE TABLE resources.encounter_ownership_exception (
    template_id integer PRIMARY KEY REFERENCES resources.entity_templates (template_id),
    mode        text NOT NULL CHECK (mode IN ('shared', 'scripted')),
    evidence    text NOT NULL
);
