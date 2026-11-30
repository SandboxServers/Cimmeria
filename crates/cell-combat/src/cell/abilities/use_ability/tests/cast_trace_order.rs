//! NM-A01: one NPC cast writes its lifecycle rows under one `cast_trace`.
//!
//! A zero-warmup NPC cast mints its `effect_seq` at launch, then fires.
//! Its `abilities.lifecycle` rows are `warmup` (launch), `source_sequence`
//! (the fire's `onSequence` send), `ability_end` (the fire animation) and
//! `stat_update` (the target's `onStatUpdate` after the hit). All four carry
//! the launch's `effect_seq` as `cast_trace`. The emitted order is
//! `source_sequence` before `ability_end`; the spec listed it the other way.

use super::*;
use crate::cell::spawner::EVENT_ABILITY_END;
use crate::test_support::LogCapture;

const ABILITY: i32 = 592;
/// The ability's event set and its Ability_End sequence (sentinels).
const EVENT_SET: i32 = 15;
const END_SEQ: i32 = 15;
const CASTER: u32 = 2;
const TARGET: u32 = 4;

/// A hostile NPC at `pos` on the shared Castle_CellBlock space.
fn make_npc(mgr: &mut SpaceManager, id: u32, pos: [f32; 3]) {
    mgr.create_entity(id, "Castle_CellBlock", pos, [0.0; 3])
        .unwrap();
    let npc = mgr.get_entity_mut(id).unwrap();
    npc.faction = crate::cell::combat::HOSTILE_FACTION;
}

/// The shared NPC cast setup. `with_sequence` decides whether the event set
/// has an Ability_End sequence to send.
fn npc_cast_setup(with_sequence: bool) -> SpaceManager {
    let mut mgr = make_mgr();
    make_npc(&mut mgr, CASTER, [0.0, 0.0, 10.0]);
    make_npc(&mut mgr, TARGET, [5.0, 0.0, 10.0]);
    let mut def = make_ability(ABILITY, 0, 40);
    def.event_set_id = Some(EVENT_SET);
    mgr.get_entity_mut(CASTER)
        .unwrap()
        .abilities
        .add_ability(ABILITY);
    mgr.ability_defs.insert(ABILITY, def);
    if with_sequence {
        mgr.sequence_map
            .insert((EVENT_SET, EVENT_ABILITY_END), END_SEQ);
    }
    mgr
}

/// One NPC cast fires its phases in order, and every row of it shares the
/// launch's `cast_trace`. Reverting the `fire.rs` call drops the
/// `ability_end` row and fails the first assertion.
#[tokio::test]
async fn one_npc_cast_writes_its_phase_rows_under_one_cast_trace() {
    let mut mgr = npc_cast_setup(true);
    let (tx, _rx) = mpsc::channel(256);
    let logs = LogCapture::install();

    assert!(handle_use_ability(CASTER, ABILITY, TARGET as i32, &tx, &mut mgr).await);

    let rows: Vec<_> = logs
        .all()
        .into_iter()
        .filter(|c| c.target == "abilities.lifecycle")
        .collect();
    let phases: Vec<&str> = rows
        .iter()
        .map(|c| c.fields.get("phase").map_or("", String::as_str))
        .collect();
    assert_eq!(
        phases,
        ["warmup", "source_sequence", "ability_end", "stat_update"],
        "one row per phase, in the order the cast emits them"
    );
    let key = rows[0].fields.get("cast_trace").cloned().unwrap();
    assert_ne!(key, "none", "the launch row carries the minted effect_seq");
    for row in &rows {
        assert!(
            row.has_field("cast_trace", &key),
            "every phase row shares the cast key: {row:?}"
        );
    }
}

/// A fire sequence that is never sent writes no `ability_end` and no
/// `source_sequence` row; the warmup and the hit still do.
#[tokio::test]
async fn unsent_fire_sequence_writes_no_ability_end_row() {
    let mut mgr = npc_cast_setup(false);
    let (tx, _rx) = mpsc::channel(256);
    let logs = LogCapture::install();

    assert!(handle_use_ability(CASTER, ABILITY, TARGET as i32, &tx, &mut mgr).await);

    let phases: Vec<String> = logs
        .all()
        .into_iter()
        .filter(|c| c.target == "abilities.lifecycle")
        .filter_map(|c| c.fields.get("phase").cloned())
        .collect();
    assert_eq!(
        phases,
        ["warmup", "stat_update"],
        "no Ability_End was sent, so no ability_end or source_sequence row"
    );
}
