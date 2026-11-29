//! Investigation (NM-B06): why the NID Guard (spawn 14300, template 24, world
//! 1300, at (100, 5.38, -860)) takes the cover node it does when the player
//! stands 8, 12 and 18 m east of it. Two views: the scorer's table over the
//! seed cover (no DB) and the live AI passes over the DB cover (live DB).
//! TEST ONLY / NOT TESTED LIVE: these pin current behaviour and change no
//! runtime code. The findings are in `docs/analysis/npc-combat-master/worknotes/nm-b06-nid-cover.md`.

use cimmeria_common::Vector3;
use tokio::sync::mpsc;

use super::super::live_db::pass;
use super::super::{add_player, cover_nodes, held, npc_id, scene, world_records, PLAYER, WORLD_ID};
use super::ref_row;
use crate::cell::cover::{
    load_cover_nodes, load_cover_sets, pick_best_traced, score_node, Cover, CoverNode,
    CoverReservations, CoverSlotKey, CoverWeights, PickTrace, ScoringContext,
};
use crate::cell::spawner::{load_spawns_from_db, SpawnRecord};

/// The player's distances east of the NID, in metres.
const DISTANCES: [f32; 3] = [8.0, 12.0, 18.0];
/// The NID's seed spawn id (its entity id is `npc_id`, `NPC_BASE + 14300`).
const NID_SPAWN: i32 = 14300;

/// The NID row from the seed spawnlist.
fn nid_seed_row() -> SpawnRecord {
    let records = world_records();
    let row = ref_row(&records, "DebugArea_Ref_NID");
    assert_eq!(row.spawn_id, NID_SPAWN, "the NID is spawn 14300");
    row.clone()
}

/// Where the NID stands: `(x, y, z)` of its seed row.
fn nid_at(row: &SpawnRecord) -> Vector3 {
    Vector3::new(row.x, row.y, row.z)
}

/// The player `d` metres east of `npc`, on the NID's floor.
fn player_east(npc: Vector3, d: f32) -> Vector3 {
    Vector3::new(npc.x + d, npc.y, npc.z)
}

/// Every candidate the scorer weighs for the NID at `npc` against a threat at
/// `threat`, with its score and the two geometric inputs, one line each. The
/// node is `rear` when it stands west of the NID, behind it from the player.
fn candidate_table(cover: &Cover, npc: Vector3, threat: Vector3) -> Vec<String> {
    let ctx = ScoringContext::new(npc, threat);
    let weights = CoverWeights::default();
    let mut lines: Vec<String> = cover
        .index
        .nearby(WORLD_ID, &npc, ctx.max_move_dist, Some(2.0))
        .into_iter()
        .filter_map(|idx| cover.index.node(idx))
        .map(|n: &CoverNode| {
            let score = score_node(n, &ctx, &weights, 0);
            let rear = if n.pos.x < npc.x { "rear" } else { "front" };
            format!(
                "{}/{} {rear} at ({:.2}, {:.2}, {:.2}): move {:.2} m, threat {:.2} m, score {score:.4}",
                n.chunk_id,
                n.node_id,
                n.pos.x,
                n.pos.y,
                n.pos.z,
                n.pos.distance_to(&npc),
                n.pos.distance_to(&threat),
            )
        })
        .collect();
    lines.sort();
    lines
}

/// The scorer's pick for the NID at `npc` against `threat`, with the same
/// default limits the seek uses before a shot (no threat limit, 30 m walk).
fn pick(cover: &Cover, npc: Vector3, threat: Vector3) -> PickTrace {
    pick_best_traced(
        &cover.index,
        WORLD_ID,
        &CoverReservations::default(),
        &ScoringContext::new(npc, threat),
        &CoverWeights::default(),
        &[],
    )
}

/// Investigation (NM-B06): pins current behaviour; TEST ONLY, not a fix.
/// The seed cover, scored by the scorer for the NID at each player distance.
/// Prints the candidate table and the pick; the pinned node is the pick at
/// 8 m, the one NM-B06 asks about.
#[test]
fn investigation_nid_cover_scores() {
    let row = nid_seed_row();
    let npc = nid_at(&row);
    let cover = Cover::from_loaded(Vec::new(), cover_nodes());
    for d in DISTANCES {
        let threat = player_east(npc, d);
        let trace = pick(&cover, npc, threat);
        eprintln!("NID vs player {d} m east: scanned {}", trace.scanned);
        for line in candidate_table(&cover, npc, threat) {
            eprintln!("  {line}");
        }
        eprintln!("  pick {:?}", trace.best);
        eprintln!("  runners-up {:?}", trace.runners_up);
    }
}

/// Investigation (NM-B06): pins current behaviour; TEST ONLY, not a fix.
/// The live AI, over the DB cover: the NID at each player distance, six AI
/// passes each, recording the slot it holds after each pass. Needs the
/// database (the cover and the spawn row come from it).
#[tokio::test]
async fn live_db_investigation_nid_cover_choice() {
    let pool = crate::test_support::require_db_or_skip!();
    let sets = load_cover_sets(&pool).await.expect("cover sets load");
    let nodes = load_cover_nodes(&pool).await.expect("cover nodes load");
    let nid = load_spawns_from_db(&pool)
        .await
        .expect("load_spawns_from_db must succeed")
        .into_iter()
        .find(|r| r.spawn_id == NID_SPAWN)
        .expect("spawn 14300 is seeded");
    let npc_pos = nid_at(&nid);
    let id = npc_id(&nid);
    const PASSES: usize = 6;
    for d in DISTANCES {
        // The real mesh and occluder; the cover is replaced by the DB's.
        let mut mgr = scene(&[]).expect("the real mesh and occluder are needed");
        mgr.cover = Cover::from_loaded(sets.clone(), nodes.clone());
        mgr.spawn_npc_from_record(id, &nid).expect("spawn the NID");
        crate::cell::service::npc_ai::force_ai_state(
            mgr.get_entity_mut(id).unwrap(),
            cimmeria_entity::cell_entity::AiState::Idle,
        );
        let threat = player_east(npc_pos, d);
        add_player(&mut mgr, PLAYER, [threat.x, threat.y, threat.z]);
        let (tx, mut rx) = mpsc::channel(65_536);
        let mut slots: Vec<Option<CoverSlotKey>> = Vec::new();
        for _ in 0..PASSES {
            pass(&mut mgr, &[id], &tx, &mut rx).await;
            slots.push(held(&mgr, id));
        }
        eprintln!("NID vs player {d} m east: held per pass {slots:?}");
    }
}
