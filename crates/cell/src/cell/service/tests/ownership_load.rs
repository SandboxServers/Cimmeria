//! Startup load of encounter ownership (NM-O03b; OWNER DECISION D-NM63 item 9,
//! D-NM37). Covers the `space_mgr.resources` inserts, the catalog defaults and
//! the expiry conversion guard.
//!
//! Revert proofs (NM-O03b-N2): deleting `space_mgr.resources.insert(settings);`
//! in `ownership_load::load` fails `live_db_ownership_load_inserts_settings_and_exceptions`.
//! Changing `OWNERSHIP_DEFAULT_RANGE_M` to 100.0 fails
//! `catalog_defaults_match_ownership_settings_default`.

use std::time::Duration;

use cimmeria_cell_world::cell::ownership::{ExceptionMode, OwnershipExceptions, OwnershipSettings};
use sqlx::PgPool;

use super::super::ownership_load::{expiry_from_secs, load, range_from_m, reservation_from_secs};
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::{
    OWNERSHIP_DEFAULT_EXPIRY_SECS, OWNERSHIP_DEFAULT_LOOT_RESERVATION_SECS,
    OWNERSHIP_DEFAULT_RANGE_M,
};
use crate::test_support::require_db_or_skip;

/// Template ids no seed uses, for the exception fixture (one per mode).
const SHARED_FIXTURE_TEMPLATE_ID: i32 = 987_654;
const SCRIPTED_FIXTURE_TEMPLATE_ID: i32 = 987_655;

/// Reverting the load (dropping either `resources.insert`) makes the matching
/// `get` return `None`, so this test fails. The seeded row reads back as
/// 30 s and 150 m, and the exception table ships empty (D-NM37).
#[tokio::test]
async fn live_db_ownership_load_inserts_settings_and_exceptions() {
    let pool = require_db_or_skip!();
    let mut mgr = SpaceManager::new(1);
    let mut failed = Vec::new();
    load(&pool, &mut mgr, &mut failed).await;
    assert!(
        failed.is_empty(),
        "ownership load must not fail: {failed:?}"
    );
    assert_eq!(
        mgr.resources.get::<OwnershipSettings>(),
        Some(&OwnershipSettings {
            expiry: Duration::from_secs(30),
            range_m: 150.0,
            loot_reservation: Duration::from_secs(30),
        }),
    );
    let exceptions = mgr
        .resources
        .get::<OwnershipExceptions>()
        .expect("OwnershipExceptions must be inserted");
    assert!(exceptions.0.is_empty());
}

/// Non-default settings and one exception per mode load as written, and each
/// exception maps to its `ExceptionMode`. The fixture rows are removed and the
/// seeded settings restored before any assertion, so a failed assertion cannot
/// leave the shared baseline changed.
#[tokio::test]
async fn live_db_ownership_load_reads_non_default_settings_and_exception_modes() {
    let pool = require_db_or_skip!();
    let baseline: (f32, f32) = sqlx::query_as(
        "SELECT expiry_secs, range_m FROM resources.encounter_ownership_settings WHERE id = 1",
    )
    .fetch_one(&pool)
    .await
    .expect("read the seeded settings row");
    set_settings(&pool, 45.0, 20.0).await;
    insert_exception(&pool, SHARED_FIXTURE_TEMPLATE_ID, "shared").await;
    insert_exception(&pool, SCRIPTED_FIXTURE_TEMPLATE_ID, "scripted").await;

    let mut mgr = SpaceManager::new(1);
    let mut failed = Vec::new();
    load(&pool, &mut mgr, &mut failed).await;

    remove_exceptions(&pool).await;
    set_settings(&pool, baseline.0, baseline.1).await;

    assert!(
        failed.is_empty(),
        "ownership load must not fail: {failed:?}"
    );
    assert_eq!(
        mgr.resources.get::<OwnershipSettings>(),
        Some(&OwnershipSettings {
            expiry: Duration::from_secs(45),
            range_m: 20.0,
            loot_reservation: Duration::from_secs(30),
        }),
    );
    let exceptions = mgr
        .resources
        .get::<OwnershipExceptions>()
        .expect("OwnershipExceptions must be inserted");
    assert_eq!(
        exceptions.0.get(&SHARED_FIXTURE_TEMPLATE_ID),
        Some(&ExceptionMode::Shared),
    );
    assert_eq!(
        exceptions.0.get(&SCRIPTED_FIXTURE_TEMPLATE_ID),
        Some(&ExceptionMode::Scripted),
    );
}

