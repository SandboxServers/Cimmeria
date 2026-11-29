//! Category 2 (`CookedDataAbilities`) additions: NX-32b, D-NX13.

use std::collections::HashMap;

use super::{CategoryData, ResourceCache};

/// Category id for `CookedDataAbilities.pak` (see `CATEGORY_PAKS`).
const CATEGORY_ABILITIES: u32 = 2;

/// Content-derived bump, same discipline as `metadata_bump.rs`: `& 0xFFFF`
/// keeps it small, `| 1` keeps it non-zero. Hashes every field of each
/// addition so an edit makes clients resync.
pub(super) fn compute_ability_metadata_bump(
    additions: &[crate::base::ability_additions::AbilityAddition],
) -> u32 {
    use std::hash::{Hash, Hasher};
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    for a in additions {
        a.ability_id.hash(&mut hasher);
        a.name.hash(&mut hasher);
        a.description.hash(&mut hasher);
        a.cooldown.hash(&mut hasher);
        a.is_ranged.hash(&mut hasher);
        a.max_range.hash(&mut hasher);
        a.effect_id.hash(&mut hasher);
    }
    ((hasher.finish() as u32) & 0xFFFF) | 0x1
}

impl ResourceCache {
    /// Insert the generated Titan and Beacon definitions into category 2 and
    /// bump its metadata. An id the PAK already ships is skipped with a warn
    /// (it would replace a real ability). Returns the added ids per category;
    /// the caller merges them with other passes that touch category 2.
    pub(super) fn apply_ability_additions(
        categories: &mut HashMap<u32, CategoryData>,
    ) -> HashMap<u32, Vec<u32>> {
        use crate::base::ability_additions::{generate_ability_xml, ABILITY_ADDITIONS};

        let mut overridden: HashMap<u32, Vec<u32>> = HashMap::new();
        let Some(abilities) = categories.get_mut(&CATEGORY_ABILITIES) else {
            tracing::warn!(
                category = CATEGORY_ABILITIES,
                "CookedDataAbilities not loaded; skipping ability additions"
            );
            return overridden;
        };
        let mut applied = Vec::with_capacity(ABILITY_ADDITIONS.len());
        for a in ABILITY_ADDITIONS {
            if abilities.elements.contains_key(&a.ability_id) {
                tracing::warn!(
                    ability_id = a.ability_id,
                    "ability addition skipped: the PAK already ships this id"
                );
                continue;
            }
            abilities
                .elements
                .insert(a.ability_id, generate_ability_xml(a));
            applied.push(a.ability_id);
        }
        if applied.is_empty() {
            return overridden;
        }
        let bump = compute_ability_metadata_bump(ABILITY_ADDITIONS);
        abilities.metadata = abilities.metadata.wrapping_add(bump);
        tracing::info!(
            category = CATEGORY_ABILITIES,
            count = applied.len(),
            bump,
            bumped_metadata = abilities.metadata,
            "Cimmeria ability additions applied; metadata bumped"
        );
        applied.sort_unstable();
        overridden.insert(CATEGORY_ABILITIES, applied);
        overridden
    }
}
