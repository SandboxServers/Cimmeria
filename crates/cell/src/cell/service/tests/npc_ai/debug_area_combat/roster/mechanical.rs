//! NR-13 (B3 mechanical): the Malfunctioning Drone, Ancient Drone and
//! BattleWalker take their kits from sets 373-375 (D-NR6): a drone kit of
//! Drone Ranged (1216) plus Drone Melee (1209) or Drone Strike (1186). No set
//! holds 592 Pistol Shot. Template 69 is faction 1 (friendly, batch-spec S8),
//! so its pen 14347 never attacks in the lab; the third test checks its set
//! through a hostile probe, and NR-41a's template 1396 (faction 10, set 373,
//! spawn 14364) is the pen that fights.
//!
//! The set rows are `entity_templates.sql` templates 70, 69 and 81 and the
//! lineup rows that mirror them (D-NR4; lineup 1563 has no source and no set).

use super::assert_set_for_templates;

/// The seven rows of the B3 set table carry their sets. Revert proof:
/// reverting the template 70 row to NULL fails this by name.
#[test]
fn mechanical_templates_carry_their_set() {
    assert_set_for_templates(&[
        (70, 375),
        (69, 373),
        (81, 374),
        (1564, 2),
        (1565, 373),
        (1566, 374),
        (1569, 375),
    ]);
}

mod live_db {
    use std::collections::HashMap;

    use super::super::super::live_db::{fight_space, pass, set_pools, spawn};
    use super::super::super::PLAYER;
    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use crate::cell::spawner::{load_spawn_templates, SpawnRecord};
    use crate::test_support::require_db_or_skip;

    /// The sentinel template the probe test spawns (`0x7000_0344`).
    const PROBE_TEMPLATE: i32 = 0x7000_0344;

    /// Spawns `template_id` as `npc` at 8 m and runs up to eight passes. Returns
    /// the sorted abilities the NPC knows and whether the player lost Health or
    /// Focus. Fails the moment the NPC knows 592 Pistol Shot.
    async fn fight_at_8m(
        pool: &sqlx::PgPool,
        templates: &HashMap<i32, SpawnRecord>,
        npc: u32,
        template_id: i32,
    ) -> (Vec<i32>, bool) {
        let (tx, mut rx) = mpsc::channel(65_536);
        let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, templates, npc, template_id, 8.0, 0.0);
        let _ = mgr.compute_aoi_changes();
        let mut known = Vec::new();
        let mut hurt = false;
        for _ in 0..8 {
            pass(&mut mgr, &[npc], &tx, &mut rx).await;
            known = mgr.get_entity(npc).unwrap().abilities.known_ability_ids();
            assert!(
                !known.contains(&592),
                "template {template_id} knows 592: {known:?}"
            );
            let p = mgr.get_entity(PLAYER).unwrap();
            if p.stats.get(HEALTH).unwrap().cur < 1000 || p.stats.get(FOCUS).unwrap().cur < 1000 {
                hurt = true;
                break;
            }
        }
        known.sort_unstable();
        (known, hurt)
    }

    /// The BattleWalker (template 70, faction 10) at 8 m knows exactly Drone
    /// Strike 1186 and Drone Ranged 1216, never 592, and damages the player.
    /// Revert proof: a NULL set on template 70 leaves the list empty, and the
    /// first assertion fails.
    #[tokio::test]
    async fn live_db_battlewalker_fights_with_375() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let (known, hurt) = fight_at_8m(&pool, &templates, 340_130, 70).await;
        assert_eq!(
            known,
            vec![1186, 1216],
            "set 375 is Drone Strike and Drone Ranged"
        );
        assert!(
            hurt,
            "the BattleWalker never damaged the player in eight passes"
        );
    }

    /// The Ancient Drone (template 81, faction 10) at 8 m knows exactly Drone
    /// Melee 1209 and Drone Ranged 1216, never 592, and damages the player.
    /// Revert proof: a NULL set on template 81 leaves the list empty.
    #[tokio::test]
    async fn live_db_ancient_drone_fights_with_374() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let (known, hurt) = fight_at_8m(&pool, &templates, 340_131, 81).await;
        assert_eq!(
            known,
            vec![1209, 1216],
            "set 374 is Drone Melee and Drone Ranged"
        );
        assert!(
            hurt,
            "the Ancient Drone never damaged the player in eight passes"
        );
    }

    /// Template 69 is faction 1, so the probe is a clone of template 4 with
    /// template 69's ability list and faction 10, spawned at 8 m as sentinel
    /// `0x7000_0344`. It knows exactly Drone Ranged 1216, never 592, and
    /// damages the player. Revert proof: a NULL set on template 69 leaves the
    /// probe with no abilities, and the first assertion fails.
    #[tokio::test]
    async fn live_db_malfunctioning_drone_probe_fights_with_373() {
        let pool = require_db_or_skip!();
        let mut templates = load_spawn_templates(&pool).await.expect("templates load");
        let mut probe = templates.get(&4).expect("template 4 is seeded").clone();
        probe.template_id = PROBE_TEMPLATE;
        probe.faction = Some(10);
        probe.ability_ids = templates
            .get(&69)
            .expect("template 69 is seeded")
            .ability_ids
            .clone();
        templates.insert(PROBE_TEMPLATE, probe);
        let (known, hurt) = fight_at_8m(&pool, &templates, 340_132, PROBE_TEMPLATE).await;
        assert_eq!(known, vec![1216], "set 373 is Drone Ranged alone");
        assert!(hurt, "the probe never damaged the player in eight passes");
    }

    /// The hostile Malfunctioning Drone fixture (template 1396, a faction-10 copy
    /// of template 69 with set 373) at 8 m knows exactly Drone Ranged 1216, never
    /// 592, and damages the player within eight passes. Revert proof: with
    /// template 1396's faction reverted to 1 the drone stays friendly and no
    /// damage lands; with its set dropped the known list is empty. TEST ONLY.
    #[tokio::test]
    async fn live_db_hostile_drone_fixture_fights_with_373() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let (known, hurt) = fight_at_8m(&pool, &templates, 340_364, 1396).await;
        assert_eq!(
            known,
            vec![1216],
            "template 1396 keeps set 373: Drone Ranged"
        );
        assert!(
            hurt,
            "the hostile drone fixture never damaged the player in eight passes"
        );
    }
}
