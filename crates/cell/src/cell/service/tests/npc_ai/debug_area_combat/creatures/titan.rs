//! NX-16: the Straegis Titan (template 79, spawn 14320) fights with its own
//! kit, set 360 (NX-13, `titan_set.rs`). These tests run the live AI and
//! warmup ticks and read what the Titan starts, so they check its casts, not
//! only the rows it holds. Every kit value is RECONSTRUCTED (README F7).

mod live_db {
    use cimmeria_content_engine::chain::ChainEngine;
    use cimmeria_entity::abilities::AbilityManager;
    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, set_pools, spawn};
    use super::super::super::PLAYER;
    use crate::cell::abilities::warmup_tick;
    use crate::cell::content::EngineEvents;
    use crate::cell::messages::CellToBaseMsg;
    use crate::cell::service::npc_ai::npc_ai_tick;
    use crate::cell::space_manager::SpaceManager;
    use crate::cell::spawner::{load_event_set_sequences, load_spawn_templates};
    use crate::mercury::method_idx::ON_SEQUENCE;
    use crate::test_support::require_db_or_skip;

    /// The Titan kit (set 360): melee 3500, ranged 3501, tasker 3502 and
    /// phase-two 3503 (`titan_kit.rs`).
    const KIT: [i32; 4] = [3500, 3501, 3502, 3503];
    /// The Titan's entity id in these fights.
    const TITAN: u32 = 300_300;
    /// The Straegis Titan's spawn template (spawn 14320).
    const TEMPLATE: i32 = 79;
    /// Ticks a test waits for a cast before it gives up.
    const LIMIT: usize = 40;

    /// A Titan fight with the Titan `metres` from a connected player. Both
    /// hold 1000 Health and Focus, on the seeded kit.
    async fn titan_fight(pool: &sqlx::PgPool, metres: f32) -> SpaceManager {
        let templates = load_spawn_templates(pool).await.expect("templates load");
        let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, TITAN, TEMPLATE, metres, 0.0);
        let _ = mgr.compute_aoi_changes();
        mgr
    }

    // A copy of `live_db::pass` that returns what the Titan started: `pass` returns nothing, and these tests read the casts.
    /// One AI tick and its warmup, as `pass` runs them. Returns the ability ids
    /// the Titan started on this tick and the messages it queued. Its
    /// cooldowns then clear, so the next tick can start any kit ability again.
    async fn step(
        mgr: &mut SpaceManager,
        tx: &mpsc::Sender<CellToBaseMsg>,
        rx: &mut mpsc::Receiver<CellToBaseMsg>,
    ) -> (Vec<i32>, Vec<CellToBaseMsg>) {
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);
        npc_ai_tick(tx, mgr, &events).await;
        // NM-A10: finish the turn the aim gate held
        crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(tx, mgr, &events)
            .await;
        if let Some(pc) = mgr
            .get_entity_mut(TITAN)
            .and_then(|e| e.pending_cast.as_mut())
        {
            pc.fire_at = std::time::Instant::now();
        }
        warmup_tick(tx, mgr, &events).await;
        let mut msgs = Vec::new();
        while let Ok(m) = rx.try_recv() {
            msgs.push(m);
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
        (started, msgs)
    }

    /// Steps until the Titan starts a cast, up to `LIMIT` ticks, and returns
    /// that tick's starts and messages.
    async fn step_to_cast(
        mgr: &mut SpaceManager,
        tx: &mpsc::Sender<CellToBaseMsg>,
        rx: &mut mpsc::Receiver<CellToBaseMsg>,
    ) -> Option<(Vec<i32>, Vec<CellToBaseMsg>)> {
        for _ in 0..LIMIT {
            let (started, msgs) = step(mgr, tx, rx).await;
            if !started.is_empty() {
                return Some((started, msgs));
            }
        }
        None
    }

    /// True when `m` is the Titan's `onSequence` carrying `sequence_id`. The
    /// id is the first four argument bytes, a little-endian i32 (`sequence.rs`).
    fn is_titan_sequence(m: &CellToBaseMsg, sequence_id: i32) -> bool {
        match m {
            CellToBaseMsg::EntityMethodCall {
                entity_id,
                method_index,
                args,
            }
            | CellToBaseMsg::WitnessEntityMethod {
                entity_id,
                method_index,
                args,
                ..
            } => {
                *entity_id == TITAN
                    && *method_index == ON_SEQUENCE
                    && args.get(..4) == Some(sequence_id.to_le_bytes().as_slice())
            }
            _ => false,
        }
    }

    /// The Titan aggroes a test player at 2 m and keeps casting: over six
    /// starts, every one is in its kit, 3500-3503, and 592 never starts.
    /// Revert proof: with NX-13 reverted the row is empty or holds 592, so the
    /// Titan starts nothing from the kit and this fails.
    #[tokio::test]
    async fn live_db_titan_fights_with_its_own_kit() {
        let pool = require_db_or_skip!();
        let mut mgr = titan_fight(&pool, 2.0).await;
        let (tx, mut rx) = mpsc::channel(65_536);
        let mut casts = Vec::new();
        for _ in 0..LIMIT {
            casts.extend(step(&mut mgr, &tx, &mut rx).await.0);
            if casts.len() >= 6 {
                break;
            }
        }
        assert!(casts.len() >= 6, "the Titan starts casts: {casts:?}");
        assert!(
            !casts.contains(&592),
            "the Titan never casts 592: {casts:?}"
        );
        assert!(
            casts.iter().all(|a| KIT.contains(a)),
            "every cast is in its kit: {casts:?}"
        );
    }

    /// At 2 m the first cast is the melee 3500; at 12 m, outside the 3 m melee
    /// reach and inside the 18 m default aggro radius, it is the ranged 3501.
    /// (20 m is outside aggro, so the Titan would never cast there.) Revert
    /// proof: with NX-13 reverted no cast starts, so the `expect` on each
    /// fight fails.
    #[tokio::test]
    async fn live_db_titan_melee_in_reach_ranged_outside() {
        let pool = require_db_or_skip!();
        let (tx, mut rx) = mpsc::channel(65_536);
        for (metres, want) in [(2.0, 3500), (12.0, 3501)] {
            let mut mgr = titan_fight(&pool, metres).await;
            let (started, _) = step_to_cast(&mut mgr, &tx, &mut rx)
                .await
                .unwrap_or_else(|| panic!("the Titan casts nothing at {metres} m"));
            assert_eq!(started[0], want, "first cast at {metres} m");
        }
    }

    /// Below half health the tasker (3502) is the Titan's to hold. The
    /// selector takes the lowest ready id, so the Titan is limited to 3502 and
    /// 3503 here (else the ranged 3501 always wins). At full health six ticks
    /// start neither 3502 nor 3503; once Health is at 40% of max, six more
    /// ticks start 3502. Revert proof: a tasker row with no phase gate starts
    /// 3502 at full health, and the first assertion fails.
    #[tokio::test]
    async fn live_db_titan_holds_tasker_until_half_health() {
        let pool = require_db_or_skip!();
        let mut mgr = titan_fight(&pool, 12.0).await;
        mgr.get_entity_mut(TITAN)
            .expect("the Titan exists")
            .abilities = AbilityManager::with_abilities(&[3502, 3503]);
        let (tx, mut rx) = mpsc::channel(65_536);
        let mut full = Vec::new();
        for _ in 0..6 {
            full.extend(step(&mut mgr, &tx, &mut rx).await.0);
        }
        assert!(
            !full.contains(&3502) && !full.contains(&3503),
            "at full health the Titan starts {full:?}"
        );

        let titan = mgr.get_entity(TITAN).expect("the Titan exists");
        let max = titan.stats.get(HEALTH).expect("health").max;
        let focus = titan.stats.get(FOCUS).expect("focus").cur;
        // Current Health only: `set_pools` would also reset the max to 40%.
        let e = mgr.get_entity_mut(TITAN).expect("the Titan exists");
        e.stats
            .get_mut(HEALTH)
            .expect("health")
            .update(0, max * 2 / 5, max);
        e.stats
            .get_mut(FOCUS)
            .expect("focus")
            .update(0, focus, focus.max(1));
        let mut hurt = Vec::new();
        for _ in 0..6 {
            hurt.extend(step(&mut mgr, &tx, &mut rx).await.0);
        }
        assert!(
            hurt.contains(&3502),
            "at 40% health the Titan starts {hurt:?}"
        );
    }

    /// A 3500 cast starts sequence 3030, the Ability sequence of event set 1550
    /// (`straegis_titan_events.sql`): its `onSequence` argument carries 3030.
    /// Revert proof: pointing 3500 at another event set sends that set's
    /// sequence instead, so no 3030 is sent and this fails.
    #[tokio::test]
    async fn live_db_titan_sends_its_sequences() {
        let pool = require_db_or_skip!();
        let mut mgr = titan_fight(&pool, 2.0).await;
        mgr.sequence_map = load_event_set_sequences(&pool)
            .await
            .expect("sequence map loads");
        let (tx, mut rx) = mpsc::channel(65_536);
        for _ in 0..LIMIT {
            let (started, msgs) = step(&mut mgr, &tx, &mut rx).await;
            if started.contains(&3500) {
                assert!(
                    msgs.iter().any(|m| is_titan_sequence(m, 3030)),
                    "the 3500 cast sends no onSequence for 3030"
                );
                return;
            }
        }
        panic!("the Titan never started 3500");
    }
}
