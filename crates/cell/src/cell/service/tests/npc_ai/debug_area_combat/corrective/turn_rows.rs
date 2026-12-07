//! NM-U16 turn row shapes (TEST ONLY / investigation, NOT TESTED LIVE). For the
//! bodies 1380 (Praxis Jaffa), 76 (ScavDog), 79 (Straegis Titan) and 81 (Ancient
//! Drone) this prints one row per 100 ms tick of three turns: (a) a standing 180
//! degree turn to a player behind, (b) a walking 90 degree leg change, (c) an
//! attack-facing turn toward a player 14 m away, inside reach (the NPC does not
//! chase). Each row holds t (s), the sent yaw, its change, the position change (m),
//! the pre-turn hold flag and the NM-T01 filter velocity `w = (2*dyaw/dt + w_old)/3`
//! (rad/s). The rows feed `worknotes/nm-u16-rotation.md`; nothing here changes the
//! turn rate, the hold or the aim tolerance. The tests assert harness facts only
//! (the NPC spawned, the turn ran, a launch happened in (a) and (c)). Reverting the
//! harness fails it; reverting a runtime change does not, because the defect under
//! study is never asserted.

use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{
    facing_tick, npc_ai_tick, PreTurnHold, NPC_TURN_RATE_RAD_PER_SEC,
};
use crate::cell::service::tests::npc_ai::{
    make_ai_fixture, seed_default_ability, seed_target_with_threat,
};
use crate::cell::service::ticks::npc_movement_tick;
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::EVENT_ABILITY_END;
use crate::mercury::method_idx::ON_SEQUENCE;
use cimmeria_common::Vector3;
use cimmeria_content_engine::chain::ChainEngine;
use std::f32::consts::{PI, TAU};
use tokio::sync::mpsc;

/// One 100 ms server tick.
const DT: f32 = 0.1;
/// The turn-rate step of one tick (about 0.1917 rad), for the printed header.
const STEP: f32 = NPC_TURN_RATE_RAD_PER_SEC * DT;
const NPC: u32 = 200;
const TARGET: u32 = 101;
/// Ticks per scenario: a half turn takes 17 at the cap; the leg change walks 10, holds 6 and walks 10 (26).
const TICKS: usize = 40;

/// Template id and body set of the four rows (`entity_templates.sql`,
/// `entity_templates_debug_area_reference.sql`).
const BODIES: &[(i32, &str)] = &[
    (1380, "BS_JaffaMale.BS_JaffaMale"),
    (76, "MOB_ScavDog.BS_MOB_ScavDog"),
    (79, "MOB_StraegisTitan.BS_MOB_StraegisTitan"),
    (81, "MOB_AncientDrone.MOB_AncientDrone_BS"),
];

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
        .contains::<PreTurnHold>()
}

/// Fighting NPC at the origin, facing 0, with `body`, a 0-30 m ability and TARGET
/// at `target`. `stationary` pins it, as the combat-facing rows need.
fn fighter(body: &str, target: [f32; 3], stationary: bool) -> SpaceManager {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    seed_default_ability(&mut mgr, 0, 30);
    // Pistol Shot's event set (3) and its Ability_End sequence (3).
    mgr.ability_defs
        .get_mut(&crate::cell::combat::NPC_DEFAULT_ABILITY)
        .unwrap()
        .event_set_id = Some(3);
    mgr.sequence_map.insert((3, EVENT_ABILITY_END), 3);
    seed_target_with_threat(&mut mgr, NPC, TARGET, target);
    mgr.connect_entity(TARGET);
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.abilities
        .add_ability(crate::cell::combat::NPC_DEFAULT_ABILITY);
    npc.threat_list.insert(TARGET, 10.0);
    npc.direction = Vector3::new(0.0, 0.0, 0.0);
    npc.is_stationary = stationary;
    npc.move_speed = 0.6;
    npc.body_set = Some(body.to_string());
    let _ = mgr.compute_aoi_changes();
    mgr
}

