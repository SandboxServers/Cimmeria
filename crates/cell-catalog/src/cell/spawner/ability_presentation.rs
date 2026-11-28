//! NPC ability presentation: the creature-specific event set for a shared
//! ability (NPC combat V1.2, D-NY4).
//!
//! Loaded once at startup from `resources.npc_ability_presentation`. A row
//! `(template_id, ability_id) -> event_set_id` makes that template's casts of
//! that ability send the row's event set instead of the ability's own set.
//! NY-24b consumes the map and logs each swap as the C6
//! `presentation_override` row. The table is empty until NY-31 adds its
//! first row.

use std::collections::HashMap;

use sqlx::PgPool;

/// Load `resources.npc_ability_presentation` into a map keyed by
/// `(template_id, ability_id)`, valued by the replacement `event_set_id`.
pub async fn load_npc_ability_presentation(
    pool: &PgPool,
) -> Result<HashMap<(i32, i32), i32>, sqlx::Error> {
    let rows: Vec<(i32, i32, i32)> = sqlx::query_as(
        "SELECT template_id, ability_id, event_set_id FROM resources.npc_ability_presentation",
    )
    .fetch_all(pool)
    .await?;
    let map: HashMap<(i32, i32), i32> = rows
        .into_iter()
        .map(|(template_id, ability_id, event_set_id)| ((template_id, ability_id), event_set_id))
        .collect();
    tracing::info!(count = map.len(), "Loaded NPC ability presentation");
    Ok(map)
}
