//! Content-derived `MetaData` bumps for the cooked-data categories.
//!
//! The client compares a category's `MetaData` against its own cached value
//! to decide whether to refresh anything at all. Each bump is hashed from
//! every field that changes what the client would see, so two server starts
//! on identical override content produce the same value (no re-invalidation
//! churn). The masked hash can collide; edits usually trigger a refetch.
//!
//! Two invariants are shared by all of them:
//!
//! * `& 0xFFFF` keeps the bump small enough to stay well inside `u32` on top
//!   of the QA-build MetaData values.
//! * `| 0x1` guarantees it is non-zero. A zero bump would leave `MetaData`
//!   unchanged, the client would never see a mismatch, and the patched entry
//!   would never reach it.
//!
//! Split out of `resources/mod.rs` when the dialog bump grew a second
//! argument and pushed that file past the 700-line cap. See
//! `docs/architecture/mission-pak-overrides.md` for the policy behind them.

/// Compute the deterministic metadata bump for a set of overrides.
///
/// The bump is hashed from every field that affects what the client sees:
/// `mission_id`, `insert_after_step_id`, and the injected XML. Two server
/// starts on the same override content produce the same bump (no
/// re-invalidation churn). Additions hash in ID order with their exact bytes.
/// The effective 15-bit result can collide; it is not a unique content stamp.
///
/// The result is OR'd with 1 so the low bit is always set — guards
/// against the rare hash that lands on `0`, which would leave the
/// metadata unchanged and the client stuck on stale entries.
pub(super) fn compute_metadata_bump(
    overrides: &[crate::base::mission_overrides::MissionOverride],
    text_overrides: &[crate::base::mission_overrides::StepTextOverride],
    additions: &[crate::base::mission_additions::MissionAddition],
) -> u32 {
    use std::hash::{Hash, Hasher};
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    for ov in overrides {
        ov.mission_id.hash(&mut hasher);
        ov.insert_after_step_id.hash(&mut hasher);
        ov.injected_steps_xml.hash(&mut hasher);
    }
    for ov in text_overrides {
        ov.mission_id.hash(&mut hasher);
        ov.step_id.hash(&mut hasher);
        ov.new_step_display_log_text.hash(&mut hasher);
    }
    let mut sorted: Vec<_> = additions.iter().collect();
    sorted.sort_unstable_by_key(|addition| addition.mission_id);
    for addition in sorted {
        addition.mission_id.hash(&mut hasher);
        addition.xml.hash(&mut hasher);
    }
    ((hasher.finish() as u32) & 0xFFFF) | 0x1
}

/// Companion of [`compute_metadata_bump`] for the items category.
/// Same deterministic-hash + low-bit-set discipline so two server
/// starts on identical override content produce identical bumps.
///
/// Hashes both kinds: the attribute patches and every field of each
/// generated addition, so editing an added item's name, icon or stack cap
/// makes clients resync the category.
pub(super) fn compute_item_metadata_bump(
    overrides: &[crate::base::item_overrides::ItemOverride],
    additions: &[crate::base::item_overrides::NewItem],
) -> u32 {
    use std::hash::{Hash, Hasher};
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    for ov in overrides {
        ov.item_id.hash(&mut hasher);
        ov.new_icon_location.hash(&mut hasher);
        ov.new_max_stack_size.hash(&mut hasher);
    }
    for item in additions {
        item.item_id.hash(&mut hasher);
        item.name.hash(&mut hasher);
        item.description.hash(&mut hasher);
        item.icon_location.hash(&mut hasher);
        item.max_stack_size.hash(&mut hasher);
        item.tech_comp.hash(&mut hasher);
        item.is_sellable.hash(&mut hasher);
        item.container_sets.hash(&mut hasher);
    }
    ((hasher.finish() as u32) & 0xFFFF) | 0x1
}

