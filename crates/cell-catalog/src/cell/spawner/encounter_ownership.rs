//! Startup loaders for encounter ownership (NM-O03b; OWNER DECISION D-NM63
//! item 9, D-NM37).
//!
//! Reads `resources.encounter_ownership_settings` and
//! `resources.encounter_ownership_exception`. This crate does not depend on
//! cell-world, so the loaders return plain values: `(expiry_secs, range_m,
//! loot_reservation_secs)` and `(template_id, mode)` pairs. The cell side builds
//! `OwnershipSettings` and `OwnershipExceptions` from them.

use sqlx::PgPool;

/// Expiry in seconds when the settings row is missing (D-NM63 item 9).
pub const OWNERSHIP_DEFAULT_EXPIRY_SECS: f32 = 30.0;
/// Range in metres when the settings row is missing (D-NM66, PROPOSAL).
pub const OWNERSHIP_DEFAULT_RANGE_M: f32 = 150.0;
/// Loot reservation in seconds when the settings row is missing (D-NM78).
pub const OWNERSHIP_DEFAULT_LOOT_RESERVATION_SECS: f32 = 30.0;

/// Load `(expiry_secs, range_m, loot_reservation_secs)` from the single settings
/// row. A missing row returns the 30 s / 150 m / 30 s defaults with a WARN (R7).
pub async fn load_encounter_ownership_settings(
    pool: &PgPool,
) -> Result<(f32, f32, f32), sqlx::Error> {
    let row: Option<(f32, f32, f32)> = sqlx::query_as(
        "SELECT expiry_secs, range_m, loot_reservation_secs \
         FROM resources.encounter_ownership_settings WHERE id = 1",
    )
    .fetch_optional(pool)
    .await?;
    match row {
        Some(settings) => Ok(settings),
        None => {
            tracing::warn!(
                target: "npc.ownership",
                event = "ownership_settings_missing",
                expiry_secs = OWNERSHIP_DEFAULT_EXPIRY_SECS,
                range_m = OWNERSHIP_DEFAULT_RANGE_M,
                loot_reservation_secs = OWNERSHIP_DEFAULT_LOOT_RESERVATION_SECS,
                "encounter ownership settings row is missing; using the defaults"
            );
            Ok((
                OWNERSHIP_DEFAULT_EXPIRY_SECS,
                OWNERSHIP_DEFAULT_RANGE_M,
                OWNERSHIP_DEFAULT_LOOT_RESERVATION_SECS,
            ))
        }
    }
}

/// Load the exception rows as `(template_id, mode)`, mode `"shared"` or
/// `"scripted"`. A `scripted` row logs one WARN and is still returned (R-OA-8).
pub async fn load_encounter_ownership_exceptions(
    pool: &PgPool,
) -> Result<Vec<(i32, String)>, sqlx::Error> {
    let rows: Vec<(i32, String)> = sqlx::query_as(
        "SELECT template_id, mode FROM resources.encounter_ownership_exception \
         ORDER BY template_id",
    )
    .fetch_all(pool)
    .await?;
    for (template_id, mode) in &rows {
        if mode == "scripted" {
            tracing::warn!(
                target: "npc.ownership",
                event = "ownership_exception_scripted_unsupported",
                template_id, // nt:id-only the loader reads no template name; the id is the key
                "scripted encounter ownership exception is not supported; the ownership runtime does not act on it"
            );
        }
    }
    tracing::info!(count = rows.len(), "Loaded encounter ownership exceptions");
    Ok(rows)
}
