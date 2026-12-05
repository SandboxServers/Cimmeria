//! Live-DB guard on the lineup's ability sets (NR-11, batch-spec.md S1).
//!
//! A lineup actor shows its source template's kit (D-NR4), and faction 1
//! keeps it passive. So a lineup row may carry an ability set only when that
//! set is its source's: the template the spawn tag names
//! (`DebugArea_VisualLineup_<source>`). A `NoTemplate_<body set>` tag names
//! no source, so its row carries no set at all.
//!
//! Revert proof: give lineup 1410 set 3 (its source 174 has no set) and
//! `debug_area_lineup_live_db_sets_mirror_the_source` names it. That was run
//! once by hand and is not committed with the change.
mod live_db {
    use crate::test_support::require_db_or_skip;

    /// The actors, as in `live_db_debug_area_lineup`.
    const TEMPLATES: (i32, i32) = (1410, 1589);
    const SPAWNS: (i32, i32) = (13870, 14079);
    /// Tag prefix (D-DA6); the rest is the source template id.
    const TAG: &str = "DebugArea_VisualLineup_";

    /// Every lineup row with a set has the set of the template its spawn tag
    /// names. Lineup rows with NULL sets pass, so the guard holds while the
    /// block is still set-free. Mismatches list as (lineup id, its set,
    /// source id, source set); a missing source has NULL id and set.
    /// The reverse direction is `debug_area_lineup_live_db_null_sets_mirror_the_source` (NR-35).
    #[tokio::test]
    async fn debug_area_lineup_live_db_sets_mirror_the_source() {
        let pool = require_db_or_skip!();
        let bad: Vec<(i32, Option<i32>, Option<i32>, Option<i32>)> = sqlx::query_as(
            "SELECT t.template_id, t.ability_set_id, src.template_id, src.ability_set_id \
             FROM resources.entity_templates t \
             JOIN resources.spawnlist s ON s.template_id = t.template_id \
             LEFT JOIN resources.entity_templates src \
               ON src.template_id::text = substr(s.tag, length($3::text) + 1) \
             WHERE t.template_id BETWEEN $1 AND $2 \
               AND t.ability_set_id IS NOT NULL \
               AND s.spawn_id BETWEEN $4 AND $5 \
               AND left(s.tag, length($3::text)) = $3 \
               AND t.ability_set_id IS DISTINCT FROM src.ability_set_id \
             ORDER BY 1",
        )
        .bind(TEMPLATES.0)
        .bind(TEMPLATES.1)
        .bind(TAG)
        .bind(SPAWNS.0)
        .bind(SPAWNS.1)
        .fetch_all(&pool)
        .await
        .expect("lineup set query must succeed");
        assert!(
            bad.is_empty(),
            "lineup rows whose set is not their source's (lineup, set, source, source set): {bad:?}"
        );
    }

    /// NM-D43 (D-NM41): the Horden display clone is passive by faction 1,
    /// because its source (72) keeps set 361 / Bite 983 as data. The faction
    /// is what keeps it from being attacked (`passive_fixture_tests` in
    /// cimmeria-cell-combat). Revert proof: set lineup 1558 to faction 10 and
    /// this names it.
    #[tokio::test]
    async fn debug_area_lineup_live_db_horden_clones_are_faction_one() {
        let pool = require_db_or_skip!();
        let rows: Vec<(i32, i16)> = sqlx::query_as(
            "SELECT template_id, faction::int2 FROM resources.entity_templates \
             WHERE template_id BETWEEN $1 AND $2 AND body_set = 'MOB_Horden.BS_MOB_Horden' \
             ORDER BY 1",
        )
        .bind(TEMPLATES.0)
        .bind(TEMPLATES.1)
        .fetch_all(&pool)
        .await
        .expect("horden lineup query must succeed");
        assert!(!rows.is_empty(), "the Horden lineup clone exists");
        let bad: Vec<_> = rows.iter().filter(|(_, f)| *f != 1).collect();
        assert!(bad.is_empty(), "Horden clones not in faction 1: {bad:?}");
    }

    /// Lineup rows that stay NULL by decision while their source has a set
    /// (batch-spec § 4 "Hold fire"). One line per id, with its reason.
    const HOLD_FIRE_PINS: &[i32] = &[
        1415, // display only (batch-spec § 4).
        1537, // the pet look; its source carries set 353 (batch-spec § 4).
        1557, // Lenny baby (D-NR3, batch-spec § 4).
        1558, // V1.1 NX-17 leaves it NULL (batch-spec § 4).
        1562, // Android lineup, A1 no weapon evidence (batch-spec § 4).
    ];

    /// The reverse of the guard above: a lineup row with a NULL set whose
    /// source has one is a mismatch, unless its id is a `HOLD_FIRE_PINS`
    /// entry. Mismatches list as (lineup id, source id, source set). Revert
    /// proof: setting lineup 1486 back to NULL (source 189 holds set 4) names it.
    /// That was run once by hand and is not committed with the change.
    /// TEST ONLY / NOT TESTED LIVE.
    #[tokio::test]
    async fn debug_area_lineup_live_db_null_sets_mirror_the_source() {
        let pool = require_db_or_skip!();
        let rows: Vec<(i32, i32, i32)> = sqlx::query_as(
            "SELECT t.template_id, src.template_id, src.ability_set_id \
             FROM resources.entity_templates t \
             JOIN resources.spawnlist s ON s.template_id = t.template_id \
             JOIN resources.entity_templates src \
               ON src.template_id::text = substr(s.tag, length($3::text) + 1) \
             WHERE t.template_id BETWEEN $1 AND $2 \
               AND t.ability_set_id IS NULL \
               AND src.ability_set_id IS NOT NULL \
               AND s.spawn_id BETWEEN $4 AND $5 \
               AND left(s.tag, length($3::text)) = $3 \
             ORDER BY 1",
        )
        .bind(TEMPLATES.0)
        .bind(TEMPLATES.1)
        .bind(TAG)
        .bind(SPAWNS.0)
        .bind(SPAWNS.1)
        .fetch_all(&pool)
        .await
        .expect("lineup NULL-set query must succeed");
        let bad: Vec<(i32, i32, i32)> = rows
            .into_iter()
            .filter(|(lineup, _, _)| !HOLD_FIRE_PINS.contains(lineup))
            .collect();
        assert!(
            bad.is_empty(),
            "lineup rows with a NULL set whose source has one (lineup, source, source set): {bad:?}"
        );
    }
}
