//! NM-B11 (TEST ONLY / NOT TESTED LIVE): where three melee NPCs stop when they
//! converge on one player. Setup and method are those of NM-B05
//! (`melee_spacing_investigation.rs`, not edited): a still player on the flat
//! pit floor, every NPC Fighting the player, ten movement ticks per AI tick.
//! Since NM-B12 the bodies are separated (`npc_ai/separation`, RECONSTRUCTED);
//! Case A pins that three NPCs from three sides need no repositioning, and
//! Case B that a queue no longer stacks. Investigation tests: they change no
//! runtime code. The rows
//! are written to `docs/analysis/npc-combat-master/worknotes/nm-b11-convergence.md`.

use tokio::sync::mpsc;

use super::super::{add_player, scene, PLAYER, WORLD};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::{
    load_ability_defs, load_effect_defs, load_npc_body_radius, load_npc_melee_reach,
    load_spawn_templates, SpawnRecord,
};
use crate::test_support::require_db_or_skip;
use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::HEALTH;

/// Centre of the flat sunken pit (`debug-area-map-survey`: 60 m wide).
const PIT: [f32; 2] = [250.0, -725.0];
pub(super) const BASE: u32 = 340_550;
const AI_TICKS: u32 = 20;

/// One NPC to place: `(template_id, bearing in degrees, metres from the player)`.
type Spec = (i32, f32, f32);

/// What one NPC did.
#[derive(Debug, Default, Clone)]
struct Track {
    /// `(AI tick, distance to the player before the tick, ability)`.
    first: Option<(u32, f32, i32)>,
}

/// The result of one case.
#[derive(Debug)]
struct Outcome {
    tracks: Vec<Track>,
    /// Final `(x, z)` of each NPC.
    finals: Vec<(f32, f32)>,
    /// Final distance of each NPC to the player.
    to_player: Vec<f32>,
    /// Final pairwise distances, `(i, j, metres)`.
    pairs: Vec<(usize, usize, f32)>,
    /// The smallest pairwise distance seen at any movement tick.
    min_pair: f32,
}

pub(super) fn pos(mgr: &SpaceManager, id: u32) -> (f32, f32) {
    let p = mgr.get_entity(id).unwrap().position;
    (p.x, p.z)
}

pub(super) fn gap(a: (f32, f32), b: (f32, f32)) -> f32 {
    (a.0 - b.0).hypot(a.1 - b.1)
}

/// A scene on the pit with a still, tough player and the seeded defs.
pub(super) async fn pit(pool: &sqlx::PgPool) -> Option<SpaceManager> {
    let mut mgr = scene(&[])?;
    mgr.ability_defs = load_ability_defs(pool).await.expect("ability defs");
    mgr.effect_defs = load_effect_defs(pool).await.expect("effect defs");
    mgr.npc_melee_reach = load_npc_melee_reach(pool).await.expect("reach");
    mgr.npc_body_radius = load_npc_body_radius(pool).await.expect("body radius");
    add_player(&mut mgr, PLAYER, [PIT[0], -32.0, PIT[1]]);
    let y = mgr
        .get_navmesh_height(PLAYER, PIT[0], -32.0, PIT[1])
        .expect("the pit has mesh under it");
    let p = mgr.get_entity_mut(PLAYER).unwrap();
    p.position.y = y;
    p.stats
        .get_mut(HEALTH)
        .unwrap()
        .update(0, 1_000_000, 1_000_000);
    Some(mgr)
}

/// Spawn NPC number `n` at its bearing and range, Fighting the player.
pub(super) fn place(mgr: &mut SpaceManager, rec: &SpawnRecord, n: u32, bearing: f32, meters: f32) {
    let p = mgr.get_entity(PLAYER).unwrap().position;
    let (s, c) = bearing.to_radians().sin_cos();
    let mut r = rec.clone();
    r.world_name = WORLD.to_string();
    (r.x, r.y, r.z) = (p.x + c * meters, p.y, p.z + s * meters);
    r.tag = Some(format!("CIMMERIA_TEST_NM_B11_{n}"));
    mgr.spawn_npc_from_record(BASE + n, &r).expect("spawn");
    let e = mgr.get_entity_mut(BASE + n).unwrap();
    // NM-T06a: spawn facing the player, so the approach needs no pre-turn hold
    e.direction.y = (-c).atan2(-s);
    crate::cell::service::npc_ai::force_ai_state(e, AiState::Fighting);
    e.threat_list.insert(PLAYER, 10.0);
    let _ = mgr.compute_aoi_changes();
}

