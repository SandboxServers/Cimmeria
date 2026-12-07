//! NM-U16a chase-turn rows (TEST ONLY / investigation, run live). On the
//! real Ihpet pit mesh, for the bodies 1380, 76, 79 and 81 at 15 m and 25 m, the
//! NPC starts Fighting a still player, facing away (a half turn). Each 100 ms tick
//! runs the movement tick and the facing step; every tenth tick also runs an AI
//! pass (the NPC chases, turns and may launch). The rows print as `U16d`, one per
//! tick: the sent yaw and its change, the position change (m), the pre-turn hold
//! flag, the NM-T01 filter velocity `w` (rad/s), the launch flag and the distance
//! to the player. They feed `worknotes/nm-u16-rotation.md` § (d). Nothing here
//! changes the turn rate, the hold or the aim tolerance; the test asserts harness
//! facts only (the NPC spawned, the ScavDog walks at 15 m, and some scenario
//! launches, so the launch detection is not blind).

use crate::cell::content::EngineEvents;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{facing_tick, npc_ai_tick};
use crate::cell::service::ticks::npc_movement_tick;
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::{load_event_set_sequences, load_spawn_templates};
use crate::mercury::method_idx::ON_SEQUENCE;
use crate::test_support::require_db_or_skip;
use cimmeria_content_engine::chain::ChainEngine;
use std::f32::consts::{PI, TAU};
use tokio::sync::mpsc;

use super::super::PLAYER;
use super::spacing_investigation::{dist, pit, place};

/// The NPC of the spacing investigation (`spacing_investigation.rs`).
const NPC: u32 = 340_540;
/// One 100 ms server tick.
const DT: f32 = 0.1;
/// Ticks per scenario: 60 ticks, an AI pass on ticks 1, 11, 21 and so on.
const TICKS: usize = 60;

/// Signed short-way angle from `from` to `to`, in `(-PI, PI]`.
fn short_way(from: f32, to: f32) -> f32 {
    PI - (PI - (to - from)).rem_euclid(TAU)
}

fn yaw(mgr: &SpaceManager) -> f32 {
    mgr.get_entity(NPC).unwrap().direction.y
}

fn position(mgr: &SpaceManager) -> [f32; 3] {
    let p = mgr.get_entity(NPC).unwrap().position;
    [p.x, p.y, p.z]
}

fn held(mgr: &SpaceManager) -> bool {
    mgr.get_entity(NPC)
        .unwrap()
        .extensions
        .contains::<crate::cell::service::npc_ai::PreTurnHold>()
}

/// One AI pass (the `turn_rows.rs::ai_pass` shape, for NPC 340_540). Returns
/// whether the NPC launched a cast in it. It does not call `finish_aim`, which
/// would complete the turn the aim gate held and corrupt the per-tick yaw.
async fn ai_pass(mgr: &mut SpaceManager) -> bool {
    let (tx, mut rx) = mpsc::channel(512);
    let engine = &ChainEngine::new();
    npc_ai_tick(&tx, mgr, &EngineEvents(engine)).await;
    let mut any = false;
    while let Ok(m) = rx.try_recv() {
        any |= matches!(
            m,
            CellToBaseMsg::WitnessEntityMethod {
                entity_id: NPC,
                method_index: ON_SEQUENCE,
                ..
            }
        );
    }
    any
}

/// Running state of one scenario: the previous yaw and position and the filter `w`.
struct Trace {
    id: i32,
    start: f32,
    yaw: f32,
    pos: [f32; 3],
    w: f32,
}

impl Trace {
    fn new(id: i32, start: f32, mgr: &SpaceManager) -> Self {
        Self {
            id,
            start,
            yaw: yaw(mgr),
            pos: position(mgr),
            w: 0.0,
        }
    }

    /// Print the row for tick `n` and return the position change of the tick (m).
    fn row(&mut self, n: usize, mgr: &SpaceManager, launched: bool) -> f32 {
        let now = yaw(mgr);
        let p = position(mgr);
        let delta = short_way(self.yaw, now);
        // NM-T01 filter over the sent yaw: w = (2*dyaw/dt + w_old)/3, no clamp.
        self.w = (2.0 * delta / DT + self.w) / 3.0;
        let moved = ((p[0] - self.pos[0]).powi(2) + (p[2] - self.pos[2]).powi(2)).sqrt();
        eprintln!(
            "U16d {} d={:.1} n={:02} t={:.1} yaw={:+.4} d={:+.4} step={:.3} hold={} w={:+.3} launch={} dist={:.3}",
            self.id,
            self.start,
            n,
            n as f32 * DT,
            now,
            delta,
            moved,
            held(mgr) as u8,
            self.w,
            launched as u8,
            dist(mgr),
        );
        self.yaw = now;
        self.pos = p;
        moved
    }
}

/// Chase rows for bodies 1380, 76, 79 and 81 at 15 m and 25 m, facing away from
/// a still player on the pit. The ScavDog (76) at 15 m must walk in some tick.
///
/// Investigation (NM-U16a): TEST ONLY; reverting the harness removes the rows; no runtime revert changes it.
#[tokio::test]
async fn live_db_turn_rows_chase() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let mut any_launch = false;
    for id in [1380_i32, 76, 79, 81] {
        for start in [15.0_f32, 25.0] {
            let Some(mut mgr) = pit(&pool).await else {
                return;
            };
            mgr.sequence_map = load_event_set_sequences(&pool).await.expect("sequences");
            place(&mut mgr, &templates[&id], start);
            mgr.connect_entity(PLAYER);
            assert!(mgr.get_entity(NPC).is_some(), "template {id} spawned");
            // The NPC faces away: a half turn off its spawn yaw.
            mgr.get_entity_mut(NPC).unwrap().direction.y += PI;
            let mut trace = Trace::new(id, start, &mgr);
            let mut walked = false;
            for n in 1..=TICKS {
                let launched = n % 10 == 1 && ai_pass(&mut mgr).await;
                any_launch |= launched;
                npc_movement_tick(&mut mgr);
                facing_tick(&mut mgr);
                walked |= trace.row(n, &mgr, launched) > 0.0;
            }
            if id == 76 && start == 15.0 {
                assert!(walked, "the ScavDog never walked at 15 m");
            }
        }
    }
    assert!(
        any_launch,
        "no scenario launched: the launch detection is blind"
    );
}
