//! NR-31 (B5 Straegis Fighter): template 78 and its lineup row 1567 take set
//! 385 = {221 Energy Shock}, RECONSTRUCTED: no client record names a hostile
//! Fighter attack (NR-08 section 4). The Fighter pet kit (set 350, abilities
//! 1156, 2847, 1240, summon 2826, 3491-3497) is never edited, and the Beacon
//! (77, lineup 1568) is NR-37's, not this file's (D-NR13).

use super::assert_set_for_templates;

/// Template 78 and lineup row 1567 carry set 385. Revert proof: reverting the
/// template 78 row to NULL fails this by name.
#[test]
fn straegis_fighter_carries_set_385() {
    assert_set_for_templates(&[(78, 385), (1567, 385)]);
}

mod live_db {

    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, pass, set_pools, spawn};
    use super::super::super::PLAYER;
    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// The Straegis Fighter (template 78, faction 10) at 8 m. It knows exactly
    /// [221], never 592, and damages the player within four passes. Revert
    /// proof: a NULL set on template 78 leaves the list empty, and the first
    /// assertion fails; restoring 592 fails the never-592 check.
    #[tokio::test]
    async fn live_db_straegis_fighter_fights_with_385() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        const NPC: u32 = 340_310;
        let (tx, mut rx) = mpsc::channel(65_536);

        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 78, 8.0, 0.0);
        let _ = mgr.compute_aoi_changes();

        let mut known = Vec::new();
        let mut hurt = false;
        for _ in 0..4 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
            assert!(
                !known.contains(&592),
                "the Straegis Fighter knows {known:?}"
            );
            let p = mgr.get_entity(PLAYER).unwrap();
            if p.stats.get(HEALTH).unwrap().cur < 1000 || p.stats.get(FOCUS).unwrap().cur < 1000 {
                hurt = true;
                break;
            }
        }
        known.sort_unstable();
        assert_eq!(known, vec![221], "set 385 is Energy Shock alone");
        assert!(
            hurt,
            "the Straegis Fighter never damaged the player in four passes"
        );
    }

    /// Set 385 holds none of the Fighter pet's kit (1156, 2847, 1240, 2826,
    /// 3491-3497), and the summon 2826 still exists. Revert proof: a seed edit
    /// that adds any of these to set 385, or drops ability 2826, fails here.
    #[tokio::test]
    async fn live_db_straegis_pet_kit_untouched() {
        let pool = require_db_or_skip!();
        let held: Vec<i64> = sqlx::query_scalar(
            "SELECT ability_id::bigint FROM resources.ability_set_abilities WHERE ability_set_id = 385",
        )
        .fetch_all(&pool)
        .await
        .expect("set 385 reads");
        assert_eq!(held, vec![221], "set 385 holds Energy Shock alone");

        const PET_KIT: [i64; 11] = [
            1156, 2847, 1240, 2826, 3491, 3492, 3493, 3494, 3495, 3496, 3497,
        ];
        for id in PET_KIT {
            assert!(!held.contains(&id), "set 385 holds pet ability {id}");
        }

        let summon: i64 = sqlx::query_scalar(
            "SELECT COUNT(*)::bigint FROM resources.abilities WHERE ability_id = 2826",
        )
        .fetch_one(&pool)
        .await
        .expect("ability 2826 counts");
        assert_eq!(summon, 1, "the Fighter summon 2826 still exists");
    }
}