/// The ability the NPC launched in the AI tick that just ran, if any.
pub(super) fn launched(mgr: &SpaceManager, id: u32) -> Option<i32> {
    let e = mgr.get_entity(id).unwrap();
    if let Some(pc) = e.pending_cast.as_ref() {
        return Some(pc.ability_id);
    }
    let mut ids = e.abilities.known_ability_ids();
    ids.sort_unstable();
    ids.into_iter().find(|&a| e.abilities.is_on_cooldown(a))
}

/// Run one case: up to `AI_TICKS` AI ticks, stopping once every NPC has launched.
async fn run(pool: &sqlx::PgPool, specs: &[Spec]) -> Option<Outcome> {
    let templates = load_spawn_templates(pool).await.expect("templates");
    let mut mgr = pit(pool).await?;
    for (n, &(t, bearing, meters)) in specs.iter().enumerate() {
        place(&mut mgr, &templates[&t], n as u32, bearing, meters);
    }
    let ids: Vec<u32> = (0..specs.len() as u32).map(|n| BASE + n).collect();
    let player = pos(&mgr, PLAYER);
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let events =
        crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new());
    let mut tracks = vec![Track::default(); ids.len()];
    let mut min_pair = f32::MAX;
    for step in 1..=AI_TICKS {
        for _ in 0..10 {
            crate::cell::service::ticks::npc_movement_tick(&mut mgr);
            for (i, &a) in ids.iter().enumerate() {
                for &b in &ids[i + 1..] {
                    min_pair = min_pair.min(gap(pos(&mgr, a), pos(&mgr, b)));
                }
            }
        }
        let before: Vec<f32> = ids.iter().map(|&i| gap(pos(&mgr, i), player)).collect();
        crate::cell::service::npc_ai::npc_ai_tick(&tx, &mut mgr, &events).await;
        // NM-A10: finish the turn the aim gate held
        crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(
            &tx, &mut mgr, &events,
        )
        .await;
        for (k, &id) in ids.iter().enumerate() {
            if let (None, Some(a)) = (tracks[k].first, launched(&mgr, id)) {
                tracks[k].first = Some((step, before[k], a));
            }
            if let Some(pc) = mgr.get_entity_mut(id).and_then(|e| e.pending_cast.as_mut()) {
                pc.fire_at = std::time::Instant::now();
            }
        }
        crate::cell::abilities::warmup_tick(&tx, &mut mgr, &events).await;
        for &id in &ids {
            if let Some(e) = mgr.get_entity_mut(id) {
                e.abilities = cimmeria_entity::abilities::AbilityManager::with_abilities(
                    &e.abilities.known_ability_ids(),
                );
            }
        }
        while rx.try_recv().is_ok() {}
        // A make-room step still being walked finishes before the case ends.
        if tracks.iter().all(|t| t.first.is_some())
            && ids
                .iter()
                .all(|&id| mgr.get_entity(id).is_some_and(|e| e.nav_path.is_empty()))
        {
            break;
        }
    }
    let finals: Vec<(f32, f32)> = ids.iter().map(|&i| pos(&mgr, i)).collect();
    let to_player = finals.iter().map(|&p| gap(p, player)).collect();
    let mut pairs = Vec::new();
    for i in 0..finals.len() {
        for j in i + 1..finals.len() {
            pairs.push((i, j, gap(finals[i], finals[j])));
        }
    }
    Some(Outcome {
        tracks,
        finals,
        to_player,
        pairs,
        min_pair,
    })
}

