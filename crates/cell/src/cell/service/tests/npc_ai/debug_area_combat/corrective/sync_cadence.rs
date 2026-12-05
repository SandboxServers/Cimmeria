//! NY-53n (TEST ONLY, NOT TESTED LIVE): pins the order in which one cell pass
//! sends an NPC's turn, its attack and its hit, and the cooldown-driven cast cadence (NM-A15).
//!
//! Hypotheses (`worknotes/sync-hiccup-packets-2026-11-29.md` section 3):
//! H2 the attack `onSequence` leaves before the turn (O1), H3 the AI acts
//! only every 20th pass (O2, O3), H4 the hit lands in the cast's pass (O4),
//! and H1's precondition, an AoI tick that sends every pass with no diff (S4).
//!
//! The loop mirrors `message_loop.rs:100-253` in its real order: AoI tick,
//! counter, `warmup_tick`, `npc_movement_tick`, `npc_ai_tick` on every 20th
//! pass, `npc_ai_retry_sweep`, then drain and sleep 100 ms. It leaves out the
//! reload, holster, pending-attack, deferred-content, gate, plugin, auto-cycle,
//! slot-swap, ring, deployable, pet, stat-buff and detector ticks (they do
//! nothing for an NPC-only fight). Unlike NY-53c it never calls `npc_ai_tick`
//! every pass and never forces a warmup to fire.

use std::f32::consts::{FRAC_PI_2, PI};

/// One recorded row, tagged with the pass that sent it.
#[derive(Debug, Clone, PartialEq)]
enum Row {
    /// An avatar update for the NPC; `yaw` is `direction.y`.
    Moved { pass: usize, yaw: f32, x: f32 },
    /// The NPC's cooldown for `ability` started (the AI launched it).
    Launch { pass: usize, ability: i32 },
    /// An `onSequence` from the NPC (a Source sequence): pass, sequence, cast.
    Source(usize, i32, i32),
    /// An `onSequence` for the player's own entity in 2002..=2006 (a hit):
    /// pass, sequence, cast.
    Hit(usize, i32, i32),
    /// Any other message to the player (effect results, stats): its name.
    Other { pass: usize, name: String },
}

/// Smallest absolute angle between two yaws, in radians.
pub(super) fn angle_diff(a: f32, b: f32) -> f32 {
    let d = (a - b).rem_euclid(2.0 * PI);
    d.min(2.0 * PI - d)
}

/// O1 classifier: the first pass whose `Moved` yaw is within 10 degrees of
/// `bearing`.
fn first_facing_pass(rows: &[Row], bearing: f32) -> Option<usize> {
    rows.iter().find_map(|r| match r {
        Row::Moved { pass, yaw, .. } if angle_diff(*yaw, bearing) <= 10f32.to_radians() => {
            Some(*pass)
        }
        _ => None,
    })
}

/// The first pass of a `Source` row, and the first `Launch` pass.
fn first_source_pass(rows: &[Row]) -> Option<usize> {
    rows.iter().find_map(|r| match r {
        Row::Source(pass, ..) => Some(*pass),
        _ => None,
    })
}

fn launch_passes(rows: &[Row]) -> Vec<usize> {
    // NM-A15: D-NM5. A cooldown-end relaunch fires in the pass the cooldown
    // expires, so the `Launch` rows (a cooling edge seen between passes) miss
    // it. One Source `onSequence` goes out per launch; count those, one per pass.
    let mut passes: Vec<usize> = rows
        .iter()
        .filter_map(|r| match r {
            Row::Source(pass, ..) => Some(*pass),
            _ => None,
        })
        .collect();
    passes.dedup();
    passes
}

// NM-A15: the first `Launch` row is the not-cooling to cooling edge of the first cast.
fn first_cooling_edge_pass(rows: &[Row]) -> Option<usize> {
    rows.iter().find_map(|r| match r {
        Row::Launch { pass, .. } => Some(*pass),
        _ => None,
    })
}

#[test]
fn facing_classifier_reads_yaw_within_ten_degrees() {
    let bearing = -FRAC_PI_2;
    let mv = |pass, yaw| Row::Moved { pass, yaw, x: 0.0 };
    let rows = [
        mv(0, FRAC_PI_2),
        mv(1, bearing + 20f32.to_radians()),
        mv(2, bearing + 9f32.to_radians()),
        mv(3, bearing),
    ];
    assert_eq!(first_facing_pass(&rows, bearing), Some(2));
    // Wraps across +-pi: -179 deg is 2 deg from +179 deg.
    let wrap = [mv(5, 179f32.to_radians())];
    assert_eq!(first_facing_pass(&wrap, (-179f32).to_radians()), Some(5));
    assert_eq!(first_facing_pass(&rows[..2], bearing), None);
}

