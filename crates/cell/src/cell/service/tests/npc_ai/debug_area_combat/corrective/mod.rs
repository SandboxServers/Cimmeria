//! The NY (NPC combat V1.2) corrective tests for the Z12 reference creatures and
//! the shared hit pipeline. Evidence and owners: `docs/analysis/npc-combat-v1-2/`
//! (`evidence-registry.md`, contract C3).
//!
//! One file per owning packet, so later packets never share a file: `hit_reaction`
//! (NY-11), `phase_sequences` (NY-21), `ranged_fx` (NY-22), `presentation_binding`
//! (NY-24), `names` (NY-25), `tactical_range` (NY-26), `scavdog` (NY-31),
//! `lieutenant` (NY-34), `ai_audit` (NY-35), `regression` (NY-41), `sync_cadence` (NY-53n),
//! `beacon_effect_lifecycle` (NM-A05), `peaceful_guard` (NM-D05: peaceful NPCs never attack),
//! `disengage_and_switch` (NM-B08), `loot_and_respawn` (NM-B08), `sync_by_attack_class` (NM-A02), `log_names_investigation` (NM-D02),
//! `regression_section15` (NM-G08: § 15 guards for player death and Release, several attackers and seeded cooldowns).
//! `observed_pass` and `drone_1396_cast` (NM-D05-F1: the hostile drone's cast ability and sequence).

mod ai_audit;
mod beacon_cleanup_rows;
mod beacon_effect_lifecycle;
mod bull_jaffa_sends;
mod disengage_and_switch;
mod drone_1396_cast;
mod hit_reaction;
mod jaffa_melee_casts;
mod lieutenant;
mod log_names_investigation;
mod loot_and_respawn;
mod names;
mod observed_pass;
mod peaceful_guard;
mod phase_sequences;
mod presentation_binding;
mod ranged_fx;
mod regression;
mod regression_section15;
mod scavdog;
mod sync_by_attack_class;
mod sync_cadence;
mod tactical_range;
mod turn_rows;

/// The NID Guard (template 24) pen in the Z12 reference range.
pub(super) const NID: (&str, i32) = ("DebugArea_Ref_NID", 24);
/// The Prisoner retrieval unit (template 4) pen.
pub(super) const PRU: (&str, i32) = ("DebugArea_Ref_PRU", 4);
/// The ScavDog (template 76) pen.
pub(super) const SCAVDOG: (&str, i32) = ("DebugArea_Ref_ScavDog", 76);
/// The Praxis Jaffa Guard (template 1380) pen.
pub(super) const JAFFA_GUARD: (&str, i32) = ("DebugArea_Ref_JaffaGuard", 1380);
/// The Praxis Jaffa Lieutenant (template 1381) pen.
pub(super) const JAFFA_LIEUTENANT: (&str, i32) = ("DebugArea_Ref_JaffaLieutenant", 1381);
/// The Z12 attack abilities: 559 SMG burst, 221 Energy Shock, 1433 Mob Strike,
/// 584 staff ranged, 710 Staff Melee AA.
pub(super) const Z12_ABILITIES: [i32; 5] = [559, 221, 1433, 584, 710];

/// Each Z12 tag names the template its pen spawns (NY-01). Revert proof: changing a
/// template in `spawnlist_debug_area_reference.sql` or a constant above fails it.
#[test]
fn corrective_constants_match_the_z12_rows() {
    let records = super::world_records();
    for (tag, template) in [NID, PRU, SCAVDOG, JAFFA_GUARD, JAFFA_LIEUTENANT] {
        assert_eq!(
            super::reference::ref_row(&records, tag).template_id,
            template,
            "{tag}"
        );
    }
}
