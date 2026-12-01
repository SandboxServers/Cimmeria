//! NY-22a: an NPC's ranged cast reaches the player with the
//! `getAmmoType=false` NVP, so the Kismet chain skips `SeqAct_GetAmmoType`.

mod live_db {
    use super::super::super::live_db::{fight_space, set_pools, spawn};
    use super::super::super::PLAYER;
    use cimmeria_content_engine::chain::ChainEngine;
    use tokio::sync::mpsc;

    use crate::cell::abilities::warmup_tick;
    use crate::cell::content::EngineEvents;
    use crate::cell::messages::CellToBaseMsg;
    use crate::cell::service::npc_ai::npc_ai_tick;
    use crate::cell::spawner::{load_event_set_sequences, load_spawn_templates};
    use crate::mercury::method_idx::ON_SEQUENCE;
    use crate::test_support::require_db_or_skip;

    /// The `onSequence` args the player is sent for `npc_id`, found over at
    /// most six passes. Each pass is one AI tick and a warmup tick fired at
    /// once; every message is kept until the sequence shows up.
    async fn first_sequence_args(
        pool: &sqlx::PgPool,
        watcher: [f32; 3],
        template_id: i32,
        npc_id: u32,
        x: f32,
    ) -> Vec<u8> {
        let templates = load_spawn_templates(pool).await.expect("templates load");
        let mut mgr = fight_space(pool, watcher).await;
        mgr.sequence_map = load_event_set_sequences(pool)
            .await
            .expect("sequences load");
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(
            &mut mgr,
            &templates,
            npc_id,
            template_id,
            watcher[0] + x,
            watcher[2],
        );
        let _ = mgr.compute_aoi_changes();

        let (tx, mut rx) = mpsc::channel(65_536);
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);
        let mut seen = Vec::new();
        for _ in 0..6 {
            npc_ai_tick(&tx, &mut mgr, &events).await;
            // NM-A10: finish the turn the aim gate held
            crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(
                &tx, &mut mgr, &events,
            )
            .await;
            if let Some(pc) = mgr
                .get_entity_mut(npc_id)
                .and_then(|e| e.pending_cast.as_mut())
            {
                pc.fire_at = std::time::Instant::now();
            }
            warmup_tick(&tx, &mut mgr, &events).await;
            while let Ok(m) = rx.try_recv() {
                seen.push(m);
            }
            let found = seen.iter().find_map(|m| match m {
                CellToBaseMsg::WitnessEntityMethod {
                    witness_id: PLAYER,
                    entity_id,
                    method_index: ON_SEQUENCE,
                    args,
                    ..
                } if *entity_id == npc_id => Some(args.clone()),
                _ => None,
            });
            if let Some(args) = found {
                return args;
            }
        }
        panic!("no onSequence reached the player for NPC {npc_id}: {seen:#?}");
    }

    /// The Nid Guard (24) at 12 m, and again at 12 m in a second fight space
    /// (the spec's Jaffa Guard 1380 is melee only, and the Cellblock Guard 1
    /// sent no sequence in six passes): each one's first sequence reaching the
    /// player is the 66-byte NPC layout carrying `getAmmoType`. Reverting the
    /// `sequence.rs` call to the plain 26-byte packer fails both.
    #[tokio::test]
    async fn live_db_z12_ranged_fx_npc_casts_carry_get_ammo_type() {
        let pool = require_db_or_skip!();
        let get_ammo_type: Vec<u8> = "getAmmoType"
            .encode_utf16()
            .flat_map(u16::to_le_bytes)
            .collect();

        for (watcher, template_id, npc_id, x) in [
            ([0.0, 0.0, 0.0], 24, 300_011, 12.0),
            ([6.0, 0.0, -40.0], 24, 300_012, 12.0),
        ] {
            let args = first_sequence_args(&pool, watcher, template_id, npc_id, x).await;
            assert_eq!(
                args.len(),
                66,
                "template {template_id}: an NPC onSequence with one NVP is 66 bytes"
            );
            assert!(
                args.windows(get_ammo_type.len())
                    .any(|w| w == get_ammo_type.as_slice()),
                "template {template_id}: the NPC cast must carry getAmmoType"
            );
        }
    }
}
