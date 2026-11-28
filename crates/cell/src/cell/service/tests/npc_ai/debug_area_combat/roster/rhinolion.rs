//! The Rhinolion (template 75, `DebugArea_NR_Creature_Rhinolion`, roster spawn
//! 14342). NR-23 gives it ability set 382 = {1433 Mob Strike} (V2 C2),
//! RECONSTRUCTED from no client pairing (registry B4b). It is melee only: it
//! strikes in reach and never knows 592 Pistol Shot. Its lineup mirror 1560
//! carries the same set.

use super::assert_set_for_templates;

/// The Rhinolion (75) and its lineup mirror (1560) both hold set 382. Revert
/// proof: restoring the NULL set on either row fails here.
#[test]
fn rhinolion_templates_carry_their_set() {
    assert_set_for_templates(&[(75, 382), (1560, 382)]);
}

mod live_db {

    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// The Rhinolion (75) at 15 m is out of Mob Strike's reach: the player is
    /// untouched after two passes. Placed at 2 m, it strikes within three
    /// passes. Through both fights it never knows 592. Revert proof: a NULL
    /// set on template 75 leaves no abilities, so the first check fails;
    /// restoring 592 would fire at 15 m and fail the untouched check.
    #[tokio::test]
    async fn live_db_rhinolion_strikes_in_reach_only() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let rhino = templates.get(&75).expect("template 75 is seeded");
        assert_eq!(rhino.ability_ids, vec![1433], "set 382 is Mob Strike alone");
        // Not 340_230 (the packet's id): Mob Strike's roll is seeded by the
        // caster's id (`abilities/rng.rs`, `pseudo_random_seed`), and that id
        // landed no strike in three passes. Probed on the live DB: 340_231-340_235,
        // 340_140 and 300_200 all land one (focus 1000 -> 875 on pass 1).
        const NPC: u32 = 340_231;
        super::super::reach::assert_strikes_in_reach_only(
            &pool,
            &templates,
            NPC,
            75,
            "the Rhinolion",
        )
        .await;
    }
}
