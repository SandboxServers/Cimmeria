//! NY-24b (D-NY4): an NPC's template presentation row replaces the event set
//! of a shared ability's phase sequence.
//!
//! Two hostile NPCs cast ability 592 (event set 15, Ability_End 15). The
//! first has template `0x7000_0010`, which has a presentation row
//! `(0x7000_0010, 592) -> 0x7000_0020`; that set's End sequence is
//! `0x7000_0030`. The second has another template and keeps the ability's own
//! sequence, so no other creature borrows the row (D-NY2).

use super::*;
use crate::cell::abilities::use_ability::{play_ability_sequence, AbilityPhase, PhaseSequence};
use crate::cell::spawner::EVENT_ABILITY_END;

const ABILITY: i32 = 592;
/// The ability's own event set and its Ability_End sequence (sentinels).
const EVENT_SET: i32 = 15;
const END_SEQ: i32 = 15;
const CASTER: u32 = 2;
const OTHER: u32 = 4;
const WITNESS: u32 = 1;
const TEMPLATE: i32 = 0x7000_0010;
const OTHER_TEMPLATE: i32 = 0x7000_0011;
const PRESENTATION_SET: i32 = 0x7000_0020;
const PRESENTATION_SEQ: i32 = 0x7000_0030;

/// A hostile NPC at `id` with the given template.
fn make_npc(mgr: &mut SpaceManager, id: u32, template_id: i32) {
    mgr.create_entity(id, "Castle_CellBlock", [0.0, 0.0, 10.0], [0.0; 3])
        .unwrap();
    let npc = mgr.get_entity_mut(id).unwrap();
    npc.faction = crate::cell::combat::HOSTILE_FACTION;
    npc.template_id = Some(template_id);
}

/// The sequence ids sent as `onSequence` to anyone, in send order.
fn sequences_sent(msgs: &[CellToBaseMsg]) -> Vec<i32> {
    msgs.iter()
        .filter_map(|m| match m {
            CellToBaseMsg::EntityMethodCall {
                method_index, args, ..
            }
            | CellToBaseMsg::WitnessEntityMethod {
                method_index, args, ..
            } if *method_index == method_idx::ON_SEQUENCE => {
                Some(i32::from_le_bytes(args[..4].try_into().unwrap()))
            }
            _ => None,
        })
        .collect()
}

/// Play 592's End phase from `caster`, with no target of note.
async fn end_phase_sequences(mgr: &mut SpaceManager, caster: u32) -> Vec<i32> {
    let (tx, mut rx) = mpsc::channel(64);
    play_ability_sequence(
        PhaseSequence {
            phase: AbilityPhase::End,
            entity_id: caster,
            ability_id: ABILITY,
            target_id: 0,
            instance_id: 1,
            event_set_id: Some(EVENT_SET),
        },
        &tx,
        mgr,
    )
    .await;
    sequences_sent(&drain(&mut rx))
}

/// Reverting the `presentation_event_set` call in `play_ability_sequence`
/// sends `END_SEQ` to the bound NPC and fails the first assertion.
#[tokio::test]
async fn a_bound_template_plays_its_presentation_sequence() {
    let mut mgr = make_mgr();
    make_npc(&mut mgr, CASTER, TEMPLATE);
    make_npc(&mut mgr, OTHER, OTHER_TEMPLATE);
    // A player beside the casters receives the witness copy of each send.
    make_player(&mut mgr, WITNESS, [0.0; 3]);
    mgr.connect_entity(WITNESS);
    let _ = mgr.compute_aoi_changes();
    let mut def = make_ability(ABILITY, 0, 40);
    def.event_set_id = Some(EVENT_SET);
    mgr.ability_defs.insert(ABILITY, def);
    mgr.sequence_map
        .insert((EVENT_SET, EVENT_ABILITY_END), END_SEQ);
    mgr.sequence_map
        .insert((PRESENTATION_SET, EVENT_ABILITY_END), PRESENTATION_SEQ);
    mgr.ability_presentation
        .insert((TEMPLATE, ABILITY), PRESENTATION_SET);

    assert_eq!(
        end_phase_sequences(&mut mgr, CASTER).await,
        vec![PRESENTATION_SEQ],
        "the bound template plays its presentation sequence"
    );
    assert_eq!(
        end_phase_sequences(&mut mgr, OTHER).await,
        vec![END_SEQ],
        "an unbound template keeps the ability's own sequence"
    );
}