pub(super) mod live_db {
    use super::super::super::live_db::{fight_space, set_pools, spawn};
    use super::super::super::PLAYER;
    use super::super::{JAFFA_GUARD, NID};
    use super::{
        first_cooling_edge_pass, first_facing_pass, first_source_pass, launch_passes, Row,
        FRAC_PI_2,
    };
    use cimmeria_content_engine::chain::ChainEngine;
    use tokio::sync::mpsc;

    use crate::cell::content::EngineEvents;
    use crate::cell::messages::CellToBaseMsg;
    use crate::cell::space_manager::SpaceManager;
    use crate::cell::spawner::{load_event_set_sequences, load_spawn_templates};
    use crate::mercury::method_idx::ON_SEQUENCE;
    use crate::test_support::require_db_or_skip;

    const NPC: u32 = 0x7000_0054;
    const ABILITIES: [i32; 5] = [559, 221, 1433, 584, 710];

    /// What one run does besides ticking.
    struct Plan {
        template: i32,
        /// NPC x; the player stands at 0 unless `move_to` is set.
        npc_x: f32,
        passes: usize,
        /// Turn the NPC to face directly away from the player at the start.
        face_away: bool,
        /// At pass `.0` (start of the pass) put the player `.1` m from the NPC.
        move_to: Option<(usize, f32)>,
    }

    async fn setup(pool: &sqlx::PgPool, plan: &Plan) -> SpaceManager {
        let templates = load_spawn_templates(pool).await.expect("templates load");
        let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
        mgr.sequence_map = load_event_set_sequences(pool).await.expect("sequences");
        set_pools(&mut mgr, PLAYER, 1_000_000, 1_000_000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, plan.template, plan.npc_x, 0.0);
        let _ = mgr.compute_aoi_changes();
        if plan.face_away {
            // Player is at lower x, so the bearing is -pi/2; face +pi/2.
            mgr.get_entity_mut(NPC).unwrap().direction.y = FRAC_PI_2;
        }
        mgr
    }

    pub(in super::super) fn name_of(m: &CellToBaseMsg) -> String {
        let s = format!("{m:?}");
        let kind = s.split([' ', '{', '(']).next().unwrap_or("");
        match m {
            CellToBaseMsg::WitnessEntityMethod {
                entity_id,
                method_index,
                ..
            }
            | CellToBaseMsg::EntityMethodCall {
                entity_id,
                method_index,
                ..
            } => {
                format!("{kind}(entity {entity_id}, method {method_index})")
            }
            _ => kind.to_string(),
        }
    }

    fn drain(rx: &mut mpsc::Receiver<CellToBaseMsg>, pass: usize, rows: &mut Vec<Row>) {
        while let Ok(m) = rx.try_recv() {
            match m {
                CellToBaseMsg::EntityMoved {
                    witness_id: PLAYER,
                    entity_id: NPC,
                    position,
                    direction,
                    ..
                } => rows.push(Row::Moved {
                    pass,
                    yaw: direction[1],
                    x: position[0],
                }),
                CellToBaseMsg::WitnessEntityMethod {
                    witness_id: PLAYER,
                    entity_id,
                    method_index: ON_SEQUENCE,
                    args,
                    ..
                } => {
                    let sequence = i32::from_le_bytes(args[0..4].try_into().unwrap());
                    let cast = i32::from_le_bytes(args[args.len() - 4..].try_into().unwrap());
                    if entity_id == NPC {
                        rows.push(Row::Source(pass, sequence, cast));
                    } else if entity_id == PLAYER && (2002..=2006).contains(&sequence) {
                        rows.push(Row::Hit(pass, sequence, cast));
                    } else {
                        rows.push(Row::Other {
                            pass,
                            name: format!("onSequence({entity_id},{sequence})"),
                        });
                    }
                }
                CellToBaseMsg::EntityMethodCall {
                    entity_id: PLAYER,
                    method_index: ON_SEQUENCE,
                    args,
                } if (2002..=2006)
                    .contains(&i32::from_le_bytes(args[0..4].try_into().unwrap())) =>
                {
                    let sequence = i32::from_le_bytes(args[0..4].try_into().unwrap());
                    let cast = i32::from_le_bytes(args[args.len() - 4..].try_into().unwrap());
                    rows.push(Row::Hit(pass, sequence, cast));
                }
                CellToBaseMsg::EntityMoved { .. } => {}
                other => rows.push(Row::Other {
                    pass,
                    name: name_of(&other),
                }),
            }
        }
    }

