//! NM-U14 (TEST ONLY / investigation, NOT TESTED LIVE): which `onSequence` sends the
//! server makes for the Bull Jaffa (template 82, set 390 {733 Fists Melee AA}, event
//! set 570 on the template). Player-reported 2026-12-07: it "raises its right hand in a
//! gesture resembling a rally or gathering signal when attacking" (addendum § 4.4).
//!
//! Template 82 also has an aggro row (set 792, event 1001 -> sequence 1845
//! `xSignalRally`), so the four candidate classes are told apart by the rows: (1) one
//! cue per engagement, (2) the cue repeating inside one engagement, (3) the attack
//! launch binding to 1845, (4) another sequence replacing the attack. This test only
//! prints the rows and asserts harness facts. Reverting the harness (not a runtime
//! change) is the only thing that fails it.

/// One ordered row.
#[derive(Debug, Clone, PartialEq)]
enum Row {
    /// A phase marker written by the harness.
    Phase(&'static str),
    /// The NPC launched 733 (seen as its cooldown starting), `dist` m from the player.
    Launch { ability: i32, dist: f32 },
    /// An `onSequence` reached the player: sequence id (args 0-3) and the InstanceId
    /// (the last 4 bytes; 0 for the aggro cue, which has no cast).
    Send {
        pass: u32,
        sequence: i32,
        cast: i32,
        after: i32,
    },
    /// A state-field update (`onStateFieldUpdate`) to the player, with the field.
    State { pass: u32, field: u32 },
}

mod live_db {
    use super::super::super::live_db::{fight_space, set_pools, spawn};
    use super::super::super::PLAYER;
    use super::Row;
    use cimmeria_content_engine::chain::ChainEngine;
    use cimmeria_entity::cell_entity::AiState;
    use tokio::sync::mpsc;

    use crate::cell::abilities::warmup_tick;
    use crate::cell::content::EngineEvents;
    use crate::cell::messages::CellToBaseMsg;
    use crate::cell::service::npc_ai::{npc_ai_tick, NpcAggroPresentation};
    use crate::cell::space_manager::SpaceManager;
    use crate::cell::spawner::{load_event_set_sequences, load_spawn_templates};
    use crate::mercury::method_idx::{ON_SEQUENCE, ON_STATE_FIELD_UPDATE};
    use crate::test_support::require_db_or_skip;

    const NPC: u32 = 0x7000_0082;
    const FIST: i32 = 733;

    /// Mutable harness state shared by the phases.
    struct Run {
        rows: Vec<Row>,
        pass: u32,
        cooling: bool,
        last_launch: i32,
    }

    /// One 100 ms pass: AI tick, aim finish, warmup, then drain the player's traffic.
    async fn step(
        run: &mut Run,
        mgr: &mut SpaceManager,
        tx: &mpsc::Sender<CellToBaseMsg>,
        rx: &mut mpsc::Receiver<CellToBaseMsg>,
        events: &EngineEvents<'_>,
    ) {
        run.pass += 1;
        npc_ai_tick(tx, mgr, events).await;
        crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(tx, mgr, events)
            .await;
        if let Some(pc) = mgr
            .get_entity_mut(NPC)
            .and_then(|e| e.pending_cast.as_mut())
        {
            pc.fire_at = std::time::Instant::now();
        }
        warmup_tick(tx, mgr, events).await;
        while let Ok(m) = rx.try_recv() {
            if let CellToBaseMsg::WitnessEntityMethod {
                witness_id: PLAYER,
                entity_id: NPC,
                method_index,
                args,
                ..
            } = m
            {
                if method_index == ON_SEQUENCE {
                    run.rows.push(Row::Send {
                        pass: run.pass,
                        sequence: i32::from_le_bytes(args[0..4].try_into().unwrap()),
                        cast: i32::from_le_bytes(args[args.len() - 4..].try_into().unwrap()),
                        after: run.last_launch,
                    });
                } else if method_index == ON_STATE_FIELD_UPDATE {
                    run.rows.push(Row::State {
                        pass: run.pass,
                        field: u32::from_le_bytes(args[0..4].try_into().unwrap()),
                    });
                }
            }
        }
        let cooling = mgr
            .get_entity(NPC)
            .is_some_and(|e| e.abilities.is_on_cooldown(FIST));
        if cooling && !run.cooling {
            let (p, n) = (
                mgr.get_entity(PLAYER).unwrap().position,
                mgr.get_entity(NPC).unwrap().position,
            );
            run.last_launch = FIST;
            run.rows.push(Row::Launch {
                ability: FIST,
                dist: (p.x - n.x).hypot(p.z - n.z),
            });
        }
        run.cooling = cooling;
        tokio::time::sleep(std::time::Duration::from_millis(100)).await;
    }

