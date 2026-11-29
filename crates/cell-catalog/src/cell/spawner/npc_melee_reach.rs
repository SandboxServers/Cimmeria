//! NPC melee reach: the creature-specific melee reach of a template (NX-32c,
//! D-NY13).
//!
//! Loaded once at startup from `resources.npc_melee_reach`. A row
//! `template_id -> reach_m` lets that template's melee swing reach `reach_m`
//! metres from its centre instead of `NPC_MELEE_RANGE`. The lookup is
//! `npc_ai::melee_reach` in `cimmeria-cell-combat`.

use std::collections::HashMap;

use sqlx::PgPool;

/// Load `resources.npc_melee_reach` into a map keyed by `template_id`, valued
/// by the melee reach in metres.
pub async fn load_npc_melee_reach(pool: &PgPool) -> Result<HashMap<i32, f32>, sqlx::Error> {
    let rows: Vec<(i32, f32)> =
        sqlx::query_as("SELECT template_id, reach_m FROM resources.npc_melee_reach")
            .fetch_all(pool)
            .await?;
    let map: HashMap<i32, f32> = rows.into_iter().collect();
    tracing::info!(count = map.len(), "Loaded NPC melee reach");
    Ok(map)
}