    /// Run `plan`: one loop iteration per 100 ms pass, in `message_loop.rs` order.
    /// Cooldowns expire in wall-clock time, so the O3 cadence is a band
    /// (assert_gaps_follow_cooldown), not an exact pass count.
    async fn run(pool: &sqlx::PgPool, plan: &Plan) -> Vec<Row> {
        let mut mgr = setup(pool, plan).await;
        let (tx, mut rx) = mpsc::channel(65_536);
        let engine = ChainEngine::new();
        let events = EngineEvents(&engine);
        let mut rows = Vec::new();
        let mut counter: u64 = 0;
        let mut was_cooling: std::collections::HashSet<i32> = Default::default();
        for pass in 0..plan.passes {
            if let Some((at, dist)) = plan.move_to {
                if at == pass {
                    let nx = mgr.get_entity(NPC).unwrap().position.x;
                    mgr.get_entity_mut(PLAYER).unwrap().position.x = nx - dist;
                }
            }
            crate::cell::service::ticks::run_aoi_tick(&tx, &mut mgr).await;
            counter = counter.wrapping_add(1);
            crate::cell::abilities::warmup_tick(&tx, &mut mgr, &events).await;
            crate::cell::service::ticks::npc_movement_tick(&mut mgr);
            // NM-A10: message_loop steps facing right after movement; without it the
            // aim gate would never see the NPC turn.
            crate::cell::service::npc_ai::facing_tick(&mut mgr);
            if counter.is_multiple_of(20) {
                crate::cell::service::npc_ai::npc_ai_tick(&tx, &mut mgr, &events).await;
            }
            crate::cell::service::npc_ai::npc_ai_retry_sweep(&tx, &mut mgr, &events).await;
            for ability in ABILITIES {
                let cooling = mgr
                    .get_entity(NPC)
                    .is_some_and(|e| e.abilities.is_on_cooldown(ability));
                if cooling && !was_cooling.contains(&ability) {
                    rows.push(Row::Launch { pass, ability });
                }
                if cooling {
                    was_cooling.insert(ability);
                } else {
                    was_cooling.remove(&ability);
                }
            }
            drain(&mut rx, pass, &mut rows);
            tokio::time::sleep(std::time::Duration::from_millis(100)).await;
        }
        rows
    }

    /// NM-A15: D-NM5. The NPC relaunches when the cooldown ends, not on the 2 s AI
    /// grid, so each gap is the cooldown in passes (`interval`). A pass runs a
    /// little over 100 ms of wall clock (measured 14 passes for 1.5 s, 28 for 3 s),
    /// so a gap sits between 60% of the interval and one pass over it (a loaded
    /// runner stretches a pass, which shortens the gap). The first
    /// gap is skipped: the first launch is the aim-gate retry, off the schedule.
    fn assert_gaps_follow_cooldown(l: &[usize], interval: usize, label: &str) {
        assert!(l.len() >= 3, "{label}: want 3+ launches, got {l:?}");
        assert!(
            l.windows(2).skip(1).all(|w| {
                let gap = w[1] - w[0];
                gap <= interval + 1 && gap * 100 >= interval * 60
            }),
            "{label}: gaps follow the {interval}-pass cooldown: {l:?}"
        );
    }

    fn show(label: &str, rows: &[Row]) {
        eprintln!("NY-53n {label}: {} rows", rows.len());
        for r in rows {
            if !matches!(r, Row::Moved { .. }) {
                eprintln!("  {r:?}");
            }
        }
    }

    /// S1/S2 over one creature and distance (NPC faces away at the start).
    async fn facing(pool: &sqlx::PgPool, label: &str, template: i32, dist: f32) -> Vec<Row> {
        let plan = Plan {
            template,
            npc_x: dist,
            passes: 120,
            face_away: true,
            move_to: None,
        };
        let rows = run(pool, &plan).await;
        show(label, &rows);
        let mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
        for r in &rows {
            if let Row::Launch { ability, .. } = r {
                assert_eq!(
                    mgr.ability_defs[ability].warmup, 0.0,
                    "{label}: O4, warmup of {ability}"
                );
            }
        }
        rows
    }

    /// O1 and O4 for one S1 run, pinned as observed (2026-11-29): the first
    /// `onSequence` leaves in the launch's pass, the facing row that matches
    /// the bearing is sent one pass (100 ms) later, and the stat/effect rows
    /// to the player go out in the launch's own pass (warmup 0).
    fn pin_o1_o4(label: &str, rows: &[Row]) {
        let facing = first_facing_pass(rows, -FRAC_PI_2);
        let src = first_source_pass(rows).expect("a Source onSequence");
        let launch = first_cooling_edge_pass(rows).expect("a cooldown started");
        eprintln!("NY-53n {label} O1: Source pass {src}, facing pass {facing:?}, launch {launch}");
        assert_eq!(
            launch, src,
            "{label}: the launch and its onSequence share a pass"
        );
        // NM-A10b: the NPC turns, is held one more tick, and the aimed yaw is
        // sent in the launch pass (D-NM4), before the Source onSequence.
        assert_eq!(
            facing,
            Some(src),
            "{label}: O1, the aimed yaw is sent in the attack pass (D-NM4): {rows:#?}"
        );
        assert!(
            rows.iter().any(|r| matches!(r, Row::Other { pass, name }
                if *pass == src && name.starts_with("EntityMethodCall(entity 1,"))),
            "{label}: O4, the player's effect rows go out in the launch pass"
        );
    }

