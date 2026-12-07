//! Live-DB guards for the encounter ownership seed (NM-O03b; OWNER DECISION
//! D-NM63 item 9, D-NM37). The settings row is 30 s and 150 m, and the
//! exception table ships empty. These tests read the seeded database and
//! never show ownership working in game (NOT TESTED LIVE).
//!
//! Revert proof (NM-O03b-1): the settings seed row was changed to `(1, 60, 150)`.
//! `live_db_ownership_settings_are_30_s_and_150_m` then failed on the expiry.
//! The seed was restored byte for byte and the test passed again.
//!
//! Revert proof (NM-O03b-2): a sample exception row was added. See the
//! revert note on `live_db_ownership_exception_table_ships_empty`.
mod live_db {
    use crate::cell::spawner::*;
    use crate::test_support::require_db_or_skip;

    /// Reverting the settings seed (for example to 60 s) changes the expiry this
    /// test reads, so it fails.
    #[tokio::test]
    async fn live_db_ownership_settings_are_30_s_and_150_m() {
        let pool = require_db_or_skip!();
        let settings = load_encounter_ownership_settings(&pool)
            .await
            .expect("encounter_ownership_settings load must succeed");
        assert_eq!(
            settings,
            (30.0, 150.0, 30.0),
            "encounter ownership must be 30 s and 150 m (D-NM63 item 9, D-NM66)"
        );
    }

    /// The seeded loot reservation is 30 s (NM-O06h, D-NM78), so the shipped
    /// behaviour is unchanged. Reverting the seed value (for example to 5) makes
    /// the third element differ and this test fails. The first element is checked
    /// by the test above.
    #[tokio::test]
    async fn live_db_ownership_loot_reservation_is_seeded_at_30_s() {
        let pool = require_db_or_skip!();
        let (_, _, reservation) = load_encounter_ownership_settings(&pool)
            .await
            .expect("encounter_ownership_settings load must succeed");
        assert_eq!(
            reservation, 30.0,
            "the seeded loot reservation must be 30 s"
        );
    }

    /// Reverting the empty exception seed (adding a row with no owner approval)
    /// makes the loader return a row, so this test fails (D-NM37).
    #[tokio::test]
    async fn live_db_ownership_exception_table_ships_empty() {
        let pool = require_db_or_skip!();
        let rows = load_encounter_ownership_exceptions(&pool)
            .await
            .expect("encounter_ownership_exception load must succeed");
        assert!(
            rows.is_empty(),
            "no ownership exception may ship without owner approval (D-NM37): {rows:?}"
        );
    }

    /// Reverting the settings seed (deleting the row) makes both counts 0, so this
    /// test fails; test 1 alone would not notice, because the loader falls back
    /// to the 30 s / 150 m defaults when the row is missing. The table's PRIMARY
    /// KEY and CHECK (id = 1) already forbid a second row or an id other than 1.
    #[tokio::test]
    async fn live_db_ownership_settings_has_exactly_one_row() {
        let pool = require_db_or_skip!();
        let (total, id_one): (i64, i64) = sqlx::query_as(
            "SELECT COUNT(*), COUNT(*) FILTER (WHERE id = 1) \
             FROM resources.encounter_ownership_settings",
        )
        .fetch_one(&pool)
        .await
        .expect("encounter_ownership_settings count must succeed");
        assert_eq!(
            total, 1,
            "encounter_ownership_settings must hold exactly one row"
        );
        assert_eq!(id_one, 1, "the one settings row must have id = 1");
    }
}