/// One AI pass. Returns whether the NPC launched a cast in it.
async fn ai_pass(mgr: &mut SpaceManager) -> bool {
    let (tx, mut rx) = mpsc::channel(512);
    let engine = &ChainEngine::new();
    npc_ai_tick(&tx, mgr, &crate::cell::content::EngineEvents(engine)).await;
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

/// Running state of one trace: the previous yaw and position and the filter `w`.
struct Trace {
    label: &'static str,
    id: i32,
    yaw: f32,
    pos: [f32; 3],
    w: f32,
}

impl Trace {
    fn new(label: &'static str, id: i32, mgr: &SpaceManager) -> Self {
        Self {
            label,
            id,
            yaw: yaw(mgr),
            pos: position(mgr),
            w: 0.0,
        }
    }

    /// Print one row for tick `n` after the tick has run.
    fn row(&mut self, n: usize, mgr: &SpaceManager, launched: bool) {
        let now = yaw(mgr);
        let p = position(mgr);
        let delta = short_way(self.yaw, now);
        // NM-T01 filter over the sent yaw: w = (2*dyaw/dt + w_old)/3, no clamp.
        self.w = (2.0 * delta / DT + self.w) / 3.0;
        let moved = ((p[0] - self.pos[0]).powi(2) + (p[2] - self.pos[2]).powi(2)).sqrt();
        eprintln!(
            "U16 {} id={} n={:02} t={:.1} yaw={:+.4} d={:+.4} step={:.3} hold={} w={:+.3} launch={} z={:.4}",
            self.label,
            self.id,
            n,
            n as f32 * DT,
            now,
            delta,
            moved,
            held(mgr) as u8,
            self.w,
            launched as u8,
            p[2],
        );
        self.yaw = now;
        self.pos = p;
    }
}

/// (a) Standing: a player 10 m astern, the NPC pinned at rest. The cap step is
/// the only motion; the NPC never walks. Reverting the harness removes the rows;
/// no runtime revert changes it.
#[tokio::test]
async fn turn_rows_standing_180() {
    eprintln!("U16 header: cap step {STEP:.4} rad per tick, DT {DT}");
    for &(id, body) in BODIES {
        let mut mgr = fighter(body, [0.0, 0.0, -10.0], true);
        let mut trace = Trace::new("standing", id, &mgr);
        let mut launches = 0;
        for n in 1..=TICKS {
            let launched = ai_pass(&mut mgr).await;
            launches += usize::from(launched);
            facing_tick(&mut mgr);
            trace.row(n, &mgr, launched);
        }
        assert!(
            short_way(0.0, yaw(&mgr)).abs() > 0.1,
            "template {id}: the turn never ran"
        );
        assert!(launches > 0, "template {id}: no launch in {TICKS} ticks");
    }
}

/// (b) Walking: heading 0 along a leg due +Z, a corner at 6 m, then a leg due +X
/// (leg yaw PI/2), so a 90 degree change with the hold until the leg is within
/// 35 degrees. The NPC faces its first leg, so it walks at once. Position deltas
/// show the walk. Reverting the harness removes the rows; no runtime revert changes
/// it.
#[test]
fn turn_rows_walking_90() {
    for &(id, body) in BODIES {
        let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
        let npc = mgr.get_entity_mut(NPC).unwrap();
        npc.body_set = Some(body.to_string());
        npc.move_speed = 0.6;
        npc.nav_path.push_back(Vector3::new(0.0, 0.0, 6.0));
        npc.nav_path.push_back(Vector3::new(6.0, 0.0, 6.0));
        crate::cell::service::npc_ai::face_first_leg(npc);
        let mut trace = Trace::new("walking", id, &mgr);
        for n in 1..=TICKS {
            npc_movement_tick(&mut mgr);
            facing_tick(&mut mgr);
            trace.row(n, &mgr, false);
        }
        assert!(
            short_way(0.0, yaw(&mgr)).abs() > 0.1,
            "template {id}: the turn never ran"
        );
    }
}

/// (c) Attack facing in reach (no chase, the player is inside the 30 m ability
/// reach): the player 14 m away at bearing 135 degrees. Each tick runs the AI pass
/// (which sets the facing goal and may launch), the movement tick and the facing
/// step. At least one launch must happen for every row. Reverting the harness
/// removes the rows; no runtime revert changes it.
#[tokio::test]
async fn turn_rows_attack_facing_in_reach() {
    for &(id, body) in BODIES {
        let mut mgr = fighter(body, [10.0, 0.0, -10.0], false);
        let mut trace = Trace::new("attack", id, &mgr);
        let mut launches = 0;
        for n in 1..=TICKS {
            let launched = ai_pass(&mut mgr).await;
            launches += usize::from(launched);
            npc_movement_tick(&mut mgr);
            facing_tick(&mut mgr);
            trace.row(n, &mgr, launched);
        }
        assert!(launches > 0, "template {id}: no launch in {TICKS} ticks");
        assert!(
            short_way(0.0, yaw(&mgr)).abs() > 0.1,
            "template {id}: the turn never ran"
        );
    }
}