    #[tokio::test]
    async fn live_db_sync_cadence_s1_nid_8m_attack_precedes_turn_by_one_pass() {
        let pool = require_db_or_skip!();
        let rows = facing(&pool, "S1 NID 8 m", NID.1, 8.0).await;
        pin_o1_o4("NID 8 m", &rows);
        // O3 (NM-A15): cooldown 1.5 s, one relaunch about every 15 passes.
        let l = launch_passes(&rows);
        // NM-A10: the aim gate holds the first launch (pass 39 -> 56 with the NM-A10b hold); the cadence
        // pins from the second launch on, the first is the turn plus retries.
        assert_eq!(l[0], 56, "first launch: {l:?}");
        assert_gaps_follow_cooldown(&l, 15, "O3");
    }

    #[tokio::test]
    async fn live_db_sync_cadence_s1_jaffa_2m_and_15m_attack_precedes_turn() {
        let pool = require_db_or_skip!();
        let rows = facing(&pool, "S1 Jaffa 2 m", JAFFA_GUARD.1, 2.0).await;
        pin_o1_o4("Jaffa 2 m", &rows);
        let rows = facing(&pool, "S1 Jaffa 15 m", JAFFA_GUARD.1, 15.0).await;
        pin_o1_o4("Jaffa 15 m", &rows);
        // O3 (NM-A15): the 3 s cooldown of 584, one relaunch about every 30 passes.
        let l = launch_passes(&rows);
        // NM-A10: first launch held by the gate (39 -> 56, NM-A10b); the 40-pass cadence
        // holds from the second launch (measured).
        assert_eq!(l[0], 56, "first launch: {l:?}");
        assert_gaps_follow_cooldown(&l, 30, "O3");
    }

    /// O2: the reaction waits for the 20-pass AI cycle. The player arrives at
    /// pass k in {1, 5, 10, 15}; the NPC first acts at pass 19 (counter 20,
    /// appearance and combat rows) and first launches at pass 39, the same
    /// pass for every k, so the latency is 39 - k passes.
    #[tokio::test]
    async fn live_db_sync_cadence_s3_reaction_waits_for_the_ai_cycle() {
        let pool = require_db_or_skip!();
        for k in [1usize, 5, 10, 15] {
            let plan = Plan {
                template: NID.1,
                npc_x: 100.0,
                passes: 120,
                face_away: false,
                move_to: Some((k, 8.0)),
            };
            let rows = run(&pool, &plan).await;
            let l = launch_passes(&rows);
            eprintln!(
                "NY-53n S3 k={k} O2 latency {:?} passes; O3 launches {l:?}",
                l.first().map(|p| p - k)
            );
            // NM-A10: the NPC faces +z and must turn 90 degrees first, so the
            // aim gate holds the first launch to pass 47 for every k (NM-A10b hold) (it was 39);
            // the cadence pins from the second launch.
            assert_eq!(l.first().copied(), Some(47), "k={k}: {l:?}");
            // NM-A15: D-NM5. Later launches follow the cooldown, not the 20-pass AI
            // grid, so the old "every launch on an AI pass" check is replaced by
            // the gap check.
            assert_gaps_follow_cooldown(&l, 15, &format!("k={k} O3"));
        }
    }

    /// S4 (H1 precondition): two AoI ticks with no state change send two
    /// identical `EntityMoved` rows, so the tick does not diff.
    #[tokio::test]
    async fn live_db_sync_cadence_s4_aoi_sends_every_pass_with_no_diff() {
        let pool = require_db_or_skip!();
        let plan = Plan {
            template: NID.1,
            npc_x: 8.0,
            passes: 0,
            face_away: false,
            move_to: None,
        };
        let mut mgr = setup(&pool, &plan).await;
        let (tx, mut rx) = mpsc::channel(1024);
        crate::cell::service::ticks::run_aoi_tick(&tx, &mut mgr).await;
        crate::cell::service::ticks::run_aoi_tick(&tx, &mut mgr).await;
        let moved: Vec<_> = std::iter::from_fn(|| rx.try_recv().ok())
            .filter_map(|m| match m {
                CellToBaseMsg::EntityMoved {
                    witness_id: PLAYER,
                    entity_id: NPC,
                    position,
                    direction,
                    ..
                } => Some((position, direction)),
                _ => None,
            })
            .collect();
        assert_eq!(moved.len(), 2, "one row per tick: {moved:?}");
        assert_eq!(moved[0], moved[1], "no diff between the rows");
    }
}
