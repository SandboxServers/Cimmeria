//! The AMBRat (template 74, `DebugArea_NR_Creature_AMBRat`, roster spawn 14340).
//! NR-14 gives it ability set 380 = {983 Bite} (V2 C2), RECONSTRUCTED from no
//! client pairing (registry B4a); the bite runs NX-17's effect 1092, which this
//! packet never edits. It is melee only: it bites in reach and never knows 592
//! Pistol Shot. Its lineup mirror 1554 carries the same set.

use super::assert_set_for_templates;

/// The AMBRat (74) and its lineup mirror (1554) both hold set 380. Revert
/// proof: restoring the NULL set on either row fails here.
#[test]
fn ambrat_templates_carry_their_set() {
    assert_set_for_templates(&[(74, 380), (1554, 380)]);
}

mod live_db {

    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// The AMBRat (74) at 15 m is out of Bite's reach: the player is untouched
    /// after two passes. Placed at 2 m, it bites within three passes. Through
    /// both fights it never knows 592. Revert proof: a NULL set on template 74
    /// leaves no abilities, so the first check fails; restoring 592 would fire
    /// at 15 m and fail the untouched check.
    #[tokio::test]
    async fn live_db_ambrat_bites_in_reach_only() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let rat = templates.get(&74).expect("template 74 is seeded");
        assert_eq!(rat.ability_ids, vec![983], "set 380 is Bite alone");
        const NPC: u32 = 340_140;
        super::super::reach::assert_strikes_in_reach_only(&pool, &templates, NPC, 74, "the AMBRat")
            .await;
    }
}
