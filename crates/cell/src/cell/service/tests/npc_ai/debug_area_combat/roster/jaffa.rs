//! The Jaffa with the staff (NR-21, registry B2): SGC Jaffa (34), SGC Ba'al Jaffa
//! (35), Ra's Jaffa (1406) and their lineup mirrors
//! take set 4 (`Jaffa staff ability set` = {584 Staff Auto Attack, 710 Staff Melee
//! AA}, V1 NC-41 path). STRONGLY INFERRED from the `WP-Jaffa.WP_Staff_Plasma_4A`
//! component on each row. None of them knows 592 Pistol Shot.
//! 63861 Free Jaffa Warrior is Omega ambient (faction 1, UO-14) and stays inert;
//! `live_db_omega_ambient_templates_are_inert` guards it.

use super::assert_set_for_templates;

/// The ten staff-carrying templates, and their lineup mirrors, each hold set
/// 4. Revert proof: restoring the NULL set on any of the ten rows fails here.
#[test]
fn jaffa_templates_carry_their_set() {
    assert_set_for_templates(&[
        (35, 4),
        (34, 4),
        (1406, 4),
        (1453, 4),
        (1488, 4),
        (1489, 4),
        (1490, 4),
        (1491, 4),
        (1492, 4),
        (1494, 4),
    ]);
}

mod live_db {
    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, pass, set_pools, spawn};
    use super::super::super::PLAYER;
    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// The SGC Jaffa (34) at 8 m knows exactly 584 and 710 and never 592, and
    /// it lands a blow on the player within four passes. Revert proof: a NULL
    /// set on template 34 leaves no abilities, so the first check fails;
    /// restoring 592 fails the never-592 check.
    #[tokio::test]
    async fn live_db_sgc_jaffa_fights_with_set_4() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let jaffa = templates.get(&34).expect("template 34 is seeded");
        let mut ids = jaffa.ability_ids.clone();
        ids.sort_unstable();
        assert_eq!(ids, vec![584, 710], "set 4 is the staff pair");
        const NPC: u32 = 340_210;
        let (tx, mut rx) = mpsc::channel(65_536);

        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 34, 8.0, 0.0);
        let _ = mgr.compute_aoi_changes();
        for _ in 0..4 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            let known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
            assert!(!known.contains(&592), "the SGC Jaffa knows {known:?}");
        }
        let mut known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
        known.sort_unstable();
        assert_eq!(known, vec![584, 710], "the SGC Jaffa knows set 4 only");
        let p = mgr.get_entity(PLAYER).unwrap();
        let (health, focus) = (
            p.stats.get(HEALTH).unwrap().cur,
            p.stats.get(FOCUS).unwrap().cur,
        );
        assert!(
            health < 1000 || focus < 1000,
            "the staff reached the player at 8 m: health {health}, focus {focus}"
        );
    }
}
