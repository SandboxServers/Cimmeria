//! NX-20: the V1 reference suite is unchanged by V1.1. Templates 4, 24, 76,
//! 159, 160, 1380 and 1381 keep their V1 ability sets: template 4 takes set 2
//! (ability 221), 24 takes set 3 (559), 76 takes set 6 (1433), and 159, 160,
//! 1380 and 1381 take set 4 (584, 710). The V1.1 kit ids 3500-3509 appear in
//! none of them. Seeds: `db/resources/Entities/Seed/` and
//! `db/resources/Abilities/Seed/ability_set_abilities.sql`.

mod live_db {
    use crate::test_support::require_db_or_skip;

    /// The V1 reference templates and the ability set each one takes.
    const V1_TEMPLATE_SETS: [(i32, i32); 7] = [
        (4, 2),
        (24, 3),
        (76, 6),
        (159, 4),
        (160, 4),
        (1380, 4),
        (1381, 4),
    ];

    /// The V1 ability sets and the abilities each one holds, in id order.
    const V1_SETS: [(i32, &[i32]); 4] = [(2, &[221]), (3, &[559]), (4, &[584, 710]), (6, &[1433])];

    /// The V1.1 kit ids (NX-11 and NX-13 abilities 3500-3509).
    const V1_1_KIT: std::ops::RangeInclusive<i32> = 3500..=3509;

    /// The seven reference templates take their V1 sets, and the four sets
    /// hold exactly their V1 abilities with no V1.1 id among them. Revert
    /// proof: changing any V1 set (a template link or a set membership) fails
    /// here.
    #[tokio::test]
    async fn live_db_v1_reference_sets_unchanged() {
        let pool = require_db_or_skip!();

        let template_ids: Vec<i32> = V1_TEMPLATE_SETS.iter().map(|(t, _)| *t).collect();
        let links: Vec<(i32, Option<i32>)> = sqlx::query_as(
            "SELECT template_id, ability_set_id FROM resources.entity_templates \
             WHERE template_id = ANY($1) ORDER BY template_id",
        )
        .bind(template_ids)
        .fetch_all(&pool)
        .await
        .expect("reference template query");
        let want_links: Vec<(i32, Option<i32>)> = V1_TEMPLATE_SETS
            .iter()
            .map(|(t, s)| (*t, Some(*s)))
            .collect();
        assert_eq!(links, want_links, "reference templates keep their V1 sets");

        let set_ids: Vec<i32> = V1_SETS.iter().map(|(s, _)| *s).collect();
        let members: Vec<(i32, i32)> = sqlx::query_as(
            "SELECT ability_set_id, ability_id FROM resources.ability_set_abilities \
             WHERE ability_set_id = ANY($1) ORDER BY ability_set_id, ability_id",
        )
        .bind(set_ids)
        .fetch_all(&pool)
        .await
        .expect("V1 set membership query");
        let want_members: Vec<(i32, i32)> = V1_SETS
            .iter()
            .flat_map(|(s, abilities)| abilities.iter().map(move |a| (*s, *a)))
            .collect();
        assert_eq!(members, want_members, "V1 sets hold their V1 abilities");
        for (set, ability) in &members {
            assert!(
                !V1_1_KIT.contains(ability),
                "V1.1 ability {ability} must not be in V1 set {set}"
            );
        }
    }
}