/// Companion of [`compute_metadata_bump`] for the dialogs category.
///
/// Hashes every field that affects the rendered XML, across BOTH override
/// kinds: a full regeneration's id / flags / kismet id / screen type and
/// each screen's id, speaker, text and buttons; and a patch's dialog id,
/// replacement screen type and button plan. Two server starts on identical
/// content produce identical bumps and no re-invalidation churn; any edit
/// to either kind changes the bump and the client refetches.
///
/// Fields are hashed one at a time rather than by hashing the slices, so
/// an empty button list or an empty patch table writes nothing to the
/// hasher. That is what makes shipping the two zone patch tables empty a
/// true no-op: the bump is identical to the pre-patch-engine value and no
/// client refetches for a change it cannot see.
pub(super) fn compute_dialog_metadata_bump(
    overrides: &[crate::base::dialog_overrides::DialogOverride],
    patch_tables: &[&[crate::base::dialog_overrides::DialogPatch]],
) -> u32 {
    use std::hash::{Hash, Hasher};
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    for ov in overrides {
        ov.dialog_id.hash(&mut hasher);
        ov.dialog_flags.hash(&mut hasher);
        ov.kismet_event_set_id.hash(&mut hasher);
        ov.ui_screen_type.hash(&mut hasher);
        for screen in ov.screens {
            screen.screen_id.hash(&mut hasher);
            screen.speaker_id.hash(&mut hasher);
            screen.text.hash(&mut hasher);
            for button in screen.buttons {
                button.button_type.hash(&mut hasher);
                button.button_id.hash(&mut hasher);
                button.text.hash(&mut hasher);
            }
        }
    }
    for patch in patch_tables.iter().copied().flatten() {
        patch.dialog_id.hash(&mut hasher);
        patch.ui_screen_type.hash(&mut hasher);
        patch.buttons.hash(&mut hasher);
    }
    ((hasher.finish() as u32) & 0xFFFF) | 0x1
}

/// Companion bump for the Kismet sequences category. Hashes every field the
/// client sees: the sequence and event ids, the script name, and each NVP's
/// name and value in order. Identical override content gives an identical
/// version across server starts and any edit changes it. An empty NVP list
/// writes nothing, so the ring rigs keep their pre-NVP bump.
pub(super) fn compute_sequence_metadata_bump(
    overrides: &[crate::base::sequence_overrides::SequenceOverride],
) -> u32 {
    use std::hash::{Hash, Hasher};
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    for ov in overrides {
        ov.sequence_id.hash(&mut hasher);
        ov.event_id.hash(&mut hasher);
        ov.kismet_script_name.hash(&mut hasher);
        for (n, v) in ov.nvps {
            n.hash(&mut hasher);
            v.hash(&mut hasher);
        }
    }
    ((hasher.finish() as u32) & 0xFFFF) | 0x1
}

/// Content-derived bump for the stargate additions (category 13). Hashes
/// every field the generated XML carries, so any edit to an addition changes
/// the served version and clients refetch it.
pub(super) fn compute_stargate_metadata_bump(
    additions: &[crate::base::stargate_overrides::StargateAddition],
) -> u32 {
    use std::hash::{Hash, Hasher};
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    for g in additions {
        g.stargate_id.hash(&mut hasher);
        g.world_id.hash(&mut hasher);
        g.name.hash(&mut hasher);
        g.prefab_sequence.hash(&mut hasher);
        for f in [g.x, g.y, g.z, g.yaw, g.pitch, g.roll] {
            f.to_bits().hash(&mut hasher);
        }
        g.address.hash(&mut hasher);
        g.address_origin.hash(&mut hasher);
    }
    ((hasher.finish() as u32) & 0xFFFF) | 0x1
}

/// Companion bump for the world info category. Hashes every field of each
/// generated `COOKED_WORLD_INFO` entry, so identical override content gives
/// an identical version across server starts and any edit changes it.
pub(super) fn compute_world_info_metadata_bump(
    overrides: &[crate::base::world_info_overrides::WorldInfoOverride],
) -> u32 {
    use std::hash::{Hash, Hasher};
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    for ov in overrides {
        ov.world_id.hash(&mut hasher);
        ov.world.hash(&mut hasher);
        ov.client_map.hash(&mut hasher);
        ov.flags.hash(&mut hasher);
        ov.min_per_day.hash(&mut hasher);
        ov.min_to_real_min.hash(&mut hasher);
    }
    ((hasher.finish() as u32) & 0xFFFF) | 0x1
}

#[cfg(test)]
mod tests {
    use super::compute_sequence_metadata_bump;
    use crate::base::sequence_overrides::SequenceOverride;

    /// A sequence override with the given NVPs and fixed everything else.
    fn rig(nvps: &'static [(&'static str, &'static str)]) -> SequenceOverride {
        SequenceOverride {
            sequence_id: 4242,
            event_id: 1001,
            kismet_script_name: "KIS-test.KIS-SA_Test",
            nvps,
        }
    }

    #[test]
    fn nvp_value_change_changes_the_sequence_bump() {
        let before = [rig(&[("pfx1", "FX_Before")])];
        let after = [rig(&[("pfx1", "FX_After")])];
        assert_ne!(
            compute_sequence_metadata_bump(&before),
            compute_sequence_metadata_bump(&after),
        );
    }

    #[test]
    fn empty_nvp_sequence_bump_is_pinned() {
        assert_eq!(compute_sequence_metadata_bump(&[rig(&[])]), 11631);
    }
}
