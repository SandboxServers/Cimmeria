//! The shared shape of the creature roster tests that run the 15 m untouched
//! and 2 m strike fights (NR-22 to NR-24). Each test loads its template, checks
//! its set, then hands its NPC to this helper.

use std::collections::HashMap;

use cimmeria_entity::stats::{FOCUS, HEALTH};
use tokio::sync::mpsc;

use super::super::live_db::{fight_space, pass, set_pools, spawn};
use super::super::PLAYER;
use crate::cell::spawner::SpawnRecord;

/// Runs the 15 m untouched and 2 m strike fights for one roster NPC of
/// `template_id`, named `label` in failure messages. Through both fights the
/// NPC never knows 592. Revert proof: a NULL set on the template leaves no
/// abilities, so the caller's first check fails.
pub(super) async fn assert_strikes_in_reach_only(
    pool: &sqlx::PgPool,
    templates: &HashMap<i32, SpawnRecord>,
    npc: u32,
    template_id: i32,
    label: &str,
) {
    let (tx, mut rx) = mpsc::channel(65_536);

    let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
    set_pools(&mut mgr, PLAYER, 1000, 1000);
    mgr.connect_entity(PLAYER);
    spawn(&mut mgr, templates, npc, template_id, 15.0, 0.0);
    let _ = mgr.compute_aoi_changes();
    for _ in 0..2 {
        pass(&mut mgr, &[npc], &tx, &mut rx).await;
        let known = mgr.get_entity(npc).unwrap().abilities.known_ability_ids();
        assert!(!known.contains(&592), "{label} knows {known:?}");
    }
    let p = mgr.get_entity(PLAYER).unwrap();
    let (health, focus) = (
        p.stats.get(HEALTH).unwrap().cur,
        p.stats.get(FOCUS).unwrap().cur,
    );
    assert_eq!((health, focus), (1000, 1000), "no attack lands at 15 m");

    let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
    set_pools(&mut mgr, PLAYER, 1000, 1000);
    mgr.connect_entity(PLAYER);
    spawn(&mut mgr, templates, npc, template_id, 2.0, 0.0);
    let _ = mgr.compute_aoi_changes();
    for _ in 0..3 {
        pass(&mut mgr, &[npc], &tx, &mut rx).await;
        let known = mgr.get_entity(npc).unwrap().abilities.known_ability_ids();
        assert!(!known.contains(&592), "{label} knows {known:?}");
    }
    let p = mgr.get_entity(PLAYER).unwrap();
    let (health, focus) = (
        p.stats.get(HEALTH).unwrap().cur,
        p.stats.get(FOCUS).unwrap().cur,
    );
    assert!(
        health < 1000 || focus < 1000,
        "the attack reached the player at 2 m: health {health}, focus {focus}"
    );
}