/// Overwrite the single seeded settings row.
async fn set_settings(pool: &PgPool, expiry_secs: f32, range_m: f32) {
    sqlx::query(
        "UPDATE resources.encounter_ownership_settings SET expiry_secs = $1, range_m = $2 \
         WHERE id = 1",
    )
    .bind(expiry_secs)
    .bind(range_m)
    .execute(pool)
    .await
    .expect("update the settings row");
}

/// Insert a fixture template (for the foreign key) and an exception row for it.
async fn insert_exception(pool: &PgPool, template_id: i32, mode: &str) {
    sqlx::query(
        "INSERT INTO resources.entity_templates (template_id, template_name, class, body_set) \
         VALUES ($1, $2, 'TestClass', 'TestBodySet') \
         ON CONFLICT (template_id) DO NOTHING",
    )
    .bind(template_id)
    .bind(format!("OwnershipLoadFixture{template_id}"))
    .execute(pool)
    .await
    .expect("insert the fixture template");
    sqlx::query(
        "INSERT INTO resources.encounter_ownership_exception (template_id, mode, evidence) \
         VALUES ($1, $2, 'ownership load fixture')",
    )
    .bind(template_id)
    .bind(mode)
    .execute(pool)
    .await
    .expect("insert the fixture exception");
}

/// Remove the fixture exceptions, then the fixture templates they reference.
async fn remove_exceptions(pool: &PgPool) {
    sqlx::query("DELETE FROM resources.encounter_ownership_exception WHERE template_id = ANY($1)")
        .bind([SHARED_FIXTURE_TEMPLATE_ID, SCRIPTED_FIXTURE_TEMPLATE_ID].as_slice())
        .execute(pool)
        .await
        .expect("remove the fixture exceptions");
    sqlx::query("DELETE FROM resources.entity_templates WHERE template_id = ANY($1)")
        .bind([SHARED_FIXTURE_TEMPLATE_ID, SCRIPTED_FIXTURE_TEMPLATE_ID].as_slice())
        .execute(pool)
        .await
        .expect("remove the fixture templates");
}

/// A changed `loot_reservation_secs` row reaches `OwnershipSettings.loot_reservation`
/// (NM-O06h). The seeded row is restored before any assertion. Reverting the
/// `reservation_from_secs` call in `load` (leaving the default 30 s in place)
/// makes the 7 s row read back as 30 s, so this test fails.
#[tokio::test]
async fn live_db_ownership_load_reads_loot_reservation() {
    let pool = require_db_or_skip!();
    let (baseline,): (f32,) = sqlx::query_as(
        "SELECT loot_reservation_secs FROM resources.encounter_ownership_settings WHERE id = 1",
    )
    .fetch_one(&pool)
    .await
    .expect("read the seeded reservation");
    sqlx::query(
        "UPDATE resources.encounter_ownership_settings SET loot_reservation_secs = $1 WHERE id = 1",
    )
    .bind(7.0_f32)
    .execute(&pool)
    .await
    .expect("update the reservation");

    let mut mgr = SpaceManager::new(1);
    let mut failed = Vec::new();
    load(&pool, &mut mgr, &mut failed).await;

    sqlx::query(
        "UPDATE resources.encounter_ownership_settings SET loot_reservation_secs = $1 WHERE id = 1",
    )
    .bind(baseline)
    .execute(&pool)
    .await
    .expect("restore the seeded reservation");

    assert!(
        failed.is_empty(),
        "ownership load must not fail: {failed:?}"
    );
    assert_eq!(
        mgr.resources
            .get::<OwnershipSettings>()
            .map(|s| s.loot_reservation),
        Some(Duration::from_secs(7)),
    );
}

