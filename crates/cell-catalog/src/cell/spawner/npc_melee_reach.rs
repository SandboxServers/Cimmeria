//! NPC melee reach: the creature-specific melee reach of a template (NX-32c,
//! D-NY13) and its body radius (NM-B04, contract C8).
//!
//! Loaded once at startup from `resources.npc_melee_reach`. A row
//! `template_id -> (reach_m, body_radius_m)` lets that template's melee swing
//! reach `reach_m + body_radius_m` metres from its centre instead of
//! `NPC_MELEE_RANGE`. The lookup is `npc_ai::melee_reach` in
//! `cimmeria-cell-combat`.

use std::collections::HashMap;

use sqlx::PgPool;

/// Split `(template_id, reach_m, body_radius_m)` rows into the effective
/// melee reach (`reach_m + body_radius_m`, contract C8) and the body radius.
pub fn split_melee_rows(rows: &[(i32, f32, f32)]) -> (HashMap<i32, f32>, HashMap<i32, f32>) {
    let reach = rows.iter().map(|&(t, r, b)| (t, r + b)).collect();
    let body = rows.iter().map(|&(t, _, b)| (t, b)).collect();
    (reach, body)
}

/// Load `resources.npc_melee_reach`: (effective reach, body radius) per
/// template, both keyed by `template_id`.
pub async fn load_npc_melee_body(
    pool: &PgPool,
) -> Result<(HashMap<i32, f32>, HashMap<i32, f32>), sqlx::Error> {
    let rows: Vec<(i32, f32, f32)> =
        sqlx::query_as("SELECT template_id, reach_m, body_radius_m FROM resources.npc_melee_reach")
            .fetch_all(pool)
            .await?;
    tracing::info!(count = rows.len(), "Loaded NPC melee reach and body radius");
    Ok(split_melee_rows(&rows))
}

/// The effective melee reach only (callers that need no body radius).
pub async fn load_npc_melee_reach(pool: &PgPool) -> Result<HashMap<i32, f32>, sqlx::Error> {
    Ok(load_npc_melee_body(pool).await?.0)
}

/// The body radius only.
pub async fn load_npc_body_radius(pool: &PgPool) -> Result<HashMap<i32, f32>, sqlx::Error> {
    Ok(load_npc_melee_body(pool).await?.1)
}

#[cfg(test)]
mod tests {
    use super::split_melee_rows;

    #[test]
    fn split_sums_reach_and_body() {
        let (reach, body) = split_melee_rows(&[(79, 3.0, 4.2), (71, 4.64, 1.42)]);
        assert!((reach[&79] - 7.2).abs() < 1e-4);
        assert!((reach[&71] - 6.06).abs() < 1e-4);
        assert_eq!(body[&79], 4.2);
        assert_eq!(body[&71], 1.42);
    }
}
