//! NM-D05-F1: which ability and `onSequence` the hostile drone (template 1396,
//! faction 10, set 373, spawn 14364) uses on the player. TEST ONLY / NOT TESTED LIVE.

use std::collections::BTreeSet;

use tokio::sync::mpsc;

use super::super::live_db::{fight_space, set_pools, spawn};
use super::observed_pass::pass_observed;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::spawner::{load_event_set_sequences, load_spawn_templates};
use crate::mercury::method_idx::ON_SEQUENCE;
use crate::test_support::require_db_or_skip;
use cimmeria_entity::stats::HEALTH;

const PLAYER: u32 = 1;
const DRONE: u32 = 200_903;
const TEMPLATE: i32 = 1396;
const WATCHER: [f32; 3] = [6.0, 0.0, -8.0];
const PASSES: usize = 10;
/// The kit of set 373 (NM-D05 pinned it: `[1216]`).
const KIT: [i32; 1] = [1216];
/// The distinct `onSequence` ids seen in ten passes: 15 from the drone (source,
/// cast 1) and 314 onto the player (hit, cast 0), one pair per cast of 1216.
const OBSERVED_SEQUENCES: &[i32] = &[15, 314];

/// Investigation (NM-D05-F1): pins current behaviour; TEST ONLY, not a fix.
/// The launch assert catches a drone that stops casting or casts outside its
/// kit; the sequence assert catches a changed or newly missing `onSequence`.
#[tokio::test]
async fn live_db_investigation_hostile_drone_1396_cast_ability_and_sequence() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let mut mgr = fight_space(&pool, WATCHER).await;
    mgr.sequence_map = load_event_set_sequences(&pool).await.expect("sequences");
    set_pools(&mut mgr, PLAYER, 1_000_000, 1_000_000);
    spawn(&mut mgr, &templates, DRONE, TEMPLATE, 0.0, 0.0);
    mgr.connect_entity(PLAYER);
    let _ = mgr.compute_aoi_changes();
    let (tx, mut rx) = mpsc::channel(65_536);

    let mut launches = 0;
    let mut sequences = BTreeSet::new();
    for n in 1..=PASSES {
        let log = pass_observed(&mut mgr, DRONE, &tx, &mut rx).await;
        let e = mgr.get_entity(DRONE).unwrap();
        println!(
            "pass={n} launched={:?} state={:?} player_hp={}",
            log.launched,
            e.ai_state(),
            mgr.get_entity(PLAYER)
                .unwrap()
                .stats
                .get(HEALTH)
                .unwrap()
                .cur,
        );
        for id in &log.launched {
            assert!(
                KIT.contains(id),
                "launched {id} is outside the drone kit {KIT:?}"
            );
        }
        launches += log.launched.len();
        for m in &log.msgs {
            let (entity, args) = match m {
                CellToBaseMsg::WitnessEntityMethod {
                    witness_id: PLAYER,
                    entity_id,
                    method_index: ON_SEQUENCE,
                    args,
                    ..
                } => (*entity_id, args),
                CellToBaseMsg::EntityMethodCall {
                    entity_id: PLAYER,
                    method_index: ON_SEQUENCE,
                    args,
                } => (PLAYER, args),
                _ => continue,
            };
            let seq = i32::from_le_bytes(args[0..4].try_into().unwrap());
            let cast = i32::from_le_bytes(args[args.len() - 4..].try_into().unwrap());
            println!("  entity={entity} sequence={seq} cast={cast}");
            if entity == DRONE || entity == PLAYER {
                sequences.insert(seq);
            }
        }
    }
    println!("launches={launches} sequences={sequences:?}");
    assert!(
        launches >= 1,
        "the hostile drone launched nothing in {PASSES} passes"
    );
    let seen: Vec<i32> = sequences.into_iter().collect();
    assert_eq!(seen, OBSERVED_SEQUENCES, "distinct onSequence ids");
}
