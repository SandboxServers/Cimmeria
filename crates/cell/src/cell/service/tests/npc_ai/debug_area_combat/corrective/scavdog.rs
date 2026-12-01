//! The ScavDog Mob Strike presentation (NY-31, D-NY2, D-NY4). The dog's bite on
//! 1433 plays its own event set 1600 and sequence 3100 (`scavdog_events.sql`),
//! not the humanoid set 300. Evidence: `docs/reverse-engineering/findings/
//! scavdog-attack-binding.md`.

mod live_db {
    use std::time::Instant;

    use cimmeria_content_engine::chain::ChainEngine;
    use tokio::sync::mpsc;

    use super::super::super::live_db::{fight_space, set_pools, spawn};
    use super::super::super::PLAYER;
    use crate::cell::abilities::warmup_tick;
    use crate::cell::content::EngineEvents;
    use crate::cell::messages::CellToBaseMsg;
    use crate::cell::service::npc_ai::npc_ai_tick;
    use crate::cell::spawner::{
        load_event_set_sequences, load_npc_ability_presentation, load_spawn_templates,
    };
    use crate::mercury::method_idx;
    use crate::test_support::require_db_or_skip;

    /// The ScavDog (template 76) and its test entity id.
    const SCAV_DOG: u32 = 300_210;

    /// The seeded binding: `(76, 1433)` plays set 1600, whose Ability_End is
    /// sequence 3100. Revert proof: dropping either seed row fails one assert.
    #[tokio::test]
    async fn live_db_scavdog_mob_strike_binds_set_1600() {
        let pool = require_db_or_skip!();
        let presentation = load_npc_ability_presentation(&pool)
            .await
            .expect("npc_ability_presentation loads");
        assert_eq!(
            presentation.get(&(76, 1433)),
            Some(&1600),
            "the ScavDog's Mob Strike plays set 1600"
        );
        let sequences = load_event_set_sequences(&pool)
            .await
            .expect("event set sequences load");
        assert_eq!(
            sequences.get(&(1600, 1001)),
            Some(&3100),
            "set 1600's Ability_End is sequence 3100"
        );
    }

    /// The ScavDog (76) at 1.5 m bites with Mob Strike, and the first
    /// `onSequence` the player receives from the dog is sequence 3100, not the
    /// humanoid 346. Revert proof: dropping the `(76, 1433)` presentation row
    /// sends 346 and this fails.
    #[tokio::test]
    async fn live_db_scavdog_cast_sends_sequence_3100() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        mgr.sequence_map = load_event_set_sequences(&pool)
            .await
            .expect("event set sequences load");
        mgr.ability_presentation = load_npc_ability_presentation(&pool)
            .await
            .expect("npc_ability_presentation loads");
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, SCAV_DOG, 76, 1.5, 0.0);
        let _ = mgr.compute_aoi_changes();

        let (tx, mut rx) = mpsc::channel(65_536);
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);
        let mut sent: Vec<i32> = Vec::new();
        for _ in 0..3 {
            npc_ai_tick(&tx, &mut mgr, &events).await;
            // NM-A10: finish the turn the aim gate held
            crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(
                &tx, &mut mgr, &events,
            )
            .await;
            if let Some(pc) = mgr
                .get_entity_mut(SCAV_DOG)
                .and_then(|e| e.pending_cast.as_mut())
            {
                pc.fire_at = Instant::now();
            }
            warmup_tick(&tx, &mut mgr, &events).await;
            while let Ok(msg) = rx.try_recv() {
                if let CellToBaseMsg::WitnessEntityMethod {
                    witness_id,
                    entity_id,
                    method_index,
                    args,
                    ..
                } = msg
                {
                    if witness_id == PLAYER
                        && entity_id == SCAV_DOG
                        && method_index == method_idx::ON_SEQUENCE
                    {
                        sent.push(i32::from_le_bytes(args[..4].try_into().unwrap()));
                    }
                }
            }
            if !sent.is_empty() {
                break;
            }
        }
        assert_eq!(
            sent.first(),
            Some(&3100),
            "the ScavDog's bite plays sequence 3100, got {sent:?}"
        );
    }
}
