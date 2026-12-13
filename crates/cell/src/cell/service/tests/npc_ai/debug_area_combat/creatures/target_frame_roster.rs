//! What the server sends a witness's client about every roster NPC (NM-A04).
//!
//! NY-54b compared the Straegis Titan (79) with the NID (24) only, and never
//! compared cascade entries 8 and 16. These investigation tests run the
//! entity-enter path for every template of the Z14 roster
//! (`spawnlist_debug_area_roster.sql`) and the Z12 reference range
//! (`spawnlist_debug_area_reference.sql`), plus 79, and walk humanoid 82 and
//! creature 71 through select, switch, death and respawn. They pin today's
//! values; the worknote `docs/analysis/npc-combat-master/worknotes/nm-a04-target-frame.md`
//! holds the diff table. TEST ONLY / NOT TESTED LIVE.

use std::collections::HashMap;
use std::time::{Duration, Instant};

use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::{FOCUS, HEALTH};
use cimmeria_wire::mercury::aoi::compose_create_entity_cascade_body;
use cimmeria_wire::mercury::method_idx;
use tokio::sync::mpsc;

use super::super::live_db::{fight_space, set_pools, spawn};
use super::super::PLAYER;
use crate::cell::combat::BSF_DEAD;
use crate::cell::messages::{CellToBaseMsg, NpcAoIData};
use crate::cell::service::npc_ai::force_ai_state;
use crate::cell::service::ticks::npc_respawn_tick;
use crate::cell::spawner::{load_spawn_templates, SpawnRecord};
use crate::test_support::require_db_or_skip;

const NPC: u32 = 340_540;
const NPC2: u32 = 340_541;
/// The NID (template 24), the baseline every row is compared with.
const NID: i32 = 24;
/// Roster rows 14340-14349 and 14360-14364, reference rows 14300-14304, the Titan
/// (79), plus the Ashrak variant 1397 (14365).
const TEMPLATES: [i32; 22] = [
    74, 71, 75, 73, 80, 78, 77, 69, 70, 81, 1395, 34, 211, 1397, 82, 1396, 24, 4, 76, 1380, 1381,
    79,
];

/// `(method index, args)` of every frame of a cascade body, in order.
fn frames(body: &[u8], entity_id: u32) -> Vec<(u16, Vec<u8>)> {
    const EXTENDED_ENCODING_MARKER: u8 = 0xBD;
    let mut out = Vec::new();
    let mut i = 0;
    while i + 3 <= body.len() {
        let id = body[i];
        let len = u16::from_le_bytes([body[i + 1], body[i + 2]]) as usize;
        let payload = &body[i + 3..i + 3 + len];
        i += 3 + len;
        if id == EXTENDED_ENCODING_MARKER {
            continue;
        }
        let eid = u32::from_le_bytes(payload[..4].try_into().unwrap());
        if eid == entity_id {
            out.push((u16::from(id & 0x7F), payload[4..].to_vec()));
        }
    }
    out
}

/// `[min, cur, max]` of `stat_id` inside an `onStatUpdate` payload.
fn stat(args: &[u8], stat_id: i32) -> Option<[i32; 3]> {
    let count = u32::from_le_bytes(args[..4].try_into().unwrap()) as usize;
    (0..count).find_map(|n| {
        let v: Vec<i32> = args[4 + 16 * n..20 + 16 * n]
            .chunks(4)
            .map(|c| i32::from_le_bytes(c.try_into().unwrap()))
            .collect();
        (v[0] == stat_id).then(|| [v[1], v[2], v[3]])
    })
}

fn first(f: &[(u16, Vec<u8>)], m: u16) -> Option<&[u8]> {
    f.iter().find(|(i, _)| *i == m).map(|(_, a)| a.as_slice())
}

/// Lower-case hex of `bytes`, or `none`.
fn hex(bytes: Option<&[u8]>) -> String {
    bytes.map_or_else(
        || "none".to_string(),
        |b| b.iter().map(|x| format!("{x:02x}")).collect(),
    )
}

/// The `EnteredAoI` the witness gets for `id`.
fn entered(events: &[CellToBaseMsg], id: u32) -> (u8, u32, NpcAoIData) {
    events
        .iter()
        .find_map(|e| match e {
            CellToBaseMsg::EnteredAoI {
                witness_id,
                entity_id,
                class_id,
                level,
                npc_data,
                ..
            } if *witness_id == PLAYER && *entity_id == id => {
                Some((*class_id, *level, npc_data.clone().expect("NPC data")))
            }
            _ => None,
        })
        .expect("the witness receives an EnteredAoI for the NPC")
}

