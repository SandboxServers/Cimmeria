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
    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, pass, set_pools, spawn};
    use super::super::super::PLAYER;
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
        let (tx, mut rx) = mpsc::channel(65_536);

        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 74, 15.0, 0.0);
        let _ = mgr.compute_aoi_changes();
        for _ in 0..2 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            let known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
            assert!(!known.contains(&592), "the AMBRat knows {known:?}");
        }
        let p = mgr.get_entity(PLAYER).unwrap();
        let (health, focus) = (
            p.stats.get(HEALTH).unwrap().cur,
            p.stats.get(FOCUS).unwrap().cur,
        );
        assert_eq!((health, focus), (1000, 1000), "no bite lands at 15 m");

        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 74, 2.0, 0.0);
        let _ = mgr.compute_aoi_changes();
        for _ in 0..3 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            let known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
            assert!(!known.contains(&592), "the AMBRat knows {known:?}");
        }
        let p = mgr.get_entity(PLAYER).unwrap();
        let (health, focus) = (
            p.stats.get(HEALTH).unwrap().cur,
            p.stats.get(FOCUS).unwrap().cur,
        );
        assert!(
            health < 1000 || focus < 1000,
            "the bite reached the player at 2 m: health {health}, focus {focus}"
        );
    }
}
