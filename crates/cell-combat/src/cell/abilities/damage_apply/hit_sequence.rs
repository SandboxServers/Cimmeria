//! The target hit sequence (D-NY1): on every hit, each effect of the ability
//! plays its `Effect_Hit_*` event on the target. Server-only, the same packet
//! on every hit (C7). Legacy: `AbilityManager.py:879-893` (`playSequence`).

use cimmeria_entity::abilities::{
    sequence_event_name, RC_CRITICAL, RC_DOUBLE_CRITICAL, RC_GLANCING, RC_HIT, RC_MISS,
};
use tokio::sync::mpsc;

use super::super::messaging::WireRoute;
use super::super::use_ability::ability_sequence_args;
use super::super::wire_ledger::{self, WireCtx};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

/// One effect's sequence for an event: `sequence_id` is what `onSequence` plays.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(in crate::cell::abilities) struct EffectSequence {
    pub effect_id: i32,
    pub event_set_id: i32,
    pub event_id: i32,
    pub sequence_id: i32,
}

/// The `Effect_Hit_*` event for a hit's result code (C7), or `None` for
/// `RC_NONE` and any other code (NY-21 handles 2000, 2001, 2007 and 2008).
pub(super) const fn target_hit_event(result_code: u8) -> Option<i32> {
    match result_code {
        RC_HIT => Some(2002),
        RC_CRITICAL => Some(2003),
        RC_DOUBLE_CRITICAL => Some(2004),
        RC_GLANCING => Some(2005),
        RC_MISS => Some(2006),
        _ => None,
    }
}

/// The `script_name` of an effect for the C6 rows, or `"none"`.
fn effect_script(space_mgr: &SpaceManager, effect_id: i32) -> &str {
    space_mgr
        .effect_defs
        .get(&effect_id)
        .and_then(|d| d.script_name.as_deref())
        .unwrap_or("none")
}

/// The sequence each effect plays for `event_id`, in effect order. An effect
/// with no event set, or whose set has no row for the event, plays nothing; a
/// row for the event is emitted as `no_sequence_for_event` (C6). A sequence
/// shared by two effects is planned once.
pub(in crate::cell::abilities) fn plan_effect_sequences(
    space_mgr: &SpaceManager,
    effect_ids: &[i32],
    event_id: i32,
) -> Vec<EffectSequence> {
    let mut rows: Vec<EffectSequence> = Vec::new();
    for &effect_id in effect_ids {
        let Some(event_set_id) = space_mgr
            .effect_defs
            .get(&effect_id)
            .and_then(|d| d.event_set_id)
        else {
            continue;
        };
        let Some(&sequence_id) = space_mgr.sequence_map.get(&(event_set_id, event_id)) else {
            tracing::debug!(
                target: "abilities.sequence",
                event = "sequence_no_event",
                outcome = "no_sequence_for_event",
                effect_id, // nt:id-only numeric effect id, no name in the effect def
                effect_script = effect_script(space_mgr, effect_id),
                event_set_id, // nt:id-only numeric event set id, no name is loaded
                event_id,
                event_name = sequence_event_name(event_id).unwrap_or("unknown"),
            );
            continue;
        };
        if rows.iter().all(|r| r.sequence_id != sequence_id) {
            rows.push(EffectSequence {
                effect_id,
                event_set_id,
                event_id,
                sequence_id,
            });
        }
    }
    rows
}

/// Sends each row's `onSequence` to the target's audience, then one C6 row per
/// send. `label` is the C6 `event` value: "effect_hit" or "effect_phase".
#[allow(clippy::too_many_arguments)] // the C7 signature: the ids, rows, result, label and two handles
pub(in crate::cell::abilities) async fn send_effect_sequences(
    attacker_id: u32,
    target_id: u32,
    ability_id: i32,
    rows: &[EffectSequence],
    result_code: u8,
    label: &'static str,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &SpaceManager,
) {
    let ability_name = space_mgr
        .ability_defs
        .get(&ability_id)
        .map_or("unknown", |d| d.name.as_str());
    for row in rows {
        wire_ledger::send(
            target_id,
            crate::mercury::method_idx::ON_SEQUENCE,
            ability_sequence_args(row.sequence_id, attacker_id, target_id as i32, 0),
            WireRoute::SelfAndWitnesses,
            WireCtx::new("damage_apply").ability(ability_id),
            tx,
            space_mgr,
        )
        .await;
        tracing::debug!(
            target: "abilities.sequence",
            event = label,
            ability_id,
            ability_name,
            effect_id = row.effect_id, // nt:id-only numeric effect id, no name in the effect def
            effect_script = effect_script(space_mgr, row.effect_id),
            event_set_id = row.event_set_id, // nt:id-only numeric event set id, no name is loaded
            event_id = row.event_id,
            event_name = sequence_event_name(row.event_id).unwrap_or("unknown"),
            sequence_id = row.sequence_id, // nt:id-only numeric sequence id, onSequence takes the id
            source_id = attacker_id, // nt:id-only attacker entity id, its name is not in scope
            target_id, // nt:id-only target entity id, its name is not in scope
            result_code,
        );
    }
}

/// `target_hit_event`, then plan, then send with "effect_hit". A result code
/// with no event writes `no_event_for_result_code`; an empty plan writes one
/// `no_hit_sequence` (NY-53h).
pub(super) async fn send_target_hit_sequences(
    attacker_id: u32,
    target_id: u32,
    ability_id: i32,
    effect_ids: &[i32],
    result_code: u8,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &SpaceManager,
) {
    let ability_name = space_mgr
        .ability_defs
        .get(&ability_id)
        .map_or("unknown", |d| d.name.as_str());
    let Some(event_id) = target_hit_event(result_code) else {
        tracing::debug!(
            target: "abilities.sequence",
            event = "effect_hit",
            outcome = "no_event_for_result_code",
            ability_id,
            ability_name,
            source_id = attacker_id, // nt:id-only attacker entity id, its name is not in scope
            target_id, // nt:id-only target entity id, its name is not in scope
            result_code,
        );
        return;
    };
    let rows = plan_effect_sequences(space_mgr, effect_ids, event_id);
    if rows.is_empty() {
        let effects_with_set = effect_ids
            .iter()
            .filter(|&&id| {
                space_mgr
                    .effect_defs
                    .get(&id)
                    .and_then(|d| d.event_set_id)
                    .is_some()
            })
            .count();
        tracing::debug!(
            target: "abilities.sequence",
            event = "effect_hit",
            outcome = "no_hit_sequence",
            ability_id,
            ability_name,
            event_id,
            event_name = sequence_event_name(event_id).unwrap_or("unknown"),
            source_id = attacker_id, // nt:id-only attacker entity id, its name is not in scope
            target_id, // nt:id-only target entity id, its name is not in scope
            result_code,
            effect_count = effect_ids.len(),
            effects_with_set,
        );
        return;
    }
    send_effect_sequences(
        attacker_id,
        target_id,
        ability_id,
        &rows,
        result_code,
        "effect_hit",
        tx,
        space_mgr,
    )
    .await;
}
