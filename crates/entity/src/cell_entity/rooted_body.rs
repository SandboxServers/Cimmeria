//! Rooted bodies (NM-D29): an NPC whose body cannot turn or move.
//!
//! A rooted body keeps its heading and its position while it fights, and it
//! fires in any direction because it never has to aim. The decision is made
//! from the body set alone, so no per-spawn flag is needed.
//!
//! TEST ONLY / NOT TESTED LIVE.

use super::CellEntity;

/// Body sets whose NPC is rooted. Value: RECONSTRUCTED (D-NM35). The Twilla
/// Tree's top mesh rides `TopSocket` on the bottom mesh, so the whole tree
/// turns with its body; the 360-degree attacks it needs are still open under
/// D-NM35. NM-T03b may add rows.
pub const ROOTED_BODY_SETS: &[&str] = &["MOB_TwillaTree.BS_MOB_TwillaTree"];

impl CellEntity {
    /// True when the NPC's body set is one of [`ROOTED_BODY_SETS`].
    pub fn is_rooted_body(&self) -> bool {
        self.body_set
            .as_deref()
            .is_some_and(|b| ROOTED_BODY_SETS.contains(&b))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use cimmeria_common::{EntityId, SpaceId, Vector3};

    fn npc_with_body_set(body_set: Option<&str>) -> CellEntity {
        let mut e = CellEntity::new(EntityId(1), SpaceId(1), Vector3::zero());
        e.body_set = body_set.map(str::to_string);
        e
    }

    #[test]
    fn twilla_tree_body_set_is_rooted() {
        let e = npc_with_body_set(Some("MOB_TwillaTree.BS_MOB_TwillaTree"));
        assert!(e.is_rooted_body());
    }

    #[test]
    fn missing_body_set_is_not_rooted() {
        let e = npc_with_body_set(None);
        assert!(!e.is_rooted_body());
    }

    #[test]
    fn other_body_set_is_not_rooted() {
        let e = npc_with_body_set(Some("BS_JaffaMale.BS_JaffaMale"));
        assert!(!e.is_rooted_body());
    }
}
