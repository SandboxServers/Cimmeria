//! NR-25 (B4b Twilla Tree, D-NR10): template 80 and its lineup row 1561 take
//! set 384 = {1433 Mob Strike, 1216 Drone Ranged}, RECONSTRUCTED: no client
//! record names the tree's attack. Z14 spawn 14344 sets `is_stationary`, so the
//! tree holds its pen (S7: it still picks targets and fires).

use super::{assert_set_for_templates, roster_row, world_records};

/// The tag of the Z14 spawn that places the Twilla Tree.
const TWILLA_TAG: &str = "DebugArea_NR_Creature_TwillaTree";

/// Template 80 and lineup row 1561 carry set 384. Revert proof: reverting the
/// template 80 row to NULL fails this by name.
#[test]
fn twilla_templates_carry_their_set() {
    assert_set_for_templates(&[(80, 384), (1561, 384)]);
}

/// The Twilla Tree's spawn is 14344 and holds position. Revert proof: dropping
/// the `is_stationary` column or its `true` from the spawn row fails here.
#[test]
fn twilla_pen_is_stationary() {
    let records = world_records();
    let row = roster_row(&records, TWILLA_TAG);
    assert_eq!(row.spawn_id, 14344, "the Twilla Tree is spawn 14344");
    assert!(row.is_stationary, "the Twilla Tree does not move (D-NR10)");
}

mod live_db {
    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, pass, set_pools, spawn};
    use super::super::super::PLAYER;
    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// The Twilla Tree (template 80, faction 10) at 8 m, held stationary as spawn
    /// 14344 holds it. It knows exactly [1216, 1433], never 592, damages the
    /// player within four passes, and its x and z stay within 0.1 m. Revert
    /// proof: a NULL set on template 80 leaves the list empty, and the first
    /// assertion fails.
    #[tokio::test]
    async fn live_db_twilla_fights_without_moving() {
        let pool = require_db_or_skip!();
        let mut templates = load_spawn_templates(&pool).await.expect("templates load");
        templates
            .get_mut(&80)
            .expect("template 80 is seeded")
            .is_stationary = true;
        const NPC: u32 = 340_250;
        let (tx, mut rx) = mpsc::channel(65_536);

        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 80, 8.0, 0.0);
        let _ = mgr.compute_aoi_changes();
        let start = mgr.get_entity(NPC).unwrap().position;

        let mut known = Vec::new();
        let mut hurt = false;
        for _ in 0..4 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
            assert!(!known.contains(&592), "the Twilla Tree knows {known:?}");
            let p = mgr.get_entity(PLAYER).unwrap();
            if p.stats.get(HEALTH).unwrap().cur < 1000 || p.stats.get(FOCUS).unwrap().cur < 1000 {
                hurt = true;
                break;
            }
        }
        known.sort_unstable();
        assert_eq!(
            known,
            vec![1216, 1433],
            "set 384 is Mob Strike and Drone Ranged"
        );
        assert!(
            hurt,
            "the Twilla Tree never damaged the player in four passes"
        );

        let now = mgr.get_entity(NPC).unwrap().position;
        assert!(
            (now.x - start.x).abs() <= 0.1 && (now.z - start.z).abs() <= 0.1,
            "the Twilla Tree moved from ({}, {}) to ({}, {})",
            start.x,
            start.z,
            now.x,
            now.z
        );
    }
}
