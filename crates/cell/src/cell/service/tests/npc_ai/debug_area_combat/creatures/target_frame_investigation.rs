//! What the server sends a witness's client about an NPC it may target (NY-54b).
//!
//! The client target frame (portrait, name, Health, Focus) fills from the
//! NPC's `createOnClient()` cascade and the later `onStatUpdate` rows. These
//! investigation tests spawn the Straegis Titan (template 79) and a working
//! humanoid (NID, template 24), connect `PLAYER`, and capture what the
//! witness receives on entity enter (the `EnteredAoI` event and the cascade
//! body the base composes from it) and after one player hit (the witness
//! fan-out). They pin today's values; the worknote
//! `docs/analysis/npc-combat-v1-2/worknotes/ny-54b-target-frame.md` tabulates
//! 79 against 24. TEST ONLY / NOT TESTED LIVE.

use std::collections::HashMap;

use cimmeria_entity::cell_entity::EntityTint;
use cimmeria_entity::stats::{FOCUS, HEALTH};
use cimmeria_wire::mercury::aoi::compose_create_entity_cascade_body;
use cimmeria_wire::mercury::method_idx;
use tokio::sync::mpsc;

use super::super::live_db::{fight_space, set_pools, spawn};
use super::super::PLAYER;
use crate::cell::messages::{CellToBaseMsg, NpcAoIData};
use crate::cell::spawner::{load_spawn_templates, SpawnRecord};
use crate::test_support::require_db_or_skip;

const NPC: u32 = 340_540;
/// Hand-built ranged hit (the pistol auto attack shape from `zero_health_guard`):
/// ability 579 into effect 641, 80 Focus damage, no ammo.
const HIT: i32 = 579;

/// Mercury's extended-encoding frame id (`cimmeria_mercury::channel_bundle`,
/// not a dependency of this crate); those frames carry no entity method.
const EXTENDED_ENCODING_MARKER: u8 = 0xBD;

