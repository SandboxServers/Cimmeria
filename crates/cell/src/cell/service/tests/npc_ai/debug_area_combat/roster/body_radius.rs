//! NM-B04b (TEST ONLY / NOT TESTED LIVE): the per-body rows of
//! `resources.npc_melee_reach` (contract C8, OD-4, registry/body-dimensions.md).
//! Each row is `(template, effective reach, body radius)`, the effective reach
//! being `reach_m + body_radius_m`.

mod live_db {

    use crate::cell::spawner::load_npc_melee_body;
    use crate::test_support::require_db_or_skip;

    /// The 22 seeded body rows: `(template, effective reach, body radius)`.
    /// Template 79 is the Straegis Titan: 3.0 m reach plus a 4.2 m body, so its
    /// effective reach stays 7.2 m. Template 76 (ScavDog) is 4.07 m, up from 3.0.
    // The 3.14 m rows (210, 211, 1397) are measured reach values, not PI.
    #[allow(clippy::approx_constant)]
    const ROWS: [(i32, f32, f32); 22] = [
        (4, 4.07, 0.51),
        (145, 4.07, 0.51),
        (15, 3.16, 0.25),
        (24, 3.16, 0.25),
        (34, 3.23, 0.34),
        (105, 3.23, 0.34),
        (69, 4.42, 0.64),
        (1396, 4.42, 0.64),
        (70, 6.95, 1.47),
        (71, 6.06, 1.42),
        (73, 3.69, 0.45),
        (74, 3.38, 0.29),
        (75, 7.77, 2.26),
        (76, 4.07, 0.46),
        (77, 4.31, 0.66),
        (78, 3.74, 0.60),
        (79, 7.2, 4.2),
        (80, 4.51, 0.85),
        (81, 4.06, 0.67),
        (210, 3.14, 0.26),
        (211, 3.14, 0.26),
        (1397, 3.14, 0.26),
    ];

    /// Templates with no B15 body value (R-B04-4): they get no row and keep
    /// `NPC_MELEE_RANGE` (3.0 m) with no body radius.
    const NO_ROW: [i32; 10] = [72, 82, 1395, 1558, 1564, 1565, 1566, 1567, 1568, 1569];

    /// Every seeded row matches the table: the effective reach and the body
    /// radius, both within 1e-3 m. Revert proof: deleting the 71 row, or
    /// changing the 79 body back to 0, fails the matching row here.
    #[tokio::test]
    async fn live_db_body_rows_match_the_body_dimension_table() {
        let pool = require_db_or_skip!();
        let (reach, body) = load_npc_melee_body(&pool).await.expect("body rows load");
        assert_eq!(reach.len(), ROWS.len(), "the seed holds exactly 22 rows");
        assert_eq!(body.len(), ROWS.len(), "every row carries a body radius");
        for (template, want_reach, want_body) in ROWS {
            let got_reach = reach
                .get(&template)
                .copied()
                .unwrap_or_else(|| panic!("template {template} has no row"));
            let got_body = body[&template];
            assert!(
                (got_reach - want_reach).abs() < 1e-3,
                "template {template}: effective reach {got_reach}, want {want_reach}"
            );
            assert!(
                (got_body - want_body).abs() < 1e-3,
                "template {template}: body radius {got_body}, want {want_body}"
            );
        }
    }

    /// The Titan's split: 79 sums to 7.2 m, and the 1397 Ashrak variant mirrors
    /// 211 exactly (`live_db_ashrak_variant_parity`).
    #[tokio::test]
    async fn live_db_titan_and_variant_rows_are_split_as_documented() {
        let pool = require_db_or_skip!();
        let (reach, body) = load_npc_melee_body(&pool).await.expect("body rows load");
        assert!(
            (reach[&79] - 7.2).abs() < 1e-3,
            "Titan reach {}",
            reach[&79]
        );
        assert!((body[&79] - 4.2).abs() < 1e-3, "Titan body {}", body[&79]);
        assert_eq!(reach[&1397], reach[&211], "1397 mirrors 211");
        assert_eq!(body[&1397], body[&211], "1397 mirrors 211");
    }

    /// Templates without a B15 value have no row, so the lookup keeps the
    /// `NPC_MELEE_RANGE` default. Revert proof: adding a row for any of them
    /// fails the matching check.
    #[tokio::test]
    async fn live_db_templates_without_a_body_value_have_no_row() {
        let pool = require_db_or_skip!();
        let (reach, body) = load_npc_melee_body(&pool).await.expect("body rows load");
        for template in NO_ROW {
            assert!(
                !reach.contains_key(&template),
                "template {template} has no B15 value; it keeps 3.0 m (R-B04-4)"
            );
            assert!(
                !body.contains_key(&template),
                "template {template}: no body"
            );
        }
    }

    /// No body row's chase stop is capped by its reach: `body + 0.25`, never
    /// below 1.0 m, sits inside the effective reach. Revert proof: a reach set
    /// below `body + 0.25` fails the matching row.
    #[tokio::test]
    async fn live_db_every_body_stop_is_inside_its_reach() {
        let pool = require_db_or_skip!();
        let (reach, body) = load_npc_melee_body(&pool).await.expect("body rows load");
        for (template, _, _) in ROWS {
            let stop = (body[&template] + 0.25).max(1.0);
            assert!(
                stop <= reach[&template] + 1e-4,
                "template {template}: chase stop {stop} beyond reach {}",
                reach[&template]
            );
        }
    }
}
