//! NM-B12b (TEST ONLY / NOT TESTED LIVE): in-reach separation on the pit harness
//! of `convergence_investigation.rs`. The bodies are RECONSTRUCTED (D-NM31).

use std::time::Duration;

use tokio::sync::mpsc;

use super::super::PLAYER;
use super::convergence_investigation::{gap, launched, pit, place, pos, BASE};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::load_spawn_templates;
use crate::test_support::require_db_or_skip;

/// One AI step: ten movement ticks, then the AI half (`decide`). The make-room
/// cooldown is then rewound one second, so one step stands for one second of the
/// 3 s cooldown. Returns whether each id launched in this step.
pub(super) async fn ai_step(
    mgr: &mut SpaceManager,
    ids: &[u32],
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
) -> Vec<bool> {
    for _ in 0..10 {
        crate::cell::service::ticks::npc_movement_tick(mgr);
    }
    let flags = decide(mgr, ids, tx, rx).await;
    rewind_make_room(mgr, ids);
    flags
}

/// Rewind the make-room cooldown of each id by one second (one AI step).
pub(super) fn rewind_make_room(mgr: &mut SpaceManager, ids: &[u32]) {
    for &id in ids {
        if let Some(e) = mgr.get_entity_mut(id) {
            e.leash.separate_at = e
                .leash
                .separate_at
                .and_then(|t| t.checked_sub(Duration::from_secs(1)));
        }
    }
}

/// The AI half of a step, as `convergence_investigation::run()` does it: one AI
/// tick, the aim gate, the warm-up and the ability reset. Returns whether each id
/// launched in this tick. Without the movement ticks it is the in-flight check.
pub(super) async fn decide(
    mgr: &mut SpaceManager,
    ids: &[u32],
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
) -> Vec<bool> {
    let events =
        crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new());
    crate::cell::service::npc_ai::npc_ai_tick(tx, mgr, &events).await;
    crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(tx, mgr, &events).await;
    let flags = ids.iter().map(|&id| launched(mgr, id).is_some()).collect();
    for &id in ids {
        if let Some(pc) = mgr.get_entity_mut(id).and_then(|e| e.pending_cast.as_mut()) {
            pc.fire_at = std::time::Instant::now();
        }
    }
    crate::cell::abilities::warmup_tick(tx, mgr, &events).await;
    for &id in ids {
        if let Some(e) = mgr.get_entity_mut(id) {
            e.abilities = cimmeria_entity::abilities::AbilityManager::with_abilities(
                &e.abilities.known_ability_ids(),
            );
        }
    }
    while rx.try_recv().is_ok() {}
    flags
}

/// A Bull Jaffa (82) that spawns inside the player steps out to a body's reach
/// (0.5 + 0.25 - 0.05 m at least) and stays inside its 3 m reach. Revert proof:
/// without the fight.rs insertion it stays at 0.30 m and never steps.
#[tokio::test]
async fn live_db_separation_npc_inside_the_player_steps_out() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    place(&mut mgr, &templates[&82], 0, 0.0, 0.3);
    let ids = [BASE];
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let mut launched_at = Vec::new();
    for step in 1..=3 {
        if ai_step(&mut mgr, &ids, &tx, &mut rx).await[0] {
            launched_at.push(step);
        }
    }
    let to_player = gap(pos(&mgr, BASE), pos(&mgr, PLAYER));
    eprintln!("NM-B12 inside_the_player to_player={to_player:.2} launched_steps={launched_at:?}");
    assert!(
        (0.70..=3.0).contains(&to_player),
        "the NPC steps out to 0.70-3.0 m from the player: {to_player:.2}"
    );
    assert!(
        launched_at.iter().any(|&s| s == 2 || s == 3),
        "it launches in step 2 or 3 once it has stepped out: {launched_at:?}"
    );
}

/// Two Bull Jaffa 0.17 m apart on one player: the lower id holds, the higher
/// steps out, and the step is walked to the end (the bare tick does not cut it
/// short). Revert proof: without the fight.rs insertion the pair stays 0.17 m
/// apart; with `in_flight` false the bare tick fires and clears the step.
#[tokio::test]
async fn live_db_separation_two_overlapping_npcs_part() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    place(&mut mgr, &templates[&82], 0, 0.0, 2.0);
    place(&mut mgr, &templates[&82], 1, 5.0, 2.0);
    let start = pos(&mgr, BASE);
    let ids = [BASE, BASE + 1];
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);

    ai_step(&mut mgr, &ids, &tx, &mut rx).await;
    let stepping = |mgr: &SpaceManager, id: u32| !mgr.get_entity(id).unwrap().nav_path.is_empty();
    assert!(stepping(&mgr, BASE + 1), "the higher id steps out");
    assert!(!stepping(&mgr, BASE), "the lower id holds");

    decide(&mut mgr, &ids, &tx, &mut rx).await;
    assert!(
        stepping(&mgr, BASE + 1),
        "a bare AI tick does not cut the step short"
    );

    let mut flags: Vec<Vec<bool>> = Vec::new();
    for _ in 0..3 {
        flags.push(ai_step(&mut mgr, &ids, &tx, &mut rx).await);
    }
    let pair = gap(pos(&mgr, BASE), pos(&mgr, BASE + 1));
    let (d0, d1) = (
        gap(pos(&mgr, BASE), pos(&mgr, PLAYER)),
        gap(pos(&mgr, BASE + 1), pos(&mgr, PLAYER)),
    );
    let moved = gap(pos(&mgr, BASE), start);
    eprintln!(
        "NM-B12 two_overlapping pair={pair:.2} to_player=({d0:.2},{d1:.2}) lower_moved={moved:.2} flags={flags:?}"
    );
    assert!(pair >= 0.95, "the pair parts to 0.95 m or more: {pair:.2}");
    assert!(
        d0 <= 3.0 && d1 <= 3.0,
        "both stay in reach: {d0:.2}, {d1:.2}"
    );
    assert!(moved <= 0.05, "the lower id holds its place: {moved:.2}");
    for k in 0..ids.len() {
        assert!(
            flags.iter().skip(1).any(|f| f[k]),
            "NPC {k} launches in one of the last two steps"
        );
    }
}

/// A stationary neighbour holds its ground even with the higher id, so the lower
/// id steps out. Revert proof: with `holds` always false in
/// `separation::neighbours`, the lower id does not step.
#[tokio::test]
async fn live_db_separation_a_stationary_neighbour_holds() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    place(&mut mgr, &templates[&82], 0, 0.0, 2.0);
    place(&mut mgr, &templates[&82], 1, 5.0, 2.0);
    mgr.get_entity_mut(BASE + 1).unwrap().is_stationary = true;
    let start = pos(&mgr, BASE + 1);
    let ids = [BASE, BASE + 1];
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    ai_step(&mut mgr, &ids, &tx, &mut rx).await;
    let lower_steps = !mgr.get_entity(BASE).unwrap().nav_path.is_empty();
    let held = gap(pos(&mgr, BASE + 1), start);
    eprintln!("NM-B12 stationary_neighbour lower_steps={lower_steps} stationary_moved={held:.2}");
    assert!(
        lower_steps,
        "the lower id steps round a stationary neighbour"
    );
    assert!(held <= 0.05, "the stationary NPC never moves: {held:.2}");
}
