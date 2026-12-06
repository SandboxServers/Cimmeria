//! Entity-death quest credit: the `EntityDeath` chain dispatch for a killed
//! NPC, and its mission-only variant for a squad member or contributor.

use tokio::sync::mpsc;

use cimmeria_content_engine::chain::{Chain, ChainEngine};
use cimmeria_content_engine::context::ExecutionContext;
use cimmeria_content_engine::triggers::{TriggerEvent, TriggerType};

use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

use super::super::super::executor;
use super::super::super::mission_context::{populate_mission_context, populate_world_context};

/// Fire the `EntityDeath` event when an NPC is killed.
///
/// This triggers content chains that track kill counts for mission progression
/// (e.g., chains 1085-1086: kill Hallway01_Guard → increment counter → complete mission 681).
pub async fn fire_entity_death(
    killer_entity_id: u32,
    player_id: i32,
    entity_tag: &str,
    engine: &ChainEngine,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    fire_entity_death_with(
        killer_entity_id,
        player_id,
        entity_tag,
        engine,
        tx,
        space_mgr,
        false,
    )
    .await;
}

/// Quest credit for a squad member or an in-range contributor of an owned
/// kill (OWNER DECISION D-NM63 item 3, D-NM68). Same as
/// [`fire_entity_death`], but only mission-gated chains resolve
/// (`Chain::is_mission_gated`), so world chains fire once per kill, through
/// the owner. RECONSTRUCTED / NOT TESTED LIVE.
pub async fn fire_entity_death_mission_only(
    credited_entity_id: u32,
    player_id: i32,
    entity_tag: &str,
    engine: &ChainEngine,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    fire_entity_death_with(
        credited_entity_id,
        player_id,
        entity_tag,
        engine,
        tx,
        space_mgr,
        true,
    )
    .await;
}

/// The shared body of [`fire_entity_death`] and
/// [`fire_entity_death_mission_only`]. `mission_only` picks the resolver.
async fn fire_entity_death_with(
    killer_entity_id: u32,
    player_id: i32,
    entity_tag: &str,
    engine: &ChainEngine,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
    mission_only: bool,
) {
    let mut ctx =
        ExecutionContext::new().with_source(cimmeria_common::EntityId(killer_entity_id as i32));
    ctx.set_param("entity_tag".to_string(), serde_json::json!(entity_tag));

    populate_world_context(killer_entity_id, space_mgr, &mut ctx);
    if let Some(entity) = space_mgr.get_entity(killer_entity_id) {
        populate_mission_context(entity, &mut ctx);
        if let Some(archetype_id) = entity.archetype_id {
            ctx.set_param("archetype".to_string(), serde_json::json!(archetype_id));
        }
    }

    let event = TriggerEvent {
        trigger_type: TriggerType::EntityDeath,
        source_entity: Some(cimmeria_common::EntityId(killer_entity_id as i32)),
        target_entity: None,
        params: ctx.params.clone(),
    };

    let resolved = if mission_only {
        engine.resolve_event_filtered(&event, &ctx, Chain::is_mission_gated)
    } else {
        engine.resolve_event(&event, &ctx)
    };
    if !resolved.actions.is_empty() {
        let id = space_mgr.player_identity(killer_entity_id);
        tracing::info!(
            killer = killer_entity_id,
            killer_name = space_mgr.entity_label(killer_entity_id),
            player_id,
            player_name = id.player_name,
            %entity_tag,
            actions = resolved.actions.len(),
            mission_only,
            "fire_entity_death: matched"
        );
    } else {
        tracing::debug!(
            killer = killer_entity_id,
            killer_name = space_mgr.entity_label(killer_entity_id),
            %entity_tag,
            "fire_entity_death: no chains matched"
        );
    }
    crate::cell::player_journal::note(
        killer_entity_id,
        crate::cell::player_journal::kinds::KILL,
        format!(
            "tag={entity_tag} chains_matched={}",
            !resolved.actions.is_empty()
        ),
    );
    executor::execute_actions(resolved, killer_entity_id, player_id, tx, space_mgr, engine).await;
}
