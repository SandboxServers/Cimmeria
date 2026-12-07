//! Startup load of encounter ownership (NM-O03b; OWNER DECISION D-NM63 item 9,
//! D-NM37).
//!
//! Reads the settings row and the exception rows through the catalog loaders
//! and inserts `OwnershipSettings` and `OwnershipExceptions` into
//! `space_mgr.resources`. A failed read inserts the defaults (30 s, 150 m, no
//! exceptions) and names the cache in the boot summary.

use std::time::Duration;

use cimmeria_cell_world::cell::ownership::{ExceptionMode, OwnershipExceptions, OwnershipSettings};
use sqlx::PgPool;

use super::super::space_manager::SpaceManager;
use super::super::spawner;
use super::startup_report::cache_failed;

/// Load ownership settings and exceptions into `space_mgr.resources`, or name
/// the cache in `failed_caches` and insert the defaults when the read fails.
pub(super) async fn load(
    pool: &PgPool,
    space_mgr: &mut SpaceManager,
    failed_caches: &mut Vec<&'static str>,
) {
    let (settings, exceptions) = match read(pool).await {
        Ok((expiry_secs, range_m, loot_reservation_secs, rows)) => (
            OwnershipSettings {
                expiry: expiry_from_secs(expiry_secs),
                range_m: range_from_m(range_m),
                loot_reservation: reservation_from_secs(loot_reservation_secs),
            },
            OwnershipExceptions(
                rows.into_iter()
                    .filter_map(|(id, mode)| Some((id, exception_mode(&mode)?)))
                    .collect(),
            ),
        ),
        Err(e) => {
            failed_caches.push(cache_failed(
                "encounter_ownership",
                e,
                "encounter ownership uses the 30 s / 150 m defaults",
            ));
            (OwnershipSettings::default(), OwnershipExceptions::default())
        }
    };
    space_mgr.resources.insert(settings);
    space_mgr.resources.insert(exceptions);
}

/// Read the settings row and the exception rows, as plain values.
async fn read(pool: &PgPool) -> Result<(f32, f32, f32, Vec<(i32, String)>), sqlx::Error> {
    let (expiry_secs, range_m, loot_reservation_secs) =
        spawner::load_encounter_ownership_settings(pool).await?;
    let rows = spawner::load_encounter_ownership_exceptions(pool).await?;
    Ok((expiry_secs, range_m, loot_reservation_secs, rows))
}

/// Map a `mode` column value to its type. The seed's CHECK allows only these two.
fn exception_mode(mode: &str) -> Option<ExceptionMode> {
    match mode {
        "shared" => Some(ExceptionMode::Shared),
        "scripted" => Some(ExceptionMode::Scripted),
        _ => None,
    }
}

/// The expiry as a Duration; NaN, infinite or overflowing values fall back to the default with a WARN.
pub(super) fn expiry_from_secs(secs: f32) -> Duration {
    Duration::try_from_secs_f32(secs).unwrap_or_else(|_| {
        tracing::warn!(
            target: "npc.ownership",
            event = "ownership_settings_invalid",
            expiry_secs = secs,
            "encounter ownership expiry is not a valid duration; using the 30 s default"
        );
        OwnershipSettings::default().expiry
    })
}

/// The loot reservation as a Duration (NM-O06h); NaN, infinite or overflowing values fall back to the default with a WARN.
pub(super) fn reservation_from_secs(secs: f32) -> Duration {
    Duration::try_from_secs_f32(secs).unwrap_or_else(|_| {
        tracing::warn!(
            target: "npc.ownership",
            event = "ownership_settings_invalid",
            loot_reservation_secs = secs,
            "encounter ownership loot reservation is not a valid duration; using the 30 s default"
        );
        OwnershipSettings::default().loot_reservation
    })
}

/// The range in metres; NaN, infinite or non-positive values fall back to the default with a WARN.
pub(super) fn range_from_m(range_m: f32) -> f32 {
    if range_m.is_finite() && range_m > 0.0 {
        return range_m;
    }
    tracing::warn!(
        target: "npc.ownership",
        event = "ownership_settings_invalid",
        range_m = range_m,
        "encounter ownership range is not a positive finite distance; using the 150 m default"
    );
    OwnershipSettings::default().range_m
}
