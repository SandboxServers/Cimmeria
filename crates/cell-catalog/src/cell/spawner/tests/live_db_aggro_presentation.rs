//! Live-DB guards for the NM-S03c aggro cue rows (`resources.npc_aggro_presentation`).
//!
//! Pinned: the donor pair (set 792 'Signal rally source', event 1001, sequence
//! 1845, `xSignalRally`) resolves; every row names a faction-10 humanoid with an
//! ability set and a human or Jaffa body; no peaceful, Unas, no-set or gated
//! template carries a row; and the template set is exactly `DONOR_TEMPLATES`.
//! The rows are STRONGLY INFERRED from the donor record
//! (registry/aggro-donors.md § 1 and § 6) and NOT TESTED LIVE: these tests read
//! the seeded database and never show that the cue plays in game.
//!
//! Revert proof (NM-S03c-1): the row was mutated to `(24, 792, 1002)` and a
//! `(445, 792, 1001)` row was added. `live_db_aggro` then failed test 1 (event
//! 1002 resolves to no sequence), test 2 (445 is faction 1), test 3 (445 is
//! forbidden) and test 4 (the template set and the pair). The seed was then
//! restored byte for byte and the suite passed again.
//!
//! Revert proof (NM-S03c-2): the `1372` row was deleted. Test 4 then failed on
//! the template set, and the seed was restored byte for byte.
//!
//! Revert proof (NM-S03c-3): the `112` row was deleted. Test 4 then failed on
//! the template set, and the seed was restored byte for byte.
mod live_db {
    use std::collections::BTreeSet;

    use sqlx::PgPool;

    use crate::test_support::require_db_or_skip;

    /// The 85 templates (83 from NM-S03c, registry/aggro-donors.md § 6, plus the NM-J31 debug clones 1382 and 1383), in ascending order.
    const DONOR_TEMPLATES: &[i32] = &[
        15, 24, 34, 35, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99,
        100, 101, 102, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125,
        126, 127, 128, 129, 130, 131, 138, 139, 142, 143, 144, 146, 148, 151, 152, 169, 170, 171,
        181, 182, 183, 184, 185, 186, 200, 202, 203, 208, 218, 221, 222, 223, 1340, 1341, 1342,
        1343, 1372, 1375, 1376, 1377, 1380, 1381, 1382, 1383, 1395,
    ];
    /// The one donor pair: set 792 'Signal rally source', event 1001 (sequence 1845, xSignalRally).
    const DONOR_PAIR: (i32, i32) = (792, 1001);

    /// Templates that must never carry a row: peaceful (aggro-donors § 3, the NM-D05 pins),
    /// Unas and no-set templates (directive § 12.3), gated D-NM61 templates, the Ashrak parity pair.
    fn forbidden_templates() -> Vec<i32> {
        [300, 314, 415, 1302]
            .into_iter()
            .chain(1610..=1616)
            .chain(63812..=63828)
            .chain(63831..=63854)
            .chain([330, 331, 63811, 63830, 301, 360, 1300, 1301])
            .chain(1590..=1595)
            .chain(63804..=63808)
            .chain([63829, 63809])
            .chain(370..=372)
            .chain([63810, 305, 260, 302, 390, 63855])
            .chain(445..=448)
            .chain(2320..=2326)
            .chain(2328..=2335)
            .chain([304, 410, 416, 69, 63861])
            .chain(105..=110)
            .chain(132..=137)
            .chain(1310..=1313)
            .chain([1333])
            .chain([210, 1404, 1545, 76, 77, 1568, 211, 1397])
            .collect()
    }

    /// The template ids a query returns, in query order.
    async fn template_ids(pool: &PgPool, sql: &'static str) -> Vec<i32> {
        let rows: Vec<(i32,)> = sqlx::query_as(sql)
            .fetch_all(pool)
            .await
            .expect("npc_aggro_presentation query must succeed");
        rows.into_iter().map(|(t,)| t).collect()
    }

    /// Every row's (event set, event) resolves to a sequence.
    #[tokio::test]
    async fn live_db_aggro_rows_resolve() {
        let pool = require_db_or_skip!();
        let (count,): (i64,) =
            sqlx::query_as("SELECT COUNT(*) FROM resources.npc_aggro_presentation")
                .fetch_one(&pool)
                .await
                .expect("npc_aggro_presentation count must succeed");
        assert!(count > 0, "npc_aggro_presentation has no rows");
        let unresolved = template_ids(
            &pool,
            "SELECT p.template_id FROM resources.npc_aggro_presentation p \
             WHERE NOT EXISTS (SELECT 1 FROM resources.event_sets_sequences ess \
             JOIN resources.sequences s ON s.sequence_id = ess.sequence_id \
             WHERE ess.event_set_id = p.event_set_id AND s.event_id = p.event_id)",
        )
        .await;
        assert!(
            unresolved.is_empty(),
            "aggro rows whose (set, event) resolves to no sequence: {unresolved:?}"
        );
    }

    /// Every row names a faction-10 templated humanoid with an ability set and a
    /// human or Jaffa body.
    #[tokio::test]
    async fn live_db_aggro_rows_are_hostile_humanoids() {
        let pool = require_db_or_skip!();
        let offending = template_ids(
            &pool,
            "SELECT p.template_id FROM resources.npc_aggro_presentation p \
             JOIN resources.entity_templates t USING (template_id) \
             WHERE t.faction IS DISTINCT FROM 10 OR t.ability_set_id IS NULL \
             OR COALESCE(t.body_set, '') NOT IN ('BS_HumanMale.BS_HumanMale', \
             'BS_HumanFemale.BS_HumanFemale', 'BS_JaffaMale.BS_JaffaMale', \
             'BS_JaffaFemale.BS_JaffaFemale')",
        )
        .await;
        assert!(
            offending.is_empty(),
            "aggro rows on templates that are not faction-10 humanoids: {offending:?}"
        );
    }

    /// No forbidden template carries a row.
    #[tokio::test]
    async fn live_db_forbidden_templates_have_no_aggro_row() {
        let pool = require_db_or_skip!();
        let forbidden = forbidden_templates();
        let hits: Vec<(i32,)> = sqlx::query_as(
            "SELECT template_id FROM resources.npc_aggro_presentation WHERE template_id = ANY($1)",
        )
        .bind(&forbidden)
        .fetch_all(&pool)
        .await
        .expect("npc_aggro_presentation forbidden query must succeed");
        let hits: Vec<i32> = hits.into_iter().map(|(t,)| t).collect();
        assert!(
            hits.is_empty(),
            "forbidden templates carry aggro rows: {hits:?}"
        );
    }

    /// The row set is exactly `DONOR_TEMPLATES`, and every row is `DONOR_PAIR`.
    #[tokio::test]
    async fn live_db_aggro_rows_match_the_donor_record() {
        let pool = require_db_or_skip!();
        let rows: Vec<(i32, i32, i32)> = sqlx::query_as(
            "SELECT template_id, event_set_id, event_id FROM resources.npc_aggro_presentation",
        )
        .fetch_all(&pool)
        .await
        .expect("npc_aggro_presentation query must succeed");
        let templates: BTreeSet<i32> = rows.iter().map(|(t, _, _)| *t).collect();
        let expected: BTreeSet<i32> = DONOR_TEMPLATES.iter().copied().collect();
        assert_eq!(templates, expected, "npc_aggro_presentation template set");
        for (template, set, event) in &rows {
            assert_eq!(
                (*set, *event),
                DONOR_PAIR,
                "template {template} aggro row pair"
            );
        }
    }
}
