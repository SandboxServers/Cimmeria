//! Investigation (NM-B06): why the NID Guard (spawn 14300, template 24, world
//! 1300, at (100, 5.38, -860)) takes the cover node it does when the player
//! stands 8, 12 and 18 m east of it. Two views: the scorer's table over the
//! seed cover (no DB) and the live AI passes over the DB cover (live DB).
//! Two picks are shown. The unlimited pick is the scorer's raw preference (no
//! reach limits). The seek pick applies the reach limits the AI uses when the
//! target is in range (`IN_RANGE_MAX_MOVE`), so it is what the NID can choose.
//! TEST ONLY / NOT TESTED LIVE: these pin current behaviour and change no
//! runtime code. The findings are in `docs/analysis/npc-combat-master/worknotes/nm-b06-nid-cover.md`.

use cimmeria_common::Vector3;
use tokio::sync::mpsc;

use super::super::live_db::pass;
use super::super::{add_player, cover_nodes, held, npc_id, scene, world_records, PLAYER, WORLD_ID};
use super::ref_row;
use crate::cell::cover::{
    load_cover_nodes, load_cover_sets, pick_best_traced, score_node, Cover, CoverNode,
    CoverReservations, CoverSlotKey, CoverWeights, PickTrace, ScoringContext, IN_RANGE_MAX_MOVE,
    MAX_COVER_DISTANCE, PICK_RANGE_MARGIN,
};
use crate::cell::spawner::{load_spawns_from_db, SpawnRecord};

/// The player's distances east of the NID, in metres.
const DISTANCES: [f32; 3] = [8.0, 12.0, 18.0];
/// The NID's seed spawn id (its entity id is `npc_id`, `NPC_BASE + 14300`).
const NID_SPAWN: i32 = 14300;
/// The node the unlimited scorer picks for the NID at every distance in `DISTANCES`.
const TABLE_PICK: (i32, i32) = (130000176, 0);
/// The nearest pickable candidate (`130000145/0` is 0.35 m nearer but faces away),
/// which the live NID holds from AI pass 2 on.
const NEAR_NODE: (i32, i32) = (130000145, 1);
/// The threat reach the seek uses: `combat::NPC_ATTACK_RANGE`, the default max
/// range in `fight.rs`. The NID ability's own range may be lower, which only
/// narrows the limit.
const SEEK_ATTACK_RANGE: f32 = 30.0;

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

/// The cosine of the angle between the node's facing and the direction from
/// the node to the threat, horizontal: +1 facing the threat, -1 facing away.
fn facing_cos(n: &CoverNode, threat: Vector3) -> f32 {
    let (dx, dz) = (threat.x - n.pos.x, threat.z - n.pos.z);
    let len = (dx * dx + dz * dz).sqrt().max(1e-3);
    (dx * n.orient.cos() + dz * n.orient.sin()) / len
}

/// The weighted terms of `score_node` for `n`, in table order: distance,
/// orientation (`def_cover` + `off_cover`), walk (`move_`), cross path and
/// quality. A copy of the scorer's formula, term by term; `candidate_table`
/// checks that the terms sum to `score_node`, so a drift fails the test.
fn weighted_terms(n: &CoverNode, ctx: &ScoringContext, w: &CoverWeights) -> [f32; 5] {
    let move_dist = n.pos.distance_to(&ctx.npc_pos);
    let threat_dist = n.pos.distance_to(&ctx.threat_pos);
    let dist = (threat_dist / MAX_COVER_DISTANCE).min(1.0);
    let def = ((facing_cos(n, ctx.threat_pos) + 1.0) / 2.0).clamp(0.0, 1.0);
    let walk = (1.0 - move_dist / MAX_COVER_DISTANCE).max(0.0);
    let (ax, az) = (n.pos.x - ctx.npc_pos.x, n.pos.z - ctx.npc_pos.z);
    let (tx, tz) = (
        ctx.threat_pos.x - ctx.npc_pos.x,
        ctx.threat_pos.z - ctx.npc_pos.z,
    );
    let cos_path = (ax * tx + az * tz)
        / ((ax * ax + az * az).sqrt().max(1e-3) * (tx * tx + tz * tz).sqrt().max(1e-3));
    let cross = ((cos_path + 1.0) / 2.0).clamp(0.0, 1.0);
    [
        w.distance * dist,
        (w.def_cover + w.off_cover) * def,
        w.move_ * walk,
        w.cross_path * cross,
        w.cover * n.quality.score_factor(),
    ]
}