    /// NM-U14 TEST ONLY: spawn 82 at 2 m for 20 s, leash it, re-engage for 10 s. Prints
    /// every launch, `onSequence` and state-field row in order. Asserts only harness
    /// facts (spawn, aggro row, sequence, leash), never the defect.
    #[tokio::test]
    async fn live_db_bull_jaffa_attack_send_trace() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        mgr.sequence_map = load_event_set_sequences(&pool).await.expect("sequences");
        // The production loader fills the aggro table at startup; `fight_space` does not.
        mgr.resources.insert(NpcAggroPresentation(
            crate::cell::spawner::load_npc_aggro_presentation(&pool)
                .await
                .expect("aggro rows"),
        ));
        set_pools(&mut mgr, PLAYER, 1_000_000, 1_000_000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 82, 2.0, 0.0);
        let _ = mgr.compute_aoi_changes();
        let (tx, mut rx) = mpsc::channel(65_536);
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);
        let mut run = Run {
            rows: vec![Row::Phase("engage 1")],
            pass: 0,
            cooling: false,
            last_launch: -1,
        };

        for _ in 0..200 {
            step(&mut run, &mut mgr, &tx, &mut rx, &events).await;
        }
        let first_launches = run
            .rows
            .iter()
            .filter(|r| matches!(r, Row::Launch { .. }))
            .count();

        // Past the leash radius (50 + 5 hysteresis): move the NPC, keep the player beside it.
        run.rows
            .push(Row::Phase("leash: NPC moved 60 m from spawn"));
        let spawn_pos = mgr.get_entity(NPC).unwrap().spawn_position;
        let (sx, sz) = spawn_pos.map_or((2.0, 0.0), |p| (p.x, p.z));
        mgr.get_entity_mut(NPC).unwrap().position.x = sx + 60.0;
        mgr.get_entity_mut(PLAYER).unwrap().position.x = sx + 58.0;
        mgr.get_entity_mut(NPC).unwrap().position.z = sz;
        mgr.get_entity_mut(PLAYER).unwrap().position.z = sz;
        let mut leashed = false;
        for _ in 0..400 {
            step(&mut run, &mut mgr, &tx, &mut rx, &events).await;
            crate::cell::service::ticks::npc_movement_tick(&mut mgr);
            leashed |= mgr.get_entity(NPC).unwrap().ai_state() == AiState::Leashing;
            if leashed && mgr.get_entity(NPC).unwrap().ai_state() != AiState::Leashing {
                break;
            }
        }
        run.rows.push(Row::Phase("engage 2: player 2 m from NPC"));
        let n = mgr.get_entity(NPC).unwrap().position;
        mgr.get_entity_mut(PLAYER).unwrap().position.x = n.x - 2.0;
        mgr.get_entity_mut(PLAYER).unwrap().position.z = n.z;
        for _ in 0..100 {
            step(&mut run, &mut mgr, &tx, &mut rx, &events).await;
        }

        for r in &run.rows {
            eprintln!("NM-U14 {r:?}");
        }
        eprintln!("NM-U14 leashed={leashed} first_engagement_launches={first_launches}");
        assert!(mgr.get_entity(NPC).is_some(), "harness: the NPC spawned");
        let aggro = mgr.resources.get::<NpcAggroPresentation>();
        assert!(aggro.is_some_and(|p| p.0.get(&82) == Some(&(792, 1001))));
        assert!(mgr.sequence_map.contains_key(&(792, 1001)));
        assert!(leashed, "harness: the leash phase ran");
        assert!(
            first_launches > 0,
            "harness: the fight ran: {:#?}",
            run.rows
        );
    }
}