/// Reverting `OWNERSHIP_DEFAULT_RANGE_M` (or the expiry constant) so it no
/// longer matches `OwnershipSettings::default()` makes this test fail.
#[test]
fn catalog_defaults_match_ownership_settings_default() {
    assert_eq!(
        OwnershipSettings {
            expiry: Duration::from_secs_f32(OWNERSHIP_DEFAULT_EXPIRY_SECS),
            range_m: OWNERSHIP_DEFAULT_RANGE_M,
            loot_reservation: Duration::from_secs_f32(OWNERSHIP_DEFAULT_LOOT_RESERVATION_SECS),
        },
        OwnershipSettings::default(),
    );
}

/// Reverting `expiry_from_secs` to a bare `Duration::from_secs_f32` makes the
/// NaN, infinity and overflow cases panic, so this test fails.
#[test]
fn expiry_from_secs_rejects_non_finite() {
    let default = OwnershipSettings::default().expiry;
    assert_eq!(expiry_from_secs(f32::NAN), default);
    assert_eq!(expiry_from_secs(f32::INFINITY), default);
    assert_eq!(expiry_from_secs(1e30), default);
    assert_eq!(expiry_from_secs(60.0), Duration::from_secs(60));
}

/// The loot reservation falls back to the 30 s default for a negative, NaN or
/// infinite value and keeps a valid one. `reservation_from_secs` itself accepts
/// zero (a zero-length reservation, not a fallback); the table's
/// `CHECK (loot_reservation_secs > 0)` keeps a zero out of the database.
/// Reverting `reservation_from_secs` to a bare
/// `Duration::from_secs_f32` panics on the negative, NaN and infinite cases, so
/// this test fails.
#[test]
fn reservation_from_secs_falls_back_to_30_s() {
    let thirty = Duration::from_secs(30);
    assert_eq!(reservation_from_secs(0.0), Duration::ZERO);
    assert_eq!(reservation_from_secs(-1.0), thirty);
    assert_eq!(reservation_from_secs(f32::NAN), thirty);
    assert_eq!(reservation_from_secs(f32::INFINITY), thirty);
    assert_eq!(reservation_from_secs(45.0), Duration::from_secs(45));
}

/// Reverting `range_from_m` to a pass-through makes the NaN, infinity and
/// non-positive cases return the bad value, so this test fails.
#[test]
fn range_from_m_rejects_non_finite_and_non_positive() {
    let default = OwnershipSettings::default().range_m;
    assert_eq!(range_from_m(f32::NAN), default);
    assert_eq!(range_from_m(f32::INFINITY), default);
    assert_eq!(range_from_m(0.0), default);
    assert_eq!(range_from_m(-5.0), default);
    assert_eq!(range_from_m(20.0), 20.0);
}

/// The seed's CHECK rejects a NaN or infinite range at the database, so the
/// loader's guard is the second line of defence. Reverting the
/// `range_m < 'Infinity'` bound lets the infinite update through and fails
/// this test. The UPDATE errors, so the seeded row is left as it was.
#[tokio::test]
async fn live_db_encounter_ownership_range_check_rejects_nan_and_infinity() {
    let pool = require_db_or_skip!();
    for bad in [f32::NAN, f32::INFINITY] {
        let result = sqlx::query(
            "UPDATE resources.encounter_ownership_settings SET range_m = $1 WHERE id = 1",
        )
        .bind(bad)
        .execute(&pool)
        .await;
        assert!(
            result.is_err(),
            "the range_m CHECK must reject {bad} at the database",
        );
    }
}
