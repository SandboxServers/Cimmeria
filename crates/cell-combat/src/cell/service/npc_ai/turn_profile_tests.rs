//! Tests for [`super::turn_profile`] (NM-J24, D-NM91). TEST ONLY / NOT TESTED LIVE.
//!
//! The table pins the D-NM91 values: every body resolves to the two constants,
//! so a changed number in the table fails here.

use cimmeria_common::{EntityId, SpaceId, Vector3};
use cimmeria_entity::cell_entity::CellEntity;

use super::turn_profile::{turn_profile, TurnProfile, HUMANOID_ROW, TURN_PROFILES};
use super::turn_rate::{NPC_TURN_RATE_RAD_PER_SEC, PRE_TURN_HOLD_RAD};

/// An NPC with the given body set (`None` for no body set).
fn npc_with_body_set(body_set: Option<&str>) -> CellEntity {
    let mut e = CellEntity::new(EntityId(1), SpaceId(1), Vector3::zero());
    e.body_set = body_set.map(str::to_string);
    e
}

fn profile_of(body_set: Option<&str>) -> TurnProfile {
    turn_profile(&npc_with_body_set(body_set))
}

#[test]
fn jaffa_bodies_resolve_to_humanoid() {
    // Reverting the table (no humanoid row) would give a different body name.
    for set in ["BS_JaffaMale.BS_JaffaMale", "BS_JaffaFemale.BS_JaffaFemale"] {
        let p = profile_of(Some(set));
        assert_eq!(p.body, "humanoid", "{set}");
        assert_eq!(p.hold_label, "RECONSTRUCTED (D-NM55)", "{set}");
        assert_eq!(p.rate_label, "ORIGINAL CLIENT VERIFIED (NR-41b)", "{set}");
    }
}

#[test]
fn scavdog_titan_and_drone_resolve_to_their_body() {
    // Each non-humanoid row is labelled: its hold is UNRESOLVED (D-NM91).
    let cases = [
        ("MOB_ScavDog.BS_MOB_ScavDog", "scavdog"),
        ("MOB_StraegisTitan.BS_MOB_StraegisTitan", "titan"),
        ("MOB_AncientDrone.BS_MOB_AncientDrone", "drone"),
    ];
    for (set, body) in cases {
        let p = profile_of(Some(set));
        assert_eq!(p.body, body, "{set}");
        assert!(
            p.hold_label.starts_with("UNRESOLVED"),
            "{set}: {}",
            p.hold_label
        );
    }
}

#[test]
fn no_body_set_and_unknown_body_sets_resolve_to_humanoid() {
    // Reverting the fallback (no body set means humanoid) fails the None case.
    for set in [None, Some("BS_Unknown.BS_Unknown"), Some("")] {
        let p = profile_of(set);
        assert_eq!(p.body, "humanoid", "{set:?}");
        assert_eq!(p.hold_label, HUMANOID_ROW.hold_label, "{set:?}");
    }
}

#[test]
fn every_row_uses_the_two_constants() {
    // The D-NM91 pin: a changed number in a row fails here, not in the turn tests.
    for row in TURN_PROFILES {
        let set = format!("{}X", row.prefix);
        let p = profile_of(Some(&set));
        assert_eq!(
            p.rate_rad_per_sec, NPC_TURN_RATE_RAD_PER_SEC,
            "{}",
            row.body
        );
        assert_eq!(p.pre_turn_hold_rad, PRE_TURN_HOLD_RAD, "{}", row.body);
    }
    let none = profile_of(None);
    assert_eq!(none.rate_rad_per_sec, NPC_TURN_RATE_RAD_PER_SEC);
    assert_eq!(none.pre_turn_hold_rad, PRE_TURN_HOLD_RAD);
}

#[test]
fn every_row_has_the_same_numbers_as_today() {
    // Pins today's values (about 1.9175 rad/s, 35 degrees) so a number change
    // is a deliberate edit of this test as well.
    assert!((NPC_TURN_RATE_RAD_PER_SEC - 1.9175).abs() < 1e-3);
    assert!((PRE_TURN_HOLD_RAD.to_degrees() - 35.0).abs() < 1e-3);
}