/// `(method index, args)` of every frame of a cascade body, in order.
fn frames(body: &[u8], entity_id: u32) -> Vec<(u16, Vec<u8>)> {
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

fn i32_of(args: &[u8]) -> i32 {
    i32::from_le_bytes(args[..4].try_into().unwrap())
}

fn first(f: &[(u16, Vec<u8>)], m: u16) -> Option<&[u8]> {
    f.iter().find(|(i, _)| *i == m).map(|(_, a)| a.as_slice())
}

/// Everything the witness is told about the NPC, as pinned values.
#[derive(Debug, PartialEq)]
struct Sent {
    class_id: u8,
    level: u32,
    name_id: Option<i32>,
    display_name: Option<String>,
    faction: u8,
    alignment: u8,
    entity_flags: u64,
    interaction_type: i64,
    event_set_id: Option<i32>,
    tint: Option<EntityTint>,
    state_field: u32,
    body_set: Option<String>,
    static_mesh: Option<String>,
    n_components: usize,
    /// Cascade method indices, in send order.
    cascade_methods: Vec<u16>,
    wire_name_id: Option<i32>,
    wire_level: Option<i32>,
    wire_faction: Option<u8>,
    wire_alignment: Option<u8>,
    enter_health: Option<[i32; 3]>,
    enter_focus: Option<[i32; 3]>,
    base_health: Option<[i32; 3]>,
    base_focus: Option<[i32; 3]>,
    /// Methods fanned to the witness for the NPC after one hit.
    hit_methods: Vec<u16>,
    hit_health: Option<[i32; 3]>,
    hit_focus: Option<[i32; 3]>,
    hit_landed: bool,
}

async fn capture(
    pool: &sqlx::PgPool,
    templates: &HashMap<i32, SpawnRecord>,
    template_id: i32,
) -> Sent {
    let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
    set_pools(&mut mgr, PLAYER, 1000, 1000);
    mgr.connect_entity(PLAYER);
    spawn(&mut mgr, templates, NPC, template_id, 10.0, 0.0);
    let events = mgr.compute_aoi_changes();
    let (class_id, level, data): (u8, u32, NpcAoIData) = events
        .iter()
        .find_map(|e| match e {
            CellToBaseMsg::EnteredAoI {
                witness_id,
                entity_id,
                class_id,
                level,
                npc_data,
                ..
            } if *witness_id == PLAYER && *entity_id == NPC => {
                Some((*class_id, *level, npc_data.clone().expect("NPC data")))
            }
            _ => None,
        })
        .expect("the witness receives an EnteredAoI for the NPC");
    let body = compose_create_entity_cascade_body(NPC, class_id, level, Some(&data));
    let f = frames(&body, NPC);
    let stats = first(&f, method_idx::ON_STAT_UPDATE);
    let base = first(&f, method_idx::ON_STAT_BASE_UPDATE);

    // One player hit.
    let mut params = HashMap::new();
    params.insert("FocusDamage".to_string(), "80".to_string());
    mgr.effect_defs.insert(
        641,
        cimmeria_entity::abilities::EffectDef {
            effect_id: 641,
            script_name: Some("RangedPhysicalDamage".to_string()),
            params,
            ..Default::default()
        },
    );
    mgr.ability_defs.insert(
        HIT,
        cimmeria_entity::abilities::AbilityDef {
            ability_id: HIT,
            name: "Pistol Auto Attack".to_string(),
            cooldown: 0.5,
            is_ranged: true,
            min_range: 0.0,
            max_range: 30.0,
            warmup: 0.0,
            flags: 0,
            target_type_id: 0,
            effect_ids: vec![641],
            moniker_ids: vec![],
            item_monikers: vec![],
            required_ammo: 0,
            event_set_id: None,
            velocity: 0.0,
            type_id: Default::default(),
            passive: false,
        },
    );
    mgr.get_entity_mut(PLAYER)
        .unwrap()
        .abilities
        .add_ability(HIT);
    let (tx, mut rx) = mpsc::channel(65_536);
    let landed =
        crate::cell::abilities::handle_use_ability(PLAYER, HIT, NPC as i32, &tx, &mut mgr).await;
    let mut hit_methods = Vec::new();
    let (mut hit_health, mut hit_focus) = (None, None);
    while let Ok(m) = rx.try_recv() {
        if let CellToBaseMsg::WitnessEntityMethod {
            witness_id,
            entity_id,
            method_index,
            args,
            ..
        } = m
        {
            if witness_id == PLAYER && entity_id == NPC {
                hit_methods.push(method_index);
                if method_index == method_idx::ON_STAT_UPDATE {
                    hit_health = stat(&args, HEALTH);
                    hit_focus = stat(&args, FOCUS);
                }
            }
        }
    }
    Sent {
        class_id,
        level,
        name_id: data.name_id,
        display_name: data.display_name.clone(),
        faction: data.faction,
        alignment: data.alignment,
        entity_flags: data.entity_flags,
        interaction_type: data.interaction_type,
        event_set_id: data.event_set_id,
        tint: data.tint,
        state_field: data.state_field,
        body_set: data.body_set.clone(),
        static_mesh: data.static_mesh.clone(),
        n_components: data.components.len(),
        cascade_methods: f.iter().map(|(m, _)| *m).collect(),
        wire_name_id: first(&f, method_idx::ON_BEING_NAME_ID_UPDATE).map(i32_of),
        wire_level: first(&f, method_idx::ON_LEVEL_UPDATE).map(i32_of),
        wire_faction: first(&f, method_idx::ON_FACTION_UPDATE).map(|a| a[0]),
        wire_alignment: first(&f, method_idx::ON_ALIGNMENT_UPDATE).map(|a| a[0]),
        enter_health: stats.and_then(|a| stat(a, HEALTH)),
        enter_focus: stats.and_then(|a| stat(a, FOCUS)),
        base_health: base.and_then(|a| stat(a, HEALTH)),
        base_focus: base.and_then(|a| stat(a, FOCUS)),
        hit_methods,
        hit_health,
        hit_focus,
        hit_landed: landed,
    }
}

/// What the witness gets for every NPC here: no display name, no max-Health
/// field (max is the third member of the stat triple), Health 250 and Focus
/// 200 on enter, the same cascade order, one `onStatUpdate` after a hit.
fn pin_common(s: &Sent) {
    assert_eq!((s.class_id, s.level, s.faction, s.alignment), (4, 1, 10, 0));
    assert_eq!(s.display_name, None);
    assert_eq!(s.entity_flags, 0);
    assert_eq!(s.static_mesh, None);
    assert_eq!(
        s.cascade_methods,
        vec![9, 26, 10, 3, 11, 4, 8, 15, 22, 16, 24, 25, 19, 21, 20]
    );
    assert_eq!((s.wire_level, s.wire_faction), (Some(1), Some(10)));
    assert_eq!(s.wire_alignment, Some(0));
    assert_eq!(
        (s.interaction_type, s.event_set_id, s.tint, s.state_field),
        (0, Some(570), None, 0)
    );
    assert_eq!(s.enter_health, Some([0, 250, 250]));
    assert_eq!(s.enter_focus, Some([0, 200, 200]));
    assert_eq!(s.base_health, Some([0, 250, 250]));
    assert_eq!(s.base_focus, Some([0, 200, 200]));
    assert!(s.hit_landed);
    assert_eq!(s.hit_methods, vec![method_idx::ON_STAT_UPDATE]);
    assert_eq!(s.hit_health, Some([0, 250, 250]), "Focus-only hit");
    assert_eq!(s.hit_focus, Some([0, 120, 200]));
}

/// Investigation (NY-54b): pins current behaviour; TEST ONLY, not a fix.
#[tokio::test]
async fn live_db_investigation_target_frame_titan_79() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let s = capture(&pool, &templates, 79).await;
    pin_common(&s);
    assert_eq!(s.name_id, Some(7135));
    assert_eq!(s.wire_name_id, Some(7135));
    assert_eq!(
        s.body_set.as_deref(),
        Some("MOB_StraegisTitan.BS_MOB_StraegisTitan")
    );
    assert_eq!(s.n_components, 1);
}

/// Investigation (NY-54b): pins current behaviour; TEST ONLY, not a fix.
#[tokio::test]
async fn live_db_investigation_target_frame_nid_24() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let s = capture(&pool, &templates, 24).await;
    pin_common(&s);
    assert_eq!(s.name_id, Some(7417));
    assert_eq!(s.wire_name_id, Some(7417));
    assert_eq!(s.body_set.as_deref(), Some("BS_HumanMale.BS_HumanMale"));
    assert_eq!(s.n_components, 7);
}