fn report(case: &str, specs: &[Spec], o: &Outcome) {
    for (k, s) in specs.iter().enumerate() {
        eprintln!(
            "NM-B11 {case} npc={k} template={} final=({:.2},{:.2}) to_player={:.2} first={:?}",
            s.0, o.finals[k].0, o.finals[k].1, o.to_player[k], o.tracks[k].first
        );
    }
    for (i, j, d) in &o.pairs {
        eprintln!("NM-B11 {case} pair {i}-{j} = {d:.2}");
    }
    eprintln!("NM-B11 {case} min_pair_during_run={:.2}", o.min_pair);
}

/// Investigation (NM-B11): pins current behaviour; TEST ONLY, not a fix.
///
/// Case A: Bull Jaffa 82, Carnosaur 71 and Lenny 73, each 15 m out at 0, 120
/// and 240 degrees. They come from different sides, so they meet only at the
/// player.
#[tokio::test]
async fn live_db_investigation_three_melee_npcs_from_three_sides() {
    let pool = require_db_or_skip!();
    let specs: [Spec; 3] = [(82, 0.0, 15.0), (71, 120.0, 15.0), (73, 240.0, 15.0)];
    let Some(o) = run(&pool, &specs).await else {
        return;
    };
    report("A", &specs, &o);
    // Pinned today: all three launch on the step-3 sample, 3.00 m out. That is
    // inside each reach (82 3.0, 71 6.06, 73 3.69 m; NM-B04), so 71 and 73 hold
    // there, farther out than their body stops (1.67 m, 1.00 m): tick phase, not
    // a min range (983 and 1433 have min_range 0). Before NM-B04 they closed to 1 m.
    assert!(
        (o.to_player[0] - 3.0).abs() < 0.05,
        "82 stops at 3 m: {:?}",
        o.to_player
    );
    assert!(
        o.to_player[1..].iter().all(|d| (d - 3.0).abs() < 0.05),
        "71 and 73 stop at 3 m: {:?}",
        o.to_player
    );
    // NM-B12: from three sides the bodies never overlap, so nothing makes room.
    assert!(
        (o.pairs[2].2 - 5.20).abs() < 0.05,
        "71-73 are 5.20 m apart (2 x 3.0 x sin 60): {:?}",
        o.pairs
    );
    for (k, t) in o.tracks.iter().enumerate() {
        assert!(
            t.first.is_some(),
            "npc {k} never launched in {AI_TICKS} ticks"
        );
    }
}

/// Investigation (NM-B11): pins current behaviour; TEST ONLY, not a fix.
///
/// Case B: three Bull Jaffa (82) on one bearing at 15, 17 and 19 m: a queue.
/// Before NM-B12, 2 and 3 stacked (0.00 m).
#[tokio::test]
async fn live_db_investigation_three_bull_jaffa_in_a_queue() {
    let pool = require_db_or_skip!();
    let specs: [Spec; 3] = [(82, 0.0, 15.0), (82, 0.0, 17.0), (82, 0.0, 19.0)];
    let Some(o) = run(&pool, &specs).await else {
        return;
    };
    report("B", &specs, &o);
    // NM-B12: the queue no longer stacks. Every final pair is at least the two
    // default 0.5 m bodies apart (less the 0.05 m tolerance). `min_pair` is
    // reported, not pinned: an approach may pass through before the in-reach
    // step acts (X6 judges settled positions). Which Jaffa plans first is the
    // HashMap order of `ai_driven_npc_entity_ids`, random per process: the first
    // keeps the straight goal and may launch at 3 m; the others walk on to the
    // 1 m ring. So the front stop is the nearest Jaffa, not spec index 0.
    let front = o.to_player.iter().cloned().fold(f32::INFINITY, f32::min);
    assert!(
        (front - 1.0).abs() < 0.05,
        "nearest stops at 1 m: {:?}",
        o.to_player
    );
    assert!(
        o.pairs.iter().all(|p| p.2 >= 0.95),
        "no pair stacks: {:?}",
        o.pairs
    );
    assert!(
        o.to_player.iter().all(|&d| (0.70..=3.05).contains(&d)),
        "each Bull Jaffa is outside the player and inside its 3 m reach: {:?}",
        o.to_player
    );
    for (k, t) in o.tracks.iter().enumerate() {
        assert!(
            t.first.is_some(),
            "npc {k} never launched in {AI_TICKS} ticks"
        );
    }
}