/// Every candidate the scorer weighs for the NID at `npc` against a threat at
/// `threat`, with its score, its five weighted terms and its geometry, one line each,
/// sorted by id. `rear` means the node stands west of the NID, behind it from
/// the player; `facing_threat` or `facing_away` says whether its facing has a
/// positive cosine with the player.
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
            let terms = weighted_terms(n, &ctx, &weights);
            let sum: f32 = terms.iter().sum();
            assert!(
                (sum - score).abs() < 1e-4,
                "terms sum {sum} but score_node gives {score} for {}/{}",
                n.chunk_id,
                n.node_id
            );
            let rear = if n.pos.x < npc.x { "rear" } else { "front" };
            let facing = if facing_cos(n, threat) > 0.0 {
                "facing_threat"
            } else {
                "facing_away"
            };
            let [dist, orient, walk, cross, quality] = terms;
            format!(
                "{}/{} {rear} {facing} at ({:.2}, {:.2}, {:.2}): move {:.2} m, threat {:.2} m, score {score:.4} = dist {dist:.3} + orient {orient:.3} + walk {walk:.3} + cross {cross:.3} + quality {quality:.3}",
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

/// The scorer's unlimited pick for the NID at `npc` against `threat`: no reach
/// limits (every node within `MAX_COVER_DISTANCE`). This is the scorer's raw
/// preference, NOT the limits the seek uses.
fn pick_unlimited(cover: &Cover, npc: Vector3, threat: Vector3) -> PickTrace {
    pick_best_traced(
        &cover.index,
        WORLD_ID,
        &CoverReservations::default(),
        &ScoringContext::new(npc, threat),
        &CoverWeights::default(),
        &[],
    )
}

/// The pick the AI can choose for the NID at `npc` against `threat`, with the
/// reach limits of the seek when the target is in range: the threat limit is
/// `SEEK_ATTACK_RANGE - PICK_RANGE_MARGIN` and the walk cap is
/// `IN_RANGE_MAX_MOVE` (`ai_integration.rs`). The seek's shot check (`has_shot`)
/// is not modelled here, and no slot is reserved.
fn pick_seek(cover: &Cover, npc: Vector3, threat: Vector3) -> PickTrace {
    pick_best_traced(
        &cover.index,
        WORLD_ID,
        &CoverReservations::default(),
        &ScoringContext::new(npc, threat)
            .with_limits(SEEK_ATTACK_RANGE - PICK_RANGE_MARGIN, IN_RANGE_MAX_MOVE),
        &CoverWeights::default(),
        &[],
    )
}

/// Investigation (NM-B06): pins current behaviour; TEST ONLY, not a fix.
/// The seed cover, scored by the scorer for the NID at each player distance.
/// Prints the candidate table, the unlimited pick and the seek pick, and
/// asserts the unlimited pick is `130000176/0`, the seek pick is `130000145/1`
/// and `130000145/1` is a candidate, at each distance.
#[test]
fn investigation_nid_cover_scores() {
    let row = nid_seed_row();
    let npc = nid_at(&row);
    let cover = Cover::from_loaded(Vec::new(), cover_nodes());
    for d in DISTANCES {
        let threat = player_east(npc, d);
        let trace = pick_unlimited(&cover, npc, threat);
        let seek = pick_seek(&cover, npc, threat);
        let lines = candidate_table(&cover, npc, threat);
        eprintln!("NID vs player {d} m east: scanned {}", trace.scanned);
        for line in &lines {
            eprintln!("  {line}");
        }
        eprintln!("  unlimited pick {:?}", trace.best);
        eprintln!("  unlimited runners-up {:?}", trace.runners_up);
        eprintln!("  seek pick {:?}", seek.best);
        eprintln!("  seek runners-up {:?}", seek.runners_up);
        assert_eq!(
            trace.best.map(|c| (c.chunk_id, c.node_id)),
            Some(TABLE_PICK),
            "table pick at {d} m"
        );
        assert_eq!(
            seek.best.map(|c| (c.chunk_id, c.node_id)),
            Some(NEAR_NODE),
            "seek pick at {d} m"
        );
        let near = format!("{}/{} ", NEAR_NODE.0, NEAR_NODE.1);
        assert!(
            lines.iter().any(|l| l.starts_with(&near)),
            "{near}is a candidate at {d} m"
        );
    }
}

/// Investigation (NM-B06): pins current behaviour; TEST ONLY, not a fix.
/// The live AI, over the DB cover: the NID at each player distance, 6 AI
/// passes each, recording the slot it holds after each pass. Pass 1 holds
/// nothing and the last pass holds `130000145/1`. Needs the database (the
/// cover and the spawn row come from it).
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
        assert_eq!(slots[0], None, "pass 1 holds nothing at {d} m");
        assert_eq!(
            slots[PASSES - 1],
            Some(CoverSlotKey::new(NEAR_NODE.0, NEAR_NODE.1)),
            "held after pass {PASSES} at {d} m"
        );
    }
}
