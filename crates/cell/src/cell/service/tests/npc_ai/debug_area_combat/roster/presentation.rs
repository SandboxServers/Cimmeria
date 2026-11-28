//! NR-27a and NR-27b (D-NY4): the V2 creature attack presentation. The Carnosaur
//! (template 71) and the Rhinolion (template 75) play their own attack set, not the
//! humanoid set 300, and the player receives that set's sequence. Each test runs
//! against the seeded `npc_ability_presentation` and `creature_v2_events` rows.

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

    /// The Carnosaur spawned for the creature presentation tests.
    const CARNOSAUR: u32 = 340_270;
    /// The Rhinolion spawned for the creature presentation tests.
    const RHINOLION: u32 = 340_271;

    /// The first `onSequence` id the player receives from `npc_id`, over at
    /// most six passes (an AI tick, then a warmup tick fired at once).
    async fn first_sequence(
        pool: &sqlx::PgPool,
        template_id: i32,
        npc_id: u32,
        x: f32,
        stationary: bool,
    ) -> Option<i32> {
        let mut templates = load_spawn_templates(pool).await.expect("templates load");
        if stationary {
            templates
                .get_mut(&template_id)
                .expect("template seeded")
                .is_stationary = true;
        }
        let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
        mgr.sequence_map = load_event_set_sequences(pool)
            .await
            .expect("event set sequences load");
        mgr.ability_presentation = load_npc_ability_presentation(pool)
            .await
            .expect("npc_ability_presentation loads");
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, npc_id, template_id, x, 0.0);
        let _ = mgr.compute_aoi_changes();

        let (tx, mut rx) = mpsc::channel(65_536);
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);
        let mut sent: Vec<i32> = Vec::new();
        for _ in 0..6 {
            npc_ai_tick(&tx, &mut mgr, &events).await;
            if let Some(pc) = mgr
                .get_entity_mut(npc_id)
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
                        && entity_id == npc_id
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
        sent.first().copied()
    }

    /// Event set 1610 (Carnosaur Bite) and 1611 (Rhinolion Mob Strike) both
    /// resolve their Ability_End event 1001 to their own sequence, 3120 and 3121.
    #[tokio::test]
    async fn live_db_creature_v2_sets_resolve() {
        let pool = require_db_or_skip!();
        let sequences = load_event_set_sequences(&pool)
            .await
            .expect("event set sequences load");
        assert_eq!(
            sequences.get(&(1610, 1001)),
            Some(&3120),
            "set 1610's Ability_End is sequence 3120"
        );
        assert_eq!(
            sequences.get(&(1611, 1001)),
            Some(&3121),
            "set 1611's Ability_End is sequence 3121"
        );
    }

    /// The Carnosaur (71) at 1.5 m bites, and the first `onSequence` the player
    /// receives from it is sequence 3120, not the humanoid 346. Revert proof:
    /// dropping the `(71, 983)` presentation row sends 346 and this fails.
    #[tokio::test]
    async fn live_db_carnosaur_bite_sends_sequence_3120() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 71, CARNOSAUR, 1.5, false).await,
            Some(3120),
            "the Carnosaur's Bite plays sequence 3120"
        );
    }

    /// The Rhinolion (75) at 1.5 m strikes with Mob Strike, and the first
    /// `onSequence` the player receives from it is sequence 3121, not 346.
    #[tokio::test]
    async fn live_db_rhinolion_strike_sends_sequence_3121() {
        let pool = require_db_or_skip!();
        assert_eq!(
            first_sequence(&pool, 75, RHINOLION, 1.5, false).await,
            Some(3121),
            "the Rhinolion's Mob Strike plays sequence 3121"
        );
    }
}
