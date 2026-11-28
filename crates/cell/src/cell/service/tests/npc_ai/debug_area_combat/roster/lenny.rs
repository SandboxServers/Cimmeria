//! Lenny (template 73, `DebugArea_NR_Creature_Lenny`, roster spawn 14343).
//! NR-24 gives it ability set 383 = {1433 Mob Strike} (V2 C2), RECONSTRUCTED
//! from no client pairing (registry Lenny); the strike runs the seeded effects
//! of 1433, which this packet never edits. Its lineup mirror 1556 carries the
//! same set. The lineup baby 1557 stays NULL (D-NR3): it has no world template,
//! so a set would change nothing in play.

use super::assert_set_for_templates;

/// Lenny (73) and its lineup mirror (1556) both hold set 383. Revert proof:
/// restoring the NULL set on either row fails here.
#[test]
fn lenny_templates_carry_their_set() {
    assert_set_for_templates(&[(73, 383), (1556, 383)]);
}

/// The lineup baby (1557) keeps no set (D-NR3). Revert proof: giving the
/// baby row any set fails here by name.
#[test]
fn lenny_baby_row_stays_unset() {
    let templates = super::super::seed_rows(
        "db/resources/Entities/Seed",
        "entity_templates",
        "entity_templates",
    );
    let baby = templates
        .iter()
        .find(|t| super::super::opt::<i32>(t, "template_id") == Some(1557))
        .expect("lineup baby 1557 is in the seed");
    assert_eq!(
        super::super::opt::<i32>(baby, "ability_set_id"),
        None,
        "the lineup baby 1557 keeps a NULL set (D-NR3)"
    );
}

mod live_db {

    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// Lenny (73) at 15 m is out of Mob Strike's reach: the player is untouched
    /// after two passes. Placed at 2 m, it strikes within three passes. Through
    /// both fights it never knows 592. Revert proof: a NULL set on template 73
    /// leaves no abilities, so the first check fails; restoring 592 would fire
    /// at 15 m and fail the untouched check.
    #[tokio::test]
    async fn live_db_lenny_strikes_in_reach_only() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let lenny = templates.get(&73).expect("template 73 is seeded");
        assert_eq!(lenny.ability_ids, vec![1433], "set 383 is Mob Strike alone");
        const NPC: u32 = 340_240;
        super::super::reach::assert_strikes_in_reach_only(&pool, &templates, NPC, 73, "Lenny")
            .await;
    }
}
