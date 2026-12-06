//! NPC aggro presentation: the one cue an NPC's witnesses see when it enters
//! combat (NPC combat X6, D-NM57).
//!
//! Loaded once at startup from `resources.npc_aggro_presentation`. A row
//! `template_id -> (event_set_id, event_id)` names the cooked pair whose
//! sequence the runtime sends once per combat entry. NM-S03c seeds 83 rows
//! (faction-10 humans and Jaffa; registry/aggro-donors.md § 6).

use std::collections::HashMap;

use sqlx::PgPool;

/// Load `resources.npc_aggro_presentation` into a map keyed by `template_id`,
/// valued by `(event_set_id, event_id)`.
pub async fn load_npc_aggro_presentation(
    pool: &PgPool,
) -> Result<HashMap<i32, (i32, i32)>, sqlx::Error> {
    let rows: Vec<(i32, i32, i32)> = sqlx::query_as(
        "SELECT template_id, event_set_id, event_id FROM resources.npc_aggro_presentation",
    )
    .fetch_all(pool)
    .await?;
    let map: HashMap<i32, (i32, i32)> = rows
        .into_iter()
        .map(|(template_id, event_set_id, event_id)| (template_id, (event_set_id, event_id)))
        .collect();
    tracing::info!(count = map.len(), "Loaded NPC aggro presentation");
    Ok(map)
}
