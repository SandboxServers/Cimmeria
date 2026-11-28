//! The Horden (template 72, `DebugArea_NT_Horden`, spawn 14321) and its gallery
//! spawn 13310. NX-17 gives Horden set 361 = {983 Bite} (D-NX2): a RECONSTRUCTED
//! creature melee with no animation (G1), so the bite is invisible on the
//! client. The gallery spawn stays neutral through its `aggression_override`.

mod live_db {
    use cimmeria_cell_world::cell::combat::combat_profile::{
        resolve_npc_combat_profile, CombatProfileSource, PlaceholderPolicy,
    };
    use cimmeria_entity::cell_entity::{AiState, MobAggression};
    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, pass, set_pools, spawn};
    use super::super::super::PLAYER;
    use super::super::{creature_row, CREATURE_SPAWNS, HORDEN_TAG};
    use crate::cell::spawner::{load_spawn_templates, load_spawns_from_db};
    use crate::test_support::require_db_or_skip;

    /// Horden's template 72 holds set 361 alone: [983] resolves `ExplicitSet`
    /// under both placeholder policies, and the Z13 row carries it. Revert
    /// proof: a NULL set on template 72 leaves the list empty, so this fails.
    #[tokio::test]
    async fn live_db_horden_picks_set_361() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let horden = templates.get(&72).expect("template 72 is seeded");
        assert_eq!(horden.ability_ids, vec![983], "set 361 is Bite alone");
        let rows: Vec<_> = load_spawns_from_db(&pool)
            .await
            .expect("spawns load")
            .into_iter()
            .filter(|r| CREATURE_SPAWNS.contains(&r.spawn_id))
            .collect();
        assert_eq!(creature_row(&rows, HORDEN_TAG).template_id, 72);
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

    /// The gallery Horden (spawn 13310) keeps its neutral override and never
    /// acquires aggro: a player two metres away, through three passes, is
    /// never on its threat list and takes no damage. Revert proof: dropping
    /// the override, or making the row aggressive, fails the first assertion
    /// or the threat check.
    #[tokio::test]
    async fn live_db_gallery_horden_stays_neutral() {
        let pool = require_db_or_skip!();
        let gallery = load_spawns_from_db(&pool)
            .await
            .expect("spawns load")
            .into_iter()
            .find(|r| r.spawn_id == 13310)
            .expect("gallery Horden 13310 loads");
        assert_eq!(gallery.template_id, 72, "13310 is a Horden");
        assert_eq!(gallery.aggression_override, Some(MobAggression::Neutral));
        const NPC: u32 = 300_731;
        let (tx, mut rx) = mpsc::channel(65_536);

        let mut mgr = fight_space(&pool, [gallery.x + 2.0, gallery.y, gallery.z]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        mgr.spawn_npc_from_record(NPC, &gallery).expect("spawn");
        crate::cell::service::npc_ai::force_ai_state(
            mgr.get_entity_mut(NPC).unwrap(),
            AiState::Idle,
        );
        let _ = mgr.compute_aoi_changes();
        for _ in 0..3 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            let e = mgr.get_entity(NPC).unwrap();
            assert!(!e.threat_list.contains_key(&PLAYER), "13310 aggroed");
        }
        let p = mgr.get_entity(PLAYER).unwrap();
        assert_eq!(p.stats.get(HEALTH).unwrap().cur, 1000, "no bite at 2 m");
    }
}
