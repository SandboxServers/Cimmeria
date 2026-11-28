//! NY-24b (D-NY4): an NPC's own presentation for a shared ability.
//!
//! `resources.npc_ability_presentation` (NY-24a) binds `(template_id,
//! ability_id)` to an event set, and startup loads it into
//! `SpaceManager::ability_presentation`. A creature whose template has a row
//! plays that set's sequence at the phase send, so a shared melee ability
//! (1433, 983 on set 300) shows the creature's own attack. A template with no
//! row keeps the ability's own set: nothing is borrowed from another creature
//! (D-NY2).

use super::super::super::space_manager::SpaceManager;

/// The event set an ability phase plays for `caster_id`.
///
/// A non-player caster whose template has a presentation row for `ability_id`
/// gets that row's event set, and emits the C6 `presentation_override` row.
/// Every other caster, and an unknown caster, keeps `default`.
pub(super) fn presentation_event_set(
    space_mgr: &SpaceManager,
    caster_id: u32,
    ability_id: i32,
    default: Option<i32>,
) -> Option<i32> {
    let Some(caster) = space_mgr.get_entity(caster_id) else {
        return default;
    };
    if caster.is_player {
        return default;
    }
    let Some(template_id) = caster.template_id else {
        return default;
    };
    let Some(&to_event_set_id) = space_mgr
        .ability_presentation
        .get(&(template_id, ability_id))
    else {
        return default;
    };
    tracing::debug!(
        target: "abilities.sequence",
        event = "presentation_override",
        template_id,
        template_name = cimmeria_cell_world::cell::effects::content_names::template_name(template_id),
        ability_id,
        ability_name = cimmeria_names::book().ability(ability_id),
        from_event_set_id = ?default, // nt:id-only the ability's default event set id, no name loaded
        to_event_set_id, // nt:id-only the template's event set id, no name loaded
        "onSequence: NPC template presentation replaces the ability's event set"
    );
    Some(to_event_set_id)
}
