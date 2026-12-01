//! NM-D03 (TEST ONLY, NOT TESTED LIVE): the PRU (template 4, spawn 14301)
//! attack runs and shows in the log, but no melee animation plays. This pins
//! which ability the PRU casts at melee range, its event set, and the
//! `onSequence` each cast sends. The PRU's explicit set is [221] (set 2), so
//! the 592 `NPC_DEFAULT_ABILITY` fallback should never launch; the run records
//! it either way.
//!
//! Evidence class: CURRENT CIMMERIA IMPLEMENTATION (seeded rows, live DB).
//! Status: Current Cimmeria runtime observed; TEST ONLY / NOT TESTED LIVE.
//! Findings NF-07 and NF-12; the D-NM20 question is in the worknote.

use std::collections::HashMap;

use cimmeria_content_engine::chain::ChainEngine;
use tokio::sync::mpsc;

use crate::cell::abilities::warmup_tick;
use crate::cell::content::EngineEvents;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::npc_ai_tick;
use crate::cell::spawner::{load_event_set_sequences, load_spawn_templates};
use crate::mercury::method_idx::ON_SEQUENCE;
use crate::test_support::require_db_or_skip;

use super::super::live_db::{fight_space, set_pools, spawn};
use super::super::PLAYER;

/// The PRU's spawn id in the test space (distinct from the reference rows).
const NPC: u32 = 300_401;

/// One ordered log row: a launch, or an `onSequence` send.
#[derive(Debug, Clone, PartialEq)]
enum Row {
    /// The AI launched `ability` (named `name`, event set `event_set`) as a
    /// new cast, the player `dist` m away.
    Launch {
        ability: i32,
        name: String,
        event_set: Option<i32>,
        dist: f32,
    },
    /// An `onSequence` reached the player. `cast` is the InstanceId (the last
    /// 4 bytes of the args), `ability` is the cast's ability (taken from the
    /// last launch when the cast is first seen) and `sequence` is the
    /// KismetEventSetSeqID (args bytes 0-3).
    Send {
        cast: i32,
        ability: i32,
        sequence: i32,
    },
}

/// Run `secs` of 100 ms passes (AI tick, warmup fired at once, drain) with a
/// PRU spawned at `start_x` metres from a player with 1,000,000 pools, and
/// return the ordered launch and send rows.
async fn run_pru(pool: &sqlx::PgPool, start_x: f32, secs: u64) -> Vec<Row> {
    let templates = load_spawn_templates(pool).await.expect("templates load");
    let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
    mgr.sequence_map = load_event_set_sequences(pool).await.expect("sequences");
    set_pools(&mut mgr, PLAYER, 1_000_000, 1_000_000);
    mgr.connect_entity(PLAYER);
    spawn(&mut mgr, &templates, NPC, 4, start_x, 0.0);
    let _ = mgr.compute_aoi_changes();
    let (tx, mut rx) = mpsc::channel(65_536);
    let engine = ChainEngine::new();
    let events = EngineEvents(&engine);

    let mut rows = Vec::new();
    let mut casts: HashMap<i32, i32> = HashMap::new();
    let mut was_cooling: std::collections::HashSet<i32> = Default::default();
    let mut last_launch = -1;
    for _ in 0..secs * 10 {
        npc_ai_tick(&tx, &mut mgr, &events).await;
        // NM-A10: finish the turn the aim gate held
        crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(
            &tx, &mut mgr, &events,
        )
        .await;
        if let Some(pc) = mgr
            .get_entity_mut(NPC)
            .and_then(|e| e.pending_cast.as_mut())
        {
            pc.fire_at = std::time::Instant::now();
        }
        warmup_tick(&tx, &mut mgr, &events).await;
        // A launch is seen as its cooldown starting (a warmup of 0 fires
        // inside the AI tick, so no pending cast is left to read).
        let known = mgr
            .get_entity(NPC)
            .map(|e| e.abilities.known_ability_ids())
            .unwrap_or_default();
        for ability in known {
            let cooling = mgr
                .get_entity(NPC)
                .is_some_and(|e| e.abilities.is_on_cooldown(ability));
            if cooling && !was_cooling.contains(&ability) {
                let p = mgr.get_entity(PLAYER).unwrap().position;
                let n = mgr.get_entity(NPC).unwrap().position;
                let dist = (p.x - n.x).hypot(p.z - n.z);
                last_launch = ability;
                let def = mgr.ability_defs.get(&ability);
                rows.push(Row::Launch {
                    ability,
                    name: def.map(|d| d.name.clone()).unwrap_or_default(),
                    event_set: def.and_then(|d| d.event_set_id),
                    dist,
                });
                was_cooling.insert(ability);
            } else if !cooling {
                was_cooling.remove(&ability);
            }
        }
        while let Ok(m) = rx.try_recv() {
            if let CellToBaseMsg::WitnessEntityMethod {
                witness_id: PLAYER,
                entity_id: NPC,
                method_index: ON_SEQUENCE,
                args,
                ..
            } = m
            {
                let sequence = i32::from_le_bytes(args[0..4].try_into().unwrap());
                let cast = i32::from_le_bytes(args[args.len() - 4..].try_into().unwrap());
                let ability = *casts.entry(cast).or_insert(last_launch);
                rows.push(Row::Send {
                    cast,
                    ability,
                    sequence,
                });
            }
        }
        tokio::time::sleep(std::time::Duration::from_millis(100)).await;
    }
    rows
}

