//! TEST ONLY / investigation (NM-U06): is the Straegis Titan (template 79)
//! AI-active when a player stands 8, 20 and 40 m away? Addendum 7 section
//! 4.12 reported it "completely motionless". One row per AI pass: AI state,
//! target, abilities started, position delta, yaw delta, phase. The tests
//! print rows with `eprintln!` and assert harness facts only (the Titan
//! spawned and the passes ran), never the defect under study.
//!
//! The phase column is derived from Health (S while above half, D at half or
//! less): the `TitanState` extension is private to the combat crate. Every
//! pass is real time (2 s sleep), because movement integrates elapsed time.

mod live_db {
    use std::time::Duration;

    use cimmeria_content_engine::chain::ChainEngine;
    use cimmeria_entity::abilities::AbilityManager;
    use cimmeria_entity::stats::HEALTH;
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, set_pools, spawn};
    use super::super::super::PLAYER;
    use crate::cell::abilities::warmup_tick;
    use crate::cell::content::EngineEvents;
    use crate::cell::service::npc_ai::npc_ai_tick;
    use crate::cell::spawner::load_spawn_templates;
    use crate::test_support::require_db_or_skip;

    const TITAN: u32 = 300_301;
    const TEMPLATE: i32 = 79;
    /// Passes per distance: 10 x 2 s = 20 s of fight.
    const PASSES: usize = 10;

    /// One Titan, a player `metres` away, `PASSES` AI passes. Returns
    /// `(passes_run, total_launches, total_xz_moved_m)`.
    async fn lifecycle(pool: &sqlx::PgPool, metres: f32) -> (usize, usize, f32) {
        let templates = load_spawn_templates(pool).await.expect("templates load");
        let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 100_000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, TITAN, TEMPLATE, metres, 0.0);
        let _ = mgr.compute_aoi_changes();
        let (tx, mut rx) = mpsc::channel(65_536);
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);
        let (mut launches, mut moved, mut ran) = (0usize, 0.0f32, 0usize);
        for pass in 0..PASSES {
            let (p0, y0) = {
                let e = mgr.get_entity(TITAN).expect("the Titan exists");
                (e.position, e.direction.y)
            };
            npc_ai_tick(&tx, &mut mgr, &events).await;
            super::super::super::aim::finish_aim(&tx, &mut mgr, &events).await;
            if let Some(pc) = mgr
                .get_entity_mut(TITAN)
                .and_then(|e| e.pending_cast.as_mut())
            {
                pc.fire_at = std::time::Instant::now();
            }
            warmup_tick(&tx, &mut mgr, &events).await;
            let mut msgs = 0usize;
            while rx.try_recv().is_ok() {
                msgs += 1;
            }
            let e = mgr.get_entity_mut(TITAN).expect("the Titan exists");
            let mut started: Vec<i32> = e
                .abilities
                .known_ability_ids()
                .into_iter()
                .filter(|&a| e.abilities.is_on_cooldown(a))
                .collect();
            started.sort_unstable();
            e.abilities = AbilityManager::with_abilities(&e.abilities.known_ability_ids());
            let (dx, dz) = (e.position.x - p0.x, e.position.z - p0.z);
            let phase = e
                .stats
                .get(HEALTH)
                .map_or("?", |h| if h.cur * 2 <= h.max { "D" } else { "S" });
            eprintln!(
                "NM-U06 dist={metres} pass={pass} state={:?} target={:?} started={started:?} \
                 msgs={msgs} dpos=({dx:.2},{dz:.2}) dyaw={:.3} phase={phase}",
                e.ai_state(),
                e.current_target_id,
                e.direction.y - y0,
            );
            launches += started.len();
            moved += dx.hypot(dz);
            ran += 1;
            tokio::time::sleep(Duration::from_secs(2)).await;
        }
        (ran, launches, moved)
    }

    /// TEST ONLY / investigation (NM-U06); asserts no behaviour. Reverting
    /// the harness removes the rows; no runtime change exists to revert.
    #[tokio::test]
    async fn live_db_titan_lifecycle_rows_at_8_20_40m() {
        let pool = require_db_or_skip!();
        for metres in [8.0, 20.0, 40.0] {
            let (ran, launches, moved) = lifecycle(&pool, metres).await;
            eprintln!(
                "NM-U06 summary dist={metres} passes={ran} launches={launches} moved_m={moved:.2}"
            );
            assert_eq!(ran, PASSES, "the harness ran every pass at {metres} m");
            if metres == 8.0 {
                assert!(launches > 0, "the harness drove at least one launch at 8 m");
            }
        }
    }
}
