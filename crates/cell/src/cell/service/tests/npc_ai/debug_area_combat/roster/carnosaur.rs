//! The Carnosaur (template 71, `DebugArea_NR_Creature_Carnosaur`, roster spawn
//! 14341). NR-22 gives it ability set 381 = {983 Bite} (V2 C2), RECONSTRUCTED
//! from no client pairing (registry B4b); the bite runs NX-17's effect 1092,
//! which this packet never edits. It is melee only: it bites in reach and never
//! knows 592 Pistol Shot. Its lineup mirror 1559 carries the same set.

use super::assert_set_for_templates;

/// The Carnosaur (71) and its lineup mirror (1559) both hold set 381. Revert
/// proof: restoring the NULL set on either row fails here.
#[test]
fn carnosaur_templates_carry_their_set() {
    assert_set_for_templates(&[(71, 381), (1559, 381)]);
}

mod live_db {

    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// The Carnosaur (71) at 15 m is out of Bite's reach: the player is untouched
    /// after two passes. Placed at 2 m, it bites within three passes. Through
    /// both fights it never knows 592. Revert proof: a NULL set on template 71
    /// leaves no abilities, so the first check fails; restoring 592 would fire
    /// at 15 m and fail the untouched check.
    #[tokio::test]
    async fn live_db_carnosaur_bites_in_reach_only() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let beast = templates.get(&71).expect("template 71 is seeded");
        assert_eq!(beast.ability_ids, vec![983], "set 381 is Bite alone");
        const NPC: u32 = 340_220;
        super::super::reach::assert_strikes_in_reach_only(
            &pool,
            &templates,
            NPC,
            71,
            "the Carnosaur",
        )
        .await;
    }
}