/// One token per message: its kind, the entity, and the first 8 argument bytes.
/// Sorted, because the order of messages within one AoI pass changes between runs.
fn summary(msgs: &[CellToBaseMsg]) -> String {
    let mut tokens: Vec<String> = msgs
        .iter()
        .map(|m| match m {
            CellToBaseMsg::EnteredAoI {
                witness_id,
                entity_id,
                ..
            } => format!("enter({witness_id},{entity_id})"),
            CellToBaseMsg::LeftAoI {
                witness_id,
                entity_id,
                ..
            } => format!("leave({witness_id},{entity_id})"),
            CellToBaseMsg::EntityMoved {
                witness_id,
                entity_id,
                ..
            } => format!("moved({witness_id},{entity_id})"),
            CellToBaseMsg::WitnessEntityMethod {
                witness_id,
                entity_id,
                method_index,
                args,
                ..
            } => format!(
                "m{method_index}({witness_id},{entity_id})={}",
                hex(Some(&args[..args.len().min(8)]))
            ),
            _ => "other".to_string(),
        })
        .collect();
    tokens.sort();
    tokens.join(" ")
}

/// The enter row for `template`: name, body set, components, the cascade
/// method order, Health and Focus on enter and in the base, and the payloads
/// of cascade entries 8 and 16.
async fn enter_row(
    pool: &sqlx::PgPool,
    templates: &HashMap<i32, SpawnRecord>,
    template: i32,
) -> String {
    let mut mgr = fight_space(pool, [0.0; 3]).await;
    set_pools(&mut mgr, PLAYER, 1000, 1000);
    mgr.connect_entity(PLAYER);
    spawn(&mut mgr, templates, NPC, template, 10.0, 0.0);
    let events = mgr.compute_aoi_changes();
    let (class_id, level, data) = entered(&events, NPC);
    let body = compose_create_entity_cascade_body(NPC, class_id, level, Some(&data));
    let f = frames(&body, NPC);
    let stats = first(&f, method_idx::ON_STAT_UPDATE);
    let base = first(&f, method_idx::ON_STAT_BASE_UPDATE);
    format!(
        "T{template} name={:?} body={:?} comp={} methods={:?} hp={:?} focus={:?} base_hp={:?} base_focus={:?} e8={} e16={}",
        data.name_id,
        data.body_set,
        data.components.len(),
        f.iter().map(|(m, _)| *m).collect::<Vec<u16>>(),
        stats.and_then(|a| stat(a, HEALTH)),
        stats.and_then(|a| stat(a, FOCUS)),
        base.and_then(|a| stat(a, HEALTH)),
        base.and_then(|a| stat(a, FOCUS)),
        hex(first(&f, 8)),
        hex(first(&f, 16)),
    )
}

/// The lifecycle of `template` (NPC) with the NID (NPC2) as the switch target:
/// select, switch, death, and respawn while the player still targets it.
/// Each step records the AoI pass after it. Death is a state write (no damage
/// path), so its row is the AoI pass after that write, not the death send path.
async fn lifecycle(
    pool: &sqlx::PgPool,
    templates: &HashMap<i32, SpawnRecord>,
    template: i32,
) -> Vec<String> {
    let mut mgr = fight_space(pool, [0.0; 3]).await;
    set_pools(&mut mgr, PLAYER, 1000, 1000);
    mgr.connect_entity(PLAYER);
    spawn(&mut mgr, templates, NPC, template, 10.0, 0.0);
    let mut log = vec![format!("enter: {}", summary(&mgr.compute_aoi_changes()))];

    // Select: the client's setTargetID stores the id; capture what the AoI pass sends.
    mgr.get_entity_mut(PLAYER).unwrap().current_target_id = Some(NPC as i32);
    log.push(format!("select: {}", summary(&mgr.compute_aoi_changes())));

    // Switch: a second NPC enters and the player retargets it.
    spawn(&mut mgr, templates, NPC2, NID, 30.0, 0.0);
    log.push(format!(
        "switch-in: {}",
        summary(&mgr.compute_aoi_changes())
    ));
    mgr.get_entity_mut(PLAYER).unwrap().current_target_id = Some(NPC2 as i32);
    log.push(format!("switch: {}", summary(&mgr.compute_aoi_changes())));
    mgr.get_entity_mut(PLAYER).unwrap().current_target_id = Some(NPC as i32);

    // Death: the NPC is Dead with its respawn deadline an hour away.
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.set_state_flag(BSF_DEAD);
    force_ai_state(npc, AiState::Dead);
    if let Some(hp) = npc.stats.get_mut(HEALTH) {
        hp.set_current(0);
    }
    npc.respawn_secs = Some(30);
    npc.respawn_at = Some(Instant::now() + Duration::from_secs(3600));
    log.push(format!("death: {}", summary(&mgr.compute_aoi_changes())));

    // Respawn while targeted: the deadline passes and the tick runs.
    let (tx, mut rx) = mpsc::channel(512);
    mgr.get_entity_mut(NPC).unwrap().respawn_at = Some(Instant::now() - Duration::from_millis(1));
    npc_respawn_tick(&tx, &mut mgr).await;
    let mut sent = Vec::new();
    while let Ok(m) = rx.try_recv() {
        sent.push(m);
    }
    log.push(format!("respawn: {}", summary(&sent)));
    log
}

