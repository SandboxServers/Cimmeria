//! NA44 source-order guard for `CellService::start`: ability definitions
//! load before the startup NPC spawn, so each startup NPC's
//! `spawner.npc_behaviour` row reports real `event_set_ids`.

/// The startup spaces spawn their NPCs inside `CellService::start`, which
/// used to load the ability definitions only afterwards, so every startup
/// NPC's `event_set_ids` read 0 (Castle's guards included). The start-up
/// sequence needs a database and a message loop, so this pins the order in
/// the source instead. Revert proof: move the `load_ability_defs` block back
/// below `spawn_npcs_from_records` and this fails.
#[test]
fn spawn_behaviour_row_ability_defs_load_before_the_startup_spawn() {
    let src = include_str!("../startup.rs");
    let defs = src
        .find("spawner::load_ability_defs(")
        .expect("startup loads ability defs");
    let spawn = src
        .find("spawn_npcs_from_records(")
        .expect("startup spawns NPCs");
    assert!(
        defs < spawn,
        "ability defs must be loaded before the startup NPC spawn"
    );
}

/// `start()` keeps `space_mgr` local and needs a database and a message
/// loop, so the NM-A16 wiring is pinned in the source: dropping the load
/// leaves every NPC projectile dealing damage at launch. Revert proof: delete
/// the `load_npc_projectile_travel` block in `startup.rs` and this fails.
#[test]
fn projectile_travel_rows_reach_the_space_manager_at_startup() {
    let src = include_str!("../startup.rs");
    assert!(src.contains("spawner::load_npc_projectile_travel(pool)"));
    assert!(src.contains("space_mgr.npc_combat_timing = NpcCombatTiming::from_rows(rows)"));
}

/// NM-A17: the tick loop must drain landed projectiles, or every deferred
/// hit queues forever and NPC damage never lands. Revert proof: delete or
/// comment out the `drain_due_hits` call in `message_loop.rs` and this fails.
#[test]
fn message_loop_drains_due_projectile_hits() {
    let src = include_str!("../message_loop.rs");
    assert!(
        src.lines().any(|l| {
            let l = l.trim_start();
            !l.starts_with("//")
                && l.contains("crate::cell::abilities::drain_due_hits(tx, &mut space_mgr")
        }),
        "run_cell_loop must call drain_due_hits outside a comment"
    );
}

/// NM-A25: the loop must feed the measured gap to the movement tick. Revert
/// proof: pass 1.0 and this fails.
#[test]
fn message_loop_steps_npc_movement_by_the_catch_up_scale() {
    let src = include_str!("../message_loop.rs");
    let live = |needle: &str| {
        src.lines().any(|l| {
            let l = l.trim_start();
            !l.starts_with("//") && l.contains(needle)
        })
    };
    assert!(
        live("npc_movement_tick_scaled(&mut space_mgr, step_scale)"),
        "the loop must pass step_scale to npc_movement_tick_scaled"
    );
    assert!(
        live("movement_step_scale(started.saturating_duration_since(prev))"),
        "the loop must measure the gap since the previous tick"
    );
}
