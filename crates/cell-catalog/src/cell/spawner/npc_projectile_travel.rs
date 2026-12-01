//! NPC projectile travel rows (D-NM6, NM-A16).
//!
//! Loaded once at startup from `resources.npc_projectile_travel`. A row
//! `(ability_id, weapon_component) -> travel` says how long that ability's projectile takes from
//! launch to impact. An ability without a row keeps immediate damage.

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

/// Load `resources.npc_projectile_travel` as `(ability_id, weapon_component, travel)`.
/// A row that violates the one-of rule (the table CHECK forbids it) is skipped with a warning.
pub async fn load_npc_projectile_travel(
    pool: &PgPool,
) -> Result<Vec<(i32, String, TravelRow)>, sqlx::Error> {
    let rows: Vec<(i32, String, Option<f32>, Option<i32>, Option<String>)> = sqlx::query_as(
        "SELECT p.ability_id, p.weapon_component, p.speed_m_per_s, p.fixed_ms, a.name \
         FROM resources.npc_projectile_travel p \
         LEFT JOIN resources.abilities a ON a.ability_id = p.ability_id \
         ORDER BY p.ability_id, p.weapon_component",
    )
    .fetch_all(pool)
    .await?;
    let mut out = Vec::with_capacity(rows.len());
    for (ability_id, weapon_component, speed, fixed, ability_name) in rows {
        match (speed, fixed) {
            (Some(s), None) if s.is_finite() && s > 0.0 => {
                out.push((ability_id, weapon_component, TravelRow::Speed(s)));
            }
            (None, Some(ms)) if ms >= 0 => {
                out.push((
                    ability_id,
                    weapon_component,
                    TravelRow::Fixed(Duration::from_millis(ms as u64)),
                ));
            }
            _ => tracing::warn!(
                ability_id,
                ability_name = ability_name.as_deref().filter(|n| !n.trim().is_empty()),
                weapon_component = %weapon_component,
                "npc_projectile_travel row skipped: bad value"
            ),
        }
    }
    tracing::info!(count = out.len(), "Loaded NPC projectile travel");
    Ok(out)
}