/// Investigation (NM-A04): pins current behaviour; TEST ONLY, not a fix.
#[tokio::test]
async fn live_db_investigation_target_frame_roster_enter_rows() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let mut rows = Vec::new();
    for t in TEMPLATES {
        rows.push(enter_row(&pool, &templates, t).await);
    }
    assert_eq!(rows, PINNED_ENTER);
}

/// Investigation (NM-A04): pins current behaviour; TEST ONLY, not a fix.
#[tokio::test]
async fn live_db_investigation_target_frame_lifecycle_82_71() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let mut out = Vec::new();
    for t in [82, 71] {
        out.push(format!(
            "T{t}: {}",
            lifecycle(&pool, &templates, t).await.join(" | ")
        ));
    }
    assert_eq!(out, PINNED_LIFECYCLE);
}

const PINNED_ENTER: [&str; 22] = [
    "T74 name=Some(7940) body=Some(\"MOB_AMBRat.BS_MOB_Rat\") comp=1 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T71 name=Some(26846) body=Some(\"MOB_Carnosaur.BS_MOB_Carnosaur\") comp=1 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T75 name=None body=Some(\"MOB_Rhinolion.BS_MOB_Rhinolion00\") comp=1 methods=[9, 26, 10, 3, 17, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T73 name=Some(7485) body=Some(\"MOB_Lenny.BS_MOB_Lenny\") comp=1 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T80 name=Some(26844) body=Some(\"MOB_TwillaTree.BS_MOB_TwillaTree\") comp=2 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T78 name=Some(8090) body=Some(\"MOB_StraegisFighter.BS_MOB_StraegisFighter\") comp=1 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T77 name=Some(6979) body=Some(\"MOB_StraegisBeacon.BS_MOB_StraegisBeacon\") comp=1 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T69 name=Some(7438) body=Some(\"MOB_Goauld_Drone.MOB_Goauld_Drone\") comp=1 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T70 name=None body=Some(\"MOB_BattleWalker.BS_MOB_BattleWalker\") comp=1 methods=[9, 26, 10, 3, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T81 name=Some(8128) body=Some(\"MOB_AncientDrone.MOB_AncientDrone_BS\") comp=1 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T1395 name=Some(7552) body=Some(\"BS_HumanMale.BS_HumanMale\") comp=10 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 400, 400]) focus=Some([0, 200, 200]) base_hp=Some([0, 400, 400]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T34 name=Some(8168) body=Some(\"BS_JaffaMale.BS_JaffaMale\") comp=11 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T211 name=Some(7751) body=Some(\"BS_GoauldMale.BS_GoauldMale\") comp=7 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 2350, 2350]) focus=Some([0, 200, 200]) base_hp=Some([0, 2350, 2350]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    // 1397 is level 1 (211 is level 43): hp and base_hp print 250, not 2350, so
    // the printed values are pinned here.
    "T1397 name=Some(7751) body=Some(\"BS_GoauldMale.BS_GoauldMale\") comp=7 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T82 name=None body=Some(\"BS_JaffaMale.BS_JaffaMale\") comp=10 methods=[9, 26, 10, 3, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T1396 name=Some(7438) body=Some(\"MOB_Goauld_Drone.MOB_Goauld_Drone\") comp=1 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T24 name=Some(7417) body=Some(\"BS_HumanMale.BS_HumanMale\") comp=7 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T4 name=Some(6968) body=Some(\"MOB_CA_DroneTank.BS_MOB_DroneFlyer\") comp=1 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T76 name=None body=Some(\"MOB_ScavDog.BS_MOB_ScavDog\") comp=1 methods=[9, 26, 10, 3, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T1380 name=Some(8917) body=Some(\"BS_JaffaMale.BS_JaffaMale\") comp=11 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 450, 450]) focus=Some([0, 200, 200]) base_hp=Some([0, 450, 450]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T1381 name=Some(8918) body=Some(\"BS_JaffaMale.BS_JaffaMale\") comp=11 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 450, 450]) focus=Some([0, 200, 200]) base_hp=Some([0, 450, 450]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
    "T79 name=Some(7135) body=Some(\"MOB_StraegisTitan.BS_MOB_StraegisTitan\") comp=1 methods=[9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20] hp=Some([0, 250, 250]) focus=Some([0, 200, 200]) base_hp=Some([0, 250, 250]) base_focus=Some([0, 200, 200]) e8=01 e16=00000000",
];

const PINNED_LIFECYCLE: [&str; 2] = [
    "T82: enter: enter(1,340540) | select: moved(1,340540) | switch-in: enter(1,340541) moved(1,340540) | switch: moved(1,340540) moved(1,340541) | death: moved(1,340540) moved(1,340541) | respawn: enter(1,340540) leave(1,340540) other",
    "T71: enter: enter(1,340540) | select: moved(1,340540) | switch-in: enter(1,340541) moved(1,340540) | switch: moved(1,340540) moved(1,340541) | death: moved(1,340540) moved(1,340541) | respawn: enter(1,340540) leave(1,340540) other",
];
