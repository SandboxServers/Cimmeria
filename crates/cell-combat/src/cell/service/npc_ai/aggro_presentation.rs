//! The NPC aggro cue (NM-S03b, D-NM57): one `onSequence` to self and
//! witnesses when an NPC enters combat, for a template with a row in
//! `resources.npc_aggro_presentation`.
//!
//! The table is loaded at startup into [`NpcAggroPresentation`]. NM-S03b
//! ships no rows, so nothing is sent until NM-S03c adds them.

use std::collections::HashMap;

use tokio::sync::mpsc;

use cimmeria_entity::abilities::sequence_event_name;

use crate::cell::abilities::wire_ledger::{self, WireCtx};
use crate::cell::abilities::WireRoute;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

/// template_id -> (event_set_id, event_id), loaded at startup (NM-S03b).
#[derive(Debug, Default, Clone)]
pub struct NpcAggroPresentation(pub HashMap<i32, (i32, i32)>);

/// Send `npc_id`'s aggro cue, if its template has one and the sequence resolves.
///
/// Called once, when the stance edge announces that the NPC is in combat.
/// The sequence is sent with the NPC as both Source and Target. A template
/// with no row returns silently. A row whose pair has no cooked sequence is
/// logged as `aggro_presentation_unresolved` and sends nothing.
pub(super) async fn send_aggro_presentation(
    npc_id: u32,
    template_id: Option<i32>,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    let Some(template_id) = template_id else {
        return;
    };
    let Some(&(event_set_id, event_id)) = space_mgr
        .resources
        .get::<NpcAggroPresentation>()
        .and_then(|p| p.0.get(&template_id))
    else {
        return;
    };
    let Some(&sequence_id) = space_mgr.sequence_map.get(&(event_set_id, event_id)) else {
        tracing::debug!(
            target: "npc_ai.stance",
            event = "aggro_presentation_unresolved",
            npc_id,
            npc_name = space_mgr.entity_label(npc_id),
            template_id,
            template_name = cimmeria_names::book().template(template_id),
            event_set_id,
            event_set_name = cimmeria_names::book().event_set(event_set_id),
            event_id,
            event_name = sequence_event_name(event_id).unwrap_or("unknown"),
            "npc_ai: aggro cue has no cooked sequence",
        );
        return;
    };

    let args =
        cimmeria_wire::cell::kismet::build_on_sequence_args_pair(sequence_id, npc_id, npc_id, 0);
    wire_ledger::send(
        npc_id,
        crate::mercury::method_idx::ON_SEQUENCE,
        args,
        WireRoute::SelfAndWitnesses,
        WireCtx::new("aggro_presentation").reason("enter_combat"),
        tx,
        space_mgr,
    )
    .await;
    tracing::debug!(
        target: "npc_ai.stance",
        event = "aggro_presentation",
        npc_id,
        npc_name = space_mgr.entity_label(npc_id),
        template_id,
        template_name = cimmeria_names::book().template(template_id),
        event_set_id,
        event_set_name = cimmeria_names::book().event_set(event_set_id),
        event_id,
        event_name = sequence_event_name(event_id).unwrap_or("unknown"),
        sequence_id,
        sequence_name = cimmeria_names::book().sequence(sequence_id),
        "npc_ai: aggro cue sent",
    );
}
