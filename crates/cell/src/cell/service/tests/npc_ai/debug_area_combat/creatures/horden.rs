//! The Horden (template 72, `DebugArea_NT_Horden`). D-NM12 (NM-D14a) removed its
//! spawns 14321 (Z13, `DebugArea_NT_Horden`) and 13310 (gallery) until its client
//! assets exist; the template keeps set 361 = {983 Bite} (NX-17, D-NX2), a
//! RECONSTRUCTED creature melee with no animation (G1), and these tests spawn it
//! directly.
mod live_db {
    use cimmeria_cell_world::cell::combat::combat_profile::{
        resolve_npc_combat_profile, CombatProfileSource, PlaceholderPolicy,
    };
    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, pass, set_pools, spawn};
    use super::super::super::PLAYER;
    use crate::cell::spawner::{load_spawn_templates, load_spawns_from_db};
    use crate::test_support::require_db_or_skip;

    /// Horden's template 72 holds set 361 alone: [983] resolves `ExplicitSet`
    /// under both placeholder policies. Revert
    /// proof: a NULL set on template 72 leaves the list empty, so this fails.
    #[tokio::test]
    async fn live_db_horden_picks_set_361() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let horden = templates.get(&72).expect("template 72 is seeded");
        assert_eq!(horden.ability_ids, vec![983], "set 361 is Bite alone");

        for policy in [
            PlaceholderPolicy::Legacy,
            PlaceholderPolicy::RequireWeaponEvidence,
        ] {
            let p = resolve_npc_combat_profile(&horden.ability_ids, None, policy);
            assert_eq!(p.source, CombatProfileSource::ExplicitSet, "{policy:?}");
            assert_eq!(p.abilities, vec![983], "{policy:?}");
        }
    }

    /// Horden at 2 m knows 983 and nothing else (never 592 Pistol Shot), and
    /// within eight passes its bite reaches the player. Revert proof: with
    /// template 72's set reverted, 983 is missing and the first check fails;
    /// with effect 1092's NVPs reverted, no damage lands; with its script
    /// reverted, the first hit lands on Health, so the Focus-first check fails.
    #[tokio::test]
    async fn live_db_horden_bites_never_592() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        const NPC: u32 = 300_720;
        let (tx, mut rx) = mpsc::channel(65_536);

        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 72, 2.0, 0.0);
        let _ = mgr.compute_aoi_changes();
        let mut hurt = false;
        for _ in 0..8 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            let known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
            assert!(known.contains(&983), "Horden lost Bite: {known:?}");
            assert!(known.iter().all(|&id| id == 983), "Horden knows {known:?}");
            let p = mgr.get_entity(PLAYER).unwrap();
            let (health, focus) = (
                p.stats.get(HEALTH).unwrap().cur,
                p.stats.get(FOCUS).unwrap().cur,
            );
            if focus < 1000 {
                assert_eq!(
                    health, 1000,
                    "MeleePhysicalDamage is Focus-gated: the bite lands on Focus first"
                );
                hurt = true;
                break;
            }
        }
        assert!(
            hurt,
            "Horden's bite never reached the player in eight passes"
        );
    }

    /// D-NM12 (NM-D14a): spawns 14321 and 13310 no longer load and no loaded
    /// spawn uses template 72, while templates 72 (Horden) and 1558 (its visual
    /// lineup copy, spawn 14018) still load. Revert proof: restoring either row
    /// from worknotes/removed-spawns.md fails the first check.
    #[tokio::test]
    async fn live_db_horden_spawns_removed() {
        let pool = require_db_or_skip!();
        for r in load_spawns_from_db(&pool).await.expect("spawns load") {
            assert!(
                r.spawn_id != 14321 && r.spawn_id != 13310,
                "Horden spawn {} loads (D-NM12)",
                r.spawn_id
            );
            assert_ne!(
                r.template_id, 72,
                "spawn {} places a Horden (D-NM12)",
                r.spawn_id
            );
        }
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        assert!(templates.contains_key(&72), "template 72 Horden is kept");
        assert!(
            templates.contains_key(&1558),
            "lineup template 1558 is kept"
        );
    }
}
