//! Startup load of encounter ownership (NM-O03b; OWNER DECISION D-NM63 item 9,
//! D-NM37). Covers the `space_mgr.resources` inserts, the catalog defaults and
//! the expiry conversion guard.
//!
//! Revert proofs (NM-O03b-N2): deleting `space_mgr.resources.insert(settings);`
//! in `ownership_load::load` fails `live_db_ownership_load_inserts_settings_and_exceptions`.
//! Changing `OWNERSHIP_DEFAULT_RANGE_M` to 100.0 fails
//! `catalog_defaults_match_ownership_settings_default`.

use std::time::Duration;

use cimmeria_cell_world::cell::ownership::{OwnershipExceptions, OwnershipSettings};

use super::super::ownership_load::{expiry_from_secs, load};
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::{OWNERSHIP_DEFAULT_EXPIRY_SECS, OWNERSHIP_DEFAULT_RANGE_M};
use crate::test_support::require_db_or_skip;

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
        }),
    );
    let exceptions = mgr
        .resources
        .get::<OwnershipExceptions>()
        .expect("OwnershipExceptions must be inserted");
    assert!(exceptions.0.is_empty());
}

/// Reverting `OWNERSHIP_DEFAULT_RANGE_M` (or the expiry constant) so it no
/// longer matches `OwnershipSettings::default()` makes this test fail.
#[test]
fn catalog_defaults_match_ownership_settings_default() {
    assert_eq!(
        OwnershipSettings {
            expiry: Duration::from_secs_f32(OWNERSHIP_DEFAULT_EXPIRY_SECS),
            range_m: OWNERSHIP_DEFAULT_RANGE_M,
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
