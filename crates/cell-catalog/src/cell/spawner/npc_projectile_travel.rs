//! NPC projectile travel rows (D-NM6, NM-A16).
//!
//! Loaded once at startup from `resources.npc_projectile_travel`. A row
//! `ability_id -> travel` says how long that ability's projectile takes from
//! launch to impact. An ability without a row keeps immediate damage.

use std::collections::HashMap;
use std::time::Duration;

use sqlx::PgPool;

/// One seeded travel row, before the world crate's `ProjectileTravel` type is
/// applied (the catalog crate does not depend on cell-world).
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum TravelRow {
    /// Metres per second; delay = distance / speed.
    Speed(f32),
    /// A fixed launch-to-impact delay.
    Fixed(Duration),
}

/// Load `resources.npc_projectile_travel` keyed by `ability_id`. A row that
/// violates the one-of rule (the table CHECK forbids it) is skipped with a warning.
pub async fn load_npc_projectile_travel(
    pool: &PgPool,
) -> Result<HashMap<i32, TravelRow>, sqlx::Error> {
    let rows: Vec<(i32, Option<f32>, Option<i32>)> = sqlx::query_as(
        "SELECT ability_id, speed_m_per_s, fixed_ms FROM resources.npc_projectile_travel",
    )
    .fetch_all(pool)
    .await?;
    let mut map = HashMap::new();
    for (ability_id, speed, fixed) in rows {
        match (speed, fixed) {
            (Some(s), None) if s > 0.0 => {
                map.insert(ability_id, TravelRow::Speed(s));
            }
            (None, Some(ms)) if ms >= 0 => {
                map.insert(
                    ability_id,
                    TravelRow::Fixed(Duration::from_millis(ms as u64)),
                );
            }
            // nt:id-only the ability name is not loaded in this catalog query
            _ => tracing::warn!(ability_id, "npc_projectile_travel row skipped: bad value"),
        }
    }
    tracing::info!(count = map.len(), "Loaded NPC projectile travel");
    Ok(map)
}
