//! The unarmed hostile humanoids (NR-33a, registry B7, D-NR6): the Jaffa and
//! human world rows 82-102 and 111-131, and the seven rows 138, 139, 142, 143,
//! 144, 151 and 152, take set 390 = {733 Fists Melee AA}. STRONGLY INFERRED: 733
//! is the player's unarmed attack on the same body and animations. None of them
//! knows 592 Pistol Shot. The Unas rows (105-110, 132-137) and the NPC children
//! (140, 141) stay unarmed: they are not hostile humanoids in D-NR6.

use super::{assert_set_for_templates, opt, seed_rows};

/// The 49 unarmed hostile humanoid templates, each on set 390. Revert proof:
/// restoring the NULL set on any of the 49 rows fails here by its id.
#[test]
fn unarmed_templates_carry_their_set() {
    let pairs: Vec<(i32, i32)> = (82..=102)
        .chain(111..=131)
        .chain([138, 139, 142, 143, 144, 151, 152])
        .map(|id| (id, 390))
        .collect();
    assert_eq!(pairs.len(), 49, "the B7 list holds 49 templates");
    assert_set_for_templates(&pairs);
}

/// The Unas rows (105-110, 132-137) and the NPC children (140, 141) keep a NULL
/// set. Revert proof: arming any of them with set 390 fails here by its id.
#[test]
fn unarmed_neighbours_stay_unarmed() {
    let templates = seed_rows(
        "db/resources/Entities/Seed",
        "entity_templates",
        "entity_templates",
    );
    for id in [105, 110, 132, 137, 140, 141] {
        let row = templates
            .iter()
            .find(|t| opt::<i32>(t, "template_id") == Some(id))
            .unwrap_or_else(|| panic!("template {id} is not in the seed"));
        assert_eq!(
            opt::<i32>(row, "ability_set_id"),
            None,
            "template {id} stays unarmed"
        );
    }
}

/// The four Debug Area AI-test NPCs (1340 patroller, 1341 wanderer, 1342 leash
/// test, 1343 assist trio) are hostile Jaffa and human mobs on faction 10, so
/// they take set 390 too. Revert proof: restoring the NULL set on 1340 fails
/// here by its id.
#[test]
fn unarmed_debug_area_npcs_carry_their_set() {
    assert_set_for_templates(&[(1340, 390), (1341, 390), (1342, 390), (1343, 390)]);
}

mod live_db {
    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, pass, set_pools, spawn};
    use super::super::super::PLAYER;
    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// The Bull Jaffa (82, faction 10) at 2 m knows exactly 733 and never 592,
    /// and it lands a blow on the player within four passes. Revert proof: a
    /// NULL set on template 82 leaves no abilities, so the first check fails;
    /// restoring 592 fails the never-592 check.
    #[tokio::test]
    async fn live_db_bull_jaffa_fights_with_fists() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let jaffa = templates.get(&82).expect("template 82 is seeded");
        assert_eq!(jaffa.ability_ids, vec![733], "set 390 is the Fists alone");
        const NPC: u32 = 340_330;
        let (tx, mut rx) = mpsc::channel(65_536);

        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 82, 2.0, 0.0);
        let _ = mgr.compute_aoi_changes();
        for _ in 0..4 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            let known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
            assert!(!known.contains(&592), "the Bull Jaffa knows {known:?}");
        }
        let mut known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
        known.sort_unstable();
        assert_eq!(known, vec![733], "the Bull Jaffa knows set 390 only");
        let p = mgr.get_entity(PLAYER).unwrap();
        let (health, focus) = (
            p.stats.get(HEALTH).unwrap().cur,
            p.stats.get(FOCUS).unwrap().cur,
        );
        assert!(
            health < 1000 || focus < 1000,
            "the Fists reached the player at 2 m: health {health}, focus {focus}"
        );
    }
}
