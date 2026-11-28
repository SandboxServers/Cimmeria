//! NR-32a (registry B6, the Goa'uld lord Morrigan): the Elec-ribbon Goa'uld
//! takes set 4 (`Jaffa staff ability set` = {584 Staff Auto Attack, 710 Staff
//! Melee AA}), EARLIEST LEGACY DATA under D-NR7.
//!
//! Template 1404 (world, faction 1) and its lineup mirror 1545 carry it.
//! TEST ONLY / NOT TESTED LIVE: the world Morrigan is faction 1 and never attacks a player; only the probe fights.
//! NR-32b (Haughty Goa'uld 210, Ashrak 211 and lineup 1535, 1536) adds the
//! `harset` block below; NR-32a's tests stay in the `morrigan` block.

mod morrigan {
    use super::super::assert_set_for_templates;

    /// The Morrigan world template (1404) and her lineup mirror (1545) each
    /// hold set 4. Revert proof: restoring the NULL set on either row fails here.
    #[test]
    fn goauld_lord_carries_set_4() {
        assert_set_for_templates(&[(1404, 4), (1545, 4)]);
    }

    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, pass, set_pools, spawn};
    use super::super::super::PLAYER;
    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// The sentinel template for the Morrigan probe (`0x7000_0348`).
    const PROBE: i32 = 0x7000_0348;

    /// Template 1404 is faction 1, so the probe is a clone of template 4 (the
    /// PRU, faction 10) under the sentinel, with template 1404's look and
    /// abilities. Spawned at 8 m, it knows exactly 584 and 710, never 592, and
    /// damages the player within four passes. Revert proof: a NULL set on
    /// template 1404 leaves the probe with no abilities, and the first
    /// assertion fails.
    #[tokio::test]
    async fn live_db_morrigan_probe_fights_with_set_4() {
        let pool = require_db_or_skip!();
        let mut templates = load_spawn_templates(&pool).await.expect("templates load");
        let src = templates
            .get(&1404)
            .expect("template 1404 is seeded")
            .clone();
        let mut probe = templates.get(&4).expect("template 4 is seeded").clone();
        probe.template_id = PROBE;
        probe.template_name = format!("NR_PROBE_{PROBE:x}");
        (probe.body_set, probe.components, probe.ability_ids) =
            (src.body_set, src.components, src.ability_ids);
        templates.insert(PROBE, probe);

        const NPC: u32 = 340_320;
        let (tx, mut rx) = mpsc::channel(65_536);
        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, PROBE, 8.0, 0.0);
        let _ = mgr.compute_aoi_changes();
        for _ in 0..4 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            let known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
            assert!(!known.contains(&592), "the Morrigan probe knows {known:?}");
        }
        let mut known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
        known.sort_unstable();
        assert_eq!(known, vec![584, 710], "set 4 is the staff pair");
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

/// NR-32b: the Harset Goa'uld (210 Haughty Goa'uld, 211 Ashrak Assassin) and
/// their lineup mirrors take set 4, EARLIEST LEGACY DATA under D-NR7.
/// TEST ONLY / NOT TESTED LIVE: set 4 is the staff pair, reached through the
/// Elec-ribbon weapon's client binding, not a Goa'uld boss special.
mod harset {
    use super::super::assert_set_for_templates;

    /// Revert proof: restoring set 5 or NULL on any of the four rows fails here.
    #[test]
    fn goauld_harset_rows_carry_set_4() {
        assert_set_for_templates(&[(210, 4), (211, 4), (1535, 4), (1536, 4)]);
    }

    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, pass, set_pools, spawn};
    use super::super::super::PLAYER;
    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// Ashrak Assassin (template 211, faction 10) at 8 m. It knows exactly
    /// [584, 710], never 592, and damages the player within four passes.
    /// Revert proof: set 5 on template 211 gives [711, 712] and fails the
    /// known-ability assertion.
    #[tokio::test]
    async fn live_db_ashrak_fights_with_set_4() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        const NPC: u32 = 340_321;
        let (tx, mut rx) = mpsc::channel(65_536);

        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 211, 8.0, 0.0);
        let _ = mgr.compute_aoi_changes();

        let mut known = Vec::new();
        let mut hurt = false;
        for _ in 0..4 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
            assert!(!known.contains(&592), "Ashrak knows {known:?}");
            let p = mgr.get_entity(PLAYER).unwrap();
            if p.stats.get(HEALTH).unwrap().cur < 1000 || p.stats.get(FOCUS).unwrap().cur < 1000 {
                hurt = true;
                break;
            }
        }
        known.sort_unstable();
        assert_eq!(known, vec![584, 710], "set 4 is the staff pair");
        assert!(hurt, "Ashrak never damaged the player in four passes");
    }
}
