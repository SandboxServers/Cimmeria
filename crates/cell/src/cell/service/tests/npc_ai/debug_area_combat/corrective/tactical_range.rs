//! NY-26 (D-NY3, RECONSTRUCTED: the legacy had no rule): a ranged NPC holds its
//! band while its ranged ability cools, instead of closing to swing its melee.
//! The Jaffa Guard (1380, set 4) is the live subject; 584 is ranged, 710 melee.

mod live_db {
    use super::super::super::live_db::{fight_space, set_pools, spawn};
    use super::super::super::PLAYER;
    use cimmeria_content_engine::chain::ChainEngine;
    use tokio::sync::mpsc;

    use crate::cell::abilities::warmup_tick;
    use crate::cell::combat::BSF_IN_COMBAT;
    use crate::cell::content::EngineEvents;
    use crate::cell::service::npc_ai::npc_ai_tick;
    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    /// The sentinel id of the Jaffa Guard every test here spawns.
    const NPC: u32 = 0x7000_0001;

    /// One live tick: an AI tick, the cast it started fired at once, then the
    /// outbound messages drained. Cooldowns are not cleared (no `pass`).
    macro_rules! live_tick {
        ($mgr:expr, $tx:expr, $rx:expr, $events:expr) => {{
            npc_ai_tick(&$tx, &mut $mgr, &$events).await;
            // NM-A10: finish the turn the aim gate held
            crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(
                &$tx, &mut $mgr, &$events,
            )
            .await;
            if let Some(pc) = $mgr
                .get_entity_mut(NPC)
                .and_then(|e| e.pending_cast.as_mut())
            {
                pc.fire_at = std::time::Instant::now();
            }
            warmup_tick(&$tx, &mut $mgr, &$events).await;
            while $rx.try_recv().is_ok() {}
        }};
    }

    /// D-NY3 (NY-26): once the Jaffa Guard aggroes at 15 m with its ranged
    /// auto-attack (584) cooling, it holds its band rather than closing to swing
    /// the staff (710). Revert proof: restoring the pre-NY-26 fallback at
    /// `ability_select.rs` fails the selector assertion at the end (`None` vs
    /// `Some(710)`); the movement assertions pass either way within 5 ticks and
    /// only guard against a regression that moves the NPC.
    #[tokio::test]
    async fn live_db_tactical_range_jaffa_holds_while_584_cools() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 1380, 15.0, 0.0);
        let _ = mgr.compute_aoi_changes();

        let (tx, mut rx) = mpsc::channel(65_536);
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);

        let mut aggroed = false;
        for _ in 0..4 {
            live_tick!(mgr, tx, rx, events);
            if mgr
                .get_entity(NPC)
                .is_some_and(|e| e.state_field & BSF_IN_COMBAT != 0)
            {
                aggroed = true;
                break;
            }
        }
        assert!(
            aggroed,
            "the Jaffa Guard at 15 m must aggro within four ticks"
        );

        let start = mgr
            .get_entity(NPC)
            .expect("the Jaffa Guard exists")
            .position;
        mgr.get_entity_mut(NPC)
            .expect("the Jaffa Guard exists")
            .abilities
            .start_ability_cooldown(584, std::time::Duration::from_secs(60));
        for _ in 0..5 {
            live_tick!(mgr, tx, rx, events);
        }

        let npc = mgr.get_entity(NPC).expect("the Jaffa Guard exists");
        let moved = (npc.position.x - start.x).hypot(npc.position.z - start.z);
        assert!(
            moved <= 1.0,
            "with 584 cooling at 15 m the Jaffa Guard must hold its band; it moved {moved:.2} m"
        );
        assert!(
            !npc.abilities.is_on_cooldown(710),
            "the staff melee (710) must not start at 15 m while 584 cools"
        );

        // The selector itself must hold at the NPC's distance from the player;
        // the movement above is too slow to show a closing NPC on its own.
        let player = mgr.get_entity(PLAYER).expect("the player exists").position;
        let dist = (npc.position.x - player.x).hypot(npc.position.z - player.z);
        assert_eq!(
            crate::cell::service::npc_ai::choose_npc_ability_within_reach(
                NPC,
                &mgr,
                dist,
                crate::cell::combat::NPC_ATTACK_RANGE,
            ),
            None,
            "D-NY3: at {dist:.2} m the cooling ranged ability must hold the NPC's band"
        );
    }

    /// D-NY3 (NY-26): with 584 ready at 15 m the Jaffa Guard fires its ranged
    /// auto-attack, not the melee swing.
    #[tokio::test]
    async fn live_db_tactical_range_jaffa_fires_584_when_ready() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 1380, 15.0, 0.0);
        let _ = mgr.compute_aoi_changes();

        let (tx, mut rx) = mpsc::channel(65_536);
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);

        for _ in 0..4 {
            live_tick!(mgr, tx, rx, events);
            if mgr
                .get_entity(NPC)
                .is_some_and(|e| e.abilities.is_on_cooldown(584) || e.abilities.is_on_cooldown(710))
            {
                break;
            }
        }

        let npc = mgr.get_entity(NPC).expect("the Jaffa Guard exists");
        assert!(
            npc.abilities.is_on_cooldown(584),
            "the Jaffa Guard at 15 m with 584 ready must fire its ranged auto-attack"
        );
        assert!(
            !npc.abilities.is_on_cooldown(710),
            "the staff melee (710) must not start at 15 m"
        );
    }

    /// D-NY3 leaves D-NC4 alone: inside `NPC_MELEE_RANGE` (2 m) the Jaffa Guard
    /// still swings its staff (710) before its ranged auto-attack.
    #[tokio::test]
    async fn live_db_tactical_range_jaffa_swings_inside_melee_reach() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 1380, 2.0, 0.0);
        let _ = mgr.compute_aoi_changes();

        let (tx, mut rx) = mpsc::channel(65_536);
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);

        for _ in 0..4 {
            live_tick!(mgr, tx, rx, events);
            if mgr
                .get_entity(NPC)
                .is_some_and(|e| e.abilities.is_on_cooldown(584) || e.abilities.is_on_cooldown(710))
            {
                break;
            }
        }

        let npc = mgr.get_entity(NPC).expect("the Jaffa Guard exists");
        assert!(
            npc.abilities.is_on_cooldown(710),
            "the Jaffa Guard at 2 m must swing its staff melee (710)"
        );
        assert!(
            !npc.abilities.is_on_cooldown(584),
            "the ranged auto-attack (584) must not be the one started at 2 m"
        );
    }
}