/// Investigation (NM-D03): pins current behaviour; TEST ONLY, not a fix.
/// A PRU at 2 m (melee range) launches only Energy Shock (221, Ranged Energy
/// Damage, event set 802) and never the 592 fallback. Each `onSequence` the
/// player receives is recorded with its cast's ability and sequence id.
/// Revert proof: a changed ability set, a different event set or name on 221,
/// a send whose sequence is not 1866 (for example a 592 cast, event set 3), or
/// no send at all fails here by name. Launch rows come from cooldown starts, so
/// a cooldown-0 ability such as 592 is seen only through its sequence id.
#[tokio::test]
async fn live_db_investigation_pru_melee_casts() {
    let pool = require_db_or_skip!();
    let rows = run_pru(&pool, 2.0, 20).await;
    eprintln!("NM-D03 PRU melee rows: {rows:#?}");
    let launches: Vec<(i32, String, Option<i32>, f32)> = rows
        .iter()
        .filter_map(|r| match r {
            Row::Launch {
                ability,
                name,
                event_set,
                dist,
            } => Some((*ability, name.clone(), *event_set, *dist)),
            _ => None,
        })
        .collect();
    assert!(
        !launches.is_empty(),
        "the PRU must cast at melee range: {rows:#?}"
    );
    assert!(
        launches.iter().all(|(a, ..)| *a == 221),
        "the PRU's only ability is Energy Shock (221): {launches:?}"
    );
    assert!(
        launches.iter().all(|(_, name, ..)| name == "Energy Shock"),
        "221 is named Energy Shock: {launches:?}"
    );
    assert!(
        launches.iter().all(|(_, _, es, _)| *es == Some(802)),
        "221 carries event set 802: {launches:?}"
    );
    assert!(
        rows.iter()
            .any(|r| matches!(r, Row::Send { ability: 221, .. })),
        "a 221 cast sends an onSequence to the player: {rows:#?}"
    );
    let sequences: Vec<i32> = rows
        .iter()
        .filter_map(|r| match r {
            Row::Send { sequence, .. } => Some(*sequence),
            _ => None,
        })
        .collect();
    eprintln!("NM-D03 PRU onSequence ids: {sequences:?}");
    assert!(
        !sequences.is_empty() && sequences.iter().all(|s| *s == 1866),
        "every PRU onSequence is the Energy Shock beam 1866 (event set 802), so no 592 cast (event set 3) was sent: {sequences:?}"
    );
}
