//! The ScavDog Mob Strike presentation (NY-31, D-NY2, D-NY4), moved onto the
//! one-shot route by NM-C14a. The dog's bite on 1433 plays its own event set 1624
//! and sequence 3134 (`creature_v2_events.sql`), not the humanoid set 300. Evidence:
//! `docs/reverse-engineering/findings/scavdog-attack-binding.md`.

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
    /// The Kismet route of the one-shot sequences (NM-C14a).
    const ONE_SHOT_KIS: &str = "KIS-abilities_human.KIS-superAbilityGeneral";

    /// Sequence `sequence_id` is the one-shot route: event 1001 runs the Kismet
    /// route, and its NVPs are exactly `animMode`, `oneShotAnim` and
    /// `one_shot_anim` in seed order, the last two naming `anim`. Revert proof:
    /// dropping the sequence row or any of the three NVPs fails here.
    async fn assert_one_shot_sequence(pool: &sqlx::PgPool, sequence_id: i32, anim: &str) {
        let seqs: Vec<(i32, String)> = sqlx::query_as(
            "SELECT event_id, kismet_script_name FROM resources.sequences \
             WHERE sequence_id = $1",
        )
        .bind(sequence_id)
        .fetch_all(pool)
        .await
        .expect("sequence query");
        assert_eq!(
            seqs,
            vec![(1001, ONE_SHOT_KIS.to_owned())],
            "sequence {sequence_id} is the Ability_End route"
        );
        let nvps: Vec<(String, String)> = sqlx::query_as(
            "SELECT name, value FROM resources.sequences_nvp \
             WHERE sequence_id = $1 ORDER BY ctid",
        )
        .bind(sequence_id)
        .fetch_all(pool)
        .await
        .expect("sequence NVP query");
        assert_eq!(
            nvps,
            vec![
                ("animMode".to_owned(), "1".to_owned()),
                ("oneShotAnim".to_owned(), anim.to_owned()),
                ("one_shot_anim".to_owned(), anim.to_owned()),
            ],
            "sequence {sequence_id} has exactly the three one-shot NVPs"
        );
    }

    /// The seeded binding: `(76, 1433)` plays set 1624, whose Ability_End is
    /// sequence 3134 with the sAttack1 route (NM-C14a). Revert proof: restoring
    /// the 1600 presentation row fails the first assert.
    #[tokio::test]
    async fn live_db_scavdog_mob_strike_binds_set_1624() {
        let pool = require_db_or_skip!();
        let presentation = load_npc_ability_presentation(&pool)
            .await
            .expect("npc_ability_presentation loads");
        assert_eq!(
            presentation.get(&(76, 1433)),
            Some(&1624),
            "the ScavDog's Mob Strike plays set 1624"
        );
        let sequences = load_event_set_sequences(&pool)
            .await
            .expect("event set sequences load");
        assert_eq!(
            sequences.get(&(1624, 1001)),
            Some(&3134),
            "set 1624's Ability_End is sequence 3134"
        );
        assert_one_shot_sequence(&pool, 3134, "sAttack1").await;
    }

    /// The seeded binding: `(73, 1433)` plays set 1625, whose Ability_End is
    /// sequence 3135 with the sMAttack1 route (NM-C14a). Revert proof: restoring
    /// the 1612 presentation row fails the first assert.
    #[tokio::test]
    async fn live_db_lenny_mob_strike_binds_set_1625() {
        let pool = require_db_or_skip!();
        let presentation = load_npc_ability_presentation(&pool)
            .await
            .expect("npc_ability_presentation loads");
        assert_eq!(
            presentation.get(&(73, 1433)),
            Some(&1625),
            "the Lenny's Mob Strike plays set 1625"
        );
        let sequences = load_event_set_sequences(&pool)
            .await
            .expect("event set sequences load");
        assert_eq!(
            sequences.get(&(1625, 1001)),
            Some(&3135),
            "set 1625's Ability_End is sequence 3135"
        );
        assert_one_shot_sequence(&pool, 3135, "sMAttack1").await;
    }

    /// The ScavDog (76) at 1.5 m bites with Mob Strike, and the first
    /// `onSequence` the player receives from the dog is sequence 3134, not the
    /// humanoid 346. Revert proof: dropping the `(76, 1433)` presentation row
    /// sends 346 and this fails.
    #[tokio::test]
    async fn live_db_scavdog_cast_sends_sequence_3134() {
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
            Some(&3134),
            "the ScavDog's bite plays sequence 3134, got {sent:?}"
        );
    }

    /// The ScavDog (template 76) runs at 8.125 m/s: `move_speed` is 0.8125
    /// world units per 100 ms tick (D-NM58, D-NM65, RECONSTRUCTED). Revert
    /// proof: restoring the NULL seed value reads `None` and fails the assert
    /// (the runtime then falls back to 0.6, 6.0 m/s).
    /// TEST ONLY / NOT TESTED LIVE.
    #[tokio::test]
    async fn live_db_scavdog_move_speed_is_0_8125() {
        let pool = require_db_or_skip!();
        let speed: Option<f32> = sqlx::query_scalar(
            "SELECT move_speed FROM resources.entity_templates WHERE template_id = $1",
        )
        .bind(76_i32)
        .fetch_one(&pool)
        .await
        .expect("ScavDog template row loads");
        let speed = speed.expect("ScavDog move_speed is seeded, not NULL");
        assert!(
            (speed - 0.8125).abs() < 1e-6,
            "ScavDog move_speed is 0.8125 (8.125 m/s), got {speed}"
        );
    }
}
